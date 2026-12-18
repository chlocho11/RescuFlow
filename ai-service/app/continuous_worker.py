"""Continuous private SOS worker. Offline by default; activation is explicit.

Run one replica with a persistent, separately initialized spending ledger. The
browser never calls this service and no port is published by the container.
"""
import argparse
import asyncio
from contextlib import nullcontext
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import secrets
import signal
import socket
import sys

import httpx
import uvicorn

from app.main import create_app
from app.submission_worker import SupabaseSubmissionStore, StoreError, fastapi_analyzer, process_one


def event(state, **values):
    # Callers supply only fixed states and numeric accounting, never raw errors.
    print(json.dumps({'state':state,**values}),flush=True)


class IntakeAlreadyActive(StoreError):
    pass


class RuntimeStore(SupabaseSubmissionStore):
    async def read(self,path,params):
        for attempt in range(3):
            try:
                response=await self.client.get(path,params=params)
                if response.status_code<500:return response
            except httpx.TransportError:
                pass
            if attempt<2:await asyncio.sleep(.25*(attempt+1))
        raise StoreError('safe_read_unavailable')

    async def set_intake(self,enabled):
        # Disabling is safely repeatable. An activation with a lost reply is
        # handled by the caller's unconditional cleanup rather than a retry.
        for attempt in range(1 if enabled else 3):
            try:
                response=await self.client.patch('/rest/v1/sos_ai_submission_settings',
                    params={'singleton_key':'eq.true',**({'is_enabled':'eq.false'} if enabled else {})},json={'is_enabled':enabled},
                    headers={'Prefer':'return=representation'})
                if response.status_code==200:
                    rows=response.json()
                    if enabled and rows==[]:raise IntakeAlreadyActive('intake_already_active')
                    if isinstance(rows,list) and len(rows)==1 and rows[0].get('is_enabled') is enabled:return True
                if response.status_code in (401,403):return False
            except (httpx.TransportError,ValueError,AttributeError):
                pass
            if not enabled and attempt<2:await asyncio.sleep(.25*(attempt+1))
        return False


async def consume(store,analyzer,ledger,stop,*,poll_seconds=30,process=process_one):
    """Reuse the trusted one-attempt worker, checking funding before each claim."""
    while not stop.is_set():
        if not ledger.available():return 'budget_limit'
        try:
            outcome=await process(store,analyzer)
        except (StoreError,httpx.HTTPError):
            # A claim is a mutation. Its lost reply cannot be retried here.
            return 'manual_check_required'
        state=outcome.get('state')
        if state=='uncertain':return 'manual_check_required'
        if state not in ('idle','succeeded','failed'):return 'manual_check_required'
        if state!='idle':event('case_'+state)
        if state=='idle':
            try:await asyncio.wait_for(stop.wait(),timeout=poll_seconds)
            except asyncio.TimeoutError:pass
    return 'stopped'


async def manage_intake(store,analyzer,ledger,stop,*,poll_seconds=30,process=process_one):
    """Always pause after attempted activation, including a lost HTTP reply."""
    attempted=False
    reason='manual_check_required'
    paused=True
    try:
        if not ledger.available():reason='budget_limit'
        elif stop.is_set():reason='stopped'
        else:
            settings=await store.read('/rest/v1/sos_ai_submission_settings',
                {'select':'enabled:is_enabled','singleton_key':'eq.true'})
            if settings.status_code!=200 or len(settings.json())!=1:
                raise StoreError('intake_configuration_unavailable')
            if settings.json()[0].get('enabled') is not False:
                return 'intake_already_active',False,False
            attempted=True
            if not await store.set_intake(True):raise StoreError('activation_unconfirmed')
            event('ready',poll_seconds=poll_seconds)
            reason=await consume(store,analyzer,ledger,stop,poll_seconds=poll_seconds,process=process)
    except IntakeAlreadyActive:
        attempted=False
        paused=False
        reason='intake_already_active'
    except Exception:
        reason='manual_check_required'
    finally:
        if attempted:paused=await store.set_intake(False)
    return reason,paused,attempted


