
import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { Incident } from "../types";
import {
  MapPin,
  Navigation,
  Maximize2,
  AlertTriangle,
  Layers
} from "lucide-react";

interface IncidentMapProps {
  incidents: Incident[];
  selectedIncident: Incident | null;
  focusedIncident?: Incident | null;
  onSelectIncident: (incident: Incident) => void;
}

type MapStyle = "street" | "tactical" | "satellite";

const INDIA_CENTER: L.LatLngExpression = [20.5937, 78.9629];
const INDIA_ZOOM = 5;

const TILE_LAYERS: Record<
  MapStyle,
  {
    url: string;
    attribution: string;
    subdomains?: string;
    label: string;
  }
> = {
  street: {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    subdomains: "abc",
    label: "Street"
  },
  tactical: {
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: "abcd",
    label: "Tactical"
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution:
      "Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics",
    label: "Satellite"
  }
};

// Safely read coordinates, including numeric values received as strings.
const getCoordinates = (
  incident: Incident
): [number, number] | null => {
  if (
    incident.latitude === null ||
    incident.latitude === undefined ||
    incident.longitude === null ||
    incident.longitude === undefined
  ) {
    return null;
  }

  const latitude = Number(incident.latitude);
  const longitude = Number(incident.longitude);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }

  // Reject the default 0,0 location because it is not a useful
  // incident location and can create a misleading marker.
  if (latitude === 0 && longitude === 0) {
    return null;
  }

  return [latitude, longitude];
};

const hasValidCoordinates = (incident: Incident): boolean =>
  getCoordinates(incident) !== null;

