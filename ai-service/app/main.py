import asyncio
import hmac
import json
import os
from datetime import datetime, timezone
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from app.assessment import AssessmentError, assess


def create_app(*, token=None, expires_at=None, provider=None, assessment_mode="legacy", pps_provider=None):
    if assessment_mode not in ("legacy", "message-only"):
        raise ValueError("Unsupported assessment mode")
    if assessment_mode == "message-only":
        from app.saved_message_assessment import assess_saved_message
        run_assessment = assess_saved_message
    else:
        run_assessment = assess
    app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
    gate = asyncio.Semaphore(1)
    pps_gate = asyncio.Semaphore(1)

    @app.middleware("http")
    async def private_boundary(request: Request, call_next):
        if request.url.path == "/health":
            return await call_next(request)
        valid_config = token and expires_at and expires_at.tzinfo and expires_at > datetime.now(timezone.utc)
        authorization = request.headers.get("authorization", "")
        if not valid_config or not hmac.compare_digest(authorization, f"Bearer {token}"):
            return JSONResponse({"detail":{"code":"unauthorized"}}, status_code=401)
        total = 0
        chunks = []
        async for chunk in request.stream():
            total += len(chunk)
            if total > 65536:
                return JSONResponse({"detail":{"code":"payload_too_large"}}, status_code=413)
            chunks.append(chunk)
        request._body = b"".join(chunks)
        return await call_next(request)

    @app.get("/health")
    async def health():
        return {"status":"ready" if provider is not None else "unavailable", "provider_configured":provider is not None}

    @app.post("/v1/assess-sos")
    async def assessment(request: Request):
        try:
            data = await request.json()
            # Do not queue indefinitely; pilot concurrency is one.
            if gate.locked():
                return JSONResponse({"detail":{"code":"service_busy"}}, status_code=503)
            async with gate:
                return await run_assessment(data, provider)
        except (json.JSONDecodeError, UnicodeDecodeError):
            return JSONResponse({"detail":{"code":"invalid_input"}}, status_code=422)
        except AssessmentError as error:
            status = 422 if error.code == "invalid_input" else 504 if error.code == "provider_timeout" else 503 if error.code == "provider_unavailable" else 502
            return JSONResponse({"detail":{"code":error.code}}, status_code=status)

    @app.post("/v1/explain-pps")
    async def pps_explanation(request: Request):
        from app.pps_explanation import explain_pps
        try:
            if pps_gate.locked():
                return JSONResponse({"detail":{"code":"service_busy"}},status_code=503)
            async with pps_gate:
                return await explain_pps(await request.json(),pps_provider)
        except (json.JSONDecodeError,UnicodeDecodeError):
            return JSONResponse({"detail":{"code":"invalid_input"}},status_code=422)
        except AssessmentError as error:
            return JSONResponse({"detail":{"code":error.code}},status_code=422 if error.code=='invalid_input' else 503 if error.code=='provider_unavailable' else 502)

    return app


def from_environment():
    from app.openai_provider import configured_provider
    from app.pps_explanation import configured_pps_provider
    try:
        expires = datetime.fromisoformat(os.getenv("AI_SERVICE_TOKEN_EXPIRES_AT", "").replace("Z", "+00:00"))
    except ValueError:
        expires = None
    return create_app(token=os.getenv("AI_SERVICE_TOKEN"), expires_at=expires, provider=configured_provider(),
                      assessment_mode=os.getenv("AI_ASSESSMENT_MODE", "legacy"),pps_provider=configured_pps_provider())


app = from_environment()
