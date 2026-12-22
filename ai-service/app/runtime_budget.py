"""Single-worker, persistent, fail-closed provider allowance. No SOS text stored."""
from dataclasses import dataclass
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
import json
import inspect
import os
from pathlib import Path
import re
import uuid

import httpx
from openai import AsyncOpenAI

from app.assessment import AssessmentError
from app.openai_provider import OpenAIProvider

MODEL = 'gpt-5.4-mini-2026-03-17'
REQUEST_RESERVE = Decimal('0.03')


def valid_review_payload(payload):
    if not isinstance(payload, dict) or not isinstance(payload.get('message'), str) or not payload['message'].strip():
        return False
    if set(payload) == {'message'}:
        return True
    if set(payload) != {'message', 'monitoring'} or not isinstance(payload['monitoring'], list) or len(payload['monitoring']) != 3:
        return False
    kinds = ('warning', 'rainfall', 'water_level')
    return all(isinstance(item, dict) and set(item) == {'kind', 'result'} and item['kind'] == kind
               and item['result'] in ('warning', 'danger', 'not_confirmed', 'unavailable')
               for item, kind in zip(payload['monitoring'], kinds))


class BudgetError(ValueError):
    """Static safe operational code; never include upstream data."""


def cost(incoming, outgoing, cached=0):
    return ((incoming-cached)*Decimal('.75')+cached*Decimal('.075')+outgoing*Decimal('4.5'))/1_000_000


@dataclass(frozen=True)
class BudgetPolicy:
    id: str
    usd: Decimal
    max_calls: int
    expires_at: datetime

    @classmethod
    def from_environment(cls, env, *, allow_expired=False):
        try:
            identity=env['AI_BUDGET_ID']
            amount=Decimal(env['AI_BUDGET_USD'])
            calls=int(env['AI_BUDGET_MAX_CALLS'])
            expiry=datetime.fromisoformat(env['AI_BUDGET_EXPIRES_AT'].replace('Z','+00:00'))
            if (not re.fullmatch(r'[a-z0-9][a-z0-9-]{0,63}',identity) or not amount.is_finite()
                    or not REQUEST_RESERVE<=amount<=Decimal('100') or not 1<=calls<=10000
                    or expiry.tzinfo is None or (not allow_expired and expiry<=datetime.now(timezone.utc))):
                raise ValueError()
            return cls(identity,amount,calls,expiry)
        except (KeyError,TypeError,ValueError,InvalidOperation):
            raise BudgetError('explicit_valid_budget_policy_required') from None

    def snapshot(self):
        return {'id':self.id,'usd':str(self.usd),'max_calls':self.max_calls,
                'expires_at':self.expires_at.isoformat()}


class BudgetLedger:
    def __init__(self,path,policy,initialize=False,now=None):
        self.path=Path(path)
        self.policy=policy
        self.initialize=initialize
        self.now=now or (lambda:datetime.now(timezone.utc))
        self.lock=None

    def __enter__(self):
        self.path.parent.mkdir(parents=True,exist_ok=True)
        self.lock=open(str(self.path)+'.lock','a+b')
        try:
            if os.name=='nt':
                import msvcrt
                self.lock.seek(0);self.lock.write(b'0');self.lock.flush();self.lock.seek(0)
                msvcrt.locking(self.lock.fileno(),msvcrt.LK_NBLCK,1)
            else:
                import fcntl
                fcntl.flock(self.lock.fileno(),fcntl.LOCK_EX|fcntl.LOCK_NB)
            if self.initialize:
                if self.path.exists():raise BudgetError('budget_already_initialized')
                self.data={'version':1,'policy':self.policy.snapshot(),'reservations':{}}
                self._save()
            else:
                self.data=json.loads(self.path.read_text(encoding='utf8'))
                self._validate()
            return self
        except Exception:
            self.__exit__(None,None,None)
            raise BudgetError('budget_missing_locked_or_invalid') from None

    def __exit__(self,*args):
        if self.lock is not None:
            self.lock.close();self.lock=None

    def _validate(self):
        if (set(self.data)!={'version','policy','reservations'} or self.data['version']!=1
                or self.data['policy']!=self.policy.snapshot() or not isinstance(self.data['reservations'],dict)
                or len(self.data['reservations'])>self.policy.max_calls):
            raise BudgetError('budget_invalid')
        for identity,entry in self.data['reservations'].items():
            if (not re.fullmatch('[a-f0-9]{32}',identity) or set(entry)!={'amount','settled'}
                    or type(entry['settled']) is not bool):raise BudgetError('budget_invalid')
            value=Decimal(entry['amount'])
            if not value.is_finite() or not 0<=value<=REQUEST_RESERVE:
                raise BudgetError('budget_invalid')
            if not entry['settled'] and value!=REQUEST_RESERVE:raise BudgetError('budget_invalid')
        if self._committed()>self.policy.usd:raise BudgetError('budget_invalid')

    def _committed(self):
        return sum((Decimal(item['amount']) for item in self.data['reservations'].values()),Decimal('0'))

    def _save(self):
        # Flush before inference. A crash retains the full reservation and never
        # reclaims an unknown provider outcome automatically.
        temporary=self.path.with_name(self.path.name+'.tmp')
        with temporary.open('w',encoding='utf8') as file:
            json.dump(self.data,file);file.flush();os.fsync(file.fileno())
        os.replace(temporary,self.path)
        if os.name!='nt':
            descriptor=os.open(self.path.parent,os.O_RDONLY)
            try:os.fsync(descriptor)
            finally:os.close(descriptor)

    def available(self):
        return (self.lock is not None and self.now()<self.policy.expires_at
                and len(self.data['reservations'])<self.policy.max_calls
                and self._committed()+REQUEST_RESERVE<=self.policy.usd)

    def reserve(self):
        if not self.available():raise BudgetError('budget_limit_or_expiry')
        identity=uuid.uuid4().hex
        self.data['reservations'][identity]={'amount':str(REQUEST_RESERVE),'settled':False}
        self._save()
        return identity

    def settle(self,identity,amount):
        entry=self.data['reservations'].get(identity)
        if (entry is None or entry['settled'] or not amount.is_finite()
                or not 0<=amount<=REQUEST_RESERVE):raise BudgetError('budget_settlement_invalid')
        entry.update(amount=str(amount),settled=True)
        self._save()

    def status(self):
        return {'budget_id':self.policy.id,'limit_usd':str(self.policy.usd),
                'committed_usd':str(self._committed()),'attempts':len(self.data['reservations']),
                'max_calls':self.policy.max_calls,'available':self.available(),
                'expires_at':self.policy.expires_at.isoformat()}


