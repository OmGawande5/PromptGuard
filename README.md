# PromptGuard — AI-Powered Prompt Drift Detection and Monitoring System

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688.svg?style=flat&logo=fastapi)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/Frontend-React%2018%20%7C%20TypeScript-61DAFB.svg?style=flat&logo=react)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Bundler-Vite%208-646CFF.svg?style=flat&logo=vite)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/Styling-Tailwind%20CSS-38B2AC.svg?style=flat&logo=tailwind-css)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> A production-style AI & Data Science observability platform engineered to detect, quantify, explain, and continuously monitor prompt drift across Large Language Model pipelines.

---

## 1. Project Overview & Problem Statement

Large Language Model (LLM) applications rely heavily on carefully tuned system prompts. Over development lifecycles, prompts evolve: engineers introduce constraints, adjust output formats, add few-shot demonstrations, modify personas, or compress token budgets. 

Traditional text-diff tools (such as Git diff or Levenshtein distance) merely identify character or word edits. They cannot determine:
- **Whether the conceptual meaning changed** (Semantic Drift)
- **Whether critical instructions or negative constraints were altered** (Structural Drift)
- **Whether model outputs significantly diverged** (Behavioral Drift)
- **Whether accumulated changes warrant human intervention**

**PromptGuard** addresses this gap by combining **Lexical**, **Semantic**, **Structural**, and **Behavioral** drift signals into an interpretable **Unified Prompt Drift Score** with automated alerts and root-cause explainability.

> **Governance Principle**: PromptGuard quantifies drift and issues alerts, but **never automatically alters, deploys, or overrides prompts**. Final decisions remain with human reviewers.

---

## 2. Key Features

- **Multi-Modal Drift Engine**:
  - **Semantic Drift**: Cosine distance using `sentence-transformers/all-MiniLM-L6-v2` dense embeddings.
  - **Lexical Drift**: Jaccard token distance combined with normalized character edit distance.
  - **Structural Drift**: Rule-based NLP pattern detection extracting changes in roles, instructions, constraints, length limits, and formats.
  - **Behavioral Drift**: Automated execution of test harnesses comparing output semantics, length deviations, and keyword shifts.
- **Unified Composite Drift Score**: Normalized $[0, 100]$ score with configurable component weights.
- **Interpretable Explainability Engine**: Automated root-cause synthesis explaining *why* drift occurred.
- **Immutable Version History**: Complete ledger of prompt revisions ($V1 \to V2 \to V3$) with visual timeline navigation.
- **Side-by-Side Version Comparator**: Side-by-side linguistic diffing with green/red word additions and deletions highlighted.
- **Synthetic Benchmark Dataset**: Reproducible 100+ prompt-version evaluation dataset across 10 industry categories.
- **Academic Benchmark Suite**: Real-time evaluation against ground truth labels producing Accuracy, Precision, Recall, F1, and Confusion Matrix heatmaps.
- **100% Offline / Mock Mode**: Deterministic local model provider enabling complete demonstration without external API keys or network calls.
- **Operational Alert Queue**: Automated alert dispatch when drift exceeds configured thresholds with triage statuses (`New`, `Investigating`, `Resolved`).
- **Data Export & Reporting**: CSV and JSON export alongside a print-ready executive summary.

---

## 3. High-Level Architecture

```
User Browser (React + TypeScript + Vite + Tailwind CSS)
                      |
                      v
         FastAPI REST API Gateway
                      |
        +-------------+-------------+
        |                           |
  Application Services        SQLite / SQLAlchemy
        |                           |
  Drift Engine                      |
  |-- Lexical Analyzer              |
  |-- Semantic Analyzer             |
  |-- Structural Analyzer           |
  |-- Behavioral Analyzer           |
  |-- Scoring Engine                |
  |-- Explainability Engine         |
        |                           |
  Model Provider                    |
  |-- MockModelProvider (Default)   |
  |-- OpenAIModelProvider (Optional)|
```

---

## 4. Mathematical Methodology

### Cosine Similarity & Semantic Drift
Given dense normalized sentence embeddings $\mathbf{u}, \mathbf{v} \in \mathbb{R}^{384}$:
$$\text{Sim}_{\text{cosine}} = \mathbf{u} \cdot \mathbf{v}$$
$$D_s = \text{clamp}\left((1 - \text{Sim}_{\text{cosine}}) \times 100, \, 0, \, 100\right)$$

### Jaccard Vocabulary Drift
For token sets $T_A$ and $T_B$:
$$J(T_A, T_B) = \frac{|T_A \cap T_B|}{|T_A \cup T_B|}, \quad D_j = (1 - J(T_A, T_B)) \times 100$$

### Normalized Levenshtein Edit Distance
$$D_e = \frac{\text{Levenshtein}(P_A, P_B)}{\max(|P_A|, |P_B|)} \times 100$$
$$D_l = 0.60 D_j + 0.40 D_e$$

### Structural Mutation Scoring
Detected structural mutations $S_i$ (e.g. role change $= +25$, task change $= +30$, length limit $= +15$):
$$D_{st} = \text{clamp}\left(\sum S_i, \, 0, \, 100\right)$$

### Unified Overall Drift Formula
$$D = w_s D_s + w_l D_l + w_{st} D_{st} + w_b D_b$$
*Default parameters: $w_s = 0.40$, $w_l = 0.25$, $w_{st} = 0.15$, $w_b = 0.20$ (Configurable in Settings).*

### Severity Classification
- **$0 \le D \le 20$**: Healthy
- **$21 \le D \le 40$**: Low Drift
- **$41 \le D \le 60$**: Moderate Drift
- **$61 \le D \le 80$**: High Drift
- **$81 \le D \le 100$**: Critical Drift

