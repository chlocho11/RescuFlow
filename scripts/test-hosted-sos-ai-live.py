"""One approved synthetic saved-SOS live test. Default: offline SDK preflight.

One fixed message, one guarded model request, no retry; private intake is paused
in finally. Management SQL uses synthetic claims, not a real Citizen browser.
"""
import argparse
import asyncio
from datetime import datetime, timedelta, timezone
import importlib.util
import json
import os
import re
from pathlib import Path
import secrets
import socket
import subprocess
import sys
import uuid

import httpx
from openai import AsyncOpenAI
import uvicorn

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'ai-service'))
from app.main import create_app
from app.openai_provider import OpenAIProvider
from app.submission_worker import SupabaseSubmissionStore, fastapi_analyzer, process_one
from evaluation.run_first01 import SingleRequest, MODEL, evaluate

CLI='C:/Users/chloe/AppData/Local/npm-cache/_npx/aa8e5c70f9d8d161/node_modules/@supabase/cli-windows-x64/bin/supabase.exe'
FOLDER=ROOT/'docs/reports/evidence/2026-11-30-intake-activation'


def server_environment():
    values={}
    for line in (ROOT/'ai-service/.env').read_text(encoding='utf8').splitlines():
        if line.strip() and not line.lstrip().startswith('#') and '=' in line:
            key,value=line.split('=',1)
            values[key.strip()]=value.strip().strip('"\'')
    return values


def management(file,read_only=False):
    result=subprocess.run([CLI,'db','query','--remote=hakzfybequdjnkczexhy','--file',str(file),
        '--output','json','--read-only' if read_only else '--yes'],cwd=ROOT,capture_output=True,text=True,timeout=40)
    if result.returncode:
        raise RuntimeError('trusted_test_command_failed')
    return json.loads(result.stdout)


def prepare_claim():
    original=json.loads((ROOT/'dev-mocks/coverage-synthetic-review.json').read_text())['original']
    original['location']['address']='TEST ONLY live automatic-intake check — synthetic Klang location'
    uid='TEST-ONLY-LIVE-INTAKE-'+str(uuid.uuid4())
    key=str(uuid.uuid4())
    claims={'sub':uid,'aud':'rescuflow','iss':'https://securetoken.google.com/rescuflow','email_verified':True}
    file=FOLDER/'live-submit-and-claim.sql'
    # Activation, trusted synthetic submission and claim occur together. Other
    # sessions continue seeing disabled until this transaction has its own job.
    file.write_text(f"""begin;
do $guard$ begin
  perform 1 from public.sos_ai_submission_settings where singleton_key for update;
  if (select is_enabled from public.sos_ai_submission_settings where singleton_key) then raise exception 'Intake must initially be paused'; end if;
  if exists(select 1 from public.sos_ai_jobs where job_origin='submission' and job_status in ('queued','processing')) then raise exception 'Existing intake work requires separate review'; end if;
end $guard$;
update public.sos_ai_submission_settings set is_enabled=true where singleton_key;
set local role authenticated;
select set_config('request.jwt.claims',$claims${json.dumps(claims)}$claims$,true);
select public.submit_citizen_sos('{uid}','{key}',$original${json.dumps(original)}$original$::jsonb) as receipt;
reset role;
select public.claim_saved_sos_ai_job() as claimed;
commit;""",encoding='utf8')
    response=management(file)
    jobs=[row['claimed'] for row in response.get('rows',[]) if row.get('claimed')]
    if len(jobs)!=1 or jobs[0]['report']['description']!=original['description']:
        raise RuntimeError('expected_synthetic_claim_unavailable')
    return original,jobs[0]


class PreclaimedStore(SupabaseSubmissionStore):
    def __init__(self,*args,job,**kwargs):
        super().__init__(*args,**kwargs)
        self.job=job
    async def claim(self):
        job,self.job=self.job,None
        return job


