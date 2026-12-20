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
import { useLanguage } from "../utils/LanguageContext";

interface TopStatusBarProps {
  systemStatus: SystemStatus | null;
  audioStatus: AudioStatus | null;
  isListening: boolean;
  onToggleListening: () => void;
  activeTab: "overview" | "analytics" | "audit";
  onTabChange: (tab: "overview" | "analytics" | "audit") => void;
}

const labels = {
  en: {
    command: "TACTICAL COMMAND",
    subtitle: "LIVE RADIO EMERGENCY DETECTION & COMMAND",
    audio: "Audio",
    database: "Database",
    backend: "Backend",
    websocket: "WebSocket",
    map: "Command Map",
    analytics: "Analytics",
    audit: "Audit Log",
    start: "Start Listening",
    stop: "Stop Listening",
    language: "Language"
  },
  te: {
    command: "వ్యూహాత్మక కమాండ్",
    subtitle: "లైవ్ రేడియో అత్యవసర గుర్తింపు మరియు నియంత్రణ",
    audio: "ఆడియో",
    database: "డేటాబేస్",
    backend: "బ్యాకెండ్",
    websocket: "వెబ్‌సాకెట్",
    map: "కమాండ్ మ్యాప్",
    analytics: "విశ్లేషణ",
    audit: "ఆడిట్ లాగ్",
    start: "వినడం ప్రారంభించండి",
    stop: "వినడం ఆపండి",
    language: "భాష"
  },
  hi: {
    command: "सामरिक कमांड",
    subtitle: "लाइव रेडियो आपातकालीन पहचान और नियंत्रण",
    audio: "ऑडियो",
    database: "डेटाबेस",
    backend: "बैकएंड",
    websocket: "वेबसॉकेट",
    map: "कमांड मैप",
    analytics: "विश्लेषण",
    audit: "ऑडिट लॉग",
    start: "सुनना शुरू करें",
    stop: "सुनना बंद करें",
    language: "भाषा"
  }
};

export const TopStatusBar: React.FC<TopStatusBarProps> = ({
  systemStatus,
  isListening,
  onToggleListening,
  activeTab,
  onTabChange
}) => {
  const { language, setLanguage } = useLanguage();
  const t = labels[language];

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
          <span className={`w-2 h-2 rounded-full ${
            isOnline ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] animate-pulse" : "bg-slate-500"
          }`} />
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
                {t.command}
              </span>
            </div>
            <p className="text-xs text-slate-400 font-mono flex items-center gap-2">
              <span>{t.subtitle}</span>
              <span className="text-slate-600">•</span>
              <span className="text-emerald-400">CH-1: 462.125 MHz [FM-UHF]</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          {getStatusBadge(t.audio, isListening ? "LISTENING" : "STANDBY", <Mic className="w-3.5 h-3.5" />)}
          {getStatusBadge(t.database, systemStatus?.database, <Database className="w-3.5 h-3.5" />)}
          {getStatusBadge(t.backend, systemStatus?.backend, <Server className="w-3.5 h-3.5" />)}
          {getStatusBadge(t.websocket, systemStatus?.websocket, <Wifi className="w-3.5 h-3.5" />)}
        </div>

        <div className="flex items-center gap-2 justify-end flex-wrap">
          <select
            aria-label={t.language}
            value={language}
            onChange={(e) => setLanguage(e.target.value as "en" | "te" | "hi")}
            className="bg-slate-900 border border-slate-700 text-slate-200 rounded-lg px-2.5 py-2 text-xs font-mono outline-none focus:border-amber-500"
          >
            <option value="en">English</option>
            <option value="te">తెలుగు</option>
            <option value="hi">हिन्दी</option>
          </select>

          <div className="flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono">
            <button
              id="tab-btn-overview"
              onClick={() => onTabChange("overview")}
              className={`px-3 py-1.5 rounded-md transition-all ${
                activeTab === "overview" ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {t.map}
            </button>
            <button
              id="tab-btn-analytics"
              onClick={() => onTabChange("analytics")}
              className={`px-3 py-1.5 rounded-md transition-all ${
                activeTab === "analytics" ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {t.analytics}
            </button>
            <button
              id="tab-btn-audit"
              onClick={() => onTabChange("audit")}
              className={`px-3 py-1.5 rounded-md transition-all ${
                activeTab === "audit" ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {t.audit}
            </button>
          </div>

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
                <span>{t.stop}</span>
              </>
            ) : (
              <>
                <Mic className="w-3.5 h-3.5" />
                <span>{t.start}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
