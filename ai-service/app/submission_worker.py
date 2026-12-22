"""Private saved-SOS orchestration. No provider configuration or spending on import.

The store uses service-only Supabase commands. The analyzer is injected, normally
the authenticated FastAPI endpoint. Contact and precise location never enter its
request. Monitoring snapshots are selected by the existing trusted adapter.
"""
from datetime import datetime
import importlib.util
import json
from pathlib import Path
from urllib.parse import urlsplit

import httpx

from app.assessment import AssessmentError, PROMPT_VERSION, canonical_hash, redact, validate_assessment
from app.contracts import AssessmentRequest, EvidenceBundle
from app.diagnostics import log_failure
from app.message_extraction import extraction_payload

ROOT = Path(__file__).resolve().parents[2]
SAFE_ERRORS = {'invalid_input','invalid_output','configuration_missing','authentication_failed',
               'provider_timeout','provider_unavailable','service_unavailable','provider_refused','provider_truncated'}


class StoreError(Exception):
    """Safe code only: do not expose upstream response bodies or credentials."""


def monitoring_evidence(job, snapshot):
    path = ROOT / 'scripts/ai-local-evidence.py'
    spec = importlib.util.spec_from_file_location('submission_monitoring', path)
    adapter = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(adapter)
    at = datetime.fromisoformat(job['received_at'].replace('Z','+00:00'))
    if at.tzinfo is None:
        raise ValueError('aware_report_time_required')
    # Location remains inside this trusted selector and the private DB read.
    snapshot = snapshot if isinstance(snapshot, dict) else {}
    fetched = snapshot.get('warnings_fetched_at')
    try:
        warning_cache = (snapshot.get('warnings'), datetime.fromisoformat(fetched.replace('Z','+00:00'))) if fetched else None
        if warning_cache and warning_cache[1].tzinfo is None:
            warning_cache = None
    except (ValueError, TypeError, AttributeError):
        warning_cache = None
    return adapter.build_evidence_bundle({'location':job.get('location') or {},
                                         'description':job['report']['description']},at,ROOT,
                                         adapter.warning_candidates(warning_cache,at), published=snapshot,
                                         warning_cache=warning_cache)


def verified_result(result, payload):
    if not isinstance(result,dict) or set(result) != {'assessment','provenance','evidence_bundle'}:
        raise ValueError('result_envelope')
    request = AssessmentRequest.model_validate_json(json.dumps(payload))
    request.report.description = redact(request.report.description)
    checked = validate_assessment(result['assessment'],request)
    if checked.model_dump() != result['assessment']:
        raise ValueError('normalized_result_mismatch')
    minimized = request.model_dump(mode='json',exclude={'request_reference','input_version','schema_version'})
    provenance = result['provenance']
    if (not isinstance(provenance,dict) or provenance.get('provider') != 'openai'
        or provenance.get('schema_version') != '1' or provenance.get('prompt_version') != PROMPT_VERSION
        or provenance.get('extraction_contract') != 'message-evidence-v2'
        or provenance.get('input_hash') != canonical_hash(minimized)
        or provenance.get('provider_input_hash') != canonical_hash(extraction_payload(request.report.description, request.evidence_bundle.checks))
        or provenance.get('evidence_ids') != [item.id for item in request.evidence_bundle.items]
        or result['evidence_bundle'] != request.evidence_bundle.model_dump(mode='json')):
        raise ValueError('result_provenance')
    generated = datetime.fromisoformat(provenance.get('generated_at','').replace('Z','+00:00'))
    if (generated.tzinfo is None or not isinstance(provenance.get('model'),str)
        or not 1<=len(provenance['model'])<=160 or type(provenance.get('duration_ms')) is not int
        or provenance['duration_ms']<0 or not isinstance(provenance.get('token_usage'),dict)):
        raise ValueError('result_metadata')
    for count in provenance['token_usage'].values():
        if count is not None and (type(count) is not int or count<0):
            raise ValueError('token_usage')
    return result


async def process_one(store, analyze, *, evidence_builder=monitoring_evidence):
    job = await store.claim()
    if job is None:
        return {'state':'idle'}
    stage = 'input_validation'
    try:
        if job.get('prompt_version') != PROMPT_VERSION:
            raise AssessmentError('invalid_input')
        try:
            snapshot = await store.monitoring(job) if hasattr(store, 'monitoring') else None
            bundle = evidence_builder(job,snapshot)
            bundle = EvidenceBundle.model_validate_json(json.dumps(bundle)).model_dump(mode='json')
        except Exception:
            bundle = {'items':[],'limitations':['Monitoring evidence unavailable. Review the original SOS.']}
        # A changed/reviewed/expired job cannot reach inference if sealing fails.
        stage = 'store_seal'
        bundle = await store.seal(job,bundle)
        stage = 'input_validation'
        payload = AssessmentRequest.model_validate_json(json.dumps({
            key: bundle if key=='evidence_bundle' else job[key]
            for key in ('request_reference','input_version','schema_version','report','evidence_bundle')
        })).model_dump(mode='json')
        stage = 'analysis'
        analyzed = await analyze(payload)
        stage = 'result_verification'
        result = verified_result(analyzed,payload)
    except (StoreError,httpx.HTTPError) as exc:
        log_failure(stage, exc)
        return {'state':'uncertain','error_code':'result_uncertain'}
    except Exception as exc:
        log_failure(stage, exc)
        code = exc.code if isinstance(exc,AssessmentError) else 'provider_timeout' if isinstance(exc,TimeoutError) else 'invalid_output'
        code = {'provider_refusal':'provider_refused','provider_incomplete':'provider_truncated',
                'provider_error':'provider_unavailable'}.get(code,code)
        if code not in SAFE_ERRORS:
            code = 'invalid_output'
        try:
            await store.fail(job,code)
        except Exception:
            return {'state':'uncertain','error_code':'result_uncertain'}
        return {'state':'failed','error_code':code}
    try:
        return await store.finish(job,result)
    except Exception as exc:
        log_failure('store_finish', exc)
        # A successful write with a lost reply must never trigger another model call.
        return {'state':'uncertain','error_code':'result_uncertain'}


