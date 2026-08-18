import { useStore } from '../store';

const INTEGRATIONS = [
  { name: 'SAP S/4HANA', status: 'Connected', desc: 'Finance & billing integration' },
  { name: 'AIS Feed (MarineTraffic)', status: 'Simulated', desc: 'Vessel position tracking' },
  { name: 'IDP / Document OCR', status: 'Connected', desc: 'AI document extraction' },
  { name: 'ADNOC IAM / SSO', status: 'Connected', desc: 'Authentication & identity' },
];

export function Administration() {
  const { seedData, resetDemo } = useStore((s) => ({ seedData: s.seedData, resetDemo: s.resetDemo }));

  if (!seedData) return null;

  const permissions = seedData.persona_permissions || [];
  const personas = seedData.personas || [];

  // Build permission matrix
  const modules = [...new Set(permissions.map((p) => p.module))];

  return (
    <div className="min-h-screen bg-[#F5F7F7] p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <h1 className="text-xl font-bold text-[#0B1F1D]">Administration & Health</h1>

        {/* Integration health */}
        <div className="bg-white rounded-xl border border-[#DCE3E2] p-5">
          <h2 className="text-sm font-semibold text-[#0B1F1D] mb-4">Integration Health</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {INTEGRATIONS.map((intg) => (
              <div key={intg.name} className="rounded-lg border border-[#DCE3E2] p-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`w-2 h-2 rounded-full ${intg.status === 'Connected' ? 'bg-[#2E7D32]' : 'bg-[#C99A3A]'}`} />
                  <span className={`text-2xs font-bold ${intg.status === 'Connected' ? 'text-[#2E7D32]' : 'text-[#C99A3A]'}`}>
                    {intg.status}
                  </span>
                </div>
                <p className="text-xs font-semibold text-[#0B1F1D]">{intg.name}</p>
                <p className="text-2xs text-gray-400">{intg.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Reset demo data */}
        <div className="bg-white rounded-xl border border-[#DCE3E2] p-5">
          <h2 className="text-sm font-semibold text-[#0B1F1D] mb-2">Demo Data Control</h2>
          <p className="text-xs text-gray-500 mb-3">
            Reset all application state to the T=0 snapshot from the seed JSON file.
            This will restore all entities to their original status and clear all session changes.
          </p>
          <button
            id="admin-reset-demo-btn"
            onClick={() => {
              if (window.confirm('Reset all demo data to T=0 snapshot? This cannot be undone.')) {
                resetDemo();
              }
            }}
            className="border border-[#C62828] text-[#C62828] hover:bg-[#C62828]/5 text-xs font-semibold px-4 py-2 rounded-md transition-all flex items-center gap-2"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Reset Demo Data
          </button>
        </div>

        {/* Persona / Permission matrix */}
        <div className="bg-white rounded-xl border border-[#DCE3E2] overflow-hidden">
          <div className="px-5 py-3 border-b border-[#DCE3E2]">
            <h2 className="text-sm font-semibold text-[#0B1F1D]">Persona Permission Matrix</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="text-2xs table-compact">
              <thead>
                <tr className="bg-[#F5F7F7]">
                  <th className="text-left px-3 py-1.5 text-gray-400 font-medium sticky left-0 bg-[#F5F7F7] z-10">Persona</th>
                  {modules.slice(0, 12).map((m) => (
                    <th key={m} className="text-center px-2 py-1.5 text-gray-400 font-medium whitespace-nowrap">{m.split(' ')[0]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {personas.map((persona) => {
                  const perms = permissions.filter((p) => p.persona_id === persona.persona_id);
                  return (
                    <tr key={persona.persona_id} className="border-t border-gray-50 hover:bg-[#F5F7F7]">
                      <td className="px-3 py-1.5 font-medium text-[#0B1F1D] sticky left-0 bg-white">
                        {persona.name}
                      </td>
                      {modules.slice(0, 12).map((module) => {
                        const perm = perms.find((p) => p.module === module);
                        return (
                          <td key={module} className="px-2 py-1.5 text-center">
                            {!perm ? (
                              <span className="text-gray-200">—</span>
                            ) : perm.can_approve ? (
                              <span className="text-[#2E7D32] font-bold" title="View + Edit + Approve">✓✓</span>
                            ) : perm.can_edit ? (
                              <span className="text-[#1565C0]" title="View + Edit">✓</span>
                            ) : perm.can_view ? (
                              <span className="text-gray-300" title="View only">○</span>
                            ) : (
                              <span className="text-gray-200">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-2 border-t border-[#DCE3E2] flex gap-4 text-2xs text-gray-400">
            <span><span className="text-[#2E7D32] font-bold">✓✓</span> View + Edit + Approve</span>
            <span><span className="text-[#1565C0]">✓</span> View + Edit</span>
            <span><span className="text-gray-300">○</span> View only</span>
            <span>— No access</span>
          </div>
        </div>
      </div>
    </div>
  );
}
