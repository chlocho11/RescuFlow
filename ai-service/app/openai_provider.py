import json
import os
from openai import AsyncOpenAI, APITimeoutError
from app.assessment import AssessmentError


class OpenAIProvider:
    def __init__(self, api_key, model):
        self.model = model
        self.client = AsyncOpenAI(api_key=api_key, timeout=30.0, max_retries=0)

    async def generate(self, payload, output_type, instructions):
        try:
            response = await self.client.responses.parse(
                model=self.model, instructions=instructions,
                input=json.dumps(payload, ensure_ascii=False), text_format=output_type,
                max_output_tokens=5000, store=False,
            )
        except APITimeoutError:
            raise AssessmentError("provider_timeout") from None
        if response.status != "completed":
            raise AssessmentError("provider_incomplete")
        for output in response.output:
            for content in getattr(output, "content", []):
                if content.type == "refusal":
                    raise AssessmentError("provider_refusal")
        if response.output_parsed is None:
            raise AssessmentError("invalid_output")
        usage = response.usage
        return response.output_parsed.model_dump(), {
            "input_tokens": usage.input_tokens if usage else None,
            "output_tokens": usage.output_tokens if usage else None,
            "total_tokens": usage.total_tokens if usage else None,
        }


def configured_provider():
    # Explicit pilot gate: installing an SDK or finding a key is not call approval.
    if os.getenv("AI_PROVIDER_ENABLED") != "true":
        return None
    key, model = os.getenv("OPENAI_API_KEY"), os.getenv("OPENAI_MODEL")
    return OpenAIProvider(key, model) if key and model else None
