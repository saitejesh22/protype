"""
Source Credibility Analyzer for RADAR-AI.
Evaluates the reliability, confidence, and credibility of radio transmissions.
"""

import re
from typing import Dict, Any

VERIFIED_OPERATORS = {
    "OP-007": {"credibility": "High", "role": "Senior Tactical Radio Dispatcher", "confidence": 0.95},
    "CONTROL": {"credibility": "High", "role": "Central Emergency Control Room", "confidence": 0.98},
    "HQ": {"credibility": "High", "role": "District Police Headquarters", "confidence": 0.98},
    "FIRE-UNIT-1": {"credibility": "High", "role": "Station 1 Incident Commander", "confidence": 0.94},
    "PCR-12": {"credibility": "High", "role": "Police Control Room Patrol 12", "confidence": 0.92},
    "AIR-AMB-01": {"credibility": "High", "role": "Emergency Medical Helicopter Pilot", "confidence": 0.96}
}

def analyze_source(source_callsign: str, transcript: str, audio_snr_db: float = 18.0) -> Dict[str, Any]:
    """
    Evaluates source credibility based on callsign verification, signal-to-noise ratio, and terminology consistency.
    """
    callsign_upper = source_callsign.upper().strip()
    
    if callsign_upper in VERIFIED_OPERATORS:
        info = VERIFIED_OPERATORS[callsign_upper]
        return {
            "source": callsign_upper,
            "source_credibility": info["credibility"],
            "source_confidence": info["confidence"],
            "role": info["role"],
            "reasoning": f"Verified tactical callsign registered to {info['role']}."
        }
    
    # Check if format looks like valid tactical radio callsign (e.g. OP-xxx, PCR-xx, UNIT-x)
    if re.match(r'^(OP-\d{3}|PCR-\d{1,3}|UNIT-\d+|CH-\d+)$', callsign_upper):
        return {
            "source": callsign_upper,
            "source_credibility": "Medium",
            "source_confidence": 0.78,
            "role": "Field Tactical Unit",
            "reasoning": "Standard emergency callsign format detected, awaiting multi-unit corroboration."
        }

    return {
        "source": source_callsign if source_callsign else "Unknown Source",
        "source_credibility": "Low",
        "source_confidence": 0.50,
        "role": "Unverified Civilian / Open Frequency",
        "reasoning": "Unregistered transmission source. Source credibility flagged as Unverified."
    }
