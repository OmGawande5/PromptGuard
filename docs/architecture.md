# PromptGuard System Architecture & Engineering Specifications

## 1. System Overview
**PromptGuard** is an AI-powered prompt drift detection and continuous observability system engineered to quantify, explain, and monitor prompt evolution across Large Language Model (LLM) pipelines.

```
       +-------------------------------------------------------------+
       |               PromptGuard Web Application                   |
       |  (React 18 + TypeScript + Vite + Tailwind CSS + Recharts)   |
       +------------------------------+------------------------------+
                                      | HTTP REST / JSON
                                      v
       +-------------------------------------------------------------+
       |                   FastAPI API Gateway                       |
       |         (Pydantic Validation, CORS, Async Handlers)         |
       +------------------------------+------------------------------+
                                      |
       +------------------------------v------------------------------+
       |                 Drift Detection Engine                      |
       |  +--------------------+             +--------------------+  |
       |  |   Lexical Engine   |             |  Semantic Engine   |  |
       |  | (Jaccard, Levensh) |             | (all-MiniLM-L6-v2) |  |
       |  +--------------------+             +--------------------+  |
       |  +--------------------+             +--------------------+  |
       |  | Structural Engine  |             | Behavioral Engine  |  |
       |  | (Regex, Rules, NLP)|             | (Mock / OpenAI)    |  |
       |  +--------------------+             +--------------------+  |
       +------------------------------+------------------------------+
                                      |
                     +----------------v----------------+
                     |         Scoring Engine          |
                     |  (Normalized Weighted Formula)  |
                     +----------------+----------------+
                                      |
                     +----------------v----------------+
                     |      Explainability Engine      |
                     |  (Factor Attribution & Advice)  |
                     +----------------+----------------+
                                      |
                     +----------------v----------------+
                     |         Alert Dispatcher        |
                     | (Threshold Checks, Severities)  |
                     +----------------+----------------+
                                      |
                     +----------------v----------------+
                     |    SQLite / SQLAlchemy ORM      |
                     |   (Relational Data Storage)     |
                     +---------------------------------+
```

---

## 2. Component Design

### 2.1 Lexical Analyzer (`lexical.py`)
- **Tokenization**: Regex extraction of linguistic tokens ($\b\w+\b$) in lowercased normalized space.
- **Jaccard Distance**: Measures token vocabulary overlap ratio.
- **Normalized Levenshtein Distance**: Dynamic programming string edit distance divided by maximum string length.
- **Visual Segment Diff**: SequenceMatcher computing precise word insertions, deletions, and substitutions.

### 2.2 Semantic Analyzer (`semantic.py`)
- **Embedding Model**: `sentence-transformers/all-MiniLM-L6-v2` producing 384-dimensional dense vectors.
- **Vector Normalization**: Cosine similarity $S_C = \frac{\mathbf{u} \cdot \mathbf{v}}{\|\mathbf{u}\| \|\mathbf{v}\|}$.
- **Fallback Vectorizer**: Sub-word character $n$-gram TF-IDF for air-gapped environments.
- **Vector Caching**: SHA-256 keyed cache preventing redundant re-encodings.

### 2.3 Structural Analyzer (`structural.py`)
- **Role Detection**: Extracts personas ("You are...", "Act as...").
- **Constraint Parsing**: Identifies restrictive directives ("Never...", "Limit to...", "Ensure...").
- **Task & Verb Classification**: Pinpoints core intent verbs (summarize, extract, classify, synthesize).
- **Format & Length Requirements**: Detects word count bounds and format structures (JSON, Markdown, Bullets).

### 2.4 Behavioral Analyzer (`behavioral.py`)
- **Test Harness**: Runs test inputs against both baseline and current prompts.
- **Model Providers**:
  - `MockModelProvider`: Deterministic, offline, prompt-conditioned text generator.
  - `OpenAIModelProvider`: Optional adapter for live GPT models via OpenAI API.
- **Output Comparison**: Quantifies output semantic drift, output length delta, keyword shift, and format divergence.

### 2.5 Scoring & Alert Engine (`engine.py`)
- Computes normalized overall drift:
  $$D = w_s D_s + w_l D_l + w_{st} D_{st} + w_b D_b$$
- Classifies drift severity into five standard tiers:
  - **Healthy**: $0 \le D \le 20$
  - **Low Drift**: $21 \le D \le 40$
  - **Moderate Drift**: $41 \le D \le 60$
  - **High Drift**: $61 \le D \le 80$
  - **Critical Drift**: $81 \le D \le 100$
- Generates alerts when $D \ge \text{Threshold}$ with statuses: `New`, `Investigating`, `Resolved`.

---

## 3. Database Schema

- **prompts**: Core prompt entity, baseline/current version pointers, custom threshold.
- **prompt_versions**: Immutable prompt snapshots with author, change description, and text.
- **drift_results**: Historical calculation results storing individual and overall scores, status, and explanations.
- **test_cases**: Reusable test inputs and expected behavior definitions linked to prompts.
- **test_results**: Specific outputs and behavioral scores per test execution.
- **alerts**: Notification queue with severity levels and operational resolution timestamps.
- **analysis_runs**: Experiment logs storing synthetic benchmark evaluations and confusion matrices.
- **system_settings**: Global weight configuration and threshold preferences.
