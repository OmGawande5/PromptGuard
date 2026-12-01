import os
import time
import logging
import httpx
from app.services.behavior.provider_base import ModelProvider
from app.services.behavior.mock_provider import MockModelProvider
from app.core.config import settings

logger = logging.getLogger(__name__)

class GeminiModelProvider(ModelProvider):
    """
    Connects to Google Gemini API (via high-speed direct REST requests).
    Optimized for sub-second latency, generous free quota (flash-lite),
    and untruncated model responses with thinkingBudget=0.
    """
    def __init__(self, api_key: str = None, model: str = None):
        self.api_key = api_key or os.getenv("GEMINI_API_KEY") or settings.GEMINI_API_KEY or ""
        self.model = model or os.getenv("GEMINI_MODEL") or settings.GEMINI_MODEL or "gemini-3.5-flash-lite"

    def generate(self, prompt: str, user_input: str) -> str:
        if not self.api_key:
            logger.warning("No GEMINI_API_KEY configured. Falling back to Mock Model Provider.")
            return MockModelProvider().generate(prompt, user_input)

        # High-availability, low-latency models with active free quota
        candidate_models = [
            self.model,
            "gemini-3.5-flash-lite",
            "gemini-flash-lite-latest",
            "gemini-3.1-flash-lite-preview",
            "gemini-3-flash-preview"
        ]
        unique_models = []
        for m in candidate_models:
            if m and m not in unique_models:
                unique_models.append(m)

        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": f"System Instructions:\n{prompt}\n\nUser Input:\n{user_input}\n\nResponse:"}
                    ]
                }
            ],
            "generationConfig": {
                "temperature": 0.0,
                "maxOutputTokens": 1500,
                "thinkingConfig": {
                    "thinkingBudget": 0
                }
            }
        }

        with httpx.Client(timeout=15.0) as client:
            for model_name in unique_models:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={self.api_key}"
                try:
                    res = client.post(url, json=payload)
                    if res.status_code == 200:
                        data = res.json()
                        candidates = data.get("candidates", [])
                        if candidates:
                            parts = candidates[0].get("content", {}).get("parts", [])
                            if parts:
                                return parts[0].get("text", "").strip()
                        return ""
                    elif res.status_code == 429:
                        logger.warning(f"Quota/Rate limited (429) on '{model_name}'. Trying next available model...")
                        continue
                    else:
                        logger.warning(f"Gemini model '{model_name}' returned HTTP {res.status_code}. Trying next model...")
                        continue
                except Exception as e:
                    logger.warning(f"Connection timeout/error on '{model_name}': {e}. Trying next model...")
                    continue

        logger.error("All Gemini model endpoints failed. Falling back to Mock Provider.")
        return MockModelProvider().generate(prompt, user_input)
