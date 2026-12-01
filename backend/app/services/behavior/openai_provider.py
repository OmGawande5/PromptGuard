import os
import logging
from app.services.behavior.provider_base import ModelProvider
from app.services.behavior.mock_provider import MockModelProvider
from app.core.config import settings

logger = logging.getLogger(__name__)

class OpenAIModelProvider(ModelProvider):
    def __init__(self, api_key: str = None, model: str = "gpt-3.5-turbo"):
        self.api_key = api_key or os.getenv("OPENAI_API_KEY", "")
        self.model = model

    def generate(self, prompt: str, user_input: str) -> str:
        if not self.api_key:
            logger.warning("No OpenAI API key provided. Falling back to Mock Provider.")
            return MockModelProvider().generate(prompt, user_input)

        try:
            from openai import OpenAI
            client = OpenAI(api_key=self.api_key)
            response = client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": prompt},
                    {"role": "user", "content": user_input}
                ],
                temperature=0.2,
                max_tokens=500
            )
            return response.choices[0].message.content or ""
        except Exception as e:
            logger.error(f"OpenAI API call failed: {e}. Falling back to mock output.")
            return f"[Demo / Synthetic / Mock Output (API Fallback)]\n" + MockModelProvider().generate(prompt, user_input)

def get_model_provider() -> ModelProvider:
    if settings.MODEL_PROVIDER == "gemini":
        from app.services.behavior.gemini_provider import GeminiModelProvider
        return GeminiModelProvider()
    if settings.MODEL_PROVIDER == "ollama":
        from app.services.behavior.ollama_provider import OllamaModelProvider
        return OllamaModelProvider()
    if settings.MOCK_MODE or settings.MODEL_PROVIDER == "mock" or not settings.OPENAI_API_KEY:
        return MockModelProvider()
    return OpenAIModelProvider(api_key=settings.OPENAI_API_KEY)
