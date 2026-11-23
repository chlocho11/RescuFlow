from datetime import datetime, timedelta, timezone
from fastapi.testclient import TestClient
import pytest
from app.main import create_app
from tests.helpers import FixtureProvider, request_data


def client(token="synthetic-token", expires=None, provider=None):
    return TestClient(create_app(token=token, expires_at=expires or datetime.now(timezone.utc) + timedelta(hours=1), provider=provider))


def test_health_is_honest_when_provider_missing():
    assert client().get("/health").json() == {"status": "unavailable", "provider_configured": False}


@pytest.mark.parametrize("header", [None, "Bearer wrong", "synthetic-token"])
def test_rejects_missing_and_invalid_service_token(header):
    response = client(provider=FixtureProvider()).post("/v1/assess-sos", json=request_data(), headers={"Authorization": header} if header else {})
    assert response.status_code == 401
    assert "description" not in response.text


def test_rejects_expired_service_credential():
    response = client(expires=datetime.now(timezone.utc)-timedelta(seconds=1)).post("/v1/assess-sos", json=request_data(), headers={"Authorization":"Bearer synthetic-token"})
    assert response.status_code == 401


def test_authenticated_http_assessment_and_unavailable_paths():
    headers = {"Authorization":"Bearer synthetic-token"}
    response = client(provider=FixtureProvider()).post("/v1/assess-sos", json=request_data(), headers=headers)
    assert response.status_code == 200
    assert response.json()["assessment"]["summary"].startswith("Two people")
    assert client().post("/v1/assess-sos", json=request_data(), headers=headers).status_code == 503


def test_payload_limit_and_private_validation_errors():
    data = request_data()
    data["report"]["description"] = "private synthetic phrase" * 4000
    response = client(provider=FixtureProvider()).post("/v1/assess-sos", json=data, headers={"Authorization":"Bearer synthetic-token"})
    assert response.status_code == 413
    assert "private synthetic phrase" not in response.text
