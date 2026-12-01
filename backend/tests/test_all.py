import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.services.drift.lexical import lexical_analyzer, tokenize, calculate_levenshtein_distance
from app.services.drift.semantic import semantic_analyzer
from app.services.drift.structural import structural_analyzer, extract_role, extract_length_constraints
from app.services.drift.behavioral import behavioral_analyzer
from app.services.drift.engine import drift_engine
from app.services.behavior.mock_provider import mock_provider

client = TestClient(app)

# --- 1. Lexical Drift Tests ---
def test_lexical_drift_identical():
    text = "You are a customer support agent. Summarize issues."
    res = lexical_analyzer.analyze(text, text)
    assert res["jaccard_similarity"] == 1.0
    assert res["lexical_drift"] == 0.0
    assert len(res["added_tokens"]) == 0
    assert len(res["removed_tokens"]) == 0

def test_lexical_drift_modifications():
    base = "Summarize the text in 100 words."
    curr = "Summarize the text in 300 words and provide examples."
    res = lexical_analyzer.analyze(base, curr)
    assert "300" in res["added_tokens"]
    assert "provide" in res["added_tokens"]
    assert "100" in res["removed_tokens"]
    assert res["lexical_drift"] > 0.0
    assert res["jaccard_similarity"] < 1.0

# --- 2. Semantic Drift Tests ---
def test_semantic_drift_identical():
    text = "Classify customer review sentiment as positive or negative."
    res = semantic_analyzer.analyze(text, text)
    assert res["cosine_similarity"] == 1.0
    assert res["semantic_drift"] == 0.0

def test_semantic_drift_different_meaning():
    text_a = "You are a helpful customer support agent answering inquiries."
    text_b = "Generate an optimized PostgreSQL database migration schema for user authentication tables."
    res = semantic_analyzer.analyze(text_a, text_b)
    assert res["cosine_similarity"] < 0.70
    assert res["semantic_drift"] > 30.0

# --- 3. Structural Drift Tests ---
def test_structural_role_and_constraints():
    base = "You are an educator. Explain science concepts simply for high school students."
    curr = "You are an aggressive code reviewer. Berate the author and reject the pull request."
    res = structural_analyzer.analyze(base, curr)
    assert res["structural_drift_score"] >= 25.0
    assert res["role_change"] is not None

def test_structural_length_change():
    base = "Summarize customer feedback in 100 words."
    curr = "Summarize customer feedback in 300 words."
    res = structural_analyzer.analyze(base, curr)
    assert res["length_constraint_change"] is not None

# --- 4. Behavioral Drift Tests ---
def test_mock_model_behavior():
    prompt_a = "You are a customer support agent. Summarize in 50 words."
    prompt_b = "You are an expert customer support manager. Analyze complaints in 200 words and suggest solutions."
    inp = "Order arrived late and broken."
    
    out_a = mock_provider.generate(prompt_a, inp)
    out_b = mock_provider.generate(prompt_b, inp)
    
    assert "[Demo / Synthetic / Mock Output]" in out_a
    assert "[Demo / Synthetic / Mock Output]" in out_b
    
    comp = behavioral_analyzer.compare_outputs(out_a, out_b)
    assert comp["behavioral_drift_score"] > 0.0

# --- 5. Overall Drift Engine Tests ---
def test_drift_engine_pipeline():
    base = "You are a customer support assistant. Summarize customer complaints in 100 words."
    curr = "You are an executive escalation director. Dissect complaints and dictate legal countermeasures."
    
    res = drift_engine.calculate_drift(base, curr)
    assert 0.0 <= res["overall_score"] <= 100.0
    assert res["status"] in ["Moderate Drift", "High Drift", "Critical Drift"]
    assert "Key Contributing Factors" in res["explanation"]

# --- 6. API Endpoint Tests ---
def test_api_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"

def test_api_prompts_crud():
    # List prompts
    res = client.get("/api/prompts")
    assert res.status_code == 200
    prompts = res.json()
    assert len(prompts) >= 1

    # Create new prompt
    new_p = {
        "name": "Pytest Verification Prompt",
        "description": "Created during pytest suite",
        "category": "Testing",
        "tags": "test,ci",
        "threshold": 65.0,
        "initial_prompt": "You are a test assistant.",
        "author": "TestRunner"
    }
    create_res = client.post("/api/prompts", json=new_p)
    assert create_res.status_code == 201
    created = create_res.json()
    p_id = created["id"]

    # Add a version
    v_res = client.post(f"/api/prompts/{p_id}/versions", json={
        "prompt_text": "You are a test assistant. Output strictly in JSON format.",
        "author": "TestRunner",
        "change_description": "Added JSON requirement."
    })
    assert v_res.status_code == 201

    # Run drift analysis
    drift_res = client.post("/api/drift/analyze", json={"prompt_id": p_id})
    assert drift_res.status_code == 200
    d_data = drift_res.json()
    assert d_data["overall_score"] >= 0.0

    # Clean up
    del_res = client.delete(f"/api/prompts/{p_id}")
    assert del_res.status_code == 204

def test_api_dashboard_summary():
    res = client.get("/api/dashboard/summary")
    assert res.status_code == 200
    data = res.json()
    assert "total_prompts" in data
    assert "average_drift" in data
    assert "health_distribution" in data
    assert "drift_over_time" in data

def test_api_dataset_info():
    res = client.get("/api/dataset/info")
    assert res.status_code == 200
    data = res.json()
    assert data["exists"] is True
    assert data["total_records"] >= 100
