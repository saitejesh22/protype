import React, { useEffect, useRef, useState } from "react";
import {
  X,
  MapPin,
  Flame,
  ShieldCheck,
  CheckCircle2,
  FileText,
  Sparkles,
  TrendingUp,
  Ambulance,
  Radio,
  Building2,
  Send,
  Clock,
  Activity
} from "lucide-react";
import { Incident } from "../types";

interface IncidentDetailModalProps {
  incident: Incident | null;
  onClose: () => void;
  onUpdateStatus: (id: number, newStatus: string) => Promise<void> | void;
  onDepartmentAction?: (
    id: number,
    payload: { addDepartment?: string; department?: string; status?: "Reported" | "Acknowledged" | "Dispatched" }
  ) => Promise<void>;
}

const STATUS_OPTIONS = [
  "New",
  "Acknowledged",
  "Dispatched",
  "In Progress",
  "Resolved",
  "False / Unverified"
];

const DEPARTMENT_OPTIONS = [
  "Fire & Rescue Department",
  "Emergency Medical Services (EMS)",
  "Police & Law Enforcement",
  "Traffic Police & Highway Patrol",
  "Disaster Response Force (NDRF / SDRF)",
  "Electricity & Power Utility Board",
  "Municipal & Public Works Department",
  "Hazmat & Pollution Control",
  "Railway Safety & RPF",
  "Aviation & Air Rescue Authority",
  "Forest & Wildlife Department",
  "District Emergency Operations Center (DEOC)"
];

const PROGRESS_STAGES = ["New", "Acknowledged", "Dispatched", "In Progress", "Resolved"] as const;

