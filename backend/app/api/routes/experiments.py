import json
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.models import AnalysisRun
from app.schemas.schemas import ExperimentRunRequest, ExperimentResponse
from app.services.dataset.evaluator import dataset_evaluator
from app.services.dataset.generator import dataset_generator

router = APIRouter(prefix="/experiments", tags=["Experiments"])

@router.post("/run", response_model=ExperimentResponse)
def run_experiment(payload: ExperimentRunRequest, db: Session = Depends(get_db)):
    if payload.use_fresh_dataset:
        recs = dataset_generator.generate(payload.sample_size or 100)
        dataset_generator.export(recs)

    eval_result = dataset_evaluator.evaluate("data/prompt_drift_dataset.csv")

    # Persist analysis run in database
    run_record = AnalysisRun(
        name=payload.run_name,
        dataset_name=eval_result["dataset_name"],
        total_records=eval_result["total_records"],
        configuration_json=json.dumps({"sample_size": payload.sample_size, "fresh": payload.use_fresh_dataset}),
        metrics_json=json.dumps(eval_result)
    )
    db.add(run_record)
    db.commit()
    db.refresh(run_record)

    return ExperimentResponse(
        id=run_record.id,
        name=run_record.name,
        dataset_name=run_record.dataset_name,
        total_records=run_record.total_records,
        created_at=run_record.created_at,
        metrics=eval_result["metrics"],
        confusion_matrix=eval_result["confusion_matrix"],
        classification_report=eval_result["classification_report"],
        score_distribution=eval_result["score_distribution"],
        sample_results=eval_result["sample_records"]
    )

@router.get("", response_model=List[Dict[str, Any]])
def list_experiments(db: Session = Depends(get_db)):
    runs = db.query(AnalysisRun).order_by(AnalysisRun.created_at.desc()).all()
    results = []
    for r in runs:
        try:
            m_data = json.loads(r.metrics_json)
            metrics_summary = m_data.get("metrics", {})
        except Exception:
            metrics_summary = {}

        results.append({
            "id": r.id,
            "name": r.name,
            "dataset_name": r.dataset_name,
            "total_records": r.total_records,
            "created_at": r.created_at,
            "metrics": metrics_summary
        })
    return results

@router.get("/{run_id}", response_model=ExperimentResponse)
def get_experiment(run_id: int, db: Session = Depends(get_db)):
    run_record = db.query(AnalysisRun).filter(AnalysisRun.id == run_id).first()
    if not run_record:
        raise HTTPException(status_code=404, detail="Experiment run not found")

    data = json.loads(run_record.metrics_json)
    return ExperimentResponse(
        id=run_record.id,
        name=run_record.name,
        dataset_name=run_record.dataset_name,
        total_records=run_record.total_records,
        created_at=run_record.created_at,
        metrics=data.get("metrics", {}),
        confusion_matrix=data.get("confusion_matrix", {}),
        classification_report=data.get("classification_report", {}),
        score_distribution=data.get("score_distribution", {}),
        sample_results=data.get("sample_records", [])
    )
