import os
import pandas as pd
from fastapi import APIRouter, HTTPException, Query, Response
from fastapi.responses import FileResponse
from app.services.dataset.generator import dataset_generator, CATEGORIES
from app.schemas.schemas import DatasetInfoResponse

router = APIRouter(prefix="/dataset", tags=["Dataset"])

CSV_PATH = "data/prompt_drift_dataset.csv"
JSON_PATH = "data/prompt_drift_dataset.json"

@router.get("/info", response_model=DatasetInfoResponse)
def get_dataset_info():
    csv_exists = os.path.exists(CSV_PATH)
    total_records = 0
    sample_records = []

    if csv_exists:
        df = pd.read_csv(CSV_PATH)
        total_records = len(df)
        sample_records = df.head(5).to_dict(orient="records")

    return DatasetInfoResponse(
        exists=csv_exists,
        total_records=total_records,
        categories=CATEGORIES,
        file_path_csv=CSV_PATH,
        file_path_json=JSON_PATH,
        sample_records=sample_records
    )

@router.post("/generate", response_model=DatasetInfoResponse)
def generate_dataset(records_count: int = Query(100, ge=10, le=500)):
    records = dataset_generator.generate(target_count=records_count)
    dataset_generator.export(records)
    return get_dataset_info()

@router.get("/export")
def export_dataset(format: str = Query("csv", pattern="^(csv|json)$")):
    if format == "csv":
        if not os.path.exists(CSV_PATH):
            raise HTTPException(status_code=404, detail="Dataset CSV not found. Please generate first.")
        return FileResponse(
            path=CSV_PATH,
            filename="prompt_drift_dataset.csv",
            media_type="text/csv"
        )
    else:
        if not os.path.exists(JSON_PATH):
            raise HTTPException(status_code=404, detail="Dataset JSON not found. Please generate first.")
        return FileResponse(
            path=JSON_PATH,
            filename="prompt_drift_dataset.json",
            media_type="application/json"
        )
