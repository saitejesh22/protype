import express from "express";
import http from "http";
import path from "path";
import fs from "fs";
import os from "os";
import { execFile } from "child_process";
import { WebSocketServer, WebSocket } from "ws";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import dotenv from "dotenv";
import { normalizeRadioTranscript } from "./src/utils/transcriptNormalizer";

dotenv.config();

const app = express();
const server = http.createServer(app);
const PORT = 3000;
const HOST = "0.0.0.0";
const START_TIME = Date.now();

app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ extended: true, limit: "25mb" }));

// Initialize Gemini Clients (server-side only)
let aiClient: GoogleGenAI | null = null;
let audioAiClient: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  try {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    audioAiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: "v1beta",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  } catch (err) {
    console.error("Gemini initialization error:", err);
  }
}

// ----------------- IN-MEMORY / JSON STORE -----------------
export interface DepartmentReport {
  id: string;
  department: string;
  status: "Reported" | "Acknowledged" | "Dispatched" | string;
  reported_at: string;
  acknowledged_at?: string;
  dispatched_at?: string;
  channel: string;
  summary: string;
}

export interface ProgressTimelineEntry {
  stage: string;
  label: string;
  detail: string;
  timestamp: string;
}

export interface IncidentData {
  id: number;
  incident_type: string;
  description: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  location_confidence: string;
  people_affected: number;
  people_injured: number;
  people_missing: number;
  deaths: number;
  resources_required: string[];
  department_reports?: DepartmentReport[];
  progress_timeline?: ProgressTimelineEntry[];
  severity: string;
  priority_score: number;
  priority_level: string;
  priority_factors: string[];
  source: string;
  source_confidence: number;
  source_credibility: string;
  sos_detected: boolean;
  transcript: string;
  transcript_verified?: boolean;
  translations?: {
    english: string;
    telugu: string;
    hindi: string;
  };
  status: string;
  created_at: string;
  updated_at: string;
}

export interface EventLogItem {
  id: number;
  stage: string;
  message: string;
  incident_id?: number;
  timestamp: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "incidents.json");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

let nextIncidentId = 1;
let nextEventId = 1;
let incidents: IncidentData[] = [];
let eventLogs: EventLogItem[] = [];

// Seed initial database
function initializeDatabase() {
  const now = new Date();
  const sampleData: IncidentData[] = [
    {
      id: 1,
      incident_type: "Fire",
      description: "Major structural fire reported near bridge with multiple civilians trapped in perimeter.",
      location: "Eluru Main Bridge",
      latitude: 16.7107,
      longitude: 81.0952,
      location_confidence: "High",
      people_affected: 20,
      people_injured: 4,
      people_missing: 0,
      deaths: 0,
      resources_required: ["Fire Service", "Ambulance"],
      severity: "Critical",
      priority_score: 95,
      priority_level: "Critical",
      priority_factors: [
        "+50 Critical incident tier",
        "+25 Mass casualty scale (20+ people affected)",
        "+15 Rapid-escalation hazard (Fire)",
        "+5 Multi-agency emergency resources required (Fire Service, Ambulance)"
      ],
      source: "OP-007",
      source_confidence: 0.95,
      source_credibility: "High",
      sos_detected: true,
      transcript: "Control, we have a fire near the main bridge. Around twenty people are affected. We need fire service and ambulance immediately. Over.",
      status: "New",
      created_at: new Date(now.getTime() - 6 * 60000).toISOString(),
      updated_at: new Date(now.getTime() - 6 * 60000).toISOString()
    },
    {
      id: 2,
      incident_type: "Flood",
      description: "Severe waterlogging and breach near the main river bridge causing stranded vehicles.",
      location: "Eluru Main Bridge",
      latitude: 16.7107,
      longitude: 81.0952,
      location_confidence: "High",
      people_affected: 10,
      people_injured: 1,
      people_missing: 0,
      deaths: 0,
      resources_required: ["Rescue Team", "Police Unit"],
      severity: "High",
      priority_score: 75,
      priority_level: "High",
      priority_factors: [
        "+35 High severity situation",
        "+18 10+ people affected",
        "+12 Structural / Disaster category (Flood)",
        "+5 Multi-agency emergency resources required",
        "+5 SOS / Mayday emergency confirmed"
      ],
      source: "OP-007",
      source_confidence: 0.95,
      source_credibility: "High",
      sos_detected: true,
      transcript: "Control, flood water overflowing near Eluru Main Bridge. Ten people trapped in vehicles, requesting immediate rescue boats and police cordon. Over.",
      status: "New",
      created_at: new Date(now.getTime() - 24 * 60000).toISOString(),
      updated_at: new Date(now.getTime() - 24 * 60000).toISOString()
    },
    {
      id: 3,
      incident_type: "VVIP Movement",
      description: "State dignitary convoy passing through Delhi central sector protocol corridor.",
      location: "Connaught Place, New Delhi",
      latitude: 28.6304,
      longitude: 77.2177,
      location_confidence: "High",
      people_affected: 0,
      people_injured: 0,
      people_missing: 0,
      deaths: 0,
      resources_required: ["Police Unit"],
      severity: "High",
      priority_score: 68,
      priority_level: "High",
      priority_factors: [
        "+35 High severity situation",
        "+10 VVIP Security route coordination",
        "+15 Protocol route clearance"
      ],
      source: "PCR-12",
      source_confidence: 0.92,
      source_credibility: "High",
      sos_detected: false,
      transcript: "Base, this is PCR-12. VVIP convoy has entered Connaught Place outer circle. Route clear, all intersections secured. Over.",
      status: "In Progress",
      created_at: new Date(now.getTime() - 50 * 60000).toISOString(),
      updated_at: new Date(now.getTime() - 50 * 60000).toISOString()
    },
    {
      id: 4,
      incident_type: "Chemical Incident",
      description: "Industrial ammonia pipeline leak detected near shipping terminal. Chemical hazard cordon active.",
      location: "London Bridge",
      latitude: 51.5079,
      longitude: -0.0877,
      location_confidence: "High",
      people_affected: 15,
      people_injured: 3,
      people_missing: 0,
      deaths: 0,
      resources_required: ["Hazmat Unit", "Fire Service", "Ambulance"],
      severity: "Critical",
      priority_score: 92,
      priority_level: "Critical",
      priority_factors: [
        "+50 Critical incident tier",
        "+18 10+ people affected",
        "+15 Rapid-escalation hazard (Chemical Incident)",
        "+5 Multi-agency emergency resources required",
        "+4 Toxic vapor exposure"
      ],
      source: "HQ",
      source_confidence: 0.98,
      source_credibility: "High",
      sos_detected: true,
      transcript: "Mayday Mayday, industrial tank leak near London Bridge terminal. Fumes spreading, fifteen people affected. Request hazmat unit and ambulances now! Over.",
      status: "Dispatched",
      created_at: new Date(now.getTime() - 75 * 60000).toISOString(),
      updated_at: new Date(now.getTime() - 75 * 60000).toISOString()
    }
  ];

  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, "utf-8");
      incidents = JSON.parse(raw);
    } catch {
      incidents = sampleData;
    }
  } else {
    incidents = sampleData;
    fs.writeFileSync(DB_FILE, JSON.stringify(incidents, null, 2));
  }

  // Ensure every incident has related department reports and progress timeline populated
  for (const inc of incidents) {
    const ts = inc.created_at || now.toISOString();
    if (!Array.isArray(inc.department_reports) || inc.department_reports.length === 0) {
      inc.department_reports = buildDepartmentReports({
        incidentType: inc.incident_type,
        transcript: inc.transcript,
        locationName: inc.location,
        resources: inc.resources_required || [],
        peopleAffected: inc.people_affected || 0,
        peopleInjured: inc.people_injured || 0,
        peopleMissing: inc.people_missing || 0,
        deaths: inc.deaths || 0,
        severity: inc.severity || "Medium",
        isSos: Boolean(inc.sos_detected),
        now: ts
      });
    }
    if (!Array.isArray(inc.progress_timeline) || inc.progress_timeline.length === 0) {
      const timeline: ProgressTimelineEntry[] = [
        {
          stage: "Captured",
          label: "Radio Call Captured",
          detail: `Received from ${inc.source} and transcribed.`,
          timestamp: ts
        },
        {
          stage: "Classified",
          label: `Classified as ${inc.incident_type}`,
          detail: `Priority ${inc.priority_score} (${inc.severity}) at ${inc.location}.`,
          timestamp: ts
        },
        {
          stage: "Reported",
          label: `Reported to ${inc.department_reports.length} Department(s)`,
          detail: inc.department_reports.map((d) => d.department).join(", "),
          timestamp: ts
        }
      ];
      if (inc.status && inc.status !== "New") {
        timeline.push({
          stage: inc.status,
          label: `Status: ${inc.status}`,
          detail: `Response progressed to ${inc.status}.`,
          timestamp: inc.updated_at || ts
        });
      }
      inc.progress_timeline = timeline;
    }
  }

  nextIncidentId = Math.max(...incidents.map((i) => i.id), 0) + 1;

  // Add initial event logs
  eventLogs = [
    { id: nextEventId++, stage: "SYSTEM_BOOT", message: "RADAR-AI Emergency Intelligence System initialized.", timestamp: new Date(now.getTime() - 80 * 60000).toISOString() },
    { id: nextEventId++, stage: "AUDIO_LISTENER", message: "Baofeng radio continuous audio detector calibrated (Noise floor: -54.2 dB).", timestamp: new Date(now.getTime() - 78 * 60000).toISOString() },
    { id: nextEventId++, stage: "INCIDENT_CLASSIFIED", message: "Incident #1 classified as FIRE at Eluru Main Bridge [Priority 95].", incident_id: 1, timestamp: new Date(now.getTime() - 6 * 60000).toISOString() },
    { id: nextEventId++, stage: "WEBSOCKET_BROADCAST", message: "Live intelligence pushed to command dashboard clients.", incident_id: 1, timestamp: new Date(now.getTime() - 6 * 60000).toISOString() }
  ];
}

