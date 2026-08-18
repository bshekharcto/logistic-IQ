import { useState } from 'react';
import { useStore } from '../store';
import { StatusChip } from '../components/common/StatusChip';
import { formatAED } from '../data/seedLoader';
import { SimButton } from '../components/sim/SimButton';

export function CommercialApprovals() {
  const [selectedId, setSelectedId] = useState<string | null>('BILL-2608-005');
  const [postingToSAP, setPostingToSAP] = useState(false);
  const [sapPosted, setSapPosted] = useState<Record<string, boolean>>({});

  const { seedData, billingRequests, sapLog, applyTransition, simulateSAPPost, currentPersonaId } = useStore((s) => ({
    seedData: s.seedData,
    billingRequests: s.billingRequests,
    sapLog: s.sapLog,
    applyTransition: s.applyTransition,
    simulateSAPPost: s.simulateSAPPost,
    currentPersonaId: s.currentPersonaId,
  }));

  if (!seedData) return null;

  const financeItems = Object.values(billingRequests).filter((br) =>
    ['Ready for Approval', 'Approved', 'Posted to SAP', 'Invoiced'].includes(br.status)
  );

  const selected = selectedId ? billingRequests[selectedId] : null;
  const selectedLines = selectedId
    ? (seedData.billing_lines || []).filter((bl) => bl.billing_request_id === selectedId)
    : [];

  const getCustomerName = (customerId?: string) =>
    seedData.customers?.find((c) => c.customer_id === customerId)?.short_name || customerId || '—';

  const canFinanceApprove = currentPersonaId === 'PER-FIN' || currentPersonaId === 'PER-APR';

  const handlePostToSAP = (billingId: string) => {
    setPostingToSAP(true);
    // Simulate 1.2s delay for maximum demo impact
    setTimeout(() => {
      simulateSAPPost(billingId);
      setSapPosted((prev) => ({ ...prev, [billingId]: true }));
      setPostingToSAP(false);
    }, 1200);
  };

  const invoices = seedData.invoices || [];

  return (
    <div className="min-h-screen bg-[#F5F7F7] p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-5">
          <h1 className="text-xl font-bold text-[#0B1F1D]">Commercial Approvals</h1>
          <p className="text-sm text-gray-500">{financeItems.length} items in finance queue</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left — billing queue */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl border border-[#DCE3E2] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-[#DCE3E2]">
                <h2 className="text-xs font-semibold text-[#0B1F1D]">Finance Queue</h2>
              </div>
              <div className="divide-y divide-gray-50">
                {financeItems.map((br) => (
                  <button
                    key={br.billing_request_id}
                    id={`comm-${br.billing_request_id}`}
                    onClick={() => setSelectedId(br.billing_request_id)}
                    className={`w-full text-left px-4 py-3 hover:bg-[#F5F7F7] transition-colors ${
                      selectedId === br.billing_request_id ? 'bg-[#EBF5F4] border-l-2 border-[#0E9C8F]' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-mono text-xs font-bold text-[#0B3D3A]">{br.billing_request_id}</span>
                      <StatusChip status={br.status} size="sm" />
                    </div>
                    <p className="text-2xs text-gray-500">{getCustomerName(br.customer_id)}</p>
                    <p className="text-xs font-bold tabular-nums text-[#0B3D3A]">{formatAED(br.total_aed)}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* SAP Integration Log */}
            <div className="bg-white rounded-xl border border-[#DCE3E2] overflow-hidden mt-4">
              <div className="px-4 py-2.5 border-b border-[#DCE3E2]">
                <h2 className="text-xs font-semibold text-[#0B1F1D]">SAP Integration Log</h2>
              </div>
              <div className="divide-y divide-gray-50 max-h-64 overflow-y-auto">
                {sapLog.slice(0, 10).map((log, i) => (
                  <div key={log.log_id || i} className="px-4 py-2.5">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="font-mono text-xs font-semibold text-[#0B3D3A]">{log.sap_document_number}</span>
                      <span className={`text-2xs font-bold px-1.5 py-0.5 rounded ${
                        log.status === 'Success' ? 'sap-chip-success' : 'sap-chip-pending'
                      }`}>
                        {log.status === 'Success' ? '✓ SUCCESS' : log.status}
                      </span>
                    </div>
                    <p className="text-2xs text-gray-400">
                      {log.billing_request_id} · {log.amount_aed ? formatAED(log.amount_aed) : '—'}
                    </p>
                    {log.posted_at && (
                      <p className="text-2xs text-gray-300">
                        {new Date(log.posted_at).toLocaleTimeString('en-AE', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    )}
                  </div>
                ))}
                {sapLog.length === 0 && (
                  <p className="px-4 py-4 text-xs text-gray-300 text-center">No SAP activity yet</p>
                )}
              </div>
            </div>
          </div>

          {/* Right — detail + actions */}
          <div className="lg:col-span-2">
            {selected ? (
              <div className="space-y-4">
                {/* Billing detail card */}
                <div className="bg-white rounded-xl border border-[#DCE3E2]">
                  <div className="px-5 py-4 border-b border-[#DCE3E2]">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-lg font-bold text-[#0B1F1D]">{selected.billing_request_id}</span>
                          <StatusChip status={selected.status} />
                          {selected.billing_request_id === 'BILL-2608-005' && (
                            <span className="text-2xs bg-[#C99A3A]/15 text-[#C99A3A] border border-[#C99A3A]/30 px-1.5 py-0.5 rounded-sm font-bold">STEP 9</span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500">{getCustomerName(selected.customer_id)} · Voyage {selected.voyage_id || '—'}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xs text-gray-400 uppercase tracking-wider">Total Amount</p>
                        <p className="text-2xl font-bold tabular-nums text-[#0B3D3A]">{formatAED(selected.total_aed)}</p>
                      </div>
                    </div>
                  </div>

                  <div className="p-5">
                    {/* Charge breakdown */}
                    <div className="grid grid-cols-3 gap-3 mb-4">
                      {[
                        { label: 'Handling', value: formatAED(selected.handling_charge) },
                        { label: 'Transport', value: formatAED(selected.transport_charge) },
                        { label: 'Marine Svc', value: formatAED(selected.marine_service_charge) },
                      ].map(({ label, value }) => (
                        <div key={label} className="bg-[#F5F7F7] rounded-lg p-3">
                          <p className="text-2xs text-gray-400 uppercase tracking-wider">{label}</p>
                          <p className="text-sm font-bold tabular-nums text-[#0B1F1D]">{value}</p>
                        </div>
                      ))}
                    </div>

                    {/* Line items (collapsed) */}
                    {selectedLines.length > 0 && (
                      <div className="border border-[#DCE3E2] rounded-lg overflow-hidden mb-4">
                        <table className="w-full text-xs table-compact">
                          <thead>
                            <tr className="bg-[#F5F7F7]">
                              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Service</th>
                              <th className="text-right px-3 py-1.5 text-gray-400 font-medium">Qty</th>
                              <th className="text-right px-3 py-1.5 text-gray-400 font-medium">AED</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selectedLines.map((bl) => (
                              <tr key={bl.billing_line_id} className="border-t border-gray-50">
                                <td className="px-3 py-2">{bl.description || bl.service_id}</td>
                                <td className="px-3 py-2 text-right tabular-nums">{bl.quantity}</td>
                                <td className="px-3 py-2 text-right tabular-nums font-medium">{bl.amount?.toLocaleString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* SAP status chip */}
                    {(selected.status === 'Posted to SAP' || sapPosted[selected.billing_request_id]) && (
                      <div className="sap-chip-success rounded-lg p-3 flex items-center gap-3 mb-4">
                        <span className="text-2xl">✓</span>
                        <div>
                          <p className="text-sm font-bold">Posted to SAP S/4HANA</p>
                          <p className="text-xs opacity-80">
                            Document: {selected.sap_document_number || sapLog.find(l => l.billing_request_id === selected.billing_request_id)?.sap_document_number || '—'}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Finance actions */}
                    {canFinanceApprove && (
                      <div className="flex gap-3">
                        {selected.status === 'Ready for Approval' && (
                          <>
                            <button
                              id="finance-approve-btn"
                              onClick={() => applyTransition('BillingRequest', selected.billing_request_id, 'Approve Billing')}
                              className="flex-1 bg-[#2E7D32] hover:bg-[#388E3C] text-white text-sm font-semibold py-3 rounded-lg transition-all"
                            >
                              ✓ Approve Billing
                            </button>
                            <button
                              onClick={() => applyTransition('BillingRequest', selected.billing_request_id, 'Reject Billing')}
                              className="border border-[#C62828] text-[#C62828] hover:bg-[#C62828]/5 text-sm font-semibold px-5 py-3 rounded-lg transition-all"
                            >
                              Reject
                            </button>
                          </>
                        )}

                        {selected.status === 'Approved' && !sapPosted[selected.billing_request_id] && (
                          <button
                            id="post-to-sap-btn"
                            onClick={() => handlePostToSAP(selected.billing_request_id)}
                            disabled={postingToSAP}
                            className={`flex-1 text-sm font-bold py-3 rounded-lg transition-all flex items-center justify-center gap-2 ${
                              postingToSAP
                                ? 'sap-chip-loading cursor-wait'
                                : 'bg-[#0B3D3A] hover:bg-[#0E9C8F] text-white shadow-md'
                            }`}
                          >
                            {postingToSAP ? (
                              <>
                                <span className="animate-spin">⟳</span>
                                Posting to SAP…
                              </>
                            ) : (
                              '↑ Post to SAP S/4HANA'
                            )}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Invoices */}
                {invoices.filter((inv) => inv.billing_request_id === selected.billing_request_id).map((inv) => (
                  <div key={inv.invoice_id} className="bg-white rounded-xl border border-[#DCE3E2] p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-[#0B1F1D]">Invoice {inv.invoice_id}</p>
                        <p className="text-2xs text-gray-400">Due: {inv.due_date}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-bold px-2 py-1 rounded ${
                          inv.sap_status === 'Cleared' || inv.sap_status === 'Invoiced' ? 'sap-chip-success' : 'sap-chip-pending'
                        }`}>
                          SAP: {inv.sap_status || 'Pending'}
                        </span>
                        <p className="text-sm font-bold tabular-nums text-[#0B3D3A]">{formatAED(inv.total_aed)}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-[#DCE3E2] p-12 text-center text-gray-300">
                <div className="text-4xl mb-2">💼</div>
                <p className="text-sm">Select a billing request to review</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