export const IncidentDetailModal: React.FC<IncidentDetailModalProps> = ({
  incident,
  onClose,
  onUpdateStatus,
  onDepartmentAction
}) => {
  const [selectedStatus, setSelectedStatus] = useState(incident?.status || "New");
  const [isSaving, setIsSaving] = useState(false);
  const [newDepartment, setNewDepartment] = useState(DEPARTMENT_OPTIONS[0]);
  const [deptSaving, setDeptSaving] = useState(false);
  const [ackFeedback, setAckFeedback] = useState<string | null>(null);
  const progressSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (incident) {
      setSelectedStatus(incident.status);
    }
  }, [incident?.id, incident?.status]);

  useEffect(() => {
    setAckFeedback(null);
  }, [incident?.id]);

  if (!incident) return null;

  const handleStatusSave = async (overrideStatus?: string) => {
    const nextStatus = overrideStatus || selectedStatus;
    setIsSaving(true);
    try {
      await onUpdateStatus(incident.id, nextStatus);
      setSelectedStatus(nextStatus);
      setAckFeedback(`Incident progressed to "${nextStatus}" at ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`);
      progressSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddDepartment = async () => {
    if (!onDepartmentAction || !newDepartment.trim()) return;
    setDeptSaving(true);
    try {
      await onDepartmentAction(incident.id, { addDepartment: newDepartment.trim() });
      setAckFeedback(`Reported incident to ${newDepartment.trim()}`);
    } finally {
      setDeptSaving(false);
    }
  };

  const handleUpdateDeptStatus = async (department: string, status: "Reported" | "Acknowledged" | "Dispatched") => {
    if (!onDepartmentAction) return;
    setDeptSaving(true);
    try {
      await onDepartmentAction(incident.id, { department, status });
      setAckFeedback(`${department} marked "${status}" — response progress updated.`);
      progressSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } finally {
      setDeptSaving(false);
    }
  };

  const currentStageIndex = Math.max(
    0,
    PROGRESS_STAGES.findIndex((s) => s.toLowerCase() === incident.status.toLowerCase())
  );
  const progressPercent = incident.status === "False / Unverified" ? 100 : Math.round(((currentStageIndex + 1) / PROGRESS_STAGES.length) * 100);

  return (
    <div
      id="incident-detail-modal-overlay"
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        id="incident-detail-modal"
        className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col text-slate-100 font-mono scrollbar-thin scrollbar-thumb-slate-700"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 sticky top-0 bg-slate-900/95 backdrop-blur-md z-10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <Flame className="w-6 h-6 text-rose-500" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-bold">INCIDENT #{incident.id}</span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wider ${
                    incident.severity === "Critical"
                      ? "bg-rose-950 text-rose-300 border-rose-700"
                      : "bg-amber-950 text-amber-300 border-amber-700"
                  }`}
                >
                  {incident.severity}
                </span>
                {incident.sos_detected && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-950 text-rose-400 border border-rose-800">
                    SOS CONFIRMED
                  </span>
                )}
              </div>
              <h2 className="text-xl font-bold text-slate-100 tracking-wide mt-0.5">
                {incident.incident_type}
              </h2>
            </div>
          </div>

          <button
            id="modal-close-btn"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6">
          {/* Explainable AI Decision Box: "WHY PRIORITY X?" */}
          <div className="rounded-xl border border-amber-500/40 bg-gradient-to-br from-amber-950/20 via-slate-900 to-slate-950 p-4">
            <div className="flex items-center justify-between pb-2 border-b border-amber-500/20">
              <span className="text-xs font-bold text-amber-400 flex items-center gap-2 tracking-wider uppercase">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>PRIORITY BREAKDOWN: WHY PRIORITY {incident.priority_score}?</span>
              </span>
              <div className="text-sm font-black text-rose-400">
                SCORE: {incident.priority_score} / 100 ({incident.priority_level.toUpperCase()})
              </div>
            </div>

            <div className="mt-3 space-y-1.5">
              {incident.priority_factors && incident.priority_factors.length > 0 ? (
                incident.priority_factors.map((factor, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 text-xs text-slate-200 bg-slate-950/60 px-3 py-1.5 rounded-md border border-slate-800/80 font-medium"
                  >
                    <TrendingUp className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>{factor}</span>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-400">Standard operational severity weighting.</div>
              )}
            </div>
          </div>

          {/* Location & Coordinates Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col justify-between">
              <div>
                <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  <span>Geographic Location</span>
                </span>
                <div className="text-base font-bold text-slate-100 mt-1">{incident.location}</div>
                <div className="text-xs text-slate-400 mt-1">
                  Confidence:{" "}
                  <strong
                    className={
                      incident.location_confidence === "High"
                        ? "text-emerald-400"
                        : incident.location_confidence === "Unresolved"
                        ? "text-rose-400"
                        : "text-amber-400"
                    }
                  >
                    {incident.location_confidence}
                  </strong>
                </div>
              </div>
              <div className="text-xs text-slate-400 font-mono mt-3 pt-2 border-t border-slate-800/80">
                {incident.latitude !== null && incident.longitude !== null ? (
                  <span>
                    Lat: <strong className="text-slate-200">{incident.latitude.toFixed(4)}</strong>, Lon:{" "}
                    <strong className="text-slate-200">{incident.longitude.toFixed(4)}</strong>
                  </span>
                ) : (
                  <span className="text-amber-400">Coordinates pending dynamic field triangulation</span>
                )}
              </div>
            </div>

            {/* Source & Credibility Section */}
            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col justify-between">
              <div>
                <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Transmission Source</span>
                </span>
                <div className="text-base font-bold text-slate-100 mt-1 flex items-center gap-2">
                  <span>{incident.source}</span>
                  <span className="px-2 py-0.5 rounded text-[10px] bg-indigo-950 border border-indigo-700 text-indigo-300">
                    CALLSIGN
                  </span>
                </div>
                <div className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                  <span>Credibility:</span>
                  <strong className="text-emerald-400">{incident.source_credibility}</strong>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                </div>
              </div>
              <div className="text-xs text-slate-400 mt-3 pt-2 border-t border-slate-800/80 truncate">
                Source Confidence: {(incident.source_confidence * 100).toFixed(0)}% • Radio Verification
              </div>
            </div>
          </div>

          {/* Casualties & Impact Breakdown */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 text-center">
              <span className="text-[10px] text-slate-500 uppercase">People Affected</span>
              <div className="text-xl font-bold text-amber-300 mt-1">{incident.people_affected}</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 text-center">
              <span className="text-[10px] text-slate-500 uppercase">Injured</span>
              <div className="text-xl font-bold text-rose-400 mt-1">{incident.people_injured}</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 text-center">
              <span className="text-[10px] text-slate-500 uppercase">Missing</span>
              <div className="text-xl font-bold text-yellow-300 mt-1">{incident.people_missing}</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 text-center">
              <span className="text-[10px] text-slate-500 uppercase">Fatalities</span>
              <div className="text-xl font-bold text-slate-300 mt-1">{incident.deaths}</div>
            </div>
          </div>

          {/* Incident Response Progress & Live Workflow */}
          <div
            id="response-progress-section"
            ref={progressSectionRef}
            className="rounded-xl border border-sky-500/35 bg-slate-950/80 p-4 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-800">
              <span className="text-xs font-bold text-sky-400 uppercase tracking-wider flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-sky-400" />
                <span>Response Progress • Stage {currentStageIndex + 1} of {PROGRESS_STAGES.length} ({incident.status})</span>
              </span>
              <span className="text-xs font-bold text-emerald-400">{progressPercent}% Complete</span>
            </div>

            {ackFeedback && (
              <div className="px-3 py-2 rounded-lg bg-emerald-950/60 border border-emerald-700/70 text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{ackFeedback}</span>
              </div>
            )}

            {/* Progress Bar & 5-Stage Stepper */}
            <div className="space-y-2.5">
              <div className="w-full h-2 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 via-sky-500 to-emerald-500 transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {PROGRESS_STAGES.map((stage, idx) => {
                  const isDone = idx < currentStageIndex || (idx === PROGRESS_STAGES.length - 1 && incident.status === "Resolved");
                  const isCurrent = idx === currentStageIndex && incident.status !== "Resolved";
                  return (
                    <button
                      key={stage}
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleStatusSave(stage)}
                      className={`px-2 py-2 rounded-lg border text-[10px] font-bold uppercase tracking-wide flex flex-col items-center gap-1 transition-all ${
                        isDone
                          ? "bg-emerald-950/60 border-emerald-700 text-emerald-300"
                          : isCurrent
                          ? "bg-sky-950/80 border-sky-500 text-sky-200 ring-1 ring-sky-500/40"
                          : "bg-slate-900/70 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                      }`}
                      title={`Advance status to ${stage}`}
                    >
                      <span>{idx + 1}. {stage}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* How It's Happening — Live Progress Timeline */}
            {incident.progress_timeline && incident.progress_timeline.length > 0 && (
              <div className="pt-2 border-t border-slate-800/80 space-y-2">
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span>How Response Is Progressing</span>
                </div>
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {incident.progress_timeline.map((step, i) => (
                    <div
                      key={`${step.stage}-${i}`}
                      className="flex items-start justify-between gap-3 px-2.5 py-1.5 rounded bg-slate-900/80 border border-slate-800/70 text-[11px]"
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase shrink-0 border ${
                            step.stage === "Acknowledged"
                              ? "bg-sky-950 text-sky-300 border-sky-700"
                              : step.stage === "Dispatched" || step.stage === "Resolved"
                              ? "bg-emerald-950 text-emerald-300 border-emerald-700"
                              : "bg-amber-950 text-amber-300 border-amber-700"
                          }`}
                        >
                          {step.stage}
                        </span>
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-200">{step.label}</div>
                          <div className="text-slate-400 truncate">{step.detail}</div>
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-500 shrink-0">
                        {new Date(step.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Reported to Related Departments */}
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/15 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-emerald-500/20">
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-emerald-400" />
                <span>Reported to Related Departments ({incident.department_reports?.length || 0})</span>
              </span>

              {onDepartmentAction && (
                <div className="flex items-center gap-1.5">
                  <select
                    aria-label="Select department to notify"
                    value={newDepartment}
                    onChange={(e) => setNewDepartment(e.target.value)}
                    className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-[11px] text-slate-200 focus:outline-none focus:border-emerald-500"
                  >
                    {DEPARTMENT_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddDepartment}
                    disabled={deptSaving}
                    className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-[11px] font-bold flex items-center gap-1 transition-colors shrink-0"
                  >
                    <Send className="w-3 h-3" />
                    <span>Report Dept</span>
                  </button>
                </div>
              )}
            </div>

            {incident.department_reports && incident.department_reports.length > 0 ? (
              <div className="space-y-2">
                {incident.department_reports.map((rep) => {
                  const deptStage = rep.status === "Dispatched" ? 3 : rep.status === "Acknowledged" ? 2 : 1;
                  return (
                    <div
                      key={rep.id}
                      className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 flex flex-col gap-2"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold text-slate-100">{rep.department}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold border uppercase ${
                                rep.status === "Dispatched"
                                  ? "bg-emerald-950 text-emerald-300 border-emerald-700"
                                  : rep.status === "Acknowledged"
                                  ? "bg-sky-950 text-sky-300 border-sky-700"
                                  : "bg-amber-950 text-amber-300 border-amber-700"
                              }`}
                            >
                              {rep.status}
                            </span>
                            <span className="text-[10px] text-slate-500">
                              Reported {new Date(rep.reported_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 truncate">{rep.summary}</p>
                        </div>

                        {onDepartmentAction && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={deptSaving || rep.status === "Acknowledged" || rep.status === "Dispatched"}
                              onClick={() => handleUpdateDeptStatus(rep.department, "Acknowledged")}
                              className="px-2.5 py-1 rounded bg-sky-950/70 hover:bg-sky-800/80 disabled:opacity-40 text-[10px] font-bold text-sky-300 border border-sky-700/70 transition-colors"
                            >
                              Acknowledge
                            </button>
                            <button
                              type="button"
                              disabled={deptSaving || rep.status === "Dispatched"}
                              onClick={() => handleUpdateDeptStatus(rep.department, "Dispatched")}
                              className="px-2.5 py-1 rounded bg-emerald-950/70 hover:bg-emerald-800/80 disabled:opacity-40 text-[10px] font-bold text-emerald-300 border border-emerald-700/70 transition-colors"
                            >
                              Dispatched
                            </button>
                          </div>
                        )}
                      </div>

                      {/* 3-step Department Progress Bar */}
                      <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-slate-800/60 text-[10px]">
                        <div className="flex items-center gap-1 text-emerald-400">
                          <span className="w-2 h-2 rounded-full bg-emerald-400" />
                          <span>1. Reported</span>
                        </div>
                        <div className={`flex items-center gap-1 ${deptStage >= 2 ? "text-sky-300 font-semibold" : "text-slate-500"}`}>
                          <span className={`w-2 h-2 rounded-full ${deptStage >= 2 ? "bg-sky-400" : "bg-slate-700"}`} />
                          <span>
                            2. Acknowledged{rep.acknowledged_at ? ` (${new Date(rep.acknowledged_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })})` : ""}
                          </span>
                        </div>
                        <div className={`flex items-center gap-1 ${deptStage >= 3 ? "text-emerald-300 font-semibold" : "text-slate-500"}`}>
                          <span className={`w-2 h-2 rounded-full ${deptStage >= 3 ? "bg-emerald-400" : "bg-slate-700"}`} />
                          <span>
                            3. Dispatched{rep.dispatched_at ? ` (${new Date(rep.dispatched_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })})` : ""}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs text-slate-400">No departments notified yet.</div>
            )}
          </div>

          {/* Required Resources */}
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 mb-2">
              <Ambulance className="w-3.5 h-3.5 text-sky-400" />
              <span>Coordinated Response Units</span>
            </span>
            <div className="flex flex-wrap gap-2">
              {incident.resources_required && incident.resources_required.length > 0 ? (
                incident.resources_required.map((res, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1.5 rounded-lg bg-sky-950/70 border border-sky-700/60 text-sky-300 text-xs font-semibold flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3 h-3 text-sky-400" />
                    <span>{res}</span>
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-500">No external agencies requested.</span>
              )}
            </div>
          </div>

          {/* Exact Spoken Radio Transcript */}
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-amber-400" />
                <span>Verbatim Spoken Radio Transcript</span>
              </span>
              {incident.transcript_verified && (
                <span className="px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-700/60 text-[10px] font-bold text-emerald-300 uppercase">
                  Audio Verified
                </span>
              )}
            </div>
            <p className="text-xs text-slate-200 leading-relaxed bg-slate-900/90 p-3 rounded-lg border border-slate-800/80 italic font-mono">
              "{incident.transcript}"
            </p>
            {incident.description && (
              <p className="text-xs text-slate-400 mt-2 font-mono">
                <strong>Incident Summary:</strong> {incident.description}
              </p>
            )}
          </div>

          {/* Operational Status Workflow Control */}
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
                Operational Status Workflow
              </span>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Dispatch, triage, and incident resolution tracking
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                id="incident-status-select"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 text-xs font-mono font-bold focus:outline-none focus:border-amber-500"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>

              <button
                id="update-status-btn"
                onClick={() => handleStatusSave()}
                disabled={isSaving || selectedStatus === incident.status}
                className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-slate-950 text-xs font-bold font-mono transition-all"
              >
                {isSaving ? "Saving..." : "Update Status"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
