from abc import ABC, abstractmethod
from typing import Dict, Any

class ModelProvider(ABC):
    @abstractmethod
    def generate(self, prompt: str, user_input: str) -> str:
        """Generates a model completion given a system/base prompt and user input."""
        pass
