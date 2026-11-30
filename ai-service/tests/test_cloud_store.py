import asyncio
from datetime import datetime, timedelta, timezone
from decimal import Decimal
import json

import httpx
import pytest

from app.cloud_store import CloudStore
from app.submission_worker import StoreError


def test_shared_budget_is_read_and_reserved_with_claimed_lease_only():
    events=[]
    job={'id':'00000000-0000-4000-8000-000000000001','lease_token':'00000000-0000-4000-8000-000000000002'}
    expires=(datetime.now(timezone.utc)+timedelta(hours=1)).isoformat()
    def handle(request):
        name=request.url.path.rsplit('/',1)[-1];payload=json.loads(request.content)
        events.append((name,payload))
        if name=='read_sos_ai_runtime_budget':return httpx.Response(200,json={'available':True,'enabled':True,'expires_at':expires})
        if name=='claim_saved_sos_ai_job':return httpx.Response(200,json=job)
        if name=='reserve_sos_ai_runtime_call':return httpx.Response(200,json='00000000-0000-4000-8000-000000000003')
        if name=='settle_sos_ai_runtime_call':return httpx.Response(204)
        pytest.fail('Unexpected command')
    async def run():
        async with CloudStore('https://test.supabase.co','TEST',project_ref='test',budget_id='test-budget',
                transport=httpx.MockTransport(handle)) as store:
            assert await store.ledger.available()
            assert store.ledger.expires_at.tzinfo is not None
            with pytest.raises(StoreError):await store.ledger.reserve()
            await store.claim()
            reservation=await store.ledger.reserve()
            await store.ledger.settle(reservation,Decimal('.001'))
    asyncio.run(run())
    assert events[2][1]=={'p_budget_id':'test-budget','p_job_id':job['id'],'p_lease_token':job['lease_token']}
    assert events[3][1]['p_actual_usd']=='0.001'


@pytest.mark.parametrize('response',[None,{}, {'available':True,'enabled':True,'expires_at':'2020-01-01T00:00:00Z'},
    {'available':True,'enabled':False,'expires_at':'2099-01-01T00:00:00Z'}])
def test_missing_expired_or_disabled_shared_budget_cannot_claim_paid_allowance(response):
    async def run():
        async with CloudStore('https://test.supabase.co','TEST',project_ref='test',budget_id='test-budget',
                transport=httpx.MockTransport(lambda r:httpx.Response(200,content=json.dumps(response).encode()))) as store:
            assert not await store.ledger.available()
    asyncio.run(run())
