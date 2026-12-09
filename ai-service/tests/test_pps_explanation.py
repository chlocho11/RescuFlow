import asyncio
import pytest
from app.pps_explanation import explain_pps
from app.assessment import AssessmentError

class Provider:
    async def generate(self, payload, output_type, instructions):
        assert 'latitude' not in payload['message']
        return {'reasons':[{'id':'jkm-SEL-1','reason_codes':['nearest','lower_occupancy']}]}, {}

def test_valid_explanation_uses_only_supported_facts():
    result=asyncio.run(explain_pps({'options':[{'id':'jkm-SEL-1','rank':1,'occupancyPercent':10}]},Provider()))
    assert result['reasons'][0]['reason_codes']==['nearest','lower_occupancy']

def test_provider_is_never_used_without_configuration():
    with pytest.raises(AssessmentError):
        asyncio.run(explain_pps({'options':[{'id':'jkm-SEL-1','rank':1,'occupancyPercent':None}]},None))

def test_unsupported_capacity_claim_is_rejected():
    with pytest.raises(AssessmentError):
        asyncio.run(explain_pps({'options':[{'id':'jkm-SEL-1','rank':1,'occupancyPercent':110}]},Provider()))

def test_private_http_boundary_and_disabled_provider():
    from datetime import datetime, timedelta, timezone
    from fastapi.testclient import TestClient
    from app.main import create_app
    data={'options':[{'id':'jkm-SEL-1','rank':1,'occupancyPercent':10}]}
    client=TestClient(create_app(token='fixture',expires_at=datetime.now(timezone.utc)+timedelta(hours=1),pps_provider=Provider()))
    assert client.post('/v1/explain-pps',json=data).status_code==401
    assert client.post('/v1/explain-pps',json=data,headers={'Authorization':'Bearer fixture'}).status_code==200
    unavailable=TestClient(create_app(token='fixture',expires_at=datetime.now(timezone.utc)+timedelta(hours=1)))
    assert unavailable.post('/v1/explain-pps',json=data,headers={'Authorization':'Bearer fixture'}).status_code==503