async def live():
    result_path=FOLDER/'live-result.json'
    if result_path.exists():
        raise RuntimeError('test_already_recorded_no_paid_retry')
    env=server_environment()
    for name in ('OPENAI_API_KEY','SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','AI_SUPABASE_PROJECT_REF'):
        if not env.get(name):raise RuntimeError('missing_server_configuration')
    message=json.loads((ROOT/'dev-mocks/coverage-synthetic-review.json').read_text())['original']['description']
    guard=SingleRequest(message,httpx.AsyncHTTPTransport(retries=0),case_id='SAVED-SOS-LIVE-01')
    report={'started_at':datetime.now(timezone.utc).isoformat(),'reference':None,'outcome':'not_started',
            'submission_method':'Trusted command with synthetic claims; not Firebase Citizen browser',
            'max_calls':1,'max_cost_usd':'0.03','paid_retries':0}
    provider=OpenAIProvider(env['OPENAI_API_KEY'],MODEL)
    await provider.client.close()
    client=httpx.AsyncClient(transport=guard,follow_redirects=False,trust_env=False)
    provider.client=AsyncOpenAI(api_key=env['OPENAI_API_KEY'],base_url='https://api.openai.com/v1',
                              http_client=client,timeout=30,max_retries=0)
    token=secrets.token_urlsafe(32)
    sock=socket.socket();sock.bind(('127.0.0.1',0));sock.listen()
    app=create_app(token=token,expires_at=datetime.now(timezone.utc)+timedelta(minutes=5),
                   provider=provider,assessment_mode='message-only')
    server=uvicorn.Server(uvicorn.Config(app,log_level='error',access_log=False))
    server_task=asyncio.create_task(server.serve(sockets=[sock]))
    try:
        for _ in range(250):
            if server.started:break
            if server_task.done():raise RuntimeError('local_service_unavailable')
            await asyncio.sleep(.02)
        if not server.started:raise RuntimeError('local_service_unavailable')
        original,job=prepare_claim()
        report.update(reference=job['request_reference'],original=original)
        async with PreclaimedStore(env['SUPABASE_URL'],env['SUPABASE_SERVICE_ROLE_KEY'],
                project_ref=env['AI_SUPABASE_PROJECT_REF'],job=job) as store:
            outcome=await process_one(store,fastapi_analyzer(f'http://127.0.0.1:{sock.getsockname()[1]}',token))
            report['outcome']=outcome
            report['second_pass']=await process_one(store,fastapi_analyzer(f'http://127.0.0.1:{sock.getsockname()[1]}',token))
            # Persist only public test accounting, never lease tokens or credentials.
    except Exception:
        report['outcome']='test_stopped_no_retry'
    finally:
        pause=FOLDER/'pause-intake.sql'
        pause.write_text("update public.sos_ai_submission_settings set is_enabled=false where singleton_key; select is_enabled as intake_enabled from public.sos_ai_submission_settings where singleton_key;",encoding='utf8')
        try:
            paused=management(pause)
            report['intake_paused']=any(row.get('intake_enabled') is False for row in paused.get('rows',[]))
        except Exception:
            report['intake_paused']=False
        report['provider']=guard.report
        result_path.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
        server.should_exit=True
        await server_task
        await provider.client.close()
    print(json.dumps({key:report[key] for key in ('reference','outcome','intake_paused')},indent=2))
    print(json.dumps(guard.report,ensure_ascii=False,indent=2))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--execute-approved-one',action='store_true')
    parser.add_argument('--run-id',default='initial',help='A separately approved run; old evidence is never overwritten')
    args=parser.parse_args()
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]{0,31}',args.run_id):
        parser.error('Use a short lowercase run ID with letters, digits and hyphens')
    if args.run_id!='initial':
        FOLDER=FOLDER/args.run_id
    FOLDER.mkdir(parents=True,exist_ok=True)
    if args.execute_approved_one:
        asyncio.run(live())
    else:
        report=asyncio.run(evaluate())
        assert report['attempts']==0 and report['status']=='offline_preflight_passed'
        print(json.dumps(report,indent=2))
