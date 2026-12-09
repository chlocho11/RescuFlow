"""Explicit one-call localhost PPS trial. Never deploy or auto-renew this allowance."""
import argparse
from datetime import datetime, timedelta, timezone
from decimal import Decimal
import json
import os
from pathlib import Path
import re
import secrets

from app.runtime_budget import BudgetLedger, BudgetPolicy

ROOT=Path(__file__).resolve().parents[1]
PRIVATE=ROOT/'.pps-ai-runtime'
CONFIG=PRIVATE/'.env.runtime.json'

def prepare():
    PRIVATE.mkdir(exist_ok=True)
    options=json.loads((PRIVATE/'approved-options.json').read_text(encoding='utf-8'))
    if len(options)!=1:
        raise ValueError('one_nearest_pps_required')
    if CONFIG.exists():
        config=json.loads(CONFIG.read_text(encoding='utf-8'))
        if config['options']!=options:
            raise ValueError('existing_trial_input_differs')
    else:
        config={'id':'pps-first-live-20261201','expiresAt':(datetime.now(timezone.utc)+timedelta(hours=2)).isoformat(),
                'token':secrets.token_urlsafe(32),'port':8766,'options':options}
        policy=BudgetPolicy(config['id'],Decimal('0.03'),1,datetime.fromisoformat(config['expiresAt']))
        with BudgetLedger(PRIVATE/'budget.json',policy,initialize=True):pass
        CONFIG.write_text(json.dumps(config),encoding='utf-8')
    connection=ROOT.parent/'scripts'/'.pps-snapshots'/'.env.pps-connection'
    connection.parent.mkdir(exist_ok=True)
    connection.write_text(json.dumps({'PPS_AI_SERVICE_ENABLED':'true','PPS_AI_SERVICE_URL':f"http://127.0.0.1:{config['port']}",
                                     'PPS_AI_SERVICE_TOKEN':config['token']}),encoding='utf-8')
    return config

def serve():
    config=json.loads(CONFIG.read_text(encoding='utf-8'))
    # Read only the existing provider key. Never print, duplicate or reconfigure SOS settings.
    text=(ROOT/'.env').read_text(encoding='utf-8-sig')
    match=re.search(r'''^\s*(?:export\s+)?OPENAI_API_KEY\s*=\s*(?:"([^"\r\n]*)"|'([^'\r\n]*)'|([^#\r\n]*))\s*$''',text,re.MULTILINE)
    key=next((v.strip() for v in match.groups() if v is not None),'') if match else ''
    if not key:
        raise ValueError('existing_openai_key_unavailable')
    os.environ.update({'OPENAI_API_KEY':key,'AI_PROVIDER_ENABLED':'false','AI_PPS_PROVIDER_ENABLED':'true',
        'AI_PPS_BUDGET_ID':config['id'],'AI_PPS_BUDGET_USD':'0.03','AI_PPS_BUDGET_MAX_CALLS':'1',
        'AI_PPS_BUDGET_EXPIRES_AT':config['expiresAt'],'AI_PPS_BUDGET_PATH':str(PRIVATE/'budget.json'),
        'AI_PPS_RECEIPT_PATH':str(PRIVATE/'receipt.json')})
    from app.pps_explanation import configured_pps_provider
    from app.assessment import AssessmentError
    inner=configured_pps_provider()
    class PinnedProvider:
        async def generate(self,payload,*args):
            if json.loads(payload['message'])['options']!=config['options']:
                raise AssessmentError('provider_unavailable')
            return await inner.generate(payload,*args)
    from app.main import create_app
    import uvicorn
    app=create_app(token=config['token'],expires_at=datetime.fromisoformat(config['expiresAt']),pps_provider=PinnedProvider())
    uvicorn.run(app,host='127.0.0.1',port=config['port'],access_log=False,log_level='warning')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('action',choices=['prepare','serve'])
    args=parser.parse_args()
    if args.action=='prepare':
        config=prepare()
        print(json.dumps({'prepared':True,'max_calls':1,'max_usd':'0.03','port':config['port']}))
    else:serve()
