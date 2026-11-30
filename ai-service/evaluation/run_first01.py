"""Run a selected prepared SOS once. Default is an offline check. Live use needs owner approval."""
import argparse
import asyncio
from datetime import datetime, timezone
from decimal import Decimal
import hashlib
import json
import os
from pathlib import Path
import sys
import time

import httpx
from openai import AsyncOpenAI

SERVICE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SERVICE))
from app.assessment import AssessmentError
from app.message_extraction import assess_message
from app.openai_provider import OpenAIProvider

MODEL = "gpt-5.4-mini-2026-03-17"
ENDPOINT = "https://api.openai.com/v1/responses"
MAX_COST = Decimal("0.03")


def cost(input_tokens, output_tokens, cached_tokens=0):
    """Standard published USD per million tokens, before tax."""
    return ((input_tokens - cached_tokens) * Decimal("0.75") + cached_tokens * Decimal("0.075")
            + output_tokens * Decimal("4.50")) / 1_000_000


class SingleRequest(httpx.AsyncBaseTransport):
    def __init__(self, message, upstream=None, case_id="FIRST-01"):
        self.message = message
        self.upstream = upstream
        self.used = False
        self.report = {"case": case_id, "model": MODEL, "attempts": 0, "cost_usd": "0"}

    async def handle_async_request(self, request):
        if self.used:
            raise RuntimeError("single_request_limit")
        self.used = True
        raw = await request.aread()
        data = json.loads(raw)
        # Byte-level BPE has at most one token per input byte. Reserve extra
        # space for service-side message and schema framing as in preflight.
        input_bound = len(raw) + 1024
        ceiling = cost(input_bound, 5000)
        if (request.method != "POST" or str(request.url) != ENDPOINT
                or data.get("model") != MODEL or data.get("max_output_tokens") != 5000
                or data.get("store") is not False or data.get("tools")
                or data.get("service_tier", "default") != "default"
                or json.loads(data["input"]) != {"message": self.message}
                or input_bound > 6000 or ceiling > MAX_COST):
            self.report["status"] = "preflight_blocked"
            raise ValueError("preflight_blocked")
        self.report.update(input_token_allowance=input_bound, estimated_max_usd=str(ceiling))
        self.report["request_sha256"] = hashlib.sha256(raw).hexdigest()
        if self.upstream is None:
            self.report["status"] = "offline_preflight_passed"
            return httpx.Response(400, json={"error": {"message": "Offline preflight"}})

        self.report.update(attempts=1, cost_usd=None, status="outcome_unknown")
        response = await self.upstream.handle_async_request(request)
        self.report["http_status"] = response.status_code
        try:
            data = json.loads(await response.aread())
            # Only the selected fixed synthetic request can reach this transport.
            # Keep its returned text available for offline replay after rejection.
            returned = [part["text"] for item in data.get("output", []) for part in item.get("content", [])
                        if part.get("type") == "output_text" and isinstance(part.get("text"), str)]
            if returned:
                self.report["returned_text"] = "".join(returned)
            usage = data.get("usage") or {}
            incoming, outgoing = usage.get("input_tokens"), usage.get("output_tokens")
            cached = (usage.get("input_tokens_details") or {}).get("cached_tokens", 0)
            if all(type(n) is int and n >= 0 for n in (incoming, outgoing, cached)) and cached <= incoming:
                self.report.update(input_tokens=incoming, output_tokens=outgoing, cached_tokens=cached,
                                   cost_usd=str(cost(incoming, outgoing, cached)))
        except (ValueError, AttributeError):
            pass
        return response

    async def aclose(self):
        if self.upstream is not None:
            await self.upstream.aclose()


async def evaluate(key=None, upstream=None, *, case_id="FIRST-01"):
    started = time.monotonic()
    cases = json.loads((SERVICE / "evaluation/first-live.json").read_text(encoding="utf-8"))
    if case_id not in ("FIRST-01", "FIRST-02", "FIRST-03", "FIRST-04"):
        raise ValueError("unsupported_evaluation_case")
    message = next(case["report"]["description"] for case in cases if case["id"] == case_id)
    guard = SingleRequest(message, upstream, case_id)
    guard.report["started_at"] = datetime.now(timezone.utc).isoformat()
    if upstream is not None and not key:
        raise ValueError("Server-side OPENAI_API_KEY is required.")
    key = key or "offline-placeholder"
    async with httpx.AsyncClient(transport=guard, follow_redirects=False, trust_env=False) as client:
        provider = OpenAIProvider(key, MODEL)
        await provider.client.close()
        provider.client = AsyncOpenAI(api_key=key, base_url="https://api.openai.com/v1",
                                      http_client=client, timeout=30, max_retries=0)
        try:
            result = await assess_message(message, provider)
            guard.report.update(status="validated_pending_human_review", assessment=result["assessment"],
                                duration_ms=result["provenance"]["duration_ms"])
        except AssessmentError as exc:
            if guard.report.get("http_status") is not None:
                guard.report["status"] = exc.code
            elif "status" not in guard.report:
                guard.report["status"] = "preflight_failed"
        finally:
            guard.report["duration_ms"] = int((time.monotonic() - started) * 1000)
    return guard.report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--case", choices=["FIRST-01", "FIRST-02", "FIRST-03", "FIRST-04"], default="FIRST-01")
    parser.add_argument("--approved-live-budget-usd", choices=["0.03"],
                        help="Only after separate approval for ONE call up to USD 0.03, without retries.")
    args = parser.parse_args()
    live = args.approved_live_budget_usd is not None
    if live and not os.environ.get("OPENAI_API_KEY"):
        parser.error("Set OPENAI_API_KEY in the server process for this approved invocation.")
    result = asyncio.run(evaluate(os.environ.get("OPENAI_API_KEY") if live else None,
                                  httpx.AsyncHTTPTransport(retries=0) if live else None, case_id=args.case))
    print(json.dumps(result, ensure_ascii=True, indent=2))
    return 0 if result["status"] in ("offline_preflight_passed", "validated_pending_human_review") else 1


if __name__ == "__main__":
    sys.exit(main())
