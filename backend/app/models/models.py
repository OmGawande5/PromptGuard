from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Float, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.database.session import Base

class Prompt(Base):
    __tablename__ = "prompts"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    category = Column(String(100), nullable=False, default="General")
    tags = Column(String(255), nullable=True, default="")
    baseline_version_id = Column(Integer, nullable=True)
    current_version_id = Column(Integer, nullable=True)
    threshold = Column(Float, nullable=False, default=60.0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    versions = relationship("PromptVersion", back_populates="prompt", cascade="all, delete-orphan", foreign_keys="PromptVersion.prompt_id")
    test_cases = relationship("TestCase", back_populates="prompt", cascade="all, delete-orphan")
    drift_results = relationship("DriftResult", back_populates="prompt", cascade="all, delete-orphan")
    alerts = relationship("Alert", back_populates="prompt", cascade="all, delete-orphan")


class PromptVersion(Base):
    __tablename__ = "prompt_versions"

    id = Column(Integer, primary_key=True, index=True)
    prompt_id = Column(Integer, ForeignKey("prompts.id", ondelete="CASCADE"), nullable=False)
    version_number = Column(Integer, nullable=False)
    prompt_text = Column(Text, nullable=False)
    author = Column(String(100), nullable=False, default="System")
    change_description = Column(Text, nullable=True, default="")
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    prompt = relationship("Prompt", back_populates="versions", foreign_keys=[prompt_id])
    test_results = relationship("TestResult", back_populates="prompt_version", cascade="all, delete-orphan")


class DriftResult(Base):
    __tablename__ = "drift_results"

    id = Column(Integer, primary_key=True, index=True)
    prompt_id = Column(Integer, ForeignKey("prompts.id", ondelete="CASCADE"), nullable=False)
    baseline_version_id = Column(Integer, ForeignKey("prompt_versions.id"), nullable=False)
    current_version_id = Column(Integer, ForeignKey("prompt_versions.id"), nullable=False)
    semantic_score = Column(Float, nullable=False)
    lexical_score = Column(Float, nullable=False)
    structural_score = Column(Float, nullable=False)
    behavioral_score = Column(Float, nullable=False)
    overall_score = Column(Float, nullable=False)
    status = Column(String(50), nullable=False)  # Healthy, Low Drift, Moderate Drift, High Drift, Critical Drift
    explanation = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    prompt = relationship("Prompt", back_populates="drift_results")
    alerts = relationship("Alert", back_populates="drift_result")


class TestCase(Base):
    __tablename__ = "test_cases"

    id = Column(Integer, primary_key=True, index=True)
    prompt_id = Column(Integer, ForeignKey("prompts.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    input_text = Column(Text, nullable=False)
    expected_behavior = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    prompt = relationship("Prompt", back_populates="test_cases")
    test_results = relationship("TestResult", back_populates="test_case", cascade="all, delete-orphan")


class TestResult(Base):
    __tablename__ = "test_results"

    id = Column(Integer, primary_key=True, index=True)
    test_case_id = Column(Integer, ForeignKey("test_cases.id", ondelete="CASCADE"), nullable=False)
    prompt_version_id = Column(Integer, ForeignKey("prompt_versions.id", ondelete="CASCADE"), nullable=False)
    output_text = Column(Text, nullable=False)
    behavioral_score = Column(Float, nullable=False, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    test_case = relationship("TestCase", back_populates="test_results")
    prompt_version = relationship("PromptVersion", back_populates="test_results")


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    prompt_id = Column(Integer, ForeignKey("prompts.id", ondelete="CASCADE"), nullable=False)
    drift_result_id = Column(Integer, ForeignKey("drift_results.id", ondelete="SET NULL"), nullable=True)
    severity = Column(String(50), nullable=False)  # Low, Moderate, High, Critical
    message = Column(Text, nullable=False)
    status = Column(String(50), nullable=False, default="New")  # New, Investigating, Resolved
    created_at = Column(DateTime, default=datetime.utcnow)
    resolved_at = Column(DateTime, nullable=True)

    # Relationships
    prompt = relationship("Prompt", back_populates="alerts")
    drift_result = relationship("DriftResult", back_populates="alerts")


class AnalysisRun(Base):
    __tablename__ = "analysis_runs"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    dataset_name = Column(String(255), nullable=False)
    total_records = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    configuration_json = Column(Text, nullable=False)
    metrics_json = Column(Text, nullable=False)


class SystemSettings(Base):
    __tablename__ = "system_settings"

    id = Column(Integer, primary_key=True, index=True)
    semantic_weight = Column(Float, default=0.40)
    lexical_weight = Column(Float, default=0.25)
    structural_weight = Column(Float, default=0.15)
    behavioral_weight = Column(Float, default=0.20)
    healthy_threshold = Column(Float, default=20.0)
    low_threshold = Column(Float, default=40.0)
    moderate_threshold = Column(Float, default=60.0)
    high_threshold = Column(Float, default=80.0)
    mock_mode = Column(Boolean, default=True)
    model_provider = Column(String(50), default="mock")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