def runtime_configuration(env):
    if env.get('AI_RUNTIME_ENABLED')!='true':raise ValueError('activation_not_approved')
    for name in ('OPENAI_API_KEY','SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','AI_SUPABASE_PROJECT_REF'):
        if not env.get(name):raise ValueError('server_configuration_missing')
    seconds=int(env.get('AI_POLL_SECONDS','30'))
    if not 5<=seconds<=300:raise ValueError('invalid_poll_interval')
    return seconds


async def serve(env,ledger,policy):
    from app.runtime_budget import BudgetedProvider
    seconds=runtime_configuration(env)
    stop=asyncio.Event()
    loop=asyncio.get_running_loop()
    previous={}
    for signum in (signal.SIGINT,signal.SIGTERM):
        try:
            previous[signum]=signal.getsignal(signum)
            signal.signal(signum,lambda *_:loop.call_soon_threadsafe(stop.set))
        except (ValueError,OSError):pass
    provider=BudgetedProvider(env['OPENAI_API_KEY'],ledger)
    token=secrets.token_urlsafe(32)
    sock=socket.socket()
    sock.bind(('127.0.0.1',0));sock.listen()
    server=uvicorn.Server(uvicorn.Config(create_app(token=token,expires_at=policy.expires_at,
        provider=provider,assessment_mode='message-only'),log_level='critical',access_log=False))
    # The outer worker owns graceful shutdown, so intake is paused before the
    # private service is stopped. No second process or public listener exists.
    server.capture_signals=nullcontext
    task=asyncio.create_task(server.serve(sockets=[sock]))
    activation_attempted=False
    pause_confirmed=True
    reason='startup_failed'
    try:
        async with RuntimeStore(env['SUPABASE_URL'],env['SUPABASE_SERVICE_ROLE_KEY'],
                project_ref=env['AI_SUPABASE_PROJECT_REF']) as store:
            try:
                for _ in range(250):
                    if server.started or task.done() or stop.is_set():break
                    await asyncio.sleep(.02)
                if not server.started:raise StoreError('private_service_unavailable')
                reason,pause_confirmed,activation_attempted=await manage_intake(store,
                    fastapi_analyzer(f'http://127.0.0.1:{sock.getsockname()[1]}',token),
                    ledger,stop,poll_seconds=seconds)
            except Exception:
                reason='manual_check_required'
            finally:
                event(reason,intake_paused=pause_confirmed)
    finally:
        server.should_exit=True
        try:await asyncio.wait_for(task,timeout=10)
        except (asyncio.TimeoutError,asyncio.CancelledError):task.cancel()
        await provider.close()
        sock.close()
        if reason!='stopped' and pause_confirmed and (activation_attempted or reason=='budget_limit'):
            # Keep the exhausted/uncertain worker stopped without a restart
            # loop that might imply a fresh allowance. Renewal is explicit.
            event('paused_requires_operator')
            await stop.wait()
        for signum,handler in previous.items():
            signal.signal(signum,handler)
    return 0 if pause_confirmed else 1


def main(argv=None,*,env=None):
    parser=argparse.ArgumentParser(description=__doc__)
    modes=parser.add_mutually_exclusive_group()
    modes.add_argument('--run',action='store_true')
    modes.add_argument('--initialize-budget',action='store_true')
    modes.add_argument('--status',action='store_true')
    modes.add_argument('--check',action='store_true')
    args=parser.parse_args(argv)
    env=os.environ if env is None else env
    if not (args.run or args.initialize_budget or args.status):
        event('offline_preflight',activation_enabled=env.get('AI_RUNTIME_ENABLED')=='true')
        return 0
    try:
        if args.run:runtime_configuration(env)
        from app.runtime_budget import BudgetLedger, BudgetPolicy
        policy=BudgetPolicy.from_environment(env,allow_expired=args.status)
        path=Path(env.get('AI_BUDGET_PATH','/var/lib/rescuflow/budget.json'))
        with BudgetLedger(path,policy,initialize=args.initialize_budget) as ledger:
            if args.run:return asyncio.run(serve(env,ledger,policy))
            event('budget_initialized' if args.initialize_budget else 'budget_status',budget=ledger.status())
        return 0
    except Exception:
        print('Worker unavailable: activation, server configuration or persistent budget requires review. No automatic allowance reset.',file=sys.stderr)
        return 2


if __name__=='__main__':
    raise SystemExit(main())
