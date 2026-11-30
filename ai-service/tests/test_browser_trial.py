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
