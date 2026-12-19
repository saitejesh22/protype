import React from "react";
import {
  Radio,
  Mic,
  Database,
  Server,
  Wifi,
  Square
} from "lucide-react";
import { SystemStatus, AudioStatus } from "../types";

interface TopStatusBarProps {
  systemStatus: SystemStatus | null;
  audioStatus: AudioStatus | null;
  isListening: boolean;
  onToggleListening: () => void;
  activeTab: "overview" | "analytics" | "audit";
  onTabChange: (tab: "overview" | "analytics" | "audit") => void;
}

export const TopStatusBar: React.FC<TopStatusBarProps> = ({
  systemStatus,
  isListening,
  onToggleListening,
  activeTab,
  onTabChange
}) => {
  const getStatusBadge = (name: string, statusText: string | undefined, icon: React.ReactNode) => {
    const isOnline = statusText?.includes("ONLINE") || statusText === "LISTENING";
    return (
      <div
        id={`status-${name.toLowerCase().replace(/\s+/g, "-")}`}
        className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900/90 border border-slate-800 text-xs font-mono"
      >
        <span className="text-slate-400">{icon}</span>
        <span className="text-slate-300 font-medium hidden lg:inline">{name}:</span>
        <div className="flex items-center gap-1">
          <span
            className={`w-2 h-2 rounded-full ${
              isOnline ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] animate-pulse" : "bg-slate-500"
            }`}
          />
          <span className={isOnline ? "text-emerald-400" : "text-slate-300"}>
            {statusText || "ONLINE"}
          </span>
        </div>
      </div>
    );
  };

  return (
    <header className="border-b border-slate-800/80 bg-slate-950/95 backdrop-blur-md sticky top-0 z-40 px-4 py-2.5">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Brand & Subtitle */}
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-br from-amber-500/20 via-rose-500/20 to-indigo-600/20 border border-amber-500/30 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.15)]">
            <Radio className="w-5 h-5 animate-pulse text-amber-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-wider text-slate-100 uppercase font-mono">
                RADAR<span className="text-amber-400">-AI</span>
              </h1>
              <span className="px-2 py-0.5 text-[10px] font-mono tracking-widest uppercase bg-amber-500/10 border border-amber-500/30 text-amber-300 rounded font-bold">
                TACTICAL COMMAND
              </span>
            </div>
            <p className="text-xs text-slate-400 font-mono flex items-center gap-2">
              <span>LIVE RADIO EMERGENCY DETECTION & COMMAND</span>
              <span className="text-slate-600">•</span>
              <span className="text-emerald-400">CH-1: 462.125 MHz [FM-UHF]</span>
            </p>
          </div>
        </div>

        {/* System Health Indicators */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          {getStatusBadge("Audio", isListening ? "LISTENING" : "STANDBY", <Mic className="w-3.5 h-3.5" />)}
          {getStatusBadge("Database", systemStatus?.database, <Database className="w-3.5 h-3.5" />)}
          {getStatusBadge("Backend", systemStatus?.backend, <Server className="w-3.5 h-3.5" />)}
          {getStatusBadge("WebSocket", systemStatus?.websocket, <Wifi className="w-3.5 h-3.5" />)}
        </div>

        {/* Navigation & Live Controls */}
        <div className="flex items-center gap-2 justify-end">
          {/* View switcher */}
          <div className="flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono">
            <button
              id="tab-btn-overview"
              onClick={() => onTabChange("overview")}
              className={`px-3 py-1.5 rounded-md transition-all ${
                activeTab === "overview"
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Command Map
            </button>
            <button
              id="tab-btn-analytics"
              onClick={() => onTabChange("analytics")}
              className={`px-3 py-1.5 rounded-md transition-all ${
                activeTab === "analytics"
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Analytics
            </button>
            <button
              id="tab-btn-audit"
              onClick={() => onTabChange("audit")}
              className={`px-3 py-1.5 rounded-md transition-all ${
                activeTab === "audit"
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Audit Log
            </button>
          </div>

          {/* Live Mic / Sound card Listen toggle */}
          <button
            id="toggle-listening-btn"
            onClick={onToggleListening}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all shadow-md ${
              isListening
                ? "bg-rose-600 hover:bg-rose-500 text-white shadow-[0_0_12px_rgba(225,29,72,0.4)]"
                : "bg-emerald-600 hover:bg-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.3)]"
            }`}
          >
            {isListening ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop Listening</span>
              </>
            ) : (
              <>
                <Mic className="w-3.5 h-3.5" />
                <span>Start Listening</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
