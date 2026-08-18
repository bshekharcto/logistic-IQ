import { useState } from 'react';
import { useStore } from '../store';
import { StatusChip } from '../components/common/StatusChip';
import { AuditFeed } from '../components/common/AuditFeed';
import { EmptyState } from '../components/common/EmptyState';

const STATUS_ORDER = [
  'Draft', 'Pending Approval', 'Approved', 'Cargo Ready', 'In Execution', 'Completed', 'Rejected'
];

type ViewMode = 'table' | 'kanban';

export function DemandPlanning() {
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [selectedId, setSelectedId] = useState<string | null>('DEM-2026-1027');
  const [showNewForm, setShowNewForm] = useState(false);

  const { seedData, demands, applyTransition, currentPersonaId } = useStore((s) => ({
    seedData: s.seedData,
    demands: s.demands,
    applyTransition: s.applyTransition,
    currentPersonaId: s.currentPersonaId,
  }));

  if (!seedData) return null;

  const demandList = Object.values(demands).sort((a, b) => {
    const prio = { High: 0, Medium: 1, Low: 2 };
    return (prio[a.priority as keyof typeof prio] ?? 3) - (prio[b.priority as keyof typeof prio] ?? 3);
  });

  const selectedDemand = selectedId ? demands[selectedId] : null;
  const demandLines = selectedId
    ? seedData.demand_lines.filter((dl) => dl.demand_id === selectedId)
    : [];

  const canApprove = currentPersonaId === 'PER-APR';
  const canCreate = ['PER-PLN', 'PER-CUS'].includes(currentPersonaId || '');

  const getCustomerName = (customerId?: string) =>
    seedData.customers?.find((c) => c.customer_id === customerId)?.short_name || customerId || '—';

  const getLocationName = (locationId?: string) =>
    seedData.locations?.find((l) => l.location_id === locationId)?.short_name || locationId || '—';

  const getMaterialName = (materialId?: string) =>
    seedData.materials?.find((m) => m.material_id === materialId)?.name || materialId || '—';

  const getPriorityColor = (priority?: string) => {
    if (priority === 'High') return 'text-[#C62828]';
    if (priority === 'Medium') return 'text-[#C99A3A]';
    return 'text-gray-400';
  };

  return (
    <div className="flex h-[calc(100vh-56px)] overflow-hidden">
      {/* Left panel — list */}
      <div className="flex flex-col border-r border-[#DCE3E2] bg-white" style={{ width: selectedId ? '400px' : '100%' }}>
        {/* Toolbar */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#DCE3E2] flex-shrink-0">
          <div>
            <h1 className="text-sm font-bold text-[#0B1F1D]">Demand Planning</h1>
            <p className="text-2xs text-gray-400">{demandList.length} demands</p>
          </div>
          <div className="flex items-center gap-2">
            {/* View toggle */}
            <div className="flex bg-gray-100 rounded-md overflow-hidden">
              <button
                onClick={() => setViewMode('table')}
                className={`px-2 py-1 text-xs font-medium transition-all ${viewMode === 'table' ? 'bg-[#0B3D3A] text-white' : 'text-gray-500 hover:bg-gray-200'}`}
              >
                Table
              </button>
              <button
                onClick={() => setViewMode('kanban')}
                className={`px-2 py-1 text-xs font-medium transition-all ${viewMode === 'kanban' ? 'bg-[#0B3D3A] text-white' : 'text-gray-500 hover:bg-gray-200'}`}
              >
                Kanban
              </button>
            </div>
            {canCreate && (
              <button
                id="new-demand-btn"
                onClick={() => setShowNewForm(true)}
                className="bg-[#0B3D3A] hover:bg-[#0E9C8F] text-white text-xs font-medium px-3 py-1.5 rounded-md transition-all"
              >
                + New Demand
              </button>
            )}
          </div>
        </div>

        {/* List/Kanban */}
        <div className="flex-1 overflow-y-auto">
          {viewMode === 'table' ? (
            <table className="w-full text-xs table-compact">
              <thead className="sticky top-0 bg-[#F5F7F7] border-b border-[#DCE3E2]">
                <tr>
                  <th className="text-left px-4 py-2 text-gray-500 font-medium">ID</th>
                  <th className="text-left px-2 py-2 text-gray-500 font-medium">Customer</th>
                  <th className="text-left px-2 py-2 text-gray-500 font-medium">Destination</th>
                  <th className="text-left px-2 py-2 text-gray-500 font-medium">Priority</th>
                  <th className="text-left px-2 py-2 text-gray-500 font-medium">Status</th>
                  <th className="text-left px-2 py-2 text-gray-500 font-medium">Required</th>
                </tr>
              </thead>
              <tbody>
                {demandList.length === 0 && (
                  <tr>
                    <td colSpan={6}>
                      <EmptyState
                        heading="No demands yet"
                        body="Create a new demand request to get started."
                        action={canCreate ? 'Create Demand' : undefined}
                        onAction={() => setShowNewForm(true)}
                      />
                    </td>
                  </tr>
                )}
                {demandList.map((demand) => (
                  <tr
                    key={demand.demand_id}
                    onClick={() => setSelectedId(demand.demand_id === selectedId ? null : demand.demand_id)}
                    className={`border-b border-gray-50 cursor-pointer hover:bg-[#F5F7F7] transition-colors ${
                      demand.demand_id === selectedId ? 'bg-[#EBF5F4]' : ''
                    } ${demand.demand_id === 'DEM-2026-1027' ? 'font-medium' : ''}`}
                  >
                    <td className="px-4 py-2 font-mono text-[#0B3D3A] font-semibold">{demand.demand_id}</td>
                    <td className="px-2 py-2 text-gray-600">{getCustomerName(demand.customer_id)}</td>
                    <td className="px-2 py-2 text-gray-600">{getLocationName(demand.destination_location_id)}</td>
                    <td className={`px-2 py-2 font-semibold ${getPriorityColor(demand.priority)}`}>
                      {demand.priority || '—'}
                    </td>
                    <td className="px-2 py-2"><StatusChip status={demand.status} size="sm" /></td>
                    <td className="px-2 py-2 text-gray-500 tabular-nums">
                      {demand.required_date ? new Date(demand.required_date).toLocaleDateString('en-AE', { day: '2-digit', month: 'short' }) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            // Kanban view
            <div className="flex gap-3 p-3 overflow-x-auto h-full">
              {STATUS_ORDER.map((status) => {
                const items = demandList.filter((d) => d.status === status);
                return (
                  <div key={status} className="flex-shrink-0 w-52">
                    <div className="flex items-center gap-2 mb-2">
                      <StatusChip status={status} size="sm" />
                      <span className="text-2xs text-gray-400 font-medium">{items.length}</span>
                    </div>
                    <div className="space-y-2">
                      {items.map((demand) => (
                        <div
                          key={demand.demand_id}
                          onClick={() => setSelectedId(demand.demand_id)}
                          className={`bg-white border rounded-lg p-2.5 cursor-pointer hover:shadow-card-hover transition-all ${
                            demand.demand_id === selectedId ? 'border-[#0E9C8F]' : 'border-[#DCE3E2]'
                          }`}
                        >
                          <p className="font-mono text-xs font-bold text-[#0B3D3A]">{demand.demand_id}</p>
                          <p className="text-2xs text-gray-500 mt-0.5">{getCustomerName(demand.customer_id)}</p>
                          <p className="text-2xs text-gray-400">{getLocationName(demand.destination_location_id)}</p>
                          {demand.priority === 'High' && (
                            <span className="text-2xs text-[#C62828] font-semibold">↑ High Priority</span>
                          )}
                        </div>
                      ))}
                      {items.length === 0 && (
                        <div className="border-2 border-dashed border-gray-100 rounded-lg p-3 text-center">
                          <p className="text-2xs text-gray-300">—</p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right panel — detail drawer */}
      {selectedDemand && (
        <div className="flex-1 overflow-y-auto bg-[#F8FAFA] border-l border-[#DCE3E2]">
          <div className="p-5">
            {/* Header */}
            <div className="flex items-start justify-between mb-5">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-lg font-bold text-[#0B3D3A]">{selectedDemand.demand_id}</span>
                  {selectedDemand.demand_id === 'DEM-2026-1027' && (
                    <span className="text-2xs bg-[#C99A3A]/15 text-[#C99A3A] border border-[#C99A3A]/30 px-1.5 py-0.5 rounded-full font-semibold">
                      FLAGSHIP
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <StatusChip status={selectedDemand.status} />
                  {selectedDemand.priority && (
                    <span className={`text-xs font-semibold ${getPriorityColor(selectedDemand.priority)}`}>
                      {selectedDemand.priority} Priority
                    </span>
                  )}
                </div>
              </div>
              <button onClick={() => setSelectedId(null)} className="text-gray-400 hover:text-gray-600 text-lg">✕</button>
            </div>

            {/* Info grid */}
            <div className="grid grid-cols-2 gap-3 mb-5">
              {[
                { label: 'Customer', value: getCustomerName(selectedDemand.customer_id) },
                { label: 'Destination', value: getLocationName(selectedDemand.destination_location_id) },
                { label: 'Required Date', value: selectedDemand.required_date ? new Date(selectedDemand.required_date).toLocaleDateString('en-AE', { dateStyle: 'medium' }) : '—' },
                { label: 'Requested Date', value: selectedDemand.requested_date ? new Date(selectedDemand.requested_date).toLocaleDateString('en-AE', { dateStyle: 'medium' }) : '—' },
              ].map(({ label, value }) => (
                <div key={label} className="bg-white border border-[#DCE3E2] rounded-lg p-3">
                  <p className="text-2xs text-gray-400 uppercase tracking-wider mb-0.5">{label}</p>
                  <p className="text-xs font-semibold text-[#0B1F1D]">{value}</p>
                </div>
              ))}
            </div>

            {/* Material lines */}
            <div className="bg-white border border-[#DCE3E2] rounded-xl mb-5">
              <div className="px-4 py-2.5 border-b border-[#DCE3E2]">
                <h3 className="text-xs font-semibold text-[#0B1F1D]">Material Lines ({demandLines.length})</h3>
              </div>
              <table className="w-full text-xs table-compact">
                <thead>
                  <tr className="bg-[#F5F7F7]">
                    <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Material</th>
                    <th className="text-right px-3 py-1.5 text-gray-400 font-medium">Qty</th>
                    <th className="text-right px-3 py-1.5 text-gray-400 font-medium">Est. Weight</th>
                    <th className="text-left px-3 py-1.5 text-gray-400 font-medium">CCU</th>
                  </tr>
                </thead>
                <tbody>
                  {demandLines.map((dl) => (
                    <tr key={dl.demand_line_id} className="border-t border-gray-50">
                      <td className="px-3 py-2 text-[#0B1F1D]">{getMaterialName(dl.material_id)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{dl.quantity ?? '—'}</td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {dl.estimated_weight_kg ? `${(dl.estimated_weight_kg / 1000).toFixed(2)} t` : '—'}
                      </td>
                      <td className="px-3 py-2 font-mono text-[#0B3D3A]">{dl.ccu_id || '—'}</td>
                    </tr>
                  ))}
                  {demandLines.length === 0 && (
                    <tr><td colSpan={4} className="px-3 py-3 text-center text-gray-300 text-xs">No material lines</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-2 mb-5">
              {selectedDemand.status === 'Draft' && ['PER-PLN', 'PER-CUS'].includes(currentPersonaId || '') && (
                <button
                  id="submit-demand-btn"
                  onClick={() => applyTransition('Demand', selectedDemand.demand_id, 'Submit for Approval')}
                  className="bg-[#0B3D3A] hover:bg-[#0E9C8F] text-white text-xs font-semibold px-4 py-2 rounded-md transition-all"
                >
                  Submit for Approval
                </button>
              )}
              {selectedDemand.status === 'Pending Approval' && canApprove && (
                <>
                  <button
                    id="approve-demand-btn"
                    onClick={() => applyTransition('Demand', selectedDemand.demand_id, 'Approve')}
                    className="bg-[#2E7D32] hover:bg-[#388E3C] text-white text-xs font-semibold px-4 py-2 rounded-md transition-all"
                  >
                    ✓ Approve
                  </button>
                  <button
                    id="reject-demand-btn"
                    onClick={() => applyTransition('Demand', selectedDemand.demand_id, 'Reject / Send Back')}
                    className="bg-[#C62828] hover:bg-[#D32F2F] text-white text-xs font-semibold px-4 py-2 rounded-md transition-all"
                  >
                    ✕ Reject
                  </button>
                </>
              )}
              {selectedDemand.status === 'Approved' && currentPersonaId === 'PER-SUP' && (
                <button
                  onClick={() => applyTransition('Demand', selectedDemand.demand_id, 'Mark Cargo Ready')}
                  className="bg-[#1565C0] hover:bg-[#1976D2] text-white text-xs font-semibold px-4 py-2 rounded-md transition-all"
                >
                  Mark Cargo Ready
                </button>
              )}
            </div>

            {/* Audit trail */}
            <div className="bg-white border border-[#DCE3E2] rounded-xl p-4">
              <h3 className="text-xs font-semibold text-[#0B1F1D] mb-3">Audit Trail</h3>
              <AuditFeed entityId={selectedDemand.demand_id} limit={8} />
            </div>
          </div>
        </div>
      )}

      {/* New Demand Modal (stub) */}
      {showNewForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center" onClick={() => setShowNewForm(false)}>
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-sm font-bold text-[#0B1F1D] mb-4">New Demand Request</h2>
            <div className="space-y-3">
              <div>
                <label className="text-2xs text-gray-500 uppercase tracking-wider block mb-1">Customer</label>
                <select className="w-full border border-[#DCE3E2] rounded-md px-3 py-2 text-xs focus:outline-none focus:border-[#0E9C8F]">
                  {seedData.customers?.map((c) => <option key={c.customer_id} value={c.customer_id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-2xs text-gray-500 uppercase tracking-wider block mb-1">Destination</label>
                <select className="w-full border border-[#DCE3E2] rounded-md px-3 py-2 text-xs focus:outline-none focus:border-[#0E9C8F]">
                  {seedData.locations?.filter(l => l.onshore_offshore === 'offshore').map((l) => (
                    <option key={l.location_id} value={l.location_id}>{l.short_name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-2xs text-gray-500 uppercase tracking-wider block mb-1">Required Date</label>
                  <input type="date" className="w-full border border-[#DCE3E2] rounded-md px-3 py-2 text-xs focus:outline-none focus:border-[#0E9C8F]" />
                </div>
                <div>
                  <label className="text-2xs text-gray-500 uppercase tracking-wider block mb-1">Priority</label>
                  <select className="w-full border border-[#DCE3E2] rounded-md px-3 py-2 text-xs focus:outline-none focus:border-[#0E9C8F]">
                    <option>High</option><option>Medium</option><option>Low</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="flex gap-2 mt-5">
              <button
                onClick={() => setShowNewForm(false)}
                className="flex-1 border border-[#DCE3E2] text-gray-600 text-xs font-medium py-2 rounded-md hover:bg-gray-50 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowNewForm(false);
                  useStore.getState().pushToast({ title: 'Demand Created', body: 'DEM-NEW-001 saved as Draft', variant: 'success' });
                }}
                className="flex-1 bg-[#0B3D3A] hover:bg-[#0E9C8F] text-white text-xs font-semibold py-2 rounded-md transition-all"
              >
                Create Demand
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
