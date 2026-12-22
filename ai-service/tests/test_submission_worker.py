import asyncio
from copy import deepcopy

import httpx
import pytest

from app.assessment import AssessmentError
from app.saved_message_assessment import assess_saved_message
from app.submission_worker import SupabaseSubmissionStore, process_one
from tests.helpers import FixtureProvider, request_data


class Store:
    def __init__(self):
        payload = request_data()
        self.job = dict(payload, id='00000000-0000-4000-8000-000000000001',
                        lease_token='00000000-0000-4000-8000-000000000002',
                        prompt_version='sos-v2', location={'confirmed':True,'address':'Private saved address'},
                        received_at='2026-11-30T08:00:00Z', contact={'phone':'PRIVATE-CONTACT'})
        self.finished = []
        self.failed = []
        self.sealed = []

    async def claim(self):
        job, self.job = self.job, None
        return job

    async def warnings(self):
        return None

    async def seal(self, job, bundle):
        self.sealed.append(bundle)
        return bundle

    async def finish(self, job, result):
        self.finished.append(result)
        return {'state':'succeeded'}

    async def fail(self, job, code):
        self.failed.append(code)


def extractor():
    return FixtureProvider({'summary':'Two people need help. One cannot walk.', 'reported_facts':[
        {'field':'people','value':'2','excerpts':['Two people']},
        {'field':'extra_help','value':'One cannot walk','excerpts':['One cannot walk']}]})


def test_submission_worker_seals_captured_published_evidence():
    from tests.test_submission_monitoring import JOB, SNAPSHOT
    store, payloads = Store(), []
    store.job['received_at'] = JOB['received_at']
    store.job['location'] = deepcopy(JOB['location'])
    async def monitoring(job):
        return deepcopy(SNAPSHOT)
    store.monitoring = monitoring
    async def analyze(payload):
        payloads.append(deepcopy(payload))
        return await assess_saved_message(payload, extractor())
    assert asyncio.run(process_one(store, analyze)) == {'state':'succeeded'}
    checks = {check['kind']: check for check in payloads[0]['evidence_bundle']['checks']}
    assert all(checks[kind]['status'] == 'supporting' for kind in ('rainfall','water_level','warning'))
    assert store.sealed[0] == payloads[0]['evidence_bundle']


def test_normal_saved_message_processed_once_without_private_sidecars():
    store, provider, payloads = Store(), extractor(), []
    async def analyze(payload):
        payloads.append(deepcopy(payload))
        return await assess_saved_message(payload, provider)
    async def run():
        assert await process_one(store, analyze) == {'state':'succeeded'}
        assert await process_one(store, analyze) == {'state':'idle'}
    asyncio.run(run())
    assert len(provider.payloads) == len(store.finished) == len(payloads) == 1
    assert set(payloads[0]) == {'request_reference','input_version','schema_version','report','evidence_bundle'}
    assert 'PRIVATE-CONTACT' not in str(payloads)
    assert 'Private saved address' not in str(payloads)
    assert store.failed == []


@pytest.mark.parametrize('code',['invalid_output','provider_timeout','provider_unavailable'])
def test_model_failure_is_terminal_without_retry(code):
    store, attempts = Store(), []
    async def analyze(payload):
        attempts.append(payload)
        raise AssessmentError(code)
    result = asyncio.run(process_one(store, analyze))
    assert result == {'state':'failed','error_code':code}
    assert len(attempts) == 1 and store.finished == [] and store.failed == [code]


def test_invalid_or_wrong_input_result_cannot_be_saved():
    store = Store()
    async def analyze(payload):
        result = await assess_saved_message(payload, extractor())
        result['provenance']['input_hash'] = '0'*64
        return result
    assert asyncio.run(process_one(store, analyze))['state'] == 'failed'
    assert store.finished == [] and store.failed == ['invalid_output']


def test_unsupported_urgency_signal_cannot_survive_result_validation():
    store=Store()
    async def analyze(payload):
        result=await assess_saved_message(payload,extractor())
        result['assessment']['reported_facts'].append({'field':'urgency_signal','value':'serious_injury',
            'evidence_ids':['report:description'],'excerpts':['Two people']})
        return result
    assert asyncio.run(process_one(store,analyze))['state']=='failed'
    assert store.finished==[]


def test_missing_monitoring_does_not_prevent_message_analysis():
    store = Store()
    def broken_evidence(job, warnings):
        raise ValueError('missing cache')
    async def analyze(payload):
        assert payload['evidence_bundle']['items'] == []
        return await assess_saved_message(payload, extractor())
    assert asyncio.run(process_one(store, analyze, evidence_builder=broken_evidence))['state'] == 'succeeded'
    assert store.finished[0]['evidence_bundle']['limitations']


def test_blank_optional_browser_urgency_is_unknown_and_original_is_preserved():
    store=Store()
    store.job['report']['reported_urgency']=''
    original=deepcopy(store.job['report'])
    payloads=[]
    async def analyze(payload):
        payloads.append(payload)
        assert payload['report']['reported_urgency'] is None
        return await assess_saved_message(payload,extractor())
    assert asyncio.run(process_one(store,analyze))['state']=='succeeded'
    assert len(payloads)==1 and original['reported_urgency']==''
    assert not store.failed


def test_trusted_freshness_policy_number_does_not_reject_valid_message():
    store=Store()
    notice='Some readings are historical (30 minutes or older); they do not establish current conditions.'
    async def analyze(payload):
        return await assess_saved_message(payload,extractor())
    assert asyncio.run(process_one(store,analyze,evidence_builder=lambda job,warnings:
        {'items':[],'limitations':[notice]}))['state']=='succeeded'
    assert store.finished[0]['assessment']['limitations'][0]==notice


