import { Incident, Stats, SystemStatus, AudioStatus, EventLogItem, FilterState } from "../types";

export async function fetchIncidents(filters?: Partial<FilterState>): Promise<Incident[]> {
  const params = new URLSearchParams();
  if (filters?.severity && filters.severity !== "All") params.append("severity", filters.severity);
  if (filters?.status && filters.status !== "All") params.append("status", filters.status);
  if (filters?.incident_type && filters.incident_type !== "All") params.append("incident_type", filters.incident_type);
  if (filters?.search) params.append("search", filters.search);
  if (filters?.sos !== null && filters?.sos !== undefined) params.append("sos", String(filters.sos));

  const res = await fetch(`/incidents?${params.toString()}`);
  if (!res.ok) throw new Error("Failed to fetch incidents");
  return res.json();
}

export async function fetchIncidentById(id: number): Promise<Incident> {
  const res = await fetch(`/incidents/${id}`);
  if (!res.ok) throw new Error(`Failed to fetch incident ${id}`);
  return res.json();
}

export async function updateIncidentStatus(id: number, status: string, notes?: string): Promise<Incident> {
  const res = await fetch(`/incidents/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status, description: notes })
  });
  if (!res.ok) throw new Error("Failed to update incident status");
  return res.json();
}

export async function deleteIncident(id: number): Promise<void> {
  const res = await fetch(`/incidents/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete incident");
}

export async function fetchStats(): Promise<Stats> {
  const res = await fetch("/stats");
  if (!res.ok) throw new Error("Failed to fetch stats");
  return res.json();
}

export async function fetchSystemStatus(): Promise<SystemStatus> {
  const res = await fetch("/system/status");
  if (!res.ok) throw new Error("Failed to fetch system status");
  return res.json();
}

export async function fetchAudioStatus(): Promise<AudioStatus> {
  const res = await fetch("/audio/status");
  if (!res.ok) throw new Error("Failed to fetch audio status");
  return res.json();
}

export async function fetchEventLogs(): Promise<EventLogItem[]> {
  const res = await fetch("/api/events");
  if (!res.ok) throw new Error("Failed to fetch event logs");
  return res.json();
}

export async function analyzeRadioTransmission(
  transcript: string,
  source?: string,
  audioBase64?: string,
  audioMimeType?: string
): Promise<Incident> {
  const res = await fetch("/api/ai/analyze-radio", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ transcript, source, audioBase64, audioMimeType })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.details || err.error || "Failed to analyze radio transmission");
  }
  return res.json();
}

export async function updateIncidentDepartments(
  id: number,
  payload: {
    addDepartment?: string;
    department?: string;
    status?: "Reported" | "Acknowledged" | "Dispatched";
  }
): Promise<Incident> {
  const res = await fetch(`/incidents/${id}/departments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error("Failed to update department dispatch status");
  return res.json();
}

export class RadioWebSocketClient {
  private ws: WebSocket | null = null;
  private reconnectTimer: any = null;
  private listeners: ((data: any) => void)[] = [];
  private url: string;

  constructor() {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    this.url = `${protocol}//${window.location.host}/ws`;
  }

  connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    try {
      this.ws = new WebSocket(this.url);

      this.ws.onopen = () => {
        // Send initial ping
        this.send({ type: "PING" });
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.listeners.forEach((fn) => fn(data));
        } catch (e) {
          console.error("WS Parse error:", e);
        }
      };

      this.ws.onclose = () => {
        this.scheduleReconnect();
      };

      this.ws.onerror = () => {
        this.ws?.close();
      };
    } catch (err) {
      console.error("WS Connection error:", err);
      this.scheduleReconnect();
    }
  }

  subscribe(listener: (data: any) => void) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  send(data: any) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  private scheduleReconnect() {
    if (!this.reconnectTimer) {
      this.reconnectTimer = setTimeout(() => {
        this.reconnectTimer = null;
        this.connect();
      }, 3000);
    }
  }

  disconnect() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}
