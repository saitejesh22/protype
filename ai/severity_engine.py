"""
Severity Engine for RADAR-AI.
Determines incident severity level (Low, Medium, High, Critical) with explainable factors.
"""

from typing import Dict, Any, List

def evaluate_severity(
    incident_type: str,
    people_affected: int,
    people_injured: int,
    deaths: int,
    sos_detected: bool,
    has_fire_or_explosion: bool
) -> Dict[str, Any]:
    """
    Evaluates incident severity based on life safety risks, scale of impact, and hazardous conditions.
    """
    factors: List[str] = []
    
    # Check Critical criteria
    if deaths > 0 or people_affected >= 20 or sos_detected or incident_type in ["Explosion", "Building Collapse", "Chemical Incident"]:
        if deaths > 0:
            factors.append(f"Confirmed fatalities ({deaths})")
        if people_affected >= 20:
            factors.append(f"Mass casualty scale ({people_affected}+ people affected)")
        if sos_detected:
            factors.append("Active SOS / Mayday emergency transmission")
        if incident_type in ["Explosion", "Building Collapse", "Chemical Incident"]:
            factors.append(f"High-hazard incident category ({incident_type})")
        return {"severity": "Critical", "severity_factors": factors}

    # Check High criteria
    if people_affected >= 5 or people_injured > 0 or has_fire_or_explosion or incident_type in ["Fire", "Flood", "Road Accident", "Train Accident", "VVIP Movement"]:
        if people_affected >= 5:
            factors.append(f"Multiple individuals impacted ({people_affected} people)")
        if people_injured > 0:
            factors.append(f"Reported injuries ({people_injured} people)")
        if has_fire_or_explosion:
            factors.append("Active fire or thermal hazard")
        if incident_type == "VVIP Movement":
            factors.append("High-level VVIP security protocol")
        return {"severity": "High", "severity_factors": factors}

    # Check Medium criteria
    if people_affected > 0 or incident_type in ["Resource Request", "Security Incident", "Drowning / Water Rescue"]:
        factors.append("Localised incident requiring multi-agency response")
        return {"severity": "Medium", "severity_factors": factors}

    # Low criteria
    factors.append("Routine operational or informational transmission")
    return {"severity": "Low", "severity_factors": factors}
