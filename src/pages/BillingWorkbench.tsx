import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStore } from '../store';
import { StatusChip } from '../components/common/StatusChip';
import { formatAED } from '../data/seedLoader';

export function BillingWorkbench() {
  const [searchParams] = useSearchParams();
  const paramId = searchParams.get('id');
  const [selectedId, setSelectedId] = useState<string | null>(paramId || 'BILL-2608-004');
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (paramId) {
      setSelectedId(paramId);
    }
  }, [paramId]);

  const { seedData, billingRequests, voyages, workOrders, applyTransition, pushToast, currentPersonaId } = useStore((s) => ({
    seedData: s.seedData,
    billingRequests: s.billingRequests,
    voyages: s.voyages,
    workOrders: s.workOrders,
    applyTransition: s.applyTransition,
    pushToast: s.pushToast,
    currentPersonaId: s.currentPersonaId,
  }));

  if (!seedData) return null;

  const brList = Object.values(billingRequests).sort((a, b) =>
    (b.created_date || '').localeCompare(a.created_date || '')
  );
  const selected = selectedId ? billingRequests[selectedId] : null;
  const selectedLines = selectedId
    ? (seedData.billing_lines || []).filter((bl) => bl.billing_request_id === selectedId)
    : [];

  const getCustomerName = (customerId?: string) =>
    seedData.customers?.find((c) => c.customer_id === customerId)?.short_name || customerId || '—';

  const canEdit = ['PER-BIL', 'PER-OPS', 'PER-FIN'].includes(currentPersonaId || '');

  const completedVoyagesWithoutBilling = Object.values(voyages).filter((v) => {
    if (v.status !== 'Completed') return false;
    return !Object.values(billingRequests).some((br) => br.voyage_id === v.voyage_id);
  });

  const handleGenerateFromVoyage = () => {
    setGenerating(true);
    setTimeout(() => {
      setGenerating(false);
      pushToast({
        title: 'Billing Generated',
        body: 'BILL-AUTO-001 created from voyage actuals',
        variant: 'success',
      });
    }, 1200);
  };

  return (
    <div className="flex h-[calc(100vh-56px)] overflow-hidden">
      {/* Left panel */}
      <div className="bg-white border-r border-[#DCE3E2] overflow-y-auto flex-shrink-0" style={{ width: '400px' }}>
        <div className="px-4 py-3 border-b border-[#DCE3E2] flex items-center justify-between">
          <div>
            <h1 className="text-sm font-bold text-[#0B1F1D]">Billing Workbench</h1>
            <p className="text-2xs text-gray-400">{brList.length} billing requests</p>
          </div>
          {canEdit && completedVoyagesWithoutBilling.length > 0 && (
            <button
              id="generate-billing-btn"
              onClick={handleGenerateFromVoyage}
              disabled={generating}
              className="bg-[#0B3D3A] hover:bg-[#0E9C8F] text-white text-xs font-semibold px-3 py-1.5 rounded-md transition-all disabled:opacity-60"
            >
              {generating ? '⌛ Generating…' : '+ Generate from Voyage'}
            </button>
          )}
        </div>

        <div className="divide-y divide-gray-50">
          {brList.map((br) => (
            <button
              key={br.billing_request_id}
              id={`billing-${br.billing_request_id}`}
              onClick={() => setSelectedId(br.billing_request_id)}
              className={`w-full text-left px-4 py-3 hover:bg-[#F5F7F7] transition-colors ${
                selectedId === br.billing_request_id ? 'bg-[#EBF5F4] border-l-2 border-[#0E9C8F]' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="font-mono text-xs font-bold text-[#0B3D3A]">{br.billing_request_id}</span>
                    {(br.billing_request_id === 'BILL-2608-004' || br.billing_request_id === 'BILL-2608-005') && (
                      <span className="text-2xs bg-[#C99A3A]/15 text-[#C99A3A] border border-[#C99A3A]/30 px-1 py-0.5 rounded-sm font-bold">DEMO</span>
                    )}
                  </div>
                  <p className="text-2xs text-gray-500">{getCustomerName(br.customer_id)}</p>
                  <p className="text-xs font-bold tabular-nums text-[#0B3D3A]">{formatAED(br.total_aed)}</p>
                </div>
                <StatusChip status={br.status} size="sm" />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Right panel */}
      {selected ? (
        <div className="flex-1 overflow-y-auto bg-[#F8FAFA] p-5">
          <div className="max-w-3xl">
            {/* Header */}
            <div className="flex items-start justify-between mb-5">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xl font-bold text-[#0B1F1D]">{selected.billing_request_id}</span>
                  <StatusChip status={selected.status} />
                </div>
                <p className="text-xs text-gray-500">{getCustomerName(selected.customer_id)} · Voyage {selected.voyage_id}</p>
              </div>
              <button onClick={() => setSelectedId(null)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>

            {/* Summary cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
              {[
                { label: 'Handling', value: formatAED(selected.handling_charge) },
                { label: 'Transport', value: formatAED(selected.transport_charge) },
                { label: 'Marine Svc', value: formatAED(selected.marine_service_charge) },
                { label: 'Total', value: formatAED(selected.total_aed), highlight: true },
              ].map(({ label, value, highlight }) => (
                <div key={label} className={`rounded-xl p-4 border ${highlight ? 'bg-[#0B3D3A] border-[#0B3D3A] text-white' : 'bg-white border-[#DCE3E2]'}`}>
                  <p className={`text-2xs uppercase tracking-wider mb-0.5 ${highlight ? 'text-white/60' : 'text-gray-400'}`}>{label}</p>
                  <p className={`text-base font-bold tabular-nums ${highlight ? 'text-white' : 'text-[#0B1F1D]'}`}>{value}</p>
                </div>
              ))}
            </div>

            {/* Line items */}
            <div className="bg-white border border-[#DCE3E2] rounded-xl mb-5">
              <div className="px-4 py-3 border-b border-[#DCE3E2] flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#0B1F1D]">Billing Lines ({selectedLines.length})</h3>
                {selected.duplicate_check && (
                  <span className={`text-2xs font-semibold px-2 py-0.5 rounded ${
                    selected.duplicate_check === 'No duplicate found'
                      ? 'text-[#2E7D32] bg-green-50'
                      : 'text-[#C99A3A] bg-amber-50'
                  }`}>
                    {selected.duplicate_check}
                  </span>
                )}
              </div>
              <table className="w-full text-xs table-compact">
                <thead>
                  <tr className="bg-[#F5F7F7]">
                    <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Service</th>
                    <th className="text-right px-3 py-1.5 text-gray-400 font-medium">Qty</th>
                    <th className="text-right px-3 py-1.5 text-gray-400 font-medium">Rate (AED)</th>
                    <th className="text-right px-3 py-1.5 text-gray-400 font-medium">Amount (AED)</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedLines.length === 0 ? (
                    <tr><td colSpan={4} className="px-3 py-4 text-center text-gray-300">No billing lines — generate from voyage actuals</td></tr>
                  ) : (
                    selectedLines.map((bl) => {
                      const svc = seedData.service_catalog?.find((s) => s.service_id === bl.service_id);
                      return (
                        <tr key={bl.billing_line_id} className="border-t border-gray-50">
                          <td className="px-3 py-2">{bl.description || svc?.name || bl.service_id}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{bl.quantity?.toLocaleString()}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{bl.unit_price?.toLocaleString()}</td>
                          <td className="px-3 py-2 text-right tabular-nums font-semibold">{bl.amount?.toLocaleString()}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                {selectedLines.length > 0 && (
                  <tfoot>
                    <tr className="border-t-2 border-[#DCE3E2] bg-[#F5F7F7]">
                      <td colSpan={3} className="px-3 py-2 text-xs font-bold text-[#0B1F1D] text-right">Total</td>
                      <td className="px-3 py-2 text-right text-xs font-bold tabular-nums text-[#0B3D3A]">
                        {selectedLines.reduce((s, l) => s + (l.amount || 0), 0).toLocaleString()}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>

            {/* Actions */}
            {canEdit && (
              <div className="flex gap-2">
                {selected.status === 'Pending Validation' && (
                  <button
                    id="validate-billing-btn"
                    onClick={() => applyTransition('BillingRequest', selected.billing_request_id, 'Validate & Submit')}
                    className="bg-[#0B3D3A] hover:bg-[#0E9C8F] text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-all"
                  >
                    Validate & Submit
                  </button>
                )}
                {selected.status === 'Approved' && (
                  <button
                    id="post-sap-billing-btn"
                    onClick={() => applyTransition('BillingRequest', selected.billing_request_id, 'Post to SAP')}
                    className="bg-[#2E7D32] hover:bg-[#388E3C] text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-all"
                  >
                    Post to SAP
                  </button>
                )}
                {selected.status === 'Ready for Approval' && (
                  <button
                    onClick={() => applyTransition('BillingRequest', selected.billing_request_id, 'Approve Billing')}
                    className="bg-[#2E7D32] hover:bg-[#388E3C] text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-all"
                  >
                    ✓ Approve Billing
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-gray-300">
          <div className="text-center">
            <div className="text-4xl mb-2">🧾</div>
            <p className="text-sm">Select a billing request</p>
          </div>
        </div>
      )}
    </div>
  );
}
