import re
from typing import Dict, Any, List, Optional, Set

# Regex patterns for instruction and constraint analysis
ROLE_PATTERNS = [
    r'\byou are an?\s+([^.\n,]+)',
    r'\bact as an?\s+([^.\n,]+)',
    r'\bas an?\s+([^.\n,]+)',
    r'\brole\s*:\s*([^.\n]+)',
    r'\byour role is to\s+([^.\n]+)'
]

CONSTRAINT_PATTERNS = [
    r'\bdo not\s+([^.\n]+)',
    r'\bnever\s+([^.\n]+)',
    r'\balways\s+([^.\n]+)',
    r'\bonly\s+([^.\n]+)',
    r'\blimit (?:to|your answer to)?\s*([^.\n]+)',
    r'\bensure\s+([^.\n]+)',
    r'\bavoid\s+([^.\n]+)',
    r'\bmust not\s+([^.\n]+)',
    r'\brestricted to\s+([^.\n]+)'
]

INSTRUCTION_PATTERNS = [
    r'\b(?:please\s+)?summarize\s+([^.\n]+)',
    r'\b(?:please\s+)?explain\s+([^.\n]+)',
    r'\b(?:please\s+)?analyze\s+([^.\n]+)',
    r'\b(?:please\s+)?extract\s+([^.\n]+)',
    r'\b(?:please\s+)?classify\s+([^.\n]+)',
    r'\b(?:please\s+)?generate\s+([^.\n]+)',
    r'\b(?:please\s+)?provide\s+([^.\n]+)',
    r'\b(?:please\s+)?recommend\s+([^.\n]+)',
    r'\b(?:please\s+)?suggest\s+([^.\n]+)',
    r'\b(?:please\s+)?translate\s+([^.\n]+)',
    r'\b(?:please\s+)?list\s+([^.\n]+)'
]

FORMAT_PATTERNS = [
    (r'\bjson\b', 'JSON'),
    (r'\bmarkdown\b', 'Markdown'),
    (r'\bbullet points?\b|\bbullets?\b', 'Bullet Points'),
    (r'\btable\b', 'Table'),
    (r'\bcsv\b', 'CSV'),
    (r'\bplain text\b', 'Plain Text'),
    (r'\bnumbered list\b', 'Numbered List'),
    (r'\bxml\b', 'XML'),
    (r'\bhtml\b', 'HTML'),
    (r'\boutput format\s*:\s*(\w+)', 'Custom Format')
]

LENGTH_PATTERNS = [
    r'(\d+)\s*(?:words?|sentences?|paragraphs?|characters?|lines?)',
    r'(?:under|less than|up to|maximum of|at most)\s*(\d+)\s*(?:words?|sentences?)',
    r'(?:brief|concise|short|one-sentence|detailed|in-depth|exhaustive)'
]

TONE_PATTERNS = [
    r'\b(?:in a\s+)?(formal|casual|friendly|professional|empathetic|humorous|academic|technical|authoritative|direct|polite)\s+(?:tone|manner|style)?\b'
]

TASK_VERBS = [
    'summarize', 'classify', 'extract', 'analyze', 'translate',
    'generate', 'recommend', 'critique', 'rewrite', 'diagnose',
    'score', 'detect', 'format', 'synthesize', 'compare'
]

def split_into_sentences(text: str) -> List[str]:
    """Splits text into logical sentences or bullet clauses."""
    # Split on period, newline, semicolon, or bullet points
    parts = re.split(r'(?<=[.!?])\s+|\n+|(?:^|\n)\s*[-*•\d.]+\s+', text)
    return [p.strip() for p in parts if p.strip() and len(p.strip()) > 3]

def extract_role(text: str) -> Optional[str]:
    for pat in ROLE_PATTERNS:
        match = re.search(pat, text, re.IGNORECASE)
        if match:
            return match.group(1).strip()
    return None

def extract_constraints(text: str) -> List[str]:
    constraints = []
    for pat in CONSTRAINT_PATTERNS:
        for m in re.finditer(pat, text, re.IGNORECASE):
            constraints.append(m.group(0).strip())
    return list(dict.fromkeys(constraints))

def extract_instructions(text: str) -> List[str]:
    instructions = []
    sentences = split_into_sentences(text)
    for s in sentences:
        for pat in INSTRUCTION_PATTERNS:
            if re.search(pat, s, re.IGNORECASE):
                instructions.append(s)
                break
    return list(dict.fromkeys(instructions))

def extract_formats(text: str) -> List[str]:
    formats = []
    for pat, label in FORMAT_PATTERNS:
        if re.search(pat, text, re.IGNORECASE):
            formats.append(label)
    return list(dict.fromkeys(formats))

def extract_length_constraints(text: str) -> List[str]:
    lengths = []
    for pat in LENGTH_PATTERNS:
        matches = re.findall(pat, text, re.IGNORECASE)
        for m in matches:
            if isinstance(m, str) and m.strip():
                lengths.append(m.strip())
    # Also find exact word count phrases
    wc_matches = re.findall(r'(?:in|within|limit to)\s+(\d+\s+words?)', text, re.IGNORECASE)
    lengths.extend(wc_matches)
    return list(dict.fromkeys(lengths))

