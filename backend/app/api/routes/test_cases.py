from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.models import TestCase, TestResult, Prompt, PromptVersion
from app.schemas.schemas import TestCaseCreate, TestCaseUpdate, TestCaseResponse, TestResultResponse
from app.services.drift.behavioral import behavioral_analyzer
from app.services.behavior.openai_provider import get_model_provider

router = APIRouter(prefix="/test-cases", tags=["Test Cases"])

@router.get("", response_model=List[TestCaseResponse])
def get_test_cases(
    prompt_id: Optional[int] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(TestCase)
    if prompt_id is not None:
        query = query.filter(TestCase.prompt_id == prompt_id)

    cases = query.order_by(TestCase.id.asc()).all()
    results = []

    for tc in cases:
        # Fetch latest test result if available
        latest_res = (
            db.query(TestResult)
            .filter(TestResult.test_case_id == tc.id)
            .order_by(TestResult.created_at.desc())
            .first()
        )
        results.append(TestCaseResponse(
            id=tc.id,
            prompt_id=tc.prompt_id,
            name=tc.name,
            input_text=tc.input_text,
            expected_behavior=tc.expected_behavior or "",
            created_at=tc.created_at,
            latest_current_output=latest_res.output_text if latest_res else None,
            latest_score=latest_res.behavioral_score if latest_res else None
        ))
    return results

@router.post("", response_model=TestCaseResponse, status_code=status.HTTP_201_CREATED)
def create_test_case(payload: TestCaseCreate, db: Session = Depends(get_db)):
    prompt = db.query(Prompt).filter(Prompt.id == payload.prompt_id).first()
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")

    new_tc = TestCase(
        prompt_id=payload.prompt_id,
        name=payload.name,
        input_text=payload.input_text,
        expected_behavior=payload.expected_behavior or ""
    )
    db.add(new_tc)
    db.commit()
    db.refresh(new_tc)

    return TestCaseResponse(
        id=new_tc.id,
        prompt_id=new_tc.prompt_id,
        name=new_tc.name,
        input_text=new_tc.input_text,
        expected_behavior=new_tc.expected_behavior or "",
        created_at=new_tc.created_at
    )

@router.put("/{test_case_id}", response_model=TestCaseResponse)
def update_test_case(test_case_id: int, payload: TestCaseUpdate, db: Session = Depends(get_db)):
    tc = db.query(TestCase).filter(TestCase.id == test_case_id).first()
    if not tc:
        raise HTTPException(status_code=404, detail="Test case not found")

    if payload.prompt_id is not None:
        p_check = db.query(Prompt).filter(Prompt.id == payload.prompt_id).first()
        if not p_check:
            raise HTTPException(status_code=404, detail="Prompt not found")
        tc.prompt_id = payload.prompt_id
    if payload.name is not None: tc.name = payload.name
    if payload.input_text is not None: tc.input_text = payload.input_text
    if payload.expected_behavior is not None: tc.expected_behavior = payload.expected_behavior

    db.commit()
    db.refresh(tc)

    return TestCaseResponse(
        id=tc.id,
        prompt_id=tc.prompt_id,
        name=tc.name,
        input_text=tc.input_text,
        expected_behavior=tc.expected_behavior or "",
        created_at=tc.created_at
    )

@router.delete("/{test_case_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_test_case(test_case_id: int, db: Session = Depends(get_db)):
    tc = db.query(TestCase).filter(TestCase.id == test_case_id).first()
    if not tc:
        raise HTTPException(status_code=404, detail="Test case not found")
    db.delete(tc)
    db.commit()
    return None

@router.post("/{test_case_id}/run", response_model=Dict[str, Any])
def run_single_test_case(test_case_id: int, db: Session = Depends(get_db)):
    tc = db.query(TestCase).filter(TestCase.id == test_case_id).first()
    if not tc:
        raise HTTPException(status_code=404, detail="Test case not found")

    prompt = db.query(Prompt).filter(Prompt.id == tc.prompt_id).first()
    if not prompt or not prompt.baseline_version_id or not prompt.current_version_id:
        raise HTTPException(status_code=400, detail="Prompt must have baseline and current version IDs set")

    v_base = db.query(PromptVersion).filter(PromptVersion.id == prompt.baseline_version_id).first()
    v_curr = db.query(PromptVersion).filter(PromptVersion.id == prompt.current_version_id).first()

    provider = get_model_provider()
    out_base = provider.generate(v_base.prompt_text, tc.input_text)
    if v_base.id == v_curr.id or v_base.prompt_text.strip() == v_curr.prompt_text.strip():
        out_curr = out_base
    else:
        import time
        time.sleep(0.5)
        out_curr = provider.generate(v_curr.prompt_text, tc.input_text)

    comp = behavioral_analyzer.compare_outputs(out_base, out_curr)

    # Save to test_results
    tr = TestResult(
        test_case_id=tc.id,
        prompt_version_id=v_curr.id,
        output_text=out_curr,
        behavioral_score=comp["behavioral_drift_score"]
    )
    db.add(tr)
    db.commit()

    return {
        "test_case_id": tc.id,
        "test_case_name": tc.name,
        "input_text": tc.input_text,
        "baseline_output": out_base,
        "current_output": out_curr,
        "behavioral_drift_score": comp["behavioral_drift_score"],
        "semantic_similarity": comp["semantic_similarity"],
        "length_delta_ratio": comp["length_delta_ratio"],
        "keyword_overlap": comp["keyword_overlap"],
        "format_match": comp["format_match"],
        "differences_summary": comp["differences_summary"]
    }

@router.post("/run-all", response_model=Dict[str, Any])
def run_all_test_cases(prompt_id: int = Query(...), db: Session = Depends(get_db)):
    prompt = db.query(Prompt).filter(Prompt.id == prompt_id).first()
    if not prompt or not prompt.baseline_version_id or not prompt.current_version_id:
        raise HTTPException(status_code=400, detail="Prompt must have baseline and current version IDs set")

    v_base = db.query(PromptVersion).filter(PromptVersion.id == prompt.baseline_version_id).first()
    v_curr = db.query(PromptVersion).filter(PromptVersion.id == prompt.current_version_id).first()

    test_cases = db.query(TestCase).filter(TestCase.prompt_id == prompt_id).all()
    if not test_cases:
        raise HTTPException(status_code=400, detail="No test cases found for this prompt")

    tc_dicts = [{"id": tc.id, "name": tc.name, "input_text": tc.input_text} for tc in test_cases]
    result = behavioral_analyzer.run_test_suite(v_base.prompt_text, v_curr.prompt_text, tc_dicts)

    # Store test results
    for t_out in result["test_outputs"]:
        tr = TestResult(
            test_case_id=t_out["test_case_id"],
            prompt_version_id=v_curr.id,
            output_text=t_out["current_output"],
            behavioral_score=t_out["behavioral_score"]
        )
        db.add(tr)
    db.commit()

    return result
