"""Wait for one TEST ONLY browser SOS and process it under a single-call guard.

Default is offline. A live session needs explicit owner approval and --execute.
Credentials, user text and returned model text are never written to session logs.
"""
import argparse
import asyncio
from datetime import datetime,timedelta,timezone
import json
from pathlib import Path
import re
import secrets
import socket
import sys
import time

import httpx
from openai import AsyncOpenAI
import uvicorn

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'ai-service'))
from app.assessment import AssessmentError
from app.main import create_app
from app.openai_provider import OpenAIProvider
from app.submission_worker import SupabaseSubmissionStore,StoreError,fastapi_analyzer,process_one
from evaluation.run_first01 import MODEL,SingleRequest


class OneTestProvider:
    model=MODEL
    def __init__(self,key,upstream=None):
        self.key=key
        self.upstream=upstream
        self.used=False
        self.guard=None
        self.provider=None

    async def generate(self,payload,output_type,instructions):
        if (self.used or set(payload)!={'message'} or not isinstance(payload['message'],str)
                or not payload['message'].upper().startswith('TEST ONLY')):
            raise AssessmentError('provider_unavailable')
        self.used=True
        self.guard=SingleRequest(payload['message'],self.upstream or httpx.AsyncHTTPTransport(retries=0),case_id='LOCALHOST-BROWSER-ONE')
        client=httpx.AsyncClient(transport=self.guard,follow_redirects=False,trust_env=False)
        self.provider=OpenAIProvider(self.key,MODEL)
        await self.provider.client.close()
        self.provider.client=AsyncOpenAI(api_key=self.key,base_url='https://api.openai.com/v1',
                                        http_client=client,timeout=30,max_retries=0)
        return await self.provider.generate(payload,output_type,instructions)

    async def close(self):
        if self.provider:
            await self.provider.client.close()


class BrowserTestStore(SupabaseSubmissionStore):
    reference=None
    async def read(self,path,params):
        # Only harmless reads recover automatically. A lost command reply must
        # never cause a second claim, inference or result write.
        for attempt in range(3):
            try:
                response=await self.client.get(path,params=params)
                if response.status_code<500:return response
            except httpx.TransportError:
                pass
            if attempt<2:await asyncio.sleep(.25*(attempt+1))
        raise StoreError('queue_read_connection_unavailable')

    async def pause_intake(self):
        # Setting false is idempotent, including after a lost HTTP reply.
        for attempt in range(3):
            try:
                response=await self.client.patch('/rest/v1/sos_ai_submission_settings',params={'singleton_key':'eq.true'},
                    json={'is_enabled':False},headers={'Prefer':'return=representation'})
                if response.status_code==200:
                    rows=response.json()
                    if isinstance(rows,list) and len(rows)==1 and rows[0].get('is_enabled') is False:return True
                if response.status_code in (401,403):return False
            except (httpx.TransportError,ValueError):
                pass
            if attempt<2:await asyncio.sleep(.25*(attempt+1))
        return False

    async def claim(self):
        response=await self.read('/rest/v1/sos_ai_jobs',params={
            'select':'reference:sos_id,report:report_data','job_origin':'eq.submission','job_status':'eq.queued',
            'order':'created_at.asc,job_id.asc','limit':'1'})
        if response.status_code!=200:raise StoreError('queue_unavailable')
        candidates=response.json()
        if not candidates:return None
        expected=candidates[0]
        if not expected['report']['description'].upper().startswith('TEST ONLY'):
            raise StoreError('unlabelled_report_waiting_no_model_call')
        job=await super().claim()
        if job and job['request_reference']!=expected['reference']:
            raise StoreError('queue_changed_no_model_call')
        if job:self.reference=job['request_reference']
        return job


def environment():
    result={}
    for line in (ROOT/'ai-service/.env').read_text(encoding='utf8').splitlines():
        if line.strip() and not line.lstrip().startswith('#') and '=' in line:
            key,value=line.split('=',1);result[key.strip()]=value.strip().strip('"\'')
    return result


