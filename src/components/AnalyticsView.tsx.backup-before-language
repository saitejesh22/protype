import React from "react";
import { Stats, Incident } from "../types";
import { BarChart3, PieChart, TrendingUp, AlertTriangle, Users, Layers } from "lucide-react";

interface AnalyticsViewProps {
  stats: Stats | null;
  incidents: Incident[];
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ stats, incidents }) => {
  const total = incidents.length || 1;

  // Compute resource requirements breakdown
  const resourceCounts: Record<string, number> = {};
  incidents.forEach((inc) => {
    inc.resources_required?.forEach((r) => {
      resourceCounts[r] = (resourceCounts[r] || 0) + 1;
    });
  });

  const sortedResources = Object.entries(resourceCounts).sort((a, b) => b[1] - a[1]);

  // Compute priority ranges
  const priorityBuckets = {
    "Critical (85-100)": incidents.filter((i) => i.priority_score >= 85).length,
    "High (65-84)": incidents.filter((i) => i.priority_score >= 65 && i.priority_score < 85).length,
    "Medium (40-64)": incidents.filter((i) => i.priority_score >= 40 && i.priority_score < 65).length,
    "Low (<40)": incidents.filter((i) => i.priority_score < 40).length
  };

  // Severity counts
  const criticalCount = stats?.critical ?? 0;
  const highCount = stats?.high ?? 0;
  const mediumCount = stats?.medium ?? 0;
  const lowCount = stats?.low ?? 0;

  return (
    <div className="space-y-6 font-mono text-slate-200">
      {/* Top Banner */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-amber-400" />
            <span>Emergency Tactical Intelligence & Incident Analytics</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-time aggregate data synthesized from continuous radio monitoring channels.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800">
            <span className="text-slate-500">TOTAL SAMPLES: </span>
            <strong className="text-amber-400">{incidents.length}</strong>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800">
            <span className="text-slate-500">SOS RATIO: </span>
            <strong className="text-rose-400">
              {((((stats?.sos ?? 0) / total) * 100) || 0).toFixed(1)}%
            </strong>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Incident Type Breakdown */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-xs">
              <span className="font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-400" />
                <span>Incidents by Classification</span>
              </span>
              <span className="text-slate-500">Frequency</span>
            </div>

            <div className="mt-4 space-y-3">
              {stats?.by_type && Object.keys(stats.by_type).length > 0 ? (
                Object.entries(stats.by_type).map(([type, rawCount]) => {
                  const count = Number(rawCount);
                  const pct = Math.round((count / total) * 100);
                  return (
                    <div key={type} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-300 font-semibold">{type}</span>
                        <span className="text-amber-400 font-bold">
                          {count} <span className="text-slate-500 font-normal">({pct}%)</span>
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                        <div
                          className="h-full bg-gradient-to-r from-amber-500 to-rose-500 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-xs text-slate-500">No incident types recorded yet.</div>
              )}
            </div>
          </div>
        </div>

        {/* Severity Distribution */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-xs">
              <span className="font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <PieChart className="w-4 h-4 text-rose-400" />
                <span>Severity Tier Proportions</span>
              </span>
              <span className="text-slate-500">Triage Tier</span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-900/60">
                <span className="text-[11px] text-rose-400 uppercase font-bold">Critical</span>
                <div className="text-2xl font-black text-rose-400 mt-1">{criticalCount}</div>
                <div className="text-[10px] text-rose-500/80 mt-1">
                  {Math.round((criticalCount / total) * 100)}% of total
                </div>
              </div>

              <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-900/60">
                <span className="text-[11px] text-amber-300 uppercase font-bold">High</span>
                <div className="text-2xl font-black text-amber-300 mt-1">{highCount}</div>
                <div className="text-[10px] text-amber-500/80 mt-1">
                  {Math.round((highCount / total) * 100)}% of total
                </div>
              </div>

              <div className="p-4 rounded-xl bg-yellow-950/20 border border-yellow-900/50">
                <span className="text-[11px] text-yellow-300 uppercase font-bold">Medium</span>
                <div className="text-2xl font-black text-yellow-300 mt-1">{mediumCount}</div>
                <div className="text-[10px] text-yellow-500/80 mt-1">
                  {Math.round((mediumCount / total) * 100)}% of total
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-[11px] text-slate-400 uppercase font-bold">Low</span>
                <div className="text-2xl font-black text-slate-300 mt-1">{lowCount}</div>
                <div className="text-[10px] text-slate-500 mt-1">
                  {Math.round((lowCount / total) * 100)}% of total
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Priority Score Distribution */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-xs">
            <span className="font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span>Priority Score Ranges (0 - 100)</span>
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {Object.entries(priorityBuckets).map(([label, count]) => {
              const pct = Math.round((count / total) * 100);
              return (
                <div key={label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">{label}</span>
                    <span className="font-bold text-slate-200">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                    <div
                      className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Agency Resource Dispatch Demand */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-xs">
            <span className="font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-400" />
              <span>Emergency Agency Dispatch Demands</span>
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {sortedResources.length > 0 ? (
              sortedResources.map(([resource, count]) => (
                <div
                  key={resource}
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 flex items-center gap-2 text-xs"
                >
                  <span className="text-slate-300 font-semibold">{resource}:</span>
                  <span className="px-2 py-0.5 rounded bg-sky-950 text-sky-300 font-bold border border-sky-800">
                    {count} dispatches
                  </span>
                </div>
              ))
            ) : (
              <div className="text-xs text-slate-500">No resources dispatched yet.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
