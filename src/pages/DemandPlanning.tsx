import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStore } from '../store';
import { StatusChip } from '../components/common/StatusChip';
import { AuditFeed } from '../components/common/AuditFeed';
import { EmptyState } from '../components/common/EmptyState';

const STATUS_ORDER = [
  'Draft', 'Pending Approval', 'Approved', 'Cargo Ready', 'In Execution', 'Completed', 'Rejected'
];

type ViewMode = 'table' | 'kanban';

const getStatusTheme = (status: string, seedData: any) => {
  const statusColors = seedData?.ui_tokens?.status_colors || {};
  const DEFAULT_STATUS_COLORS: Record<string, string> = {
    Draft: '#616161',
    'Pending Approval': '#C99A3A',
    Approved: '#2E7D32',
    Rejected: '#C62828',
    'Cargo Ready': '#1565C0',
    'In Execution': '#0E9C8F',
    Completed: '#2E7D32',
    'Compliance Hold': '#C62828',
    Available: '#2E7D32',
    'In Use': '#0E9C8F',
    'Ready for Approval': '#C99A3A',
    'Posted to SAP': '#2E7D32',
    Invoiced: '#2E7D32',
    Scheduled: '#616161',
    Departed: '#1565C0',
    Approaching: '#0E9C8F',
    'At Berth': '#2E7D32',
    Open: '#C99A3A',
    Acknowledged: '#1565C0',
    Resolved: '#2E7D32',
  };
  const color = statusColors[status] || DEFAULT_STATUS_COLORS[status] || '#8A8F8C';

  const hexToRgba = (hex: string, alpha: number): string => {
    const cleanHex = hex.startsWith('#') ? hex.slice(1) : hex;
    const r = parseInt(cleanHex.slice(0, 2), 16) || 120;
    const g = parseInt(cleanHex.slice(2, 4), 16) || 120;
    const b = parseInt(cleanHex.slice(4, 6), 16) || 120;
    return `rgba(${r},${g},${b},${alpha})`;
  };

  return {
    bg: hexToRgba(color, 0.08),
    border: hexToRgba(color, 0.45),
    color,
  };
};

interface LineItemForm {
  id: string;
  material_id: string;
  quantity: number;
  estimated_weight_kg: number;
  ccu_id?: string;
}

