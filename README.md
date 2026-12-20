# RADAR-AI

**Real-Time AI-Powered Radio Detection, Analysis, Incident Classification & Emergency Intelligence Platform**

RADAR-AI turns live emergency radio transmissions into structured, geocoded, prioritized, and department-ready incident reports in real time. Built for dispatchers, emergency operations centers (EOCs), and disaster response teams, it listens continuously to voice traffic, transcribes calls verbatim, extracts exact casualty counts and locations, translates messages across languages, assigns explainable priority scores, routes reports to the right agencies, and tracks every response stage on a live tactical dashboard.

---

## Table of Contents

- [Problem & Solution](#problem--solution)
- [Core Features](#core-features)
- [End-to-End Processing Pipeline](#end-to-end-processing-pipeline)
- [Tech Stack](#tech-stack)
- [Multilingual Support](#multilingual-support)
- [Operator Login (Demo Mode)](#operator-login-demo-mode)
- [API & WebSocket Reference](#api--websocket-reference)
- [Project Structure](#project-structure)
- [Environment Setup](#environment-setup)
- [Quick Start](#quick-start)
- [Clean Source Code Export](#clean-source-code-export)
- [Troubleshooting & Notes](#troubleshooting--notes)

---

## Problem & Solution

During emergencies, critical information arrives over noisy, fast-paced radio channels. Operators often have to listen manually, decipher clipped phrases, count casualties, locate landmarks, determine severity, notify multiple departments, and track follow-ups—all under extreme time pressure.

**RADAR-AI** automates this pipeline end to end:

1. **Captures** live microphone/radio audio with pre-roll buffering so opening words are never clipped.
2. **Transcribes** spoken calls verbatim using speech-to-text models and smart radio transcript normalization.
3. **Extracts** structured incident metadata—category, exact casualty counts, SOS distress markers, landmarks, and coordinates.
4. **Translates** transcripts into English, Telugu, and Hindi while preserving call signs, names, numbers, and instructions.
5. **Prioritizes** incidents using an explainable 0–100 scoring model and maps them onto interactive Street, Satellite, and Tactical Dark layers.
6. **Coordinates** emergency agencies automatically with built-in department assignment and a visual response progress tracker.

---

## Core Features

### Live Audio Capture & Verbatim Transcription
- Continuous browser-based **Voice Activity Detection (VAD)** with a **1.2-second pre-roll 16 kHz PCM WAV ring buffer** so initial words (`"Mayday"`, call signs, sector IDs) are preserved.
- Instant call finalization on standard radio closing cues (`"over"`, `"out"`, `"roger"`, `"copy that"`) or a **1.8-second natural silence timeout**.
- Audio payload forwarding (`audioBase64`, `audioMimeType`) to the backend for **verbatim transcription** via `gemini-3.5-transcribe` (`v1beta` client).
- Context-aware **radio transcript normalizer** (`src/utils/transcriptNormalizer.ts`) that fixes genuine numeric homophones (e.g., `"to people injured"` → `"2 people injured"`, `"sector to"` → `"sector 2"`) without corrupting natural English grammar (e.g., `"report to officers"`, `"bus to Eluru"`, `"damage to buildings"` stay intact).

### Accurate Incident Extraction & Priority Scoring
- Deterministic regex extractors combined with `gemini-3.5-flash-lite` structured extraction for **affected**, **injured**, **missing/trapped**, and **fatalities** counts (zero arbitrary percentage heuristics).
- Automatic **SOS / distress signal detection** (`Mayday`, `SOS`, emergency keywords) with severity escalation.
- **Explainable 0–100 Priority Engine** surfacing clear contributing factors so operators understand why an incident is ranked Critical, High, Medium, or Low.

### Interactive Tactical Mapping & Auto-Focus
- Built with **Leaflet** offering three live base layers:
  - **Street** (OpenStreetMap)
  - **Satellite** (Esri World Imagery)
  - **Tactical Dark** (CARTO Dark)
- Multi-stage regional and global geocoding via **Nominatim** and **Photon (Komoot)** with confidence indicators.
- **Auto-focus map tracking**: Newly received or transmitted incidents with resolved coordinates automatically pan/zoom (`15` for High confidence, `13` otherwise) and open their popup without blocking the dashboard with a modal.

### Automated Multi-Department Reporting & Progress Workflow
- Automatically routes incidents to the appropriate emergency and civic agencies:
  - Fire & Rescue
  - Emergency Medical Services (EMS)
  - Police
  - Traffic Patrol
  - NDRF / SDRF
  - Hazmat Response
  - Railway Safety & RPF
  - Aviation & Air Rescue
  - Electricity & Power Utility Board
  - Municipal & Public Works
  - Forest & Wildlife
  - District Emergency Operations Center (DEOC)
- **5-Stage Incident Lifecycle Stepper**: `New → Acknowledged → Dispatched → In Progress → Resolved`.
- **3-Step Department Progress Bar** with one-click Acknowledge/Dispatch actions and the ability to attach additional departments to any incident.
- Chronological **"How Response Is Progressing"** audit timeline tracking creation, agency acknowledgements, dispatches, and status updates.
- Real-time KPI summary cards, status pill counts, active status banners, and incident card progress indicators.

### Analytics, Event Log & Simulation
- Dedicated **Analytics** view summarizing severity distributions, categories, and operational metrics.
- Live **Event Log** recording system connections, audio detections, extractions, and dispatch updates.
- Built-in **radio simulation endpoint** (`POST /api/radio/simulate`) and manual transcript input for rapid testing without a physical radio receiver.

### Operator Workspace Extras
- **Multilingual UI & Transcript Translation** (English, Telugu, Hindi).
- **Local Demo Operator Login & Registration** so teams can immediately explore role-based workflow styling without external identity setup.
- **One-click Clean Source ZIP Export** via `GET /api/export-source` (excludes build artifacts, caches, backups, and secrets).

---

## End-to-End Processing Pipeline

```text
Live Radio / Microphone Audio (or Simulated / Manual Transcript)
        │
        ▼
Pre-Roll Ring Buffer (1.2s, 16 kHz PCM WAV) + VAD + Closing-Cue Detection
        │
        ▼
Backend Analysis Pipeline (POST /api/ai/analyze-radio)
   ├── 1. Verbatim Audio Transcription (gemini-3.5-transcribe, v1beta)
   ├── 2. Grammar-Safe Radio Normalization (transcriptNormalizer.ts)
   ├── 3. Structured Extraction & Exact Casualty Parsing (gemini-3.5-flash-lite + regex)
   ├── 4. Multilingual Translation → { english, telugu, hindi }
   ├── 5. SOS Detection & Explainable 0–100 Priority Scoring
   ├── 6. Geocoding & Confidence Estimation (Nominatim / Photon + companion extractor)
   └── 7. Automated Department Routing & Initial Progress Timeline
        │
        ▼
Persistence (data/incidents.json) + WebSocket Broadcast (/ws)
        │
        ▼
Live Dashboard: KPIs · Incident Feed · Auto-Focus Leaflet Map · Detail Modal · Analytics · Event Log
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, Lucide Icons, Motion |
| **Mapping & Geocoding** | Leaflet 1.9, OpenStreetMap, Esri World Imagery, CARTO Dark, Nominatim, Photon (Komoot) |
| **Audio & Speech** | Web Audio API (`ScriptProcessorNode` + muted `GainNode`, 16 kHz PCM WAV ring buffer), Web Speech API, VAD, `gemini-3.5-transcribe` |
| **AI & NLP** | `@google/genai` (`gemini-3.5-transcribe` for verbatim speech-to-text, `gemini-3.5-flash-lite` for extraction & translation), deterministic regex parsers |
| **Backend & Real-Time** | Node.js, Express 4, WebSockets (`ws`), `tsx`, `esbuild`, JSON persistence (`data/incidents.json`) |
| **Companion Python Modules** | Python 3, FastAPI & SQLite companion backend (`backend/`), modular AI classifiers (`ai/`), audio signal utilities (`audio/`) |

---

## Multilingual Support

- Supported languages: **English (`en`)**, **Telugu (`te`)**, and **Hindi (`hi`)**.
- UI language switching is managed globally via `src/utils/LanguageContext.tsx` and reflected across the top bar, KPIs, filters, live audio panel, incident detail modal, analytics, and event log.
- Server-side `translateIncidentTranscript` uses `gemini-3.5-flash-lite` to return structured `{ english, telugu, hindi }` translations while preserving call signs, names, locations, numbers, and actionable instructions.

---

## Operator Login (Demo Mode)

RADAR-AI includes a lightweight local operator authentication screen (`src/components/Login.tsx`) for demo and workshop use:

- Accounts are stored client-side in `localStorage` under the key `radar_demo_accounts` (operators can also register new local accounts).
- **Default Demo Credentials**:
  - **Username**: `operator`
  - **Password**: `Radar@2026`

> Note: This login screen is intended for local demonstration and session UX rather than production identity management.

---

## API & WebSocket Reference

### REST Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` & `/api/health` | Service health check |
| `GET` | `/system/status` | Runtime and subsystem status |
| `GET` | `/audio/status` | Live audio pipeline readiness status |
| `GET` | `/api/events` | Recent system and dispatch event logs |
| `GET` | `/stats` | Aggregated KPI and incident statistics |
| `GET` | `/incidents` | List all recorded incidents |
| `GET` | `/incidents/:id` | Retrieve a single incident by ID |
| `POST` | `/incidents` | Create a new incident record |
| `PUT` | `/incidents/:id` | Update incident status/details and append timeline entries |
| `DELETE` | `/incidents/:id` | Delete an incident record |
| `POST` | `/incidents/:id/departments` | Attach extra departments or mark agencies `Acknowledged` / `Dispatched` (auto-promotes status and logs timestamps) |
| `POST` | `/api/ai/analyze-radio` | Full audio/transcript transcription, extraction, translation, geocoding, scoring, and routing pipeline |
| `POST` | `/api/radio/simulate` | Generate and process a simulated emergency radio call |
| `GET` | `/api/export-source` | Stream a clean `radar-ai-source.zip` archive of the repository |

### WebSocket Stream

Connect to `ws://<host>/ws` (or `wss://` over HTTPS). Broadcast event types:

- `SYSTEM_CONNECTED` — Initial handshake confirmation
- `NEW_INCIDENT` — Newly analyzed/created incident
- `INCIDENT_UPDATED` — Status, details, department, or timeline update
- `INCIDENT_DELETED` — Incident removal
- `EVENT_LOG` — Real-time operational audit log entry
- `AUDIO_ACTIVITY` — Live audio capture activity signal
- `PING` / `PONG` — Connection keep-alive

---

## Project Structure

```text
.
├── ai/                        # Companion Python AI classifiers & extractors
│   ├── incident_classifier.py
│   ├── language_processor.py
│   ├── location_extractor.py
│   ├── priority_engine.py
│   ├── severity_engine.py
│   ├── sos_detector.py
│   └── source_analyzer.py
├── audio/                     # Companion Python audio processing utilities
│   ├── audio_detector.py
│   ├── audio_processor.py
│   ├── noise_reduction.py
│   └── speech_pipeline.py
├── backend/                   # Optional companion FastAPI + SQLite backend
│   ├── database.py
│   ├── main.py
│   ├── models.py
│   ├── schemas.py
│   └── websocket_manager.py
├── data/
│   └── incidents.json         # Active Express server incident store
├── docs/
│   ├── api.md
│   ├── architecture.md
│   └── setup.md
├── public/
│   └── assets/
├── src/
│   ├── components/
│   │   ├── AnalyticsView.tsx
│   │   ├── EventLogPanel.tsx
│   │   ├── FiltersAndSearch.tsx
│   │   ├── IncidentDetailModal.tsx
│   │   ├── IncidentFeed.tsx
│   │   ├── IncidentMap.tsx
│   │   ├── KpiMetrics.tsx
│   │   ├── LiveAudioPanel.tsx
│   │   ├── Login.tsx
│   │   └── TopStatusBar.tsx
│   ├── services/
│   │   ├── api.ts             # REST & WebSocket client
│   │   └── audioDetector.ts   # Pre-roll WAV ring buffer, VAD & closing-cue engine
│   ├── utils/
│   │   ├── LanguageContext.tsx
│   │   └── transcriptNormalizer.ts
│   ├── App.tsx
│   ├── index.css
│   ├── main.tsx
│   └── types.ts
├── .env.example               # Environment variable template (no secrets)
├── .gitignore
├── index.html
├── package.json
├── requirements.txt
├── server.ts                  # Express + WebSocket + Vite + Gemini pipeline server
├── tsconfig.json
└── vite.config.ts
```

---

## Environment Setup

Copy `.env.example` to `.env` and supply your API key:

```bash
cp .env.example .env
```

Required environment variable:

| Variable | Description |
| :--- | :--- |
| `GEMINI_API_KEY` | Server-side API key used by `server.ts` for verbatim transcription (`gemini-3.5-transcribe`), structured extraction, and multilingual translation (`gemini-3.5-flash-lite`). |

> Never commit `.env` files or API keys to version control. `.env*` (except `.env.example`), backup files, logs, caches, and generated archives are excluded via `.gitignore`.

---

## Quick Start

### 1. Run the Full-Stack App (Recommended)

```bash
# Install Node dependencies
npm install

# Start the Express + WebSocket + Vite development server on port 3000
npm run dev
```

Open `http://localhost:3000`, sign in with **`operator` / `Radar@2026`** (or register a local account), and start monitoring or simulating radio traffic.

### 2. Production Build & Start

```bash
# Build frontend assets and bundle server.ts -> dist/server.cjs
npm run build

# Run the production server
npm start
```

### 3. Type Check

```bash
npm run lint
```

### 4. Companion Python Modules (Optional)

The active full-stack server runs on Node.js (`server.ts`) and uses `data/incidents.json` for persistence. If you want to explore or run the companion Python FastAPI/SQLite modules in `backend/`, `ai/`, and `audio/`:

```bash
pip install -r requirements.txt
```

> Note: Python automatically creates `__pycache__/` bytecode folders during execution; these are ignored by `.gitignore`.

---

## Clean Source Code Export

You can download a clean archive of the project source code at any time while the server is running:

```bash
curl -L http://localhost:3000/api/export-source -o radar-ai-source.zip
```

The endpoint builds a fresh archive in a temporary directory and automatically excludes `node_modules`, `dist`, `build`, `coverage`, `.git`, `__pycache__`, `*.pyc`, `*.zip`, backup files, logs, `.DS_Store`, and all `.env*` files except `.env.example`.

---

## Troubleshooting & Notes

- **Microphone & Speech Recognition**: For the best live audio experience, use **Chrome** or **Edge** on `localhost` or HTTPS and grant microphone permissions when prompted.
- **Map Provider**: Uses Leaflet with OpenStreetMap, Esri World Imagery, and CARTO Dark tiles plus Nominatim/Photon geocoding—no Google Maps API key is required.
- **Repository Hygiene**: Temporary backups, patch scripts, and log artifacts are ignored by `.gitignore` to keep GitHub pushes clean.
