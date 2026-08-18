import { useState } from 'react';
import { useStore } from '../store';
import { StatusChip } from '../components/common/StatusChip';
import { SimButton } from '../components/sim/SimButton';

export function DocumentIntelligence() {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadDone, setUploadDone] = useState(false);
  const { seedData, simulateOCR } = useStore((s) => ({ seedData: s.seedData, simulateOCR: s.simulateOCR }));

  if (!seedData) return null;

  const docs = seedData.documents || [];

  const handleFakeUpload = () => {
    setUploading(true);
    setUploadProgress(0);
    setUploadDone(false);
    let progress = 0;
    const interval = setInterval(() => {
      progress += 20;
      setUploadProgress(progress);
      if (progress >= 100) {
        clearInterval(interval);
        setTimeout(() => {
          setUploading(false);
          setUploadDone(true);
          simulateOCR('DOC-NEW');
        }, 300);
      }
    }, 250);
  };

  const groupedDocs: Record<string, typeof docs> = {};
  for (const doc of docs) {
    const type = doc.document_type || 'Other';
    if (!groupedDocs[type]) groupedDocs[type] = [];
    groupedDocs[type].push(doc);
  }

  return (
    <div className="min-h-screen bg-[#F5F7F7] p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h1 className="text-xl font-bold text-[#0B1F1D]">Document Intelligence</h1>
            <p className="text-sm text-gray-500">{docs.length} documents · AI extraction powered</p>
          </div>
          <div className="flex gap-2">
            <SimButton label="Simulate Upload + OCR" onClick={handleFakeUpload} />
          </div>
        </div>

        {/* Upload progress */}
        {uploading && (
          <div className="bg-white rounded-xl border border-[#DCE3E2] p-4 mb-4 animate-fade-in">
            <p className="text-xs font-semibold text-[#0B1F1D] mb-2">Processing document via AI extraction…</p>
            <div className="progress-bar-track mb-1">
              <div className="progress-bar-fill transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
            </div>
            <p className="text-2xs text-gray-400">{uploadProgress}% — {uploadProgress < 60 ? 'Uploading…' : 'Extracting fields…'}</p>
          </div>
        )}

        {uploadDone && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-3 mb-4 animate-fade-in">
            <p className="text-xs font-semibold text-green-800">✓ Document processed — AI confidence: 96.4% · All fields extracted</p>
          </div>
        )}

        {/* Document groups */}
        {Object.entries(groupedDocs).map(([type, typeDocs]) => (
          <div key={type} className="bg-white border border-[#DCE3E2] rounded-xl overflow-hidden mb-4">
            <div className="px-4 py-2.5 border-b border-[#DCE3E2] flex items-center gap-2">
              <h2 className="text-xs font-semibold text-[#0B1F1D]">{type}</h2>
              <span className="text-2xs text-gray-400">{typeDocs.length}</span>
            </div>
            <table className="w-full text-xs table-compact">
              <thead>
                <tr className="bg-[#F5F7F7]">
                  <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Document</th>
                  <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Linked To</th>
                  <th className="text-center px-3 py-1.5 text-gray-400 font-medium">AI Confidence</th>
                  <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Status</th>
                  <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Expiry</th>
                </tr>
              </thead>
              <tbody>
                {typeDocs.map((doc) => {
                  const confidence = doc.ai_confidence_pct;
                  const lowConf = confidence !== undefined && confidence < 90;
                  return (
                    <tr key={doc.document_id} className="border-t border-gray-50 hover:bg-[#F5F7F7]">
                      <td className="px-3 py-2 font-mono font-semibold text-[#0B3D3A]">{doc.document_id}</td>
                      <td className="px-3 py-2">
                        <span className="text-2xs text-gray-400">{doc.linked_entity_type}</span>
                        <span className="font-mono ml-1 text-[#0B3D3A]">{doc.linked_entity_id}</span>
                      </td>
                      <td className="px-3 py-2 text-center">
                        {confidence !== undefined ? (
                          <div className="flex items-center justify-center gap-1.5">
                            <div className="w-12 progress-bar-track" style={{ height: '4px' }}>
                              <div className={`h-full rounded-full ${lowConf ? 'bg-[#C99A3A]' : 'bg-[#2E7D32]'}`} style={{ width: `${confidence}%` }} />
                            </div>
                            <span className={`text-2xs font-semibold tabular-nums ${lowConf ? 'text-[#C99A3A]' : 'text-[#2E7D32]'}`}>
                              {confidence}%
                            </span>
                            {lowConf && <span className="text-2xs text-[#C99A3A]">⚠ Review</span>}
                          </div>
                        ) : '—'}
                      </td>
                      <td className="px-3 py-2">
                        {doc.validation_status && <StatusChip status={doc.validation_status} size="sm" />}
                      </td>
                      <td className="px-3 py-2 tabular-nums text-gray-500">{doc.expiry_date || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </div>
  );
}
