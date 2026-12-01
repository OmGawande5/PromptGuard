from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.models import Prompt, PromptVersion, DriftResult, TestCase, Alert, SystemSettings, TestResult
from app.schemas.schemas import (
    DriftAnalysisRequest,
    DriftResultResponse,
    ComparisonResponse,
    TokenDiff,
    StructuralDiff,
    PromptVersionResponse
)
from app.services.drift.engine import drift_engine

router = APIRouter(prefix="/drift", tags=["Drift"])

@router.post("/analyze", response_model=DriftResultResponse)
def analyze_prompt_drift(payload: DriftAnalysisRequest, db: Session = Depends(get_db)):
    prompt = db.query(Prompt).filter(Prompt.id == payload.prompt_id).first()
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")

    base_id = payload.baseline_version_id or prompt.baseline_version_id
    curr_id = payload.current_version_id or prompt.current_version_id

    if not base_id or not curr_id:
        raise HTTPException(status_code=400, detail="Prompt must have both baseline and current versions configured")

    base_version = db.query(PromptVersion).filter(PromptVersion.id == base_id).first()
    curr_version = db.query(PromptVersion).filter(PromptVersion.id == curr_id).first()

    if not base_version or not curr_version:
        raise HTTPException(status_code=404, detail="Baseline or current version not found")

    # Fetch test cases for this prompt
    test_cases = db.query(TestCase).filter(TestCase.prompt_id == prompt.id).all()
    tc_dicts = [{"id": tc.id, "name": tc.name, "input_text": tc.input_text} for tc in test_cases]

    # Custom weights or system settings & thresholds
    sys_settings = db.query(SystemSettings).first()
    thresholds = None
    if sys_settings:
        thresholds = {
            "healthy": sys_settings.healthy_threshold,
            "low": sys_settings.low_threshold,
            "moderate": sys_settings.moderate_threshold,
            "high": sys_settings.high_threshold
        }

    weights = None
    if payload.semantic_weight is not None:
        weights = {
            "semantic": payload.semantic_weight,
            "lexical": payload.lexical_weight or 0.25,
            "structural": payload.structural_weight or 0.15,
            "behavioral": payload.behavioral_weight or 0.20
        }
    elif sys_settings:
        weights = {
            "semantic": sys_settings.semantic_weight,
            "lexical": sys_settings.lexical_weight,
            "structural": sys_settings.structural_weight,
            "behavioral": sys_settings.behavioral_weight
        }

    # Execute drift analysis with configured weights & thresholds
    analysis = drift_engine.calculate_drift(
        baseline_text=base_version.prompt_text,
        current_text=curr_version.prompt_text,
        test_cases=tc_dicts,
        weights=weights,
        thresholds=thresholds
    )

    # Save drift result to DB
    drift_result = DriftResult(
        prompt_id=prompt.id,
        baseline_version_id=base_version.id,
        current_version_id=curr_version.id,
        semantic_score=analysis["semantic_score"],
        lexical_score=analysis["lexical_score"],
        structural_score=analysis["structural_score"],
        behavioral_score=analysis["behavioral_score"],
        overall_score=analysis["overall_score"],
        status=analysis["status"],
        explanation=analysis["explanation"]
    )
    db.add(drift_result)
    db.flush()

    # Save test results
    for t_out in analysis["behavioral_details"]["test_outputs"]:
        if t_out["test_case_id"] != 0:
            tr = TestResult(
                test_case_id=t_out["test_case_id"],
                prompt_version_id=curr_version.id,
                output_text=t_out["current_output"],
                behavioral_score=t_out["behavioral_score"]
            )
            db.add(tr)

    # Check alert threshold
    if analysis["overall_score"] >= prompt.threshold:
        th_high = thresholds.get("high", 80.0) if thresholds else 80.0
        alert_severity = "Critical" if analysis["overall_score"] >= th_high else "High"
        alert = Alert(
            prompt_id=prompt.id,
            drift_result_id=drift_result.id,
            severity=alert_severity,
            message=f"Prompt '{prompt.name}' drift score of {analysis['overall_score']:.1f} exceeds threshold ({prompt.threshold:.1f}). Status: {analysis['status']}.",
            status="New"
        )
        db.add(alert)

    db.commit()
    db.refresh(drift_result)

    return DriftResultResponse(
        id=drift_result.id,
        prompt_id=drift_result.prompt_id,
        baseline_version_id=drift_result.baseline_version_id,
        current_version_id=drift_result.current_version_id,
        semantic_score=drift_result.semantic_score,
        lexical_score=drift_result.lexical_score,
        structural_score=drift_result.structural_score,
        behavioral_score=drift_result.behavioral_score,
        overall_score=drift_result.overall_score,
        status=drift_result.status,
        explanation=drift_result.explanation,
        created_at=drift_result.created_at,
        details={
            "lexical": analysis["lexical_details"],
            "structural": analysis["structural_details"],
            "semantic": analysis["semantic_details"],
            "behavioral": analysis["behavioral_details"]
        }
    )