class BudgetTransport(httpx.AsyncBaseTransport):
    def __init__(self,ledger,upstream=None):
        self.ledger=ledger
        self.upstream=upstream or httpx.AsyncHTTPTransport(retries=0)

    async def handle_async_request(self,request):
        raw=await request.aread()
        try:
            data=json.loads(raw)
            payload=json.loads(data['input'])
            if (request.method!='POST' or str(request.url)!='https://api.openai.com/v1/responses'
                    or data.get('model')!=MODEL or data.get('max_output_tokens')!=5000
                    or data.get('store') is not False or data.get('tools')
                    or data.get('service_tier','default')!='default'
                    or not valid_review_payload(payload) or len(raw)+1024>6000
                    or cost(len(raw)+1024,5000)>REQUEST_RESERVE):
                raise ValueError()
            reservation=self.ledger.reserve()
            if inspect.isawaitable(reservation):reservation=await reservation
        except (ValueError,TypeError,KeyError):
            raise AssessmentError('provider_unavailable') from None
        response=await self.upstream.handle_async_request(request)
        # Missing/untrustworthy usage retains the full reservation, even on an
        # HTTP error. HTTP libraries and SDK both have paid retries disabled.
        try:
            usage=json.loads(await response.aread()).get('usage') or {}
            incoming,outgoing=usage.get('input_tokens'),usage.get('output_tokens')
            cached=(usage.get('input_tokens_details') or {}).get('cached_tokens',0)
            if (all(type(value) is int and value>=0 for value in (incoming,outgoing,cached))
                    and cached<=incoming and incoming<=len(raw)+1024 and outgoing<=5000):
                try:
                    settlement=self.ledger.settle(reservation,cost(incoming,outgoing,cached))
                    if inspect.isawaitable(settlement):await settlement
                except Exception:
                    # Reservation was durable before inference. If accounting
                    # is unavailable, keep its full ceiling and the AI output.
                    pass
        except (ValueError,TypeError,AttributeError):
            pass
        return response

    async def aclose(self):
        await self.upstream.aclose()


class BudgetedProvider:
    model=MODEL

    def __init__(self,key,ledger,upstream=None):
        self.provider=OpenAIProvider(key,MODEL)
        self.ledger=ledger
        self.transport=BudgetTransport(ledger,upstream)
        self.ready=False

    async def generate(self,payload,output_type,instructions):
        if not self.ready:
            await self.provider.client.close()
            self.provider.client=AsyncOpenAI(api_key=self.provider.client.api_key,
                base_url='https://api.openai.com/v1',max_retries=0,timeout=30,
                http_client=httpx.AsyncClient(transport=self.transport,trust_env=False,follow_redirects=False))
            self.ready=True
        return await self.provider.generate(payload,output_type,instructions)

    async def close(self):
        await self.provider.client.close()
        if not self.ready:await self.transport.aclose()