async def session(args):
    folder=ROOT/'ai-service/evaluation/results'/args.run_id
    folder.mkdir(parents=True,exist_ok=True)
    # An existing session cannot be restarted under the same allowance.
    with (folder/'session.lock').open('x') as lock:lock.write('one browser test only')
    state={'state':'preparing','max_calls':1,'max_cost_usd':'0.03','paid_retries':0,
           'expires_at':(datetime.now(timezone.utc)+timedelta(minutes=args.minutes)).isoformat()}
    def save():
        (folder/'session.json').write_text(json.dumps(state,indent=2),encoding='utf8')
    save()
    env=environment()
    provider=OneTestProvider(env['OPENAI_API_KEY'])
    token=secrets.token_urlsafe(32)
    sock=socket.socket();sock.bind(('127.0.0.1',0));sock.listen()
    app=create_app(token=token,expires_at=datetime.now(timezone.utc)+timedelta(minutes=args.minutes+2),
                   provider=provider,assessment_mode='message-only')
    server=uvicorn.Server(uvicorn.Config(app,log_level='error',access_log=False))
    task=asyncio.create_task(server.serve(sockets=[sock]))
    activated=False
    async with BrowserTestStore(env['SUPABASE_URL'],env['SUPABASE_SERVICE_ROLE_KEY'],project_ref=env['AI_SUPABASE_PROJECT_REF']) as store:
        try:
            for _ in range(250):
                if server.started:break
                await asyncio.sleep(.02)
            if not server.started:raise StoreError('local_service_unavailable')
            settings=await store.read('/rest/v1/sos_ai_submission_settings',params={'select':'enabled:is_enabled','singleton_key':'eq.true'})
            pending=await store.read('/rest/v1/sos_ai_jobs',params={'select':'id:job_id','job_origin':'eq.submission','job_status':'in.(queued,processing)','limit':'1'})
            if settings.status_code!=200 or settings.json()!=[{'enabled':False}] or pending.status_code!=200 or pending.json():
                raise StoreError('existing_processing_requires_review')
            activated=True  # Also pause if activation succeeds but its reply is lost.
            enabled=await store.client.patch('/rest/v1/sos_ai_submission_settings',params={'singleton_key':'eq.true','is_enabled':'eq.false'},
                json={'is_enabled':True},headers={'Prefer':'return=representation'})
            if enabled.status_code!=200 or len(enabled.json())!=1 or not enabled.json()[0]['is_enabled']:
                raise StoreError('intake_activation_unconfirmed')
            activated=True
            state['state']='ready';save()
            print('READY: one TEST ONLY SOS from localhost; US$0.03 maximum; no retries.',flush=True)
            deadline=time.monotonic()+args.minutes*60
            analyzer=fastapi_analyzer(f'http://127.0.0.1:{sock.getsockname()[1]}',token)
            while time.monotonic()<deadline:
                outcome=await process_one(store,analyzer)
                if outcome['state']!='idle':
                    state.update(state='processed',reference=store.reference,outcome=outcome)
                    break
                await asyncio.sleep(5)
            else:state['state']='timed_out'
        except Exception as exc:
            code=str(exc) if isinstance(exc,StoreError) else type(exc).__name__
            state.update(state='stopped',reason=code if re.fullmatch(r'[A-Za-z_]{1,80}',code) else 'unexpected_failure')
        finally:
            if activated:
                state['intake_paused']=await store.pause_intake()
            else:state['intake_paused']=True
            if provider.guard:
                state['provider']={k:v for k,v in provider.guard.report.items() if k!='returned_text'}
            else:state['provider']={'attempts':0,'cost_usd':'0'}
            save()
            server.should_exit=True
            await task
            await provider.close()
    print(json.dumps(state,indent=2),flush=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--execute',action='store_true')
    parser.add_argument('--run-id',default='browser-one-01')
    parser.add_argument('--minutes',type=int,default=15)
    args=parser.parse_args()
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]{0,31}',args.run_id) or not 1<=args.minutes<=30:
        parser.error('Use a safe run ID and 1–30 minutes')
    if args.execute:asyncio.run(session(args))
    else:print('Offline only. No activation, network request or provider call. Use --execute only for an approved one-call test.')
