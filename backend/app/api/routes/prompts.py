from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.models import Prompt, PromptVersion, DriftResult, TestCase
from app.schemas.schemas import PromptCreate, PromptUpdate, PromptResponse, PromptVersionResponse

router = APIRouter(prefix="/prompts", tags=["Prompts"])

@router.get("", response_model=List[PromptResponse])
def get_prompts(
    category: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(Prompt)
    if category and category != "All":
        query = query.filter(Prompt.category == category)
    if search:
        search_fmt = f"%{search}%"
        query = query.filter((Prompt.name.ilike(search_fmt)) | (Prompt.description.ilike(search_fmt)))

    prompts = query.order_by(Prompt.updated_at.desc()).all()
    results = []

    for p in prompts:
        # Latest drift
        latest_drift = (
            db.query(DriftResult)
            .filter(DriftResult.prompt_id == p.id)
            .order_by(DriftResult.created_at.desc())
            .first()
        )
        versions = db.query(PromptVersion).filter(PromptVersion.prompt_id == p.id).order_by(PromptVersion.version_number.asc()).all()
        
        p_dict = {
            "id": p.id,
            "name": p.name,
            "description": p.description or "",
            "category": p.category,
            "tags": p.tags or "",
            "threshold": p.threshold,
            "baseline_version_id": p.baseline_version_id,
            "current_version_id": p.current_version_id,
            "created_at": p.created_at,
            "updated_at": p.updated_at,
            "versions": [PromptVersionResponse.from_orm(v) for v in versions],
            "latest_drift_score": latest_drift.overall_score if latest_drift else 0.0,
            "latest_drift_status": latest_drift.status if latest_drift else "Healthy"
        }
        results.append(PromptResponse(**p_dict))

    return results

@router.post("", response_model=PromptResponse, status_code=status.HTTP_201_CREATED)
def create_prompt(payload: PromptCreate, db: Session = Depends(get_db)):
    new_prompt = Prompt(
        name=payload.name,
        description=payload.description or "",
        category=payload.category,
        tags=payload.tags or "",
        threshold=payload.threshold
    )
    db.add(new_prompt)
    db.flush()

    # Create initial version 1
    v1 = PromptVersion(
        prompt_id=new_prompt.id,
        version_number=1,
        prompt_text=payload.initial_prompt,
        author=payload.author or "Admin",
        change_description="Initial prompt baseline creation."
    )
    db.add(v1)
    db.flush()

    new_prompt.baseline_version_id = v1.id
    new_prompt.current_version_id = v1.id
    db.commit()
    db.refresh(new_prompt)

    return PromptResponse(
        id=new_prompt.id,
        name=new_prompt.name,
        description=new_prompt.description,
        category=new_prompt.category,
        tags=new_prompt.tags,
        threshold=new_prompt.threshold,
        baseline_version_id=new_prompt.baseline_version_id,
        current_version_id=new_prompt.current_version_id,
        created_at=new_prompt.created_at,
        updated_at=new_prompt.updated_at,
        versions=[PromptVersionResponse.from_orm(v1)],
        latest_drift_score=0.0,
        latest_drift_status="Healthy"
    )

@router.get("/{prompt_id}", response_model=PromptResponse)
def get_prompt(prompt_id: int, db: Session = Depends(get_db)):
    prompt = db.query(Prompt).filter(Prompt.id == prompt_id).first()
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")

    latest_drift = (
        db.query(DriftResult)
        .filter(DriftResult.prompt_id == prompt.id)
        .order_by(DriftResult.created_at.desc())
        .first()
    )
    versions = db.query(PromptVersion).filter(PromptVersion.prompt_id == prompt.id).order_by(PromptVersion.version_number.asc()).all()

    return PromptResponse(
        id=prompt.id,
        name=prompt.name,
        description=prompt.description or "",
        category=prompt.category,
        tags=prompt.tags or "",
        threshold=prompt.threshold,
        baseline_version_id=prompt.baseline_version_id,
        current_version_id=prompt.current_version_id,
        created_at=prompt.created_at,
        updated_at=prompt.updated_at,
        versions=[PromptVersionResponse.from_orm(v) for v in versions],
        latest_drift_score=latest_drift.overall_score if latest_drift else 0.0,
        latest_drift_status=latest_drift.status if latest_drift else "Healthy"
    )

@router.put("/{prompt_id}", response_model=PromptResponse)
def update_prompt(prompt_id: int, payload: PromptUpdate, db: Session = Depends(get_db)):
    prompt = db.query(Prompt).filter(Prompt.id == prompt_id).first()
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")

    if payload.name is not None: prompt.name = payload.name
    if payload.description is not None: prompt.description = payload.description
    if payload.category is not None: prompt.category = payload.category
    if payload.tags is not None: prompt.tags = payload.tags
    if payload.threshold is not None: prompt.threshold = payload.threshold
    if payload.baseline_version_id is not None: prompt.baseline_version_id = payload.baseline_version_id
    if payload.current_version_id is not None: prompt.current_version_id = payload.current_version_id

    db.commit()
    db.refresh(prompt)
    return get_prompt(prompt_id=prompt_id, db=db)

@router.delete("/{prompt_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_prompt(prompt_id: int, db: Session = Depends(get_db)):
    prompt = db.query(Prompt).filter(Prompt.id == prompt_id).first()
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")
    db.delete(prompt)
    db.commit()
    return None
