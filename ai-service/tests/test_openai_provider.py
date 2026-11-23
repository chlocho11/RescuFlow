import asyncio
import json
from types import SimpleNamespace as NS
import httpx
from openai import AsyncOpenAI
import pytest
from app.openai_provider import OpenAIProvider, configured_provider
from app.assessment import AssessmentError
from app.contracts import Assessment
from tests.helpers import assessment_data


class Responses:
    def __init__(self, result):
        self.result = result

    async def parse(self, **kwargs):
        assert kwargs["store"] is False
        assert kwargs["text_format"] is Assessment
        return self.result


@pytest.mark.parametrize("status,content,parsed,code", [
    ("incomplete", [], None, "provider_incomplete"),
    ("completed", [NS(type="refusal")], None, "provider_refusal"),
    ("completed", [], None, "invalid_output"),
])
def test_refusal_truncation_and_absent_output_are_unavailable(status, content, parsed, code):
    provider = OpenAIProvider("synthetic-not-a-real-key", "explicit-test-model")
    provider.client = NS(responses=Responses(NS(status=status, output=[NS(content=content)], output_parsed=parsed)))
    with pytest.raises(AssessmentError, match=code):
        asyncio.run(provider.generate({}, Assessment, "fixture instructions"))


def test_key_presence_cannot_enable_external_calls(monkeypatch):
    monkeypatch.setenv("OPENAI_API_KEY", "synthetic-not-a-real-key")
    monkeypatch.setenv("OPENAI_MODEL", "explicit-test-model")
    monkeypatch.delenv("AI_PROVIDER_ENABLED", raising=False)
    assert configured_provider() is None


def test_sdk_retries_are_disabled_and_timeout_bounded():
    provider = OpenAIProvider("synthetic-not-a-real-key", "explicit-test-model")
    assert provider.client.max_retries == 0
    assert provider.client.timeout == 30


def test_official_sdk_serializes_schema_and_parses_mock_http_response_without_network():
    def handler(request):
        body = json.loads(request.content)
        assert body["store"] is False
        assert body["text"]["format"]["type"] == "json_schema"
        assert body["text"]["format"]["strict"] is True
        assert body["text"]["format"]["schema"]["additionalProperties"] is False
        return httpx.Response(200,json={
            "id":"resp_controlled_test", "object":"response", "created_at":1795478400,
            "status":"completed", "model":"explicit-test-model", "output":[{
                "id":"msg_controlled_test", "type":"message", "role":"assistant", "status":"completed",
                "content":[{"type":"output_text", "text":json.dumps(assessment_data()), "annotations":[]}]}],
            "usage":{"input_tokens":10,"output_tokens":20,"total_tokens":30,
                     "input_tokens_details":{"cached_tokens":0},"output_tokens_details":{"reasoning_tokens":0}}
        })

    async def exercise():
        provider = OpenAIProvider("synthetic-not-a-real-key", "explicit-test-model")
        await provider.client.close()
        async with AsyncOpenAI(api_key="synthetic-not-a-real-key",max_retries=0,timeout=30,
                               http_client=httpx.AsyncClient(transport=httpx.MockTransport(handler))) as sdk:
            provider.client = sdk
            output,usage = await provider.generate({"report":{"description":"SYNTHETIC"}},Assessment,"Controlled test")
            assert output["reported_facts"][0]["value"] == "2"
            assert usage == {"input_tokens":10,"output_tokens":20,"total_tokens":30}

    asyncio.run(exercise())
