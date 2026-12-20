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

export interface Incident {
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
  severity: "Critical" | "High" | "Medium" | "Low" | string;
  priority_score: number;
  priority_level: "Critical" | "High" | "Medium" | "Low" | string;
  priority_factors: string[];
  source: string;
  source_confidence: number;
  source_credibility: "High" | "Medium" | "Low" | "Unverified" | string;
  sos_detected: boolean;
  transcript: string;
  transcript_verified?: boolean;
  translations?: {
    english: string;
    telugu: string;
    hindi: string;
  };
  status: "New" | "Acknowledged" | "Dispatched" | "In Progress" | "Resolved" | "False / Unverified" | string;
  created_at: string;
  updated_at: string;
}

export interface Stats {
  total: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  active: number;
  sos: number;
  today: number;
  by_type: Record<string, number>;
  by_severity: Record<string, number>;
  by_hour: Record<string, number>;
}

export interface SystemStatus {
  audio_input: string;
  ai_engine: string;
  speech_recognition: string;
  backend: string;
  database: string;
  websocket: string;
  uptime_seconds: number;
  active_listeners: number;
}

export interface AudioStatus {
  listening: boolean;
  device_name: string;
  sample_rate: number;
  noise_floor_db: number;
  speech_threshold_db: number;
  vad_active: boolean;
  buffer_seconds: number;
}

export interface EventLogItem {
  id: number;
  stage: string;
  message: string;
  incident_id?: number;
  timestamp: string;
}

export interface FilterState {
  search: string;
  severity: string;
  status: string;
  incident_type: string;
  sos: boolean | null;
}
