import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.models import Alert, Prompt
from app.schemas.schemas import AlertResponse, AlertUpdate

router = APIRouter(prefix="/alerts", tags=["Alerts"])

@router.get("", response_model=List[AlertResponse])
def get_alerts(
    status: Optional[str] = Query(None),
    severity: Optional[str] = Query(None),
    prompt_id: Optional[int] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(Alert, Prompt.name).join(Prompt, Alert.prompt_id == Prompt.id)

    if status and status != "All":
        query = query.filter(Alert.status == status)
    if severity and severity != "All":
        query = query.filter(Alert.severity == severity)
    if prompt_id is not None:
        query = query.filter(Alert.prompt_id == prompt_id)

    alerts_with_names = query.order_by(Alert.created_at.desc()).all()
    results = []
    for alert, p_name in alerts_with_names:
        results.append(AlertResponse(
            id=alert.id,
            prompt_id=alert.prompt_id,
            prompt_name=p_name,
            drift_result_id=alert.drift_result_id,
            severity=alert.severity,
            message=alert.message,
            status=alert.status,
            created_at=alert.created_at,
            resolved_at=alert.resolved_at
        ))
    return results

@router.put("/{alert_id}", response_model=AlertResponse)
def update_alert_status(alert_id: int, payload: AlertUpdate, db: Session = Depends(get_db)):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    alert.status = payload.status
    if payload.status == "Resolved":
        alert.resolved_at = datetime.datetime.utcnow()
    else:
        alert.resolved_at = None

    db.commit()
    db.refresh(alert)

    p_name = db.query(Prompt.name).filter(Prompt.id == alert.prompt_id).scalar()

    return AlertResponse(
        id=alert.id,
        prompt_id=alert.prompt_id,
        prompt_name=p_name,
        drift_result_id=alert.drift_result_id,
        severity=alert.severity,
        message=alert.message,
        status=alert.status,
        created_at=alert.created_at,
        resolved_at=alert.resolved_at
    )
