"""Private queue and atomic allowance commands for ephemeral Cloud Run requests."""
from datetime import datetime, timezone
from decimal import Decimal
import re
from uuid import UUID

from app.submission_worker import SupabaseSubmissionStore, StoreError


class CloudBudgetLedger:
    def __init__(self,store,budget_id):
        if not re.fullmatch(r'[a-z0-9][a-z0-9-]{0,63}',budget_id):
            raise ValueError('explicit_budget_id_required')
        self.store=store
        self.budget_id=budget_id
        self.job=None
        self.expires_at=None

    async def available(self):
        value=await self.store.rpc('read_sos_ai_runtime_budget',{'p_budget_id':self.budget_id})
        self.expires_at=None
        if not isinstance(value,dict) or value.get('available') is not True or value.get('enabled') is not True:
            return False
        try:
            expiry=datetime.fromisoformat(value['expires_at'].replace('Z','+00:00'))
            if expiry.tzinfo is None or expiry<=datetime.now(timezone.utc):return False
            self.expires_at=expiry
            return True
        except (ValueError,KeyError,AttributeError):
            return False

    async def reserve(self):
        if not isinstance(self.job,dict):raise StoreError('claimed_job_required')
        reservation=await self.store.rpc('reserve_sos_ai_runtime_call',{
            'p_budget_id':self.budget_id,'p_job_id':self.job['id'],'p_lease_token':self.job['lease_token']})
        try:return str(UUID(reservation))
        except (TypeError,ValueError,AttributeError):raise StoreError('allowance_unconfirmed') from None

    async def settle(self,identity,amount):
        if not isinstance(amount,Decimal) or not amount.is_finite() or not 0<=amount<=Decimal('.03'):
            raise StoreError('invalid_usage')
        return await self.store.rpc('settle_sos_ai_runtime_call',{
            'p_reservation_id':identity,'p_actual_usd':str(amount)})


class CloudStore(SupabaseSubmissionStore):
    def __init__(self,*args,budget_id,**kwargs):
        super().__init__(*args,**kwargs)
        self.ledger=CloudBudgetLedger(self,budget_id)

    async def claim(self):
        self.ledger.job=await super().claim()
        return self.ledger.job
