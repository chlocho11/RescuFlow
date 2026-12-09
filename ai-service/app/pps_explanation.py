"""Bounded explanation of public PPS facts; coordinates never reach the model."""
import json
import os
from pathlib import Path
from datetime import datetime, timezone
from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, Field, ValidationError
from app.assessment import AssessmentError

class Strict(BaseModel):
    model_config=ConfigDict(extra='forbid',strict=True)

class Option(Strict):
    id: Annotated[str,Field(pattern=r'^jkm-(SEL|WLH)-\d+$',max_length=80)]
    rank: Annotated[int,Field(ge=1,le=1)]
    occupancyPercent: Annotated[float,Field(ge=0,allow_inf_nan=False)] | None

class Input(Strict):
    options: Annotated[list[Option],Field(min_length=1,max_length=1)]

class Reason(Strict):
    id: str
    reason_codes: Annotated[list[Literal['nearest','nearby','lower_occupancy','filling','at_capacity','unknown']],Field(min_length=1,max_length=2)]

class Output(Strict):
    reasons: Annotated[list[Reason],Field(min_length=1,max_length=1)]

async def explain_pps(data,provider):
    try:
        value=Input.model_validate(data)
        if len({o.id for o in value.options})!=len(value.options) or [o.rank for o in value.options]!=list(range(1,len(value.options)+1)):
            raise ValueError()
    except (ValidationError,ValueError):
        raise AssessmentError('invalid_input') from None
    if provider is None:
        raise AssessmentError('provider_unavailable')
    choices=[]
    for i,option in enumerate(value.options):
        capacity='unknown' if option.occupancyPercent is None else 'at_capacity' if option.occupancyPercent>=100 else 'filling' if option.occupancyPercent>=75 else 'lower_occupancy'
        choices.append({'id':option.id,'allowed_codes':['nearest' if i==0 else 'nearby',capacity]})
    instructions=('Return both allowed explanation codes for the single nearest PPS, keeping its exact ID and the supplied code order. '
                  'Use only this option allowed_codes. These are reported public observations, not confirmed beds, '
                  'acceptance or safe routes. Never add facts or facilities. Return the structured output only.')
    try:
        output,_=await provider.generate({'message':json.dumps({'options':value.model_dump()['options'],'choices':choices},separators=(',',':'))},Output,instructions)
    except AssessmentError:
        raise
    except Exception:
        raise AssessmentError('provider_unavailable') from None
    try:
        result=Output.model_validate(output)
        if len(result.reasons)!=len(choices) or any(r.id!=c['id'] or r.reason_codes!=c['allowed_codes'] for r,c in zip(result.reasons,choices)):
            raise ValueError()
    except (ValidationError,ValueError):
        raise AssessmentError('invalid_output') from None
    return result.model_dump()

def configured_pps_provider():
    # SOS spending approval is not reused for PPS. Separate opt-in and ledger.
    if os.getenv('AI_PPS_PROVIDER_ENABLED')!='true':
        return None
    from app.runtime_budget import BudgetPolicy, BudgetLedger, BudgetedProvider, BudgetError
    try:
        policy=BudgetPolicy.from_environment({f'AI_BUDGET_{name}':os.environ[f'AI_PPS_BUDGET_{name}'] for name in ('ID','USD','MAX_CALLS','EXPIRES_AT')})
        path=os.environ['AI_PPS_BUDGET_PATH']
        key=os.environ['OPENAI_API_KEY']
    except (KeyError,BudgetError):
        return None
    class Provider:
        async def generate(self,*args):
            try:
                with BudgetLedger(path,policy) as ledger:
                    provider=BudgetedProvider(key,ledger)
                    try:
                        result=await provider.generate(*args)
                        receipt=os.getenv('AI_PPS_RECEIPT_PATH')
                        if receipt:
                            # No key, coordinates or user content. Preserve actual model output and usage.
                            Path(receipt).write_text(json.dumps({'model':provider.model,'at':datetime.now(timezone.utc).isoformat(),
                                'output':result[0],'usage':result[1],'budget':ledger.status()},indent=2),encoding='utf-8')
                        return result
                    finally:await provider.close()
            except BudgetError:
                raise AssessmentError('provider_unavailable') from None
    return Provider()
