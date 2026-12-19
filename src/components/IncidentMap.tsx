import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { Incident } from "../types";
import { MapPin, Navigation, Maximize2, AlertTriangle, Layers } from "lucide-react";

interface IncidentMapProps {
  incidents: Incident[];
  selectedIncident: Incident | null;
  focusedIncident?: Incident | null;
  onSelectIncident: (incident: Incident) => void;
}

type MapStyle = "street" | "tactical" | "satellite";

const TILE_LAYERS: Record<MapStyle, { url: string; attribution: string; subdomains?: string; label: string }> = {
  street: {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    subdomains: "abc",
    label: "Street"
  },
  tactical: {
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: "abcd",
    label: "Tactical"
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics",
    label: "Satellite"
  }
};

export const IncidentMap: React.FC<IncidentMapProps> = ({
  incidents,
  selectedIncident,
  focusedIncident = null,
  onSelectIncident
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersRef = useRef<{ [id: number]: L.Marker }>({});
  const lastAutoFocusedKeyRef = useRef<string | null>(null);
  const lastSelectedIdRef = useRef<number | null>(null);
  const [mapStyle, setMapStyle] = useState<MapStyle>("street");

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // Center on India / Tactical overview (Eluru coordinates 16.71, 81.09)
    const map = L.map(mapContainerRef.current, {
      center: [16.7107, 81.0952],
      zoom: 6,
      zoomControl: false
    });

    const initial = TILE_LAYERS.street;
    tileLayerRef.current = L.tileLayer(initial.url, {
      attribution: initial.attribution,
      subdomains: initial.subdomains || "abc",
      maxZoom: 19
    }).addTo(map);

    L.control.zoom({ position: "topright" }).addTo(map);

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  // Switch tile layer cleanly when mapStyle changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
    }
    const cfg = TILE_LAYERS[mapStyle];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      subdomains: cfg.subdomains || "abc",
      maxZoom: 19
    }).addTo(map);
  }, [mapStyle]);

  // Update Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear existing markers
    for (const id in markersRef.current) {
      markersRef.current[id]?.remove();
    }
    markersRef.current = {};

    const validIncidents = incidents.filter(
      (inc) => inc.latitude !== null && inc.longitude !== null
    );

    validIncidents.forEach((inc) => {
      const lat = inc.latitude as number;
      const lon = inc.longitude as number;

      const isCritical = inc.severity === "Critical" || inc.sos_detected;
      const isHigh = inc.severity === "High";
      const isSelected = selectedIncident?.id === inc.id || focusedIncident?.id === inc.id;

      let markerBg = "bg-sky-500";
      let pulseRing = "";

      if (isCritical) {
        markerBg = "bg-rose-500";
        pulseRing = `<div class="absolute -inset-2 rounded-full bg-rose-500/40 animate-ping"></div>`;
      } else if (isHigh) {
        markerBg = "bg-amber-500";
        pulseRing = `<div class="absolute -inset-1.5 rounded-full bg-amber-500/30 animate-pulse"></div>`;
      } else if (inc.severity === "Medium") {
        markerBg = "bg-yellow-500";
      }

      const customHtml = `
        <div class="relative flex items-center justify-center cursor-pointer ${
          isSelected ? "scale-125 transition-transform" : ""
        }">
          ${pulseRing}
          <div class="relative w-7 h-7 rounded-full ${markerBg} border-2 border-slate-950 flex items-center justify-center shadow-lg text-[10px] font-mono font-bold text-slate-950">
            ${inc.priority_score}
          </div>
        </div>
      `;

      const customIcon = L.divIcon({
        className: "custom-map-marker",
        html: customHtml,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });

      const marker = L.marker([lat, lon], { icon: customIcon }).addTo(map);

      // Popup Content
      const popupContent = document.createElement("div");
      popupContent.className = "p-2 font-mono text-xs text-slate-200 bg-slate-950 rounded border border-slate-800";
      popupContent.innerHTML = `
        <div class="flex items-center justify-between gap-2 border-b border-slate-800 pb-1 mb-1.5">
          <span class="font-bold text-rose-400 uppercase tracking-wider">${inc.incident_type}</span>
          <span class="px-1.5 py-0.2 rounded text-[10px] font-bold ${
            isCritical ? "bg-rose-950 text-rose-300" : "bg-amber-950 text-amber-300"
          }">${inc.severity}</span>
        </div>
        <div class="font-bold text-slate-100 mb-1">${inc.location}</div>
        <div class="text-[11px] text-slate-400 mb-1">Priority: <strong class="text-rose-400 font-bold">${inc.priority_score}</strong> • Affected: ${inc.people_affected}${inc.people_injured > 0 ? ` • Injured: <strong class="text-amber-300 font-bold">${inc.people_injured}</strong>` : ""}</div>
        <div class="text-[10px] text-slate-500 mb-2">Status: ${inc.status} • Confidence: ${inc.location_confidence}</div>
        <button id="inspect-btn-${inc.id}" class="w-full py-1 bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold rounded text-[11px] transition-colors">
          Inspect Intelligence
        </button>
      `;

      marker.bindPopup(popupContent, {
        className: "dark-map-popup",
        closeButton: false
      });

      marker.on("popupopen", () => {
        const btn = document.getElementById(`inspect-btn-${inc.id}`);
        if (btn) {
          btn.onclick = () => onSelectIncident(inc);
        }
      });

      markersRef.current[inc.id] = marker;
    });

    // Auto-center when an incident is explicitly selected OR when a new incident with a location arrives
    if (selectedIncident && selectedIncident.latitude !== null && selectedIncident.longitude !== null) {
      if (lastSelectedIdRef.current !== selectedIncident.id) {
        lastSelectedIdRef.current = selectedIncident.id;
        lastAutoFocusedKeyRef.current = `${selectedIncident.id}:${selectedIncident.latitude}:${selectedIncident.longitude}`;
        const targetZoom = selectedIncident.location_confidence === "High" ? 15 : 13;
        map.setView([selectedIncident.latitude, selectedIncident.longitude], targetZoom, { animate: true });
        const m = markersRef.current[selectedIncident.id];
        if (m) m.openPopup();
      }
    } else {
      lastSelectedIdRef.current = null;
      if (focusedIncident && focusedIncident.latitude !== null && focusedIncident.longitude !== null) {
        const key = `${focusedIncident.id}:${focusedIncident.latitude}:${focusedIncident.longitude}`;
        if (lastAutoFocusedKeyRef.current !== key) {
          lastAutoFocusedKeyRef.current = key;
          const targetZoom = focusedIncident.location_confidence === "High" ? 15 : 13;
          map.setView([focusedIncident.latitude, focusedIncident.longitude], targetZoom, { animate: true });
          const m = markersRef.current[focusedIncident.id];
          if (m) m.openPopup();
        }
      }
    }
  }, [incidents, selectedIncident, focusedIncident, onSelectIncident]);

  const handleFitAll = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const valid = incidents.filter((i) => i.latitude !== null && i.longitude !== null);
    if (valid.length === 0) return;
    const group = L.featureGroup(
      valid.map((i) => L.marker([i.latitude as number, i.longitude as number]))
    );
    map.fitBounds(group.getBounds().pad(0.2));
  };

  const handleResetToEluru = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.setView([16.7107, 81.0952], 10, { animate: true });
  };

  const unresolvedCount = incidents.filter((i) => i.latitude === null).length;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/80 backdrop-blur-sm p-4 flex flex-col h-full">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-sky-500/10 border border-sky-500/30 text-sky-400">
            <MapPin className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold font-mono text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <span>Live Global Tactical Map</span>
              <span className="text-xs font-normal text-slate-400">
                ({incidents.filter((i) => i.latitude !== null).length} Plotted)
              </span>
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono flex-wrap">
          {/* Layer Switcher */}
          <div className="flex items-center p-0.5 rounded bg-slate-950 border border-slate-800" title="Map layer">
            <Layers className="w-3 h-3 text-slate-400 mx-1.5 hidden sm:block" />
            {(["street", "satellite", "tactical"] as MapStyle[]).map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => setMapStyle(style)}
                className={`px-2 py-0.5 rounded text-[11px] transition-colors ${
                  mapStyle === style
                    ? "bg-sky-600 text-white font-semibold"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {TILE_LAYERS[style].label}
              </button>
            ))}
          </div>

          <button
            onClick={handleFitAll}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
            title="Fit all markers in view"
          >
            <Maximize2 className="w-3 h-3" />
            <span className="hidden sm:inline">Fit Bounds</span>
          </button>
          <button
            onClick={handleResetToEluru}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
            title="Focus Eluru Tactical Sector"
          >
            <Navigation className="w-3 h-3" />
            <span className="hidden sm:inline">Sector View</span>
          </button>
        </div>
      </div>

      {/* Map Container */}
      <div className="relative mt-3 flex-1 min-h-[360px] rounded-lg overflow-hidden border border-slate-800 bg-slate-950">
        <div ref={mapContainerRef} className="w-full h-full" style={{ minHeight: "360px" }} />

        {/* Tactical Map Overlay Legend */}
        <div className="absolute bottom-3 left-3 bg-slate-950/90 border border-slate-800/90 rounded-md p-2 text-[10px] font-mono text-slate-300 z-[1000] flex flex-col gap-1 shadow-lg pointer-events-none">
          <div className="font-bold text-slate-400 uppercase tracking-widest text-[9px] mb-0.5">Priority Indicators</div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            <span>Critical / SOS (85+)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <span>High Priority (65-84)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
            <span>Medium (40-64)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
            <span>Low Priority (&lt;40)</span>
          </div>
        </div>
      </div>

      {/* Unresolved Location Notice */}
      {unresolvedCount > 0 && (
        <div className="mt-2.5 px-3 py-1.5 rounded-lg bg-amber-950/40 border border-amber-800/50 flex items-center justify-between text-xs font-mono text-amber-300">
          <span className="flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            <span>{unresolvedCount} incident(s) pending coordinate resolution (Location: Unresolved).</span>
          </span>
          <span className="text-[10px] text-amber-400 font-semibold uppercase tracking-wider">No Coordinates Fabricated</span>
        </div>
      )}
    </div>
  );
};
