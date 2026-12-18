import asyncio
from datetime import datetime, timedelta, timezone
from decimal import Decimal

import httpx
import pytest

from app import continuous_worker as worker


def environment():
    return {'AI_RUNTIME_ENABLED':'true','OPENAI_API_KEY':'TEST-KEY',
            'SUPABASE_URL':'https://test.supabase.co','SUPABASE_SERVICE_ROLE_KEY':'TEST-SERVICE',
            'AI_SUPABASE_PROJECT_REF':'test','AI_BUDGET_ID':'test-window',
            'AI_BUDGET_USD':'1','AI_BUDGET_MAX_CALLS':'100',
            'AI_BUDGET_EXPIRES_AT':(datetime.now(timezone.utc)+timedelta(hours=1)).isoformat()}


def test_default_check_is_offline_and_does_not_require_secrets(capsys):
    assert worker.main([],env={})==0
    assert 'offline' in capsys.readouterr().out.lower()


def test_expired_status_is_offline_read_only_and_unavailable(tmp_path,capsys,monkeypatch):
    from app.runtime_budget import BudgetLedger,BudgetPolicy
    expiry=datetime.now(timezone.utc)-timedelta(hours=1)
    policy=BudgetPolicy('expired-test',Decimal('1'),100,expiry)
    path=tmp_path/'budget.json'
    with BudgetLedger(path,policy,initialize=True):pass
    before=path.read_bytes()
    monkeypatch.setattr(worker,'serve',lambda *args,**kwargs:pytest.fail('No runtime startup'))
    env={'AI_BUDGET_ID':policy.id,'AI_BUDGET_USD':'1','AI_BUDGET_MAX_CALLS':'100',
         'AI_BUDGET_EXPIRES_AT':expiry.isoformat(),'AI_BUDGET_PATH':str(path)}
    assert worker.main(['--status'],env=env)==0
    assert '"available": false' in capsys.readouterr().out
    assert path.read_bytes()==before


def test_run_requires_explicit_activation_before_network(monkeypatch,capsys):
    monkeypatch.setattr(worker,'serve',lambda *args,**kwargs:pytest.fail('No network or service startup'))
    env=environment();env['AI_RUNTIME_ENABLED']='false'
    assert worker.main(['--run'],env=env)==2
    assert 'TEST-KEY' not in capsys.readouterr().err


def test_budget_exhaustion_prevents_any_claim():
    class Ledger:
        def available(self):return False
    async def run():
        return await worker.consume(None,None,Ledger(),asyncio.Event(),process=lambda *args:pytest.fail('No claim'))
    assert asyncio.run(run())=='budget_limit'


def test_uncertain_result_stops_without_retry_or_next_claim():
    class Ledger:
        def available(self):return True
    calls=[]
    async def process(*args):calls.append('claim');return {'state':'uncertain','error_code':'result_uncertain'}
    async def run():return await worker.consume(None,None,Ledger(),asyncio.Event(),process=process)
    assert asyncio.run(run())=='manual_check_required'
    assert calls==['claim']


def test_idle_worker_resumes_and_signal_interrupts_poll_wait():
    class Ledger:
        def available(self):return True
    calls=[]
    async def run():
        stop=asyncio.Event()
        async def process(*args):
            calls.append('claim');stop.set();return {'state':'idle'}
        return await worker.consume(None,None,Ledger(),stop,poll_seconds=30,process=process)
    assert asyncio.run(asyncio.wait_for(run(),timeout=1))=='stopped'
    assert calls==['claim']


def test_store_safe_read_recovers_without_retrying_claim():
    calls=[]
    def upstream(request):
        calls.append(request.method)
        if calls==['GET']:raise httpx.ReadError('controlled disconnect')
        if request.method=='GET':return httpx.Response(200,json=[{'enabled':False}])
        raise httpx.ReadError('lost command reply')
    async def run():
        async with worker.RuntimeStore('https://test.supabase.co','TEST',project_ref='test',
                transport=httpx.MockTransport(upstream)) as store:
            assert (await store.read('/rest/v1/settings',{})).status_code==200
            with pytest.raises(worker.StoreError):await store.claim()
    asyncio.run(run())
    assert calls==['GET','GET','POST']


