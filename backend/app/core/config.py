import os
from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    PROJECT_NAME: str = "PromptGuard"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"
    
    # Environment & Provider
    MOCK_MODE: bool = False
    MODEL_PROVIDER: str = "gemini"  # "gemini" | "ollama" | "openai" | "mock"
    GEMINI_API_KEY: Optional[str] = None
    GEMINI_MODEL: str = "gemini-1.5-flash"
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "llama3.2"
    OPENAI_API_KEY: Optional[str] = None
    
    # Database
    DATABASE_URL: str = "sqlite:///./promptguard.db"
    
    # Default Weights (Sum = 1.0)
    SEMANTIC_WEIGHT: float = 0.40
    LEXICAL_WEIGHT: float = 0.25
    STRUCTURAL_WEIGHT: float = 0.15
    BEHAVIORAL_WEIGHT: float = 0.20
    
    # Default Drift Thresholds
    HEALTHY_THRESHOLD: float = 20.0
    LOW_THRESHOLD: float = 40.0
    MODERATE_THRESHOLD: float = 60.0
    HIGH_THRESHOLD: float = 80.0
    
    # Embedding Model
    EMBEDDING_MODEL: str = "all-MiniLM-L6-v2"

    class Config:
        env_file = ("../.env", ".env")
        extra = "ignore"

settings = Settings()
