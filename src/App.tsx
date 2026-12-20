import { Login } from "./components/Login";
import React, { useEffect, useState, useRef, useMemo, useCallback } from "react";
import { TopStatusBar } from "./components/TopStatusBar";
import { KpiMetrics } from "./components/KpiMetrics";
import { LiveAudioPanel } from "./components/LiveAudioPanel";
import { IncidentMap } from "./components/IncidentMap";
import { IncidentFeed } from "./components/IncidentFeed";
import { FiltersAndSearch } from "./components/FiltersAndSearch";
import { IncidentDetailModal } from "./components/IncidentDetailModal";
import { AnalyticsView } from "./components/AnalyticsView";
import { EventLogPanel } from "./components/EventLogPanel";
import {
  Incident,
  Stats,
  SystemStatus,
  AudioStatus,
  EventLogItem,
  FilterState
} from "./types";
import {
  fetchIncidents,
  fetchStats,
  fetchSystemStatus,
  fetchAudioStatus,
  fetchEventLogs,
  updateIncidentStatus,
  updateIncidentDepartments,
  analyzeRadioTransmission,
  RadioWebSocketClient
} from "./services/api";
import { LiveRadioAudioEngine, AudioMetrics } from "./services/audioDetector";
import { AlertOctagon, Flame, X, BellRing } from "lucide-react";

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => localStorage.getItem("radar_authenticated") === "true");
  const [loginPassword, setLoginPassword] = useState("");

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [audioStatus, setAudioStatus] = useState<AudioStatus | null>(null);
  const [eventLogs, setEventLogs] = useState<EventLogItem[]>([]);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [focusedIncident, setFocusedIncident] = useState<Incident | null>(null);

  const [activeTab, setActiveTab] = useState<"overview" | "analytics" | "audit">("overview");
  const [isListening, setIsListening] = useState(false);
  const [pendingAnalyses, setPendingAnalyses] = useState(0);
  const isAnalyzing = pendingAnalyses > 0;
  const [audioMetrics, setAudioMetrics] = useState<AudioMetrics | null>(null);
  const [alertBanner, setAlertBanner] = useState<{ message: string; severity: string } | null>(null);

  const [filters, setFilters] = useState<FilterState>({
    search: "",
    severity: "All",
    status: "All",
    incident_type: "All",
    sos: null
  });

  const audioEngineRef = useRef<LiveRadioAudioEngine | null>(null);
  const wsClientRef = useRef<RadioWebSocketClient | null>(null);

  // Load Initial Data
  const loadData = useCallback(async () => {
    try {
      const [incData, statsData, sysData, audData, logsData] = await Promise.all([
        fetchIncidents(),
        fetchStats(),
        fetchSystemStatus(),
        fetchAudioStatus(),
        fetchEventLogs()
      ]);
      setIncidents(incData);
      setStats(statsData);
      setSystemStatus(sysData);
      setAudioStatus(audData);
      setEventLogs(logsData);
    } catch (err) {
      console.error("Error loading system data:", err);
    }
  }, []);

  // Filtered incidents
  const filteredIncidents = useMemo(() => {
    return incidents.filter((inc) => {
      if (filters.severity !== "All" && inc.severity.toLowerCase() !== filters.severity.toLowerCase()) {
        return false;
      }
      if (filters.status !== "All") {
        if (filters.status === "Active") {
          if (!["New", "Acknowledged", "Dispatched", "In Progress"].includes(inc.status)) return false;
        } else if (filters.status === "Acknowledged") {
          const isStatusAck = inc.status.toLowerCase() === "acknowledged";
          const hasDeptAck = Boolean(inc.department_reports?.some((d) => d.status === "Acknowledged"));
          if (!isStatusAck && !hasDeptAck) return false;
        } else if (inc.status.toLowerCase() !== filters.status.toLowerCase()) {
          return false;
        }
      }
      if (filters.incident_type !== "All" && inc.incident_type.toLowerCase() !== filters.incident_type.toLowerCase()) {
        return false;
      }
      if (filters.sos !== null && inc.sos_detected !== filters.sos) {
        return false;
      }
      if (filters.search) {
        const q = filters.search.toLowerCase();
        const matches =
          inc.location.toLowerCase().includes(q) ||
          inc.incident_type.toLowerCase().includes(q) ||
          inc.transcript.toLowerCase().includes(q) ||
          inc.source.toLowerCase().includes(q) ||
          (inc.description && inc.description.toLowerCase().includes(q));
        if (!matches) return false;
      }
      return true;
    });
  }, [incidents, filters]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      All: incidents.length,
      New: 0,
      Acknowledged: 0,
      Dispatched: 0,
      "In Progress": 0,
      Resolved: 0
    };
    for (const inc of incidents) {
      if (inc.status === "New") counts.New++;
      if (inc.status === "Acknowledged" || inc.department_reports?.some((d) => d.status === "Acknowledged")) {
        counts.Acknowledged++;
      }
      if (inc.status === "Dispatched") counts.Dispatched++;
      if (inc.status === "In Progress") counts["In Progress"]++;
      if (inc.status === "Resolved") counts.Resolved++;
    }
    return counts;
  }, [incidents]);

  // Unique incident types for filter dropdown
  const uniqueIncidentTypes = useMemo(() => {
    const set = new Set<string>();
    incidents.forEach((i) => {
      if (i.incident_type) set.add(i.incident_type);
    });
    return Array.from(set).sort();
  }, [incidents]);

  // Initialize Audio Engine and WebSocket on Mount
  useEffect(() => {
    loadData();

    // Setup WebSocket
    const ws = new RadioWebSocketClient();
    ws.connect();
    wsClientRef.current = ws;

    const unsubscribe = ws.subscribe((data) => {
      if (data.type === "NEW_INCIDENT") {
        const newInc = data.incident as Incident;
        setIncidents((prev) => [newInc, ...prev.filter((i) => i.id !== newInc.id)]);
        if (newInc.latitude !== null && newInc.longitude !== null) {
          setFocusedIncident(newInc);
        }

        // Trigger alert banner including reported departments
        const deptNames = newInc.department_reports?.map((d) => d.department).slice(0, 3).join(", ");
        setAlertBanner({
          message: `NEW EMERGENCY: ${newInc.incident_type.toUpperCase()} at ${newInc.location} [Priority ${newInc.priority_score}]${deptNames ? ` • Reported to: ${deptNames}` : ""}`,
          severity: newInc.severity
        });

        // Refresh stats
        fetchStats().then(setStats).catch(() => {});
      } else if (data.type === "INCIDENT_UPDATED") {
        const updated = data.incident as Incident;
        setIncidents((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        setSelectedIncident((prev) => (prev?.id === updated.id ? updated : prev));
        setFocusedIncident((prev) => (prev?.id === updated.id ? updated : prev));
        fetchStats().then(setStats).catch(() => {});
      } else if (data.type === "EVENT_LOG") {
        setEventLogs((prev) => [data.event, ...prev.slice(0, 100)]);
      }
    });

    // Setup Audio Engine
    const engine = new LiveRadioAudioEngine();
    audioEngineRef.current = engine;

    engine.onMetricsUpdate((metrics) => {
      setAudioMetrics(metrics);
    });

    engine.onTransmissionComplete(async (transcript, _metrics, audioPayload) => {
      setPendingAnalyses((c) => c + 1);
      try {
        const res = await analyzeRadioTransmission(
          transcript,
          "Baofeng Operator",
          audioPayload?.audioBase64,
          audioPayload?.audioMimeType
        );
        if (res.transcript) {
          engine.updateLastCompletedTranscript(res.transcript);
        }
        setIncidents((prev) => [res, ...prev.filter((i) => i.id !== res.id)]);
        if (res.latitude !== null && res.longitude !== null) {
          setFocusedIncident(res);
          setActiveTab("overview");
        }
        fetchStats().then(setStats).catch(() => {});
      } catch (err) {
        console.error("Failed to analyze voice transmission:", err);
      } finally {
        setPendingAnalyses((c) => Math.max(0, c - 1));
      }
    });

    return () => {
      unsubscribe();
      ws.disconnect();
      if (engine) engine.stopListening();
    };
  }, [loadData]);

  // Toggle Live Audio Listening
  const handleToggleListening = async () => {
    if (!audioEngineRef.current) return;

    if (isListening) {
      audioEngineRef.current.stopListening();
      setIsListening(false);
    } else {
      const success = await audioEngineRef.current.startListening();
      if (success) {
        setIsListening(true);
      }
    }
  };

  // Manual transmission handler
  const handleSendManual = async (text: string, source: string) => {
    setPendingAnalyses((c) => c + 1);
    try {
      const res = await analyzeRadioTransmission(text, source);
      setIncidents((prev) => [res, ...prev.filter((i) => i.id !== res.id)]);
      if (res.latitude !== null && res.longitude !== null) {
        setFocusedIncident(res);
        setActiveTab("overview");
      }
      fetchStats().then(setStats).catch(() => {});
    } catch (err) {
      console.error("Manual analysis failed:", err);
    } finally {
      setPendingAnalyses((c) => Math.max(0, c - 1));
    }
  };

  const handleSelectIncident = useCallback((inc: Incident) => {
    setSelectedIncident(inc);
    if (inc.latitude !== null && inc.longitude !== null) {
      setFocusedIncident(inc);
    }
  }, []);

  // Incident status updater
  const handleUpdateStatus = async (id: number, newStatus: string) => {
    try {
      const updated = await updateIncidentStatus(id, newStatus);
      setIncidents((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      setSelectedIncident(updated);
      fetchStats().then(setStats).catch(() => {});
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  };

  // Department reporting / status updater
  const handleDepartmentAction = async (
    id: number,
    payload: { addDepartment?: string; department?: string; status?: "Reported" | "Acknowledged" | "Dispatched" }
  ) => {
    try {
      const updated = await updateIncidentDepartments(id, payload);
      setIncidents((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      setSelectedIncident(updated);
      setFocusedIncident((prev) => (prev?.id === updated.id ? updated : prev));
      fetchStats().then(setStats).catch(() => {});
    } catch (err) {
      console.error("Failed to update department dispatch:", err);
    }
  };

  // Quick Acknowledge from IncidentFeed card -> marks Acknowledged & opens Acknowledged section + detail progress
  const handleQuickAcknowledge = async (inc: Incident) => {
    try {
      const updated = await updateIncidentStatus(inc.id, "Acknowledged");
      setIncidents((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      setSelectedIncident(updated);
      if (updated.latitude !== null && updated.longitude !== null) {
        setFocusedIncident(updated);
      }
      setFilters((prev) => ({ ...prev, status: "Acknowledged" }));
      fetchStats().then(setStats).catch(() => {});
    } catch (err) {
      console.error("Quick acknowledge failed:", err);
    }
  };

  // KPI Card click filter
  const handleKpiFilterClick = (filterType: string, value: any) => {
    if (filterType === "severity") {
      setFilters((prev) => ({ ...prev, severity: value }));
    } else if (filterType === "status") {
      setFilters((prev) => ({ ...prev, status: value }));
    } else if (filterType === "sos") {
      setFilters((prev) => ({ ...prev, sos: prev.sos ? null : true }));
    } else if (filterType === "all") {
      setFilters({
        search: "",
        severity: "All",
        status: "All",
        incident_type: "All",
        sos: null
      });
    }
  };

  if (!isAuthenticated) {
    return <Login onLogin={() => { localStorage.setItem("radar_authenticated", "true"); setIsAuthenticated(true); }} />;
  }
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-amber-500 selection:text-slate-950">
      {/* Live Emergency Banner */}
      {alertBanner && (
        <div
          id="alert-banner"
          className={`px-4 py-2 text-xs font-mono font-bold flex items-center justify-between transition-all ${
            alertBanner.severity === "Critical"
              ? "bg-rose-600 text-white shadow-[0_0_20px_rgba(225,29,72,0.6)] animate-pulse"
              : "bg-amber-500 text-slate-950"
          }`}
        >
          <div className="flex items-center gap-2 max-w-7xl mx-auto w-full">
            <BellRing className="w-4 h-4 animate-bounce shrink-0" />
            <span>{alertBanner.message}</span>
          </div>
          <button onClick={() => setAlertBanner(null)} className="p-1 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Status Bar */}
      <TopStatusBar
        systemStatus={systemStatus}
        audioStatus={audioStatus}
        isListening={isListening}
        onToggleListening={handleToggleListening}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      <div className="flex justify-end px-4 pt-3">
        <button
          onClick={() => {
            localStorage.removeItem("radar_authenticated");
            setIsAuthenticated(false);
            setLoginPassword("");
          }}
          className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:border-amber-400 hover:text-amber-400"
        >
          LOGOUT
        </button>
      </div>
      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 flex flex-col gap-6">
        {/* KPI Metrics */}
        <KpiMetrics stats={stats} onFilterClick={handleKpiFilterClick} />

        {/* Live Audio Oscilloscope & AI Analysis Engine */}
        <LiveAudioPanel
          audioEngine={audioEngineRef.current}
          audioMetrics={audioMetrics}
          isListening={isListening}
          onSendManualTranscript={handleSendManual}
          isAnalyzing={isAnalyzing}
        />

        {/* Tab Views */}
        {activeTab === "overview" && (
          <div className="flex flex-col gap-4">
            {/* Search & Filters */}
            <FiltersAndSearch
              filters={filters}
              onFilterChange={setFilters}
              incidentTypes={uniqueIncidentTypes}
              statusCounts={statusCounts}
            />

            {/* Split View: Tactical Map (7 cols) + Incident Feed (5 cols) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-7 h-[640px]">
                <IncidentMap
                  incidents={filteredIncidents}
                  selectedIncident={selectedIncident}
                  focusedIncident={focusedIncident}
                  onSelectIncident={handleSelectIncident}
                />
              </div>

              <div className="lg:col-span-5 h-[640px]">
                <IncidentFeed
                  incidents={filteredIncidents}
                  onSelectIncident={handleSelectIncident}
                  selectedIncidentId={selectedIncident?.id}
                  activeStatusFilter={filters.status}
                  onClearStatusFilter={() => setFilters((prev) => ({ ...prev, status: "All" }))}
                  onAcknowledgeIncident={handleQuickAcknowledge}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === "analytics" && (
          <AnalyticsView stats={stats} incidents={incidents} />
        )}

        {activeTab === "audit" && (
          <EventLogPanel logs={eventLogs} />
        )}
      </main>

      {/* Incident Detail Modal */}
      {selectedIncident && (
        <IncidentDetailModal
          incident={selectedIncident}
          onClose={() => setSelectedIncident(null)}
          onUpdateStatus={handleUpdateStatus}
          onDepartmentAction={handleDepartmentAction}
        />
      )}

      {/* Tactical Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 px-4 py-3 text-center text-xs font-mono text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>RADAR-AI ACTIVE • CONTINUOUS EMERGENCY RADIO LISTENER</span>
          </div>
          <div className="text-slate-400">
            AUDIO BANDWIDTH: 300-3400Hz • VAD SENSITIVITY: ADAPTIVE • REAL-TIME DISPATCH READY
          </div>
        </div>
      </footer>
    </div>
  );
}