def extract_tone(text: str) -> Optional[str]:
    for pat in TONE_PATTERNS:
        m = re.search(pat, text, re.IGNORECASE)
        if m:
            return m.group(1).lower()
    return None

def extract_task(text: str) -> Optional[str]:
    for verb in TASK_VERBS:
        if re.search(r'\b' + verb + r'\b', text, re.IGNORECASE):
            return verb
    return None

class StructuralDriftAnalyzer:
    """
    Identifies rule-based and linguistic changes in role, instructions,
    constraints, length requirements, tone, output format, and primary task.
    """

    def analyze(self, baseline_text: str, current_text: str) -> Dict[str, Any]:
        base = baseline_text.strip()
        curr = current_text.strip()

        if base == curr:
            return {
                "structural_drift_score": 0.0,
                "structural_similarity": 100.0,
                "role_change": None,
                "tone_change": None,
                "task_change": None,
                "length_constraint_change": None,
                "output_format_change": None,
                "added_instructions": [],
                "removed_instructions": [],
                "changed_constraints": [],
                "structural_details": []
            }

        # Roles
        role_base = extract_role(base)
        role_curr = extract_role(curr)
        role_changed = (role_base or "").lower() != (role_curr or "").lower()
        role_info = f"Changed from '{role_base}' to '{role_curr}'" if role_changed and (role_base or role_curr) else None

        # Tone
        tone_base = extract_tone(base)
        tone_curr = extract_tone(curr)
        tone_changed = (tone_base != tone_curr) and (tone_base is not None or tone_curr is not None)
        tone_info = f"Tone shifted from '{tone_base or 'neutral'}' to '{tone_curr or 'neutral'}'" if tone_changed else None

        # Primary Task
        task_base = extract_task(base)
        task_curr = extract_task(curr)
        task_changed = (task_base != task_curr) and (task_base is not None or task_curr is not None)
        task_info = f"Primary task changed from '{task_base}' to '{task_curr}'" if task_changed else None

        # Formats
        fmt_base = set(extract_formats(base))
        fmt_curr = set(extract_formats(curr))
        added_fmts = list(fmt_curr - fmt_base)
        removed_fmts = list(fmt_base - fmt_curr)
        fmt_info = None
        if added_fmts or removed_fmts:
            parts = []
            if added_fmts: parts.append(f"Added format requirement: {', '.join(added_fmts)}")
            if removed_fmts: parts.append(f"Removed format requirement: {', '.join(removed_fmts)}")
            fmt_info = "; ".join(parts)

        # Length constraints
        len_base = extract_length_constraints(base)
        len_curr = extract_length_constraints(curr)
        len_changed = set(len_base) != set(len_curr) and (len_base or len_curr)
        len_info = f"Length changed: {', '.join(len_base) or 'None'} -> {', '.join(len_curr) or 'None'}" if len_changed else None

        # Instructions
        inst_base = set(extract_instructions(base))
        inst_curr = set(extract_instructions(curr))
        added_inst = list(inst_curr - inst_base)
        removed_inst = list(inst_base - inst_curr)

        # Constraints
        const_base = set(extract_constraints(base))
        const_curr = set(extract_constraints(curr))
        added_const = list(const_curr - const_base)
        removed_const = list(const_base - const_curr)
        changed_constraints = [f"+ {c}" for c in added_const] + [f"- {c}" for c in removed_const]

        # Calculate Structural Drift Points
        points = 0.0
        details = []

        if role_changed and (role_base or role_curr):
            points += 25.0
            details.append(f"Role definition modified: {role_info}")

        if task_changed and (task_base or task_curr):
            points += 30.0
            details.append(f"Core task instruction altered: {task_info}")

        if fmt_info:
            points += 15.0
            details.append(fmt_info)

        if len_changed:
            points += 15.0
            details.append(f"Length/output limit modified: {len_info}")

        if tone_changed:
            points += 10.0
            details.append(tone_info)

        if added_inst:
            points += min(20.0, len(added_inst) * 10.0)
            details.append(f"Detected {len(added_inst)} newly added instruction(s)")

        if removed_inst:
            points += min(20.0, len(removed_inst) * 10.0)
            details.append(f"Detected {len(removed_inst)} removed instruction(s)")

        if changed_constraints:
            points += min(20.0, len(changed_constraints) * 8.0)
            details.append(f"Constraint changes detected ({len(changed_constraints)} items)")

        # In case no named pattern fired, check sentence structure count change
        sent_base_count = len(split_into_sentences(base))
        sent_curr_count = len(split_into_sentences(curr))
        sentence_delta = abs(sent_curr_count - sent_base_count)
        if sentence_delta > 0:
            points += min(15.0, sentence_delta * 5.0)

        # Normalize score to 0 - 100
        structural_drift_score = max(0.0, min(100.0, round(points, 2)))
        structural_similarity = max(0.0, min(100.0, round(100.0 - structural_drift_score, 2)))

        return {
            "structural_drift_score": structural_drift_score,
            "structural_similarity": structural_similarity,
            "role_change": role_info,
            "tone_change": tone_info,
            "task_change": task_info,
            "length_constraint_change": len_info,
            "output_format_change": fmt_info,
            "added_instructions": added_inst,
            "removed_instructions": removed_inst,
            "changed_constraints": changed_constraints,
            "structural_details": details
        }

structural_analyzer = StructuralDriftAnalyzer()
