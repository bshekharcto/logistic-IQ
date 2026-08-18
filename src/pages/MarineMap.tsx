import React, { useState, useEffect, useRef } from 'react';
import { useStore } from '../store';
import { StatusChip } from '../components/common/StatusChip';
import { SimButton } from '../components/sim/SimButton';
import type { SeedData } from '../data/types';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || 'AIzaSyDPTspFcq0ZZ_Nbjg7HkSQ1toulXqW2XdQ';

// ── Error Boundary Component ─────────────────────────────────────────────────
interface ErrorBoundaryProps {
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class MapErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.warn('Map rendering error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

// ── Main MarineMap Page ───────────────────────────────────────────────────────
export function MarineMap() {
  const [selectedVoyageId, setSelectedVoyageId] = useState<string | null>('VYG-260818-001');
  const [useFallback, setUseFallback] = useState(false);

  const { seedData, voyages, updateVoyageProgress } = useStore((s) => ({
    seedData: s.seedData,
    voyages: s.voyages,
    updateVoyageProgress: s.updateVoyageProgress,
  }));

  const selectedVoyage = selectedVoyageId ? voyages[selectedVoyageId] : null;

  const getLocationName = (locId?: string) =>
    seedData?.locations?.find((l) => l.location_id === locId)?.short_name || locId || '—';

  const getVesselName = (vesselId?: string) =>
    seedData?.vessels?.find((v) => v.vessel_id === vesselId)?.name || vesselId || '—';

  const activeVoyages = Object.values(voyages).filter(
    (v) => ['Departed', 'Approaching', 'At Berth', 'Scheduled'].includes(v.status)
  );

  const marineEvents = selectedVoyageId
    ? (seedData?.marine_events || []).filter((e) => e.voyage_id === selectedVoyageId)
    : [];

  return (
    <div className="theme-dark bg-[#0F1B1A] flex flex-col h-[calc(100vh-56px)] overflow-hidden">
      {/* Header */}
      <div className="px-6 py-3 border-b border-white/10 flex items-center justify-between flex-shrink-0 bg-[#0A1F1E]">
        <div>
          <h1 className="text-lg font-bold text-white">Live Marine Map</h1>
          <p className="text-xs text-white/40">
            {activeVoyages.length} active voyages · Arabian Gulf · {useFallback ? 'Vector Marine Map' : 'Google Maps'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {useFallback ? (
            <button
              onClick={() => setUseFallback(false)}
              className="text-2xs text-[#0E9C8F] hover:underline border border-[#0E9C8F]/40 px-2.5 py-1 rounded bg-[#0E9C8F]/10"
            >
              Switch to Google Maps
            </button>
          ) : (
            <button
              onClick={() => setUseFallback(true)}
              className="text-2xs text-white/50 hover:text-white border border-white/20 px-2.5 py-1 rounded"
            >
              Switch to Vector Map
            </button>
          )}
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#0E9C8F] animate-pulse" />
            <span className="text-xs text-[#0E9C8F]">AIS Feed Simulated</span>
          </span>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Voyage sidebar */}
        <div className="w-72 border-r border-white/10 overflow-y-auto flex-shrink-0 bg-[#0B1F1D]">
          <div className="p-3 space-y-2">
            {activeVoyages.length === 0 && (
              <p className="text-xs text-white/30 text-center py-8">No active voyages</p>
            )}
            {activeVoyages.map((voyage) => (
              <button
                key={voyage.voyage_id}
                id={`voyage-card-${voyage.voyage_id}`}
                onClick={() => setSelectedVoyageId(voyage.voyage_id)}
                className={`w-full text-left p-3 rounded-xl border transition-all ${
                  selectedVoyageId === voyage.voyage_id
                    ? 'border-[#0E9C8F] bg-[#0E9C8F]/10'
                    : 'border-white/10 bg-white/3 hover:bg-white/8'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono text-xs font-bold text-white">
                    {voyage.voyage_id}
                    {voyage.voyage_id === 'VYG-260818-001' && (
                      <span className="ml-1 text-2xs text-[#C99A3A]">★</span>
                    )}
                  </span>
                  <StatusChip status={voyage.status} size="sm" />
                </div>
                <p className="text-2xs text-white/50">{getVesselName(voyage.vessel_id)}</p>
                <p className="text-2xs text-white/40">
                  → {getLocationName(voyage.destination_location_id)}
                </p>
                {voyage.progress_pct !== undefined && (
                  <div className="mt-2">
                    <div className="flex justify-between text-2xs text-white/40 mb-1">
                      <span>Progress</span>
                      <span className="tabular-nums text-[#0E9C8F] font-semibold">{voyage.progress_pct}%</span>
                    </div>
                    <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0E9C8F] rounded-full transition-all duration-500"
                        style={{ width: `${voyage.progress_pct}%` }}
                      />
                    </div>
                  </div>
                )}
              </button>
            ))}
          </div>

          {/* Legend */}
          <div className="p-3 border-t border-white/10 mt-2">
            <p className="text-2xs text-white/30 uppercase tracking-wider mb-2">Legend</p>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-[#0E9C8F] rounded-sm" />
                <span className="text-2xs text-white/50">Offshore Platform</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-[#C99A3A] rounded-full" />
                <span className="text-2xs text-white/50">Onshore Base</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-[#0E9C8F] transform rotate-45" style={{ clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)' }} />
                <span className="text-2xs text-white/50">Vessel (Selected)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Map area */}
        <div className="flex-1 flex flex-col relative">
          <div className="flex-1 relative bg-[#0A1F1E]">
            <MapErrorBoundary
              fallback={
                <SVGFallbackMap
                  seedData={seedData}
                  voyages={activeVoyages}
                  selectedId={selectedVoyageId}
                  onSelect={(id) => setSelectedVoyageId(id)}
                />
              }
            >
              {useFallback ? (
                <SVGFallbackMap
                  seedData={seedData}
                  voyages={activeVoyages}
                  selectedId={selectedVoyageId}
                  onSelect={(id) => setSelectedVoyageId(id)}
                />
              ) : (
                <NativeGoogleMapContainer
                  seedData={seedData}
                  activeVoyages={activeVoyages}
                  selectedVoyageId={selectedVoyageId}
                  onSelectVoyage={(id) => setSelectedVoyageId(id)}
                  onError={() => setUseFallback(true)}
                />
              )}
            </MapErrorBoundary>

            {/* Simulate AIS overlay button */}
            {selectedVoyage && (
              <div className="absolute bottom-4 left-4 flex flex-col gap-2 z-10">
                <SimButton
                  label="Simulate Next AIS Ping"
                  onClick={() => updateVoyageProgress(selectedVoyage.voyage_id)}
                />
              </div>
            )}
          </div>

          {/* Bottom detail panel */}
          {selectedVoyage && (
            <div className="border-t border-white/10 p-4 bg-[#0B2A28] flex-shrink-0">
              <div className="flex items-center gap-6 overflow-x-auto">
                <div className="flex-shrink-0">
                  <p className="text-2xs text-white/40 uppercase tracking-wider">Voyage</p>
                  <p className="font-mono text-sm font-bold text-white">{selectedVoyage.voyage_id}</p>
                </div>
                <div className="flex-shrink-0">
                  <p className="text-2xs text-white/40 uppercase tracking-wider">Vessel</p>
                  <p className="text-sm font-semibold text-white">{getVesselName(selectedVoyage.vessel_id)}</p>
                </div>
                <div className="flex-shrink-0">
                  <p className="text-2xs text-white/40 uppercase tracking-wider">Destination</p>
                  <p className="text-sm font-semibold text-white">{getLocationName(selectedVoyage.destination_location_id)}</p>
                </div>
                <div className="flex-shrink-0">
                  <p className="text-2xs text-white/40 uppercase tracking-wider">Status</p>
                  <StatusChip status={selectedVoyage.status} />
                </div>
                <div className="flex-shrink-0">
                  <p className="text-2xs text-white/40 uppercase tracking-wider">Progress</p>
                  <p className="text-sm font-bold tabular-nums text-[#0E9C8F]">{selectedVoyage.progress_pct ?? 0}%</p>
                </div>
                {selectedVoyage.cargo_tonnes && (
                  <div className="flex-shrink-0">
                    <p className="text-2xs text-white/40 uppercase tracking-wider">Cargo</p>
                    <p className="text-sm font-semibold tabular-nums text-white">{selectedVoyage.cargo_tonnes} t</p>
                  </div>
                )}
                {selectedVoyage.eta && (
                  <div className="flex-shrink-0">
                    <p className="text-2xs text-white/40 uppercase tracking-wider">ETA</p>
                    <p className="text-sm font-semibold text-white tabular-nums">
                      {new Date(selectedVoyage.eta).toLocaleTimeString('en-AE', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                )}

                {/* Marine events timeline */}
                {marineEvents.length > 0 && (
                  <div className="flex items-center gap-4 ml-4 pl-4 border-l border-white/10 overflow-x-auto">
                    {marineEvents.map((evt) => (
                      <div key={evt.event_id} className="flex-shrink-0 text-center">
                        <div className="w-2 h-2 rounded-full bg-[#0E9C8F] mx-auto mb-1" />
                        <p className="text-2xs text-white/60">{evt.event_type}</p>
                        <p className="text-2xs text-white/30">
                          {evt.event_time ? new Date(evt.event_time).toLocaleTimeString('en-AE', { hour: '2-digit', minute: '2-digit' }) : '—'}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Native Google Maps View ───────────────────────────────────────────────────
function NativeGoogleMapContainer({
  seedData,
  activeVoyages,
  selectedVoyageId,
  onSelectVoyage,
  onError,
}: {
  seedData: SeedData | null;
  activeVoyages: any[];
  selectedVoyageId: string | null;
  onSelectVoyage: (id: string) => void;
  onError: () => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<Record<string, any>>({});
  const [mapReady, setMapReady] = useState(false);

  // Script injection
  useEffect(() => {
    if (window.google?.maps) {
      setMapReady(true);
      return;
    }

    const scriptId = 'google-maps-js-sdk';
    let script = document.getElementById(scriptId) as HTMLScriptElement;

    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}`;
      script.async = true;
      script.onload = () => setMapReady(true);
      script.onerror = () => onError();
      document.head.appendChild(script);
    } else {
      script.addEventListener('load', () => setMapReady(true));
      script.addEventListener('error', () => onError());
    }

    const timer = setTimeout(() => {
      if (!window.google?.maps) onError();
    }, 3000);

    return () => clearTimeout(timer);
  }, [onError]);

  // Init Map Instance
  useEffect(() => {
    if (!mapReady || !containerRef.current || !window.google?.maps) return;

    try {
      const centerLat = 24.8;
      const centerLng = 54.5;
      const zoom = 7;

      const map = new window.google.maps.Map(containerRef.current, {
        center: { lat: centerLat, lng: centerLng },
        zoom,
        styles: [
          { elementType: 'geometry', stylers: [{ color: '#0A2520' }] },
          { elementType: 'labels.text.fill', stylers: [{ color: '#6B9A90' }] },
          { elementType: 'labels.text.stroke', stylers: [{ color: '#0A2520' }] },
          { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#071C1A' }] },
          { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#4A8C82' }] },
          { featureType: 'landscape', elementType: 'geometry', stylers: [{ color: '#122C28' }] },
          { featureType: 'road', stylers: [{ visibility: 'off' }] },
          { featureType: 'transit', stylers: [{ visibility: 'off' }] },
          { featureType: 'poi', stylers: [{ visibility: 'off' }] },
          { featureType: 'administrative.country', elementType: 'geometry.stroke', stylers: [{ color: '#1D4A44' }] },
          { featureType: 'administrative.country', elementType: 'labels.text.fill', stylers: [{ color: '#3D7A70' }] },
        ],
        disableDefaultUI: false,
        zoomControl: true,
        mapTypeControl: false,
        streetViewControl: false,
      });

      mapRef.current = map;

      // Locations
      (seedData?.locations || []).forEach((loc) => {
        if (!loc.lat || !loc.lon) return;
        const isOffshore = loc.onshore_offshore === 'offshore';
        const circlePath = 'M 0,0 m -5,0 a 5,5 0 1,0 10,0 a 5,5 0 1,0 -10,0';
        const rectPath = 'M -5,-5 L 5,-5 L 5,5 L -5,5 Z';

        const marker = new window.google.maps.Marker({
          position: { lat: loc.lat, lng: loc.lon },
          map,
          title: loc.name,
          icon: {
            path: isOffshore ? rectPath : circlePath,
            fillColor: isOffshore ? '#0E9C8F' : '#C99A3A',
            fillOpacity: 0.9,
            strokeColor: '#FFFFFF',
            strokeWeight: 1.5,
            scale: 1.2,
          },
        });

        const infowindow = new window.google.maps.InfoWindow({
          content: `<div style="color:#0B1F1D"><strong style="color:#0E9C8F">${loc.name}</strong><br><span style="font-size:11px;color:#4A6060">${loc.type} · ${isOffshore ? 'Offshore' : 'Onshore'}</span></div>`,
        });

        marker.addListener('click', () => infowindow.open(map, marker));
      });

      // Routes (connect origin location to destination location)
      (seedData?.routes || []).forEach((route) => {
        const origin = seedData?.locations?.find((l) => l.location_id === route.origin_location_id);
        const dest = seedData?.locations?.find((l) => l.location_id === route.destination_location_id);
        if (!origin?.lat || !origin?.lon || !dest?.lat || !dest?.lon) return;

        new window.google.maps.Polyline({
          path: [
            { lat: origin.lat, lng: origin.lon },
            { lat: dest.lat, lng: dest.lon },
          ],
          map,
          strokeColor: '#0E9C8F',
          strokeOpacity: 0.35,
          strokeWeight: 2,
        });
      });
    } catch (err) {
      console.warn('Map initialization error:', err);
      onError();
    }
  }, [mapReady, seedData, onError]);

  // Update Markers & Pan
  useEffect(() => {
    if (!mapRef.current || !window.google?.maps) return;

    try {
      const map = mapRef.current;

      // Clean old markers
      Object.values(markersRef.current).forEach((m) => m.setMap && m.setMap(null));
      markersRef.current = {};

      activeVoyages.forEach((v) => {
        if (!v.current_lat || !v.current_lon) return;

        const isSelected = v.voyage_id === selectedVoyageId;
        const vessel = seedData?.vessels?.find((vel) => vel.vessel_id === v.vessel_id);
        const bounceAnim = window.google?.maps?.Animation?.BOUNCE;

        const marker = new window.google.maps.Marker({
          position: { lat: v.current_lat, lng: v.current_lon },
          map,
          title: v.voyage_id,
          zIndex: isSelected ? 100 : 10,
          animation: isSelected && bounceAnim ? bounceAnim : null,
          icon: {
            path: 'M 0,-12 L -6,6 L 0,3 L 6,6 Z',
            fillColor: isSelected ? '#0E9C8F' : v.status === 'Approaching' ? '#C99A3A' : '#4A8080',
            fillOpacity: 1,
            strokeColor: isSelected ? '#FFFFFF' : '#0E9C8F',
            strokeWeight: isSelected ? 2 : 1,
            scale: isSelected ? 1.4 : 1,
          },
        });

        if (isSelected) {
          map.panTo({ lat: v.current_lat, lng: v.current_lon });
        }

        const content = `<div style="color:#0B1F1D"><strong style="color:#0E9C8F">${v.voyage_id}</strong><br><span style="font-size:11px">${vessel?.name || v.vessel_id}</span><br><span style="font-size:11px;color:#4A6060">Progress: ${v.progress_pct || 0}%</span></div>`;

        const infowindow = new window.google.maps.InfoWindow({ content });

        marker.addListener('click', () => {
          onSelectVoyage(v.voyage_id);
          infowindow.open(map, marker);
        });

        markersRef.current[v.voyage_id] = marker;
      });
    } catch (err) {
      console.warn('Marker update error:', err);
    }
  }, [selectedVoyageId, activeVoyages, seedData, onSelectVoyage]);

  return <div ref={containerRef} className="w-full h-full" />;
}

// ── SVG Static Vector Map Fallback ────────────────────────────────────────────
function SVGFallbackMap({
  seedData,
  voyages,
  selectedId,
  onSelect,
}: {
  seedData: SeedData | null;
  voyages: { voyage_id: string; current_lat?: number; current_lon?: number; status: string }[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  if (!seedData) return null;
  const minLat = 22, maxLat = 27, minLon = 50, maxLon = 58;
  const W = 900, H = 500;
  const toX = (lon: number) => ((lon - minLon) / (maxLon - minLon)) * W;
  const toY = (lat: number) => H - ((lat - minLat) / (maxLat - minLat)) * H;

  return (
    <div className="w-full h-full flex flex-col relative bg-[#0A1F1E]">
      <svg viewBox={`0 0 ${W} ${H}`} className="flex-1 w-full h-full">
        <defs>
          <pattern id="gfgrid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(14,156,143,0.08)" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill="url(#gfgrid)" />

        {/* Routes */}
        {(seedData.routes || []).map((route) => {
          const origin = seedData.locations?.find((l) => l.location_id === route.origin_location_id);
          const dest = seedData.locations?.find((l) => l.location_id === route.destination_location_id);
          if (!origin?.lat || !origin?.lon || !dest?.lat || !dest?.lon) return null;
          return (
            <line
              key={route.route_id}
              x1={toX(origin.lon)}
              y1={toY(origin.lat)}
              x2={toX(dest.lon)}
              y2={toY(dest.lat)}
              stroke="rgba(14,156,143,0.3)"
              strokeWidth="1.5"
              strokeDasharray="4,4"
            />
          );
        })}

        {/* Locations */}
        {(seedData.locations || []).map((loc) => (
          <g key={loc.location_id} className="cursor-pointer">
            <circle cx={toX(loc.lon)} cy={toY(loc.lat)} r={6} fill={loc.onshore_offshore === 'offshore' ? '#0E9C8F' : '#C99A3A'} opacity={0.9} />
            <text x={toX(loc.lon) + 8} y={toY(loc.lat) + 3} fontSize="10" fill="rgba(245,247,247,0.7)" fontWeight="500">{loc.short_name}</text>
          </g>
        ))}

        {/* Voyages / Vessels */}
        {voyages.map((voyage) => {
          if (!voyage.current_lat || !voyage.current_lon) return null;
          const x = toX(voyage.current_lon);
          const y = toY(voyage.current_lat);
          const isSelected = voyage.voyage_id === selectedId;
          return (
            <g key={voyage.voyage_id} className="cursor-pointer" onClick={() => onSelect(voyage.voyage_id)}>
              {isSelected && <circle cx={x} cy={y} r={16} fill="rgba(14,156,143,0.2)" stroke="#0E9C8F" strokeWidth="1.5" />}
              <polygon
                points={`${x},${y - 12} ${x - 7},${y + 6} ${x + 7},${y + 6}`}
                fill={isSelected ? '#0E9C8F' : '#5C7370'}
                stroke="white"
                strokeWidth="1.5"
              />
              <text x={x} y={y + 22} fontSize="10" fill={isSelected ? '#0E9C8F' : 'rgba(245,247,247,0.8)'} fontWeight="bold" textAnchor="middle">
                {voyage.voyage_id}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="absolute top-2 right-2 bg-black/60 backdrop-blur border border-white/10 px-3 py-1 rounded text-2xs text-white/50">
        Arabian Gulf Marine Vector Map
      </div>
    </div>
  );
}
