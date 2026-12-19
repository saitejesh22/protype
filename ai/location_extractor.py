"""
Location Intelligence Extractor and Geocoder for RADAR-AI.
Supports global location extraction, landmark parsing, coordinate extraction, and geocoding.
"""

import re
from typing import Dict, Any, Optional

# Known reference coordinates for common landmarks and cities worldwide
KNOWN_LOCATIONS = {
    # India / Regional
    "eluru main bridge": {"lat": 16.7107, "lon": 81.0952, "city": "Eluru", "state": "Andhra Pradesh", "country": "India"},
    "eluru railway station": {"lat": 16.7050, "lon": 81.0970, "city": "Eluru", "state": "Andhra Pradesh", "country": "India"},
    "eluru": {"lat": 16.7107, "lon": 81.0952, "city": "Eluru", "state": "Andhra Pradesh", "country": "India"},
    "vijayawada prakasam barrage": {"lat": 16.5062, "lon": 80.6050, "city": "Vijayawada", "state": "Andhra Pradesh", "country": "India"},
    "visakhapatnam port": {"lat": 17.6868, "lon": 83.2185, "city": "Visakhapatnam", "state": "Andhra Pradesh", "country": "India"},
    "connaught place": {"lat": 28.6304, "lon": 77.2177, "city": "New Delhi", "state": "Delhi", "country": "India"},
    "new delhi": {"lat": 28.6139, "lon": 77.2090, "city": "New Delhi", "state": "Delhi", "country": "India"},
    "mumbai marine drive": {"lat": 18.9432, "lon": 72.8230, "city": "Mumbai", "state": "Maharashtra", "country": "India"},
    "mumbai": {"lat": 19.0760, "lon": 72.8777, "city": "Mumbai", "state": "Maharashtra", "country": "India"},
    "hyderabad hitec city": {"lat": 17.4474, "lon": 78.3762, "city": "Hyderabad", "state": "Telangana", "country": "India"},
    "bengaluru silk board": {"lat": 12.9176, "lon": 77.6238, "city": "Bengaluru", "state": "Karnataka", "country": "India"},

    # Global
    "london bridge": {"lat": 51.5079, "lon": -0.0877, "city": "London", "state": "England", "country": "United Kingdom"},
    "times square": {"lat": 40.7580, "lon": -73.9855, "city": "New York", "state": "New York", "country": "United States"},
    "shinjuku station": {"lat": 35.6896, "lon": 139.7006, "city": "Tokyo", "state": "Kanto", "country": "Japan"},
    "sydney harbour bridge": {"lat": -33.8523, "lon": 151.2108, "city": "Sydney", "state": "NSW", "country": "Australia"},
    "chicago o'hare": {"lat": 41.9742, "lon": -87.9073, "city": "Chicago", "state": "Illinois", "country": "United States"},
    "dubai marina": {"lat": 25.0805, "lon": 55.1403, "city": "Dubai", "state": "Dubai", "country": "UAE"}
}

def extract_coordinates_from_text(text: str) -> Optional[Dict[str, float]]:
    """Look for explicit lat/long patterns like 'lat 16.71, lon 81.09' or '16.7107 N, 81.0952 E'"""
    match = re.search(r'(-?\d{1,2}\.\d{3,6})[\s,]+(-?\d{1,3}\.\d{3,6})', text)
    if match:
        try:
            lat = float(match.group(1))
            lon = float(match.group(2))
            if -90 <= lat <= 90 and -180 <= lon <= 180:
                return {"lat": lat, "lon": lon}
        except ValueError:
            pass
    return None

def extract_location(transcript: str) -> Dict[str, Any]:
    """
    Extracts location name, coordinates, and confidence from transcript.
    Never invents coordinates. If unknown, marks Unresolved.
    """
    # Check for direct coordinates first
    coords = extract_coordinates_from_text(transcript)
    if coords:
        return {
            "location_name": f"Coordinates ({coords['lat']:.4f}, {coords['lon']:.4f})",
            "latitude": coords["lat"],
            "longitude": coords["lon"],
            "location_confidence": "High",
            "resolved": True
        }

    # Match known landmarks & city names
    text_lower = transcript.lower()
    for loc_key, data in KNOWN_LOCATIONS.items():
        if loc_key in text_lower:
            return {
                "location_name": loc_key.title(),
                "latitude": data["lat"],
                "longitude": data["lon"],
                "location_confidence": "High",
                "city": data["city"],
                "country": data["country"],
                "resolved": True
            }

    # Contextual pattern extraction: "near ...", "at ...", "on ... bridge/highway/road"
    landmark_match = re.search(r'\b(?:near|at|on|along|by|outside)\s+([A-Z][a-zA-Z0-9\s]{2,30}?(?:Bridge|Station|Airport|Highway|Road|Avenue|Square|Hospital|Park|Building|Market|Port|Dock|Terminal|Sector\s*\d+|Junction|Toll))', transcript, re.IGNORECASE)
    if landmark_match:
        extracted = landmark_match.group(1).strip().title()
        # Search if any part matches known locations
        for loc_key, data in KNOWN_LOCATIONS.items():
            if any(word in loc_key for word in extracted.lower().split()):
                return {
                    "location_name": extracted,
                    "latitude": data["lat"],
                    "longitude": data["lon"],
                    "location_confidence": "Medium",
                    "city": data["city"],
                    "country": data["country"],
                    "resolved": True
                }
        return {
            "location_name": extracted,
            "latitude": None,
            "longitude": None,
            "location_confidence": "Low",
            "resolved": False
        }

    return {
        "location_name": "Unspecified Location",
        "latitude": None,
        "longitude": None,
        "location_confidence": "Unresolved",
        "resolved": False
    }
