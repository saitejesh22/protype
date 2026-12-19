# RADAR-AI — Real-Time Radio Emergency Intelligence Platform

> **AI-Powered Radio Detection, Analysis, Incident Classification & Emergency Intelligence System**

RADAR-AI continuously monitors live radio communications from connected transceivers (such as Baofeng BF-888S via USB sound cards or audio interfaces), enhances incoming audio, executes speech recognition, runs contextual AI incident classification, resolves geographic locations globally, calculates explainable priority scores (0-100), and broadcasts live intelligence to emergency dispatchers on a real-time command dashboard.

## Architecture
- **Audio Processing**: Live continuous monitoring, adaptive noise calibration, Voice Activity Detection (VAD), bandpass filtering (300-3400 Hz), squelch/transmission end phrase detection.
- **AI Intelligence**: Contextual multi-category classification, global geocoding, SOS detection, source credibility analyzer, explainable severity and priority scoring engines.
- **Backend & Database**: FastAPI / Express REST API, SQLite structured incident storage, full-duplex WebSocket real-time event broadcasting.
- **Tactical Dashboard**: Responsive React + Vite + Tailwind interface, interactive Leaflet world map with pulsed severity markers, audio oscilloscope & spectrum visualizer, live transcription ticker, explainable priority factors, and audit logs.

## Quick Start
```bash
# Python Backend
pip install -r requirements.txt
python -m uvicorn backend.main:app --reload

# Dashboard & Fullstack Server
npm install
npm run dev
```
Navigate to `http://localhost:3000`.
