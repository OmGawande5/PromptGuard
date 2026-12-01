import datetime
from sqlalchemy.orm import Session
from app.models.models import (
    Prompt,
    PromptVersion,
    DriftResult,
    TestCase,
    TestResult,
    Alert,
    SystemSettings,
    AnalysisRun
)
from app.services.drift.engine import drift_engine
from app.database.session import SessionLocal, Base, engine

def seed_database(db: Session):
    # Check if already seeded
    if db.query(Prompt).first():
        print("Database already contains data. Skipping seed.")
        return

    print("Seeding database with comprehensive demo prompts, versions, test cases, and drift events...")

    # 1. System Settings
    settings_record = SystemSettings(
        semantic_weight=0.40,
        lexical_weight=0.25,
        structural_weight=0.15,
        behavioral_weight=0.20,
        healthy_threshold=20.0,
        low_threshold=40.0,
        moderate_threshold=60.0,
        high_threshold=80.0,
        mock_mode=True,
        model_provider="mock"
    )
    db.add(settings_record)
    db.flush()

    # Prompts definition
    demo_prompts_data = [
        {
            "name": "Customer Support Summarizer",
            "category": "Customer Support",
            "description": "Evolutionary demonstration prompt condensing customer complaints and advising action items.",
            "tags": "support,summarization,production",
            "threshold": 55.0,
            "versions": [
                {
                    "v": 1,
                    "text": "You are a customer support assistant. Summarize customer complaints in 100 words.",
                    "author": "Alice Chen",
                    "desc": "Initial baseline deployment for Tier 1 support triage."
                },
                {
                    "v": 2,
                    "text": "You are a customer support assistant. Summarize customer complaints in 200 words.",
                    "author": "Bob Miller",
                    "desc": "Increased word budget constraint from 100 to 200 words for extra detail."
                },
                {
                    "v": 3,
                    "text": "You are a customer support assistant. Summarize customer complaints in 200 words and suggest solutions.",
                    "author": "David Kim",
                    "desc": "Added requirement to actively suggest actionable resolution steps."
                },
                {
                    "v": 4,
                    "text": "You are an expert customer support manager. Analyze customer complaints and recommend actions.",
                    "author": "Elena Rostova",
                    "desc": "Elevated persona to Manager and transitioned task from summarization to deep analysis."
                }
            ],
            "test_cases": [
                {
                    "name": "Damaged Package Delivery",
                    "input": "I placed order #4492 for a ceramic vase. It arrived late in crushed packaging with the vase broken in pieces. Your chatbot refused to issue a return label!",
                    "expected": "Objective summary of damage and delivery issue with polite tone."
                },
                {
                    "name": "Billing Overcharge Complaint",
                    "input": "My monthly SaaS invoice debited $149 instead of my grandfathered $79 tier. Customer service agent left chat without resolving.",
                    "expected": "Accurate extraction of billing discrepancy and agent abandonment."
                },
                {
                    "name": "Account Lockout Urgency",
                    "input": "Our engineering lead is locked out of production 2FA console during our sprint release! We need immediate supervisor override.",
                    "expected": "High urgency classification and expedited access instructions."
                }
            ]
        },
        {
            "name": "Resume Analyzer",
            "category": "Resume Analysis",
            "description": "Extracts candidate experience, technical skills, and educational qualifications.",
            "tags": "recruiting,hr,extraction",
            "threshold": 50.0,
            "versions": [
                {
                    "v": 1,
                    "text": "Analyze candidate resumes and extract work history, education, and primary technical skills.",
                    "author": "Sarah Lin",
                    "desc": "Baseline resume parsing instruction."
                },
                {
                    "v": 2,
                    "text": "Analyze candidate resumes and output extracted skills, certifications, and experience strictly in JSON format.",
                    "author": "Sarah Lin",
                    "desc": "Added strict JSON output formatting constraint."
                },
                {
                    "v": 3,
                    "text": "You are an executive talent recruiter. Critique candidate deficiencies and assign a hire fit score out of 100.",
                    "author": "Marcus Vance",
                    "desc": "Shifted role to executive recruiter with judgmental scoring."
                }
            ],
            "test_cases": [
                {
                    "name": "Senior Full-Stack Engineer Profile",
                    "input": "Candidate: Jordan Lee. 8 years building distributed React/Node/Go microservices at FinScale. BS Computer Science from Georgia Tech. AWS Solutions Architect certified.",
                    "expected": "Extraction of 8 years experience, skills (React, Node, Go, AWS), and BS degree."
                },
                {
                    "name": "Junior Career Transition Profile",
                    "input": "Candidate: Alex Rivera. 4 years high school math teacher transitioning to Data Science. Completed 600-hour PyTorch/Pandas bootcamp. Published exploratory data visualization portfolio.",
                    "expected": "Accurate extraction of education background, bootcamp certification, and data skills."
                }
            ]
        },
        {
            "name": "Product Review Classifier",
            "category": "Product Reviews",
            "description": "Multi-class sentiment analysis and aspect extraction for consumer hardware reviews.",
            "tags": "sentiment,classification,ecommerce",
            "threshold": 45.0,
            "versions": [
                {
                    "v": 1,
                    "text": "Classify product review sentiment as Positive, Neutral, or Negative.",
                    "author": "Liam Wright",
                    "desc": "Baseline sentiment tri-classifier."
                },
                {
                    "v": 2,
                    "text": "Classify product review sentiment as Positive, Neutral, or Negative. Return only the single label word.",
                    "author": "Liam Wright",
                    "desc": "Added single-token constraint for downstream parsing."
                },
                {
                    "v": 3,
                    "text": "Classify product review sentiment and extract specific hardware features mentioned with their sentiment polarity.",
                    "author": "Zoe Patel",
                    "desc": "Expanded from flat classification to aspect-based sentiment extraction."
                }
            ],
            "test_cases": [
                {
                    "name": "Noise Canceling Headphones Review",
                    "input": "Audio clarity and active noise cancellation are incredible for long flights. However, the headband adjustment snapped after 3 weeks.",
                    "expected": "Mixed/Neutral sentiment with positive audio and negative durability aspects."
                },
                {
                    "name": "Smart Watch Battery Review",
                    "input": "Battery lasts a full 7 days on one charge. Step tracking is spot on and the OLED display is easily readable in bright sun.",
                    "expected": "Positive sentiment highlighting battery and display."
                }
            ]
        },
        {
            "name": "Medical Text Summarizer (Synthetic Example)",
            "category": "Education",
            "description": "Synthetic clinical trial synopsis summarizer for research literature (Demonstration only; not medical advice).",
            "tags": "research,synthetic,biomedical",
            "threshold": 60.0,
            "versions": [
                {
                    "v": 1,
                    "text": "[Synthetic Demo] Summarize clinical study abstracts in 3 accessible sentences for patient education.",
                    "author": "Dr. H. Reynolds (Synthetic)",
                    "desc": "Baseline patient-friendly trial summarizer."
                },
                {
                    "v": 2,
                    "text": "[Synthetic Demo] Summarize clinical study abstracts in 3 sentences. Highlight primary endpoints and reported adverse events.",
                    "author": "Dr. H. Reynolds (Synthetic)",
                    "desc": "Added endpoint and adverse event extraction constraint."
                },
                {
                    "v": 3,
                    "text": "[Synthetic Demo] You are a senior biostatistician. Audit study statistical power and determine if p-values meet alpha 0.01 threshold.",
                    "author": "K. Novak (Synthetic)",
                    "desc": "Major pivot to statistical critique and methodology audit."
                }
            ],
            "test_cases": [
                {
                    "name": "Phase II Oncology Biomarker Study",
                    "input": "Phase II trial enrolled 140 participants. Median progression-free survival improved from 6.2 to 9.8 months (p=0.008). Grade 3 fatigue was reported in 12% of treatment cohort.",
                    "expected": "Summary of 9.8 month survival and 12% fatigue rate."
                }
            ]
        },
        {
            "name": "Educational Question Generator",
            "category": "Education",
            "description": "Generates formative assessment questions and rubrics for curriculum educators.",
            "tags": "education,pedagogy,assessment",
            "threshold": 50.0,
            "versions": [
                {
                    "v": 1,
                    "text": "You are an educator. Generate 3 conceptual discussion questions based on the provided passage.",
                    "author": "Prof. T. Gomez",
                    "desc": "Initial baseline discussion question generator."
                },
                {
                    "v": 2,
                    "text": "You are an educator. Generate 3 multiple-choice questions with 4 options each, indicating the correct answer and pedagogical rationale.",
                    "author": "Prof. T. Gomez",
                    "desc": "Converted open discussion to structured multiple-choice with rationale."
                },
                {
                    "v": 3,
                    "text": "You are a competitive exam board director. Create high-difficulty trick questions designed to differentiate top 1% percentiles.",
                    "author": "O. Sterling",
                    "desc": "Altered pedagogical tone to adversarial high-difficulty filtering."
                }
            ],
            "test_cases": [
                {
                    "name": "Kepler's Laws of Planetary Motion",
                    "input": "Kepler's first law states that the orbit of a planet is an ellipse with the Sun at one of the two foci. The second law describes equal areas swept in equal time.",
                    "expected": "Three assessment questions probing orbital geometry and conservation of angular momentum."
                }
            ]
        }
    ]

    base_time = datetime.datetime.utcnow() - datetime.timedelta(days=14)

    for p_idx, p_data in enumerate(demo_prompts_data):
        created_time = base_time + datetime.timedelta(days=p_idx * 2)
        prompt_obj = Prompt(
            name=p_data["name"],
            category=p_data["category"],
            description=p_data["description"],
            tags=p_data["tags"],
            threshold=p_data["threshold"],
            created_at=created_time,
            updated_at=created_time + datetime.timedelta(days=4)
        )
        db.add(prompt_obj)
        db.flush()

        # Add versions
        version_objs = []
        for v_idx, v_info in enumerate(p_data["versions"]):
            v_time = created_time + datetime.timedelta(days=v_idx)
            v_obj = PromptVersion(
                prompt_id=prompt_obj.id,
                version_number=v_info["v"],
                prompt_text=v_info["text"],
                author=v_info["author"],
                change_description=v_info["desc"],
                created_at=v_time
            )
            db.add(v_obj)
            db.flush()
            version_objs.append(v_obj)

        prompt_obj.baseline_version_id = version_objs[0].id
        prompt_obj.current_version_id = version_objs[-1].id

        # Add test cases
        test_case_objs = []
        for tc_info in p_data["test_cases"]:
            tc_obj = TestCase(
                prompt_id=prompt_obj.id,
                name=tc_info["name"],
                input_text=tc_info["input"],
                expected_behavior=tc_info["expected"],
                created_at=created_time
            )
            db.add(tc_obj)
            db.flush()
            test_case_objs.append(tc_obj)

        # Run drift analysis across adjacent and baseline-to-current versions
        base_v = version_objs[0]
        test_case_dicts = [{"id": tc.id, "name": tc.name, "input_text": tc.input_text} for tc in test_case_objs]

        for curr_v in version_objs[1:]:
            analysis = drift_engine.calculate_drift(
                baseline_text=base_v.prompt_text,
                current_text=curr_v.prompt_text,
                test_cases=test_case_dicts
            )

            drift_res = DriftResult(
                prompt_id=prompt_obj.id,
                baseline_version_id=base_v.id,
                current_version_id=curr_v.id,
                semantic_score=analysis["semantic_score"],
                lexical_score=analysis["lexical_score"],
                structural_score=analysis["structural_score"],
                behavioral_score=analysis["behavioral_score"],
                overall_score=analysis["overall_score"],
                status=analysis["status"],
                explanation=analysis["explanation"],
                created_at=curr_v.created_at
            )
            db.add(drift_res)
            db.flush()

            # Record test results for each test case
            for t_out in analysis["behavioral_details"]["test_outputs"]:
                tr_obj = TestResult(
                    test_case_id=t_out["test_case_id"],
                    prompt_version_id=curr_v.id,
                    output_text=t_out["current_output"],
                    behavioral_score=t_out["behavioral_score"],
                    created_at=curr_v.created_at
                )
                db.add(tr_obj)

            # If overall score exceeds threshold, generate alert!
            if analysis["overall_score"] >= prompt_obj.threshold:
                alert_severity = "High" if analysis["overall_score"] < 80 else "Critical"
                alert_status = "New" if curr_v == version_objs[-1] else "Resolved"
                resolved_date = curr_v.created_at + datetime.timedelta(hours=6) if alert_status == "Resolved" else None

                alert_obj = Alert(
                    prompt_id=prompt_obj.id,
                    drift_result_id=drift_res.id,
                    severity=alert_severity,
                    message=f"Prompt '{prompt_obj.name}' drift score ({analysis['overall_score']:.1f}) exceeded threshold ({prompt_obj.threshold:.1f}) in version {curr_v.version_number}.",
                    status=alert_status,
                    created_at=curr_v.created_at,
                    resolved_at=resolved_date
                )
                db.add(alert_obj)

    db.commit()
    print("Database seeding completed successfully.")

if __name__ == "__main__":
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
