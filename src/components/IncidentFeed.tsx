import React, { useState } from "react";
import {
  Flame,
  AlertTriangle,
  Clock,
  MapPin,
  Users,
  ShieldCheck,
  ChevronRight,
  ArrowUpDown,
  BellRing
} from "lucide-react";
import { Incident } from "../types";
import { useLanguage } from "../utils/LanguageContext";

interface IncidentFeedProps {
  incidents: Incident[];
  onSelectIncident: (incident: Incident) => void;
  selectedIncidentId?: number;
  activeStatusFilter?: string;
  onClearStatusFilter?: () => void;
  onAcknowledgeIncident?: (incident: Incident) => void;
}

const STAGE_ORDER = ["New", "Acknowledged", "Dispatched", "In Progress", "Resolved"];

export const IncidentFeed: React.FC<IncidentFeedProps> = ({
  incidents,
  onSelectIncident,
  selectedIncidentId,
  activeStatusFilter = "All",
  onClearStatusFilter,
  onAcknowledgeIncident
}) => {
  const [sortBy, setSortBy] = useState<"priority" | "time">("priority");

  const { language } = useLanguage();

  const labels = {
    en: {
      title: "Active Incident Stream", records: "Records", sort: "Sort:",
      priority: "Priority", recent: "Recent", section: "Section",
      showAll: "Show All", empty: "No incidents currently in the",
      viewAll: "View All Incidents", affected: "affected", injured: "injured",
      reported: "Reported:", departments: "depts", more: "more",
      progress: "Progress:", acknowledged: "depts ack", source: "Source:",
      acknowledge: "Acknowledge"
    },
    te: {
      title: "à°•à±à°°à°¿à°¯à°¾à°¶à±€à°² à°¸à°‚à°˜à°Ÿà°¨à°² à°¸à°®à°¾à°šà°¾à°°à°‚", records: "à°°à°¿à°•à°¾à°°à±à°¡à±à°²à±", sort: "à°•à±à°°à°®à°‚:",
      priority: "à°ªà±à°°à°¾à°§à°¾à°¨à±à°¯à°¤", recent: "à°‡à°Ÿà±€à°µà°²à°¿", section: "à°µà°¿à°­à°¾à°—à°‚",
      showAll: "à°…à°¨à±à°¨à±€ à°šà±‚à°ªà°¿à°‚à°šà±", empty: "à°ªà±à°°à°¸à±à°¤à±à°¤à°‚ à°¸à°‚à°˜à°Ÿà°¨à°²à± à°²à±‡à°µà±:",
      viewAll: "à°…à°¨à±à°¨à°¿ à°¸à°‚à°˜à°Ÿà°¨à°²à± à°šà±‚à°¡à°‚à°¡à°¿", affected: "à°ªà±à°°à°­à°¾à°µà°¿à°¤à±à°²à±", injured: "à°—à°¾à°¯à°ªà°¡à°¿à°¨à°µà°¾à°°à±",
      reported: "à°¨à°¿à°µà±‡à°¦à°¿à°‚à°šà°¿à°¨à°µà°¿:", departments: "à°¶à°¾à°–à°²à±", more: "à°®à°°à°¿à°¨à±à°¨à°¿",
      progress: "à°ªà±à°°à±‹à°—à°¤à°¿:", acknowledged: "à°¶à°¾à°–à°² à°…à°‚à°—à±€à°•à°¾à°°à°‚", source: "à°®à±‚à°²à°‚:",
      acknowledge: "à°…à°‚à°—à±€à°•à°°à°¿à°‚à°šà±"
    },
    hi: {
      title: "à¤¸à¤•à¥à¤°à¤¿à¤¯ à¤˜à¤Ÿà¤¨à¤¾ à¤¸à¥‚à¤šà¥€", records: "à¤°à¤¿à¤•à¥‰à¤°à¥à¤¡", sort: "à¤•à¥à¤°à¤®:",
      priority: "à¤ªà¥à¤°à¤¾à¤¥à¤®à¤¿à¤•à¤¤à¤¾", recent: "à¤¹à¤¾à¤²à¤¿à¤¯à¤¾", section: "à¤…à¤¨à¥à¤­à¤¾à¤—",
      showAll: "à¤¸à¤­à¥€ à¤¦à¤¿à¤–à¤¾à¤à¤‚", empty: "à¤µà¤°à¥à¤¤à¤®à¤¾à¤¨ à¤®à¥‡à¤‚ à¤•à¥‹à¤ˆ à¤˜à¤Ÿà¤¨à¤¾ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆ:",
      viewAll: "à¤¸à¤­à¥€ à¤˜à¤Ÿà¤¨à¤¾à¤à¤‚ à¤¦à¥‡à¤–à¥‡à¤‚", affected: "à¤ªà¥à¤°à¤­à¤¾à¤µà¤¿à¤¤", injured: "à¤˜à¤¾à¤¯à¤²",
      reported: "à¤°à¤¿à¤ªà¥‹à¤°à¥à¤Ÿ à¤•à¤¿à¤¯à¤¾:", departments: "à¤µà¤¿à¤­à¤¾à¤—", more: "à¤”à¤°",
      progress: "à¤ªà¥à¤°à¤—à¤¤à¤¿:", acknowledged: "à¤µà¤¿à¤­à¤¾à¤— à¤¸à¥à¤µà¥€à¤•à¥ƒà¤¤", source: "à¤¸à¥à¤°à¥‹à¤¤:",
      acknowledge: "à¤¸à¥à¤µà¥€à¤•à¤¾à¤° à¤•à¤°à¥‡à¤‚"
    }
  };

  const t = labels[language];


  const sortedIncidents = [...incidents].sort((a, b) => {
    if (sortBy === "priority") {
      if (b.priority_score !== a.priority_score) {
        return b.priority_score - a.priority_score;
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  const formatTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    } catch {
      return isoString;
    }
  };

  const getSeverityStyle = (severity: string) => {
    switch (severity.toLowerCase()) {
      case "critical":
        return {
          badge: "bg-rose-950 text-rose-300 border-rose-700/80",
          card: "border-rose-900/40 hover:border-rose-600 bg-rose-950/10",
          score: "text-rose-400 font-black"
        };
      case "high":
        return {
          badge: "bg-amber-950 text-amber-300 border-amber-700/70",
          card: "border-amber-900/40 hover:border-amber-600 bg-amber-950/10",
          score: "text-amber-300 font-bold"
        };
      case "medium":
        return {
          badge: "bg-yellow-950 text-yellow-300 border-yellow-700/60",
          card: "border-yellow-900/30 hover:border-yellow-600 bg-yellow-950/10",
          score: "text-yellow-300 font-bold"
        };
      default:
        return {
          badge: "bg-slate-900 text-slate-300 border-slate-700",
          card: "border-slate-800 hover:border-slate-700 bg-slate-950/30",
          score: "text-slate-300 font-bold"
        };
    }
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/80 backdrop-blur-sm p-4 flex flex-col h-full">
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400">
            <Flame className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold font-mono text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <span>{t.title}</span>
              <span className="text-xs font-normal text-slate-400 font-mono">
                ({incidents.length} {t.records})
              </span>
            </h3>
          </div>
        </div>

        {/* Sort Switcher */}
        <div className="flex items-center gap-1.5 text-xs font-mono">
          <span className="text-slate-500 flex items-center gap-1">
            <ArrowUpDown className="w-3 h-3" />
            <span>{t.sort}</span>
          </span>
          <button
            onClick={() => setSortBy("priority")}
            className={`px-2 py-0.5 rounded ${
              sortBy === "priority" ? "bg-amber-500/20 text-amber-300 border border-amber-500/40" : "text-slate-400 hover:text-slate-200"
            }`}
          >{t.priority}</button>
          <button
            onClick={() => setSortBy("time")}
            className={`px-2 py-0.5 rounded ${
              sortBy === "time" ? "bg-amber-500/20 text-amber-300 border border-amber-500/40" : "text-slate-400 hover:text-slate-200"
            }`}
          >{t.recent}</button>
        </div>
      </div>

      {/* Active Status Section Banner */}
      {activeStatusFilter && activeStatusFilter !== "All" && (
        <div className="mt-2.5 px-3 py-2 rounded-lg bg-indigo-950/50 border border-indigo-700/60 flex items-center justify-between gap-2 text-xs font-mono">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-indigo-400 shrink-0" />
            <span className="font-bold text-indigo-200 uppercase tracking-wider truncate">
              {activeStatusFilter} {t.section} ({sortedIncidents.length})
            </span>
          </div>
          {onClearStatusFilter && (
            <button
              type="button"
              onClick={onClearStatusFilter}
              className="text-[11px] text-indigo-300 hover:text-white underline shrink-0"
            >
              {t.showAll}
            </button>
          )}
        </div>
      )}

      {/* Incident List */}
      <div className="mt-3 flex-1 overflow-y-auto space-y-2.5 pr-1 max-h-[580px] scrollbar-thin scrollbar-thumb-slate-800">
        {sortedIncidents.length === 0 ? (
          <div className="py-12 px-4 text-center text-slate-400 font-mono text-xs space-y-2">
            <div>
              {t.empty} <strong className="text-slate-200">{activeStatusFilter}</strong>.
            </div>
            {activeStatusFilter !== "All" && onClearStatusFilter && (
              <button
                type="button"
                onClick={onClearStatusFilter}
                className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 text-[11px]"
              >
                {t.viewAll}
              </button>
            )}
          </div>
        ) : (
          sortedIncidents.map((inc) => {
            const style = getSeverityStyle(inc.severity);
            const isSelected = selectedIncidentId === inc.id;
            const stageIdx = Math.max(0, STAGE_ORDER.findIndex((s) => s.toLowerCase() === inc.status.toLowerCase()));
            const progressPct = inc.status === "False / Unverified" ? 100 : Math.round(((stageIdx + 1) / STAGE_ORDER.length) * 100);
            const ackedDeptsCount = inc.department_reports?.filter((d) => d.status === "Acknowledged" || d.status === "Dispatched").length || 0;
            const totalDeptsCount = inc.department_reports?.length || 0;

            return (
              <div
                key={inc.id}
                id={`incident-card-${inc.id}`}
                onClick={() => onSelectIncident(inc)}
                className={`cursor-pointer rounded-lg border ${style.card} p-3 transition-all duration-200 flex flex-col gap-2 relative ${
                  isSelected ? "ring-2 ring-amber-500/70 border-transparent shadow-[0_0_15px_rgba(245,158,11,0.2)]" : ""
                }`}
              >
                {/* Top Row: Severity Tag, Type, Time */}
                <div className="flex items-center justify-between gap-2 text-xs font-mono">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wider ${style.badge}`}>
                      [{inc.severity}]
                    </span>
                    <h4 className="font-bold text-slate-100 uppercase tracking-wide">
                      {inc.incident_type}
                    </h4>
                    {inc.sos_detected && (
                      <span className="flex items-center gap-1 text-[10px] font-bold text-rose-400 bg-rose-950/80 px-1.5 py-0.2 rounded border border-rose-700/60">
                        <BellRing className="w-2.5 h-2.5" />
                        <span>SOS</span>
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-slate-400">
                    <Clock className="w-3 h-3" />
                    <span>{formatTime(inc.created_at)}</span>
                  </div>
                </div>

                {/* Location */}
                <div className="flex items-center gap-1.5 text-xs font-mono text-slate-300">
                  <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="font-semibold truncate">{inc.location}</span>
                </div>

                {/* Casualties & Resources */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono pt-1 border-t border-slate-800/60">
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <Users className="w-3 h-3 text-slate-500" />
                    <span>
                      <strong className="text-amber-300">{inc.people_affected}</strong> {t.affected}
                    </span>
                    {inc.people_injured > 0 && (
                      <span className="text-rose-400 font-semibold">
                        â€¢ {inc.people_injured} {t.injured}
                      </span>
                    )}
                  </div>

                  {/* Priority Pill */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-slate-500">{t.priority.toUpperCase()}:</span>
                    <span className={`text-sm ${style.score}`}>{inc.priority_score}</span>
                  </div>
                </div>

                {/* Reported Departments */}
                {inc.department_reports && inc.department_reports.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1 mt-0.5">
                    <span className="text-[10px] font-mono text-emerald-400 font-semibold uppercase tracking-wider mr-0.5 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" />
                      <span>{t.reported}</span>
                    </span>
                    {inc.department_reports.slice(0, 2).map((rep) => (
                      <span
                        key={rep.id}
                        className="px-1.5 py-0.5 rounded bg-emerald-950/60 text-[10px] font-mono text-emerald-300 border border-emerald-700/60"
                      >
                        {rep.department}
                      </span>
                    ))}
                    {inc.department_reports.length > 2 && (
                      <span className="text-[10px] font-mono text-emerald-400">
                        +{inc.department_reports.length - 2} {t.departments}
                      </span>
                    )}
                  </div>
                )}

                {/* Resources Chips */}
                {inc.resources_required && inc.resources_required.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-0.5">
                    {inc.resources_required.slice(0, 3).map((res, i) => (
                      <span
                        key={i}
                        className="px-1.5 py-0.5 rounded bg-slate-800/80 text-[10px] font-mono text-slate-300 border border-slate-700/60"
                      >
                        {res}
                      </span>
                    ))}
                    {inc.resources_required.length > 3 && (
                      <span className="text-[10px] font-mono text-slate-500">
                        +{inc.resources_required.length - 3} {t.more}
                      </span>
                    )}
                  </div>
                )}

                {/* Response Progress Bar */}
                <div className="space-y-1 pt-0.5">
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                    <span>
                      {t.progress} <strong className="text-sky-300">{inc.status}</strong> ({stageIdx + 1}/{STAGE_ORDER.length})
                    </span>
                    {totalDeptsCount > 0 && (
                      <span className="text-emerald-400">
                        {ackedDeptsCount}/{totalDeptsCount} {t.acknowledged}
                      </span>
                    )}
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-950 border border-slate-800/80 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 via-sky-500 to-emerald-500 transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                {/* Bottom Source & Status bar */}
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 pt-1">
                  <div className="flex items-center gap-1">
                    <span>{t.source} <strong className="text-slate-300">{inc.source}</strong></span>
                    <span className="text-emerald-400">â€¢ {inc.source_credibility}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {inc.status === "New" && onAcknowledgeIncident && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAcknowledgeIncident(inc);
                        }}
                        className="px-2 py-0.5 rounded bg-sky-600 hover:bg-sky-500 text-white text-[10px] font-bold uppercase transition-colors"
                      >{t.acknowledge}</button>
                    )}
                    <span className="px-1.5 py-0.2 rounded bg-slate-900 border border-slate-800 text-[10px] text-slate-300 uppercase font-semibold">
                      {inc.status}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