export const IncidentMap: React.FC<IncidentMapProps> = ({
  incidents,
  selectedIncident,
  focusedIncident = null,
  onSelectIncident
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  const markersRef = useRef<Record<string, L.Marker>>({});
  const lastAutoFocusedKeyRef = useRef<string | null>(null);

  const [mapStyle, setMapStyle] = useState<MapStyle>("street");

  // 1. Initialize the map.
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: INDIA_CENTER,
      zoom: INDIA_ZOOM,
      zoomControl: false,
      preferCanvas: true
    });

    const initialLayer = TILE_LAYERS.street;

    tileLayerRef.current = L.tileLayer(initialLayer.url, {
      attribution: initialLayer.attribution,
      subdomains: initialLayer.subdomains || "abc",
      maxZoom: 19
    }).addTo(map);

    L.control.zoom({
      position: "topright"
    }).addTo(map);

    mapInstanceRef.current = map;

    // Refresh Leaflet after the container has finished laying out.
    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();

      mapInstanceRef.current = null;
      tileLayerRef.current = null;
      markersRef.current = {};
      lastAutoFocusedKeyRef.current = null;
    };
  }, []);

  // 2. Change the map layer.
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
    }

    const config = TILE_LAYERS[mapStyle];

    tileLayerRef.current = L.tileLayer(config.url, {
      attribution: config.attribution,
      subdomains: config.subdomains || "abc",
      maxZoom: 19
    }).addTo(map);

    map.invalidateSize();
  }, [mapStyle]);

  // 3. Draw incident markers and focus the correct incident.
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Remove previous markers.
    Object.values(markersRef.current).forEach((marker) => {
      marker.remove();
    });

    markersRef.current = {};

    const validIncidents = incidents.filter(hasValidCoordinates);

    validIncidents.forEach((incident) => {
      const coordinates = getCoordinates(incident);
      if (!coordinates) return;

      const [latitude, longitude] = coordinates;

      const isCritical =
        incident.severity === "Critical" ||
        Boolean(incident.sos_detected);

      const isHigh = incident.severity === "High";

      const isSelected =
        selectedIncident?.id === incident.id ||
        focusedIncident?.id === incident.id;

      let markerBg = "bg-sky-500";
      let pulseRing = "";

      if (isCritical) {
        markerBg = "bg-rose-500";
        pulseRing =
          '<div class="absolute -inset-2 rounded-full bg-rose-500/40 animate-ping"></div>';
      } else if (isHigh) {
        markerBg = "bg-amber-500";
        pulseRing =
          '<div class="absolute -inset-1.5 rounded-full bg-amber-500/30 animate-pulse"></div>';
      } else if (incident.severity === "Medium") {
        markerBg = "bg-yellow-500";
      }

      const customHtml = `
        <div class="relative flex items-center justify-center cursor-pointer ${
          isSelected ? "scale-125 transition-transform" : ""
        }">
          ${pulseRing}
          <div class="relative w-7 h-7 rounded-full ${markerBg} border-2 border-slate-950 flex items-center justify-center shadow-lg text-[10px] font-mono font-bold text-slate-950">
            ${Number(incident.priority_score) || 0}
          </div>
        </div>
      `;

      const customIcon = L.divIcon({
        className: "custom-map-marker",
        html: customHtml,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });

      const marker = L.marker([latitude, longitude], {
        icon: customIcon,
        keyboard: true,
        title: incident.location || "Incident location"
      }).addTo(map);

      // Build the popup safely using DOM elements.
      const popupContent = document.createElement("div");

      popupContent.className =
        "p-2 font-mono text-xs text-slate-200 bg-slate-950 rounded border border-slate-800";

      const heading = document.createElement("div");
      heading.className =
        "font-bold text-rose-400 uppercase tracking-wider mb-1";
      heading.textContent = incident.incident_type || "Emergency Incident";

      const severity = document.createElement("div");
      severity.className = "text-amber-300 font-bold mb-1";
      severity.textContent = `Severity: ${incident.severity || "Unknown"}`;

      const location = document.createElement("div");
      location.className = "font-bold text-slate-100 mb-1";
      location.textContent = incident.location || "Location unavailable";

      const details = document.createElement("div");
      details.className = "text-[11px] text-slate-400 mb-2";

      const injured = Number(incident.people_injured) || 0;
      const affected = Number(incident.people_affected) || 0;
      const priority = Number(incident.priority_score) || 0;

      details.textContent =
        `Priority: ${priority} | Affected: ${affected}` +
        (injured > 0 ? ` | Injured: ${injured}` : "");

      const status = document.createElement("div");
      status.className = "text-[10px] text-slate-500 mb-2";
      status.textContent =
        `Status: ${incident.status || "Unknown"} | Confidence: ${
          incident.location_confidence || "Unknown"
        }`;

      const coordinateText = document.createElement("div");
      coordinateText.className = "text-[10px] text-slate-500 mb-2";
      coordinateText.textContent =
        `Coordinates: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

      const inspectButton = document.createElement("button");
      inspectButton.type = "button";
      inspectButton.className =
        "w-full py-1 bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold rounded text-[11px]";
      inspectButton.textContent = "Inspect Intelligence";
      inspectButton.onclick = () => onSelectIncident(incident);

      popupContent.append(
        heading,
        severity,
        location,
        details,
        status,
        coordinateText,
        inspectButton
      );

      marker.bindPopup(popupContent, {
        className: "dark-map-popup",
        closeButton: false,
        maxWidth: 280
      });

      markersRef.current[String(incident.id)] = marker;
    });

    // Focus order:
    // 1. Selected incident
    // 2. Explicitly focused incident
    // 3. Latest valid incident in the incidents array
    const focusIncident =
      (selectedIncident && hasValidCoordinates(selectedIncident)
        ? selectedIncident
        : null) ||
      (focusedIncident && hasValidCoordinates(focusedIncident)
        ? focusedIncident
        : null) ||
      (validIncidents.length > 0
        ? validIncidents[validIncidents.length - 1]
        : null);

    if (focusIncident) {
      const coordinates = getCoordinates(focusIncident);

      if (coordinates) {
        const [latitude, longitude] = coordinates;

        const focusKey =
          `${focusIncident.id}:${latitude}:${longitude}`;

        if (lastAutoFocusedKeyRef.current !== focusKey) {
          lastAutoFocusedKeyRef.current = focusKey;

          const targetZoom =
            focusIncident.location_confidence === "High" ? 15 : 13;

          map.setView([latitude, longitude], targetZoom, {
            animate: true
          });

          const marker = markersRef.current[String(focusIncident.id)];

          if (marker) {
            marker.openPopup();
          }
        }
      }
    }

    map.invalidateSize();
  }, [
    incidents,
    selectedIncident,
    focusedIncident,
    onSelectIncident
  ]);

  // 4. Fit all incident markers into the map.
  const handleFitAll = () => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const validCoordinates = incidents
      .map(getCoordinates)
      .filter(
        (coordinates): coordinates is [number, number] =>
          coordinates !== null
      );

    if (validCoordinates.length === 0) return;

    if (validCoordinates.length === 1) {
      map.setView(validCoordinates[0], 13, {
        animate: true
      });
      return;
    }

    const bounds = L.latLngBounds(validCoordinates);

    map.fitBounds(bounds.pad(0.2), {
      animate: true,
      maxZoom: 13
    });
  };

  // 5. Return to India overview.
  const handleResetToIndia = () => {
    const map = mapInstanceRef.current;
    if (!map) return;

    map.setView(INDIA_CENTER, INDIA_ZOOM, {
      animate: true
    });
  };

  const validCount = incidents.filter(hasValidCoordinates).length;

  const unresolvedCount = incidents.length - validCount;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/80 backdrop-blur-sm p-4 flex flex-col h-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-sky-500/10 border border-sky-500/30 text-sky-400">
            <MapPin className="w-4 h-4" />
          </div>

          <div>
            <h3 className="text-sm font-bold font-mono text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <span>Live Global Tactical Map</span>

              <span className="text-xs font-normal text-slate-400">
                ({validCount} Plotted)
              </span>
            </h3>
          </div>
        </div>

        {/* Map Controls */}
        <div className="flex items-center gap-2 text-xs font-mono flex-wrap">
          {/* Map Layer Switcher */}
          <div
            className="flex items-center p-0.5 rounded bg-slate-950 border border-slate-800"
            title="Map layer"
          >
            <Layers className="w-3 h-3 text-slate-400 mx-1.5 hidden sm:block" />

            {(["street", "satellite", "tactical"] as MapStyle[]).map(
              (style) => (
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
              )
            )}
          </div>

          {/* Fit All */}
          <button
            type="button"
            onClick={handleFitAll}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
            title="Fit all incident markers in view"
          >
            <Maximize2 className="w-3 h-3" />
            <span className="hidden sm:inline">Fit Bounds</span>
          </button>

          {/* India Overview */}
          <button
            type="button"
            onClick={handleResetToIndia}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
            title="Return to India overview"
          >
            <Navigation className="w-3 h-3" />
            <span className="hidden sm:inline">Overview</span>
          </button>
        </div>
      </div>

      {/* Map */}
      <div className="relative mt-3 flex-1 min-h-[360px] rounded-lg overflow-hidden border border-slate-800 bg-slate-950">
        <div
          ref={mapContainerRef}
          className="w-full h-full"
          style={{ minHeight: "360px" }}
        />

        {/* Map Legend */}
        <div className="absolute bottom-3 left-3 bg-slate-950/90 border border-slate-800/90 rounded-md p-2 text-[10px] font-mono text-slate-300 z-[1000] flex flex-col gap-1 shadow-lg pointer-events-none">
          <div className="font-bold text-slate-400 uppercase tracking-widest text-[9px] mb-0.5">
            Priority Indicators
          </div>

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

      {/* Unresolved Locations */}
      {unresolvedCount > 0 && (
        <div className="mt-2.5 px-3 py-1.5 rounded-lg bg-amber-950/40 border border-amber-800/50 flex items-center justify-between text-xs font-mono text-amber-300">
          <span className="flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />

            <span>
              {unresolvedCount} incident(s) pending coordinate resolution.
            </span>
          </span>

          <span className="text-[10px] text-amber-400 font-semibold uppercase tracking-wider">
            No Coordinates Fabricated
          </span>
        </div>
      )}
    </div>
  );
};