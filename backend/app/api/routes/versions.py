from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.models import Prompt, PromptVersion
from app.schemas.schemas import PromptVersionCreate, PromptVersionResponse

router = APIRouter(tags=["Versions"])

@router.get("/prompts/{prompt_id}/versions", response_model=List[PromptVersionResponse])
def get_prompt_versions(prompt_id: int, db: Session = Depends(get_db)):
    prompt = db.query(Prompt).filter(Prompt.id == prompt_id).first()
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")

    versions = (
        db.query(PromptVersion)
        .filter(PromptVersion.prompt_id == prompt_id)
        .order_by(PromptVersion.version_number.asc())
        .all()
    )
    return [PromptVersionResponse.from_orm(v) for v in versions]

@router.post("/prompts/{prompt_id}/versions", response_model=PromptVersionResponse, status_code=status.HTTP_201_CREATED)
def create_prompt_version(
    prompt_id: int,
    payload: PromptVersionCreate,
    db: Session = Depends(get_db)
):
    prompt = db.query(Prompt).filter(Prompt.id == prompt_id).first()
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")

    # Determine next version number
    latest_version = (
        db.query(PromptVersion)
        .filter(PromptVersion.prompt_id == prompt_id)
        .order_by(PromptVersion.version_number.desc())
        .first()
    )
    next_v_num = (latest_version.version_number + 1) if latest_version else 1

    new_version = PromptVersion(
        prompt_id=prompt_id,
        version_number=next_v_num,
        prompt_text=payload.prompt_text,
        author=payload.author or "Admin",
        change_description=payload.change_description or ""
    )
    db.add(new_version)
    db.flush()

    if payload.set_as_current:
        prompt.current_version_id = new_version.id

    db.commit()
    db.refresh(new_version)

    return PromptVersionResponse.from_orm(new_version)

@router.get("/versions/{version_id}", response_model=PromptVersionResponse)
def get_version(version_id: int, db: Session = Depends(get_db)):
    version = db.query(PromptVersion).filter(PromptVersion.id == version_id).first()
    if not version:
        raise HTTPException(status_code=404, detail="Version not found")
    return PromptVersionResponse.from_orm(version)
