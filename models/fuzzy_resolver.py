import re
from typing import List, Tuple, Optional, Dict

# Common Indian name transliterations and aliases
NAME_PHONETIC_MAP = {
    # Tamil script to Latin phonetics
    "ரமேஷ்": "ramesh",
    "ரமேஷ": "ramesh",
    "சுரேஷ்": "suresh",
    "சுரேஷ": "suresh",
    "லட்சுமி": "lakshmi",
    "லட்சும": "lakshmi",
    "லக்ஷ்மி": "lakshmi",
    "ஆனந்த்": "anand",
    "குமார்": "kumar",
    "முருகன்": "murugan",
    "கணேஷ்": "ganesh",
    "பிரியா": "priya",
    "சுஷீல்": "susheel",
    "சுசீலா": "susheela",
    "ராஜா": "raja",
    "செல்வம்": "selvam",

    # Devanagari script to Latin phonetics
    "रमेश": "ramesh",
    "सुरेश": "suresh",
    "लक्ष्मी": "lakshmi",
    "आनंद": "anand",
    "कुमार": "kumar",
    "गणेश": "ganesh",
    "प्रिया": "priya",
    "सुशील": "susheel",
    "सुशीला": "susheela",
    "राजा": "raja"
}


def normalize_token(name: str) -> str:
    """Normalize names: lowercase, strip punctuation, remove common honorifics/affixes."""
    if not name:
        return ""
    n = name.strip().lower()
    # Remove Tamil case endings (-ku, -kku, -idam, etc.)
    n = re.sub(r'(?:ுக்கு|க்கு|இடம்|ிடம்)$', '', n)
    # Remove Hindi case endings (ko, ka, se)
    n = re.sub(r'\s*(?:ko|ku|kku|ka|se)$', '', n)
    # Strip common punctuation (preserving Indic vowel signs/marks)
    n = re.sub(r'[\.,!?\-–—\'\"/\\()[\]{}:;*#@+=_]', ' ', n)
    return n.strip()


def levenshtein_distance(s1: str, s2: str) -> int:
    """Standard Levenshtein edit distance."""
    if len(s1) < len(s2):
        return levenshtein_distance(s2, s1)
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


def similarity_ratio(s1: str, s2: str) -> float:
    """Compute normalized similarity ratio between 0.0 and 1.0."""
    n1 = normalize_token(s1)
    n2 = normalize_token(s2)
    if not n1 or not n2:
        return 0.0
    if n1 == n2:
        return 1.0

    # Check phonetic mapping
    p1 = NAME_PHONETIC_MAP.get(n1, n1)
    p2 = NAME_PHONETIC_MAP.get(n2, n2)
    if p1 == p2:
        return 0.99

    # Common transliteration soundex equivalents (x -> ksh, ee -> i, oo -> u, y -> i)
    t1 = p1.replace("ksh", "x").replace("ee", "i").replace("oo", "u").replace("sh", "s")
    t2 = p2.replace("ksh", "x").replace("ee", "i").replace("oo", "u").replace("sh", "s")
    if t1 == t2:
        return 0.95

    dist = levenshtein_distance(t1, t2)
    max_len = max(len(t1), len(t2))
    score = 1.0 - (dist / max_len)

    # Prefix bonus for Indian nicknames (e.g. Ramesh -> Ramu)
    if (len(t1) >= 3 and len(t2) >= 3) and (t1.startswith(t2[:3]) or t2.startswith(t1[:3])):
        score = max(score, 0.85)

    return max(0.0, min(1.0, score))


class FuzzyCustomerResolver:
    """
    Phonetic + Levenshtein resolver across Latin, Tamil, and Devanagari scripts.
    Guarantees ambiguity detection: if two customers match closely, asks a clarification
    question instead of guessing.
    """

    def __init__(self, confidence_threshold: float = 0.80, ambiguity_delta: float = 0.15):
        self.confidence_threshold = confidence_threshold
        self.ambiguity_delta = ambiguity_delta

    def resolve(
        self,
        query: str,
        customer_candidates: List[str],
        language: str = "en"
    ) -> Tuple[Optional[str], float, bool, Optional[str]]:
        """
        Returns:
            resolved_name (str or None)
            confidence (float)
            needs_clarification (bool)
            clarification_question (str or None)
        """
        if not query or not customer_candidates:
            return None, 0.0, False, None

        q = normalize_token(query)
        scored_candidates: List[Tuple[str, float]] = []

        for cand in customer_candidates:
            score = similarity_ratio(q, cand)
            scored_candidates.append((cand, score))

        # Sort descending by score
        scored_candidates.sort(key=lambda x: x[1], reverse=True)

        best_cand, best_score = scored_candidates[0]

        # Case 1: Exact or very high confidence match with clear lead
        if len(scored_candidates) == 1:
            if best_score >= self.confidence_threshold:
                return best_cand, best_score, False, None
            elif best_score >= 0.50:
                q_text = self._format_clarification(best_cand, None, language)
                return best_cand, best_score, True, q_text
            else:
                return None, best_score, False, None

        runner_up_cand, runner_up_score = scored_candidates[1]

        # Case 2: Ambiguous match between top two candidates (e.g. Suresh vs Susheel)
        if (best_score >= 0.60 and (best_score - runner_up_score) < self.ambiguity_delta):
            q_text = self._format_clarification(best_cand, runner_up_cand, language)
            return None, best_score, True, q_text

        # Case 3: High confidence single match
        if best_score >= self.confidence_threshold:
            return best_cand, best_score, False, None

        # Case 4: Medium score - clarify with single candidate
        if best_score >= 0.50:
            q_text = self._format_clarification(best_cand, None, language)
            return best_cand, best_score, True, q_text

        # Case 5: No viable match
        return None, best_score, False, None

    def _format_clarification(
        self,
        cand1: str,
        cand2: Optional[str],
        language: str
    ) -> str:
        if cand2:
            if language == "ta":
                return f"நீங்கள் {cand1} அல்லது {cand2} ஐ குறிப்பிடுகிறீர்களா?"
            elif language == "hi":
                return f"क्या आपका मतलब {cand1} या {cand2} है?"
            else:
                return f"Did you mean {cand1} or {cand2}?"
        else:
            if language == "ta":
                return f"நீங்கள் {cand1} ஐ குறிப்பிடுகிறீர்களா?"
            elif language == "hi":
                return f"क्या आप {cand1} की बात कर रहे हैं?"
            else:
                return f"Did you mean {cand1}?"


resolver = FuzzyCustomerResolver()