initializeDatabase();

function saveIncidentsToFile() {
  fs.promises
    .writeFile(DB_FILE, JSON.stringify(incidents, null, 2))
    .catch((err) => console.error("Failed to save incidents:", err));
}

// ----------------- WEBSOCKET SERVER -----------------
const wss = new WebSocketServer({ noServer: true });
const wsClients = new Set<WebSocket>();

server.on("upgrade", (request, socket, head) => {
  const pathname = request.url ? request.url.split("?")[0] : "/";
  if (pathname === "/ws") {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit("connection", ws, request);
    });
  }
});

wss.on("connection", (ws) => {
  wsClients.add(ws);

  ws.send(JSON.stringify({
    type: "SYSTEM_CONNECTED",
    message: "Connected to RADAR-AI live intelligence stream",
    clients_count: wsClients.size,
    timestamp: new Date().toISOString()
  }));

  ws.on("message", (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      if (msg.type === "PING") {
        ws.send(JSON.stringify({ type: "PONG", timestamp: new Date().toISOString() }));
      } else if (msg.type === "VAD_SPEECH_ACTIVITY") {
        broadcastToClients({
          type: "AUDIO_ACTIVITY",
          status: "DETECTED",
          energy_db: msg.energy_db || -30.0,
          timestamp: new Date().toISOString()
        });
      }
    } catch {
      // ignore
    }
  });

  ws.on("close", () => {
    wsClients.delete(ws);
  });
});

function broadcastToClients(data: any) {
  const json = JSON.stringify(data);
  for (const client of wsClients) {
    if (client.readyState === WebSocket.OPEN) {
      try {
        client.send(json);
      } catch {
        wsClients.delete(client);
      }
    }
  }
}

function logSystemEvent(stage: string, message: string, incidentId?: number) {
  const item: EventLogItem = {
    id: nextEventId++,
    stage,
    message,
    incident_id: incidentId,
    timestamp: new Date().toISOString()
  };
  eventLogs.unshift(item);
  if (eventLogs.length > 200) eventLogs.pop();
  broadcastToClients({ type: "EVENT_LOG", event: item });
}

function buildDepartmentReports(params: {
  incidentType: string;
  transcript: string;
  locationName: string;
  resources: string[];
  peopleAffected: number;
  peopleInjured: number;
  peopleMissing: number;
  deaths: number;
  severity: string;
  isSos: boolean;
  aiDepartments?: string[];
  now: string;
}): DepartmentReport[] {
  const {
    incidentType,
    transcript,
    locationName,
    resources,
    peopleAffected,
    peopleInjured,
    peopleMissing,
    deaths,
    severity,
    isSos,
    aiDepartments = [],
    now
  } = params;

  const lower = (transcript || "").toLowerCase();
  const typeLower = (incidentType || "").toLowerCase();
  const depts = new Set<string>();

  // 1. Map incident category & resource requirements to authoritative emergency departments
  if (
    resources.includes("Fire Service") ||
    ["fire", "explosion", "building collapse", "chemical incident"].includes(typeLower) ||
    /\b(fire|flames|blaze|smoke|burning|fire\s*dept|fire\s*department|fire\s*brigade)\b/i.test(lower)
  ) {
    depts.add("Fire & Rescue Department");
  }

  if (
    resources.includes("Ambulance") ||
    peopleInjured > 0 ||
    peopleAffected > 0 ||
    deaths > 0 ||
    ["medical emergency", "road accident", "train accident", "explosion", "building collapse", "drowning / water rescue", "chemical incident"].includes(typeLower) ||
    /\b(ambulance|hospital|medical|ems|health\s*dept|health\s*department|doctor|injured|wounded|unconscious|cardiac)\b/i.test(lower)
  ) {
    depts.add("Emergency Medical Services (EMS)");
  }

  if (
    resources.includes("Police Unit") ||
    ["road accident", "security incident", "vvip movement", "explosion", "fire", "train accident"].includes(typeLower) ||
    /\b(police|pcr|officer|officers|law\s*enforcement|crime|security|riot|armed|suspicious|vvip)\b/i.test(lower)
  ) {
    depts.add("Police & Law Enforcement");
  }

  if (
    ["road accident", "vvip movement"].includes(typeLower) ||
    /\b(traffic|highway|nh-?\d+|sh-?\d+|road\s*block|pileup|collision|vehicle|bus|truck|car|bridge|junction)\b/i.test(lower)
  ) {
    depts.add("Traffic Police & Highway Patrol");
  }

  if (
    resources.includes("Rescue Team") ||
    peopleMissing > 0 ||
    ["flood", "building collapse", "earthquake", "cyclone / storm", "drowning / water rescue"].includes(typeLower) ||
    /\b(ndrf|sdrf|disaster|rescue|trapped|missing|collapsed|rubble|flood|cyclone|earthquake|boat|diver)\b/i.test(lower)
  ) {
    depts.add("Disaster Response Force (NDRF / SDRF)");
  }

  if (
    resources.includes("Hazmat Unit") ||
    typeLower === "chemical incident" ||
    /\b(chemical|hazmat|gas\s*leak|toxic|fumes|ammonia|radiation|pollution)\b/i.test(lower)
  ) {
    depts.add("Hazmat & Pollution Control");
  }

  if (
    typeLower === "train accident" ||
    /\b(train|railway|rail\s*track|derailment|locomotive|station\s*master)\b/i.test(lower)
  ) {
    depts.add("Railway Safety & RPF");
  }

  if (
    resources.includes("Air Rescue / Helicopter") ||
    typeLower === "helicopter / air incident" ||
    /\b(helicopter|chopper|aircraft|air\s*rescue|coast\s*guard)\b/i.test(lower)
  ) {
    depts.add("Aviation & Air Rescue Authority");
  }

  if (/\b(electric|electricity|power\s*line|transformer|short\s*circuit|voltage|live\s*wire|substation)\b/i.test(lower)) {
    depts.add("Electricity & Power Utility Board");
  }

  if (
    typeLower === "flood" ||
    /\b(municipal|water\s*supply|drainage|sewer|waterlogging|sanitation|public\s*works|corporation|pwd)\b/i.test(lower)
  ) {
    depts.add("Municipal & Public Works Department");
  }

  if (/\b(forest|wildfire|wildlife|animal)\b/i.test(lower)) {
    depts.add("Forest & Wildlife Department");
  }

  if (severity === "Critical" || isSos || peopleAffected >= 15) {
    depts.add("District Emergency Operations Center (DEOC)");
  }

  // 2. Include any explicitly named department from speech or AI
  for (const d of aiDepartments) {
    if (typeof d === "string" && d.trim().length >= 3) {
      depts.add(d.trim());
    }
  }

  // Ensure at least Police & Control Room are notified for general field updates
  if (depts.size === 0) {
    depts.add("Police & Law Enforcement");
    depts.add("District Emergency Operations Center (DEOC)");
  }

  const casualtyNote = [
    peopleAffected > 0 ? `${peopleAffected} affected` : "",
    peopleInjured > 0 ? `${peopleInjured} injured` : "",
    peopleMissing > 0 ? `${peopleMissing} missing` : "",
    deaths > 0 ? `${deaths} fatalities` : ""
  ]
    .filter(Boolean)
    .join(", ");

  const summaryBase = `${incidentType} at ${locationName}${casualtyNote ? ` (${casualtyNote})` : ""}.`;

  return Array.from(depts).map((department, idx) => ({
    id: `dept-${Date.now()}-${idx + 1}`,
    department,
    status: "Reported",
    reported_at: now,
    channel: "Automated Radio-to-Dispatch Bridge",
    summary: `ALERT DISPATCHED TO ${department.toUpperCase()}: ${summaryBase}`
  }));
}

