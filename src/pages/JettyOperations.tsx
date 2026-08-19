import { useState } from 'react';
import { useStore } from '../store';
import { StatusChip } from '../components/common/StatusChip';

export function JettyOperations() {
  const [selectedWO, setSelectedWO] = useState<string | null>('WO-2608-005');
  const [activeTab, setActiveTab] = useState<'orders' | 'resources' | 'roster'>('orders');
  const [actualTonnes, setActualTonnes] = useState<Record<string, number>>({});

  const { seedData, workOrders, applyTransition, updateWorkOrderProgress, currentPersonaId } = useStore((s) => ({
    seedData: s.seedData,
    workOrders: s.workOrders,
    applyTransition: s.applyTransition,
    updateWorkOrderProgress: s.updateWorkOrderProgress,
    currentPersonaId: s.currentPersonaId,
  }));

  if (!seedData) return null;

  const dayOrders = Object.values(workOrders)
    .filter((wo) => wo.shift === 'Day' || !wo.shift)
    .slice(0, 5);
  const nightOrders = Object.values(workOrders)
    .filter((wo) => wo.shift === 'Night')
    .slice(0, 3);

  const selectedOrder = selectedWO ? workOrders[selectedWO] : null;

  const getLocationName = (locId?: string) =>
    seedData.locations?.find((l) => l.location_id === locId)?.short_name || locId || '—';

  const linkedAllocs = selectedWO
    ? (seedData.resource_allocations || []).filter((a) => a.work_order_id === selectedWO)
    : [];

  const resources = seedData.resources || [];

  const canEdit = ['PER-JTY', 'PER-OPS'].includes(currentPersonaId || '');

  const progressPct = (wo: { planned_tonnes?: number; actual_tonnes?: number }) => {
    if (!wo.planned_tonnes || !wo.actual_tonnes) return 0;
    return Math.min(100, Math.round((wo.actual_tonnes / wo.planned_tonnes) * 100));
  };

  const rosters = seedData.shift_rosters || [];

  return (
    <div className="min-h-screen bg-[#F5F7F7] p-4 md:p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold text-[#0B1F1D]">Jetty Operations</h1>
          <p className="text-sm text-gray-500">
            {Object.values(workOrders).length} work orders today · Mussafah Base
          </p>
        </div>
        {/* Tab selector */}
        <div className="flex bg-white border border-[#DCE3E2] rounded-lg overflow-hidden">
          {(['orders', 'resources', 'roster'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 text-xs font-medium capitalize transition-all ${
                activeTab === tab ? 'bg-[#0B3D3A] text-white' : 'text-gray-500 hover:bg-gray-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'orders' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* Shift board */}
          <div className="lg:col-span-2 space-y-5">
            {/* Day shift */}
            <div>
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                ☀ Day Shift
                <span className="text-gray-300 font-normal">06:00 – 18:00</span>
              </h2>
              <div className="space-y-2">
                {dayOrders.map((wo) => (
                  <WorkOrderCard
                    key={wo.work_order_id}
                    wo={wo}
                    selected={wo.work_order_id === selectedWO}
                    onClick={() => setSelectedWO(wo.work_order_id)}
                    progressPct={progressPct(wo)}
                  />
                ))}
              </div>
            </div>

            {/* Night shift */}
            {nightOrders.length > 0 && (
              <div>
                <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                  🌙 Night Shift
                  <span className="text-gray-300 font-normal">18:00 – 06:00</span>
                </h2>
                <div className="space-y-2">
                  {nightOrders.map((wo) => (
                    <WorkOrderCard
                      key={wo.work_order_id}
                      wo={wo}
                      selected={wo.work_order_id === selectedWO}
                      onClick={() => setSelectedWO(wo.work_order_id)}
                      progressPct={progressPct(wo)}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Work order detail */}
          <div className="lg:col-span-3">
            {selectedOrder ? (
              <div className="bg-white rounded-xl border border-[#DCE3E2]">
                <div className="px-5 py-4 border-b border-[#DCE3E2]">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-base font-bold text-[#0B3D3A]">{selectedOrder.work_order_id}</span>
                        {selectedOrder.work_order_id === 'WO-2608-005' && (
                          <span className="text-2xs bg-[#C99A3A]/15 text-[#C99A3A] border border-[#C99A3A]/30 px-1.5 py-0.5 rounded-sm font-bold">DEMO</span>
                        )}
                        <StatusChip status={selectedOrder.status} />
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {selectedOrder.type || 'Loading'} · {getLocationName(selectedOrder.location_id)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  {/* Progress bar */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-medium text-gray-600">
                        Loading Progress
                      </span>
                      <span className="text-xs font-bold tabular-nums text-[#0B3D3A]">
                        {selectedOrder.actual_tonnes ?? 0} / {selectedOrder.planned_tonnes ?? 0} t
                      </span>
                    </div>
                    <div className="progress-bar-track">
                      <div
                        className="progress-bar-fill"
                        style={{ width: `${progressPct(selectedOrder)}%` }}
                      />
                    </div>
                    <p className="text-right text-2xs text-gray-400 mt-1">
                      {progressPct(selectedOrder)}% complete
                    </p>
                  </div>

                  {/* Info grid */}
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: 'Planned Start', value: selectedOrder.planned_start ? new Date(selectedOrder.planned_start).toLocaleTimeString('en-AE', { hour: '2-digit', minute: '2-digit' }) : '—' },
                      { label: 'Planned End', value: selectedOrder.planned_end ? new Date(selectedOrder.planned_end).toLocaleTimeString('en-AE', { hour: '2-digit', minute: '2-digit' }) : '—' },
                      { label: 'Gang', value: selectedOrder.gang_id || '—' },
                      { label: 'Voyage', value: selectedOrder.voyage_id || '—' },
                    ].map(({ label, value }) => (
                      <div key={label} className="bg-[#F5F7F7] rounded-lg p-2.5">
                        <p className="text-2xs text-gray-400 uppercase tracking-wider">{label}</p>
                        <p className="text-xs font-semibold text-[#0B1F1D] mt-0.5 font-mono">{value}</p>
                      </div>
                    ))}
                  </div>

                  {/* Resource allocations */}
                  {linkedAllocs.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-gray-600 mb-2">Allocated Resources</p>
                      <div className="space-y-1.5">
                        {linkedAllocs.map((alloc) => {
                          const res = resources.find((r) => r.resource_id === alloc.resource_id);
                          return (
                            <div key={alloc.allocation_id} className="flex items-center justify-between bg-[#F5F7F7] rounded-lg px-3 py-2">
                              <div>
                                <p className="text-xs font-medium text-[#0B1F1D]">{res?.name || alloc.resource_id}</p>
                                <p className="text-2xs text-gray-400">{res?.type} · {alloc.role}</p>
                              </div>
                              {res?.status && <StatusChip status={res.status} size="sm" />}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Actual tonnage input */}
                  {selectedOrder.status === 'In Progress' && canEdit && (
                    <div>
                      <label className="text-xs font-semibold text-gray-600 block mb-1.5">
                        Update Actual Tonnage
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max={selectedOrder.planned_tonnes || 100}
                          defaultValue={selectedOrder.actual_tonnes || 0}
                          onChange={(e) => setActualTonnes((prev) => ({ ...prev, [selectedOrder.work_order_id]: parseFloat(e.target.value) }))}
                          className="flex-1 border border-[#DCE3E2] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0E9C8F]"
                          placeholder={String(selectedOrder.actual_tonnes || 0)}
                        />
                        <span className="flex items-center text-xs text-gray-400">t</span>
                        <button
                          onClick={() => {
                            const tonnes = actualTonnes[selectedOrder.work_order_id] ?? selectedOrder.actual_tonnes ?? 0;
                            updateWorkOrderProgress(selectedOrder.work_order_id, tonnes);
                          }}
                          className="bg-[#0B3D3A] hover:bg-[#0E9C8F] text-white text-xs font-medium px-3 py-2 rounded-lg transition-all"
                        >
                          Update
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Action buttons */}
                  {canEdit && (
                    <div className="flex gap-2">
                      {(selectedOrder.status === 'Planned' || selectedOrder.status === 'Scheduled') && (
                        <button
                          id="start-wo-btn"
                          onClick={() => applyTransition('WorkOrder', selectedOrder.work_order_id, 'Start Work Order')}
                          className="flex-1 bg-[#1565C0] hover:bg-[#1976D2] text-white text-xs font-semibold py-2.5 rounded-lg transition-all tablet-touch-target"
                        >
                          ▶ Start Work Order
                        </button>
                      )}
                      {selectedOrder.status === 'In Progress' && (
                        <button
                          id="complete-wo-btn"
                          onClick={() => applyTransition('WorkOrder', selectedOrder.work_order_id, 'Complete Work Order', {
                            actual_tonnes: actualTonnes[selectedOrder.work_order_id] ?? selectedOrder.actual_tonnes,
                          })}
                          className="flex-1 bg-[#2E7D32] hover:bg-[#388E3C] text-white text-xs font-semibold py-2.5 rounded-lg transition-all tablet-touch-target"
                        >
                          ✓ Complete Work Order
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-[#DCE3E2] p-12 text-center text-gray-300">
                <p className="text-4xl mb-2">⚓</p>
                <p className="text-sm">Select a work order</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'resources' && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {resources.map((r) => (
            <div key={r.resource_id} className="bg-white border border-[#DCE3E2] rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xl">{r.type === 'Crane' ? '🏗' : r.type === 'Forklift' ? '🚜' : '👷'}</span>
                <StatusChip status={r.status || 'Available'} size="sm" />
              </div>
              <p className="font-semibold text-sm text-[#0B1F1D]">{r.name}</p>
              <p className="text-xs text-gray-400">{r.type}</p>
              {r.capacity && (
                <p className="text-xs text-gray-500 tabular-nums mt-1">{r.capacity} {r.capacity_unit}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'roster' && (
        <div className="space-y-3">
          {rosters.slice(0, 4).map((roster) => (
            <div key={roster.roster_id} className="bg-white border border-[#DCE3E2] rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm text-[#0B1F1D]">
                    {roster.shift === 'Day' ? '☀' : '🌙'} {roster.shift} Shift — {roster.shift_date}
                  </p>
                  <p className="text-xs text-gray-400">{getLocationName(roster.location_id)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold text-[#0B3D3A] tabular-nums">{roster.team_size}</p>
                  <p className="text-xs text-gray-400">crew</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function WorkOrderCard({ wo, selected, onClick, progressPct }: {
  wo: { work_order_id: string; type?: string; status: string; planned_tonnes?: number; actual_tonnes?: number };
  selected: boolean;
  onClick: () => void;
  progressPct: number;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left rounded-xl border p-3 transition-all tablet-touch-target ${
        selected ? 'border-[#0E9C8F] bg-[#EBF5F4] shadow-sm' : 'border-[#DCE3E2] bg-white hover:border-[#B0C4C2]'
      } ${wo.work_order_id === 'WO-2608-005' ? 'font-medium' : ''}`}
    >
      <div className="flex items-center justify-between mb-2">
        <div>
          <span className="font-mono text-xs font-bold text-[#0B3D3A]">{wo.work_order_id}</span>
          <span className="ml-2 text-xs text-gray-500">{wo.type || 'Loading'}</span>
        </div>
        <StatusChip status={wo.status} size="sm" />
      </div>
      {wo.planned_tonnes && (
        <div>
          <div className="flex justify-between text-2xs text-gray-400 mb-1">
            <span>{wo.actual_tonnes ?? 0} / {wo.planned_tonnes} t</span>
            <span>{progressPct}%</span>
          </div>
          <div className="progress-bar-track" style={{ height: '4px' }}>
            <div className="progress-bar-fill" style={{ width: `${progressPct}%`, height: '4px' }} />
          </div>
        </div>
      )}
    </button>
  );
}
