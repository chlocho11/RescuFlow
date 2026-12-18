import asyncio
import importlib.util
from pathlib import Path

import httpx
import pytest

from app.assessment import AssessmentError
from app.message_extraction import MessageExtraction, INSTRUCTIONS

ROOT=Path(__file__).resolve().parents[2]


def runner():
    spec=importlib.util.spec_from_file_location('browser_trial',ROOT/'scripts/serve-one-sos-test.py')
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_arbitrary_test_sentence_uses_one_guarded_request_then_refuses_another():
    module=runner()
    requests=[]
    def upstream(request):
        requests.append(request)
        return httpx.Response(400,json={'error':{'message':'Controlled response'}})
    async def run():
        provider=module.OneTestProvider('TEST-KEY',httpx.MockTransport(upstream))
        try:
            with pytest.raises(Exception):
                await provider.generate({'message':'TEST ONLY need help, 3 ppl trapped'},MessageExtraction,INSTRUCTIONS)
            with pytest.raises(AssessmentError):
                await provider.generate({'message':'TEST ONLY another report'},MessageExtraction,INSTRUCTIONS)
        finally:
            await provider.close()
        assert provider.guard.report['attempts']==1
    asyncio.run(run())
    assert len(requests)==1


def test_trial_refuses_unlabelled_or_extra_provider_input_without_network():
    module=runner()
    async def run():
        for payload in [{'message':'ordinary report'}, {'message':'TEST ONLY hi','contact':'private'}]:
            provider=module.OneTestProvider('TEST-KEY',httpx.MockTransport(lambda request:pytest.fail('No network permitted')))
            try:
                with pytest.raises(AssessmentError):
                    await provider.generate(payload,MessageExtraction,INSTRUCTIONS)
                assert provider.guard is None
            finally:
                await provider.close()
    asyncio.run(run())


def test_oversized_trial_request_is_blocked_before_any_paid_attempt():
    module=runner()
    async def run():
        provider=module.OneTestProvider('TEST-KEY',httpx.MockTransport(lambda request:pytest.fail('Budget must block before upstream')))
        try:
            with pytest.raises(Exception):
                await provider.generate({'message':'TEST ONLY '+('求救'*1000)},MessageExtraction,INSTRUCTIONS)
            assert provider.guard.report['attempts']==0
            assert provider.guard.report['status']=='preflight_blocked'
        finally:
            await provider.close()
    asyncio.run(run())


def test_queue_read_recovers_from_transient_disconnect_without_claiming():
    module=runner()
    calls=[]
    async def upstream(request):
        calls.append(request.method)
        assert request.url.params['select']=='reference:sos_id,report:report_data'
        assert request.url.params['job_origin']=='eq.submission'
        assert request.url.params['job_status']=='eq.queued'
        assert request.url.params['order']=='created_at.asc,job_id.asc'
        if len(calls)==1:raise httpx.ReadError('controlled disconnect')
        return httpx.Response(200,json=[])
    async def run():
        async with module.BrowserTestStore('https://test.supabase.co','TEST',project_ref='test',
                transport=httpx.MockTransport(upstream)) as store:
            assert await store.claim() is None
    asyncio.run(run())
    assert calls==['GET','GET']


def test_queue_auth_failure_is_not_retried():
    module=runner()
    calls=[]
    def upstream(request):
        calls.append(request.method)
        return httpx.Response(401,json={})
    async def run():
        async with module.BrowserTestStore('https://test.supabase.co','TEST',project_ref='test',
                transport=httpx.MockTransport(upstream)) as store:
            with pytest.raises(module.StoreError):await store.claim()
    asyncio.run(run())
    assert calls==['GET']


def test_intake_pause_recovers_from_disconnect_and_confirms_state():
    module=runner()
    calls=[]
    def upstream(request):
        calls.append(request.method)
        assert request.url.params['singleton_key']=='eq.true'
        assert request.content==b'{"is_enabled":false}'
        if len(calls)<3:raise httpx.ReadError('controlled disconnect')
        return httpx.Response(200,json=[{'is_enabled':False}])
    async def run():
        async with module.BrowserTestStore('https://test.supabase.co','TEST',project_ref='test',
                transport=httpx.MockTransport(upstream)) as store:
            assert await store.pause_intake() is True
    asyncio.run(run())
    assert calls==['PATCH','PATCH','PATCH']


def test_lost_claim_reply_is_never_retried():
    module=runner()
    calls=[]
    def upstream(request):
        calls.append(request.method)
        if request.method=='GET':
            return httpx.Response(200,json=[{'reference':'test','report':{'description':'TEST ONLY help'}}])
        raise httpx.ReadError('controlled lost command reply')
    async def run():
        async with module.BrowserTestStore('https://test.supabase.co','TEST',project_ref='test',
                transport=httpx.MockTransport(upstream)) as store:
            with pytest.raises(module.StoreError):await store.claim()
    asyncio.run(run())
    assert calls==['GET','POST']


def test_pause_failure_is_explicit_and_bounded():
    module=runner()
    calls=[]
    def upstream(request):
        calls.append(request.method)
        return httpx.Response(503,json={})
    async def run():
        async with module.BrowserTestStore('https://test.supabase.co','TEST',project_ref='test',
                transport=httpx.MockTransport(upstream)) as store:
            assert await store.pause_intake() is False
    asyncio.run(run())
    assert calls==['PATCH']*3
