"""
AI Incident Classifier for RADAR-AI.
Categorizes emergency, security, and operational radio communications contextually.
"""

import re
from typing import Dict, Any, List

INCIDENT_CATEGORIES = {
    # Emergencies
    "Fire": [r"\bfire\b", r"\bflames\b", r"\bblaze\b", r"\bsmoke\b", r"\bburning\b", r"\binferno\b"],
    "Flood": [r"\bflood\b", r"\bflooding\b", r"\bwater logging\b", r"\bsubmerged\b", r"\briver overflowing\b", r"\bdike breach\b"],
    "Road Accident": [r"\broad accident\b", r"\bvehicle collision\b", r"\bcar crash\b", r"\boverturned\b", r"\btruck flipped\b", r"\bpileup\b", r"\bhighway crash\b"],
    "Train Accident": [r"\btrain collision\b", r"\bderailment\b", r"\brailway accident\b", r"\btrack collapse\b"],
    "Helicopter / Air Incident": [r"\bhelicopter\b", r"\bchopper down\b", r"\bair emergency\b", r"\bcrash landing\b", r"\baircraft incident\b"],
    "Building Collapse": [r"\bbuilding collapse\b", r"\bstructure failure\b", r"\broof caved in\b", r"\brubble\b", r"\bdebris\b"],
    "Earthquake": [r"\bearthquake\b", r"\btremor\b", r"\bseismic\b", r"\baftershock\b"],
    "Cyclone / Storm": [r"\bcyclone\b", r"\bhurricane\b", r"\btornado\b", r"\bgale winds\b", r"\bheavy squall\b"],
    "Explosion": [r"\bexplosion\b", r"\bblast\b", r"\bbomb threat\b", r"\bdetonation\b", r"\bgas cylinder burst\b"],
    "Chemical Incident": [r"\bchemical spill\b", r"\bgas leak\b", r"\bhazmat\b", r"\btoxic fumes\b", r"\bchemical plant\b"],
    "Medical Emergency": [r"\bcardiac arrest\b", r"\bunconscious\b", r"\bsevere hemorrhage\b", r"\bambulance needed\b", r"\bparamedic required\b"],
    "Drowning / Water Rescue": [r"\bdrowning\b", r"\bboat capsized\b", r"\bwashed away\b", r"\bwater rescue\b"],
    
    # Security & Protocol
    "VVIP Movement": [r"\bvvip\b", r"\bvip convoy\b", r"\bprotocol route\b", r"\bmotorcade\b", r"\bdignitary escort\b", r"\bsecurity clearance\b"],
    "Security Incident": [r"\bsuspicious activity\b", r"\bintruder\b", r"\bbreach\b", r"\bhostage\b", r"\barmed suspect\b", r"\blaw and order\b", r"\briot\b", r"\bcrowd control\b"],
    
    # Operational
    "Resource Request": [r"\brequesting additional\b", r"\bneed reinforcement\b", r"\bsupply request\b", r"\bpatrol relief\b"],
    "Routine Communication": [r"\broutine\b", r"\bcheck in\b", r"\bstatus update\b", r"\ball clear\b", r"\bstand by\b", r"\bpatrol ongoing\b"]
}

def classify_incident(transcript: str) -> Dict[str, Any]:
    """
    Classifies the incident type and required resources from radio transcript.
    """
    transcript_lower = transcript.lower()

    # Determine matched categories with score count
    category_scores = {}
    for cat, patterns in INCIDENT_CATEGORIES.items():
        score = 0
        for pattern in patterns:
            matches = re.findall(pattern, transcript_lower)
            score += len(matches)
        if score > 0:
            category_scores[cat] = score

    best_category = "General Field Update"
    confidence = 0.65
    if category_scores:
        best_category = max(category_scores.items(), key=lambda x: x[1])[0]
        confidence = min(0.98, 0.75 + (0.08 * category_scores[best_category]))

    # Detect emergency resources required
    resources = []
    if re.search(r'\b(fire service|fire truck|fire engine|extinguisher)\b', transcript_lower):
        resources.append("Fire Service")
    if re.search(r'\b(ambulance|medic|paramedic|first aid|hospital)\b', transcript_lower):
        resources.append("Ambulance")
    if re.search(r'\b(police|patrol|law enforcement|pcr)\b', transcript_lower):
        resources.append("Police Unit")
    if re.search(r'\b(rescue team|ndrf|sdrf|boat|diver|lifeguard)\b', transcript_lower):
        resources.append("Rescue Team")
    if re.search(r'\b(helicopter|airlift|air support)\b', transcript_lower):
        resources.append("Air Rescue / Helicopter")
    if re.search(r'\b(hazmat|decontamination|chemical unit)\b', transcript_lower):
        resources.append("Hazmat Unit")

    # If fire was detected but fire service not mentioned explicitly, infer it
    if "Fire" in best_category and "Fire Service" not in resources:
        resources.append("Fire Service")

    return {
        "incident_type": best_category,
        "classification_confidence": confidence,
        "resources_required": resources
    }
