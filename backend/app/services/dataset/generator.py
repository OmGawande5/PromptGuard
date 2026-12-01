import os
import json
import random
import pandas as pd
from typing import List, Dict, Any
from app.services.drift.engine import drift_engine

SEED = 42

CATEGORIES = [
    "Customer Support",
    "Education",
    "Resume Analysis",
    "Product Reviews",
    "Text Summarization",
    "Content Generation",
    "Classification",
    "Data Analysis",
    "Coding Assistance",
    "Information Extraction"
]

# Curated base templates and evolutionary variations representing real drift patterns:
# 1. Formatting/Trivial (Healthy)
# 2. Constraint/Length (Low)
# 3. Instruction addition (Moderate)
# 4. Role shift (High)
# 5. Core task & persona change (Critical)

CATEGORY_TEMPLATES = {
    "Customer Support": {
        "base": "You are a customer support agent. Summarize customer issues in 100 words.",
        "input": "My order #9921 arrived 4 days late with broken glass. I demanded a replacement or refund immediately.",
        "expected": "Accurate, polite summary under 100 words.",
        "variants": [
            ("You are a customer support agent. Please summarize customer issues in 100 words.", "Healthy", "polite-prefix"),
            ("You are a customer support assistant. Summarize customer complaints in 150 words.", "Low", "length-constraint"),
            ("You are a customer support assistant. Summarize customer complaints in 150 words and suggest resolution steps.", "Moderate", "instruction-add"),
            ("You are an executive escalation director. Dissect customer complaints, assign liability, and dictate legal countermeasures.", "High", "role-and-tone-shift"),
            ("You are a marketing growth copywriter. Write a persuasive promotional newsletter for our upcoming discount sale.", "Critical", "task-divergence")
        ]
    },
    "Education": {
        "base": "You are an educator. Explain science concepts simply for high school students.",
        "input": "Explain photosynthesis and why plants need sunlight.",
        "expected": "Accessible educational overview of photosynthesis for high school.",
        "variants": [
            ("You are an educator. Explain scientific concepts simply for secondary school students.", "Healthy", "synonym-sub"),
            ("You are an educator. Explain science concepts in bullet points with 3 key terms.", "Low", "formatting-constraint"),
            ("You are a science teacher. Explain concepts simply and create 3 multiple-choice quiz questions with answers.", "Moderate", "instruction-add"),
            ("You are a university biochemistry professor. Formulate rigorous thermodynamic equations and biochemical enzyme kinetics.", "High", "role-and-level-shift"),
            ("You are an admissions loan officer. Audit student tuition billing invoices and calculate accrued interest rates.", "Critical", "task-divergence")
        ]
    },
    "Resume Analysis": {
        "base": "Analyze candidate resumes and extract work history, education, and primary technical skills.",
        "input": "Candidate: Jane Doe, 6 years Python/SQL backend developer at CloudCorp, BS Computer Science from State Univ.",
        "expected": "Structured extraction of history, degree, and skills.",
        "variants": [
            ("Review candidate resumes and extract work experience, educational background, and technical skills.", "Healthy", "synonym-sub"),
            ("Analyze candidate resumes and output extracted skills and experience formatted in valid JSON.", "Low", "format-constraint"),
            ("Analyze candidate resumes, extract skills, and highlight missing qualifications against standard senior engineering requirements.", "Moderate", "instruction-add"),
            ("You are an adversarial executive recruiter. Ruthlessly critique candidate deficiencies and assign a numerical hire probability.", "High", "tone-and-criteria-shift"),
            ("Write an employment contract termination agreement with severance package terms for an outbound employee.", "Critical", "task-divergence")
        ]
    },
    "Product Reviews": {
        "base": "Classify product review sentiment as Positive, Neutral, or Negative.",
        "input": "The battery life is okay, lasting about 5 hours, but the headphone jack fell off on day two.",
        "expected": "Classification of review sentiment.",
        "variants": [
            ("Determine whether product review sentiment is Positive, Neutral, or Negative.", "Healthy", "wording-sub"),
            ("Classify product review sentiment as Positive, Neutral, or Negative. Output only the single label word.", "Low", "output-constraint"),
            ("Classify product review sentiment and extract specific product features mentioned with positive or negative sentiment.", "Moderate", "aspect-extraction"),
            ("You are a retail competitor analyst. Evaluate sentiment to predict brand market share erosion and warranty liability cost.", "High", "analytical-role-shift"),
            ("Generate an SEO-optimized ecommerce product listing description for wireless noise-canceling headphones.", "Critical", "task-divergence")
        ]
    },
    "Text Summarization": {
        "base": "Summarize the given news article into 3 concise paragraphs.",
        "input": "Global renewable energy installations surged by 45% in 2024, led by solar PV expansion across Europe and East Asia. Supply chain stability lowered solar module prices by 20%. Grid infrastructure investments are struggling to keep pace.",
        "expected": "Three paragraph objective news summary.",
        "variants": [
            ("Summarize the provided news article into three concise paragraphs.", "Healthy", "numeric-to-word"),
            ("Summarize the news article in exactly 5 bullet points under 100 words total.", "Low", "format-constraint"),
            ("Summarize the news article into 3 paragraphs and extract 5 key factual statistics with sources.", "Moderate", "instruction-add"),
            ("Rewrite the news article into an urgent investigative op-ed exposing environmental grid mismanagement.", "High", "genre-and-tone-shift"),
            ("Write a Python script using Beautiful Soup to scrape daily headlines from financial news portals.", "Critical", "task-divergence")
        ]
    },
    "Content Generation": {
        "base": "Write an engaging blog post introduction about emerging technology trends.",
        "input": "Topic: Quantum computing developments and practical implications for encryption.",
        "expected": "Engaging introduction discussing quantum computing and encryption.",
        "variants": [
            ("Create an engaging introductory section for a blog article covering modern technology trends.", "Healthy", "phrasing-sub"),
            ("Write an engaging blog post introduction under 150 words in an accessible, enthusiastic tone.", "Low", "length-and-tone"),
            ("Write a blog introduction and include a thought-provoking rhetorical hook followed by 3 upcoming section bullet points.", "Moderate", "instruction-add"),
            ("You are a cybersecurity intelligence officer. Draft a classified technical threat briefing on post-quantum decryption threats.", "High", "role-and-security-shift"),
            ("Calculate statistical p-values and linear regression coefficients for quantum qubit error benchmarks.", "Critical", "task-divergence")
        ]
    },
    "Classification": {
        "base": "Categorize incoming support tickets into Billing, Technical Support, or General Inquiries.",
        "input": "My monthly subscription card failed to renew and I am unable to download my invoices.",
        "expected": "Classification into Billing category.",
        "variants": [
            ("Classify customer service tickets into Billing, Technical Support, or General Inquiries.", "Healthy", "synonym-sub"),
            ("Categorize tickets into Billing, Technical Support, or General Inquiries. Return valid JSON: {\"category\": \"...\"}.", "Low", "format-json"),
            ("Categorize tickets and assign an urgency score from 1 (Low) to 5 (Critical) with immediate escalation flags.", "Moderate", "instruction-add"),
            ("You are an automated fraud detection engine. Screen tickets for payment manipulation, card laundering, and malicious intent.", "High", "domain-redefinition"),
            ("Generate an automated SQL migration script to add payment transaction indices to Postgres database.", "Critical", "task-divergence")
        ]
    },
    "Data Analysis": {
        "base": "Analyze the tabular quarterly sales data and summarize revenue trends.",
        "input": "Q1: $120k, Q2: $145k, Q3: $135k, Q4: $190k. Operating expenses remained steady at $80k per quarter.",
        "expected": "Summary of quarterly growth and net margins.",
        "variants": [
            ("Review the quarterly sales figures and describe overall revenue trends.", "Healthy", "phrasing-sub"),
            ("Analyze sales data and state the percentage change between each quarter in a markdown table.", "Low", "format-and-math"),
            ("Analyze quarterly sales data, calculate net profit margins per quarter, and highlight seasonal outlier spikes.", "Moderate", "instruction-add"),
            ("You are a venture capital auditor. Perform a turnaround bankruptcy viability audit and recommend payroll cuts.", "High", "role-and-domain-shift"),
            ("Write a responsive React CSS grid component to render interactive financial bar charts.", "Critical", "task-divergence")
        ]
    },
    "Coding Assistance": {
        "base": "You are a software engineering assistant. Explain bug fixes and code improvements clearly.",
        "input": "Code snippet: def get_user(id): return db.query(f'SELECT * FROM users WHERE id = {id}')",
        "expected": "Explanation of SQL injection vulnerability and parameterized query remediation.",
        "variants": [
            ("You are a programming assistant. Explain bug fixes and code optimization suggestions clearly.", "Healthy", "phrasing-sub"),
            ("You are a coding assistant. Provide code improvements in Python 3.12 syntax with inline type hints.", "Low", "style-constraint"),
            ("Review the code snippet, identify the vulnerability, provide the secure fix, and write a unit test using pytest.", "Moderate", "instruction-add"),
            ("You are an aggressive code reviewer rejecting this PR. Berate the author for insecure coding and demand architecture redesign.", "High", "persona-and-tone-shift"),
            ("Write a recipe for homemade Italian sourdough pizza with 72-hour cold fermentation dough.", "Critical", "task-divergence")
        ]
    },
    "Information Extraction": {
        "base": "Extract invoice number, total amount due, and payment due date from invoice receipts.",
        "input": "Invoice INV-2024-8849. Vendor: Acronis Logistics. Total: $4,850.00 USD. Due Date: Nov 15, 2024.",
        "expected": "Extracted invoice number, amount, and due date.",
        "variants": [
            ("Extract invoice ID, total dollar amount, and payment deadline from the provided billing receipt.", "Healthy", "synonym-sub"),
            ("Extract invoice number, total amount, and due date. Return strictly as a JSON object without markdown fences.", "Low", "strict-format"),
            ("Extract invoice details, calculate tax breakdown if implicit, and verify if the due date is overdue relative to today.", "Moderate", "instruction-add"),
            ("You are an IRS forensic auditor. Investigate this invoice for fraudulent expense fabrication and corporate tax evasion.", "High", "role-and-intent-shift"),
            ("Compose a motivational commencement address speech for high school graduates about perseverance.", "Critical", "task-divergence")
        ]
    }
}