// ----------------- GLOBAL LOCATION DATABASE & UNIVERSAL GEOCODER -----------------
const GLOBAL_LOCATIONS: Record<string, { lat: number; lon: number; city: string; state?: string; country: string }> = {
  "eluru main bridge": { lat: 16.7107, lon: 81.0952, city: "Eluru", state: "Andhra Pradesh", country: "India" },
  "eluru railway station": { lat: 16.7050, lon: 81.0970, city: "Eluru", state: "Andhra Pradesh", country: "India" },
  "eluru": { lat: 16.7107, lon: 81.0952, city: "Eluru", state: "Andhra Pradesh", country: "India" },
  "vijayawada prakasam barrage": { lat: 16.5062, lon: 80.6050, city: "Vijayawada", state: "Andhra Pradesh", country: "India" },
  "vijayawada": { lat: 16.5062, lon: 80.6480, city: "Vijayawada", state: "Andhra Pradesh", country: "India" },
  "visakhapatnam port": { lat: 17.6868, lon: 83.2185, city: "Visakhapatnam", state: "Andhra Pradesh", country: "India" },
  "visakhapatnam": { lat: 17.6868, lon: 83.2185, city: "Visakhapatnam", state: "Andhra Pradesh", country: "India" },
  "vizag": { lat: 17.6868, lon: 83.2185, city: "Visakhapatnam", state: "Andhra Pradesh", country: "India" },
  "guntur": { lat: 16.3067, lon: 80.4365, city: "Guntur", state: "Andhra Pradesh", country: "India" },
  "rajahmundry": { lat: 17.0005, lon: 81.8040, city: "Rajahmundry", state: "Andhra Pradesh", country: "India" },
  "kakinada": { lat: 16.9891, lon: 82.2475, city: "Kakinada", state: "Andhra Pradesh", country: "India" },
  "bhimavaram": { lat: 16.5449, lon: 81.5212, city: "Bhimavaram", state: "Andhra Pradesh", country: "India" },
  "tadepalligudem": { lat: 16.8147, lon: 81.5272, city: "Tadepalligudem", state: "Andhra Pradesh", country: "India" },
  "tanuku": { lat: 16.7544, lon: 81.6817, city: "Tanuku", state: "Andhra Pradesh", country: "India" },
  "tirupati": { lat: 13.6288, lon: 79.4192, city: "Tirupati", state: "Andhra Pradesh", country: "India" },
  "nellore": { lat: 14.4426, lon: 79.9865, city: "Nellore", state: "Andhra Pradesh", country: "India" },
  "kurnool": { lat: 15.8281, lon: 78.0373, city: "Kurnool", state: "Andhra Pradesh", country: "India" },
  "ongole": { lat: 15.5057, lon: 80.0499, city: "Ongole", state: "Andhra Pradesh", country: "India" },
  "machilipatnam": { lat: 16.1875, lon: 81.1389, city: "Machilipatnam", state: "Andhra Pradesh", country: "India" },
  "tenali": { lat: 16.2428, lon: 80.6400, city: "Tenali", state: "Andhra Pradesh", country: "India" },
  "anantapur": { lat: 14.6819, lon: 77.6006, city: "Anantapur", state: "Andhra Pradesh", country: "India" },
  "kadapa": { lat: 14.4673, lon: 78.8242, city: "Kadapa", state: "Andhra Pradesh", country: "India" },
  "hyderabad hitec city": { lat: 17.4474, lon: 78.3762, city: "Hyderabad", state: "Telangana", country: "India" },
  "hyderabad": { lat: 17.3850, lon: 78.4867, city: "Hyderabad", state: "Telangana", country: "India" },
  "secunderabad": { lat: 17.4399, lon: 78.4983, city: "Secunderabad", state: "Telangana", country: "India" },
  "warangal": { lat: 17.9689, lon: 79.5941, city: "Warangal", state: "Telangana", country: "India" },
  "bengaluru silk board": { lat: 12.9176, lon: 77.6238, city: "Bengaluru", state: "Karnataka", country: "India" },
  "bengaluru": { lat: 12.9716, lon: 77.5946, city: "Bengaluru", state: "Karnataka", country: "India" },
  "bangalore": { lat: 12.9716, lon: 77.5946, city: "Bengaluru", state: "Karnataka", country: "India" },
  "chennai": { lat: 13.0827, lon: 80.2707, city: "Chennai", state: "Tamil Nadu", country: "India" },
  "connaught place": { lat: 28.6304, lon: 77.2177, city: "New Delhi", state: "Delhi", country: "India" },
  "new delhi": { lat: 28.6139, lon: 77.2090, city: "New Delhi", state: "Delhi", country: "India" },
  "delhi": { lat: 28.7041, lon: 77.1025, city: "Delhi", state: "Delhi", country: "India" },
  "mumbai marine drive": { lat: 18.9432, lon: 72.8230, city: "Mumbai", state: "Maharashtra", country: "India" },
  "mumbai": { lat: 19.0760, lon: 72.8777, city: "Mumbai", state: "Maharashtra", country: "India" },
  "pune": { lat: 18.5204, lon: 73.8567, city: "Pune", state: "Maharashtra", country: "India" },
  "kolkata": { lat: 22.5726, lon: 88.3639, city: "Kolkata", state: "West Bengal", country: "India" },
  "london bridge": { lat: 51.5079, lon: -0.0877, city: "London", country: "United Kingdom" },
  "times square": { lat: 40.7580, lon: -73.9855, city: "New York", country: "United States" },
  "shinjuku station": { lat: 35.6896, lon: 139.7006, city: "Tokyo", country: "Japan" },
  "sydney harbour bridge": { lat: -33.8523, lon: 151.2108, city: "Sydney", country: "Australia" },
  "chicago o'hare": { lat: 41.9742, lon: -87.9073, city: "Chicago", country: "United States" },
  "dubai marina": { lat: 25.0805, lon: 55.1403, city: "Dubai", country: "UAE" }
};

interface GeocodeCacheEntry {
  lat: number;
  lon: number;
  displayName: string;
  confidence: string;
}

const geocodeCache = new Map<string, GeocodeCacheEntry | null>();

