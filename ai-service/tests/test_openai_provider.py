import asyncio
from types import SimpleNamespace as NS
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
