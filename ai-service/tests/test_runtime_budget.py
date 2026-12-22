import asyncio
from datetime import datetime, timedelta, timezone
from decimal import Decimal
import json

import httpx
import pytest

from app.runtime_budget import BudgetPolicy, BudgetLedger, BudgetedProvider, BudgetError, BudgetTransport, valid_review_payload
from app.message_extraction import MessageExtraction, INSTRUCTIONS, REVIEW_INSTRUCTIONS


def policy(**overrides):
    env={'AI_BUDGET_ID':'offline-test','AI_BUDGET_USD':'0.06','AI_BUDGET_MAX_CALLS':'2',
         'AI_BUDGET_EXPIRES_AT':(datetime.now(timezone.utc)+timedelta(hours=1)).isoformat()}
    env.update(overrides)
    return BudgetPolicy.from_environment(env)


def test_missing_ledger_never_resets_budget(tmp_path):
    with pytest.raises(BudgetError):
        with BudgetLedger(tmp_path/'budget.json',policy()):pass


def test_reservation_survives_restart_and_lost_response(tmp_path):
    p=policy();path=tmp_path/'budget.json'
    with BudgetLedger(path,p,initialize=True) as ledger:
        ledger.reserve()
        assert ledger.status()['committed_usd']=='0.03'
    with BudgetLedger(path,p) as ledger:
        ledger.reserve()
        assert not ledger.available()
        with pytest.raises(BudgetError):ledger.reserve()
        assert ledger.status()['attempts']==2


def test_confirmed_usage_releases_only_unused_reservation(tmp_path):
    with BudgetLedger(tmp_path/'budget.json',policy(),initialize=True) as ledger:
        reservation=ledger.reserve()
        ledger.settle(reservation,Decimal('0.001'))
        assert ledger.status()['committed_usd']=='0.001'
        assert ledger.available()
        with pytest.raises(BudgetError):ledger.settle(reservation,Decimal('0'))


def test_policy_cannot_be_replaced_or_ledger_reinitialized(tmp_path):
    p=policy();path=tmp_path/'budget.json'
    with BudgetLedger(path,p,initialize=True):pass
    with pytest.raises(BudgetError):
        with BudgetLedger(path,p,initialize=True):pass
    with pytest.raises(BudgetError):
        with BudgetLedger(path,policy(AI_BUDGET_USD='1')):pass


def test_only_one_worker_can_hold_budget(tmp_path):
    p=policy();path=tmp_path/'budget.json'
    with BudgetLedger(path,p,initialize=True):
        with pytest.raises(BudgetError):
            with BudgetLedger(path,p):pass


def test_expired_budget_blocks_before_reservation(tmp_path):
    clock=[datetime.now(timezone.utc)]
    p=policy();path=tmp_path/'budget.json'
    with BudgetLedger(path,p,initialize=True,now=lambda:clock[0]) as ledger:
        clock[0]+=timedelta(days=2)
        assert not ledger.available()
        with pytest.raises(BudgetError):ledger.reserve()


def test_corrupt_ledger_fails_closed(tmp_path):
    path=tmp_path/'budget.json';path.write_text('{')
    with pytest.raises(BudgetError):
        with BudgetLedger(path,policy()):pass


def test_transport_blocks_extra_fields_and_oversize_without_reserving(tmp_path):
    async def run():
        with BudgetLedger(tmp_path/'budget.json',policy(),initialize=True) as ledger:
            transport=BudgetTransport(ledger,httpx.MockTransport(lambda r:pytest.fail('No paid request')))
            async with httpx.AsyncClient(transport=transport) as client:
                for payload in [{'message':'help','phone':'PRIVATE'}, {'message':'求救'*4000},
                                {'message':'help','monitoring':[{'kind':'warning','result':'warning','location':'PRIVATE'}]},
                                {'message':'help','monitoring':[{'kind':'warning','result':'warning'}]*3}]:
                    with pytest.raises(Exception):
                        await client.post('https://api.openai.com/v1/responses',json={
                            'model':BudgetedProvider.model,'input':json.dumps(payload),
                            'max_output_tokens':5000,'store':False})
            assert ledger.status()['attempts']==0
    asyncio.run(run())


def test_review_sdk_request_passes_budget_guard_once(tmp_path):
    calls=[]
    def upstream(request):
        calls.append(request)
        return httpx.Response(503,json={'error':{'message':'controlled unavailable'}})
    async def run():
        with BudgetLedger(tmp_path/'budget.json',policy(AI_BUDGET_USD='0.03'),initialize=True) as ledger:
            provider=BudgetedProvider('TEST-KEY',ledger,httpx.MockTransport(upstream))
            try:
                payload={'message':'TEST ONLY trapped by floodwater','monitoring':[
                    {'kind':'warning','result':'not_confirmed'}, {'kind':'rainfall','result':'warning'},
                    {'kind':'water_level','result':'danger'}]}
                with pytest.raises(Exception):
                    await provider.generate(payload,MessageExtraction,REVIEW_INSTRUCTIONS)
                assert ledger.status()['attempts']==1
            finally: await provider.close()
    asyncio.run(run())
    assert len(calls)==1