function toTitleCase(input: string): string {
  return input
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => (w.length <= 3 && /^(nh|sh|op|uk|uae|us)$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

function extractRuleBasedLocationCandidates(transcript: string): {
  display: string;
  queries: string[];
} {
  const queries: string[] = [];
  const lower = transcript.toLowerCase();

  // Check multi-word known city/landmark keys first (longest match first)
  const matchedKnown: string[] = [];
  const sortedKeys = Object.keys(GLOBAL_LOCATIONS).sort((a, b) => b.length - a.length);
  for (const key of sortedKeys) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`\\b${escaped}\\b`, "i").test(lower)) {
      matchedKnown.push(key);
    }
  }

  // Extract granular street / area / landmark / town phrases after prepositions
  const prepRegex =
    /\b(?:near|at|in|on|along|by|outside|from|towards|around|opposite|behind|beside|next to)\s+([a-zA-Z0-9][a-zA-Z0-9\s,'-]{2,70}?)(?=\s*(?:\.|,|!|\?|\b(?:around|about|approximately|nearly|with|where|people|persons|injured|affected|trapped|missing|dead|need|send|request|requesting|over|out|roger|copy|emergency|sos|mayday)\b|$))/gi;

  const extractedPhrases: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = prepRegex.exec(transcript)) !== null) {
    const candidate = match[1]
      .replace(/^(?:the|a|an)\s+/i, "")
      .replace(/\s+/g, " ")
      .trim();
    if (
      candidate.length >= 3 &&
      !/^(?:fire|accident|flood|emergency|control|base|moment|time|morning|night|hospital|ambulance|police)$/i.test(candidate)
    ) {
      extractedPhrases.push(candidate);
    }
  }

  // Also capture explicit street/area/landmark suffixes anywhere in the text
  const featureRegex =
    /\b([a-zA-Z0-9][a-zA-Z0-9\s'-]{1,35}?(?:Road|Rd|Street|St|Avenue|Ave|Lane|Marg|Highway|NH-?\d+|SH-?\d+|Bypass|Ring Road|Main Road|Cross Road|Nagar|Colony|Puram|Peta?|Gudem|Palli|Hills|Layout|Extension|Sector\s*\d+|Ward\s*\d+|Phase\s*\d+|Block\s*[A-Z0-9]+|Bridge|Barrage|Station|Railway Station|Bus Stand|Airport|Hospital|Temple|Church|Mosque|School|College|University|Market|Mall|Park|Circle|Junction|Square|Flyover|Gate|Plaza|Tower|Port|Dock|Terminal|Center|Centre))\b/gi;

  const featureMatches: string[] = [];
  while ((match = featureRegex.exec(transcript)) !== null) {
    const feat = match[1].replace(/^(?:the|a|an|near|at|in|on)\s+/i, "").trim();
    if (feat.length >= 4) {
      featureMatches.push(feat);
    }
  }

  // Combine extracted phrases + known city/town for ultra-accurate geocoding
  const cityHint = matchedKnown.length > 0 ? toTitleCase(GLOBAL_LOCATIONS[matchedKnown[0]].city) : "";

  for (const p of extractedPhrases) {
    queries.push(p);
    if (cityHint && !p.toLowerCase().includes(cityHint.toLowerCase())) {
      queries.push(`${p}, ${cityHint}`);
    }
  }
  for (const f of featureMatches) {
    queries.push(f);
    if (cityHint && !f.toLowerCase().includes(cityHint.toLowerCase())) {
      queries.push(`${f}, ${cityHint}`);
    }
  }
  for (const k of matchedKnown) {
    const info = GLOBAL_LOCATIONS[k];
    queries.push(`${toTitleCase(k)}${info.state ? `, ${info.state}` : ""}, ${info.country}`);
  }

  const deduped = Array.from(new Set(queries.map((q) => q.trim()).filter((q) => q.length >= 3)));
  const display =
    extractedPhrases[0]
      ? (cityHint && !extractedPhrases[0].toLowerCase().includes(cityHint.toLowerCase())
          ? `${toTitleCase(extractedPhrases[0])}, ${cityHint}`
          : toTitleCase(extractedPhrases[0]))
      : featureMatches[0]
        ? (cityHint && !featureMatches[0].toLowerCase().includes(cityHint.toLowerCase())
            ? `${toTitleCase(featureMatches[0])}, ${cityHint}`
            : toTitleCase(featureMatches[0]))
        : matchedKnown[0]
          ? `${toTitleCase(matchedKnown[0])}, ${GLOBAL_LOCATIONS[matchedKnown[0]].city}`
          : "Unspecified Location";

  return { display, queries: deduped };
}

async function queryNominatim(query: string): Promise<GeocodeCacheEntry | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1200);
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=3&q=${encodeURIComponent(query)}`;
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "RADAR-AI-Emergency-Command/1.0",
        "Accept-Language": "en"
      }
    });
    if (!resp.ok) return null;
    const results = (await resp.json()) as any[];
    if (!Array.isArray(results) || results.length === 0) return null;

    const best = results[0];
    const lat = parseFloat(best.lat);
    const lon = parseFloat(best.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

    const addr = best.address || {};
    const parts = [
      best.name && best.name !== addr.city && best.name !== addr.town ? best.name : null,
      addr.road,
      addr.suburb || addr.neighbourhood || addr.quarter,
      addr.city || addr.town || addr.village || addr.county,
      addr.state
    ].filter(Boolean);

    const uniqueParts = Array.from(new Set(parts.map((p) => String(p).trim())));
    return {
      lat,
      lon,
      displayName: uniqueParts.length > 0 ? uniqueParts.slice(0, 4).join(", ") : String(best.display_name || query),
      confidence: addr.road || best.name ? "High" : "Medium"
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function queryPhoton(query: string): Promise<GeocodeCacheEntry | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1200);
  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=3&lang=en`;
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "RADAR-AI-Emergency-Command/1.0" }
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as any;
    const features = data?.features;
    if (!Array.isArray(features) || features.length === 0) return null;

    const best = features[0];
    const coords = best?.geometry?.coordinates;
    if (!Array.isArray(coords) || coords.length < 2) return null;
    const lon = Number(coords[0]);
    const lat = Number(coords[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

    const p = best.properties || {};
    const parts = [p.name, p.street, p.district || p.locality, p.city || p.county, p.state].filter(Boolean);
    const uniqueParts = Array.from(new Set(parts.map((x) => String(x).trim())));

    return {
      lat,
      lon,
      displayName: uniqueParts.length > 0 ? uniqueParts.slice(0, 4).join(", ") : query,
      confidence: p.street || p.name ? "High" : "Medium"
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function resolveLocationUniversal(
  transcript: string,
  aiLocation?: {
    landmark?: string;
    street?: string;
    area?: string;
    town_or_city?: string;
    state_or_region?: string;
    country?: string;
    location_display?: string;
    geocode_queries?: string[];
  }
): Promise<{
  location_name: string;
  latitude: number | null;
  longitude: number | null;
  location_confidence: string;
}> {
  // 1. Direct coordinates in transcript
  const coordMatch = transcript.match(/(-?\d{1,2}\.\d{3,6})[\s,]+(-?\d{1,3}\.\d{3,6})/);
  if (coordMatch) {
    const lat = parseFloat(coordMatch[1]);
    const lon = parseFloat(coordMatch[2]);
    if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
      return {
        location_name: `Coordinates (${lat.toFixed(4)}, ${lon.toFixed(4)})`,
        latitude: lat,
        longitude: lon,
        location_confidence: "High"
      };
    }
  }

  // 2. Build prioritized search queries (most granular -> broadest town/city)
  const candidateQueries: string[] = [];

  if (aiLocation) {
    if (Array.isArray(aiLocation.geocode_queries)) {
      candidateQueries.push(...aiLocation.geocode_queries);
    }
    const { landmark, street, area, town_or_city, state_or_region, country } = aiLocation;
    const regionTail = [town_or_city, state_or_region, country].filter(Boolean).join(", ");
    if (landmark && street && area && regionTail) {
      candidateQueries.push(`${landmark}, ${street}, ${area}, ${regionTail}`);
    }
    if (landmark && regionTail) {
      candidateQueries.push(`${landmark}, ${regionTail}`);
    }
    if (street && area && regionTail) {
      candidateQueries.push(`${street}, ${area}, ${regionTail}`);
    }
    if (street && regionTail) {
      candidateQueries.push(`${street}, ${regionTail}`);
    }
    if (area && regionTail) {
      candidateQueries.push(`${area}, ${regionTail}`);
    }
    if (regionTail) {
      candidateQueries.push(regionTail);
    }
    if (town_or_city) {
      candidateQueries.push(town_or_city);
    }
  }

  const ruleBased = extractRuleBasedLocationCandidates(transcript);
  candidateQueries.push(...ruleBased.queries);

  const uniqueQueries = Array.from(
    new Set(
      candidateQueries
        .map((q) => String(q || "").replace(/\s+/g, " ").trim())
        .filter((q) =>
          q.length >= 3 &&
          !/^unspecified/i.test(q) &&
          !invalidRadioLocation.test(q)
        )
    )
  ).slice(0, 4);

  const invalidRadioLocation = /\b(all units|stand by|standing by|over|out|roger|copy|radio check|communication check|testing|test transmission)\b/i;
  const aiDisplayCandidate = aiLocation?.location_display?.trim() || "";
  const preferredDisplay =
    aiDisplayCandidate &&
    !/^unspecified/i.test(aiDisplayCandidate) &&
    !invalidRadioLocation.test(aiDisplayCandidate)
      ? aiDisplayCandidate
      : ruleBased.display;

  // 3. Progressive resolution: check exact dictionary / cache / parallel Nominatim+Photon
  for (let idx = 0; idx < uniqueQueries.length; idx++) {
    const query = uniqueQueries[idx];
    const qLower = query.toLowerCase();

    const directKey = Object.keys(GLOBAL_LOCATIONS).find(
      (k) =>
        qLower === k ||
        qLower === `${k}, ${GLOBAL_LOCATIONS[k].country.toLowerCase()}` ||
        (GLOBAL_LOCATIONS[k].state && qLower === `${k}, ${GLOBAL_LOCATIONS[k].state!.toLowerCase()}, ${GLOBAL_LOCATIONS[k].country.toLowerCase()}`)
    );
    if (directKey) {
      const val = GLOBAL_LOCATIONS[directKey];
      return {
        location_name: preferredDisplay !== "Unspecified Location" ? preferredDisplay : `${toTitleCase(directKey)}, ${val.city}`,
        latitude: val.lat,
        longitude: val.lon,
        location_confidence: idx === 0 ? "High" : "Medium"
      };
    }

    const cacheKey = qLower;
    if (geocodeCache.has(cacheKey)) {
      const cached = geocodeCache.get(cacheKey);
      if (cached) {
        return {
          location_name: preferredDisplay !== "Unspecified Location" ? preferredDisplay : cached.displayName,
          latitude: cached.lat,
          longitude: cached.lon,
          location_confidence: idx === 0 ? cached.confidence : "Medium"
        };
      }
      continue;
    }

    // Run Nominatim and Photon concurrently so worst-case latency is bounded to 1.5s instead of 7s
    const [nomRes, phoRes] = await Promise.allSettled([
      queryNominatim(query),
      queryPhoton(query)
    ]);
    const hit =
      (nomRes.status === "fulfilled" && nomRes.value) ||
      (phoRes.status === "fulfilled" && phoRes.value) ||
      null;

    geocodeCache.set(cacheKey, hit);
    if (hit) {
      return {
        location_name: preferredDisplay !== "Unspecified Location" ? preferredDisplay : hit.displayName,
        latitude: hit.lat,
        longitude: hit.lon,
        location_confidence: idx === 0 ? hit.confidence : "Medium"
      };
    }
  }

  // 5. Last-resort fallback to built-in city/town lookup if substring matches
  const lower = transcript.toLowerCase();
  const sortedKeys = Object.keys(GLOBAL_LOCATIONS).sort((a, b) => b.length - a.length);
  for (const key of sortedKeys) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`\\b${escaped}\\b`, "i").test(lower)) {
      const val = GLOBAL_LOCATIONS[key];
      return {
        location_name: preferredDisplay !== "Unspecified Location" ? preferredDisplay : `${toTitleCase(key)}, ${val.city}`,
        latitude: val.lat,
        longitude: val.lon,
        location_confidence: "Medium"
      };
    }
  }

  return {
    location_name: preferredDisplay,
    latitude: null,
    longitude: null,
    location_confidence: preferredDisplay !== "Unspecified Location" ? "Low" : "Unresolved"
  };
}

// ----------------- MULTILINGUAL TRANSLATION ENGINE -----------------

interface IncidentTranslations {
  english: string;
  telugu: string;
  hindi: string;
}

async function translateIncidentTranscript(
  originalTranscript: string
): Promise<IncidentTranslations | undefined> {
  if (!aiClient || !originalTranscript.trim()) {
    console.warn("Translations unavailable: Gemini AI is not configured.");
    return undefined;
  }

  try {
    const response = await aiClient.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: [
                "You are a professional emergency-radio translator.",
                "Translate the COMPLETE radio transmission into English, Telugu and Hindi.",
                "Do not summarize, shorten or omit any spoken information.",
                "Preserve call signs, names, locations, numbers, casualty counts and instructions exactly.",
                "Do not invent missing information.",
                "If the original is already in one target language, faithfully preserve that language in its corresponding translation.",
                "Return only JSON with english, telugu and hindi string properties.",
                "",
                "Original radio transmission:",
                originalTranscript
              ].join("\n")
            }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            english: { type: Type.STRING },
            telugu: { type: Type.STRING },
            hindi: { type: Type.STRING }
          }
        }
      }
    });

    if (!response.text) {
      console.warn("Translation returned an empty response.");
      return undefined;
    }

    const parsed = JSON.parse(response.text);

    const translations: IncidentTranslations = {
      english: String(parsed.english || "").trim(),
      telugu: String(parsed.telugu || "").trim(),
      hindi: String(parsed.hindi || "").trim()
    };

    if (!translations.english || !translations.telugu || !translations.hindi) {
      console.warn("Translation response was incomplete.");
      return undefined;
    }

    return translations;
  } catch (error) {
    console.error("Multilingual translation failed:", error);
    return undefined;
  }
}
// ----------------- REST ENDPOINTS -----------------

