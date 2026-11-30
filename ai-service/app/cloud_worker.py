"""Request-driven private SOS worker for Cloud Run; offline until activated.

The authenticated wake contains no Citizen data. All work completes before the
HTTP response so request-based hosting may scale to zero safely between wakes.
"""
import argparse
import asyncio
import hmac
import json
import os
import re
import secrets
from urllib.parse import urlsplit

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
import httpx
import uvicorn

from app.assessment import AssessmentError
from app.main import create_app
from app.submission_worker import SAFE_ERRORS, process_one


def configuration_ready(env):
    try:
        parsed=urlsplit(env['SUPABASE_URL'])
        project=env['AI_SUPABASE_PROJECT_REF']
        return (env.get('AI_RUNTIME_ENABLED')=='true' and len(env['AI_DISPATCH_TOKEN'])>=32
            and bool(env['OPENAI_API_KEY']) and bool(env['SUPABASE_SERVICE_ROLE_KEY'])
            and re.fullmatch(r'[a-z0-9][a-z0-9-]{0,63}',env['AI_BUDGET_ID']) is not None
            and parsed.scheme=='https' and parsed.hostname==f'{project}.supabase.co'
            and not parsed.username and not parsed.password and parsed.port in (None,443)
            and parsed.path in ('','/') and not parsed.query and not parsed.fragment)
    except (KeyError,TypeError,ValueError):return False


async def run_one(env,*,store_factory=None,provider_factory=None,processor=process_one,process_timeout=75):
    if store_factory is None:
        from app.cloud_store import CloudStore
        store_factory=CloudStore
    if provider_factory is None:
        from app.runtime_budget import BudgetedProvider
        provider_factory=BudgetedProvider
    async with store_factory(env['SUPABASE_URL'],env['SUPABASE_SERVICE_ROLE_KEY'],
            project_ref=env['AI_SUPABASE_PROJECT_REF'],budget_id=env['AI_BUDGET_ID']) as store:
        if not await store.ledger.available():return {'state':'budget_limit'}
        provider=provider_factory(env['OPENAI_API_KEY'],store.ledger)
        token=secrets.token_urlsafe(32)
        private_app=create_app(token=token,expires_at=store.ledger.expires_at,
            provider=provider,assessment_mode='message-only')
        try:
            async with httpx.AsyncClient(transport=httpx.ASGITransport(app=private_app),
                    base_url='http://private-ai',timeout=45,trust_env=False,follow_redirects=False) as client:
                async def analyze(payload):
                    response=await client.post('/v1/assess-sos',json=payload,
                        headers={'Authorization':'Bearer '+token})
                    if response.status_code!=200:
                        code='service_unavailable'
                        try:
                            proposed=response.json().get('detail',{}).get('code')
                            if proposed in SAFE_ERRORS:code=proposed
                        except (ValueError,AttributeError):pass
                        raise AssessmentError(code)
                    if len(response.content)>65536:raise AssessmentError('invalid_output')
                    return response.json()
                try:
                    async with asyncio.timeout(process_timeout):
                        return await processor(store,analyze)
                except TimeoutError:
                    # Cancellation is awaited before responding; a provider or
                    # save with an unknown outcome must never be retried here.
                    return {'state':'uncertain','error_code':'result_uncertain'}
        finally:
            await provider.close()


def create_cloud_app(env=None,*,process_callback=None):
    env=dict(os.environ if env is None else env)
    callback=run_one if process_callback is None else process_callback
    app=FastAPI(docs_url=None,redoc_url=None,openapi_url=None)
    gate=asyncio.Lock()

    @app.get('/health')
    async def health():
        # This is a configuration/liveness signal, not a database/budget check.
        return {'status':'configuration_ready' if configuration_ready(env) else 'unavailable'}

    @app.post('/internal/process-one')
    async def wake(request:Request):
        if not configuration_ready(env):return JSONResponse({'state':'unavailable'},status_code=503)
        if not hmac.compare_digest(request.headers.get('authorization','').encode('utf8'),
                ('Bearer '+env['AI_DISPATCH_TOKEN']).encode('utf8')):
            return JSONResponse({'state':'unauthorized'},status_code=401)
        # Authenticate before reading a possibly large/untrusted body. Wakes
        # identify no report: trusted commands choose and authorize the job.
        body=bytearray()
        async for chunk in request.stream():
            body.extend(chunk)
            if len(body)>1024:return JSONResponse({'state':'payload_too_large'},status_code=413)
        try:
            payload=json.loads(body)
            if payload!={} or not isinstance(payload,dict):raise ValueError()
        except (ValueError,UnicodeDecodeError):
            return JSONResponse({'state':'invalid_input'},status_code=400)
        if gate.locked():return JSONResponse({'state':'busy'},status_code=202)
        async with gate:
            try:
                result=await callback(env)
                state=result.get('state')
                if state not in {'succeeded','failed','idle','uncertain','budget_limit'}:
                    raise ValueError()
                return {'state':state}
            except Exception:
                # No raw SOS, provider body, service credential or traceback is
                # returned. A lost command reply never repeats inference here.
                return JSONResponse({'state':'unavailable'},status_code=503)

    return app


def main(argv=None,*,env=None):
    parser=argparse.ArgumentParser(description=__doc__)
    modes=parser.add_mutually_exclusive_group()
    modes.add_argument('--serve',action='store_true')
    modes.add_argument('--check',action='store_true')
    args=parser.parse_args(argv)
    env=dict(os.environ if env is None else env)
    if not args.serve:
        print(json.dumps({'state':'offline_preflight','activation_enabled':env.get('AI_RUNTIME_ENABLED')=='true'}))
        return 0
    try:
        port=int(env.get('PORT','8080'))
        if not 1<=port<=65535:raise ValueError()
    except ValueError:
        print('Cloud worker unavailable: invalid port configuration.')
        return 2
    uvicorn.run(create_cloud_app(env),host='0.0.0.0',port=port,access_log=False,log_level='critical')
    return 0


if __name__=='__main__':raise SystemExit(main())
