"""
FastAPI Backend Application for RADAR-AI.
Exposes REST endpoints, WebSocket streaming, and automated AI incident analysis pipeline.
"""

import os
import json
import time
from datetime import datetime, timedelta
from typing import List, Optional

from fastapi import FastAPI, Depends, HTTPException, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from .database import engine, Base, get_db
from .models import Incident, EventLog
from .schemas import (
    IncidentCreate, IncidentUpdate, IncidentResponse,
    StatsResponse, SystemStatusResponse, AudioStatusResponse
)
from .websocket_manager import manager

# Import AI pipeline engines
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from ai.language_processor import clean_radio_transcript
from ai.sos_detector import detect_sos
from ai.location_extractor import extract_location
from ai.incident_classifier import classify_incident
from ai.source_analyzer import analyze_source
from ai.severity_engine import evaluate_severity
from ai.priority_engine import calculate_priority

# Initialize database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="RADAR-AI Emergency Intelligence API",
    description="Automated AI-Powered Radio Detection, Incident Classification & Emergency Command Backend",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

APP_START_TIME = time.time()

# Seed default database if empty
def seed_initial_records():
    db = next(get_db())
    try:
        count = db.query(Incident).count()
        if count == 0:
            now = datetime.utcnow()
            sample_incidents = [
                Incident(
                    incident_type="Fire",
                    description="Major structural fire reported near bridge with multiple civilians trapped in perimeter.",
                    location="Eluru Main Bridge",
                    latitude=16.7107,
                    longitude=81.0952,
                    location_confidence="High",
                    people_affected=20,
                    people_injured=4,
                    people_missing=0,
                    deaths=0,
                    resources_required=json.dumps(["Fire Service", "Ambulance"]),
                    severity="Critical",
                    priority_score=95,
                    priority_level="Critical",
                    priority_factors=json.dumps([
                        "+50 Critical incident tier",
                        "+25 Mass casualty scale (20+ people affected)",
                        "+15 Rapid-escalation hazard (Fire)",
                        "+5 Multi-agency emergency resources required (Fire Service, Ambulance)"
                    ]),
                    source="OP-007",
                    source_confidence=0.95,
                    source_credibility="High",
                    sos_detected=True,
                    transcript="Control, we have a fire near the main bridge. Around twenty people are affected. We need fire service and ambulance immediately. Over.",
                    status="New",
                    created_at=now - timedelta(minutes=6)
                ),
                Incident(
                    incident_type="Flood",
                    description="Severe waterlogging and breach near the main river bridge causing stranded vehicles.",
                    location="Eluru Main Bridge",
                    latitude=16.7107,
                    longitude=81.0952,
                    location_confidence="High",
                    people_affected=10,
                    people_injured=1,
                    people_missing=0,
                    deaths=0,
                    resources_required=json.dumps(["Rescue Team", "Police Unit"]),
                    severity="High",
                    priority_score=75,
                    priority_level="High",
                    priority_factors=json.dumps([
                        "+35 High severity situation",
                        "+18 10+ people affected",
                        "+12 Structural / Disaster category (Flood)",
                        "+5 Multi-agency emergency resources required",
                        "+5 SOS / Mayday emergency confirmed"
                    ]),
                    source="OP-007",
                    source_confidence=0.95,
                    source_credibility="High",
                    sos_detected=True,
                    transcript="Control, flood water overflowing near Eluru Main Bridge. Ten people trapped in vehicles, requesting immediate rescue boats and police cordon. Over.",
                    status="New",
                    created_at=now - timedelta(minutes=24)
                ),
                Incident(
                    incident_type="VVIP Movement",
                    description="State dignitary convoy passing through Delhi central sector protocol corridor.",
                    location="Connaught Place",
                    latitude=28.6304,
                    longitude=77.2177,
                    location_confidence="High",
                    people_affected=0,
                    people_injured=0,
                    people_missing=0,
                    deaths=0,
                    resources_required=json.dumps(["Police Unit"]),
                    severity="High",
                    priority_score=68,
                    priority_level="High",
                    priority_factors=json.dumps([
                        "+35 High severity situation",
                        "+10 VVIP Security route coordination",
                        "+15 Protocol route clearance"
                    ]),
                    source="PCR-12",
                    source_confidence=0.92,
                    source_credibility="High",
                    sos_detected=False,
                    transcript="Base, this is PCR-12. VVIP convoy has entered Connaught Place outer circle. Route clear, all intersections secured. Over.",
                    status="In Progress",
                    created_at=now - timedelta(minutes=50)
                ),
                Incident(
                    incident_type="Chemical Incident",
                    description="Industrial ammonia pipeline leak detected near shipping terminal. Chemical hazard cordon active.",
                    location="London Bridge",
                    latitude=51.5079,
                    longitude=-0.0877,
                    location_confidence="High",
                    people_affected=15,
                    people_injured=3,
                    people_missing=0,
                    deaths=0,
                    resources_required=json.dumps(["Hazmat Unit", "Fire Service", "Ambulance"]),
                    severity="Critical",
                    priority_score=92,
                    priority_level="Critical",
                    priority_factors=json.dumps([
                        "+50 Critical incident tier",
                        "+18 10+ people affected",
                        "+15 Rapid-escalation hazard (Chemical Incident)",
                        "+5 Multi-agency emergency resources required",
                        "+4 Toxic vapor exposure"
                    ]),
                    source="HQ",
                    source_confidence=0.98,
                    source_credibility="High",
                    sos_detected=True,
                    transcript="Mayday Mayday, industrial tank leak near London Bridge terminal. Fumes spreading, fifteen people affected. Request hazmat unit and ambulances now! Over.",
                    status="Dispatched",
                    created_at=now - timedelta(hours=1, minutes=15)
                )
            ]
            for inc in sample_incidents:
                db.add(inc)
            db.commit()
    finally:
        db.close()

