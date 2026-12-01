from typing import Dict, Any, List

class DriftExplanationService:
    """
    Synthesizes quantifiable drift signals (semantic, lexical, structural, behavioral)
    and specific structural deltas into an interpretable human-readable explanation.
    """

    def generate_explanation(
        self,
        scores: Dict[str, float],
        status: str,
        lexical_details: Dict[str, Any],
        structural_details: Dict[str, Any],
        behavioral_details: Dict[str, Any]
    ) -> str:
        sem = scores.get("semantic_drift", 0.0)
        lex = scores.get("lexical_drift", 0.0)
        struct = scores.get("structural_drift", 0.0)
        behav = scores.get("behavioral_drift", 0.0)
        overall = scores.get("overall_drift", 0.0)

        lines: List[str] = []
        lines.append(f"Prompt Drift Assessment: {status.upper()} (Overall Score: {overall:.1f}/100)")
        lines.append("")

        # Contributing factors sorted by severity
        factors = [
            ("Semantic Drift", sem, "prompt meaning and conceptual semantics"),
            ("Behavioral Drift", behav, "model output responses across test cases"),
            ("Structural Drift", struct, "roles, instructions, and constraints"),
            ("Lexical Drift", lex, "raw vocabulary and surface text tokens")
        ]
        factors.sort(key=lambda x: x[1], reverse=True)

        lines.append("Key Contributing Factors:")
        for name, val, desc in factors:
            if val >= 60.0:
                lines.append(f"• High {name} ({val:.1f}%): Marked deviation in {desc}.")
            elif val >= 30.0:
                lines.append(f"• Moderate {name} ({val:.1f}%): Noticeable divergence observed in {desc}.")
            elif val > 10.0:
                lines.append(f"• Low {name} ({val:.1f}%): Minor adjustments in {desc}.")
            else:
                lines.append(f"• Stable {name} ({val:.1f}%): Minimal or no variation in {desc}.")

        # Specific structural findings
        struct_notes = structural_details.get("structural_details", [])
        if struct_notes:
            lines.append("")
            lines.append("Detected Structural Modifications:")
            for note in struct_notes[:4]:
                lines.append(f"  - {note}")

        # Specific lexical token findings
        added_toks = lexical_details.get("added_tokens", [])
        removed_toks = lexical_details.get("removed_tokens", [])
        if added_toks or removed_toks:
            lines.append("")
            lines.append("Key Vocabulary Alterations:")
            if added_toks:
                preview_add = ", ".join(f"'{t}'" for t in added_toks[:6])
                lines.append(f"  - Added keywords: {preview_add}")
            if removed_toks:
                preview_rem = ", ".join(f"'{t}'" for t in removed_toks[:6])
                lines.append(f"  - Removed keywords: {preview_rem}")

        # Behavioral test outputs
        diff_summary = behavioral_details.get("differences_summary")
        if not diff_summary and behavioral_details.get("test_outputs"):
            first_test = behavioral_details["test_outputs"][0]
            diff_summary = first_test.get("summary")
        if diff_summary:
            lines.append("")
            lines.append(f"Behavioral Output Evaluation: {diff_summary}")

        lines.append("")
        if overall >= 80.0:
            lines.append("Recommendation: CRITICAL. Prompt changes significantly alter intended task or persona. Require mandatory review prior to production deployment.")
        elif overall >= 60.0:
            lines.append("Recommendation: HIGH. Prompt shows considerable behavioral or semantic drift. Recommended review by prompt engineer.")
        elif overall >= 40.0:
            lines.append("Recommendation: MODERATE. Prompt has updated constraints or instructions. Verify against downstream acceptance tests.")
        else:
            lines.append("Recommendation: HEALTHY. Prompt variation is minor and within standard acceptable bounds.")

        return "\n".join(lines)

explanation_service = DriftExplanationService()