---

## 5. Technology Stack

### Backend
- **Python 3.11+ / 3.13**
- **FastAPI** — High-performance async REST framework
- **SQLAlchemy 2.0** — Relational database ORM
- **SQLite** — Embedded relational store (Postgres compatible)
- **sentence-transformers** — `all-MiniLM-L6-v2` dense neural embeddings
- **scikit-learn** — Metric computations and evaluation
- **NumPy & Pandas** — Vector math and dataset management
- **pytest** — Comprehensive automated testing

### Frontend
- **React 18** + **TypeScript**
- **Vite 8** — Next-generation frontend build tooling
- **Tailwind CSS v4** — High-performance styling
- **Recharts** — Responsive SVG telemetry charts
- **Lucide React** — Modern iconography
- **Axios** — Type-safe HTTP client

---

## 6. Project Structure

```
promptguard/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── routes/          # Prompts, Versions, Drift, Tests, Alerts, Dataset, Experiments
│   │   │   └── api.py           # Consolidated API router
│   │   ├── core/
│   │   │   └── config.py        # Settings and environment parameters
│   │   ├── database/
│   │   │   ├── session.py       # SQLAlchemy engine & session factory
│   │   │   └── seed.py          # Demo data seeder
│   │   ├── models/              # Relational models
│   │   ├── schemas/             # Pydantic validation schemas
│   │   ├── services/
│   │   │   ├── drift/           # Lexical, Semantic, Structural, Behavioral engines
│   │   │   ├── behavior/        # Mock & OpenAI model providers
│   │   │   ├── dataset/         # Synthetic benchmark generator & evaluator
│   │   │   └── explanation/     # Explainability engine
│   │   └── main.py              # FastAPI application entry point
│   ├── tests/
│   │   └── test_all.py          # Pytest unit & integration test suite
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/          # DriftBadge, Layout, etc.
│   │   ├── pages/               # Dashboard, Prompts, Compare, Analyze, Tests, Analytics, Experiments, Alerts, Settings
│   │   ├── services/            # Axios API client
│   │   ├── types/               # TypeScript interfaces
│   │   ├── App.tsx              # Router configuration
│   │   └── main.tsx             # Application mount
│   ├── package.json
│   ├── vite.config.ts
│   └── Dockerfile
├── data/
│   ├── prompt_drift_dataset.csv # 100-record benchmark dataset
│   └── prompt_drift_dataset.json
├── docs/
│   ├── architecture.md          # Architectural specifications
│   ├── methodology.md           # Mathematical formulations
│   └── evaluation.md            # Empirical evaluation report
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

---

## 7. Installation & Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+ & npm

### Backend Setup
```bash
# Navigate to backend
cd backend

# Create virtual environment (optional)
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Linux/macOS:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Initialize database and seed demo data
python -m app.database.seed

# Start backend server (runs on http://localhost:8000)
uvicorn app.main:app --reload --port 8000
```

### Frontend Setup
```bash
# Navigate to frontend
cd frontend

# Install npm dependencies
npm install

# Start development server (runs on http://localhost:5173)
npm run dev
```

Open your browser to:
- **Web Application**: [http://localhost:5173](http://localhost:5173)
- **Interactive Swagger API Docs**: [http://localhost:8000/api/docs](http://localhost:8000/api/docs)

---

## 8. End-to-End Demonstration Scenario

The database comes pre-seeded with the canonical demonstration prompt:

### **Customer Support Summarizer**
1. **Version 1 (Baseline)**:
   > *"You are a customer support assistant. Summarize customer complaints in 100 words."*
2. **Version 2 (Constraint Modification)**:
   > *"You are a customer support assistant. Summarize customer complaints in 200 words."*
   - **Detected**: Lexical word count replacement (`100` $\to$ `200`), length constraint drift. Overall drift remains **Low** ($~28\%$).
3. **Version 3 (Instruction Addition)**:
   > *"You are a customer support assistant. Summarize customer complaints in 200 words and suggest solutions."*
   - **Detected**: New actionable directive (`suggest solutions`). Semantic similarity drops; drift escalates to **Moderate** ($~50\%$).
4. **Version 4 (Persona & Task Mutation)**:
   > *"You are an expert customer support manager. Analyze customer complaints and recommend actions."*
   - **Detected**: Persona escalation (`agent` $\to$ `manager`), task verb redefinition (`summarize` $\to$ `analyze`).
   - Overall Drift exceeds threshold $\to$ **High / Critical Drift ($>75\%$)**.
   - An operational **Alert** is automatically generated in the alert inbox.

---

## 9. Running Tests & Benchmarks

### Backend Unit & Integration Tests
Execute the full test suite verifying embedding generation, Levenshtein distance, structural pattern detection, mock completions, and API routes:
```bash
cd backend
pytest tests/ -v
```

### Generating the Synthetic Benchmark Dataset
Generate 100+ prompt-version records with calculated drift metrics:
```bash
cd backend
python -m app.services.dataset.generator
```

---

## 10. Limitations & Academic Transparency

- **Synthetic Ground Truth**: The evaluation benchmark is synthetic and intended for system development, demonstration, and algorithmic benchmarking rather than representing a real-world labeled corpus.
- **Model Output Simulation**: In local mock mode, responses reflect prompt constraints deterministically. Live neural LLM models will introduce stochastic variance.
- **Rule-Based Structural Bounds**: Regular expression heuristics cover standard instruction verbs and constraints, but may not capture complex multi-clause syntactic inversions.

---

## 11. License

This project is licensed under the MIT License — suitable for academic evaluation, research, and production deployment.