seed_initial_records()

# ----------------- REST ENDPOINTS -----------------

@app.get("/health")
@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "RADAR-AI", "timestamp": datetime.utcnow().isoformat()}

@app.get("/system/status", response_model=SystemStatusResponse)
def get_system_status():
    uptime = time.time() - APP_START_TIME
    return {
        "audio_input": "ONLINE",
        "ai_engine": "ONLINE",
        "speech_recognition": "ONLINE",
        "backend": "ONLINE",
        "database": "ONLINE",
        "websocket": "ONLINE",
        "uptime_seconds": round(uptime, 1),
        "active_listeners": len(manager.active_connections)
    }

@app.get("/audio/status", response_model=AudioStatusResponse)
def get_audio_status():
    return {
        "listening": True,
        "device_name": "Baofeng BF-888S / USB Audio Interface (Default Mic)",
        "sample_rate": 16000,
        "noise_floor_db": -54.2,
        "speech_threshold_db": -38.0,
        "vad_active": True,
        "buffer_seconds": 0.0
    }

@app.get("/stats", response_model=StatsResponse)
def get_stats(db: Session = Depends(get_db)):
    incidents = db.query(Incident).all()
    total = len(incidents)
    critical = sum(1 for i in incidents if i.severity == "Critical")
    high = sum(1 for i in incidents if i.severity == "High")
    medium = sum(1 for i in incidents if i.severity == "Medium")
    low = sum(1 for i in incidents if i.severity == "Low")
    active = sum(1 for i in incidents if i.status in ["New", "Acknowledged", "Dispatched", "In Progress"])
    sos = sum(1 for i in incidents if i.sos_detected)
    
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    today = sum(1 for i in incidents if i.created_at and i.created_at >= today_start)

    by_type = {}
    by_severity = {"Critical": critical, "High": high, "Medium": medium, "Low": low}
    by_hour = {}

    for inc in incidents:
        by_type[inc.incident_type] = by_type.get(inc.incident_type, 0) + 1
        if inc.created_at:
            h_key = inc.created_at.strftime("%H:00")
            by_hour[h_key] = by_hour.get(h_key, 0) + 1

    return {
        "total": total,
        "critical": critical,
        "high": high,
        "medium": medium,
        "low": low,
        "active": active,
        "sos": sos,
        "today": today,
        "by_type": by_type,
        "by_severity": by_severity,
        "by_hour": by_hour
    }

