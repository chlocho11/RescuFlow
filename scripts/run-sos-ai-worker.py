"""Bounded saved-SOS worker. Defaults to an offline configuration check.

The existing loopback FastAPI service must run in message-only mode. Never run
--execute-approved-run without the owner's separate numeric provider allowance.
No provider, service-role key or activation switch is enabled by this script.
"""
import argparse
import asyncio
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'ai-service'))
from app.submission_worker import SupabaseSubmissionStore, fastapi_analyzer, process_one


def configuration():
    required = ('SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','AI_SUPABASE_PROJECT_REF',
                'AI_SERVICE_URL','AI_SERVICE_TOKEN','AI_SERVICE_TOKEN_EXPIRES_AT')
    missing = [key for key in required if not os.getenv(key)]
    if missing:
        raise ValueError('missing_configuration: '+', '.join(missing))
    expiry = datetime.fromisoformat(os.environ['AI_SERVICE_TOKEN_EXPIRES_AT'].replace('Z','+00:00'))
    if expiry.tzinfo is None or expiry<=datetime.now(timezone.utc):
        raise ValueError('service_token_expired')
    if os.getenv('AI_SUBMISSION_WORKER_ENABLED')!='true' or os.getenv('AI_PROVIDER_ENABLED')!='true':
        raise ValueError('worker_and_provider_must_be_explicitly_enabled_after_budget_approval')
    if os.getenv('AI_ASSESSMENT_MODE')!='message-only':
        raise ValueError('message_only_service_required')


async def run(args):
    configuration()
    analyzer = fastapi_analyzer(os.environ['AI_SERVICE_URL'],os.environ['AI_SERVICE_TOKEN'])
    async with SupabaseSubmissionStore(os.environ['SUPABASE_URL'],os.environ['SUPABASE_SERVICE_ROLE_KEY'],
            project_ref=os.environ['AI_SUPABASE_PROJECT_REF']) as store:
        processed = idle = 0
        while processed<args.max_jobs and idle<args.max_idle_polls:
            result = await process_one(store,analyzer)
            print(json.dumps(result),flush=True)  # State/safe code/assessment ID only.
            if result['state']=='idle':
                idle+=1
                await asyncio.sleep(args.poll_seconds)
            else:
                processed+=1
                idle=0
                if result['state']=='uncertain':
                    break


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--execute-approved-run',action='store_true')
    parser.add_argument('--max-jobs',type=int,default=1)
    parser.add_argument('--poll-seconds',type=int,default=5)
    parser.add_argument('--max-idle-polls',type=int,default=12)
    args=parser.parse_args()
    if not 1<=args.max_jobs<=20 or not 5<=args.poll_seconds<=60 or not 1<=args.max_idle_polls<=120:
        parser.error('Use 1–20 jobs, 5–60 poll seconds and 1–120 idle polls')
    if not args.execute_approved_run:
        print('Offline preflight only. No database claim, network request or provider call.')
        try:
            configuration()
        except (ValueError,KeyError) as exc:
            print(str(exc))
        return
    try:
        asyncio.run(run(args))
    except Exception:
        print('Worker stopped: configuration, transport or application command unavailable. No automatic retry.',file=sys.stderr)
        raise SystemExit(1) from None


if __name__=='__main__':
    main()
