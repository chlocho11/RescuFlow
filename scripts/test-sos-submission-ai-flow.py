"""Local rollback: trusted Citizen submit -> automatic queue -> FastAPI -> Admin approve.

Uses the exact recorded FIRST-01 extraction through FixtureProvider, never OpenAI.
The existing pilot's loopback-only database and service guards stay intact.
"""
import argparse
import asyncio
import importlib.util
import json
import os
from pathlib import Path
import sys
import uuid

import psycopg
from psycopg.types.json import Jsonb

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'ai-service'))
from app.submission_worker import fastapi_analyzer, process_one
from tests.helpers import FixtureProvider


def module(name,path):
    spec=importlib.util.spec_from_file_location(name,path)
    result=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result


class PgStore:
    def __init__(self,db): self.db=db
    async def claim(self):
        return self.db.execute('select public.claim_saved_sos_ai_job()').fetchone()[0]
    async def warnings(self): return None
    async def seal(self,job,bundle):
        return self.db.execute('select public.set_saved_sos_ai_evidence(%s,%s,%s)',
            (job['id'],job['lease_token'],Jsonb(bundle))).fetchone()[0]
    async def finish(self,job,result):
        return self.db.execute('select public.finish_sos_ai_job(%s,%s,%s)',
            (job['id'],job['lease_token'],Jsonb(result))).fetchone()[0]
    async def fail(self,job,code):
        self.db.execute('select public.fail_sos_ai_job(%s,%s,%s,false)',(job['id'],job['lease_token'],code))


def run(failed=False):
    helper=module('submission_roundtrip_helper',ROOT/'scripts/test-ai-review-roundtrip.py')
    pilot=module('submission_pilot_guard',ROOT/'scripts/ai-local-worker.py')
    dsn=pilot.validate_local_dsn(os.environ['AI_LOCAL_DATABASE_URL'])
    fixture=json.loads((ROOT/'dev-mocks/coverage-synthetic-review.json').read_text())
    original=fixture['original']
    original['contact']={'fullName':'TEST ONLY Citizen','phone':'TEST ONLY contact'}
    provider_data=json.loads(json.loads((ROOT/'ai-service/evaluation/first-01-simple-live.json').read_text())['returned_text'])
    if failed: provider_data={'summary':'There are 999 people trapped.','reported_facts':[]}
    provider=FixtureProvider(provider_data)
    reviewer='TEST-ONLY-submission-reviewer-'+str(uuid.uuid4())
    citizen='TEST-ONLY-submission-citizen-'+str(uuid.uuid4())
    claims={'sub':citizen,'aud':'rescuflow','iss':'https://securetoken.google.com/rescuflow','email_verified':True}
    with psycopg.connect(**dsn,autocommit=True,connect_timeout=5) as db:
        with db.transaction(force_rollback=True),helper.local_service(provider,assessment_mode='message-only') as (url,token):
            # Run against the current migrated schema; preserve RPC/JSON contracts.
            if not db.execute("select exists(select 1 from information_schema.columns "
                    "where table_schema='public' and table_name='sos_ai_submission_settings' "
                    "and column_name='is_enabled')").fetchone()[0]:
                raise RuntimeError('Apply the complete current local schema before this test.')
            db.execute('update public.sos_ai_submission_settings set is_enabled=true')
            db.execute('insert into public.sos_reviewers(firebase_uid) values(%s)',(reviewer,))
            db.execute('set local role authenticated')
            db.execute("select set_config('request.jwt.claims',%s,true)",(json.dumps(claims),))
            key=uuid.uuid4()
            receipt=db.execute('select public.submit_citizen_sos(%s,%s,%s)',(citizen,key,Jsonb(original))).fetchone()[0]
            again=db.execute('select public.submit_citizen_sos(%s,%s,%s)',(citizen,key,Jsonb(original))).fetchone()[0]
            assert again==receipt
            reference=receipt['reference']
            db.execute('reset role')
            assert db.execute('select count(*) from public.sos_ai_jobs where sos_id=%s',(reference,)).fetchone()[0]==1
            outcome=asyncio.run(process_one(PgStore(db),fastapi_analyzer(url,token)))
            assert outcome['state']==('failed' if failed else 'succeeded'),outcome
            assert asyncio.run(process_one(PgStore(db),fastapi_analyzer(url,token)))=={'state':'idle'}
            assert len(provider.payloads)==1
            assert provider.payloads==[{'message':original['description']}]
            db.execute('set local role authenticated')
            db.execute("select set_config('request.jwt.claims',%s,true)",(json.dumps({**claims,'sub':reviewer}),))
            result=db.execute('select public.get_sos_ai_assessment(%s)',(reference,)).fetchone()[0]
            assert result['state']==outcome['state']
            stored=db.execute('select original_report_data,sos_status from public.citizen_sos_requests where sos_id=%s',(reference,)).fetchone()
            assert stored==(original,'under_review')
            db.execute("select public.review_citizen_sos_with_priority(%s,'approved','','medium','TEST ONLY review confirmed safe waiting point')",(reference,))
            assert db.execute('select sos_status,public.priority_level(r) from public.citizen_sos_requests r where sos_id=%s',(reference,)).fetchone()==('approved','medium')
            db.execute('reset role')
            decision=db.execute('select suggested_priority,confirmed_priority,reviewer_firebase_uid from public.sos_review_decisions where sos_id=%s',(reference,)).fetchone()
            assert decision==('high','medium',reviewer)
            exported={'original':original,'assessment':result,'decision':{'suggested':'high','confirmed':'medium'},
                      'verification':'Controlled local trusted submit, automatic queue, authenticated loopback FastAPI, saved Admin read, approval; rollback'}
        assert db.execute('select count(*) from public.citizen_sos_requests where citizen_firebase_uid=%s',(citizen,)).fetchone()[0]==0
    return exported


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--failure',action='store_true')
    parser.add_argument('--output',type=Path)
    args=parser.parse_args()
    result=run(args.failure)
    if args.output:
        with args.output.open('x',encoding='utf8') as file: json.dump(result,file,ensure_ascii=False,indent=2)
    print('Passed: Citizen receipt/idempotency, automatic queue, one fixture extraction, private Admin read, reasoned approval, original integrity, rollback.')
