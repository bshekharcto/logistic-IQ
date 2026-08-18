import { useStore } from '../store';
import { StatusChip } from '../components/common/StatusChip';

export function CustomerPortal() {
  const { seedData, demands, currentPersonaId } = useStore((s) => ({
    seedData: s.seedData,
    demands: s.demands,
    currentPersonaId: s.currentPersonaId,
  }));

  if (!seedData) return null;

  // Filter to customer's demands
  const persona = seedData.personas?.find((p) => p.persona_id === currentPersonaId);
  const user = seedData.users?.find((u) => u.persona_id === currentPersonaId);
  const customerDemands = Object.values(demands).slice(0, 5); // Demo: show first 5

  return (
    <div className="min-h-screen bg-[#F0F4F8] p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-xl bg-[#0B3D3A] flex items-center justify-center">
            <span className="text-white font-bold">LQ</span>
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#0B1F1D]">Customer Portal</h1>
            <p className="text-sm text-gray-500">Welcome, {user?.name || persona?.name || 'Customer'}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#DCE3E2] overflow-hidden">
          <div className="px-5 py-3 border-b border-[#DCE3E2] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0B1F1D]">My Demand Requests</h2>
            <button className="bg-[#0B3D3A] hover:bg-[#0E9C8F] text-white text-xs font-medium px-3 py-1.5 rounded-md transition-all">
              + New Request
            </button>
          </div>
          <table className="w-full text-xs table-compact">
            <thead>
              <tr className="bg-[#F5F7F7]">
                <th className="text-left px-4 py-2 text-gray-400 font-medium">Request ID</th>
                <th className="text-left px-4 py-2 text-gray-400 font-medium">Destination</th>
                <th className="text-left px-4 py-2 text-gray-400 font-medium">Required Date</th>
                <th className="text-left px-4 py-2 text-gray-400 font-medium">Priority</th>
                <th className="text-left px-4 py-2 text-gray-400 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {customerDemands.map((d) => (
                <tr key={d.demand_id} className="border-t border-gray-50 hover:bg-[#F5F7F7]">
                  <td className="px-4 py-2 font-mono font-bold text-[#0B3D3A]">{d.demand_id}</td>
                  <td className="px-4 py-2">
                    {seedData.locations?.find((l) => l.location_id === d.destination_location_id)?.short_name || d.destination_location_id}
                  </td>
                  <td className="px-4 py-2 tabular-nums text-gray-600">{d.required_date || '—'}</td>
                  <td className="px-4 py-2">{d.priority || '—'}</td>
                  <td className="px-4 py-2"><StatusChip status={d.status} size="sm" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function SupplierPortal() {
  const { seedData } = useStore((s) => ({ seedData: s.seedData }));
  if (!seedData) return null;

  const docs = (seedData.documents || []).slice(0, 5);

  return (
    <div className="min-h-screen bg-[#F0F4F8] p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-xl bg-[#0B3D3A] flex items-center justify-center">
            <span className="text-white font-bold">LQ</span>
          </div>
          <h1 className="text-xl font-bold text-[#0B1F1D]">Supplier Portal</h1>
        </div>

        <div className="bg-white rounded-xl border border-[#DCE3E2] overflow-hidden">
          <div className="px-5 py-3 border-b border-[#DCE3E2]">
            <h2 className="text-sm font-semibold text-[#0B1F1D]">Document Submission Tasks</h2>
          </div>
          <div className="divide-y divide-gray-50">
            {docs.map((doc) => (
              <div key={doc.document_id} className="flex items-center justify-between px-5 py-3">
                <div>
                  <p className="text-xs font-medium text-[#0B1F1D]">{doc.document_type}</p>
                  <p className="text-2xs text-gray-400 font-mono">{doc.document_id} · {doc.linked_entity_id}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusChip status={doc.validation_status || 'Pending'} size="sm" />
                  <button className="text-xs text-[#0E9C8F] hover:underline">Submit</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
