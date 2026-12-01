from typing import Dict, Any, List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database.session import get_db
from app.models.models import Prompt, PromptVersion, DriftResult, Alert
from app.schemas.schemas import DashboardSummaryResponse, AlertResponse

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@router.get("/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(db: Session = Depends(get_db)):
    # 1. Total Prompts & Total Versions
    total_prompts = db.query(Prompt).count()
    total_versions = db.query(PromptVersion).count()

    # 2. Average Drift Score
    avg_drift_val = db.query(func.avg(DriftResult.overall_score)).scalar()
    avg_drift = round(float(avg_drift_val), 1) if avg_drift_val is not None else 0.0

    # 3. Active & Critical Alerts
    active_alerts = db.query(Alert).filter(Alert.status.in_(["New", "Investigating"])).count()
    critical_alerts = db.query(Alert).filter(Alert.status.in_(["New", "Investigating"]), Alert.severity == "Critical").count()

    # 4. Drift Over Time (most recent 20 drift results ordered chronologically)
    recent_drift = (
        db.query(DriftResult, Prompt.name)
        .join(Prompt, DriftResult.prompt_id == Prompt.id)
        .order_by(DriftResult.created_at.desc())
        .limit(20)
        .all()
    )
    drift_history = list(reversed(recent_drift))
    drift_over_time = [
        {
            "timestamp": d.created_at.strftime("%Y-%m-%d %H:%M"),
            "prompt_name": p_name,
            "overall_score": d.overall_score,
            "semantic_score": d.semantic_score,
            "lexical_score": d.lexical_score,
            "structural_score": d.structural_score,
            "behavioral_score": d.behavioral_score,
        }
        for d, p_name in drift_history
    ]

    # 5. Prompt Health Distribution
    health_dist = {"Healthy": 0, "Low Drift": 0, "Moderate Drift": 0, "High Drift": 0, "Critical Drift": 0}
    prompts = db.query(Prompt).all()
    for p in prompts:
        latest = (
            db.query(DriftResult)
            .filter(DriftResult.prompt_id == p.id)
            .order_by(DriftResult.created_at.desc())
            .first()
        )
        status_key = latest.status if latest else "Healthy"
        if status_key in health_dist:
            health_dist[status_key] += 1
        else:
            health_dist["Healthy"] += 1

    # 6. Component Averages across all evaluated runs
    comp_avgs = {
        "semantic": round(float(db.query(func.avg(DriftResult.semantic_score)).scalar() or 0.0), 1),
        "lexical": round(float(db.query(func.avg(DriftResult.lexical_score)).scalar() or 0.0), 1),
        "structural": round(float(db.query(func.avg(DriftResult.structural_score)).scalar() or 0.0), 1),
        "behavioral": round(float(db.query(func.avg(DriftResult.behavioral_score)).scalar() or 0.0), 1)
    }

    # 7. Frequently Changed Prompts (Version counts)
    v_counts = (
        db.query(Prompt.name, func.count(PromptVersion.id).label("v_count"))
        .join(PromptVersion, Prompt.id == PromptVersion.prompt_id)
        .group_by(Prompt.id)
        .order_by(func.count(PromptVersion.id).desc())
        .limit(5)
        .all()
    )
    frequently_changed = [{"name": name, "version_count": count} for name, count in v_counts]

    # 8. Recent Drift Events
    recent_events_raw = (
        db.query(DriftResult, Prompt.name, Prompt.category)
        .join(Prompt, DriftResult.prompt_id == Prompt.id)
        .order_by(DriftResult.created_at.desc())
        .limit(6)
        .all()
    )
    recent_drift_events = [
        {
            "id": d.id,
            "prompt_id": d.prompt_id,
            "prompt_name": p_name,
            "category": p_cat,
            "overall_score": d.overall_score,
            "status": d.status,
            "created_at": d.created_at.isoformat()
        }
        for d, p_name, p_cat in recent_events_raw
    ]

    # 9. Recent Alerts
    recent_alerts_raw = (
        db.query(Alert, Prompt.name)
        .join(Prompt, Alert.prompt_id == Prompt.id)
        .order_by(Alert.created_at.desc())
        .limit(5)
        .all()
    )
    recent_alerts = [
        AlertResponse(
            id=a.id,
            prompt_id=a.prompt_id,
            prompt_name=p_name,
            drift_result_id=a.drift_result_id,
            severity=a.severity,
            message=a.message,
            status=a.status,
            created_at=a.created_at,
            resolved_at=a.resolved_at
        )
        for a, p_name in recent_alerts_raw
    ]

    return DashboardSummaryResponse(
        total_prompts=total_prompts,
        total_versions=total_versions,
        average_drift=avg_drift,
        active_alerts=active_alerts,
        critical_alerts=critical_alerts,
        drift_over_time=drift_over_time,
        health_distribution=health_dist,
        component_averages=comp_avgs,
        frequently_changed_prompts=frequently_changed,
        recent_drift_events=recent_drift_events,
        recent_alerts=recent_alerts
    )