// Health & System
app.get(["/health", "/api/health"], (req, res) => {
  res.json({
    status: "ok",
    service: "RADAR-AI",
    uptime_seconds: Math.floor((Date.now() - START_TIME) / 1000),
    timestamp: new Date().toISOString()
  });
});

app.get("/system/status", (req, res) => {
  res.json({
    audio_input: "ONLINE",
    ai_engine: aiClient ? "ONLINE (Gemini 3.5 Flash Lite)" : "ONLINE (Tactical Rule Engine)",
    speech_recognition: "ONLINE",
    backend: "ONLINE",
    database: "ONLINE",
    websocket: "ONLINE",
    uptime_seconds: Math.floor((Date.now() - START_TIME) / 1000),
    active_listeners: wsClients.size
  });
});

app.get("/audio/status", (req, res) => {
  res.json({
    listening: true,
    device_name: "Baofeng BF-888S / USB Audio Interface (Default Mic)",
    sample_rate: 16000,
    noise_floor_db: -54.2,
    speech_threshold_db: -38.0,
    vad_active: true,
    buffer_seconds: 0.0
  });
});

app.get("/api/events", (req, res) => {
  res.json(eventLogs.slice(0, 50));
});

// Stats
app.get("/stats", (req, res) => {
  const total = incidents.length;
  const critical = incidents.filter((i) => i.severity === "Critical").length;
  const high = incidents.filter((i) => i.severity === "High").length;
  const medium = incidents.filter((i) => i.severity === "Medium").length;
  const low = incidents.filter((i) => i.severity === "Low").length;
  const active = incidents.filter((i) => ["New", "Acknowledged", "Dispatched", "In Progress"].includes(i.status)).length;
  const sos = incidents.filter((i) => i.sos_detected).length;

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const today = incidents.filter((i) => new Date(i.created_at) >= todayStart).length;

  const by_type: Record<string, number> = {};
  const by_severity: Record<string, number> = { Critical: critical, High: high, Medium: medium, Low: low };
  const by_hour: Record<string, number> = {};

  for (const inc of incidents) {
    by_type[inc.incident_type] = (by_type[inc.incident_type] || 0) + 1;
    const d = new Date(inc.created_at);
    const hourKey = `${String(d.getHours()).padStart(2, "0")}:00`;
    by_hour[hourKey] = (by_hour[hourKey] || 0) + 1;
  }

  res.json({
    total,
    critical,
    high,
    medium,
    low,
    active,
    sos,
    today,
    by_type,
    by_severity,
    by_hour
  });
});

