import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStore } from '../store';
import { StatusChip } from '../components/common/StatusChip';
import { AuditFeed } from '../components/common/AuditFeed';

export function VoyagePlanning() {
  const [searchParams] = useSearchParams();
  const paramId = searchParams.get('id');
  const [selectedId, setSelectedId] = useState<string | null>(paramId || 'MAN-260818-003');
  const [assigningVessel, setAssigningVessel] = useState(false);
  const [selectedVessel, setSelectedVessel] = useState<string>('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newOrigin, setNewOrigin] = useState('LOC-UZK');
  const [newDestination, setNewDestination] = useState('LOC-ZUK');
  const [newDepartureDate, setNewDepartureDate] = useState('2026-08-20');

  const handleConfirmCreate = () => {
    const id = createManifest({
      origin_location_id: newOrigin,
      destination_location_id: newDestination,
      planned_departure: newDepartureDate,
    });
    setSelectedId(id);
    setShowCreateModal(false);
  };

  useEffect(() => {
    if (paramId) {
      setSelectedId(paramId);
    }
  }, [paramId]);

  const { seedData, manifests, ccus, applyTransition, currentPersonaId, createManifest } = useStore((s) => ({
    seedData: s.seedData,
    manifests: s.manifests,
    ccus: s.ccus,
    applyTransition: s.applyTransition,
    currentPersonaId: s.currentPersonaId,
    createManifest: s.createManifest,
  }));

  if (!seedData) return null;

  const manifestList = Object.values(manifests)
    .sort((a, b) => (a.planned_departure || '').localeCompare(b.planned_departure || ''));
  const selectedManifest = selectedId ? manifests[selectedId] : null;

  const getLocationName = (locId?: string) =>
    seedData.locations?.find((l) => l.location_id === locId)?.short_name || locId || '—';

  const manifestLines = selectedId
    ? (seedData.manifest_lines || []).filter((ml) => ml.manifest_id === selectedId)
    : [];

  // Guard check: any lines have a CCU on Compliance Hold?
  const holdingCCUs = manifestLines
    .filter((ml) => ml.ccu_id && ccus[ml.ccu_id]?.status === 'Compliance Hold')
    .map((ml) => ml.ccu_id);

  const canRelease = selectedManifest?.status === 'Approved' && holdingCCUs.length === 0;
  const canApprove = (currentPersonaId === 'PER-VSL' || currentPersonaId === 'PER-APR')
    && selectedManifest?.status === 'Submitted';
  const canSubmit = currentPersonaId === 'PER-VSL' && selectedManifest?.status === 'Draft';
  const canAssignVessel = currentPersonaId === 'PER-VSL' && selectedManifest;

  const availableVessels = (seedData.vessels || []).filter(
    (v) => v.status === 'Available' || v.status === 'Scheduled' || v.status === 'Assigned'
  );

  const handleAssignVessel = () => {
    if (!selectedManifest || !selectedVessel) return;
    
    // Update the manifest's vessel in the store
    useStore.setState((s) => ({
      manifests: {
        ...s.manifests,
        [selectedManifest.manifest_id]: {
          ...selectedManifest,
          vessel_id: selectedVessel,
        },
      },
    }));

    useStore.getState().pushToast({
      title: 'Vessel Assigned',
      body: `${seedData?.vessels?.find(v => v.vessel_id === selectedVessel)?.name || selectedVessel} assigned to ${selectedManifest.manifest_id}`,
      variant: 'success',
    });
    setAssigningVessel(false);
  };

  return (
    <div className="flex h-[calc(100vh-56px)] overflow-hidden">
      {/* Left — manifest list */}
      <div className="bg-white border-r border-[#DCE3E2] overflow-y-auto flex-shrink-0" style={{ width: '380px' }}>
        <div className="px-4 py-3 border-b border-[#DCE3E2] flex items-center justify-between">
          <div>
            <h1 className="text-sm font-bold text-[#0B1F1D]">Voyage Planning</h1>
            <p className="text-2xs text-gray-400">{manifestList.length} manifests</p>
          </div>
          {currentPersonaId === 'PER-VSL' && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="text-2xs bg-[#0E9C8F] hover:bg-[#0B3D3A] text-white px-2.5 py-1 rounded font-semibold transition-all shadow-[0_1.5px_2px_rgba(0,0,0,0.04)] animate-fade-in"
            >
              + New
            </button>
          )}
        </div>

        <div className="divide-y divide-gray-50">
          {manifestList.map((manifest) => {
            const isSelected = manifest.manifest_id === selectedId;
            const mLines = (seedData.manifest_lines || []).filter((ml) => ml.manifest_id === manifest.manifest_id);
            const hasHold = mLines.some((ml) => ml.ccu_id && ccus[ml.ccu_id]?.status === 'Compliance Hold');
            return (
              <button
                key={manifest.manifest_id}
                id={`manifest-${manifest.manifest_id}`}
                onClick={() => setSelectedId(manifest.manifest_id)}
                className={`w-full text-left px-4 py-3 hover:bg-[#F5F7F7] transition-colors ${
                  isSelected ? 'bg-[#EBF5F4] border-l-2 border-[#0E9C8F]' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="font-mono text-xs font-bold text-[#0B3D3A]">{manifest.manifest_id}</span>
                      {manifest.manifest_id === 'MAN-260818-003' && (
                        <span className="text-2xs bg-[#C99A3A]/15 text-[#C99A3A] border border-[#C99A3A]/30 px-1 py-0.5 rounded-sm font-bold">DEMO</span>
                      )}
                      {hasHold && <span className="text-2xs text-[#C62828] font-bold">⚠ Hold</span>}
                    </div>
                    <p className="text-2xs text-gray-500">
                      {getLocationName(manifest.origin_location_id)} → {getLocationName(manifest.destination_location_id)}
                    </p>
                    <p className="text-2xs text-gray-400 tabular-nums">
                      {manifest.planned_departure ? new Date(manifest.planned_departure).toLocaleDateString('en-AE', { day: '2-digit', month: 'short' }) : '—'}
                    </p>
                  </div>
                  <StatusChip status={manifest.status} size="sm" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right — detail */}
      {selectedManifest ? (
        <div className="flex-1 overflow-y-auto bg-[#F8FAFA] p-5">
          {/* Hold guard warning */}
          {holdingCCUs.length > 0 && (
            <div className="hold-banner mb-5">
              <div className="flex items-start gap-2">
                <span className="text-xl">🔒</span>
                <div>
                  <p className="font-bold text-sm">Release Blocked — Compliance Hold Active</p>
                  <p className="text-xs text-white/80 mt-0.5">
                    {holdingCCUs.join(', ')} must be cleared before this manifest can be released for sailing.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-xl font-bold text-[#0B1F1D]">{selectedManifest.manifest_id}</span>
                <StatusChip status={selectedManifest.status} />
              </div>
              <p className="text-xs text-gray-500">
                {getLocationName(selectedManifest.origin_location_id)} → {getLocationName(selectedManifest.destination_location_id)}
              </p>
            </div>
            <button onClick={() => setSelectedId(null)} className="text-gray-400 hover:text-gray-600">✕</button>
          </div>

          {/* Info grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
            {[
              { label: 'Vessel', value: seedData.vessels?.find(v => v.vessel_id === selectedManifest.vessel_id)?.name || '— Not Assigned' },
              { label: 'Departure', value: selectedManifest.planned_departure ? new Date(selectedManifest.planned_departure).toLocaleString('en-AE', { dateStyle: 'medium', timeStyle: 'short' }) : '—' },
              { label: 'Cargo', value: selectedManifest.total_cargo_tonnes ? `${selectedManifest.total_cargo_tonnes} t` : '—' },
              { label: 'Lines', value: String(manifestLines.length) },
            ].map(({ label, value }) => (
              <div key={label} className="bg-white border border-[#DCE3E2] rounded-lg p-3">
                <p className="text-2xs text-gray-400 uppercase tracking-wider">{label}</p>
                <p className="text-xs font-semibold text-[#0B1F1D] mt-0.5">{value}</p>
              </div>
            ))}
          </div>

          {/* Manifest lines table */}
          <div className="bg-white border border-[#DCE3E2] rounded-xl mb-5">
            <div className="px-4 py-2.5 border-b border-[#DCE3E2]">
              <h3 className="text-xs font-semibold text-[#0B1F1D]">Cargo Lines ({manifestLines.length})</h3>
            </div>
            <table className="w-full text-xs table-compact">
              <thead>
                <tr className="bg-[#F5F7F7]">
                  <th className="text-left px-3 py-1.5 text-gray-400 font-medium">CCU</th>
                  <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Material</th>
                  <th className="text-right px-3 py-1.5 text-gray-400 font-medium">Weight</th>
                  <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {manifestLines.map((ml) => {
                  const ccuStatus = ml.ccu_id ? ccus[ml.ccu_id]?.status : undefined;
                  const isHold = ccuStatus === 'Compliance Hold';
                  const material = seedData.materials?.find(m => m.material_id === ml.material_id);
                  return (
                    <tr key={ml.manifest_line_id} className={`border-t border-gray-50 ${isHold ? 'bg-red-50' : ''}`}>
                      <td className={`px-3 py-2 font-mono font-semibold ${isHold ? 'text-[#C62828]' : 'text-[#0B3D3A]'}`}>
                        {ml.ccu_id || '—'}
                        {isHold && <span className="ml-1 text-2xs">⚠</span>}
                      </td>
                      <td className="px-3 py-2">{material?.name || ml.material_id || '—'}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{ml.weight_kg ? `${(ml.weight_kg / 1000).toFixed(2)} t` : '—'}</td>
                      <td className="px-3 py-2">
                        {ccuStatus && <StatusChip status={ccuStatus} size="sm" />}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2 mb-5">
            {canSubmit && (
              <button
                id="submit-manifest-btn"
                onClick={() => applyTransition('Manifest', selectedManifest.manifest_id, 'Submit Manifest')}
                className="bg-[#0B3D3A] hover:bg-[#0E9C8F] text-white text-xs font-semibold px-4 py-2 rounded-md transition-all"
              >
                Submit Manifest
              </button>
            )}
            {canApprove && (
              <button
                id="approve-manifest-btn"
                onClick={() => applyTransition('Manifest', selectedManifest.manifest_id, 'Approve Manifest')}
                className="bg-[#2E7D32] hover:bg-[#388E3C] text-white text-xs font-semibold px-4 py-2 rounded-md transition-all"
              >
                ✓ Approve Manifest
              </button>
            )}
            {selectedManifest.status === 'Approved' && (
              <button
                id="release-manifest-btn"
                onClick={() => {
                  if (!canRelease) return;
                  applyTransition('Manifest', selectedManifest.manifest_id, 'Release for Sailing');
                }}
                disabled={!canRelease}
                title={!canRelease ? holdingCCUs.join(', ') + ' on Compliance Hold' : 'Release for Sailing'}
                className={`text-xs font-semibold px-4 py-2 rounded-md transition-all ${
                  canRelease
                    ? 'bg-[#1565C0] hover:bg-[#1976D2] text-white'
                    : 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200'
                }`}
              >
                🚢 Release for Sailing
                {!canRelease && <span className="ml-1">🔒</span>}
              </button>
            )}
            {canAssignVessel && (
              <button
                onClick={() => setAssigningVessel(true)}
                className="border border-[#0B3D3A] text-[#0B3D3A] hover:bg-[#0B3D3A]/5 text-xs font-semibold px-4 py-2 rounded-md transition-all"
              >
                Assign Vessel
              </button>
            )}
          </div>

          {/* Audit */}
          <div className="bg-white border border-[#DCE3E2] rounded-xl p-4">
            <h3 className="text-xs font-semibold text-[#0B1F1D] mb-3">Audit Trail</h3>
            <AuditFeed entityId={selectedManifest.manifest_id} limit={6} />
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-gray-300">
          <p className="text-sm">Select a manifest to view details</p>
        </div>
      )}

      {/* Assign Vessel Modal */}
      {assigningVessel && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center" onClick={() => setAssigningVessel(false)}>
          <div className="bg-white rounded-xl p-5 max-w-sm w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-sm font-bold text-[#0B1F1D] mb-3">Assign Vessel</h2>
            <p className="text-xs text-gray-500 mb-3">Select a vessel for {selectedManifest?.manifest_id}</p>
            <div className="space-y-2 mb-4">
              {availableVessels.slice(0, 6).map((v) => (
                <button
                  key={v.vessel_id}
                  onClick={() => setSelectedVessel(v.vessel_id)}
                  className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-all ${
                    selectedVessel === v.vessel_id ? 'border-[#0E9C8F] bg-[#EBF5F4]' : 'border-[#DCE3E2] hover:border-[#B0C4C2]'
                  }`}
                >
                  <span className="font-semibold">{v.name}</span>
                  <span className="text-gray-400 ml-2">{v.vessel_class_id} · {v.max_cargo_tonnes} t cap</span>
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={() => setAssigningVessel(false)} className="flex-1 border border-[#DCE3E2] text-gray-600 text-xs py-2 rounded-md">Cancel</button>
              <button onClick={handleAssignVessel} disabled={!selectedVessel} className="flex-1 bg-[#0B3D3A] text-white text-xs font-semibold py-2 rounded-md disabled:opacity-40">
                Assign
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Manifest Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center animate-fade-in" onClick={() => setShowCreateModal(false)}>
          <div className="bg-white rounded-xl p-5 max-w-sm w-full mx-4 shadow-xl border border-gray-100 animate-scale-up" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-sm font-bold text-[#0B1F1D] mb-3">Create Shipping Manifest</h2>
            
            <div className="space-y-3 mb-4">
              <div>
                <label className="block text-2xs text-gray-400 uppercase tracking-wider mb-1">Origin Base</label>
                <select
                  value={newOrigin}
                  onChange={(e) => setNewOrigin(e.target.value)}
                  className="w-full text-xs border border-[#DCE3E2] rounded-lg p-2 bg-white text-[#0B1F1D] focus:border-[#0E9C8F] focus:outline-none"
                >
                  {(seedData.locations || [])
                    .filter((loc) => loc.onshore_offshore === 'onshore')
                    .map((loc) => (
                      <option key={loc.location_id} value={loc.location_id}>
                        {loc.name}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-2xs text-gray-400 uppercase tracking-wider mb-1">Destination Base / Platform</label>
                <select
                  value={newDestination}
                  onChange={(e) => setNewDestination(e.target.value)}
                  className="w-full text-xs border border-[#DCE3E2] rounded-lg p-2 bg-white text-[#0B1F1D] focus:border-[#0E9C8F] focus:outline-none"
                >
                  {(seedData.locations || [])
                    .filter((loc) => loc.onshore_offshore === 'offshore')
                    .map((loc) => (
                      <option key={loc.location_id} value={loc.location_id}>
                        {loc.name}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-2xs text-gray-400 uppercase tracking-wider mb-1">Planned Departure</label>
                <input
                  type="date"
                  value={newDepartureDate}
                  onChange={(e) => setNewDepartureDate(e.target.value)}
                  className="w-full text-xs border border-[#DCE3E2] rounded-lg p-2 bg-white text-[#0B1F1D] focus:border-[#0E9C8F] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button onClick={() => setShowCreateModal(false)} className="flex-1 border border-[#DCE3E2] text-gray-600 text-xs py-2 rounded-md hover:bg-gray-50 transition-all">Cancel</button>
              <button onClick={handleConfirmCreate} className="flex-1 bg-[#0B3D3A] text-white text-xs font-semibold py-2 rounded-md hover:bg-[#082E2B] transition-all">
                Create Manifest
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
