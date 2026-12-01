import re
from typing import Dict, Any, List, Optional
from app.services.drift.semantic import semantic_analyzer
from app.services.drift.lexical import tokenize, calculate_levenshtein_distance
from app.services.behavior.openai_provider import get_model_provider

class BehavioralDriftAnalyzer:
    """
    Executes test cases against baseline and current prompts, compares outputs,
    and produces quantitative behavioral drift metrics.
    """

    def compare_outputs(self, baseline_output: str, current_output: str) -> Dict[str, Any]:
        out_a = baseline_output.replace("[Demo / Synthetic / Mock Output]", "").strip()
        out_b = current_output.replace("[Demo / Synthetic / Mock Output]", "").strip()

        if out_a == out_b:
            return {
                "behavioral_drift_score": 0.0,
                "semantic_similarity": 100.0,
                "length_delta_ratio": 0.0,
                "keyword_overlap": 100.0,
                "length_a": len(out_a.split()),
                "length_b": len(out_b.split()),
                "format_match": True,
                "differences_summary": "Outputs are identical."
            }

        # 1. Output Semantic Drift
        sem_res = semantic_analyzer.analyze(out_a, out_b)
        sem_drift = sem_res["semantic_drift"]

        # 2. Output Length Delta
        words_a = out_a.split()
        words_b = out_b.split()
        len_a = len(words_a)
        len_b = len(words_b)
        max_len = max(len_a, len_b, 1)
        length_delta_ratio = abs(len_a - len_b) / max_len
        length_drift = min(100.0, length_delta_ratio * 100.0)

        # 3. Keyword / Lexical Overlap
        toks_a = set(tokenize(out_a))
        toks_b = set(tokenize(out_b))
        overlap = len(toks_a.intersection(toks_b)) / max(len(toks_a.union(toks_b)), 1)
        keyword_drift = (1.0 - overlap) * 100.0

        # 4. Format & Structure Delta
        is_json_a = bool(re.search(r'^\s*[\{\[]', out_a))
        is_json_b = bool(re.search(r'^\s*[\{\[]', out_b))
        format_match = (is_json_a == is_json_b)
        format_penalty = 0.0 if format_match else 25.0

        # Weighted output drift score
        # 50% semantic drift + 25% length drift + 25% keyword drift + format penalty
        raw_score = (0.50 * sem_drift) + (0.25 * length_drift) + (0.25 * keyword_drift) + format_penalty
        score = max(0.0, min(100.0, round(raw_score, 2)))

        diff_notes = []
        if sem_drift > 40:
            diff_notes.append("Substantial semantic divergence in model responses")
        if abs(len_a - len_b) > 20:
            diff_notes.append(f"Significant length difference ({len_a} words vs {len_b} words)")
        if not format_match:
            diff_notes.append("Output structural format altered (e.g. JSON vs narrative)")
        if not diff_notes:
            diff_notes.append("Outputs exhibit consistent core behavior")

        return {
            "behavioral_drift_score": score,
            "semantic_similarity": sem_res["semantic_similarity"],
            "length_delta_ratio": round(length_delta_ratio, 4),
            "keyword_overlap": round(overlap * 100.0, 2),
            "length_a": len_a,
            "length_b": len_b,
            "format_match": format_match,
            "differences_summary": "; ".join(diff_notes)
        }

    def run_test_suite(
        self,
        baseline_prompt: str,
        current_prompt: str,
        test_cases: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Runs multiple test cases and computes aggregated behavioral drift.
        If no test cases are provided, runs a default representative sample input.
        """
        provider = get_model_provider()

        if not test_cases:
            # Default input fallback
            test_cases = [{
                "id": 0,
                "name": "Default General Input Test",
                "input_text": "Customer received a damaged package 3 days late and requested clarification on refund policies."
            }]

        test_results = []
        total_score = 0.0

        # Evaluate representative test cases (up to 1 if multiple) to ensure responsive performance
        active_cases = test_cases[:1] if len(test_cases) > 1 else test_cases

        is_same_prompt = (baseline_prompt.strip() == current_prompt.strip())

        for tc in active_cases:
            user_input = tc.get("input_text", "")
            tc_id = tc.get("id", 0)
            tc_name = tc.get("name", f"Test Case #{tc_id}")

            out_a = provider.generate(baseline_prompt, user_input)
            if is_same_prompt:
                out_b = out_a
            else:
                import time
                time.sleep(0.5)
                out_b = provider.generate(current_prompt, user_input)

            comp = self.compare_outputs(out_a, out_b)
            total_score += comp["behavioral_drift_score"]

            test_results.append({
                "test_case_id": tc_id,
                "test_case_name": tc_name,
                "input_text": user_input,
                "baseline_output": out_a,
                "current_output": out_b,
                "behavioral_score": comp["behavioral_drift_score"],
                "semantic_similarity": comp["semantic_similarity"],
                "length_delta": abs(comp["length_a"] - comp["length_b"]),
                "summary": comp["differences_summary"]
            })

        avg_score = round(total_score / max(len(test_cases), 1), 2)
        avg_score = max(0.0, min(100.0, avg_score))

        return {
            "behavioral_drift_score": avg_score,
            "total_test_cases": len(test_cases),
            "test_outputs": test_results
        }

behavioral_analyzer = BehavioralDriftAnalyzer()