@router.get("/prompts/{prompt_id}/drift", response_model=List[DriftResultResponse])
def get_prompt_drift_history(prompt_id: int, db: Session = Depends(get_db)):
    results = (
        db.query(DriftResult)
        .filter(DriftResult.prompt_id == prompt_id)
        .order_by(DriftResult.created_at.desc())
        .all()
    )
    return [DriftResultResponse.from_orm(r) for r in results]

@router.get("/recent", response_model=List[Dict[str, Any]])
def get_recent_drift_events(limit: int = 10, db: Session = Depends(get_db)):
    results = (
        db.query(DriftResult, Prompt.name, Prompt.category)
        .join(Prompt, DriftResult.prompt_id == Prompt.id)
        .order_by(DriftResult.created_at.desc())
        .limit(limit)
        .all()
    )

    output = []
    for drift, p_name, p_cat in results:
        output.append({
            "id": drift.id,
            "prompt_id": drift.prompt_id,
            "prompt_name": p_name,
            "category": p_cat,
            "baseline_version_id": drift.baseline_version_id,
            "current_version_id": drift.current_version_id,
            "overall_score": drift.overall_score,
            "semantic_score": drift.semantic_score,
            "lexical_score": drift.lexical_score,
            "structural_score": drift.structural_score,
            "behavioral_score": drift.behavioral_score,
            "status": drift.status,
            "created_at": drift.created_at
        })
    return output

@router.get("/prompts/{prompt_id}/compare", response_model=ComparisonResponse)
def compare_prompt_versions(
    prompt_id: int,
    base_id: Optional[int] = Query(None),
    curr_id: Optional[int] = Query(None),
    db: Session = Depends(get_db)
):
    prompt = db.query(Prompt).filter(Prompt.id == prompt_id).first()
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")

    b_id = base_id or prompt.baseline_version_id
    c_id = curr_id or prompt.current_version_id

    if not b_id or not c_id:
        raise HTTPException(status_code=400, detail="Prompt must have baseline and current version IDs specified")

    v_base = db.query(PromptVersion).filter(PromptVersion.id == b_id).first()
    v_curr = db.query(PromptVersion).filter(PromptVersion.id == c_id).first()

    if not v_base or not v_curr:
        raise HTTPException(status_code=404, detail="Baseline or current version not found")

    test_cases = db.query(TestCase).filter(TestCase.prompt_id == prompt.id).all()
    tc_dicts = [{"id": tc.id, "name": tc.name, "input_text": tc.input_text} for tc in test_cases]

    sys_settings = db.query(SystemSettings).first()
    weights = None
    thresholds = None
    if sys_settings:
        weights = {
            "semantic": sys_settings.semantic_weight,
            "lexical": sys_settings.lexical_weight,
            "structural": sys_settings.structural_weight,
            "behavioral": sys_settings.behavioral_weight
        }
        thresholds = {
            "healthy": sys_settings.healthy_threshold,
            "low": sys_settings.low_threshold,
            "moderate": sys_settings.moderate_threshold,
            "high": sys_settings.high_threshold
        }

    analysis = drift_engine.calculate_drift(
        baseline_text=v_base.prompt_text,
        current_text=v_curr.prompt_text,
        test_cases=tc_dicts,
        weights=weights,
        thresholds=thresholds
    )

    lex_res = analysis["lexical_details"]
    struct_res = analysis["structural_details"]

    token_diff = TokenDiff(
        added=lex_res["added_tokens"],
        removed=lex_res["removed_tokens"],
        unchanged=lex_res["unchanged_tokens"],
        jaccard_similarity=lex_res["jaccard_similarity"],
        normalized_edit_distance=lex_res["normalized_edit_distance"]
    )

    structural_diff = StructuralDiff(
        added_instructions=struct_res["added_instructions"],
        removed_instructions=struct_res["removed_instructions"],
        changed_constraints=struct_res["changed_constraints"],
        role_change=struct_res["role_change"],
        tone_change=struct_res["tone_change"],
        task_change=struct_res["task_change"],
        output_format_change=struct_res["output_format_change"],
        length_constraint_change=struct_res["length_constraint_change"],
        structural_drift_score=struct_res["structural_drift_score"]
    )

    return ComparisonResponse(
        prompt_id=prompt.id,
        baseline_version=PromptVersionResponse.from_orm(v_base),
        current_version=PromptVersionResponse.from_orm(v_curr),
        lexical_diff=token_diff,
        structural_diff=structural_diff,
        semantic_similarity=analysis["semantic_details"]["semantic_similarity"],
        semantic_drift=analysis["semantic_score"],
        lexical_similarity=lex_res["lexical_similarity"],
        lexical_drift=analysis["lexical_score"],
        structural_drift=analysis["structural_score"],
        behavioral_drift=analysis["behavioral_score"],
        overall_drift=analysis["overall_score"],
        status=analysis["status"],
        explanation=analysis["explanation"]
    )
