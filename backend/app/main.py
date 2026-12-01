import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.database.session import Base, engine, SessionLocal
from app.database.seed import seed_database
from app.api.api import api_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: ensure tables exist and seed initial demo data if needed
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
        # Sync in-memory settings from saved DB settings
        from app.models.models import SystemSettings
        sys_settings = db.query(SystemSettings).first()
        if sys_settings:
            settings.SEMANTIC_WEIGHT = sys_settings.semantic_weight
            settings.LEXICAL_WEIGHT = sys_settings.lexical_weight
            settings.STRUCTURAL_WEIGHT = sys_settings.structural_weight
            settings.BEHAVIORAL_WEIGHT = sys_settings.behavioral_weight
            settings.HEALTHY_THRESHOLD = sys_settings.healthy_threshold
            settings.LOW_THRESHOLD = sys_settings.low_threshold
            settings.MODERATE_THRESHOLD = sys_settings.moderate_threshold
            settings.HIGH_THRESHOLD = sys_settings.high_threshold
            settings.MOCK_MODE = sys_settings.mock_mode
            settings.MODEL_PROVIDER = sys_settings.model_provider
    finally:
        db.close()
    yield
    # Shutdown logic if any

app = FastAPI(
    title="PromptGuard — AI Prompt Drift Detection and Monitoring System",
    description="Multi-signal AI observability system quantifying Lexical, Semantic, Structural, and Behavioral prompt drift.",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    lifespan=lifespan
)

# CORS configuration
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "*"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "service": "PromptGuard Backend",
        "version": settings.VERSION,
        "mock_mode": settings.MOCK_MODE,
        "model_provider": settings.MODEL_PROVIDER
    }

app.include_router(api_router, prefix="/api")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