export function DemandPlanning() {
  const [searchParams] = useSearchParams();
  const paramId = searchParams.get('id');
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [selectedId, setSelectedId] = useState<string | null>(paramId || 'DEM-2026-1027');
  const [showNewForm, setShowNewForm] = useState(false);

  useEffect(() => {
    if (paramId) {
      setSelectedId(paramId);
    }
  }, [paramId]);

  const { seedData, demands, applyTransition, currentPersonaId, createDemand } = useStore((s) => ({
    seedData: s.seedData,
    demands: s.demands,
    applyTransition: s.applyTransition,
    currentPersonaId: s.currentPersonaId,
    createDemand: s.createDemand,
  }));

  // New Demand Form State
  const [customerId, setCustomerId] = useState('CUST-001');
  const [destinationId, setDestinationId] = useState('LOC-UZK');
  const [priority, setPriority] = useState('High');
  const [requiredDate, setRequiredDate] = useState('2026-08-21');
  const [notes, setNotes] = useState('');
  const [lineItems, setLineItems] = useState<LineItemForm[]>([
    { id: '1', material_id: 'MAT-DRILL-01', quantity: 10, estimated_weight_kg: 2500, ccu_id: 'CCU-26001' },
    { id: '2', material_id: 'MAT-CHEM-03', quantity: 4, estimated_weight_kg: 800, ccu_id: 'CCU-26002' },
  ]);

  if (!seedData) return null;

  const demandList = Object.values(demands).sort((a, b) => {
    const prio = { High: 0, Medium: 1, Low: 2 };
    return (prio[a.priority as keyof typeof prio] ?? 3) - (prio[b.priority as keyof typeof prio] ?? 3);
  });

  const selectedDemand = selectedId ? demands[selectedId] : null;
  const demandLines = selectedId
    ? (seedData.demand_lines || []).filter((dl) => dl.demand_id === selectedId)
    : [];

  const canApprove = currentPersonaId === 'PER-APR';
  const canCreate = ['PER-PLN', 'PER-CUS', 'PER-OPS'].includes(currentPersonaId || '');

  const getCustomerName = (custCode?: string) =>
    seedData.customers?.find((c) => c.customer_id === custCode)?.short_name || custCode || '—';

  const getLocationName = (locId?: string) =>
    seedData.locations?.find((l) => l.location_id === locId)?.short_name || locId || '—';

  const getMaterialName = (matId?: string) =>
    seedData.materials?.find((m) => m.material_id === matId)?.name || matId || '—';

  const getPriorityColor = (prio?: string) => {
    if (prio === 'High') return 'text-[#C62828]';
    if (prio === 'Medium') return 'text-[#C99A3A]';
    return 'text-gray-400';
  };

  const handleAddLine = () => {
    const defaultMat = seedData.materials?.[0];
    setLineItems([
      ...lineItems,
      {
        id: String(Date.now()),
        material_id: defaultMat?.material_id || 'MAT-DRILL-01',
        quantity: 1,
        estimated_weight_kg: defaultMat?.weight_per_unit_kg || 500,
        ccu_id: '',
      },
    ]);
  };

  const handleRemoveLine = (id: string) => {
    if (lineItems.length === 1) return;
    setLineItems(lineItems.filter((item) => item.id !== id));
  };

  const handleLineChange = (id: string, field: keyof LineItemForm, val: any) => {
    setLineItems(
      lineItems.map((item) => {
        if (item.id !== id) return item;

        const updated = { ...item, [field]: val };
        if (field === 'material_id') {
          const mat = seedData.materials?.find((m) => m.material_id === val);
          if (mat?.weight_per_unit_kg) {
            updated.estimated_weight_kg = mat.weight_per_unit_kg * updated.quantity;
          }
        } else if (field === 'quantity') {
          const mat = seedData.materials?.find((m) => m.material_id === item.material_id);
          if (mat?.weight_per_unit_kg) {
            updated.estimated_weight_kg = mat.weight_per_unit_kg * Number(val);
          }
        }
        return updated;
      })
    );
  };

  const handleCreateDemand = (autoSubmit = false) => {
    const newId = createDemand(
      {
        customer_id: customerId,
        destination_location_id: destinationId,
        priority: priority,
        required_date: requiredDate,
        notes: notes,
      },
      lineItems.map((li) => ({
        material_id: li.material_id,
        quantity: Number(li.quantity),
        estimated_weight_kg: Number(li.estimated_weight_kg),
        ccu_id: li.ccu_id || undefined,
      }))
    );

    if (autoSubmit) {
      applyTransition('Demand', newId, 'Submit for Approval');
    }

    setSelectedId(newId);
    setShowNewForm(false);
  };

  const totalWeightKg = lineItems.reduce((acc, curr) => acc + (Number(curr.estimated_weight_kg) || 0), 0);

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
                className="bg-[#0B3D3A] hover:bg-[#0E9C8F] text-white text-xs font-medium px-3 py-1.5 rounded-md transition-all shadow-sm flex items-center gap-1"
              >
                <span>+</span> New Demand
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
                      {items.map((demand) => {
                        const theme = getStatusTheme(status, seedData);
                        const isSelected = demand.demand_id === selectedId;
                        return (
                          <div
                            key={demand.demand_id}
                            onClick={() => setSelectedId(demand.demand_id)}
                            className="p-3 cursor-pointer rounded-xl border border-l-4 transition-all duration-200 shadow-[0_2px_3px_rgba(0,0,0,0.04)] hover:shadow-[0_3px_5px_rgba(0,0,0,0.06)] hover:-translate-y-0.5"
                            style={{
                              backgroundColor: theme.bg,
                              borderLeftColor: theme.color,
                              borderColor: isSelected ? theme.color : theme.border,
                            }}
                          >
                            <p className="font-mono text-xs font-bold truncate" style={{ color: theme.color }}>{demand.demand_id}</p>
                            <p className="text-2xs text-[#0B1F1D] font-semibold mt-1 truncate" title={getCustomerName(demand.customer_id)}>{getCustomerName(demand.customer_id)}</p>
                            <p className="text-2xs text-gray-500 font-medium truncate" title={getLocationName(demand.destination_location_id)}>{getLocationName(demand.destination_location_id)}</p>
                            {demand.priority === 'High' && (
                              <span className="text-2xs text-[#C62828] font-bold mt-1.5 block">↑ High Priority</span>
                            )}
                          </div>
                        );
                      })}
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
            <div className="bg-white border border-[#DCE3E2] rounded-xl mb-5 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-[#DCE3E2] flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#0B1F1D]">Material Lines ({demandLines.length})</h3>
                <span className="text-2xs text-gray-400 tabular-nums">
                  Total Weight: {(demandLines.reduce((acc, curr) => acc + (curr.estimated_weight_kg || 0), 0) / 1000).toFixed(2)} t
                </span>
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
                      <td className="px-3 py-2 text-[#0B1F1D] font-medium">{getMaterialName(dl.material_id)}</td>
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

            {/* Rejection Alert Banner */}
            {selectedDemand.status === 'Rejected' && (
              <div className="bg-[#C62828]/10 border border-[#C62828]/30 rounded-xl p-3.5 mb-5 flex items-start gap-3">
                <span className="text-base">⚠️</span>
                <div>
                  <h4 className="text-xs font-bold text-[#C62828]">Demand Request Rejected & Sent Back</h4>
                  <p className="text-2xs text-gray-600 mt-0.5">
                    This requisition was rejected during review. Review the audit trail below and click Re-submit for Approval once corrected.
                  </p>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-wrap gap-2 mb-5">
              {selectedDemand.status === 'Draft' && (
                <button
                  id="submit-demand-btn"
                  onClick={() => applyTransition('Demand', selectedDemand.demand_id, 'Submit for Approval')}
                  className="bg-[#0B3D3A] hover:bg-[#0E9C8F] text-white text-xs font-semibold px-4 py-2 rounded-md transition-all shadow-sm"
                >
                  Submit for Approval
                </button>
              )}
              {selectedDemand.status === 'Rejected' && (
                <button
                  id="resubmit-demand-btn"
                  onClick={() => applyTransition('Demand', selectedDemand.demand_id, 'Submit for Approval')}
                  className="bg-[#C99A3A] hover:bg-[#D9AA4A] text-white text-xs font-semibold px-4 py-2 rounded-md transition-all shadow-sm flex items-center gap-1"
                >
                  <span>↺</span> Re-submit for Approval
                </button>
              )}

              {selectedDemand.status === 'Approved' && (
                <button
                  onClick={() => applyTransition('Demand', selectedDemand.demand_id, 'Mark Cargo Ready')}
                  className="bg-[#1565C0] hover:bg-[#1976D2] text-white text-xs font-semibold px-4 py-2 rounded-md transition-all shadow-sm"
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

      {/* New Demand Form Modal (Full End-to-End Builder) */}
      {showNewForm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowNewForm(false)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-[#DCE3E2] flex items-center justify-between bg-[#F5F7F7]">
              <div>
                <h2 className="text-base font-bold text-[#0B1F1D]">Create New Demand Request</h2>
                <p className="text-2xs text-gray-500">Offshore Material Supply Requisition</p>
              </div>
              <button onClick={() => setShowNewForm(false)} className="text-gray-400 hover:text-gray-600 text-lg font-bold">✕</button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              {/* Header Info Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-2xs font-semibold text-gray-600 uppercase tracking-wider block mb-1">Customer / Entity</label>
                  <select
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="w-full border border-[#DCE3E2] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#0E9C8F] bg-white font-medium text-[#0B1F1D]"
                  >
                    {seedData.customers?.map((c) => (
                      <option key={c.customer_id} value={c.customer_id}>{c.name} ({c.short_name})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-2xs font-semibold text-gray-600 uppercase tracking-wider block mb-1">Offshore Destination</label>
                  <select
                    value={destinationId}
                    onChange={(e) => setDestinationId(e.target.value)}
                    className="w-full border border-[#DCE3E2] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#0E9C8F] bg-white font-medium text-[#0B1F1D]"
                  >
                    {seedData.locations?.filter(l => l.onshore_offshore === 'offshore').map((l) => (
                      <option key={l.location_id} value={l.location_id}>{l.name} ({l.short_name})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-2xs font-semibold text-gray-600 uppercase tracking-wider block mb-1">Required Date</label>
                  <input
                    type="date"
                    value={requiredDate}
                    onChange={(e) => setRequiredDate(e.target.value)}
                    className="w-full border border-[#DCE3E2] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#0E9C8F] bg-white font-medium text-[#0B1F1D]"
                  />
                </div>

                <div>
                  <label className="text-2xs font-semibold text-gray-600 uppercase tracking-wider block mb-1">Priority Level</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full border border-[#DCE3E2] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#0E9C8F] bg-white font-semibold text-[#0B1F1D]"
                  >
                    <option value="High">High Priority</option>
                    <option value="Medium">Medium Priority</option>
                    <option value="Low">Low Priority</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-2xs font-semibold text-gray-600 uppercase tracking-wider block mb-1">Notes / Instructions</label>
                <input
                  type="text"
                  placeholder="e.g. Critical drilling fluid refill for SARB Field platform operations"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full border border-[#DCE3E2] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#0E9C8F] bg-white text-[#0B1F1D]"
                />
              </div>

              {/* Material Line Items Section */}
              <div className="border border-[#DCE3E2] rounded-xl p-4 bg-[#F9FBFB]">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-xs font-bold text-[#0B1F1D]">Material Line Items ({lineItems.length})</h3>
                    <p className="text-2xs text-gray-400">Add materials and assigned CCU containers</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddLine}
                    className="text-2xs bg-[#0B3D3A] hover:bg-[#0E9C8F] text-white font-semibold px-2.5 py-1 rounded transition-all flex items-center gap-1"
                  >
                    <span>+</span> Add Line
                  </button>
                </div>

                <div className="space-y-2.5">
                  {lineItems.map((item, idx) => (
                    <div key={item.id} className="bg-white border border-[#DCE3E2] rounded-lg p-3 grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-6">
                        <label className="text-2xs text-gray-400 block mb-0.5">Material</label>
                        <select
                          value={item.material_id}
                          onChange={(e) => handleLineChange(item.id, 'material_id', e.target.value)}
                          className="w-full border border-gray-200 rounded px-2 py-1 text-2xs text-[#0B1F1D] focus:outline-none focus:border-[#0E9C8F]"
                        >
                          {seedData.materials?.map((m) => (
                            <option key={m.material_id} value={m.material_id}>
                              {m.name} ({m.category || 'General'})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="col-span-2">
                        <label className="text-2xs text-gray-400 block mb-0.5">Qty</label>
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => handleLineChange(item.id, 'quantity', e.target.value)}
                          className="w-full border border-gray-200 rounded px-2 py-1 text-2xs tabular-nums text-[#0B1F1D] focus:outline-none focus:border-[#0E9C8F]"
                        />
                      </div>

                      <div className="col-span-3">
                        <label className="text-2xs text-gray-400 block mb-0.5">Est. Weight (kg)</label>
                        <input
                          type="number"
                          value={item.estimated_weight_kg}
                          onChange={(e) => handleLineChange(item.id, 'estimated_weight_kg', e.target.value)}
                          className="w-full border border-gray-200 rounded px-2 py-1 text-2xs tabular-nums text-[#0B1F1D] focus:outline-none focus:border-[#0E9C8F]"
                        />
                      </div>

                      <div className="col-span-1 text-right pt-3">
                        {lineItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveLine(item.id)}
                            className="text-gray-400 hover:text-[#C62828] text-xs font-bold transition-colors"
                            title="Remove Line"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Total weight summary */}
                <div className="mt-3 pt-2 border-t border-gray-200 flex items-center justify-between text-2xs text-gray-500">
                  <span>Lines: <strong className="text-[#0B1F1D]">{lineItems.length}</strong></span>
                  <span>Total Estimated Weight: <strong className="text-[#0B3D3A] font-semibold">{(totalWeightKg / 1000).toFixed(2)} tonnes</strong> ({totalWeightKg.toLocaleString()} kg)</span>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3 border-t border-[#DCE3E2] bg-[#F5F7F7] flex items-center justify-between flex-shrink-0">
              <button
                type="button"
                onClick={() => setShowNewForm(false)}
                className="border border-[#DCE3E2] text-gray-600 hover:bg-gray-100 text-xs font-medium px-4 py-2 rounded-lg transition-all"
              >
                Cancel
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  id="save-draft-btn"
                  onClick={() => handleCreateDemand(false)}
                  className="border border-[#0B3D3A] text-[#0B3D3A] hover:bg-[#0B3D3A]/10 text-xs font-semibold px-4 py-2 rounded-lg transition-all"
                >
                  Save as Draft
                </button>
                <button
                  type="button"
                  id="save-submit-btn"
                  onClick={() => handleCreateDemand(true)}
                  className="bg-[#0B3D3A] hover:bg-[#0E9C8F] text-white text-xs font-semibold px-4 py-2 rounded-lg transition-all shadow-sm"
                >
                  Save & Submit for Approval
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
