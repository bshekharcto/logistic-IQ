import { useStore } from '../store';
import { KpiRow } from '../components/common/KpiCard';
import { AuditFeed } from '../components/common/AuditFeed';
import { StatusChip, SeverityChip } from '../components/common/StatusChip';
import { formatAED } from '../data/seedLoader';
import { useNavigate } from 'react-router-dom';

export function CommandCenter() {
  const navigate = useNavigate();
  const {
    seedData, kpis, voyages, aiAlerts, personaTasks, currentPersonaId, applyTransition
  } = useStore((s) => ({
    seedData: s.seedData,
    kpis: s.kpis,
    voyages: s.voyages,
    aiAlerts: s.aiAlerts,
    personaTasks: s.personaTasks,
    currentPersonaId: s.currentPersonaId,
    applyTransition: s.applyTransition,
  }));

  if (!seedData) return <LoadingScreen dark={false} />;

  const activeVoyages = Object.values(voyages)
    .filter((v) => ['Departed', 'Approaching', 'At Berth', 'Scheduled'].includes(v.status))
    .slice(0, 5);

  const openAlerts = Object.values(aiAlerts)
    .filter((a) => a.status === 'Open')
    .sort((a, b) => {
      const sev = { Critical: 0, High: 1, Medium: 2, Low: 3 };
      return (sev[a.severity as keyof typeof sev] ?? 4) - (sev[b.severity as keyof typeof sev] ?? 4);
    });

  const myTasks = Object.values(personaTasks)
    .filter((t) => t.assigned_persona_id === currentPersonaId && t.status === 'Open')
    .slice(0, 6);

  const publicFacts = seedData.public_context_facts?.slice(0, 6) || [];

  return (
    <div className="min-h-screen bg-white p-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#0B1F1D]">Command Center</h1>
          <p className="text-gray-500 text-xs mt-0.5">
            Snapshot: {new Date(seedData.metadata?.snapshot || '').toLocaleString('en-AE', {
              dateStyle: 'medium', timeStyle: 'short'
            })} GST · DEMO DATA
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="animate-pulse-dot w-2 h-2 rounded-full bg-[#0E9C8F]" />
          <span className="text-xs text-[#0E9C8F] font-medium">Live Session Active</span>
        </div>
      </div>

      {/* KPI Tiles */}
      <section className="mb-8">
        <KpiRow dark={false} />
      </section>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">

        {/* Active Voyages */}
        <div className="bg-[#EBF5F4] border-l-4 border-l-[#0E9C8F] rounded-xl shadow p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-extrabold text-[#0E9C8F]">Active Voyages</h2>
            <button
              onClick={() => navigate('/marine-map')}
              className="text-2xs text-[#0E9C8F] hover:underline"
            >
              View on Map →
            </button>
          </div>
          <div className="space-y-2">
            {activeVoyages.length === 0 && (
              <p className="text-xs text-gray-400 py-4 text-center">No active voyages</p>
            )}
            {activeVoyages.map((voyage) => {
              const loc = seedData.locations?.find((l) => l.location_id === voyage.destination_location_id);
              const vessel = seedData.vessels?.find((v) => v.vessel_id === voyage.vessel_id);
              return (
                <div
                  key={voyage.voyage_id}
                  className="flex items-center justify-between py-2 border-b border-[#DCE3E2] last:border-0 cursor-pointer hover:bg-[#0E9C8F]/10 -mx-1 px-1 rounded"
                  onClick={() => navigate('/marine-map')}
                >
                  <div>
                    <p className="text-xs font-medium text-[#0B1F1D]">{voyage.voyage_id}</p>
                    <p className="text-2xs text-gray-500">
                      {vessel?.name || voyage.vessel_id} → {loc?.short_name || voyage.destination_location_id}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {voyage.progress_pct !== undefined && (
                      <div className="text-right">
                        <p className="text-xs font-semibold text-[#0E9C8F] tabular-nums">{voyage.progress_pct}%</p>
                      </div>
                    )}
                    <StatusChip status={voyage.status} size="sm" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* AI Alerts */}
        <div className="bg-[#FFEBEE] border-l-4 border-l-[#C62828] rounded-xl shadow p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-extrabold text-[#C62828]">
              AI Alerts
              {openAlerts.length > 0 && (
                <span className="ml-2 text-2xs bg-[#C62828]/20 text-[#FF5252] border border-[#C62828]/30 px-1.5 py-0.5 rounded-full">
                  {openAlerts.length} open
                </span>
              )}
            </h2>
          </div>
          <div className="space-y-2">
            {openAlerts.slice(0, 4).map((alert) => (
              <div
                key={alert.alert_id}
                className="bg-white/80 border border-[#FFCDD2] rounded-lg p-3"
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <SeverityChip severity={alert.severity || 'Low'} />
                  <span className="text-2xs text-gray-400 font-mono">{alert.entity_id}</span>
                </div>
                <p className="text-xs text-gray-700 leading-tight mb-2">{alert.message}</p>
                <div className="flex gap-2">
                  <button
                    onClick={() => applyTransition('AIAlert', alert.alert_id, 'Acknowledge')}
                    className="text-2xs bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-900 px-2 py-1 rounded transition-all"
                  >
                    Acknowledge
                  </button>
                  <button
                    onClick={() => applyTransition('AIAlert', alert.alert_id, 'Resolve')}
                    className="text-2xs bg-[#0E9C8F]/15 hover:bg-[#0E9C8F]/25 text-[#0E9C8F] px-2 py-1 rounded transition-all"
                  >
                    Resolve
                  </button>
                </div>
              </div>
            ))}
            {openAlerts.length === 0 && (
              <p className="text-xs text-gray-400 py-4 text-center">✓ No open alerts</p>
            )}
          </div>
        </div>

        {/* My Tasks */}
        <div className="bg-[#FCF8EC] border-l-4 border-l-[#C99A3A] rounded-xl shadow p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-extrabold text-[#C99A3A]">My Tasks</h2>
            {myTasks.length > 0 && (
              <span className="text-2xs bg-[#C99A3A]/20 text-[#C99A3A] border border-[#C99A3A]/30 px-1.5 py-0.5 rounded-full">
                {myTasks.length}
              </span>
            )}
          </div>
          <div className="space-y-1.5">
            {myTasks.map((task) => (
              <div
                key={task.task_id}
                className="flex items-start gap-2 py-2 border-b border-[#EBE3D0] last:border-0"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-[#C99A3A] mt-1.5 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-gray-700 leading-tight">{task.title}</p>
                  <p className="text-2xs text-gray-400 font-mono">{task.related_entity_id}</p>
                </div>
                {task.task_type && (
                  <span className="text-2xs text-gray-400 flex-shrink-0">{task.task_type}</span>
                )}
              </div>
            ))}
            {myTasks.length === 0 && (
              <p className="text-xs text-gray-400 py-4 text-center">✓ No pending tasks</p>
            )}
          </div>
        </div>
      </div>

      {/* Audit Feed + Public Facts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Live Audit Feed */}
        <div className="bg-[#EBF3FC] border-l-4 border-l-[#1565C0] rounded-xl shadow p-4">
          <h2 className="text-base font-extrabold text-[#1565C0] mb-4">
            Recent Activity
            <span className="ml-2 animate-pulse-dot inline-block w-1.5 h-1.5 rounded-full bg-[#0E9C8F] align-middle" />
          </h2>
          <AuditFeed dark={false} limit={12} />
        </div>

        {/* Public Network Facts */}
        <div className="bg-[#F1F3F4] border-l-4 border-l-[#5F6368] rounded-xl shadow p-4">
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-base font-extrabold text-[#5F6368]">Public ADNOC L&S Network Facts</h2>
            <span className="public-fact-badge" style={{ filter: 'opacity(0.6)' }}>
              Public Reference
            </span>
          </div>
          <p className="text-2xs text-gray-500 mb-3">
            These are publicly available facts, not live operational data.
          </p>
          <div className="grid grid-cols-2 gap-2">
            {publicFacts.map((fact, i) => (
              <div key={i} className="bg-white/80 border border-[#D1D5DB] rounded-lg p-2.5">
                <p className="text-2xs text-gray-400 uppercase tracking-wider mb-0.5">{fact.category || fact.label}</p>
                <p className="text-sm font-bold text-[#0B1F1D] tabular-nums">
                  {fact.value}
                  {fact.unit && <span className="text-2xs font-normal text-gray-400 ml-1">{fact.unit}</span>}
                </p>
                <p className="text-2xs text-gray-400 mt-0.5 truncate">{fact.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function LoadingScreen({ dark = false }: { dark?: boolean }) {
  return (
    <div className={`min-h-screen flex items-center justify-center ${dark ? 'bg-[#0F1B1A]' : 'bg-white'}`}>
      <div className={`text-sm animate-pulse ${dark ? 'text-white/40' : 'text-gray-400'}`}>
        Loading…
      </div>
    </div>
  );
}
