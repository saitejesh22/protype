"""
SQLAlchemy database models for RADAR-AI.
Stores structured incident intelligence, locations, audio metadata, and audit logs.
"""

from datetime import datetime
import json
from sqlalchemy import Column, Integer, String, Float, Boolean, Text, DateTime
from .database import Base

class Incident(Base):
    __tablename__ = "incidents"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    incident_type = Column(String(100), index=True, nullable=False)
    description = Column(Text, nullable=True)
    location = Column(String(255), index=True, nullable=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    location_confidence = Column(String(50), default="Medium")  # High, Medium, Low, Unresolved
    
    people_affected = Column(Integer, default=0)
    people_injured = Column(Integer, default=0)
    people_missing = Column(Integer, default=0)
    deaths = Column(Integer, default=0)
    
    resources_required = Column(Text, default="[]")  # JSON string list
    
    severity = Column(String(50), index=True, default="Medium")  # Critical, High, Medium, Low
    priority_score = Column(Integer, index=True, default=50)     # 0-100
    priority_level = Column(String(50), default="Medium")        # Critical, High, Medium, Low
    priority_factors = Column(Text, default="[]")                # JSON string list of explanations
    
    source = Column(String(100), default="Unknown Source")
    source_confidence = Column(Float, default=0.7)
    source_credibility = Column(String(50), default="Medium")    # High, Medium, Low, Unverified
    
    sos_detected = Column(Boolean, default=False, index=True)
    transcript = Column(Text, nullable=False)
    status = Column(String(50), default="New", index=True)       # New, Acknowledged, Dispatched, In Progress, Resolved, False / Unverified
    
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        resources = []
        factors = []
        try:
            resources = json.loads(self.resources_required) if self.resources_required else []
        except Exception:
            resources = [r.strip() for r in str(self.resources_required).split(",") if r.strip()]
            
        try:
            factors = json.loads(self.priority_factors) if self.priority_factors else []
        except Exception:
            factors = []

        return {
            "id": self.id,
            "incident_type": self.incident_type,
            "description": self.description,
            "location": self.location,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "location_confidence": self.location_confidence,
            "people_affected": self.people_affected,
            "people_injured": self.people_injured,
            "people_missing": self.people_missing,
            "deaths": self.deaths,
            "resources_required": resources,
            "severity": self.severity,
            "priority_score": self.priority_score,
            "priority_level": self.priority_level,
            "priority_factors": factors,
            "source": self.source,
            "source_confidence": self.source_confidence,
            "source_credibility": self.source_credibility,
            "sos_detected": self.sos_detected,
            "transcript": self.transcript,
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else datetime.utcnow().isoformat(),
            "updated_at": self.updated_at.isoformat() if self.updated_at else datetime.utcnow().isoformat()
        }


class EventLog(Base):
    __tablename__ = "event_logs"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    stage = Column(String(100), nullable=False)  # audio_detected, transcribed, classified, geocoded, stored, broadcast
    message = Column(Text, nullable=False)
    incident_id = Column(Integer, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)

    def to_dict(self):
        return {
            "id": self.id,
            "stage": self.stage,
            "message": self.message,
            "incident_id": self.incident_id,
            "timestamp": self.timestamp.isoformat() if self.timestamp else datetime.utcnow().isoformat()
        }