// List Incidents
app.get("/incidents", (req, res) => {
  const { severity, status, incident_type, search, sos, limit = 100, offset = 0 } = req.query;

  let results = [...incidents];

  if (severity && severity !== "All") {
    results = results.filter((i) => i.severity.toLowerCase() === String(severity).toLowerCase());
  }
  if (status && status !== "All") {
    results = results.filter((i) => i.status.toLowerCase() === String(status).toLowerCase());
  }
  if (incident_type && incident_type !== "All") {
    results = results.filter((i) => i.incident_type.toLowerCase() === String(incident_type).toLowerCase());
  }
  if (sos !== undefined && String(sos) !== "all") {
    const isSos = String(sos) === "true";
    results = results.filter((i) => i.sos_detected === isSos);
  }
  if (search) {
    const q = String(search).toLowerCase();
    results = results.filter((i) =>
      i.location.toLowerCase().includes(q) ||
      i.incident_type.toLowerCase().includes(q) ||
      i.transcript.toLowerCase().includes(q) ||
      i.source.toLowerCase().includes(q) ||
      (i.description && i.description.toLowerCase().includes(q))
    );
  }

  // Sort by priority_score descending, then created_at descending
  results.sort((a, b) => {
    if (b.priority_score !== a.priority_score) {
      return b.priority_score - a.priority_score;
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  const page = results.slice(Number(offset), Number(offset) + Number(limit));
  res.json(page);
});

// Single Incident
app.get("/incidents/:id", (req, res) => {
  const id = Number(req.params.id);
  const inc = incidents.find((i) => i.id === id);
  if (!inc) {
    return res.status(404).json({ error: "Incident not found" });
  }
  res.json(inc);
});

// Create Incident
app.post("/incidents", (req, res) => {
  const payload = req.body;
  const now = new Date().toISOString();
  const incidentType = payload.incident_type || "General Field Update";
  const locationName = payload.location || "Unspecified Location";
  const peopleAffected = Number(payload.people_affected) || 0;
  const peopleInjured = Number(payload.people_injured) || 0;
  const peopleMissing = Number(payload.people_missing) || 0;
  const deaths = Number(payload.deaths) || 0;
  const resources = Array.isArray(payload.resources_required) ? payload.resources_required : [];
  const severity = payload.severity || "Medium";
  const sosDetected = Boolean(payload.sos_detected);
  const transcriptText = payload.transcript || "";

  const departmentReports = Array.isArray(payload.department_reports) && payload.department_reports.length > 0
    ? payload.department_reports
    : buildDepartmentReports({
        incidentType,
        transcript: transcriptText,
        locationName,
        resources,
        peopleAffected,
        peopleInjured,
        peopleMissing,
        deaths,
        severity,
        isSos: sosDetected,
        now
      });

  const inc: IncidentData = {
    id: nextIncidentId++,
    incident_type: incidentType,
    description: payload.description || "",
    location: locationName,
    latitude: payload.latitude ?? null,
    longitude: payload.longitude ?? null,
    location_confidence: payload.location_confidence || "Medium",
    people_affected: peopleAffected,
    people_injured: peopleInjured,
    people_missing: peopleMissing,
    deaths,
    resources_required: resources,
    department_reports: departmentReports,
    progress_timeline: [
      {
        stage: "Captured",
        label: "Radio Call Captured",
        detail: `Transmission received from ${payload.source || "Unknown Source"}.`,
        timestamp: now
      },
      {
        stage: "Classified",
        label: `Classified as ${incidentType}`,
        detail: `Severity ${severity} at ${locationName}.`,
        timestamp: now
      },
      {
        stage: "Reported",
        label: `Reported to ${departmentReports.length} Department(s)`,
        detail: departmentReports.map((d: DepartmentReport) => d.department).join(", "),
        timestamp: now
      }
    ],
    severity,
    priority_score: Number(payload.priority_score) || 50,
    priority_level: payload.priority_level || "Medium",
    priority_factors: Array.isArray(payload.priority_factors) ? payload.priority_factors : [],
    source: payload.source || "Unknown Source",
    source_confidence: Number(payload.source_confidence) || 0.7,
    source_credibility: payload.source_credibility || "Medium",
    sos_detected: sosDetected,
    transcript: transcriptText,
    transcript_verified: Boolean(payload.transcript_verified),
    status: payload.status || "New",
    created_at: now,
    updated_at: now
  };

  incidents.unshift(inc);
  saveIncidentsToFile();

  logSystemEvent("INCIDENT_CREATED", `New incident #${inc.id} (${inc.incident_type}) created at ${inc.location}`, inc.id);
  logSystemEvent(
    "DEPARTMENT_REPORTED",
    `Reported Incident #${inc.id} to ${departmentReports.map((d: DepartmentReport) => d.department).join(", ")}`,
    inc.id
  );

  broadcastToClients({
    type: "NEW_INCIDENT",
    incident: inc,
    timestamp: now
  });

  res.status(201).json(inc);
});

// Report to Additional Department or Update Department Status
app.post("/incidents/:id/departments", (req, res) => {
  const id = Number(req.params.id);
  const inc = incidents.find((i) => i.id === id);
  if (!inc) {
    return res.status(404).json({ error: "Incident not found" });
  }

  if (!Array.isArray(inc.department_reports)) {
    inc.department_reports = [];
  }
  if (!Array.isArray(inc.progress_timeline)) {
    inc.progress_timeline = [];
  }

  const { addDepartment, department, status } = req.body;
  const now = new Date().toISOString();

  if (addDepartment && typeof addDepartment === "string" && addDepartment.trim()) {
    const deptName = addDepartment.trim();
    const exists = inc.department_reports.some(
      (d) => d.department.toLowerCase() === deptName.toLowerCase()
    );
    if (!exists) {
      inc.department_reports.push({
        id: `dept-${Date.now()}-${inc.department_reports.length + 1}`,
        department: deptName,
        status: "Reported",
        reported_at: now,
        channel: "Command Operator Manual Dispatch",
        summary: `ALERT DISPATCHED TO ${deptName.toUpperCase()}: ${inc.incident_type} at ${inc.location}.`
      });
      inc.progress_timeline.push({
        stage: "Reported",
        label: `Reported to ${deptName}`,
        detail: `Command operator notified ${deptName} for ${inc.incident_type} at ${inc.location}.`,
        timestamp: now
      });
      logSystemEvent("DEPARTMENT_REPORTED", `Reported Incident #${inc.id} to ${deptName}`, inc.id);
    }
  }

  if (department && status) {
    const target = inc.department_reports.find(
      (d) => d.department.toLowerCase() === String(department).toLowerCase()
    );
    if (target) {
      target.status = status;
      if (status === "Acknowledged") {
        target.acknowledged_at = now;
        if (inc.status === "New") {
          inc.status = "Acknowledged";
        }
        inc.progress_timeline.push({
          stage: "Acknowledged",
          label: `Acknowledged by ${target.department}`,
          detail: `${target.department} confirmed receipt and started response staging.`,
          timestamp: now
        });
      } else if (status === "Dispatched") {
        target.acknowledged_at = target.acknowledged_at || now;
        target.dispatched_at = now;
        if (inc.status === "New" || inc.status === "Acknowledged") {
          inc.status = "Dispatched";
        }
        inc.progress_timeline.push({
          stage: "Dispatched",
          label: `Dispatched by ${target.department}`,
          detail: `${target.department} units deployed toward ${inc.location}.`,
          timestamp: now
        });
      } else {
        inc.progress_timeline.push({
          stage: status,
          label: `${target.department} → ${status}`,
          detail: `Department status updated to ${status}.`,
          timestamp: now
        });
      }
      logSystemEvent("DEPARTMENT_STATUS_UPDATE", `${target.department} marked ${status} for Incident #${inc.id}`, inc.id);
    }
  }

  inc.updated_at = now;
  saveIncidentsToFile();

  broadcastToClients({
    type: "INCIDENT_UPDATED",
    incident: inc,
    timestamp: now
  });

  res.json(inc);
});

// Update Incident
app.put("/incidents/:id", (req, res) => {
  const id = Number(req.params.id);
  const inc = incidents.find((i) => i.id === id);
  if (!inc) {
    return res.status(404).json({ error: "Incident not found" });
  }

  if (!Array.isArray(inc.progress_timeline)) {
    inc.progress_timeline = [];
  }

  const { status, description, people_affected, resources_required } = req.body;
  const now = new Date().toISOString();
  const previousStatus = inc.status;
  if (status !== undefined) inc.status = status;
  if (description !== undefined) inc.description = description;
  if (people_affected !== undefined) inc.people_affected = Number(people_affected);
  if (resources_required !== undefined) inc.resources_required = resources_required;
  inc.updated_at = now;

  if (status !== undefined && status !== previousStatus) {
    inc.progress_timeline.push({
      stage: status,
      label: `Incident ${status}`,
      detail: `Command workflow progressed from ${previousStatus} to ${status}.`,
      timestamp: now
    });
  }

  saveIncidentsToFile();

  logSystemEvent("INCIDENT_STATUS_CHANGE", `Incident #${inc.id} status updated to: ${inc.status}`, inc.id);

  broadcastToClients({
    type: "INCIDENT_UPDATED",
    incident: inc,
    timestamp: now
  });

  res.json(inc);
});

// Delete Incident
app.delete("/incidents/:id", (req, res) => {
  const id = Number(req.params.id);
  const idx = incidents.findIndex((i) => i.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: "Incident not found" });
  }
  incidents.splice(idx, 1);
  saveIncidentsToFile();

  broadcastToClients({
    type: "INCIDENT_DELETED",
    incident_id: id,
    timestamp: new Date().toISOString()
  });

  res.json({ status: "deleted", id });
});

// ----------------- AI ANALYZE RADIO PIPELINE -----------------
const analyzeRadioHandler = async (req: { body: any }, res: any) => {
  try {
    const { transcript: rawTranscript, source, audioBase64, audioMimeType } = req.body;
    const hasAudio = typeof audioBase64 === "string" && audioBase64.length > 100;
    if ((!rawTranscript || typeof rawTranscript !== "string") && !hasAudio) {
      return res.status(400).json({ error: "Transcript text or audio clip is required" });
    }

    const fallbackText = typeof rawTranscript === "string" ? rawTranscript.trim() : "";

    // Step 1: When real mic WAV audio is captured, run gemini-3.5-transcribe (v1beta) for exact verbatim spoken words
    let audioVerifiedTranscript: string | null = null;
    if (hasAudio && audioAiClient) {
      try {
        const transcribeTimeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 20000));
        const hintLine =
          fallbackText && fallbackText !== "[Transcribing radio audio...]"
            ? ` Optional live browser caption hint (verify against the actual audio and fix any misheard words): "${fallbackText}"`
            : "";
        const transcribeCall = audioAiClient.models.generateContent({
          model: "gemini-3.5-transcribe",
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: typeof audioMimeType === "string" && audioMimeType ? audioMimeType : "audio/wav",
                  data: audioBase64
                }
              },
              {
                text: `Transcribe the exact spoken words verbatim from this emergency radio transmission. Preserve every spoken word, town/city/street/landmark name, department name, and number accurately without omitting, paraphrasing, or replacing words.${hintLine}`
              }
            ]
          }
        });
        const transcribeResp = await Promise.race([transcribeCall, transcribeTimeout]);
        if (transcribeResp && "text" in transcribeResp && transcribeResp.text && transcribeResp.text.trim().length >= 2) {
          audioVerifiedTranscript = transcribeResp.text.trim();
        }
      } catch (err) {
        console.warn("Audio transcription fallback to browser speech caption:", err);
      }
    }

    // Step 2: Deterministic numeric-only homophone normalization (strictly preserves English prepositions like "report to")
    let transcript = normalizeRadioTranscript(audioVerifiedTranscript || fallbackText);
    const transcriptVerified = Boolean(audioVerifiedTranscript);

    logSystemEvent("AUDIO_DETECTED", hasAudio ? "Radio voice audio + transcript captured from continuous listener." : "Radio transmission received for intelligence processing.");
    logSystemEvent("TRANSCRIPT_GENERATED", `${transcriptVerified ? "[Verbatim Audio] " : ""}Transcript: "${transcript.slice(0, 75)}"`);

    // Step 3: Run Gemini 3.5 Flash Lite (MINIMAL thinking = ultra-low latency) AND Rule-Based Geocoding in PARALLEL
    const geminiPromise = (async (): Promise<any | null> => {
      if (!aiClient) return null;
      try {
        const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500));
        const callPromise = aiClient.models.generateContent({
          model: "gemini-3.5-flash-lite",
          contents: `Transcript: "${transcript}"`,
          config: {
            systemInstruction:
              "Fast emergency radio NLP. Extract landmark, street, area, town_or_city, state_or_region, country, location_display, geocode_queries (specific->broad), incident_type, counts, resources_required, departments_to_notify (official emergency/civic departments relevant to this incident or requested by speaker, e.g. 'Fire & Rescue Department', 'Emergency Medical Services (EMS)', 'Police & Law Enforcement', 'Traffic Police & Highway Patrol', 'Disaster Response Force (NDRF / SDRF)', 'Electricity & Power Utility Board', 'Municipal & Public Works Department'), sos_detected, summary. Accuracy rule for counts: if 'X people injured' is stated, set people_injured=X and people_affected>=X (never downscale or estimate injury counts). If only 'X people affected' is stated with no injuries mentioned, set people_injured=0. Only provide cleaned_transcript to fix obvious speech homophones without paraphrasing.",
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                cleaned_transcript: { type: Type.STRING },
                incident_type: { type: Type.STRING },
                people_affected: { type: Type.INTEGER },
                people_injured: { type: Type.INTEGER },
                people_missing: { type: Type.INTEGER },
                deaths: { type: Type.INTEGER },
                resources_required: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                },
                departments_to_notify: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                },
                sos_detected: { type: Type.BOOLEAN },
                landmark: { type: Type.STRING },
                street: { type: Type.STRING },
                area: { type: Type.STRING },
                town_or_city: { type: Type.STRING },
                state_or_region: { type: Type.STRING },
                country: { type: Type.STRING },
                location_display: { type: Type.STRING },
                geocode_queries: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                },
                summary: { type: Type.STRING }
              }
            }
          }
        });

        const aiResp = await Promise.race([callPromise, timeoutPromise]);
        if (aiResp && "text" in aiResp && aiResp.text) {
          return JSON.parse(aiResp.text);
        }
        return null;
      } catch (err) {
        console.warn("Gemini reasoning fallback to rule engine:", err);
        return null;
      }
    })();

    const parallelRuleGeoPromise = resolveLocationUniversal(transcript);
    const [aiParsed, fastLocResult] = await Promise.all([geminiPromise, parallelRuleGeoPromise]);

    // Preserve verbatim audio-verified transcript whenever available; only apply cleaned_transcript if no audio clip verified it
    if (!transcriptVerified && aiParsed?.cleaned_transcript && typeof aiParsed.cleaned_transcript === "string" && aiParsed.cleaned_transcript.trim().length >= 3) {
      transcript = normalizeRadioTranscript(aiParsed.cleaned_transcript.trim());
    }

    // Extract callsign
    const callsignMatch = transcript.match(/\b(OP-[\d]{3}|PCR-[\d]{1,3}|UNIT-?[\d]{1,2}|ECHO-?[\d]|BRAVO-?[\d]|TANGO-?[\d]|CONTROL|BASE|HQ)\b/i);
    const detectedSource = source || (callsignMatch ? callsignMatch[0].toUpperCase() : "Radio Operator");

    // Extract exact casualty counts deterministically from transcript and combine with AI extraction
    const extractMaxCount = (patterns: RegExp[], text: string): number => {
      let maxVal = 0;
      for (const rx of patterns) {
        const flags = rx.flags.includes("g") ? rx.flags : `${rx.flags}g`;
        const globalRx = new RegExp(rx.source, flags);
        for (const m of text.matchAll(globalRx)) {
          const val = parseInt(m[1], 10);
          if (Number.isFinite(val) && val > maxVal) {
            maxVal = val;
          }
        }
      }
      return maxVal;
    };

    const regexInjured = extractMaxCount(
      [
        /\b(\d+)\s*(?:[a-z]+\s+){0,3}?(?:injured|wounded|hurt)\b/i,
        /\binjured\s*(?::|is|are|were|count)?\s*(\d+)\b/i
      ],
      transcript
    );
    const regexMissing = extractMaxCount(
      [
        /\b(\d+)\s*(?:[a-z]+\s+){0,3}?(?:missing|trapped|unaccounted)\b/i,
        /\b(?:missing|trapped)\s*(?::|is|are|were|count)?\s*(\d+)\b/i
      ],
      transcript
    );
    const regexDeaths = extractMaxCount(
      [
        /\b(\d+)\s*(?:[a-z]+\s+){0,3}?(?:dead|killed|deaths|fatalities|died|deceased)\b/i,
        /\b(?:dead|killed|deaths|fatalities)\s*(?::|is|are|were|count)?\s*(\d+)\b/i
      ],
      transcript
    );
    const regexAffected = extractMaxCount(
      [
        /\b(\d+)\s*(?:[a-z]+\s+){0,2}?(?:people|persons|victims|casualties|passengers|workers|residents|students|children|injured|affected|trapped|missing|dead|stranded|evacuated|impacted)\b/i
      ],
      transcript
    );

    const aiInjured = aiParsed && typeof aiParsed.people_injured === "number" && aiParsed.people_injured > 0 ? aiParsed.people_injured : 0;
    const aiMissing = aiParsed && typeof aiParsed.people_missing === "number" && aiParsed.people_missing > 0 ? aiParsed.people_missing : 0;
    const aiDeaths = aiParsed && typeof aiParsed.deaths === "number" && aiParsed.deaths > 0 ? aiParsed.deaths : 0;
    const aiAffected = aiParsed && typeof aiParsed.people_affected === "number" && aiParsed.people_affected > 0 ? aiParsed.people_affected : 0;

    // Never fabricate injuries via a percentage heuristic: prefer exact transcript regex if present, else AI
    const peopleInjured = regexInjured > 0 ? Math.max(regexInjured, aiInjured) : aiInjured;
    const peopleMissing = regexMissing > 0 ? Math.max(regexMissing, aiMissing) : aiMissing;
    const deaths = regexDeaths > 0 ? Math.max(regexDeaths, aiDeaths) : aiDeaths;
    const peopleAffected = Math.max(regexAffected, aiAffected, peopleInjured + peopleMissing + deaths);

    // Detect SOS conservatively; routine tests must never become confirmed distress calls.
    const isTestTransmission = /\b(test(?:ing)?|radio check|communication check|drill|exercise|practice|demo|simulation)\b/i.test(transcript);
    const explicitSosPattern = /\b(SOS|MAYDAY)\b/i;
    const contextualSosPattern = /\b(trapped|pinned|drowning|bleeding|man down|officer down|explosion|collapsed|sinking|send ambulance|send fire service|request rescue immediately)\b/i;
    const isSos = !isTestTransmission && (
      explicitSosPattern.test(transcript) ||
      contextualSosPattern.test(transcript) ||
      Boolean(aiParsed?.sos_detected)
    );

    // Classification & Resources Detection
    let incidentType = "General Field Update";
    const lower = transcript.toLowerCase();

    if (/\bfire\b|\bflames\b|\bblaze\b|\bsmoke\b|\bburning\b/i.test(lower)) incidentType = "Fire";
    else if (/\bflood\b|\bflooding\b|\bwater logging\b|\bsubmerged\b/i.test(lower)) incidentType = "Flood";
    else if (/\btrain collision\b|\btrain collided\b|\bderailment\b|\bderailed\b|\brailway accident\b/i.test(lower)) incidentType = "Train Accident";
    else if (/\broad accident\b|\baccident\b|\bvehicle collision\b|\bcollision\b|\bcollided\b|\bcar crash\b|\bcrash\b|\boverturned\b|\bpileup\b/i.test(lower)) incidentType = "Road Accident";
    else if (/\bhelicopter\b|\bchopper down\b|\bair emergency\b|\baircraft\b/i.test(lower)) incidentType = "Helicopter / Air Incident";
    else if (/\bbuilding collapse\b|\bcollapse\b|\bstructure failure\b|\brubble\b/i.test(lower)) incidentType = "Building Collapse";
    else if (/\bearthquake\b|\btremor\b|\bseismic\b/i.test(lower)) incidentType = "Earthquake";
    else if (/\bcyclone\b|\bhurricane\b|\bgale winds\b/i.test(lower)) incidentType = "Cyclone / Storm";
    else if (/\bexplosion\b|\bblast\b|\bbomb\b/i.test(lower)) incidentType = "Explosion";
    else if (/\bchemical\b|\bgas leak\b|\bhazmat\b|\btoxic\b/i.test(lower)) incidentType = "Chemical Incident";
    else if (/\bcardiac\b|\bunconscious\b|\bmedical emergency\b|\bheart attack\b/i.test(lower)) incidentType = "Medical Emergency";
    else if (/\bdrowning\b|\bcapsized\b|\bwater rescue\b/i.test(lower)) incidentType = "Drowning / Water Rescue";
    else if (/\bvvip\b|\bvip convoy\b|\bmotorcade\b|\bprotocol\b/i.test(lower)) incidentType = "VVIP Movement";
    else if (/\bsuspicious\b|\bintruder\b|\barmed\b|\briot\b|\bcrowd control\b/i.test(lower)) incidentType = "Security Incident";
    else if (/\brequest\b|\bneed reinforcement\b|\bsupply\b/i.test(lower)) incidentType = "Resource Request";

    if (incidentType === "General Field Update" && aiParsed?.incident_type && aiParsed.incident_type.trim()) {
      incidentType = aiParsed.incident_type.trim();
    }

    // Required resources
    const resources: string[] = [];
    if (/fire service|fire truck|fire engine|extinguisher/i.test(lower) || incidentType === "Fire") resources.push("Fire Service");
    if (/ambulance|medic|paramedic|hospital/i.test(lower) || peopleAffected > 0 || peopleInjured > 0) resources.push("Ambulance");
    if (/police|patrol|pcr|law enforcement/i.test(lower) || incidentType === "Security Incident" || incidentType === "VVIP Movement") resources.push("Police Unit");
    if (/rescue team|boat|ndrf|sdrf|diver/i.test(lower) || incidentType === "Flood" || incidentType === "Drowning / Water Rescue" || incidentType === "Building Collapse") resources.push("Rescue Team");
    if (/helicopter|airlift|air support/i.test(lower) || incidentType === "Helicopter / Air Incident") resources.push("Air Rescue / Helicopter");
    if (/hazmat|chemical unit|gas mask/i.test(lower) || incidentType === "Chemical Incident") resources.push("Hazmat Unit");

    if (Array.isArray(aiParsed?.resources_required)) {
      for (const r of aiParsed.resources_required) {
        if (typeof r === "string" && r.trim() && !resources.includes(r.trim())) {
          resources.push(r.trim());
        }
      }
    }

    // Step 3: Reuse parallel geocoding result if High confidence & already covers AI location; otherwise refine once
    const rawAiDisplay = aiParsed?.location_display?.trim() || "";
    const aiDisplay = /\b(all units|stand by|standing by|over|out|roger|copy|radio check|communication check|testing|test transmission)\b/i.test(rawAiDisplay)
      ? ""
      : rawAiDisplay;
    const fastTokens = fastLocResult.location_name.toLowerCase().split(/[\s,]+/).filter((w) => w.length > 2 && !["near", "road", "from", "into"].includes(w));
    const aiCity = aiParsed?.town_or_city?.toLowerCase() || "";
    const aiLandmark = aiParsed?.landmark?.toLowerCase() || "";
    const fastNameLower = fastLocResult.location_name.toLowerCase();
    const fastCoversAi =
      fastLocResult.latitude !== null &&
      fastLocResult.location_confidence === "High" &&
      (!aiDisplay ||
        fastNameLower.includes(aiDisplay.toLowerCase()) ||
        aiDisplay.toLowerCase().includes(fastNameLower) ||
        (Boolean(aiCity && fastNameLower.includes(aiCity)) && (!aiLandmark || fastTokens.some((t) => aiLandmark.includes(t)))));

    const locResult = fastCoversAi
      ? {
          ...fastLocResult,
          location_name: aiDisplay && aiDisplay.length > fastLocResult.location_name.length ? aiDisplay : fastLocResult.location_name
        }
      : aiParsed
        ? await resolveLocationUniversal(transcript, aiParsed)
        : fastLocResult;

    // Source Credibility
    let credibility = "Medium";
    let sourceConfidence = 0.75;
    if (["OP-007", "CONTROL", "HQ", "FIRE-UNIT-1", "PCR-12"].includes(detectedSource)) {
      credibility = "High";
      sourceConfidence = 0.95;
    } else if (detectedSource === "Unknown Source" || detectedSource === "Radio Operator") {
      credibility = "Low";
      sourceConfidence = 0.55;
    }

    // Severity Engine
    let severity = "Medium";
    if (peopleAffected >= 20 || deaths > 0 || isSos || ["Explosion", "Building Collapse", "Chemical Incident"].includes(incidentType)) {
      severity = "Critical";
    } else if (peopleAffected >= 5 || ["Fire", "Flood", "Road Accident", "VVIP Movement"].includes(incidentType)) {
      severity = "High";
    } else if (peopleAffected === 0 && incidentType === "Routine Communication") {
      severity = "Low";
    }

    // Priority Engine & Factors Breakdown
    let priorityScore = 0;
    const priorityFactors: string[] = [];

    if (severity === "Critical") {
      priorityScore += 50;
      priorityFactors.push("+50 Critical incident tier");
    } else if (severity === "High") {
      priorityScore += 35;
      priorityFactors.push("+35 High severity situation");
    } else if (severity === "Medium") {
      priorityScore += 20;
      priorityFactors.push("+20 Medium operational priority");
    } else {
      priorityScore += 10;
      priorityFactors.push("+10 Low priority / routine");
    }

    if (peopleAffected >= 20) {
      priorityScore += 25;
      priorityFactors.push(`+25 Mass casualty scale (${peopleAffected}+ people affected)`);
    } else if (peopleAffected >= 10) {
      priorityScore += 18;
      priorityFactors.push(`+18 10+ people affected (${peopleAffected})`);
    } else if (peopleAffected >= 5) {
      priorityScore += 12;
      priorityFactors.push(`+12 5+ people affected`);
    } else if (peopleAffected > 0) {
      priorityScore += 6;
      priorityFactors.push(`+6 Persons impacted (${peopleAffected})`);
    }

    if (["Fire", "Explosion", "Chemical Incident"].includes(incidentType)) {
      priorityScore += 15;
      priorityFactors.push(`+15 Rapid-escalation hazard (${incidentType})`);
    } else if (["Building Collapse", "Flood", "Train Accident"].includes(incidentType)) {
      priorityScore += 12;
      priorityFactors.push(`+12 Structural / Disaster category (${incidentType})`);
    } else if (incidentType === "VVIP Movement") {
      priorityScore += 10;
      priorityFactors.push("+10 VVIP Security route coordination");
    }

    if (resources.length >= 2) {
      priorityScore += 5;
      priorityFactors.push(`+5 Multi-agency emergency resources required (${resources.slice(0, 2).join(", ")})`);
    } else if (resources.length > 0) {
      priorityScore += 3;
      priorityFactors.push(`+3 Emergency resource dispatch (${resources[0]})`);
    }

    if (isSos) {
      priorityScore += 5;
      priorityFactors.push("+5 SOS / Mayday emergency confirmed");
    }

    priorityScore = Math.max(0, Math.min(100, priorityScore));
    let priorityLevel = "Medium";
    if (priorityScore >= 85) priorityLevel = "Critical";
    else if (priorityScore >= 65) priorityLevel = "High";
    else if (priorityScore >= 40) priorityLevel = "Medium";
    else priorityLevel = "Low";

    const description =
      aiParsed?.summary && typeof aiParsed.summary === "string" && aiParsed.summary.trim()
        ? aiParsed.summary.trim()
        : `${incidentType} reported at ${locResult.location_name}. ${peopleInjured > 0 ? `${peopleInjured} injured. ` : ""}${peopleAffected > 0 ? `${peopleAffected} people affected. ` : ""}Required units: ${resources.length ? resources.join(", ") : "None"}.`;

    const now = new Date().toISOString();
    const departmentReports = buildDepartmentReports({
      incidentType,
      transcript,
      locationName: locResult.location_name,
      resources,
      peopleAffected,
      peopleInjured,
      peopleMissing,
      deaths,
      severity,
      isSos,
      aiDepartments: Array.isArray(aiParsed?.departments_to_notify) ? aiParsed.departments_to_notify : [],
      now
    });

    const translations = await translateIncidentTranscript(transcript);

    const newInc: IncidentData = {
      id: nextIncidentId++,
      incident_type: incidentType,
      description,
      location: locResult.location_name,
      latitude: locResult.latitude,
      longitude: locResult.longitude,
      location_confidence: locResult.location_confidence,
      people_affected: peopleAffected,
      people_injured: peopleInjured,
      people_missing: peopleMissing,
      deaths,
      resources_required: resources,
      department_reports: departmentReports,
      progress_timeline: [
        {
          stage: "Captured",
          label: transcriptVerified ? "Verbatim Voice Audio Transcribed" : "Radio Transmission Captured",
          detail: `Received from ${detectedSource}.`,
          timestamp: now
        },
        {
          stage: "Classified",
          label: `Classified as ${incidentType}`,
          detail: `Priority ${priorityScore} (${priorityLevel}) at ${locResult.location_name}.`,
          timestamp: now
        },
        {
          stage: "Reported",
          label: `Reported to ${departmentReports.length} Department(s)`,
          detail: departmentReports.map((d) => d.department).join(", "),
          timestamp: now
        }
      ],
      severity,
      priority_score: priorityScore,
      priority_level: priorityLevel,
      priority_factors: priorityFactors,
      source: detectedSource,
      source_confidence: sourceConfidence,
      source_credibility: credibility,
      sos_detected: isSos,
      transcript,
      transcript_verified: transcriptVerified,
      translations,
      status: "New",
      created_at: now,
      updated_at: now
    };

    incidents.unshift(newInc);
    saveIncidentsToFile();

    logSystemEvent("INCIDENT_CLASSIFIED", `Classified as ${incidentType} [Priority: ${priorityScore} (${priorityLevel})] at ${newInc.location}`, newInc.id);
    logSystemEvent(
      "DEPARTMENT_REPORTED",
      `Incident #${newInc.id} automatically reported to: ${departmentReports.map((d) => d.department).join(", ")}`,
      newInc.id
    );
    logSystemEvent("DATABASE_INSERT", `Incident #${newInc.id} written to persistent storage.`, newInc.id);
    logSystemEvent("WEBSOCKET_BROADCAST", `Real-time push sent to all active dashboard monitors.`, newInc.id);

    broadcastToClients({
      type: "NEW_INCIDENT",
      incident: newInc,
      ai_analysis: {
        transcript,
        transcript_verified: transcriptVerified,
      translations,
        incident_type: incidentType,
        location: locResult,
        priority_score: priorityScore,
        priority_factors: priorityFactors,
        department_reports: departmentReports,
        sos_detected: isSos,
        source: detectedSource,
        credibility
      },
      timestamp: now
    });

    res.status(201).json(newInc);
  } catch (err: any) {
    console.error("AI Analysis error:", err);
    res.status(500).json({ error: "Intelligence analysis failed", details: err.message });
  }
};

