from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

# --- Prompt Schemas ---
class PromptBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = ""
    category: str = Field(default="General", max_length=100)
    tags: Optional[str] = ""
    threshold: float = Field(default=60.0, ge=0.0, le=100.0)

class PromptCreate(PromptBase):
    initial_prompt: str = Field(..., min_length=1, description="Initial text for version 1")
    author: Optional[str] = "Admin"

class PromptUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[str] = None
    threshold: Optional[float] = None
    baseline_version_id: Optional[int] = None
    current_version_id: Optional[int] = None

class PromptVersionResponse(BaseModel):
    id: int
    prompt_id: int
    version_number: int
    prompt_text: str
    author: str
    change_description: Optional[str] = ""
    created_at: datetime

    class Config:
        from_attributes = True

class PromptResponse(PromptBase):
    id: int
    baseline_version_id: Optional[int] = None
    current_version_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    versions: List[PromptVersionResponse] = []
    latest_drift_score: Optional[float] = None
    latest_drift_status: Optional[str] = None

    class Config:
        from_attributes = True

class PromptVersionCreate(BaseModel):
    prompt_text: str = Field(..., min_length=1)
    author: Optional[str] = "Admin"
    change_description: Optional[str] = ""
    set_as_current: Optional[bool] = True

# --- Drift Schemas ---
class DriftAnalysisRequest(BaseModel):
    prompt_id: int
    baseline_version_id: Optional[int] = None
    current_version_id: Optional[int] = None
    semantic_weight: Optional[float] = None
    lexical_weight: Optional[float] = None
    structural_weight: Optional[float] = None
    behavioral_weight: Optional[float] = None

class TokenDiff(BaseModel):
    added: List[str] = []
    removed: List[str] = []
    unchanged: List[str] = []
    jaccard_similarity: float
    normalized_edit_distance: float

class StructuralDiff(BaseModel):
    added_instructions: List[str] = []
    removed_instructions: List[str] = []
    changed_constraints: List[str] = []
    role_change: Optional[str] = None
    tone_change: Optional[str] = None
    task_change: Optional[str] = None
    output_format_change: Optional[str] = None
    length_constraint_change: Optional[str] = None
    structural_drift_score: float

class BehavioralDiff(BaseModel):
    total_test_cases: int
    passed_tests: int
    failed_tests: int
    avg_semantic_similarity: float
    avg_length_delta: float
    behavioral_drift_score: float
    test_outputs: List[Dict[str, Any]] = []

class DriftResultResponse(BaseModel):
    id: int
    prompt_id: int
    baseline_version_id: int
    current_version_id: int
    semantic_score: float
    lexical_score: float
    structural_score: float
    behavioral_score: float
    overall_score: float
    status: str
    explanation: str
    created_at: datetime
    details: Optional[Dict[str, Any]] = None

    class Config:
        from_attributes = True

# --- Comparison Schemas ---
class ComparisonResponse(BaseModel):
    prompt_id: int
    baseline_version: PromptVersionResponse
    current_version: PromptVersionResponse
    lexical_diff: TokenDiff
    structural_diff: StructuralDiff
    semantic_similarity: float
    semantic_drift: float
    lexical_similarity: float
    lexical_drift: float
    structural_drift: float
    behavioral_drift: float
    overall_drift: float
    status: str
    explanation: str

# --- Test Case Schemas ---
class TestCaseBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    input_text: str = Field(..., min_length=1)
    expected_behavior: Optional[str] = ""

class TestCaseCreate(TestCaseBase):
    prompt_id: int

class TestCaseUpdate(BaseModel):
    prompt_id: Optional[int] = None
    name: Optional[str] = None
    input_text: Optional[str] = None
    expected_behavior: Optional[str] = None

class TestResultResponse(BaseModel):
    id: int
    test_case_id: int
    prompt_version_id: int
    output_text: str
    behavioral_score: float
    created_at: datetime

    class Config:
        from_attributes = True

class TestCaseResponse(TestCaseBase):
    id: int
    prompt_id: int
    created_at: datetime
    latest_baseline_output: Optional[str] = None
    latest_current_output: Optional[str] = None
    latest_score: Optional[float] = None

    class Config:
        from_attributes = True

# --- Alert Schemas ---
class AlertResponse(BaseModel):
    id: int
    prompt_id: int
    prompt_name: Optional[str] = None
    drift_result_id: Optional[int] = None
    severity: str
    message: str
    status: str
    created_at: datetime
    resolved_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class AlertUpdate(BaseModel):
    status: str = Field(..., pattern="^(New|Investigating|Resolved)$")

# --- Settings Schemas ---
class SettingsResponse(BaseModel):
    semantic_weight: float
    lexical_weight: float
    structural_weight: float
    behavioral_weight: float
    healthy_threshold: float
    low_threshold: float
    moderate_threshold: float
    high_threshold: float
    mock_mode: bool
    model_provider: str
    updated_at: Optional[datetime] = None

class SettingsUpdateRequest(BaseModel):
    semantic_weight: float = Field(..., ge=0.0, le=1.0)
    lexical_weight: float = Field(..., ge=0.0, le=1.0)
    structural_weight: float = Field(..., ge=0.0, le=1.0)
    behavioral_weight: float = Field(..., ge=0.0, le=1.0)
    healthy_threshold: float = Field(default=20.0, ge=0.0, le=100.0)
    low_threshold: float = Field(default=40.0, ge=0.0, le=100.0)
    moderate_threshold: float = Field(default=60.0, ge=0.0, le=100.0)
    high_threshold: float = Field(default=80.0, ge=0.0, le=100.0)
    mock_mode: bool = True
    model_provider: str = "mock"

# --- Dashboard & Analytics ---
class MetricCard(BaseModel):
    title: str
    value: Any
    change: Optional[str] = None
    trend: Optional[str] = None  # "up" | "down" | "neutral"

class DashboardSummaryResponse(BaseModel):
    total_prompts: int
    total_versions: int
    average_drift: float
    active_alerts: int
    critical_alerts: int
    drift_over_time: List[Dict[str, Any]]
    health_distribution: Dict[str, int]
    component_averages: Dict[str, float]
    frequently_changed_prompts: List[Dict[str, Any]]
    recent_drift_events: List[Dict[str, Any]]
    recent_alerts: List[AlertResponse]

# --- Experiment & Dataset ---
class DatasetInfoResponse(BaseModel):
    exists: bool
    total_records: int
    categories: List[str]
    file_path_csv: str
    file_path_json: str
    sample_records: List[Dict[str, Any]] = []

class ExperimentRunRequest(BaseModel):
    run_name: str = "Benchmark Evaluation Run"
    sample_size: Optional[int] = None
    use_fresh_dataset: Optional[bool] = False

class ExperimentResponse(BaseModel):
    id: int
    name: str
    dataset_name: str
    total_records: int
    created_at: datetime
    metrics: Dict[str, Any]
    confusion_matrix: Dict[str, Any]
    classification_report: Dict[str, Any]
    score_distribution: Dict[str, int]
    sample_results: List[Dict[str, Any]]