@app.get("/incidents")
def list_incidents(
    severity: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    incident_type: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    sos: Optional[bool] = Query(None),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db)
):
    query = db.query(Incident)
    
    if severity and severity != "All":
        query = query.filter(Incident.severity == severity)
    if status and status != "All":
        query = query.filter(Incident.status == status)
    if incident_type and incident_type != "All":
        query = query.filter(Incident.incident_type == incident_type)
    if sos is not None:
        query = query.filter(Incident.sos_detected == sos)
    if search:
        s = f"%{search}%"
        query = query.filter(
            (Incident.location.ilike(s)) |
            (Incident.incident_type.ilike(s)) |
            (Incident.transcript.ilike(s)) |
            (Incident.source.ilike(s)) |
            (Incident.description.ilike(s))
        )

    # Sort descending by priority_score and created_at
    query = query.order_by(Incident.priority_score.desc(), Incident.created_at.desc())
    items = query.offset(offset).limit(limit).all()
    return [i.to_dict() for i in items]

@app.get("/incidents/{incident_id}")
def get_incident(incident_id: int, db: Session = Depends(get_db)):
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    return inc.to_dict()

@app.post("/incidents", status_code=201)
async def create_incident(payload: IncidentCreate, db: Session = Depends(get_db)):
    inc = Incident(
        incident_type=payload.incident_type,
        description=payload.description,
        location=payload.location,
        latitude=payload.latitude,
        longitude=payload.longitude,
        location_confidence=payload.location_confidence,
        people_affected=payload.people_affected,
        people_injured=payload.people_injured,
        people_missing=payload.people_missing,
        deaths=payload.deaths,
        resources_required=json.dumps(payload.resources_required),
        severity=payload.severity,
        priority_score=payload.priority_score,
        priority_level=payload.priority_level,
        priority_factors=json.dumps(payload.priority_factors),
        source=payload.source,
        source_confidence=payload.source_confidence,
        source_credibility=payload.source_credibility,
        sos_detected=payload.sos_detected,
        transcript=payload.transcript,
        status=payload.status,
        created_at=datetime.utcnow()
    )
    db.add(inc)
    db.commit()
    db.refresh(inc)

    # Broadcast via WebSocket
    inc_dict = inc.to_dict()
    await manager.broadcast({
        "type": "NEW_INCIDENT",
        "incident": inc_dict,
        "timestamp": datetime.utcnow().isoformat()
    })

    return inc_dict

@app.put("/incidents/{incident_id}")
async def update_incident(incident_id: int, payload: IncidentUpdate, db: Session = Depends(get_db)):
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
        
    if payload.status is not None:
        inc.status = payload.status
    if payload.description is not None:
        inc.description = payload.description
    if payload.people_affected is not None:
        inc.people_affected = payload.people_affected
    if payload.resources_required is not None:
        inc.resources_required = json.dumps(payload.resources_required)
        
    inc.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(inc)

    inc_dict = inc.to_dict()
    await manager.broadcast({
        "type": "INCIDENT_UPDATED",
        "incident": inc_dict,
        "timestamp": datetime.utcnow().isoformat()
    })
    return inc_dict

@app.delete("/incidents/{incident_id}")
async def delete_incident(incident_id: int, db: Session = Depends(get_db)):
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    db.delete(inc)
    db.commit()
    await manager.broadcast({
        "type": "INCIDENT_DELETED",
        "incident_id": incident_id,
        "timestamp": datetime.utcnow().isoformat()
    })
    return {"status": "deleted", "id": incident_id}

