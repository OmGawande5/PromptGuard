import os
import logging
import httpx
from app.services.behavior.provider_base import ModelProvider
from app.services.behavior.mock_provider import MockModelProvider
from app.core.config import settings

logger = logging.getLogger(__name__)

class OllamaModelProvider(ModelProvider):
    """
    Connects to local Ollama instance (http://localhost:11434)
    to generate real LLM responses without any external API key.
    """
    def __init__(self, base_url: str = None, model: str = None):
        self.base_url = (base_url or settings.OLLAMA_BASE_URL or "http://localhost:11434").rstrip("/")
        self.model = model or settings.OLLAMA_MODEL or "llama3.2:3b"

    def _resolve_model_name(self, client: httpx.Client) -> str:
        """Finds the best matching installed model tag from Ollama."""
        try:
            tags_res = client.get(f"{self.base_url}/api/tags", timeout=5.0)
            if tags_res.status_code == 200:
                models = [m.get("name", "") for m in tags_res.json().get("models", [])]
                if self.model in models:
                    return self.model
                for m in models:
                    if m.startswith(self.model) or self.model in m:
                        return m
                if models:
                    return models[0]
        except Exception:
            pass
        return self.model

    def generate(self, prompt: str, user_input: str) -> str:
        url = f"{self.base_url}/api/generate"
        try:
            with httpx.Client(timeout=60.0) as client:
                resolved_model = self._resolve_model_name(client)
                payload = {
                    "model": resolved_model,
                    "prompt": f"System Instructions:\n{prompt}\n\nUser Input:\n{user_input}\n\nResponse:",
                    "stream": False,
                    "options": {
                        "temperature": 0.0,
                        "seed": 42,
                        "num_predict": 180
                    }
                }
                res = client.post(url, json=payload)
                if res.status_code == 200:
                    data = res.json()
                    response_text = data.get("response", "").strip()
                    return response_text
                else:
                    logger.error(f"Ollama returned HTTP {res.status_code}: {res.text}")
                    return MockModelProvider().generate(prompt, user_input)
        except Exception as e:
            logger.error(f"Failed to connect to Ollama: {e}. Falling back to mock generator.")
            return MockModelProvider().generate(prompt, user_input)