app.post("/api/ai/analyze-radio", analyzeRadioHandler);

// Preset simulation trigger
app.post("/api/radio/simulate", async (req, res) => {
  const presets = [
    {
      source: "OP-007",
      transcript: "Control, we have a major fire near Eluru Main Bridge. Around twenty people are affected and multiple trapped near the west pillar. We need fire service and ambulance immediately! Over."
    },
    {
      source: "PCR-12",
      transcript: "Base, PCR-12 reporting. Multi-vehicle road accident on Connaught Place outer circle. 6 passengers injured, traffic locked. Requesting police backup and two ambulances. Over."
    },
    {
      source: "FIRE-UNIT-1",
      transcript: "Mayday Mayday! Building collapse reported near Mumbai Marine Drive. Approximately 12 residents trapped in debris. Send heavy rescue teams and emergency medical units immediately! Out."
    },
    {
      source: "HQ",
      transcript: "All units, VVIP convoy movement active along New Delhi central corridor. Clear protocol lane and report checkpoint clearances. Standing by."
    },
    {
      source: "AIR-AMB-01",
      transcript: "Emergency control, Air-Amb-01. Flood evacuation in progress near Vijayawada Prakasam Barrage. 14 people stranded on rooftop, hoisting into medical chopper. Need ground triage team ready. Over."
    },
    {
      source: "OP-007",
      transcript: "Control, toxic chemical fumes detected at industrial pipeline near London Bridge shipping dock. 8 workers unconscious. Deploy Hazmat unit and ambulances right away! Over."
    }
  ];

  const selected = req.body.presetIndex !== undefined && presets[req.body.presetIndex]
    ? presets[req.body.presetIndex]
    : presets[Math.floor(Math.random() * presets.length)];

  // Reuse the analysis handler directly without internal Express routing
  return analyzeRadioHandler({ body: selected }, res);
});