def test_review_payload_excludes_private_or_unrecognized_fields():
    checks=[{'kind':'warning','result':'warning'}, {'kind':'rainfall','result':'danger'},
            {'kind':'water_level','result':'unavailable'}]
    assert valid_review_payload({'message':'help','monitoring':checks})
    assert not valid_review_payload({'message':'help','monitoring':[checks[0] | {'station':'PRIVATE'},*checks[1:]]})
    assert not valid_review_payload({'message':'help','monitoring':[checks[0],checks[1] | {'result':'approve'},checks[2]]})
    assert not valid_review_payload({'message':'help','monitoring':[checks[1],checks[0],checks[2]]})


def test_transport_counts_lost_reply_and_never_retries(tmp_path):
    calls=[]
    def upstream(request):
        calls.append(request)
        raise httpx.ReadError('controlled lost provider reply')
    async def run():
        with BudgetLedger(tmp_path/'budget.json',policy(),initialize=True) as ledger:
            async with httpx.AsyncClient(transport=BudgetTransport(ledger,httpx.MockTransport(upstream))) as client:
                with pytest.raises(httpx.ReadError):
                    await client.post('https://api.openai.com/v1/responses',json={
                        'model':BudgetedProvider.model,'input':json.dumps({'message':'help'}),
                        'max_output_tokens':5000,'store':False})
            assert ledger.status()['attempts']==1
            assert ledger.status()['committed_usd']=='0.03'
    asyncio.run(run());assert len(calls)==1


def test_valid_usage_is_accounted_without_persisting_message(tmp_path):
    async def run():
        with BudgetLedger(tmp_path/'budget.json',policy(),initialize=True) as ledger:
            async with httpx.AsyncClient(transport=BudgetTransport(ledger,httpx.MockTransport(lambda r:
                httpx.Response(200,json={'usage':{'input_tokens':454,'output_tokens':136,
                    'input_tokens_details':{'cached_tokens':0}}})))) as client:
                await client.post('https://api.openai.com/v1/responses',json={
                    'model':BudgetedProvider.model,'input':json.dumps({'message':'PRIVATE TEST MESSAGE'}),
                    'max_output_tokens':5000,'store':False})
            assert Decimal(ledger.status()['committed_usd'])==Decimal('0.0009525')
        assert 'PRIVATE TEST MESSAGE' not in (tmp_path/'budget.json').read_text()
    asyncio.run(run())


def test_real_sdk_has_no_paid_retry_and_accepts_ordinary_sos(tmp_path):
    calls=[]
    def upstream(request):
        calls.append(request)
        return httpx.Response(503,json={'error':{'message':'controlled unavailable'}})
    async def run():
        with BudgetLedger(tmp_path/'budget.json',policy(AI_BUDGET_USD='0.03'),initialize=True) as ledger:
            provider=BudgetedProvider('TEST-KEY',ledger,httpx.MockTransport(upstream))
            try:
                with pytest.raises(Exception):
                    await provider.generate({'message':'tolong 3 org trapped'},MessageExtraction,INSTRUCTIONS)
                assert ledger.status()['attempts']==1 and not ledger.available()
                with pytest.raises(Exception):
                    await provider.generate({'message':'another report'},MessageExtraction,INSTRUCTIONS)
                assert ledger.status()['attempts']==1
            finally:await provider.close()
    asyncio.run(run())
    assert len(calls)==1


def test_bad_policy_and_nan_ledger_are_rejected(tmp_path):
    for override in [{'AI_BUDGET_USD':'NaN'}, {'AI_BUDGET_MAX_CALLS':'0'},
                     {'AI_BUDGET_EXPIRES_AT':'2027-01-01'}, {'AI_BUDGET_ID':'../reset'}]:
        with pytest.raises(BudgetError):policy(**override)
    p=policy();path=tmp_path/'budget.json'
    with BudgetLedger(path,p,initialize=True) as ledger:ledger.reserve()
    data=json.loads(path.read_text());next(iter(data['reservations'].values()))['amount']='NaN'
    path.write_text(json.dumps(data))
    with pytest.raises(BudgetError):
        with BudgetLedger(path,p):pass


def test_transport_awaits_shared_database_reservation_before_provider():
    events=[]
    class Ledger:
        async def reserve(self):events.append('reserved');return 'reservation'
        async def settle(self,identity,amount):
            assert identity=='reservation'
            events.append('settled')
    def upstream(request):
        assert events==['reserved']
        events.append('provider')
        return httpx.Response(200,json={'usage':{'input_tokens':10,'output_tokens':10}})
    async def run():
        async with httpx.AsyncClient(transport=BudgetTransport(Ledger(),httpx.MockTransport(upstream))) as client:
            await client.post('https://api.openai.com/v1/responses',json={
                'model':BudgetedProvider.model,'input':json.dumps({'message':'help'}),
                'max_output_tokens':5000,'store':False})
    asyncio.run(run())
    assert events==['reserved','provider','settled']


def test_settlement_connection_failure_keeps_valid_provider_response():
    from app.submission_worker import StoreError
    events=[]
    class Ledger:
        async def reserve(self):events.append('full_reservation');return 'reservation'
        async def settle(self,*args):raise StoreError('application_command_unavailable')
    async def run():
        async with httpx.AsyncClient(transport=BudgetTransport(Ledger(),httpx.MockTransport(lambda r:
            httpx.Response(200,json={'usage':{'input_tokens':10,'output_tokens':10}})))) as client:
            response=await client.post('https://api.openai.com/v1/responses',json={
                'model':BudgetedProvider.model,'input':json.dumps({'message':'help'}),
                'max_output_tokens':5000,'store':False})
            assert response.status_code==200
    asyncio.run(run())
    assert events==['full_reservation']
