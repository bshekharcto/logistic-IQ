import { useState } from 'react';
import { useStore } from '../store';
import { StatusChip } from '../components/common/StatusChip';

export function InspectionQueue() {
  const [selectedId, setSelectedId] = useState<string | null>('CCU-26001');
  const [inspResult, setInspResult] = useState<string>('Pass');
  const [inspNotes, setInspNotes] = useState('');
  const [inspDate, setInspDate] = useState('2026-08-25');
  const [photoCount, setPhotoCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const { seedData, ccus, applyTransition, currentPersonaId } = useStore((s) => ({
    seedData: s.seedData,
    ccus: s.ccus,
    applyTransition: s.applyTransition,
    currentPersonaId: s.currentPersonaId,
  }));

  if (!seedData) return null;

  const inspectionQueue = Object.values(ccus)
    .filter((c) => c.status === 'Inspection Due' || c.status === 'Compliance Hold')
    .sort((a, b) => {
      // Compliance Hold first
      if (a.status === 'Compliance Hold' && b.status !== 'Compliance Hold') return -1;
      if (b.status === 'Compliance Hold' && a.status !== 'Compliance Hold') return 1;
      return 0;
    });

  const selectedCCU = selectedId ? ccus[selectedId] : null;

  const getLocationName = (locId?: string) =>
    seedData.locations?.find((l) => l.location_id === locId)?.short_name || locId || '—';

  const handleSubmitInspection = () => {
    if (!selectedCCU) return;
    setSubmitting(true);

    setTimeout(() => {
      const actionMap: Record<string, string> = {
        'Pass': 'Complete Re-inspection: Pass',
        'Pass with Observation': 'Complete Re-inspection: Pass',
        'Action Required': 'Inspection Result: Action Required',
      };
      const action = actionMap[inspResult] || 'Complete Re-inspection: Pass';
      applyTransition('CCU', selectedCCU.ccu_id, action);
      setSubmitting(false);
      setSelectedId(null);
    }, 800);
  };

  const isHSE = currentPersonaId === 'PER-HSE';

  return (
    <div className="min-h-screen bg-[#F5F7F7]">
      <div className="p-4 md:p-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-xl font-bold text-[#0B1F1D]">Inspection Queue</h1>
          <p className="text-sm text-gray-500">
            {inspectionQueue.length} CCU{inspectionQueue.length !== 1 ? 's' : ''} awaiting inspection
            {inspectionQueue.filter(c => c.status === 'Compliance Hold').length > 0 && (
              <span className="ml-2 text-[#C62828] font-semibold">
                · {inspectionQueue.filter(c => c.status === 'Compliance Hold').length} on hold
              </span>
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* Queue list (tablet-first — large touch targets) */}
          <div className="lg:col-span-2 space-y-3">
            {inspectionQueue.length === 0 ? (
              <div className="bg-white rounded-xl border border-[#DCE3E2] p-8 text-center">
                <p className="text-3xl mb-2">✓</p>
                <p className="text-sm font-medium text-gray-600">All clear!</p>
                <p className="text-xs text-gray-400 mt-1">No CCUs awaiting inspection.</p>
              </div>
            ) : (
              inspectionQueue.map((ccu) => {
                const isHold = ccu.status === 'Compliance Hold';
                const isSelected = ccu.ccu_id === selectedId;
                return (
                  <button
                    key={ccu.ccu_id}
                    id={`insp-ccu-${ccu.ccu_id}`}
                    onClick={() => setSelectedId(ccu.ccu_id)}
                    className={`
                      w-full text-left rounded-xl border p-4 transition-all
                      tablet-touch-target
                      ${isSelected
                        ? 'border-[#0E9C8F] bg-[#EBF5F4] shadow-md'
                        : isHold
                          ? 'border-[#C62828] bg-red-50 hover:bg-red-100'
                          : 'border-[#DCE3E2] bg-white hover:border-[#B0C4C2]'
                      }
                    `}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          {isHold && <span className="text-lg">⚠</span>}
                          <span className="font-mono font-bold text-base text-[#0B3D3A]">{ccu.ccu_id}</span>
                        </div>
                        <p className="text-sm text-gray-600">{ccu.ccu_type || 'Standard CCU'}</p>
                        <p className="text-xs text-gray-400">{getLocationName(ccu.current_location_id)}</p>
                      </div>
                      <div className="text-right">
                        <StatusChip status={ccu.status} />
                        {ccu.lifting_cert_expiry && (
                          <p className="text-xs text-[#C62828] mt-1 font-semibold">
                            Cert: {ccu.lifting_cert_expiry}
                          </p>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Inspection form */}
          <div className="lg:col-span-3">
            {selectedCCU ? (
              <div className="bg-white rounded-xl border border-[#DCE3E2] overflow-hidden">
                {/* Form header */}
                <div className={`px-5 py-4 border-b ${selectedCCU.status === 'Compliance Hold' ? 'bg-red-50 border-red-100' : 'border-[#DCE3E2]'}`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-bold text-[#0B1F1D]">Inspection Form</h2>
                      <p className="text-sm text-gray-500 font-mono mt-0.5">{selectedCCU.ccu_id}</p>
                    </div>
                    <StatusChip status={selectedCCU.status} />
                  </div>
                  {selectedCCU.status === 'Compliance Hold' && (
                    <div className="mt-3 p-3 bg-[#C62828]/10 border border-[#C62828]/20 rounded-lg">
                      <p className="text-xs font-semibold text-[#C62828]">
                        This CCU is on Compliance Hold — Certificate expired {selectedCCU.lifting_cert_expiry}.
                        A passing re-inspection result will clear the hold.
                      </p>
                    </div>
                  )}
                </div>

                {/* Form body */}
                <div className="p-5 space-y-5">
                  {/* Inspection type */}
                  <div>
                    <label className="text-xs font-semibold text-gray-600 block mb-2">Inspection Type</label>
                    <div className="flex gap-2">
                      {['Routine', 'Re-inspection', 'Compliance'].map((t) => (
                        <button
                          key={t}
                          className={`flex-1 py-2 text-sm rounded-lg border font-medium transition-all tablet-touch-target ${
                            (t === 'Re-inspection' && selectedCCU.status === 'Compliance Hold')
                              ? 'bg-[#0B3D3A] border-[#0B3D3A] text-white'
                              : 'border-[#DCE3E2] text-gray-600 hover:border-[#B0C4C2]'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Result */}
                  <div>
                    <label className="text-xs font-semibold text-gray-600 block mb-2">Inspection Result</label>
                    <div className="grid grid-cols-3 gap-2">
                      {['Pass', 'Pass with Observation', 'Action Required'].map((result) => (
                        <button
                          key={result}
                          id={`insp-result-${result.toLowerCase().replace(/\s+/g, '-')}`}
                          onClick={() => setInspResult(result)}
                          className={`py-3 text-sm rounded-lg border font-semibold transition-all tablet-touch-target ${
                            inspResult === result
                              ? result === 'Pass'
                                ? 'bg-[#2E7D32] border-[#2E7D32] text-white'
                                : result === 'Action Required'
                                  ? 'bg-[#C62828] border-[#C62828] text-white'
                                  : 'bg-[#C99A3A] border-[#C99A3A] text-white'
                              : 'border-[#DCE3E2] text-gray-600 hover:border-[#B0C4C2]'
                          }`}
                        >
                          {result}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Certificate expiry */}
                  <div>
                    <label className="text-xs font-semibold text-gray-600 block mb-2">New Certificate Expiry</label>
                    <input
                      type="date"
                      value={inspDate}
                      onChange={(e) => setInspDate(e.target.value)}
                      className="w-full border border-[#DCE3E2] rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-[#0E9C8F] tablet-touch-target"
                    />
                  </div>

                  {/* Photo evidence */}
                  <div>
                    <label className="text-xs font-semibold text-gray-600 block mb-2">
                      Photo Evidence
                      <span className="ml-2 font-normal text-gray-400">({photoCount} photos)</span>
                    </label>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setPhotoCount(c => c + 1)}
                        className="flex items-center gap-2 border-2 border-dashed border-[#DCE3E2] rounded-lg px-4 py-3 text-sm text-gray-500 hover:border-[#0E9C8F] hover:text-[#0E9C8F] transition-all tablet-touch-target"
                      >
                        📷 Add Photo
                      </button>
                      {photoCount > 0 && (
                        <div className="flex gap-1.5">
                          {Array.from({ length: photoCount }).map((_, i) => (
                            <div key={i} className="w-10 h-10 bg-[#0E9C8F]/10 border border-[#0E9C8F]/30 rounded-lg flex items-center justify-center text-xs text-[#0E9C8F] font-bold">
                              {i + 1}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Notes */}
                  <div>
                    <label className="text-xs font-semibold text-gray-600 block mb-2">Inspector Notes</label>
                    <textarea
                      value={inspNotes}
                      onChange={(e) => setInspNotes(e.target.value)}
                      rows={3}
                      placeholder="Enter inspection observations, findings, and recommendations…"
                      className="w-full border border-[#DCE3E2] rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-[#0E9C8F] resize-none"
                    />
                  </div>

                  {/* What happens next */}
                  {inspResult && (
                    <div className={`p-3 rounded-lg border text-xs ${
                      inspResult === 'Pass'
                        ? 'bg-green-50 border-green-200 text-green-800'
                        : inspResult === 'Action Required'
                          ? 'bg-red-50 border-red-200 text-red-800'
                          : 'bg-amber-50 border-amber-200 text-amber-800'
                    }`}>
                      <p className="font-semibold mb-0.5">What happens next:</p>
                      {inspResult === 'Pass' && selectedCCU.status === 'Compliance Hold'
                        ? '✓ Compliance hold will be cleared · CCU status → Available · AI alert closed · Notification sent to Supply Base Supervisor'
                        : inspResult === 'Pass'
                          ? '✓ CCU status → Available · Inspection record created · Notification sent to Supply Base Supervisor'
                          : inspResult === 'Pass with Observation'
                            ? '⚠ CCU status → Available with notes · Observation logged · Follow-up reminder created'
                            : '✕ AI alert created · CCU remains on Compliance Hold · Notification to Ops + Supply Base'}
                    </div>
                  )}

                  {/* Submit */}
                  {isHSE && (
                    <button
                      id="submit-inspection-btn"
                      onClick={handleSubmitInspection}
                      disabled={submitting}
                      className={`w-full py-4 rounded-xl text-base font-bold transition-all tablet-touch-target ${
                        submitting
                          ? 'bg-gray-200 text-gray-400 cursor-wait'
                          : inspResult === 'Pass' || inspResult === 'Pass with Observation'
                            ? 'bg-[#2E7D32] hover:bg-[#388E3C] text-white shadow-md hover:shadow-lg'
                            : 'bg-[#C62828] hover:bg-[#D32F2F] text-white shadow-md hover:shadow-lg'
                      }`}
                    >
                      {submitting ? '⌛ Submitting…' : `Submit: ${inspResult}`}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-[#DCE3E2] p-12 text-center text-gray-300">
                <p className="text-4xl mb-2">📋</p>
                <p className="text-sm">Select a CCU from the queue</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
