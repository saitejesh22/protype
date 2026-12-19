import React from "react";
import { EventLogItem } from "../types";
import { ScrollText, Terminal, Clock, Radio, CheckCircle, Database } from "lucide-react";

interface EventLogPanelProps {
  logs: EventLogItem[];
  onClearLogs?: () => void;
}

export const EventLogPanel: React.FC<EventLogPanelProps> = ({ logs, onClearLogs }) => {
  const formatTime = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    } catch {
      return iso;
    }
  };

  const getStageColor = (stage: string) => {
    switch (stage) {
      case "AUDIO_DETECTED":
        return "text-sky-400 bg-sky-950/80 border-sky-800";
      case "TRANSCRIPT_GENERATED":
        return "text-amber-400 bg-amber-950/80 border-amber-800";
      case "INCIDENT_CLASSIFIED":
        return "text-rose-400 bg-rose-950/80 border-rose-800";
      case "DATABASE_INSERT":
      case "INCIDENT_CREATED":
        return "text-emerald-400 bg-emerald-950/80 border-emerald-800";
      case "WEBSOCKET_BROADCAST":
        return "text-indigo-400 bg-indigo-950/80 border-indigo-800";
      default:
        return "text-slate-400 bg-slate-900 border-slate-800";
    }
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/80 backdrop-blur-sm p-5 font-mono text-slate-200 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
            <Terminal className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider">
              System Audit Trail & Telemetry
            </h3>
            <p className="text-xs text-slate-400">
              Deterministic log of end-to-end intelligence execution stages.
            </p>
          </div>
        </div>

        <div className="text-xs text-slate-500">
          Total Logs: <strong className="text-slate-300">{logs.length}</strong>
        </div>
      </div>

      {/* Log Feed */}
      <div className="space-y-2 max-h-[600px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-800">
        {logs.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500">No events logged yet.</div>
        ) : (
          logs.map((log) => (
            <div
              key={log.id}
              className="p-3 rounded-lg bg-slate-950/80 border border-slate-800/80 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:border-slate-700 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border shrink-0 ${getStageColor(
                    log.stage
                  )}`}
                >
                  {log.stage}
                </span>
                <span className="text-slate-200">{log.message}</span>
                {log.incident_id && (
                  <span className="px-1.5 py-0.2 rounded text-[10px] bg-slate-800 text-amber-300 font-bold">
                    Ref #{log.incident_id}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 text-slate-500 text-[11px] shrink-0">
                <Clock className="w-3 h-3" />
                <span>{formatTime(log.timestamp)}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
