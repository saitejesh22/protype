"""
Language Processor for RADAR-AI.
Extracts radio keywords, normalizes radio communications, and prepares text for classification.
"""

import re
from typing import Dict, Any, List

RADIO_END_PHRASES = ["OVER", "OUT", "ROGER", "COPY", "RECEIVED", "STAND BY", "OVER AND OUT", "CLEAR"]

def clean_radio_transcript(text: str) -> Dict[str, Any]:
    """Clean and normalize transcript text from live radio transmissions."""
    text_clean = text.strip()
    
    # Check for radio sign-off phrases
    detected_phrases = []
    for phrase in RADIO_END_PHRASES:
        if re.search(r'\b' + phrase + r'\b', text_clean, re.IGNORECASE):
            detected_phrases.append(phrase)
            
    # Extract potential callsigns / unit IDs (e.g. OP-007, Control, Unit 4, Echo 9, Bravo 2, PCR-12)
    callsign_match = re.search(r'\b(OP-[\d]{3}|PCR-[\d]{1,3}|UNIT-?[\d]{1,2}|ECHO-?[\d]|BRAVO-?[\d]|TANGO-?[\d]|CONTROL|BASE|HQ)\b', text_clean, re.IGNORECASE)
    callsign = callsign_match.group(0).upper() if callsign_match else "Radio Operator"

    # Extract numbers of people affected / injured
    affected_match = re.search(r'(\d+)\s*(?:people|persons|victims|casualties|passengers)', text_clean, re.IGNORECASE)
    people_affected = int(affected_match.group(1)) if affected_match else 0

    return {
        "cleaned_text": text_clean,
        "callsign": callsign,
        "detected_phrases": detected_phrases,
        "preliminary_affected": people_affected
    }
