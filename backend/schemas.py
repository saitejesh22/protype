"""
Pydantic schemas for RADAR-AI API validation and responses.
"""

from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel, Field

class IncidentBase(BaseModel):
    incident_type: str = Field(..., description="Classification category (e.g. Fire, Flood, Accident)")
    description: Optional[str] = Field(None, description="Detailed situation summary")
    location: str = Field(..., description="Extracted geographic location name or landmark")
    latitude: Optional[float] = Field(None, description="Resolved geographic latitude")
    longitude: Optional[float] = Field(None, description="Resolved geographic longitude")
    location_confidence: Optional[str] = Field("Medium", description="High, Medium, Low, Unresolved")
    people_affected: int = Field(0, description="Estimated number of affected persons")
    people_injured: int = Field(0, description="Number of injured individuals")
    people_missing: int = Field(0, description="Number of missing persons")
    deaths: int = Field(0, description="Confirmed fatalities")
    resources_required: List[str] = Field(default_factory=list, description="List of required emergency units")
    severity: str = Field("Medium", description="Critical, High, Medium, Low")
    priority_score: int = Field(50, ge=0, le=100, description="Computed priority score (0-100)")
    priority_level: str = Field("Medium", description="Critical, High, Medium, Low")
    priority_factors: List[str] = Field(default_factory=list, description="List of factors determining priority score")
    source: str = Field("Unknown Source", description="Originating callsign or operator")
    source_confidence: float = Field(0.7, ge=0.0, le=1.0)
    source_credibility: str = Field("Medium", description="High, Medium, Low, Unverified")
    sos_detected: bool = Field(False, description="Whether an SOS/Mayday emergency was triggered")
    transcript: str = Field(..., description="Full text transcript of radio communication")
    status: str = Field("New", description="New, Acknowledged, Dispatched, In Progress, Resolved, False / Unverified")

class IncidentCreate(IncidentBase):
    pass

class IncidentUpdate(BaseModel):
    status: Optional[str] = None
    description: Optional[str] = None
    people_affected: Optional[int] = None
    resources_required: Optional[List[str]] = None

class IncidentResponse(IncidentBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class StatsResponse(BaseModel):
    total: int
    critical: int
    high: int
    medium: int
    low: int
    active: int
    sos: int
    today: int
    by_type: dict
    by_severity: dict
    by_hour: dict

class SystemStatusResponse(BaseModel):
    audio_input: str
    ai_engine: str
    speech_recognition: str
    backend: str
    database: str
    websocket: str
    uptime_seconds: float
    active_listeners: int

class AudioStatusResponse(BaseModel):
    listening: bool
    device_name: str
    sample_rate: int
    noise_floor_db: float
    speech_threshold_db: float
    vad_active: bool
    buffer_seconds: float
