# RADAR-AI REST & WebSocket API Reference

## Base URL
- Local: `http://127.0.0.1:8000` or `http://localhost:3000`

## Endpoints

### 1. Incidents
- `GET /incidents`: List incidents with optional filters:
  - `severity`: `Critical` | `High` | `Medium` | `Low`
  - `status`: `New` | `Acknowledged` | `Dispatched` | `In Progress` | `Resolved`
  - `incident_type`: `Fire` | `Flood` | `Road Accident` | etc.
  - `sos`: `true` | `false`
  - `search`: String query
- `GET /incidents/{id}`: Get single incident by ID.
- `POST /incidents`: Create structured incident manually or via automated pipeline.
- `PUT /incidents/{id}`: Update incident status or operational notes.
- `DELETE /incidents/{id}`: Remove incident record.

### 2. Metrics & System
- `GET /stats`: Retrieve aggregated statistics (total, critical, high, active, sos, today, by_type, by_severity, by_hour).
- `GET /health`: Healthcheck verification.
- `GET /system/status`: Subsystem status for Audio Input, AI Engine, Speech Recognition, Backend, Database, WebSocket.
- `GET /audio/status`: Live listening status, current noise floor dB, speech threshold, buffer duration.

### 3. AI Radio Processing
- `POST /api/ai/analyze-radio`:
  - Body: `{"transcript": "Control, we have a fire near Eluru Main Bridge...", "source": "OP-007"}`
  - Returns: Structured incident object with complete explainable priority factors and coordinates.

### 4. WebSocket
- `ws://<host>/ws`: Real-time bidirectional streaming.
  - Receives: `NEW_INCIDENT`, `INCIDENT_UPDATED`, `INCIDENT_DELETED`, `AUDIO_ACTIVITY`.
