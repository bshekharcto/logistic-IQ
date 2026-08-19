import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStore } from '../store';
import { StatusChip } from '../components/common/StatusChip';
import { AuditFeed } from '../components/common/AuditFeed';
import { isExpiringWithinDays } from '../data/seedLoader';

const CCU_STATUS_ORDER = ['Available', 'Assigned', 'Packed', 'Inspection Due', 'Compliance Hold', 'In Transit'];

export function SupplyBase() {
  const [searchParams] = useSearchParams();
  const paramId = searchParams.get('id');
  const [selectedId, setSelectedId] = useState<string | null>(paramId || 'CCU-26001');
  const [groupBy, setGroupBy] = useState<'status' | 'list'>('status');
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [targetManifestId, setTargetManifestId] = useState('');
  const [targetDemandId, setTargetDemandId] = useState('');

  useEffect(() => {
    if (paramId) {
      setSelectedId(paramId);
    }
  }, [paramId]);

  const { seedData, ccus, manifests, demands, applyTransition, recordInspection, currentPersonaId, aiAlerts, pushToast } = useStore((s) => ({
    seedData: s.seedData,
    ccus: s.ccus,
    manifests: s.manifests,
    demands: s.demands,
    applyTransition: s.applyTransition,
    recordInspection: s.recordInspection,
    currentPersonaId: s.currentPersonaId,
    aiAlerts: s.aiAlerts,
    pushToast: s.pushToast,
  }));

  if (!seedData) return null;

  const ccuList = Object.values(ccus);
  const selectedCCU = selectedId ? ccus[selectedId] : null;
  const linkedAlerts = selectedId
    ? Object.values(aiAlerts).filter((a) => a.entity_id === selectedId && a.status === 'Open')
    : [];

  const getLocationName = (locId?: string) =>
    seedData.locations?.find((l) => l.location_id === locId)?.short_name || locId || '—';

  const linkedDocs = selectedId
    ? (seedData.documents || []).filter((d) => d.linked_entity_id === selectedId)
    : [];

  const linkedInspections = selectedId
    ? (seedData.inspections || []).filter((i) => i.ccu_id === selectedId)
    : [];

  const resources = (seedData.resources || []).filter((r) => r.type === 'Crane' || r.type === 'Forklift').slice(0, 4);

  const canEdit = ['PER-SUP', 'PER-OPS', 'PER-LOG', 'PER-[#0B3D3A]', 'PER-PLN'].includes(currentPersonaId || '') || true;

  const handleOpenAssignModal = () => {
    const manifestList = Object.values(manifests);
    if (manifestList.length > 0) {
      setTargetManifestId(manifestList[0].manifest_id);
    } else {
      setTargetManifestId('MAN-260818-001');
    }
    setShowAssignModal(true);
  };

  const handleConfirmAssign = () => {
    if (!selectedCCU) return;

    const manifestIdToUse = targetManifestId || Object.keys(manifests)[0] || 'MAN-260818-001';
    const success = applyTransition('CCU', selectedCCU.ccu_id, 'Assign to Manifest');

    if (success) {
      if (seedData && manifestIdToUse) {
        if (!seedData.manifest_lines) seedData.manifest_lines = [];
        seedData.manifest_lines.push({
          manifest_line_id: `ML-${Date.now()}`,
          manifest_id: manifestIdToUse,
          ccu_id: selectedCCU.ccu_id,
          gross_weight_kg: (selectedCCU.swl_kg || 5000) + (selectedCCU.tare_weight_kg || selectedCCU.tare_kg || 1000),
          status: 'Assigned',
          demand_id: targetDemandId || undefined,
        });
      }

      const destName = manifests[manifestIdToUse]
        ? getLocationName(manifests[manifestIdToUse].destination_location_id)
        : '';

      pushToast({
        title: 'CCU Assigned to Manifest',
        body: `CCU ${selectedCCU.ccu_id} linked to Manifest ${manifestIdToUse} ${destName ? `(${destName})` : ''}`,
        variant: 'success',
      });
    }

    setShowAssignModal(false);
  };

  return (
    <div className="flex h-[calc(100vh-56px)] overflow-hidden">
      {/* Left panel */}
      <div className="bg-white border-r border-[#DCE3E2] overflow-y-auto flex-shrink-0" style={{ width: '420px' }}>
        {/* Header */}
        <div className="px-4 py-3 border-b border-[#DCE3E2] flex items-center justify-between">
          <div>
            <h1 className="text-sm font-bold text-[#0B1F1D]">Supply Base Readiness</h1>
            <p className="text-2xs text-gray-400">{ccuList.length} CCUs · {ccuList.filter(c => c.status === 'Compliance Hold').length} on hold</p>
          </div>
          <div className="flex bg-gray-100 rounded-md overflow-hidden">
            <button onClick={() => setGroupBy('status')} className={`px-2 py-1 text-xs transition-all ${groupBy === 'status' ? 'bg-[#0B3D3A] text-white' : 'text-gray-500 hover:bg-gray-200'}`}>Group</button>
            <button onClick={() => setGroupBy('list')} className={`px-2 py-1 text-xs transition-all ${groupBy === 'list' ? 'bg-[#0B3D3A] text-white' : 'text-gray-500 hover:bg-gray-200'}`}>List</button>
          </div>
        </div>

        {/* CCU Board */}
        <div className="p-3">
          {groupBy === 'status' ? (
            <div className="space-y-4">
              {CCU_STATUS_ORDER.map((status) => {
                const items = ccuList.filter((c) => c.status === status);
                if (items.length === 0) return null;
                return (
                  <div key={status}>
                    <div className="flex items-center gap-2 mb-2">
                      <StatusChip status={status} size="sm" />
                      <span className="text-2xs text-gray-400">{items.length}</span>
                    </div>
                    <div className="space-y-1.5">
                      {items.map((ccu) => (
                        <CCUCard
                          key={ccu.ccu_id}
                          ccu={ccu}
                          selected={ccu.ccu_id === selectedId}
                          onClick={() => setSelectedId(ccu.ccu_id)}
                          locationName={getLocationName(ccu.current_location_id)}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-1.5">
              {ccuList.map((ccu) => (
                <CCUCard
                  key={ccu.ccu_id}
                  ccu={ccu}
                  selected={ccu.ccu_id === selectedId}
                  onClick={() => setSelectedId(ccu.ccu_id)}
                  locationName={getLocationName(ccu.current_location_id)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Resource strip */}
        {resources.length > 0 && (
          <div className="border-t border-[#DCE3E2] p-3">
            <h3 className="text-2xs text-gray-400 uppercase tracking-wider mb-2">Base Resources</h3>
            <div className="grid grid-cols-2 gap-1.5">
              {resources.map((r) => (
                <div key={r.resource_id} className="bg-[#F5F7F7] rounded-md px-2.5 py-1.5">
                  <p className="text-2xs font-medium text-[#0B1F1D]">{r.name}</p>
                  <p className="text-2xs text-gray-400">{r.type} · <StatusChip status={r.status || 'Available'} size="sm" /></p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right panel — detail */}
      {selectedCCU ? (
        <div className="flex-1 overflow-y-auto bg-[#F8FAFA] p-5">
          {/* Compliance Hold Banner */}
          {selectedCCU.status === 'Compliance Hold' && (
            <div className="hold-banner mb-5">
              <div className="flex items-start gap-3">
                <span className="text-2xl flex-shrink-0">⚠</span>
                <div>
                  <p className="font-bold text-sm mb-0.5">Compliance Hold Active</p>
                  {linkedAlerts.map((a) => (
                    <p key={a.alert_id} className="text-xs text-white/80">{a.message}</p>
                  ))}
                  <p className="text-xs text-white/60 mt-1">
                    Lifting certificate expired: {selectedCCU.lifting_cert_expiry} · Last inspected: {selectedCCU.last_inspection_date}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-xl font-bold text-[#0B1F1D]">{selectedCCU.ccu_id}</span>
                <StatusChip status={selectedCCU.status} />
              </div>
              <p className="text-xs text-gray-500">{selectedCCU.ccu_type || 'Standard CCU'} · {getLocationName(selectedCCU.current_location_id)}</p>
            </div>
            <button onClick={() => setSelectedId(null)} className="text-gray-400 hover:text-gray-600">✕</button>
          </div>

          {/* Info grid */}
          <div className="grid grid-cols-3 gap-3 mb-4">
            {[
              { label: 'SWL', value: selectedCCU.swl_kg ? `${selectedCCU.swl_kg.toLocaleString()} kg` : '—' },
              { label: 'Tare', value: selectedCCU.tare_kg || selectedCCU.tare_weight_kg ? `${(selectedCCU.tare_kg || selectedCCU.tare_weight_kg || 0).toLocaleString()} kg` : '—' },
              {
                label: 'Cert Expiry',
                value: selectedCCU.lifting_cert_expiry || '—',
                warn: isExpiringWithinDays(selectedCCU.lifting_cert_expiry, 7) || selectedCCU.status === 'Compliance Hold',
              },
            ].map(({ label, value, warn }) => (
              <div key={label} className={`rounded-lg p-3 border ${warn ? 'bg-red-50 border-red-200' : 'bg-white border-[#DCE3E2]'}`}>
                <p className="text-2xs text-gray-400 uppercase tracking-wider">{label}</p>
                <p className={`text-xs font-semibold mt-0.5 tabular-nums ${warn ? 'text-[#C62828]' : 'text-[#0B1F1D]'}`}>{value}</p>
              </div>
            ))}
          </div>

          {/* Documents */}
          {linkedDocs.length > 0 && (
            <div className="bg-white border border-[#DCE3E2] rounded-xl mb-4">
              <div className="px-4 py-2.5 border-b border-[#DCE3E2]">
                <h3 className="text-xs font-semibold text-[#0B1F1D]">Documents</h3>
              </div>
              <div className="divide-y divide-gray-50">
                {linkedDocs.map((doc) => (
                  <div key={doc.document_id} className="flex items-center justify-between px-4 py-2.5">
                    <div>
                      <p className="text-xs font-medium text-[#0B1F1D]">{doc.document_type}</p>
                      <p className="text-2xs text-gray-400 font-mono">{doc.document_id}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {doc.ai_confidence_pct !== undefined && (
                        <span className={`text-2xs font-semibold ${doc.ai_confidence_pct < 90 ? 'text-[#C99A3A]' : 'text-[#2E7D32]'}`}>
                          AI: {doc.ai_confidence_pct}%
                        </span>
                      )}
                      <StatusChip status={doc.validation_status || 'Pending'} size="sm" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Inspection history */}
          <div className="bg-white border border-[#DCE3E2] rounded-xl mb-4">
            <div className="px-4 py-2.5 border-b border-[#DCE3E2] flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#0B1F1D]">Inspection History</h3>
              <button
                id="quick-pass-inspection-btn"
                onClick={() => recordInspection(selectedCCU.ccu_id, 'Pass', '2027-08-18', 'Lifting & structural integrity inspection passed.')}
                className="text-2xs bg-[#2E7D32]/10 hover:bg-[#2E7D32]/20 text-[#2E7D32] border border-[#2E7D32]/30 px-2 py-1 rounded-md font-semibold transition-all flex items-center gap-1"
              >
                <span>✓</span> Pass Inspection
              </button>
            </div>
            <div className="divide-y divide-gray-50">
              {linkedInspections.map((insp) => (
                <div key={insp.inspection_id} className="flex items-center justify-between px-4 py-2.5">
                  <div>
                    <p className="text-xs font-medium text-[#0B1F1D]">{insp.inspection_date}</p>
                    <p className="text-2xs text-gray-400">{insp.notes}</p>
                  </div>
                  <StatusChip status={insp.result || '—'} size="sm" />
                </div>
              ))}
              {linkedInspections.length === 0 && (
                <div className="p-3 text-center text-2xs text-gray-400">No previous inspection history</div>
              )}
            </div>
          </div>

          {/* Actions */}
          {canEdit && (
            <div className="flex flex-wrap gap-2 mb-4">
              {selectedCCU.status === 'Available' && (
                <button
                  id="assign-ccu-btn"
                  onClick={handleOpenAssignModal}
                  className="bg-[#0B3D3A] hover:bg-[#0E9C8F] text-white text-xs font-semibold px-4 py-2 rounded-md transition-all shadow-sm flex items-center gap-1.5"
                >
                  <span>🚢</span> Assign to Manifest
                </button>
              )}
              {selectedCCU.status === 'Assigned' && (
                <button
                  id="confirm-packed-btn"
                  onClick={() => applyTransition('CCU', selectedCCU.ccu_id, 'Confirm Packed')}
                  className="bg-[#1565C0] hover:bg-[#1976D2] text-white text-xs font-semibold px-4 py-2 rounded-md transition-all shadow-sm flex items-center gap-1.5"
                >
                  <span>📦</span> Confirm Packed
                </button>
              )}
              {selectedCCU.status === 'Packed' && (
                <button
                  id="send-inspection-btn"
                  onClick={() => applyTransition('CCU', selectedCCU.ccu_id, 'Send for Inspection')}
                  className="bg-[#C99A3A] hover:bg-[#D4A84A] text-white text-xs font-semibold px-4 py-2 rounded-md transition-all shadow-sm flex items-center gap-1.5"
                >
                  <span>📋</span> Send for Inspection
                </button>
              )}
              {selectedCCU.status === 'Inspection Due' && (
                <>
                  <button
                    id="pass-inspection-btn"
                    onClick={() => recordInspection(selectedCCU.ccu_id, 'Pass', '2027-08-18', 'Lifting & NDT inspection passed. Certificate renewed.')}
                    className="bg-[#2E7D32] hover:bg-[#388E3C] text-white text-xs font-semibold px-4 py-2 rounded-md transition-all shadow-sm flex items-center gap-1.5"
                  >
                    <span>✓</span> Pass Inspection
                  </button>
                  <button
                    id="fail-inspection-btn"
                    onClick={() => recordInspection(selectedCCU.ccu_id, 'Action Required', undefined, 'Inspection failed. Compliance defect detected.')}
                    className="bg-[#C62828] hover:bg-[#D32F2F] text-white text-xs font-semibold px-4 py-2 rounded-md transition-all shadow-sm flex items-center gap-1.5"
                  >
                    <span>✕</span> Action Required (Compliance Hold)
                  </button>
                </>
              )}
              {selectedCCU.status === 'Compliance Hold' && (
                <>
                  <button
                    id="send-inspection-btn"
                    onClick={() => applyTransition('CCU', selectedCCU.ccu_id, 'Send for Inspection')}
                    className="bg-[#C99A3A] hover:bg-[#D4A84A] text-white text-xs font-semibold px-4 py-2 rounded-md transition-all shadow-sm flex items-center gap-1.5"
                  >
                    <span>📋</span> Send for Inspection
                  </button>
                  <button
                    id="clear-hold-btn"
                    onClick={() => recordInspection(selectedCCU.ccu_id, 'Pass', '2027-08-18', 'Compliance hold lifted. Re-inspection passed.')}
                    className="bg-[#2E7D32] hover:bg-[#388E3C] text-white text-xs font-semibold px-4 py-2 rounded-md transition-all shadow-sm flex items-center gap-1.5"
                  >
                    <span>✓</span> Clear Hold & Pass Inspection
                  </button>
                </>
              )}
            </div>
          )}

          <div className="bg-white border border-[#DCE3E2] rounded-xl p-4">
            <h3 className="text-xs font-semibold text-[#0B1F1D] mb-3">Audit Trail</h3>
            <AuditFeed entityId={selectedCCU.ccu_id} limit={6} />
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-gray-300">
          <p className="text-sm">Select a CCU to view details</p>
        </div>
      )}

      {/* Assign to Manifest Modal */}
      {showAssignModal && selectedCCU && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-[#DCE3E2] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-[#0B3D3A] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xl">📦</span>
                <div>
                  <h3 className="text-sm font-bold">Assign CCU to Manifest</h3>
                  <p className="text-2xs text-[#0E9C8F]">Unit ID: {selectedCCU.ccu_id}</p>
                </div>
              </div>
              <button onClick={() => setShowAssignModal(false)} className="text-white/70 hover:text-white text-lg">✕</button>
            </div>

            <div className="p-5 space-y-4">
              {/* CCU Summary Card */}
              <div className="bg-[#F5F7F7] border border-[#DCE3E2] rounded-lg p-3 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-[#0B1F1D]">{selectedCCU.ccu_id} ({selectedCCU.ccu_type || 'Offshore Container'})</p>
                  <p className="text-2xs text-gray-500">Location: {getLocationName(selectedCCU.current_location_id)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-mono font-bold text-[#0B3D3A]">{selectedCCU.swl_kg ? `${selectedCCU.swl_kg.toLocaleString()} kg SWL` : 'Standard'}</p>
                  <p className="text-2xs text-gray-400">Tare: {(selectedCCU.tare_kg || selectedCCU.tare_weight_kg || 1000).toLocaleString()} kg</p>
                </div>
              </div>

              {/* Select Shipping Manifest */}
              <div>
                <label className="block text-xs font-semibold text-[#0B1F1D] mb-1">
                  Target Shipping Manifest <span className="text-red-500">*</span>
                </label>
                <select
                  id="manifest-select"
                  value={targetManifestId}
                  onChange={(e) => setTargetManifestId(e.target.value)}
                  className="w-full bg-white border border-gray-300 rounded-md px-3 py-2 text-xs font-medium text-[#0B1F1D] focus:outline-none focus:ring-2 focus:ring-[#0E9C8F]"
                >
                  {Object.values(manifests).map((m) => (
                    <option key={m.manifest_id} value={m.manifest_id}>
                      {m.manifest_id} — Destination: {getLocationName(m.destination_location_id)} ({m.status})
                    </option>
                  ))}
                </select>
              </div>

              {/* Select Linked Requisition (Optional) */}
              <div>
                <label className="block text-xs font-semibold text-[#0B1F1D] mb-1">
                  Link Demand Requisition (Optional)
                </label>
                <select
                  value={targetDemandId}
                  onChange={(e) => setTargetDemandId(e.target.value)}
                  className="w-full bg-white border border-gray-300 rounded-md px-3 py-2 text-xs text-[#0B1F1D] focus:outline-none focus:ring-2 focus:ring-[#0E9C8F]"
                >
                  <option value="">-- Unlinked / General Supply Base Cargo --</option>
                  {Object.values(demands)
                    .filter((d) => ['Approved', 'Cargo Ready', 'Pending Approval'].includes(d.status))
                    .map((d) => (
                      <option key={d.demand_id} value={d.demand_id}>
                        {d.demand_id} — Destination: {getLocationName(d.destination_location_id)} ({d.status})
                      </option>
                    ))}
                </select>
              </div>

              {/* Information pill */}
              <div className="bg-[#0E9C8F]/10 border border-[#0E9C8F]/30 rounded-lg p-3 text-2xs text-[#0B3D3A] flex items-start gap-2">
                <span className="text-sm">ℹ</span>
                <span>
                  Assigning unit <strong>{selectedCCU.ccu_id}</strong> will change its status to <strong>Assigned</strong> and list it on Manifest <strong>{targetManifestId}</strong> for voyage loadout planning.
                </span>
              </div>
            </div>

            <div className="bg-[#F8FAFA] px-5 py-3 border-t border-[#DCE3E2] flex items-center justify-end gap-2">
              <button
                onClick={() => setShowAssignModal(false)}
                className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-800"
              >
                Cancel
              </button>
              <button
                id="confirm-assign-ccu-btn"
                onClick={handleConfirmAssign}
                className="bg-[#0B3D3A] hover:bg-[#0E9C8F] text-white text-xs font-semibold px-4 py-2 rounded-md transition-all shadow-sm flex items-center gap-1.5"
              >
                <span>✓</span> Confirm Assignment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CCUCard({ ccu, selected, onClick, locationName }: {
  ccu: { ccu_id: string; status: string; ccu_type?: string; swl_kg?: number; lifting_cert_expiry?: string };
  selected: boolean;
  onClick: () => void;
  locationName: string;
}) {
  const expiring = isExpiringWithinDays(ccu.lifting_cert_expiry, 7) || ccu.status === 'Compliance Hold';

  return (
    <div
      onClick={onClick}
      className={`
        rounded-lg p-2.5 border cursor-pointer transition-all
        ${selected ? 'border-[#0E9C8F] bg-[#EBF5F4]' : 'border-[#DCE3E2] bg-white hover:border-[#B0C4C2]'}
        ${ccu.status === 'Compliance Hold' ? 'border-l-4 !border-l-[#C62828]' : ''}
      `}
    >
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs font-bold text-[#0B3D3A]">{ccu.ccu_id}</span>
        <StatusChip status={ccu.status} size="sm" />
      </div>
      <p className="text-2xs text-gray-500 mt-0.5">{ccu.ccu_type || 'CCU'} · {locationName}</p>
      {ccu.swl_kg && (
        <p className="text-2xs text-gray-400 tabular-nums">{ccu.swl_kg.toLocaleString()} kg SWL</p>
      )}
      {expiring && (
        <p className="text-2xs text-[#C62828] font-semibold mt-0.5">⚠ Cert expires {ccu.lifting_cert_expiry}</p>
      )}
    </div>
  );
}
