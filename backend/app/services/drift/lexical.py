import re
import difflib
from typing import Dict, Any, List, Set

def tokenize(text: str) -> List[str]:
    """Extract word tokens in lowercase while preserving punctuation tokens if useful."""
    return re.findall(r'\b\w+\b', text.lower())

def calculate_levenshtein_distance(s1: str, s2: str) -> int:
    """Standard dynamic programming Levenshtein distance."""
    if len(s1) < len(s2):
        return calculate_levenshtein_distance(s2, s1)

    if len(s2) == 0:
        return len(s1)

    previous_row = range(len(s2) + 1)
    for i, c1 in enumerate(s1):
        current_row = [i + 1]
        for j, c2 in enumerate(s2):
            insertions = previous_row[j + 1] + 1
            deletions = current_row[j] + 1
            substitutions = previous_row[j] + (c1 != c2)
            current_row.append(min(insertions, deletions, substitutions))
        previous_row = current_row

    return previous_row[-1]

class LexicalDriftAnalyzer:
    """
    Analyzes lexical changes between prompt versions.
    Computes token additions, removals, Jaccard similarity, and normalized edit distance.
    """

    def analyze(self, baseline_text: str, current_text: str) -> Dict[str, Any]:
        baseline_clean = baseline_text.strip()
        current_clean = current_text.strip()

        # Handle empty/identical cases
        if baseline_clean == current_clean:
            return {
                "jaccard_similarity": 1.0,
                "jaccard_drift": 0.0,
                "normalized_edit_distance": 0.0,
                "lexical_similarity": 100.0,
                "lexical_drift": 0.0,
                "added_tokens": [],
                "removed_tokens": [],
                "unchanged_tokens": list(set(tokenize(baseline_clean))),
                "diff_segments": []
            }

        tokens_base = tokenize(baseline_clean)
        tokens_curr = tokenize(current_clean)

        set_base = set(tokens_base)
        set_curr = set(tokens_curr)

        # Jaccard calculations
        intersection = set_base.intersection(set_curr)
        union = set_base.union(set_curr)

        if not union:
            jaccard_sim = 1.0
        else:
            jaccard_sim = len(intersection) / len(union)

        jaccard_drift = (1.0 - jaccard_sim) * 100.0

        # Normalized Levenshtein Edit Distance (Character-level)
        max_len = max(len(baseline_clean), len(current_clean))
        if max_len == 0:
            norm_edit_dist = 0.0
        else:
            raw_dist = calculate_levenshtein_distance(baseline_clean, current_clean)
            norm_edit_dist = min(1.0, raw_dist / max_len)

        # Token additions & removals in order of appearance
        added_tokens = [tok for tok in tokens_curr if tok not in set_base]
        # remove duplicates preserving order
        added_unique = list(dict.fromkeys(added_tokens))

        removed_tokens = [tok for tok in tokens_base if tok not in set_curr]
        removed_unique = list(dict.fromkeys(removed_tokens))

        unchanged = list(intersection)

        # SequenceMatcher for visual highlight segments
        matcher = difflib.SequenceMatcher(None, baseline_clean.split(), current_clean.split())
        diff_segments = []
        for tag, i1, i2, j1, j2 in matcher.get_opcodes():
            base_words = " ".join(baseline_clean.split()[i1:i2])
            curr_words = " ".join(current_clean.split()[j1:j2])
            diff_segments.append({
                "tag": tag,  # 'equal', 'replace', 'delete', 'insert'
                "baseline": base_words,
                "current": curr_words
            })

        # Combined Lexical Drift Score (60% Jaccard Drift + 40% Normalized Edit Distance * 100)
        lexical_drift = (0.60 * jaccard_drift) + (0.40 * (norm_edit_dist * 100.0))
        lexical_drift = max(0.0, min(100.0, round(lexical_drift, 2)))
        lexical_similarity = max(0.0, min(100.0, round(100.0 - lexical_drift, 2)))

        return {
            "jaccard_similarity": round(jaccard_sim, 4),
            "jaccard_drift": round(jaccard_drift, 2),
            "normalized_edit_distance": round(norm_edit_dist, 4),
            "lexical_similarity": lexical_similarity,
            "lexical_drift": lexical_drift,
            "added_tokens": added_unique,
            "removed_tokens": removed_unique,
            "unchanged_tokens": unchanged,
            "diff_segments": diff_segments
        }

lexical_analyzer = LexicalDriftAnalyzer()
