import asyncio
from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
import httpx
import pytest

from app import cloud_worker as worker
from app.submission_worker import StoreError
from tests.helpers import FixtureProvider, request_data


TOKEN='test-dispatch-'+'x'*40


def environment():
    return {'AI_RUNTIME_ENABLED':'true','AI_DISPATCH_TOKEN':TOKEN,'AI_BUDGET_ID':'test-budget',
            'OPENAI_API_KEY':'TEST-KEY','SUPABASE_URL':'https://test.supabase.co',
            'SUPABASE_SERVICE_ROLE_KEY':'TEST-SERVICE','AI_SUPABASE_PROJECT_REF':'test'}


def test_offline_check_never_starts_runtime(capsys,monkeypatch):
    monkeypatch.setattr(worker.uvicorn,'run',lambda *a,**k:pytest.fail('No server startup'))
    assert worker.main([],env={})==0
    assert 'offline' in capsys.readouterr().out.lower()


def test_missing_configuration_has_no_activity_or_secrets():
    async def callback(env):pytest.fail('No processing')
    client=TestClient(worker.create_cloud_app({},process_callback=callback))
    assert client.get('/health').json()=={'status':'unavailable'}
    assert client.post('/internal/process-one',json={}).status_code==503


@pytest.mark.parametrize('header',[None,'Bearer wrong',TOKEN])
def test_authentication_precedes_body_validation(header):
    async def callback(env):pytest.fail('No processing')
    client=TestClient(worker.create_cloud_app(environment(),process_callback=callback))
    response=client.post('/internal/process-one',content='PRIVATE'*1000,
        headers={'Authorization':header} if header else {})
    assert response.status_code==401
    assert 'PRIVATE' not in response.text and TOKEN not in response.text


@pytest.mark.parametrize('body',[b'[]',b'{"reference":"private"}',b'null',b'broken'])
def test_only_empty_object_is_accepted(body):
    async def callback(env):pytest.fail('No processing')
    client=TestClient(worker.create_cloud_app(environment(),process_callback=callback))
    response=client.post('/internal/process-one',content=body,headers={'Authorization':'Bearer '+TOKEN})
    assert response.status_code==400


def test_large_authenticated_body_rejected_before_work():
    async def callback(env):pytest.fail('No processing')
    client=TestClient(worker.create_cloud_app(environment(),process_callback=callback))
    response=client.post('/internal/process-one',content=b' '*1025,headers={'Authorization':'Bearer '+TOKEN})
    assert response.status_code==413


def test_success_response_contains_state_only_and_no_cors():
    calls=[]
    async def callback(env):
        calls.append(True)
        return {'state':'succeeded','private_report':'DO NOT RETURN','assessment_id':'private-id'}
    client=TestClient(worker.create_cloud_app(environment(),process_callback=callback))
    response=client.post('/internal/process-one',json={},headers={'Authorization':'Bearer '+TOKEN,'Origin':'https://other.example'})
    assert response.status_code==200 and response.json()=={'state':'succeeded'}
    assert 'access-control-allow-origin' not in response.headers
    assert calls==[True]


def test_busy_request_does_not_start_a_second_job():
    async def run():
        entered,release=asyncio.Event(),asyncio.Event()
        calls=[]
        async def callback(env):
            calls.append(True);entered.set();await release.wait();return {'state':'succeeded'}
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=worker.create_cloud_app(environment(),process_callback=callback)),
                base_url='http://test') as client:
            first=asyncio.create_task(client.post('/internal/process-one',json={},headers={'Authorization':'Bearer '+TOKEN}))
            await asyncio.wait_for(entered.wait(),timeout=2)
            second=await client.post('/internal/process-one',json={},headers={'Authorization':'Bearer '+TOKEN})
            assert second.status_code==202 and second.json()=={'state':'busy'}
            release.set();assert (await first).status_code==200
        assert calls==[True]
    asyncio.run(run())


def test_exception_is_safe_and_not_retried():
    calls=[]
    async def callback(env):calls.append(True);raise RuntimeError('PRIVATE KEY')
    client=TestClient(worker.create_cloud_app(environment(),process_callback=callback))
    response=client.post('/internal/process-one',json={},headers={'Authorization':'Bearer '+TOKEN})
    assert response.status_code==503 and response.json()=={'state':'unavailable'}
    assert calls==[True]


def test_budget_exhaustion_never_claims_or_constructs_provider():
    class Ledger:
        async def available(self):return False
    class Store:
        ledger=Ledger()
        async def __aenter__(self):return self
        async def __aexit__(self,*args):pass
        async def claim(self):pytest.fail('No claim')
    def provider(*args):pytest.fail('No provider')
    async def run():return await worker.run_one(environment(),store_factory=lambda *a,**k:Store(),provider_factory=provider)
    assert asyncio.run(run())=={'state':'budget_limit'}


def test_process_deadline_cancels_work_closes_provider_and_never_retries():
    class Ledger:
        expires_at=datetime.now(timezone.utc)+timedelta(hours=1)
        async def available(self):return True
    class Store:
        ledger=Ledger()
        async def __aenter__(self):return self
        async def __aexit__(self,*args):pass
    class Provider:
        closed=False
        async def close(self):self.closed=True
    provider=Provider();calls=[]
    async def process(*args):
        calls.append('started')
        try:await asyncio.sleep(1)
        finally:calls.append('cancelled')
    async def run():return await worker.run_one(environment(),store_factory=lambda *a,**k:Store(),
        provider_factory=lambda *a:provider,processor=process,process_timeout=.01)
    assert asyncio.run(run())=={'state':'uncertain','error_code':'result_uncertain'}
    assert calls==['started','cancelled'] and provider.closed


def test_actual_private_http_analysis_and_persistence_with_controlled_provider():
    class Ledger:
        expires_at=datetime.now(timezone.utc)+timedelta(hours=1)
        async def available(self):return True
    class Store:
        ledger=Ledger()
        finished=[]
        async def __aenter__(self):return self
        async def __aexit__(self,*args):pass
        async def claim(self):return dict(request_data(),id='test',lease_token='test',prompt_version='sos-v2')
        async def warnings(self):return None
        async def seal(self,job,bundle):return bundle
        async def finish(self,job,result):self.finished.append(result);return {'state':'succeeded'}
        async def fail(self,*args):pytest.fail('Controlled assessment should succeed')
    class Provider(FixtureProvider):
        closed=False
        async def close(self):self.closed=True
    provider=Provider({'summary':'Two people need help. One cannot walk.','reported_facts':[
        {'field':'people','value':'2','excerpts':['Two people']},
        {'field':'extra_help','value':'One cannot walk','excerpts':['One cannot walk']}]})
    store=Store()
    async def run():return await worker.run_one(environment(),store_factory=lambda *a,**k:store,
        provider_factory=lambda *args:provider)
    assert asyncio.run(run())=={'state':'succeeded'}
    assert len(store.finished)==len(provider.payloads)==1 and provider.closed
    assert set(provider.payloads[0])=={'message','monitoring'}
