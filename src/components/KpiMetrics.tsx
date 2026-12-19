import React from "react";
import { AlertOctagon, Flame, ShieldAlert, Activity, BellRing, Calendar } from "lucide-react";
import { Stats } from "../types";

interface KpiMetricsProps {
  stats: Stats | null;
  onFilterClick?: (filterType: string, value: any) => void;
}

export const KpiMetrics: React.FC<KpiMetricsProps> = ({ stats, onFilterClick }) => {
  const cards = [
    {
      id: "kpi-total",
      label: "Total Incidents",
      value: stats?.total ?? 0,
      subtext: "Logged across frequencies",
      icon: <Activity className="w-5 h-5 text-indigo-400" />,
      border: "border-slate-800",
      textColor: "text-slate-100",
      glow: "hover:border-indigo-500/50",
      filterType: "all",
      filterValue: "All"
    },
    {
      id: "kpi-critical",
      label: "Critical Incidents",
      value: stats?.critical ?? 0,
      subtext: "Priority 85+ / Mass hazard",
      icon: <Flame className="w-5 h-5 text-rose-500 animate-pulse" />,
      border: "border-rose-900/60 bg-rose-950/20",
      textColor: "text-rose-400",
      glow: "hover:border-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.1)]",
      filterType: "severity",
      filterValue: "Critical"
    },
    {
      id: "kpi-high",
      label: "High Priority",
      value: stats?.high ?? 0,
      subtext: "Priority 65-84 / Rapid response",
      icon: <ShieldAlert className="w-5 h-5 text-amber-400" />,
      border: "border-amber-900/50 bg-amber-950/20",
      textColor: "text-amber-300",
      glow: "hover:border-amber-500",
      filterType: "severity",
      filterValue: "High"
    },
    {
      id: "kpi-active",
      label: "Active Incidents",
      value: stats?.active ?? 0,
      subtext: "New / Ack / Dispatched / In Progress",
      icon: <AlertOctagon className="w-5 h-5 text-sky-400" />,
      border: "border-sky-900/50 bg-sky-950/20",
      textColor: "text-sky-300",
      glow: "hover:border-sky-500",
      filterType: "status",
      filterValue: "Active"
    },
    {
      id: "kpi-sos",
      label: "SOS Alerts",
      value: stats?.sos ?? 0,
      subtext: "Mayday / Immediate danger",
      icon: <BellRing className="w-5 h-5 text-rose-400 animate-bounce" />,
      border: "border-rose-800/80 bg-rose-950/30",
      textColor: "text-rose-400 font-black",
      glow: "hover:border-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.2)]",
      filterType: "sos",
      filterValue: true
    },
    {
      id: "kpi-today",
      label: "Today's Transmissions",
      value: stats?.today ?? 0,
      subtext: "Detected last 24 hours",
      icon: <Calendar className="w-5 h-5 text-emerald-400" />,
      border: "border-emerald-900/40 bg-emerald-950/20",
      textColor: "text-emerald-300",
      glow: "hover:border-emerald-500",
      filterType: "today",
      filterValue: "Today"
    }
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
      {cards.map((card) => (
        <div
          key={card.id}
          id={card.id}
          onClick={() => onFilterClick && onFilterClick(card.filterType, card.filterValue)}
          className={`cursor-pointer rounded-xl border ${card.border} ${card.glow} p-3.5 flex flex-col justify-between transition-all duration-200 bg-slate-900/60 backdrop-blur-sm group hover:-translate-y-0.5`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-medium text-slate-400 tracking-wide uppercase">
              {card.label}
            </span>
            <div className="p-1.5 rounded-lg bg-slate-950/60 border border-slate-800">
              {card.icon}
            </div>
          </div>
          <div className="mt-2.5">
            <div className={`text-2xl lg:text-3xl font-bold font-mono tracking-tight ${card.textColor}`}>
              {card.value}
            </div>
            <p className="text-[11px] font-mono text-slate-500 mt-1 truncate">
              {card.subtext}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};
