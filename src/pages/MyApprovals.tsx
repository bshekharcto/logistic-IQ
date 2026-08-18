import { useState } from 'react';
import { useStore } from '../store';
import { StatusChip } from '../components/common/StatusChip';
import { AuditFeed } from '../components/common/AuditFeed';

type ApprovalItem = {
  id: string;
  entityType: 'Demand' | 'Manifest' | 'BillingRequest';
  title: string;
  subtitle: string;
  status: string;
  taskId: string;
  priority?: string;
};

export function MyApprovals() {
  const [selectedItem, setSelectedItem] = useState<ApprovalItem | null>(null);

  const { seedData, demands, manifests, billingRequests, personaTasks, applyTransition, currentPersonaId } = useStore((s) => ({
    seedData: s.seedData,
    demands: s.demands,
    manifests: s.manifests,
    billingRequests: s.billingRequests,
    personaTasks: s.personaTasks,
    applyTransition: s.applyTransition,
    currentPersonaId: s.currentPersonaId,
  }));

  if (!seedData) return null;

  const canApprove = currentPersonaId === 'PER-APR' || currentPersonaId === 'PER-FIN';

  // Build unified approval inbox from persona_tasks
  const approvalTasks = Object.values(personaTasks).filter(
    (t) => t.task_type === 'Approval' && t.status === 'Open' &&
      (!currentPersonaId || t.assigned_persona_id === currentPersonaId)
  );

  const getLocationName = (locationId?: string) =>
    seedData.locations?.find((l) => l.location_id === locationId)?.short_name || locationId || '—';
  const getCustomerName = (customerId?: string) =>
    seedData.customers?.find((c) => c.customer_id === customerId)?.short_name || customerId || '—';

  const allApprovals: ApprovalItem[] = [
    // Demands pending approval
    ...Object.values(demands)
      .filter((d) => d.status === 'Pending Approval')
      .map((d) => ({
        id: d.demand_id,
        entityType: 'Demand' as const,
        title: `${d.demand_id} — ${getCustomerName(d.customer_id)}`,
        subtitle: `→ ${getLocationName(d.destination_location_id)} · ${d.priority || 'Normal'} Priority`,
        status: d.status,
        taskId: approvalTasks.find((t) => t.related_entity_id === d.demand_id)?.task_id || '',
        priority: d.priority,
      })),
    // Manifests pending approval
    ...Object.values(manifests)
      .filter((m) => m.status === 'Pending Approval' || m.status === 'Submitted')
      .map((m) => ({
        id: m.manifest_id,
        entityType: 'Manifest' as const,
        title: `${m.manifest_id} — Manifest`,
        subtitle: `${getLocationName(m.origin_location_id)} → ${getLocationName(m.destination_location_id)}`,
        status: m.status,
        taskId: approvalTasks.find((t) => t.related_entity_id === m.manifest_id)?.task_id || '',
      })),
    // Billing requests pending approval
    ...Object.values(billingRequests)
      .filter((b) => b.status === 'Ready for Approval' || b.status === 'Pending Validation')
      .map((b) => ({
        id: b.billing_request_id,
        entityType: 'BillingRequest' as const,
        title: `${b.billing_request_id} — Billing`,
        subtitle: `${getCustomerName(b.customer_id)} · AED ${(b.total_aed || 0).toLocaleString()}`,
        status: b.status,
        taskId: approvalTasks.find((t) => t.related_entity_id === b.billing_request_id)?.task_id || '',
      })),
  ];

  const handleApprove = (item: ApprovalItem) => {
    const actionMap: Record<string, string> = {
      Demand: 'Approve',
      Manifest: 'Approve Manifest',
      BillingRequest: 'Approve Billing',
    };
    applyTransition(item.entityType, item.id, actionMap[item.entityType]);
    setSelectedItem(null);
  };

  const handleReject = (item: ApprovalItem) => {
    const actionMap: Record<string, string> = {
      Demand: 'Reject / Send Back',
      Manifest: 'Reject Manifest',
      BillingRequest: 'Reject Billing',
    };
    applyTransition(item.entityType, item.id, actionMap[item.entityType]);
    setSelectedItem(null);
  };

  return (
    <div className="flex h-[calc(100vh-56px)] overflow-hidden bg-[#F5F7F7]">
      {/* Left — inbox list */}
      <div className="bg-white border-r border-[#DCE3E2] overflow-y-auto flex-shrink-0" style={{ width: '380px' }}>
        <div className="px-4 py-3 border-b border-[#DCE3E2]">
          <h1 className="text-sm font-bold text-[#0B1F1D]">My Approvals</h1>
          <p className="text-2xs text-gray-400">{allApprovals.length} items pending your review</p>
        </div>

        {allApprovals.length === 0 ? (
          <div className="p-6 text-center">
            <div className="w-10 h-10 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-2">
              <span className="text-lg">✓</span>
            </div>
            <p className="text-sm font-medium text-gray-600">All caught up!</p>
            <p className="text-xs text-gray-400 mt-1">No pending approvals in your queue.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {allApprovals.map((item) => (
              <button
                key={item.id}
                id={`approval-item-${item.id}`}
                onClick={() => setSelectedItem(item)}
                className={`w-full text-left px-4 py-3 hover:bg-[#F5F7F7] transition-colors ${
                  selectedItem?.id === item.id ? 'bg-[#EBF5F4] border-l-2 border-[#0E9C8F]' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className={`text-2xs font-semibold px-1.5 py-0.5 rounded ${
                        item.entityType === 'Demand' ? 'bg-blue-50 text-blue-700' :
                        item.entityType === 'Manifest' ? 'bg-purple-50 text-purple-700' :
                        'bg-amber-50 text-amber-700'
                      }`}>
                        {item.entityType === 'BillingRequest' ? 'BILLING' : item.entityType.toUpperCase()}
                      </span>
                      {item.priority === 'High' && (
                        <span className="text-2xs text-[#C62828] font-bold">↑ HIGH</span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-[#0B1F1D] leading-tight">{item.title}</p>
                    <p className="text-2xs text-gray-400 mt-0.5">{item.subtitle}</p>
                  </div>
                  <StatusChip status={item.status} size="sm" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right — detail */}
      {selectedItem ? (
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-2xl">
            {/* Entity detail */}
            <div className="bg-white border border-[#DCE3E2] rounded-xl p-5 mb-5">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h2 className="text-base font-bold text-[#0B1F1D] font-mono">{selectedItem.id}</h2>
                    <StatusChip status={selectedItem.status} />
                  </div>
                  <p className="text-xs text-gray-500">{selectedItem.subtitle}</p>
                </div>
              </div>

              {/* Demand details */}
              {selectedItem.entityType === 'Demand' && (() => {
                const demand = demands[selectedItem.id];
                const demandLines = seedData.demand_lines.filter((dl) => dl.demand_id === selectedItem.id);
                if (!demand) return null;
                return (
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { label: 'Customer', value: getCustomerName(demand.customer_id) },
                        { label: 'Destination', value: getLocationName(demand.destination_location_id) },
                        { label: 'Priority', value: demand.priority || '—' },
                      ].map(({ label, value }) => (
                        <div key={label} className="bg-[#F5F7F7] rounded-lg p-2.5">
                          <p className="text-2xs text-gray-400 uppercase tracking-wider">{label}</p>
                          <p className="text-xs font-semibold text-[#0B1F1D] mt-0.5">{value}</p>
                        </div>
                      ))}
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-600 mb-2">Material Lines</p>
                      <div className="border border-[#DCE3E2] rounded-lg overflow-hidden">
                        <table className="w-full text-xs">
                          <thead className="bg-[#F5F7F7]">
                            <tr>
                              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Material</th>
                              <th className="text-right px-3 py-1.5 text-gray-400 font-medium">Qty</th>
                              <th className="text-right px-3 py-1.5 text-gray-400 font-medium">Weight</th>
                            </tr>
                          </thead>
                          <tbody>
                            {demandLines.map((dl) => (
                              <tr key={dl.demand_line_id} className="border-t border-gray-50">
                                <td className="px-3 py-2">{seedData.materials?.find(m => m.material_id === dl.material_id)?.name || dl.material_id}</td>
                                <td className="px-3 py-2 text-right tabular-nums">{dl.quantity}</td>
                                <td className="px-3 py-2 text-right tabular-nums">
                                  {dl.estimated_weight_kg ? `${(dl.estimated_weight_kg / 1000).toFixed(2)} t` : '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Billing details */}
              {selectedItem.entityType === 'BillingRequest' && (() => {
                const br = billingRequests[selectedItem.id];
                const lines = seedData.billing_lines?.filter((bl) => bl.billing_request_id === selectedItem.id) || [];
                if (!br) return null;
                return (
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { label: 'Total Amount', value: `AED ${(br.total_aed || 0).toLocaleString()}` },
                        { label: 'Duplicate Check', value: br.duplicate_check || '—' },
                        { label: 'Customer', value: getCustomerName(br.customer_id) },
                      ].map(({ label, value }) => (
                        <div key={label} className="bg-[#F5F7F7] rounded-lg p-2.5">
                          <p className="text-2xs text-gray-400 uppercase tracking-wider">{label}</p>
                          <p className="text-xs font-semibold text-[#0B1F1D] mt-0.5">{value}</p>
                        </div>
                      ))}
                    </div>
                    {lines.length > 0 && (
                      <div className="border border-[#DCE3E2] rounded-lg overflow-hidden">
                        <table className="w-full text-xs">
                          <thead className="bg-[#F5F7F7]">
                            <tr>
                              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Service</th>
                              <th className="text-right px-3 py-1.5 text-gray-400 font-medium">Qty</th>
                              <th className="text-right px-3 py-1.5 text-gray-400 font-medium">Unit Price</th>
                              <th className="text-right px-3 py-1.5 text-gray-400 font-medium">Amount</th>
                            </tr>
                          </thead>
                          <tbody>
                            {lines.map((bl) => (
                              <tr key={bl.billing_line_id} className="border-t border-gray-50">
                                <td className="px-3 py-1.5">{bl.description || bl.service_id}</td>
                                <td className="px-3 py-1.5 text-right tabular-nums">{bl.quantity}</td>
                                <td className="px-3 py-1.5 text-right tabular-nums">AED {bl.unit_price?.toLocaleString()}</td>
                                <td className="px-3 py-1.5 text-right tabular-nums font-medium">AED {bl.amount?.toLocaleString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Action buttons */}
            {canApprove && (
              <div className="flex gap-3 mb-5">
                <button
                  id={`approve-btn-${selectedItem.id}`}
                  onClick={() => handleApprove(selectedItem)}
                  className="flex-1 bg-[#2E7D32] hover:bg-[#388E3C] text-white text-sm font-semibold py-2.5 rounded-lg transition-all flex items-center justify-center gap-2"
                >
                  <span>✓</span> Approve
                </button>
                <button
                  id={`reject-btn-${selectedItem.id}`}
                  onClick={() => handleReject(selectedItem)}
                  className="flex-1 border border-[#C62828] text-[#C62828] hover:bg-[#C62828]/5 text-sm font-semibold py-2.5 rounded-lg transition-all flex items-center justify-center gap-2"
                >
                  <span>✕</span> Reject / Send Back
                </button>
              </div>
            )}

            {/* Audit trail */}
            <div className="bg-white border border-[#DCE3E2] rounded-xl p-4">
              <h3 className="text-xs font-semibold text-[#0B1F1D] mb-3">Approval History</h3>
              <AuditFeed entityId={selectedItem.id} limit={6} />
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-gray-300">
          <div className="text-center">
            <div className="text-4xl mb-2">📋</div>
            <p className="text-sm">Select an item to review</p>
          </div>
        </div>
      )}
    </div>
  );
}
