from typing import Dict, Any, List, Optional
from app.core.config import settings
from app.services.drift.lexical import lexical_analyzer
from app.services.drift.semantic import semantic_analyzer
from app.services.drift.structural import structural_analyzer
from app.services.drift.behavioral import behavioral_analyzer
from app.services.explanation.explainer import explanation_service

class DriftEngine:
    """
    Orchestrates the complete multi-modal drift analysis workflow:
    Lexical + Semantic + Structural + Behavioral -> Overall Score -> Classification -> Explanation.
    """

    def classify_severity(
        self,
        overall_score: float,
        thresholds: Optional[Dict[str, float]] = None
    ) -> str:
        th_healthy = thresholds.get("healthy", settings.HEALTHY_THRESHOLD) if thresholds else settings.HEALTHY_THRESHOLD
        th_low = thresholds.get("low", settings.LOW_THRESHOLD) if thresholds else settings.LOW_THRESHOLD
        th_mod = thresholds.get("moderate", settings.MODERATE_THRESHOLD) if thresholds else settings.MODERATE_THRESHOLD
        th_high = thresholds.get("high", settings.HIGH_THRESHOLD) if thresholds else settings.HIGH_THRESHOLD

        if overall_score <= th_healthy:
            return "Healthy"
        elif overall_score <= th_low:
            return "Low Drift"
        elif overall_score <= th_mod:
            return "Moderate Drift"
        elif overall_score <= th_high:
            return "High Drift"
        else:
            return "Critical Drift"

    def calculate_drift(
        self,
        baseline_text: str,
        current_text: str,
        test_cases: Optional[List[Dict[str, Any]]] = None,
        weights: Optional[Dict[str, float]] = None,
        thresholds: Optional[Dict[str, float]] = None
    ) -> Dict[str, Any]:
        """
        Executes end-to-end drift pipeline across baseline and current text.
        """
        # 1. Weights
        w_sem = weights.get("semantic", settings.SEMANTIC_WEIGHT) if weights else settings.SEMANTIC_WEIGHT
        w_lex = weights.get("lexical", settings.LEXICAL_WEIGHT) if weights else settings.LEXICAL_WEIGHT
        w_struct = weights.get("structural", settings.STRUCTURAL_WEIGHT) if weights else settings.STRUCTURAL_WEIGHT
        w_behav = weights.get("behavioral", settings.BEHAVIORAL_WEIGHT) if weights else settings.BEHAVIORAL_WEIGHT

        # Normalize weights to ensure they sum to 1.0
        total_w = w_sem + w_lex + w_struct + w_behav
        if total_w <= 0:
            w_sem, w_lex, w_struct, w_behav = 0.40, 0.25, 0.15, 0.20
            total_w = 1.0
        w_sem, w_lex, w_struct, w_behav = w_sem / total_w, w_lex / total_w, w_struct / total_w, w_behav / total_w

        # 2. Lexical Drift
        lex_res = lexical_analyzer.analyze(baseline_text, current_text)

        # 3. Semantic Drift
        sem_res = semantic_analyzer.analyze(baseline_text, current_text)

        # 4. Structural Drift
        struct_res = structural_analyzer.analyze(baseline_text, current_text)

        # 5. Behavioral Drift
        behav_res = behavioral_analyzer.run_test_suite(
            baseline_prompt=baseline_text,
            current_prompt=current_text,
            test_cases=test_cases or []
        )

        sem_score = sem_res["semantic_drift"]
        lex_score = lex_res["lexical_drift"]
        struct_score = struct_res["structural_drift_score"]
        behav_score = behav_res["behavioral_drift_score"]

        # 6. Overall Weighted Drift Score
        overall_score = (
            (w_sem * sem_score) +
            (w_lex * lex_score) +
            (w_struct * struct_score) +
            (w_behav * behav_score)
        )
        overall_score = max(0.0, min(100.0, round(overall_score, 2)))

        # 7. Classification
        status = self.classify_severity(overall_score, thresholds)

        # 8. Explanation
        scores_map = {
            "semantic_drift": sem_score,
            "lexical_drift": lex_score,
            "structural_drift": struct_score,
            "behavioral_drift": behav_score,
            "overall_drift": overall_score
        }
        explanation = explanation_service.generate_explanation(
            scores=scores_map,
            status=status,
            lexical_details=lex_res,
            structural_details=struct_res,
            behavioral_details=behav_res
        )

        return {
            "semantic_score": sem_score,
            "lexical_score": lex_score,
            "structural_score": struct_score,
            "behavioral_score": behav_score,
            "overall_score": overall_score,
            "status": status,
            "explanation": explanation,
            "weights_used": {
                "semantic": round(w_sem, 4),
                "lexical": round(w_lex, 4),
                "structural": round(w_struct, 4),
                "behavioral": round(w_behav, 4)
            },
            "lexical_details": lex_res,
            "semantic_details": sem_res,
            "structural_details": struct_res,
            "behavioral_details": behav_res
        }

drift_engine = DriftEngine()