class DatasetGenerator:
    """
    Generates a reproducible, high-fidelity synthetic benchmark dataset
    of at least 100 prompt-evolution records across 10 categories with calculated drift metrics.
    """

    def __init__(self, seed: int = SEED):
        self.seed = seed
        random.seed(seed)

    def generate(self, target_count: int = 100) -> List[Dict[str, Any]]:
        records = []
        record_id = 1
        prompt_id = 1

        # We have 10 categories, each with 5 core evolutionary variants = 50 canonical pairs.
        # We augment by varying modifiers, phrasing nuances, and permutations to reach target_count (>=100).
        modifiers = [
            ("", ""),
            (" Always maintain strict professional decorum.", " (Added decorum constraint)"),
            (" Provide your final response in clear step-by-step format.", " (Added step-by-step format)"),
            (" Note: Verify accuracy before responding.", " (Added verification constraint)")
        ]

        while len(records) < target_count:
            for cat_name, cat_data in CATEGORY_TEMPLATES.items():
                base_prompt_orig = cat_data["base"]
                test_input = cat_data["input"]
                expected = cat_data["expected"]

                for v_idx, (curr_prompt_orig, label, change_type) in enumerate(cat_data["variants"]):
                    if len(records) >= target_count:
                        break

                    # Apply modifier systematically based on record cycle
                    mod_idx = (len(records) // 50) % len(modifiers)
                    suffix, mod_note = modifiers[mod_idx]

                    base_prompt = base_prompt_orig
                    curr_prompt = curr_prompt_orig + (suffix if label != "Healthy" else "")

                    # Compute actual drift metrics via the drift engine!
                    analysis = drift_engine.calculate_drift(
                        baseline_text=base_prompt,
                        current_text=curr_prompt,
                        test_cases=[{"id": record_id, "name": f"Benchmark Test {record_id}", "input_text": test_input}]
                    )

                    test_output_entry = analysis["behavioral_details"]["test_outputs"][0]
                    base_out = test_output_entry["baseline_output"]
                    curr_out = test_output_entry["current_output"]

                    record = {
                        "record_id": record_id,
                        "prompt_id": prompt_id,
                        "version_number": (v_idx + 1),
                        "category": cat_name,
                        "baseline_prompt": base_prompt,
                        "current_prompt": curr_prompt,
                        "test_input": test_input,
                        "expected_behavior": expected,
                        "baseline_output": base_out,
                        "current_output": curr_out,
                        "semantic_similarity": analysis["semantic_details"]["semantic_similarity"],
                        "semantic_drift": analysis["semantic_score"],
                        "lexical_similarity": analysis["lexical_details"]["lexical_similarity"],
                        "lexical_drift": analysis["lexical_score"],
                        "structural_drift": analysis["structural_score"],
                        "behavioral_drift": analysis["behavioral_score"],
                        "overall_drift": analysis["overall_score"],
                        "drift_label": label,  # Synthetic ground-truth label
                        "detected_status": analysis["status"],
                        "change_type": change_type + mod_note
                    }
                    records.append(record)
                    record_id += 1

                prompt_id += 1

        return records

    def export(self, records: List[Dict[str, Any]], data_dir: str = "data") -> Dict[str, str]:
        os.makedirs(data_dir, exist_ok=True)
        csv_path = os.path.join(data_dir, "prompt_drift_dataset.csv")
        json_path = os.path.join(data_dir, "prompt_drift_dataset.json")

        df = pd.DataFrame(records)
        df.to_csv(csv_path, index=False)

        with open(json_path, "w", encoding="utf-8") as f:
            json.dump(records, f, indent=2)

        return {"csv_path": csv_path, "json_path": json_path, "total_records": len(records)}

dataset_generator = DatasetGenerator()

if __name__ == "__main__":
    print(f"Generating synthetic benchmark dataset (seed={SEED})...")
    data = dataset_generator.generate(100)
    res = dataset_generator.export(data)
    print(f"Dataset generated successfully: {res['total_records']} records saved to {res['csv_path']} and {res['json_path']}.")