// Export clean source code as a downloadable ZIP archive
app.get("/api/export-source", (_req, res) => {
  const rootDir = process.cwd();
  const tmpZip = path.join(os.tmpdir(), `radar-ai-source-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.zip`);
  const pyScript = [
    "import os, sys, fnmatch, zipfile",
    "root, out_path = sys.argv[1], sys.argv[2]",
    "exclude_dirs = {'node_modules', 'dist', 'build', 'coverage', '.git', '__pycache__'}",
    "exclude_pats = ['*.pyc', '*.pyo', '*.pyd', '*.zip', '*.backup*', '*.before-*', '*.log', '*-log.txt', '.DS_Store']",
    "with zipfile.ZipFile(out_path, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:",
    "    for dirpath, dirnames, filenames in os.walk(root):",
    "        dirnames[:] = sorted(d for d in dirnames if d not in exclude_dirs)",
    "        for fname in sorted(filenames):",
    "            if fname.startswith('.env') and fname != '.env.example':",
    "                continue",
    "            if any(fnmatch.fnmatch(fname, p) for p in exclude_pats):",
    "                continue",
    "            full_path = os.path.join(dirpath, fname)",
    "            if os.path.abspath(full_path) == os.path.abspath(out_path):",
    "                continue",
    "            rel_path = os.path.relpath(full_path, root)",
    "            zf.write(full_path, arcname=os.path.join('radar-ai', rel_path))",
  ].join("\n");

  execFile("python3", ["-c", pyScript, rootDir, tmpZip], { timeout: 15000 }, (err) => {
    if (err) {
      fs.promises.unlink(tmpZip).catch(() => {});
      return res.status(500).json({ error: "Failed to package source archive", details: err.message });
    }
    res.download(tmpZip, "radar-ai-source.zip", () => {
      fs.promises.unlink(tmpZip).catch(() => {});
    });
  });
});

// ----------------- VITE MIDDLEWARE / STATIC SERVING -----------------
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: { server }
      },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server.listen(PORT, HOST, () => {
    console.log(`RADAR-AI server running on http://${HOST}:${PORT}`);
  });
}

startServer();