@app.post("/api/ai/analyze-radio")
async def analyze_radio_transmission(payload: dict, db: Session = Depends(get_db)):
    """
    Core intelligence pipeline:
    Transcript -> Language processor -> SOS detector -> Classifier -> Location Geocoder ->
    Source Credibility -> Severity Engine -> Priority Engine -> DB Insert -> WebSocket Broadcast.
    """
    raw_text = payload.get("transcript", "").strip()
    if not raw_text:
        raise HTTPException(status_code=400, detail="Transcript is required")

    explicit_source = payload.get("source")

    # Step 1: Clean & normalize
    lang_info = clean_radio_transcript(raw_text)
    source_callsign = explicit_source or lang_info["callsign"]

    # Step 2: SOS Detection
    is_sos, sos_reason, sos_conf = detect_sos(raw_text)

    # Step 3: Incident Classification & Resources
    classification = classify_incident(raw_text)
    incident_type = classification["incident_type"]
    resources = classification["resources_required"]

    # Step 4: Location Intelligence
    location_data = extract_location(raw_text)
    
    # Step 5: Casualties
    people_affected = payload.get("people_affected", lang_info["preliminary_affected"])
    people_injured = payload.get("people_injured", 0)
    deaths = payload.get("deaths", 0)

    # Step 6: Source Credibility
    source_data = analyze_source(source_callsign, raw_text)

    # Step 7: Severity Engine
    has_fire = "Fire" in incident_type or "Explosion" in incident_type
    severity_data = evaluate_severity(
        incident_type=incident_type,
        people_affected=people_affected,
        people_injured=people_injured,
        deaths=deaths,
        sos_detected=is_sos,
        has_fire_or_explosion=has_fire
    )
    severity = severity_data["severity"]

    # Step 8: Priority Scoring Engine
    priority_data = calculate_priority(
        severity=severity,
        incident_type=incident_type,
        people_affected=people_affected,
        resources_required=resources,
        sos_detected=is_sos,
        deaths=deaths,
        people_injured=people_injured
    )

    # Step 9: Save to Database
    description = f"{incident_type} reported at {location_data['location_name']}. {people_affected} affected. Resources: {', '.join(resources) if resources else 'None requested'}."
    
    new_inc = Incident(
        incident_type=incident_type,
        description=description,
        location=location_data["location_name"],
        latitude=location_data["latitude"],
        longitude=location_data["longitude"],
        location_confidence=location_data["location_confidence"],
        people_affected=people_affected,
        people_injured=people_injured,
        people_missing=0,
        deaths=deaths,
        resources_required=json.dumps(resources),
        severity=severity,
        priority_score=priority_data["priority_score"],
        priority_level=priority_data["priority_level"],
        priority_factors=json.dumps(priority_data["priority_factors"]),
        source=source_data["source"],
        source_confidence=source_data["source_confidence"],
        source_credibility=source_data["source_credibility"],
        sos_detected=is_sos,
        transcript=raw_text,
        status="New",
        created_at=datetime.utcnow()
    )
    db.add(new_inc)
    db.commit()
    db.refresh(new_inc)

    inc_dict = new_inc.to_dict()

    # Step 10: Broadcast via WebSocket
    await manager.broadcast({
        "type": "NEW_INCIDENT",
        "incident": inc_dict,
        "ai_analysis": {
            "sos_reason": sos_reason,
            "source_reasoning": source_data["reasoning"],
            "severity_factors": severity_data["severity_factors"]
        },
        "timestamp": datetime.utcnow().isoformat()
    })

    return inc_dict

# ----------------- WEBSOCKET ENDPOINT -----------------

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            # Handle incoming ping or client audio state
            try:
                msg = json.loads(data)
                if msg.get("type") == "PING":
                    await websocket.send_json({"type": "PONG", "timestamp": datetime.utcnow().isoformat()})
                elif msg.get("type") == "VAD_SPEECH_ACTIVITY":
                    # Broadcast active speech event to other monitoring operators
                    await manager.broadcast({
                        "type": "AUDIO_ACTIVITY",
                        "status": "DETECTED",
                        "energy_db": msg.get("energy_db", -30.0),
                        "timestamp": datetime.utcnow().isoformat()
                    })
            except Exception:
                pass
    except WebSocketDisconnect:
        manager.disconnect(websocket)
