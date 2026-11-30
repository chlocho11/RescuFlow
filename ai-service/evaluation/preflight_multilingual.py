"""Serialize the proposed development batch offline. No live dispatch path."""
import asyncio
from decimal import Decimal
import json

import httpx
from openai import AsyncOpenAI

from multilingual import load_datasets, model_input
from run_first01 import MODEL, SingleRequest
from app.assessment import AssessmentError
from app.message_extraction import assess_message
from app.openai_provider import OpenAIProvider

SELECTED = ("DEV-001", "DEV-010", "DEV-017", "DEV-025", "DEV-027")


async def preflight():
    development = {case.id: case for case in load_datasets()["development"]}
    results = []
    for case_id in SELECTED:
        case = development[case_id]
        message = model_input(case)["message"]
        guard = SingleRequest(message, case_id=case_id)
        async with httpx.AsyncClient(transport=guard, trust_env=False) as client:
            provider = OpenAIProvider("offline-placeholder", MODEL)
            await provider.client.close()
            provider.client = AsyncOpenAI(api_key="offline-placeholder", http_client=client, max_retries=0)
            try:
                await assess_message(case.report.description, provider)
            except AssessmentError as error:
                if error.code != "provider_error":
                    raise
        if guard.report.get("status") != "offline_preflight_passed" or guard.report["attempts"] != 0:
            raise RuntimeError("Development batch preflight blocked")
        results.append({**guard.report, "language": case.language})
    return {"status": "offline_preflight_passed", "provider_calls": 0, "cost_usd": "0",
            "estimated_max_batch_usd": str(sum(Decimal(row["estimated_max_usd"]) for row in results)),
            "cases": results}


if __name__ == "__main__":
    print(json.dumps(asyncio.run(preflight()), indent=2))
