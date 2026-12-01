from fastapi import APIRouter
from app.api.routes.prompts import router as prompts_router
from app.api.routes.versions import router as versions_router
from app.api.routes.drift import router as drift_router
from app.api.routes.test_cases import router as test_cases_router
from app.api.routes.alerts import router as alerts_router
from app.api.routes.dataset import router as dataset_router
from app.api.routes.experiments import router as experiments_router
from app.api.routes.dashboard import router as dashboard_router
from app.api.routes.settings import router as settings_router

api_router = APIRouter()

api_router.include_router(dashboard_router)
api_router.include_router(prompts_router)
api_router.include_router(versions_router)
api_router.include_router(drift_router)
api_router.include_router(test_cases_router)
api_router.include_router(alerts_router)
api_router.include_router(dataset_router)
api_router.include_router(experiments_router)
api_router.include_router(settings_router)