def test_disable_intake_retries_idempotently_and_confirms():
    calls=[]
    def upstream(request):
        calls.append(request)
        if len(calls)==1:raise httpx.ReadError('controlled disconnect')
        return httpx.Response(200,json=[{'singleton_key':True,'is_enabled':False}])
    async def run():
        async with worker.RuntimeStore('https://test.supabase.co','TEST',project_ref='test',
                transport=httpx.MockTransport(upstream)) as store:
            assert await store.set_intake(False)
    asyncio.run(run())
    assert len(calls)==2
    assert all(request.method=='PATCH' and request.content==b'{"is_enabled":false}' for request in calls)
    assert all(request.url.params['singleton_key']=='eq.true' for request in calls)


def test_enable_intake_lost_reply_is_not_retried():
    calls=[]
    def upstream(request):
        calls.append(request);raise httpx.ReadError('controlled disconnect')
    async def run():
        async with worker.RuntimeStore('https://test.supabase.co','TEST',project_ref='test',
                transport=httpx.MockTransport(upstream)) as store:
            assert await store.set_intake(True) is False
    asyncio.run(run())
    assert len(calls)==1


@pytest.mark.parametrize('activation_confirmed',[True,False])
def test_lifecycle_pauses_after_uncertain_result_or_lost_activation(activation_confirmed):
    class Ledger:
        def available(self):return True
    class Store:
        calls=[]
        async def read(self,*args):return httpx.Response(200,json=[{'enabled':False}])
        async def set_intake(self,enabled):
            self.calls.append(enabled)
            return activation_confirmed if enabled else True
    store=Store();claims=[]
    async def process(*args):claims.append(True);return {'state':'uncertain'}
    async def run():
        return await worker.manage_intake(store,None,Ledger(),asyncio.Event(),process=process)
    assert asyncio.run(run())==('manual_check_required',True,True)
    assert store.calls==[True,False]
    assert claims==([True] if activation_confirmed else [])


def test_exhausted_worker_neither_activates_nor_claims():
    class Ledger:
        def available(self):return False
    class Store:
        async def read(self,*args):pytest.fail('No network needed')
        async def set_intake(self,*args):pytest.fail('No activation')
    async def run():return await worker.manage_intake(Store(),None,Ledger(),asyncio.Event())
    assert asyncio.run(run())==('budget_limit',True,False)


def test_existing_active_intake_is_not_claimed_or_disabled():
    class Ledger:
        def available(self):return True
    class Store:
        async def read(self,*args):return httpx.Response(200,json=[{'enabled':True}])
        async def set_intake(self,*args):pytest.fail('Do not alter another active worker')
    async def run():return await worker.manage_intake(Store(),None,Ledger(),asyncio.Event())
    assert asyncio.run(run())==('intake_already_active',False,False)


def test_lost_activation_race_does_not_disable_confirmed_other_worker():
    class Ledger:
        def available(self):return True
    calls=[]
    def upstream(request):
        calls.append(request)
        if request.method=='GET':
            assert request.url.params['select']=='enabled:is_enabled'
            assert request.url.params['singleton_key']=='eq.true'
            return httpx.Response(200,json=[{'enabled':False}])
        assert request.url.params['is_enabled']=='eq.false'
        assert request.url.params['singleton_key']=='eq.true'
        return httpx.Response(200,json=[])
    async def run():
        async with worker.RuntimeStore('https://test.supabase.co','TEST',project_ref='test',
                transport=httpx.MockTransport(upstream)) as store:
            return await worker.manage_intake(store,None,Ledger(),asyncio.Event())
    assert asyncio.run(run())==('intake_already_active',False,False)
    assert [r.method for r in calls]==['GET','PATCH']
