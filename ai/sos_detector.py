"""
Dedicated AI SOS Detector for RADAR-AI.
Detects both explicit SOS/Mayday codewords and contextual high-urgency emergencies.
"""

import re
from typing import Dict, Any, Tuple

EXPLICIT_KEYWORDS = [
    r"\bSOS\b",
    r"\bMAYDAY\b",
    r"\bEMERGENCY\b",
    r"\bHELP\b",
    r"\bURGENT\b",
    r"\bURGENT ASSISTANCE\b",
    r"\bMAN DOWN\b",
    r"\bOFFICER DOWN\b",
    r"\bSEND AMBULANCE\b",
    r"\bSEND FIRE SERVICE\b",
    r"\bNEED IMMEDIATE HELP\b",
    r"\bCODE RED\b"
]

CONTEXTUAL_PATTERNS = [
    r"\b(trapped|pinned|burning|drowning|bleeding|explosion|collapsed|sinking)\b",
    r"\b(two|three|multiple|many|several)\s+(people|victims|passengers)\s+(trapped|unconscious|injured)\b",
    r"\b(oxygen running out|building collapse|gas leak spreading|heavy casualty)\b"
]

def detect_sos(transcript: str) -> Tuple[bool, str, float]:
    """
    Evaluates transcript for SOS condition.
    Returns: (is_sos, trigger_reason, confidence)
    """
    text_upper = transcript.upper()

    # 1. Check explicit triggers
    for pattern in EXPLICIT_KEYWORDS:
        if re.search(pattern, text_upper, re.IGNORECASE):
            return True, f"Explicit emergency keyword detected ({pattern.replace('\\b', '')})", 0.98

    # 2. Check contextual triggers
    for pattern in CONTEXTUAL_PATTERNS:
        match = re.search(pattern, transcript, re.IGNORECASE)
        if match:
            return True, f"Contextual high-urgency emergency detected ('{match.group(0)}')", 0.88

    return False, "Standard operational transmission", 0.15