class SupabaseSubmissionStore:
    def __init__(self,url,key,*,project_ref,transport=None):
        parsed = urlsplit(url)
        if (not project_ref or parsed.scheme!='https' or parsed.hostname!=f'{project_ref}.supabase.co'
            or parsed.port not in (None,443) or parsed.username or parsed.password
            or parsed.path not in ('','/') or parsed.query or parsed.fragment or not key):
            raise ValueError('trusted_supabase_configuration_required')
        self.client = httpx.AsyncClient(base_url=url.rstrip('/'),timeout=12,trust_env=False,
            follow_redirects=False,transport=transport,
            headers={'apikey':key,'Authorization':f'Bearer {key}','Content-Type':'application/json'})

    async def __aenter__(self):
        return self

    async def __aexit__(self,*args):
        await self.client.aclose()

    async def rpc(self,name,payload):
        try:
            response = await self.client.post('/rest/v1/rpc/'+name,json=payload)
            limit = 4_194_304 if name == 'get_sos_submission_monitoring' else 262144
            if response.status_code not in (200,204) or len(response.content)>limit:
                raise StoreError('application_command_unavailable')
            if response.status_code==204:
                return None
            return response.json()
        except (httpx.HTTPError,ValueError):
            raise StoreError('application_command_unavailable') from None

    async def claim(self):
        return await self.rpc('claim_saved_sos_ai_job',{})

    async def monitoring(self, job):
        return await self.rpc('get_sos_submission_monitoring', {'p_job_id':job['id'], 'p_lease_token':job['lease_token']})

    async def seal(self,job,bundle):
        return await self.rpc('set_saved_sos_ai_evidence',{'p_job_id':job['id'],
            'p_lease_token':job['lease_token'],'p_evidence_bundle':bundle})

    async def finish(self,job,result):
        return await self.rpc('finish_sos_ai_job',{'p_job_id':job['id'],
            'p_lease_token':job['lease_token'],'p_result':result})

    async def fail(self,job,code):
        return await self.rpc('fail_sos_ai_job',{'p_job_id':job['id'],
            'p_lease_token':job['lease_token'],'p_error_code':code,'p_retryable':False})

    async def warnings(self):
        try:
            response = await self.client.get('/rest/v1/weather_forecasts',params={
                'select':'selangor_warnings:selangor_warning_data,warnings_fetched_at','district_id':'eq.Ds057','limit':'1'})
            if response.status_code!=200 or len(response.content)>131072:
                return None
            rows = response.json()
            if len(rows)!=1 or not rows[0].get('warnings_fetched_at'):
                return None
            return rows[0]['selangor_warnings'],datetime.fromisoformat(rows[0]['warnings_fetched_at'].replace('Z','+00:00'))
        except (httpx.HTTPError,ValueError,KeyError,TypeError):
            return None


def fastapi_analyzer(url,token):
    parsed = urlsplit(url)
    if (parsed.scheme!='http' or parsed.hostname not in ('127.0.0.1','localhost','::1')
        or parsed.username or parsed.password or parsed.path not in ('','/') or parsed.query or parsed.fragment or not token):
        raise ValueError('private_loopback_service_required')
    async def analyze(payload):
        try:
            async with httpx.AsyncClient(timeout=40,trust_env=False,follow_redirects=False) as client:
                response = await client.post(url.rstrip('/')+'/v1/assess-sos',json=payload,
                                              headers={'Authorization':f'Bearer {token}'})
            if response.status_code!=200:
                code = 'authentication_failed' if response.status_code in (401,403) else 'service_unavailable'
                # Consume only explicitly allowed safe service codes, never log a body.
                try:
                    service_code = response.json().get('detail',{}).get('code')
                    if service_code in SAFE_ERRORS:
                        code = service_code
                except (ValueError,AttributeError):
                    pass
                raise AssessmentError(code)
            if len(response.content)>65536:
                raise AssessmentError('invalid_output')
            return response.json()
        except httpx.TimeoutException:
            raise AssessmentError('provider_timeout') from None
        except httpx.HTTPError:
            raise AssessmentError('service_unavailable') from None
    return analyze