def test_uncertain_save_never_repeats_model_or_overwrites_success_with_failure():
    store, attempts = Store(), []
    async def finish(job,result):
        raise TimeoutError()
    store.finish = finish
    async def analyze(payload):
        attempts.append(payload)
        return await assess_saved_message(payload, extractor())
    assert asyncio.run(process_one(store, analyze)) == {'state':'uncertain','error_code':'result_uncertain'}
    assert len(attempts) == 1 and store.failed == []


def test_store_rejects_wrong_project_or_untrusted_transport():
    for url in ['http://hakzfybequdjnkczexhy.supabase.co','https://other.supabase.co','https://hakzfybequdjnkczexhy.supabase.co/path']:
        with pytest.raises(ValueError):
            SupabaseSubmissionStore(url,'TEST-SECRET',project_ref='hakzfybequdjnkczexhy')


def test_store_calls_only_private_commands_and_disables_retry_on_failure():
    observed=[]
    def handle(request):
        observed.append(request)
        return httpx.Response(204) if request.url.path.endswith('fail_sos_ai_job') else httpx.Response(200,content=b'null')
    async def run():
        async with SupabaseSubmissionStore('https://hakzfybequdjnkczexhy.supabase.co','TEST-SECRET',
                project_ref='hakzfybequdjnkczexhy',transport=httpx.MockTransport(handle)) as store:
            assert await store.claim() is None
            await store.fail({'id':'test','lease_token':'test'},'invalid_output')
    asyncio.run(run())
    assert observed[0].url.path == '/rest/v1/rpc/claim_saved_sos_ai_job'
    assert b'"p_retryable":false' in observed[1].content
    assert all(r.headers['authorization']=='Bearer TEST-SECRET' for r in observed)


def test_weather_read_aliases_renamed_columns_to_existing_evidence_contract():
    observed = []
    def handle(request):
        observed.append(request)
        assert request.url.path == '/rest/v1/weather_forecasts'
        assert request.url.params['select'] == 'selangor_warnings:selangor_warning_data,warnings_fetched_at'
        return httpx.Response(200, json=[{'selangor_warnings': [], 'warnings_fetched_at': '2026-12-18T01:00:00Z'}])
    async def run():
        async with SupabaseSubmissionStore('https://test.supabase.co', 'TEST', project_ref='test',
                transport=httpx.MockTransport(handle)) as store:
            warnings, fetched_at = await store.warnings()
            assert warnings == []
            assert fetched_at.isoformat() == '2026-12-18T01:00:00+00:00'
    asyncio.run(run())
    assert len(observed) == 1


def test_multilingual_message_reaches_confirmed_finish_without_provider_retry():
    store = Store()
    store.job['report']['description'] = '我们三个人被困，水到膝盖。'
    provider = FixtureProvider({'summary':'Three people are trapped in knee-deep water.', 'reported_facts':[
        {'field':'people','value':'3','excerpts':['我们三个人']},
        {'field':'water_level','value':'knee-deep','excerpts':['水到膝盖']},
    ]})
    async def analyze(payload):
        return await assess_saved_message(payload, provider)
    result=asyncio.run(process_one(store,analyze))
    assert result == {'state':'succeeded'}
    assert len(provider.payloads)==len(store.finished)==1
    assert store.finished[0]['assessment']['summary']=='Three people are trapped in knee-deep water.'
    assert store.failed==[]


def test_failure_diagnostics_record_stage_without_private_exception_text(caplog):
    from app.diagnostics import log_failure
    log_failure('analysis', ValueError('PRIVATE REPORT AND PROVIDER CONTENT'))
    assert 'stage=analysis reason=validation_or_worker_error' in caplog.text
    assert 'PRIVATE' not in caplog.text
    log_failure('PRIVATE-IDENTIFIER', ValueError('unsupported excerpt'))
    assert 'stage=unknown_stage reason=source_excerpt' in caplog.text
    assert 'PRIVATE-IDENTIFIER' not in caplog.text


def test_result_provenance_failure_has_a_safe_distinct_stage(caplog):
    store=Store()
    async def analyze(payload):
        result=await assess_saved_message(payload,extractor())
        result['provenance']['input_hash']='0'*64
        return result
    assert asyncio.run(process_one(store,analyze))['state']=='failed'
    assert 'stage=result_verification reason=result_provenance' in caplog.text
    assert 'PRIVATE-CONTACT' not in caplog.text
    assert store.finished==[]


def test_cobra_message_cleanup_reaches_finish_with_independent_form_selections():
    store=Store()
    store.job['report'].update(description='eh 要帮助 got snake in water its cobra',people=3,water_level='Knee to waist',emergency='Trapped by floodwater',reported_urgency='Medium',extra_help=[])
    provider=FixtureProvider({'summary':'I need help. There is a snake in the water. It is a cobra.','reported_facts':[
        {'field':'situation','value':'A cobra is in the water','excerpts':['got snake in water its cobra']},
    ]})
    async def analyze(payload):
        return await assess_saved_message(payload,provider)
    result=asyncio.run(process_one(store,analyze))
    assert result=={'state':'succeeded'}
    assert len(provider.payloads)==len(store.finished)==1
    assert store.failed==[]
    assert not any(fact['field'] in ('people','water_level') for fact in store.finished[0]['assessment']['reported_facts'])
