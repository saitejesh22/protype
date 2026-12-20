
"""
RADAR-AI Global Location Intelligence Extractor

Features:
- Explicit latitude/longitude extraction
- Known landmark matching
- Global geocoding using OpenStreetMap Nominatim
- Multi-language-ready location handling
- Safe unresolved-location handling
- Never fabricates coordinates
"""

import re
import requests
from typing import Dict, Any, Optional

GEOCODING_URL = "https://nominatim.openstreetmap.org/search"

KNOWN_LOCATIONS = {
    "eluru main bridge": {
        "lat": 16.7107, "lon": 81.0952,
        "city": "Eluru", "country": "India"
    },
    "eluru railway station": {
        "lat": 16.7050, "lon": 81.0970,
        "city": "Eluru", "country": "India"
    },
    "eluru": {
        "lat": 16.7107, "lon": 81.0952,
        "city": "Eluru", "country": "India"
    },
    "vijayawada prakasam barrage": {
        "lat": 16.5062, "lon": 80.6050,
        "city": "Vijayawada", "country": "India"
    },
    "visakhapatnam port": {
        "lat": 17.6868, "lon": 83.2185,
        "city": "Visakhapatnam", "country": "India"
    },
    "connaught place": {
        "lat": 28.6304, "lon": 77.2177,
        "city": "New Delhi", "country": "India"
    },
    "new delhi": {
        "lat": 28.6139, "lon": 77.2090,
        "city": "New Delhi", "country": "India"
    },
    "mumbai marine drive": {
        "lat": 18.9432, "lon": 72.8230,
        "city": "Mumbai", "country": "India"
    },
    "mumbai": {
        "lat": 19.0760, "lon": 72.8777,
        "city": "Mumbai", "country": "India"
    },
    "hyderabad hitec city": {
        "lat": 17.4474, "lon": 78.3762,
        "city": "Hyderabad", "country": "India"
    },
    "bengaluru silk board": {
        "lat": 12.9176, "lon": 77.6238,
        "city": "Bengaluru", "country": "India"
    },
    "london bridge": {
        "lat": 51.5079, "lon": -0.0877,
        "city": "London", "country": "United Kingdom"
    },
    "times square": {
        "lat": 40.7580, "lon": -73.9855,
        "city": "New York", "country": "United States"
    },
    "shinjuku station": {
        "lat": 35.6896, "lon": 139.7006,
        "city": "Tokyo", "country": "Japan"
    },
    "sydney harbour bridge": {
        "lat": -33.8523, "lon": 151.2108,
        "city": "Sydney", "country": "Australia"
    },
    "dubai marina": {
        "lat": 25.0805, "lon": 55.1403,
        "city": "Dubai", "country": "UAE"
    }
}


def unresolved_location(name="Unspecified Location"):
    return {
        "location_name": name,
        "latitude": None,
        "longitude": None,
        "location_confidence": "Unresolved",
        "resolved": False
    }


def extract_coordinates_from_text(text: str) -> Optional[Dict[str, float]]:
    """Extract explicit latitude and longitude coordinates."""

    patterns = [
        r'(-?\d{1,2}\.\d{3,8})\s*°?\s*([NS])?\s*[,;]\s*'
        r'(-?\d{1,3}\.\d{3,8})\s*°?\s*([EW])?',
        r'lat(?:itude)?\s*[:=]?\s*(-?\d{1,2}\.\d+).*?'
        r'lon(?:gitude)?\s*[:=]?\s*(-?\d{1,3}\.\d+)'
    ]

    for index, pattern in enumerate(patterns):
        match = re.search(pattern, text, re.IGNORECASE)

        if not match:
            continue

        try:
            if index == 0:
                lat = float(match.group(1))
                ns = (match.group(2) or "").upper()
                lon = float(match.group(3))
                ew = (match.group(4) or "").upper()

                if ns == "S":
                    lat = -abs(lat)
                elif ns == "N":
                    lat = abs(lat)

                if ew == "W":
                    lon = -abs(lon)
                elif ew == "E":
                    lon = abs(lon)
            else:
                lat = float(match.group(1))
                lon = float(match.group(2))

            if -90 <= lat <= 90 and -180 <= lon <= 180:
                return {"lat": lat, "lon": lon}

        except (ValueError, TypeError):
            continue

    return None


def geocode_location(location: str) -> Optional[Dict[str, Any]]:
    """Resolve a location globally using OpenStreetMap Nominatim."""

    try:
        response = requests.get(
            GEOCODING_URL,
            params={
                "q": location,
                "format": "jsonv2",
                "limit": 1,
                "addressdetails": 1
            },
            headers={
                "User-Agent": "RADAR-AI-Emergency-Intelligence/1.0"
            },
            timeout=8
        )

        response.raise_for_status()
        results = response.json()

        if not results:
            return None

        result = results[0]
        address = result.get("address", {})

        return {
            "latitude": float(result["lat"]),
            "longitude": float(result["lon"]),
            "city": (
                address.get("city")
                or address.get("town")
                or address.get("village")
                or address.get("county")
                or ""
            ),
            "country": address.get("country", ""),
            "display_name": result.get("display_name", location)
        }

    except (requests.RequestException, ValueError, KeyError):
        return None


def extract_location(transcript: str) -> Dict[str, Any]:
    """
    Extract location from radio transcript and resolve coordinates.
    Unknown locations remain unresolved.
    """

    if not transcript or not transcript.strip():
        return unresolved_location()

    # 1. Explicit coordinates
    coords = extract_coordinates_from_text(transcript)

    if coords:
        return {
            "location_name": (
                f"Coordinates ({coords['lat']:.4f}, "
                f"{coords['lon']:.4f})"
            ),
            "latitude": coords["lat"],
            "longitude": coords["lon"],
            "location_confidence": "High",
            "resolved": True
        }

    text_lower = transcript.lower()

    # 2. Known locations (longest match first)
    for loc_key in sorted(KNOWN_LOCATIONS, key=len, reverse=True):
        if loc_key in text_lower:
            data = KNOWN_LOCATIONS[loc_key]

            return {
                "location_name": loc_key.title(),
                "latitude": data["lat"],
                "longitude": data["lon"],
                "location_confidence": "High",
                "city": data["city"],
                "country": data["country"],
                "resolved": True
            }

    # 3. Extract a place name following a location phrase.
    # Commas are allowed inside names such as Paris, France.
    patterns = [
        r"\b(?:near|at|on|along|outside|beside|from)\s+"
        r"([A-Za-z][A-Za-z0-9\s,'-]{2,70}?)"
        r"(?=\s+(?:there is|we have|need|require|reporting|"
        r"requesting|send|send help|emergency|fire|accident|"
        r"flood|over)\b|[.!?]|$)"
    ]

    location = None

    for pattern in patterns:
        match = re.search(pattern, transcript, re.IGNORECASE)

        if match:
            location = match.group(1).strip(" ,.-")
            break

    if not location:
        return unresolved_location()

    # 4. Global geocoding
    result = geocode_location(location)

    if result:
        return {
            "location_name": result["display_name"],
            "latitude": result["latitude"],
            "longitude": result["longitude"],
            "location_confidence": "Medium",
            "city": result["city"],
            "country": result["country"],
            "resolved": True
        }

    # 5. Never fabricate coordinates
    return unresolved_location(location)