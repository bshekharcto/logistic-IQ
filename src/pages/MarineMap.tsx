import { useEffect, useState } from 'react';
import { useStore } from '../store';
import { StatusChip } from '../components/common/StatusChip';
import { SimButton } from '../components/sim/SimButton';

// Lazy load leaflet to avoid SSR issues
let L: typeof import('leaflet') | null = null;
const OFFLINE_MAP = import.meta.env.VITE_OFFLINE_MAP === 'true';

export function MarineMap() {
  const [selectedVoyageId, setSelectedVoyageId] = useState<string | null>('VYG-260818-001');
  const [mapMounted, setMapMounted] = useState(false);
  const [mapError, setMapError] = useState(false);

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

  // Try to mount Leaflet map
  useEffect(() => {
    if (OFFLINE_MAP) { setMapMounted(false); return; }
    const timer = setTimeout(() => setMapMounted(true), 300);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="theme-dark min-h-screen bg-[#0F1B1A] flex flex-col">
      {/* Header */}
      <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-lg font-bold text-white">Live Marine Map</h1>
          <p className="text-xs text-white/40">
            {activeVoyages.length} active voyages · Gulf of Arabia & Arabian Gulf
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="animate-pulse-dot w-2 h-2 rounded-full bg-[#0E9C8F]" />
          <span className="text-xs text-[#0E9C8F]">AIS Feed Simulated</span>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Voyage list sidebar */}
        <div className="w-72 border-r border-white/10 overflow-y-auto flex-shrink-0">
          <div className="p-3 space-y-2">
            {activeVoyages.map((voyage) => (
              <button
                key={voyage.voyage_id}
                id={`voyage-${voyage.voyage_id}`}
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
                      <span className="ml-1 text-2xs text-[#C99A3A]">★ DEMO</span>
                    )}
                  </span>
                  <StatusChip status={voyage.status} size="sm" />
                </div>
                <p className="text-2xs text-white/50">
                  {getVesselName(voyage.vessel_id)}
                </p>
                <p className="text-2xs text-white/40">
                  → {getLocationName(voyage.destination_location_id)}
                </p>
                {voyage.progress_pct !== undefined && (
                  <div className="mt-2">
                    <div className="flex justify-between text-2xs text-white/40 mb-1">
                      <span>Progress</span>
                      <span className="tabular-nums text-[#0E9C8F] font-semibold">{voyage.progress_pct}%</span>
                    </div>
                    <div className="progress-bar-track" style={{ height: '3px' }}>
                      <div className="progress-bar-fill" style={{ width: `${voyage.progress_pct}%`, height: '3px' }} />
                    </div>
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Map area */}
        <div className="flex-1 flex flex-col">
          {/* Map canvas */}
          <div className="flex-1 relative bg-[#0A1F1E]">
            {OFFLINE_MAP || mapError ? (
              <SVGFallbackMap voyages={activeVoyages} seedData={seedData} selectedId={selectedVoyageId} />
            ) : (
              <LeafletMap
                voyages={activeVoyages}
                seedData={seedData}
                selectedId={selectedVoyageId}
                onSelect={setSelectedVoyageId}
                onError={() => setMapError(true)}
              />
            )}

            {/* Sim controls overlay */}
            {selectedVoyage && (
              <div className="absolute bottom-4 left-4 flex flex-col gap-2">
                <SimButton
                  label="Simulate Next AIS Ping"
                  onClick={() => updateVoyageProgress(selectedVoyage.voyage_id)}
                />
              </div>
            )}
          </div>

          {/* Selected voyage detail panel */}
          {selectedVoyage && (
            <div className="border-t border-white/10 p-4 bg-[#0B2A28]">
              <div className="flex items-start gap-6">
                <div>
                  <p className="text-2xs text-white/40 uppercase tracking-wider">Voyage</p>
                  <p className="font-mono text-sm font-bold text-white">{selectedVoyage.voyage_id}</p>
                </div>
                <div>
                  <p className="text-2xs text-white/40 uppercase tracking-wider">Vessel</p>
                  <p className="text-sm font-semibold text-white">{getVesselName(selectedVoyage.vessel_id)}</p>
                </div>
                <div>
                  <p className="text-2xs text-white/40 uppercase tracking-wider">Destination</p>
                  <p className="text-sm font-semibold text-white">{getLocationName(selectedVoyage.destination_location_id)}</p>
                </div>
                <div>
                  <p className="text-2xs text-white/40 uppercase tracking-wider">Status</p>
                  <StatusChip status={selectedVoyage.status} />
                </div>
                <div>
                  <p className="text-2xs text-white/40 uppercase tracking-wider">Progress</p>
                  <p className="text-sm font-bold tabular-nums text-[#0E9C8F]">{selectedVoyage.progress_pct ?? 0}%</p>
                </div>
                {selectedVoyage.cargo_tonnes && (
                  <div>
                    <p className="text-2xs text-white/40 uppercase tracking-wider">Cargo</p>
                    <p className="text-sm font-semibold tabular-nums text-white">{selectedVoyage.cargo_tonnes} t</p>
                  </div>
                )}
                {selectedVoyage.eta && (
                  <div>
                    <p className="text-2xs text-white/40 uppercase tracking-wider">ETA</p>
                    <p className="text-sm font-semibold text-white tabular-nums">
                      {new Date(selectedVoyage.eta).toLocaleTimeString('en-AE', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                )}
              </div>

              {/* Marine events timeline */}
              {marineEvents.length > 0 && (
                <div className="mt-3 pt-3 border-t border-white/10 flex gap-4 overflow-x-auto">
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
          )}
        </div>
      </div>
    </div>
  );
}

// ── SVG Fallback Map ─────────────────────────────────────────────────────────
function SVGFallbackMap({ voyages, seedData, selectedId }: {
  voyages: { voyage_id: string; current_lat?: number; current_lon?: number; status: string }[];
  seedData: import('../data/types').SeedData | null;
  selectedId: string | null;
}) {
  if (!seedData) return null;

  const bounds = seedData.map_config?.bounds || [[22, 50], [27, 58]];
  const [[minLat, minLon], [maxLat, maxLon]] = bounds;
  const W = 800, H = 450;

  const toX = (lon: number) => ((lon - minLon) / (maxLon - minLon)) * W;
  const toY = (lat: number) => H - ((lat - minLat) / (maxLat - minLat)) * H;

  const locations = seedData.locations || [];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full" style={{ background: '#0A1F1E' }}>
      {/* Ocean grid */}
      <defs>
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(14,156,143,0.08)" strokeWidth="0.5" />
        </pattern>
      </defs>
      <rect width={W} height={H} fill="url(#grid)" />

      {/* Route polylines */}
      {(seedData.route_polylines || []).map((poly) => {
        const pts = poly.waypoints.map(([lat, lon]) => `${toX(lon)},${toY(lat)}`).join(' ');
        return (
          <polyline key={poly.route_id} points={pts} fill="none" stroke="rgba(14,156,143,0.2)" strokeWidth="1" strokeDasharray="4,4" />
        );
      })}

      {/* Locations */}
      {locations.map((loc) => (
        <g key={loc.location_id}>
          <circle cx={toX(loc.lon)} cy={toY(loc.lat)} r={5} fill={loc.onshore_offshore === 'offshore' ? '#0E9C8F' : '#C99A3A'} opacity={0.8} />
          <text x={toX(loc.lon) + 7} y={toY(loc.lat) + 4} fontSize="9" fill="rgba(245,247,247,0.6)">{loc.short_name}</text>
        </g>
      ))}

      {/* Voyage markers */}
      {voyages.map((voyage) => {
        if (!voyage.current_lat || !voyage.current_lon) return null;
        const x = toX(voyage.current_lon);
        const y = toY(voyage.current_lat);
        const isSelected = voyage.voyage_id === selectedId;
        return (
          <g key={voyage.voyage_id}>
            {isSelected && <circle cx={x} cy={y} r={14} fill="rgba(14,156,143,0.15)" stroke="#0E9C8F" strokeWidth="1" />}
            <polygon
              points={`${x},${y - 10} ${x - 6},${y + 5} ${x + 6},${y + 5}`}
              fill={isSelected ? '#0E9C8F' : '#5C7370'}
              stroke="white"
              strokeWidth="1"
            />
            <text x={x} y={y + 20} fontSize="9" fill="rgba(245,247,247,0.8)" textAnchor="middle">{voyage.voyage_id}</text>
          </g>
        );
      })}

      {/* Offline label */}
      <text x={W - 4} y={H - 4} fontSize="8" fill="rgba(255,255,255,0.2)" textAnchor="end">SVG Fallback — Offline Mode</text>
    </svg>
  );
}

// ── Leaflet Map Component ─────────────────────────────────────────────────────
function LeafletMap({ voyages, seedData, selectedId, onSelect, onError }: {
  voyages: { voyage_id: string; current_lat?: number; current_lon?: number; status: string }[];
  seedData: import('../data/types').SeedData | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onError: () => void;
}) {
  const mapRef = useState<HTMLDivElement | null>(null);

  // In this pure React approach, we use an iframe to load a basic leaflet map
  // (avoids SSR/module issues with Vite)
  const center = seedData?.map_config?.initial_center || [24.8, 54.5];
  const zoom = seedData?.map_config?.initial_zoom || 7;

  const html = `
<!DOCTYPE html><html><head>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>body{margin:0;} #map{height:100vh;background:#0A1F1E;} .leaflet-tile-pane{filter:hue-rotate(160deg) saturate(0.3) brightness(0.4);}</style>
</head><body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
try {
  var map = L.map('map',{zoomControl:true,attributionControl:false}).setView([${center[0]},${center[1]}],${zoom});
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
  
  ${(seedData?.locations || []).map((loc) => `
    L.circleMarker([${loc.lat},${loc.lon}],{
      radius:6,color:'${loc.onshore_offshore === 'offshore' ? '#0E9C8F' : '#C99A3A'}',
      fillOpacity:0.8,weight:2,fillColor:'${loc.onshore_offshore === 'offshore' ? '#0E9C8F' : '#C99A3A'}'
    }).addTo(map).bindTooltip('${loc.short_name}',{direction:'right',opacity:0.9});
  `).join('')}
  
  ${voyages.map((v) => v.current_lat && v.current_lon ? `
    L.marker([${v.current_lat},${v.current_lon}],{
      icon: L.divIcon({html:'<div style="background:${v.voyage_id === selectedId ? '#0E9C8F' : '#5C7370'};color:white;border-radius:50%;width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:bold;border:2px solid white;cursor:pointer;">⛵</div>',iconSize:[28,28],iconAnchor:[14,14]})
    }).addTo(map).bindPopup('<b>${v.voyage_id}</b><br>Status: ${v.status}');
  ` : '').join('')}
  
  ${(seedData?.route_polylines || []).map((poly) => `
    L.polyline([${poly.waypoints.map(([lat, lon]) => `[${lat},${lon}]`).join(',')}],
      {color:'rgba(14,156,143,0.3)',dashArray:'6,4',weight:1.5}).addTo(map);
  `).join('')}
} catch(e) { window.parent.postMessage({type:'map-error'},'*'); }
</script>
</body></html>`;

  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (e.data?.type === 'map-error') onError();
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [onError]);

  return (
    <iframe
      title="Marine Map"
      className="w-full h-full border-0"
      srcDoc={html}
      sandbox="allow-scripts"
    />
  );
}
