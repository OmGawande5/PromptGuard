from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.models import SystemSettings, DriftResult
from app.schemas.schemas import SettingsResponse, SettingsUpdateRequest
from app.core.config import settings

router = APIRouter(prefix="/settings", tags=["Settings"])

@router.get("", response_model=SettingsResponse)
def get_settings(db: Session = Depends(get_db)):
    record = db.query(SystemSettings).first()
    if not record:
        record = SystemSettings(
            semantic_weight=settings.SEMANTIC_WEIGHT,
            lexical_weight=settings.LEXICAL_WEIGHT,
            structural_weight=settings.STRUCTURAL_WEIGHT,
            behavioral_weight=settings.BEHAVIORAL_WEIGHT,
            healthy_threshold=settings.HEALTHY_THRESHOLD,
            low_threshold=settings.LOW_THRESHOLD,
            moderate_threshold=settings.MODERATE_THRESHOLD,
            high_threshold=settings.HIGH_THRESHOLD,
            mock_mode=settings.MOCK_MODE,
            model_provider=settings.MODEL_PROVIDER
        )
        db.add(record)
        db.commit()
        db.refresh(record)

    return SettingsResponse(
        semantic_weight=record.semantic_weight,
        lexical_weight=record.lexical_weight,
        structural_weight=record.structural_weight,
        behavioral_weight=record.behavioral_weight,
        healthy_threshold=record.healthy_threshold,
        low_threshold=record.low_threshold,
        moderate_threshold=record.moderate_threshold,
        high_threshold=record.high_threshold,
        mock_mode=record.mock_mode,
        model_provider=record.model_provider,
        updated_at=record.updated_at
    )

@router.put("", response_model=SettingsResponse)
def update_settings(payload: SettingsUpdateRequest, db: Session = Depends(get_db)):
    # Validate weights sum to ~1.0
    weight_sum = payload.semantic_weight + payload.lexical_weight + payload.structural_weight + payload.behavioral_weight
    if not (0.99 <= weight_sum <= 1.01):
        raise HTTPException(
            status_code=400,
            detail=f"Drift weights must sum to 1.0 (100%). Current sum is {weight_sum:.3f}"
        )

    # Validate thresholds monotonic order
    if not (payload.healthy_threshold < payload.low_threshold < payload.moderate_threshold < payload.high_threshold):
        raise HTTPException(
            status_code=400,
            detail="Thresholds must satisfy: Healthy < Low < Moderate < High"
        )

    record = db.query(SystemSettings).first()
    if not record:
        record = SystemSettings()
        db.add(record)

    record.semantic_weight = payload.semantic_weight
    record.lexical_weight = payload.lexical_weight
    record.structural_weight = payload.structural_weight
    record.behavioral_weight = payload.behavioral_weight
    record.healthy_threshold = payload.healthy_threshold
    record.low_threshold = payload.low_threshold
    record.moderate_threshold = payload.moderate_threshold
    record.high_threshold = payload.high_threshold
    record.mock_mode = payload.mock_mode
    record.model_provider = payload.model_provider
    record.updated_at = datetime.utcnow()

    # Update global config in memory as well
    settings.SEMANTIC_WEIGHT = payload.semantic_weight
    settings.LEXICAL_WEIGHT = payload.lexical_weight
    settings.STRUCTURAL_WEIGHT = payload.structural_weight
    settings.BEHAVIORAL_WEIGHT = payload.behavioral_weight
    settings.HEALTHY_THRESHOLD = payload.healthy_threshold
    settings.LOW_THRESHOLD = payload.low_threshold
    settings.MODERATE_THRESHOLD = payload.moderate_threshold
    settings.HIGH_THRESHOLD = payload.high_threshold
    settings.MOCK_MODE = payload.mock_mode
    settings.MODEL_PROVIDER = payload.model_provider

    # Recalculate & re-classify all existing DriftResult records so that all pages immediately reflect the new calibration
    w_sem = payload.semantic_weight
    w_lex = payload.lexical_weight
    w_struct = payload.structural_weight
    w_behav = payload.behavioral_weight
    total_w = w_sem + w_lex + w_struct + w_behav
    if total_w > 0:
        w_sem, w_lex, w_struct, w_behav = w_sem / total_w, w_lex / total_w, w_struct / total_w, w_behav / total_w
        all_drifts = db.query(DriftResult).all()
        for d in all_drifts:
            new_overall = (
                (w_sem * d.semantic_score) +
                (w_lex * d.lexical_score) +
                (w_struct * d.structural_score) +
                (w_behav * d.behavioral_score)
            )
            d.overall_score = max(0.0, min(100.0, round(new_overall, 2)))
            if d.overall_score <= payload.healthy_threshold:
                d.status = "Healthy"
            elif d.overall_score <= payload.low_threshold:
                d.status = "Low Drift"
            elif d.overall_score <= payload.moderate_threshold:
                d.status = "Moderate Drift"
            elif d.overall_score <= payload.high_threshold:
                d.status = "High Drift"
            else:
                d.status = "Critical Drift"

    db.commit()
    db.refresh(record)

    return SettingsResponse(
        semantic_weight=record.semantic_weight,
        lexical_weight=record.lexical_weight,
        structural_weight=record.structural_weight,
        behavioral_weight=record.behavioral_weight,
        healthy_threshold=record.healthy_threshold,
        low_threshold=record.low_threshold,
        moderate_threshold=record.moderate_threshold,
        high_threshold=record.high_threshold,
        mock_mode=record.mock_mode,
        model_provider=record.model_provider,
        updated_at=record.updated_at
    )
