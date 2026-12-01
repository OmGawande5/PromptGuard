import os
import json
import pandas as pd
import numpy as np
from typing import Dict, Any, List
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix, classification_report
from app.services.dataset.generator import dataset_generator

LABELS_ORDER = ["Healthy", "Low", "Moderate", "High", "Critical"]

LABEL_NORMALIZATION = {
    "Healthy": "Healthy",
    "Low": "Low",
    "Low Drift": "Low",
    "Moderate": "Moderate",
    "Moderate Drift": "Moderate",
    "High": "High",
    "High Drift": "High",
    "Critical": "Critical",
    "Critical Drift": "Critical"
}

class DatasetEvaluator:
    """
    Evaluates PromptGuard drift detection classifications against synthetic ground truth labels.
    Calculates Accuracy, Precision, Recall, F1, Confusion Matrix, and Component Averages.
    """

    def evaluate(self, dataset_path: str = "data/prompt_drift_dataset.csv") -> Dict[str, Any]:
        if not os.path.exists(dataset_path):
            # Generate dataset on-the-fly if not already present
            records = dataset_generator.generate(100)
            dataset_generator.export(records)

        df = pd.read_csv(dataset_path)

        # Normalize ground truth and predicted labels
        y_true = df["drift_label"].map(lambda x: LABEL_NORMALIZATION.get(x, x)).tolist()
        y_pred = df["detected_status"].map(lambda x: LABEL_NORMALIZATION.get(x, x)).tolist()

        # Metrics
        acc = float(accuracy_score(y_true, y_pred))
        prec_macro = float(precision_score(y_true, y_pred, labels=LABELS_ORDER, average="macro", zero_division=0))
        rec_macro = float(recall_score(y_true, y_pred, labels=LABELS_ORDER, average="macro", zero_division=0))
        f1_macro = float(f1_score(y_true, y_pred, labels=LABELS_ORDER, average="macro", zero_division=0))
        f1_weighted = float(f1_score(y_true, y_pred, labels=LABELS_ORDER, average="weighted", zero_division=0))

        # Confusion Matrix
        cm = confusion_matrix(y_true, y_pred, labels=LABELS_ORDER)
        cm_dict = {
            "labels": LABELS_ORDER,
            "matrix": cm.tolist()
        }

        # Detailed per-class report
        clf_rep = classification_report(y_true, y_pred, labels=LABELS_ORDER, output_dict=True, zero_division=0)

        # Component Averages
        avg_semantic = float(df["semantic_drift"].mean())
        avg_lexical = float(df["lexical_drift"].mean())
        avg_structural = float(df["structural_drift"].mean())
        avg_behavioral = float(df["behavioral_drift"].mean())
        avg_overall = float(df["overall_drift"].mean())

        # Category breakdowns
        category_metrics = {}
        for cat, group in df.groupby("category"):
            category_metrics[cat] = {
                "count": len(group),
                "avg_overall_drift": round(float(group["overall_drift"].mean()), 2),
                "avg_semantic_drift": round(float(group["semantic_drift"].mean()), 2),
                "avg_lexical_drift": round(float(group["lexical_drift"].mean()), 2),
                "avg_structural_drift": round(float(group["structural_drift"].mean()), 2),
                "avg_behavioral_drift": round(float(group["behavioral_drift"].mean()), 2),
            }

        # Score distributions (bins of 20)
        bins = [0, 20, 40, 60, 80, 100]
        score_bins = pd.cut(df["overall_drift"], bins=bins, labels=["0-20 (Healthy)", "21-40 (Low)", "41-60 (Moderate)", "61-80 (High)", "81-100 (Critical)"]).value_counts().to_dict()

        return {
            "dataset_name": os.path.basename(dataset_path),
            "total_records": len(df),
            "metrics": {
                "accuracy": round(acc, 4),
                "precision_macro": round(prec_macro, 4),
                "recall_macro": round(rec_macro, 4),
                "f1_macro": round(f1_macro, 4),
                "f1_weighted": round(f1_weighted, 4),
                "average_semantic_drift": round(avg_semantic, 2),
                "average_lexical_drift": round(avg_lexical, 2),
                "average_structural_drift": round(avg_structural, 2),
                "average_behavioral_drift": round(avg_behavioral, 2),
                "average_overall_drift": round(avg_overall, 2),
            },
            "confusion_matrix": cm_dict,
            "classification_report": clf_rep,
            "category_breakdown": category_metrics,
            "score_distribution": {str(k): int(v) for k, v in score_bins.items()},
            "sample_records": df.head(10).to_dict(orient="records")
        }

dataset_evaluator = DatasetEvaluator()
