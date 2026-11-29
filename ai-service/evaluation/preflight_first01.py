"""Build FIRST-01 through the real assessment adapter using an in-memory HTTP transport."""
import asyncio
import json
import sys
from pathlib import Path

import httpx
from openai import AsyncOpenAI

SERVICE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SERVICE))
from app.assessment import AssessmentError, assess
from app.openai_provider import OpenAIProvider


async def main():
    fixtures = json.loads((SERVICE / "evaluation/first-live.json").read_text(encoding="utf-8"))
    case = next(item for item in fixtures if item["id"] == "FIRST-01")
    request = {
        "request_reference": case["id"], "input_version": 1, "schema_version": "1",
        "report": case["report"], "evidence_bundle": {"items": [], "limitations": ["No current monitoring evidence."]},
    }
    captured = []

    def capture(outgoing):
        captured.append(outgoing.read())
        return httpx.Response(400, json={"error": {"message": "Offline preflight completed"}})

    model = "gpt-5.4-mini-2026-03-17"
    async with httpx.AsyncClient(transport=httpx.MockTransport(capture)) as transport:
        provider = OpenAIProvider("offline-placeholder", model)
        await provider.client.close()
        provider.client = AsyncOpenAI(api_key="offline-placeholder", http_client=transport, max_retries=0)
        try:
            await assess(request, provider)
        except AssessmentError as exc:
            if str(exc) != "provider_error":
                raise
    assert len(captured) == 1
    body = json.loads(captured[0])
    assert body["model"] == model and body["max_output_tokens"] == 5000 and body["store"] is False
    assert json.loads(body["input"])["report"] == case["report"]
    assert body["text"]["format"]["strict"] is True
    print(f"FIRST-01 offline preflight passed. One captured SDK request, {len(captured[0])} bytes, zero network calls.")


if __name__ == "__main__":
    asyncio.run(main())
