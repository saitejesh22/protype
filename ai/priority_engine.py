"""
Priority Engine for RADAR-AI.
Generates an explainable numerical priority score (0-100) and priority level with explicit contributing weights.
"""

from typing import Dict, Any, List

def calculate_priority(
    severity: str,
    incident_type: str,
    people_affected: int,
    resources_required: List[str],
    sos_detected: bool,
    deaths: int = 0,
    people_injured: int = 0
) -> Dict[str, Any]:
    """
    Computes priority score (0-100) and produces explainable score factors.
    """
    score = 0
    factors: List[str] = []

    # 1. Severity Base Contribution
    if severity == "Critical":
        score += 50
        factors.append("+50 Critical incident tier")
    elif severity == "High":
        score += 35
        factors.append("+35 High severity situation")
    elif severity == "Medium":
        score += 20
        factors.append("+20 Medium operational priority")
    else:
        score += 10
        factors.append("+10 Low priority / routine")

    # 2. People Affected / Casualties
    if people_affected >= 20:
        score += 25
        factors.append(f"+25 Mass casualty scale ({people_affected}+ people affected)")
    elif people_affected >= 10:
        score += 18
        factors.append(f"+18 10+ people affected ({people_affected})")
    elif people_affected >= 5:
        score += 12
        factors.append(f"+12 5+ people affected")
    elif people_affected > 0:
        score += 6
        factors.append(f"+6 Persons impacted ({people_affected})")

    # 3. Hazardous Incident Type
    if incident_type in ["Fire", "Explosion", "Chemical Incident"]:
        score += 15
        factors.append(f"+15 Rapid-escalation hazard ({incident_type})")
    elif incident_type in ["Building Collapse", "Flood", "Train Accident", "Helicopter / Air Incident"]:
        score += 12
        factors.append(f"+12 Structural / Disaster category ({incident_type})")
    elif incident_type == "VVIP Movement":
        score += 10
        factors.append("+10 VVIP Security route coordination")

    # 4. Emergency Resources Required
    if resources_required and len(resources_required) >= 2:
        score += 5
        factors.append(f"+5 Multi-agency emergency resources required ({', '.join(resources_required[:2])})")
    elif resources_required:
        score += 3
        factors.append(f"+3 Emergency resource dispatch ({resources_required[0]})")

    # 5. SOS Detected
    if sos_detected:
        score += 5
        factors.append("+5 SOS / Mayday emergency confirmed")

    # Clamp score to 0 - 100
    normalized_score = max(0, min(100, score))

    if normalized_score >= 85:
        priority_level = "Critical"
    elif normalized_score >= 65:
        priority_level = "High"
    elif normalized_score >= 40:
        priority_level = "Medium"
    else:
        priority_level = "Low"

    return {
        "priority_score": normalized_score,
        "priority_level": priority_level,
        "priority_factors": factors
    }
