import React from "react";
import { Search, Filter, BellRing, X } from "lucide-react";
import { FilterState } from "../types";

interface FiltersAndSearchProps {
  filters: FilterState;
  onFilterChange: (newFilters: FilterState) => void;
  incidentTypes: string[];
  statusCounts?: Record<string, number>;
}

const SEVERITIES = ["All", "Critical", "High", "Medium", "Low"];
const STATUSES = ["All", "New", "Acknowledged", "Dispatched", "In Progress", "Resolved"];

export const FiltersAndSearch: React.FC<FiltersAndSearchProps> = ({
  filters,
  onFilterChange,
  incidentTypes,
  statusCounts
}) => {
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onFilterChange({ ...filters, search: e.target.value });
  };

  const handleSeverityChange = (sev: string) => {
    onFilterChange({ ...filters, severity: sev });
  };

  const handleStatusChange = (st: string) => {
    onFilterChange({ ...filters, status: st });
  };

  const handleTypeChange = (t: string) => {
    onFilterChange({ ...filters, incident_type: t });
  };

  const handleSosToggle = () => {
    onFilterChange({
      ...filters,
      sos: filters.sos === true ? null : true
    });
  };

  const handleClearFilters = () => {
    onFilterChange({
      search: "",
      severity: "All",
      status: "All",
      incident_type: "All",
      sos: null
    });
  };

  const hasActiveFilters =
    filters.search !== "" ||
    filters.severity !== "All" ||
    filters.status !== "All" ||
    filters.incident_type !== "All" ||
    filters.sos !== null;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 backdrop-blur-sm p-3.5 flex flex-col gap-3 font-mono text-xs">
      {/* Top row: Search Bar & SOS toggle & Clear */}
      <div className="flex flex-col sm:flex-row items-center gap-2">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="filter-search-input"
            type="text"
            value={filters.search}
            onChange={handleSearchChange}
            placeholder="Search by location, keyword, callsign, transcript..."
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>

        {/* SOS only button */}
        <button
          id="filter-sos-btn"
          onClick={handleSosToggle}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border font-bold transition-colors shrink-0 w-full sm:w-auto justify-center ${
            filters.sos === true
              ? "bg-rose-950 text-rose-300 border-rose-600 shadow-[0_0_10px_rgba(244,63,94,0.3)]"
              : "bg-slate-950 text-slate-400 border-slate-800 hover:text-rose-400 hover:border-slate-700"
          }`}
        >
          <BellRing className={`w-3.5 h-3.5 ${filters.sos ? "text-rose-400 animate-bounce" : ""}`} />
          <span>SOS Only</span>
        </button>

        {/* Incident Type Select */}
        <select
          id="filter-type-select"
          value={filters.incident_type}
          onChange={(e) => handleTypeChange(e.target.value)}
          className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 font-bold focus:outline-none focus:border-amber-500 shrink-0 w-full sm:w-auto"
        >
          <option value="All">All Incident Types</option>
          {incidentTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>

        {hasActiveFilters && (
          <button
            onClick={handleClearFilters}
            className="flex items-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition-colors shrink-0"
            title="Reset filters"
          >
            <X className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Reset</span>
          </button>
        )}
      </div>

      {/* Bottom row: Severity & Status Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/60">
        {/* Severity pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          <span className="text-slate-500 mr-1 flex items-center gap-1">
            <Filter className="w-3 h-3" />
            <span>Severity:</span>
          </span>
          {SEVERITIES.map((sev) => (
            <button
              key={sev}
              onClick={() => handleSeverityChange(sev)}
              className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all ${
                filters.severity === sev
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                  : "text-slate-400 hover:text-slate-200 bg-slate-950/60 border border-slate-800/80"
              }`}
            >
              {sev}
            </button>
          ))}
        </div>

        {/* Status pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          <span className="text-slate-500 mr-1">Status:</span>
          {STATUSES.map((st) => {
            const count = statusCounts?.[st];
            return (
              <button
                key={st}
                onClick={() => handleStatusChange(st)}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-all flex items-center gap-1 shrink-0 ${
                  filters.status === st
                    ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 font-bold"
                    : "text-slate-400 hover:text-slate-200 bg-slate-950/60 border border-slate-800/80"
                }`}
              >
                <span>{st}</span>
                {typeof count === "number" && (
                  <span className="text-[10px] opacity-80">({count})</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
