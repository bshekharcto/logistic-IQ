import { useState } from 'react';
import { useStore } from '../store';

type Section = 'locations' | 'materials' | 'vessels' | 'services' | 'users';

export function MasterData() {
  const [section, setSection] = useState<Section>('locations');
  const [search, setSearch] = useState('');
  const { seedData } = useStore((s) => ({ seedData: s.seedData }));

  if (!seedData) return null;

  const sections: { key: Section; label: string; count: number }[] = [
    { key: 'locations', label: 'Locations', count: (seedData.locations || []).length },
    { key: 'materials', label: 'Materials', count: (seedData.materials || []).length },
    { key: 'vessels', label: 'Vessels', count: (seedData.vessels || []).length },
    { key: 'services', label: 'Service Catalog', count: (seedData.service_catalog || []).length },
    { key: 'users', label: 'Users', count: (seedData.users || []).length },
  ];

  const q = search.toLowerCase();

  const renderTable = () => {
    switch (section) {
      case 'locations': {
        const data = (seedData.locations || []).filter((l) =>
          !q || l.name.toLowerCase().includes(q) || l.location_id.toLowerCase().includes(q)
        );
        return (
          <table className="w-full text-xs table-compact">
            <thead><tr className="bg-[#F5F7F7]">
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">ID</th>
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Name</th>
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Type</th>
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Region</th>
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Onshore/Offshore</th>
            </tr></thead>
            <tbody>{data.map((l) => (
              <tr key={l.location_id} className="border-t border-gray-50 hover:bg-[#F5F7F7]">
                <td className="px-3 py-2 font-mono text-[#0B3D3A] font-semibold">{l.location_id}</td>
                <td className="px-3 py-2 font-medium">{l.name}</td>
                <td className="px-3 py-2 text-gray-500">{l.type}</td>
                <td className="px-3 py-2 text-gray-500">{l.region}</td>
                <td className="px-3 py-2 text-gray-500 capitalize">{l.onshore_offshore}</td>
              </tr>
            ))}</tbody>
          </table>
        );
      }
      case 'materials': {
        const data = (seedData.materials || []).filter((m) => !q || m.name.toLowerCase().includes(q));
        return (
          <table className="w-full text-xs table-compact">
            <thead><tr className="bg-[#F5F7F7]">
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">ID</th>
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Name</th>
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Category</th>
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Unit</th>
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Weight/Unit</th>
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Hazmat</th>
            </tr></thead>
            <tbody>{data.map((m) => (
              <tr key={m.material_id} className="border-t border-gray-50 hover:bg-[#F5F7F7]">
                <td className="px-3 py-2 font-mono text-[#0B3D3A] font-semibold">{m.material_id}</td>
                <td className="px-3 py-2 font-medium">{m.name}</td>
                <td className="px-3 py-2 text-gray-500">{m.category}</td>
                <td className="px-3 py-2 text-gray-500">{m.unit}</td>
                <td className="px-3 py-2 text-gray-500 tabular-nums">{m.weight_per_unit_kg ? `${m.weight_per_unit_kg} kg` : '—'}</td>
                <td className="px-3 py-2">{m.hazmat ? <span className="text-[#C62828] font-semibold">⚠ Yes</span> : <span className="text-gray-300">No</span>}</td>
              </tr>
            ))}</tbody>
          </table>
        );
      }
      case 'vessels': {
        const data = (seedData.vessels || []).filter((v) => !q || v.name.toLowerCase().includes(q));
        return (
          <table className="w-full text-xs table-compact">
            <thead><tr className="bg-[#F5F7F7]">
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">ID</th>
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Name</th>
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Class</th>
              <th className="text-right px-3 py-1.5 text-gray-400 font-medium">Max Cargo (t)</th>
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Home Base</th>
            </tr></thead>
            <tbody>{data.map((v) => (
              <tr key={v.vessel_id} className="border-t border-gray-50 hover:bg-[#F5F7F7]">
                <td className="px-3 py-2 font-mono text-[#0B3D3A] font-semibold">{v.vessel_id}</td>
                <td className="px-3 py-2 font-medium">{v.name}</td>
                <td className="px-3 py-2 text-gray-500">{v.vessel_class_id}</td>
                <td className="px-3 py-2 text-right tabular-nums">{v.max_cargo_tonnes ?? '—'}</td>
                <td className="px-3 py-2 text-gray-500 font-mono">{v.home_base_location_id}</td>
              </tr>
            ))}</tbody>
          </table>
        );
      }
      case 'services': {
        const data = (seedData.service_catalog || []).filter((s) => !q || (s.name || '').toLowerCase().includes(q));
        return (
          <table className="w-full text-xs table-compact">
            <thead><tr className="bg-[#F5F7F7]">
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">ID</th>
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Name</th>
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Category</th>
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Unit</th>
            </tr></thead>
            <tbody>{data.map((s) => (
              <tr key={s.service_id} className="border-t border-gray-50 hover:bg-[#F5F7F7]">
                <td className="px-3 py-2 font-mono text-[#0B3D3A] font-semibold">{s.service_id}</td>
                <td className="px-3 py-2 font-medium">{s.name}</td>
                <td className="px-3 py-2 text-gray-500">{s.category}</td>
                <td className="px-3 py-2 text-gray-500">{s.unit}</td>
              </tr>
            ))}</tbody>
          </table>
        );
      }
      case 'users': {
        const data = (seedData.users || []).filter((u) => !q || u.name.toLowerCase().includes(q));
        return (
          <table className="w-full text-xs table-compact">
            <thead><tr className="bg-[#F5F7F7]">
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">ID</th>
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Name</th>
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Role</th>
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Email</th>
              <th className="text-left px-3 py-1.5 text-gray-400 font-medium">Persona</th>
            </tr></thead>
            <tbody>{data.map((u) => (
              <tr key={u.user_id} className="border-t border-gray-50 hover:bg-[#F5F7F7]">
                <td className="px-3 py-2 font-mono text-[#0B3D3A] font-semibold">{u.user_id}</td>
                <td className="px-3 py-2 font-medium">{u.name}</td>
                <td className="px-3 py-2 text-gray-500">{u.role}</td>
                <td className="px-3 py-2 text-gray-400 font-mono text-2xs">{u.email || '—'}</td>
                <td className="px-3 py-2 font-mono text-[#0B3D3A]">{u.persona_id || '—'}</td>
              </tr>
            ))}</tbody>
          </table>
        );
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7F7] p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-xl font-bold text-[#0B1F1D] mb-5">Master Data</h1>

        <div className="flex gap-4">
          {/* Left nav */}
          <div className="w-44 flex-shrink-0">
            <div className="bg-white border border-[#DCE3E2] rounded-xl overflow-hidden">
              {sections.map((s) => (
                <button
                  key={s.key}
                  onClick={() => setSection(s.key)}
                  className={`w-full text-left px-3 py-2.5 text-xs flex items-center justify-between border-b border-gray-50 last:border-0 hover:bg-[#F5F7F7] transition-colors ${
                    section === s.key ? 'bg-[#EBF5F4] text-[#0E9C8F] font-semibold border-l-2 border-l-[#0E9C8F]' : 'text-gray-600'
                  }`}
                >
                  {s.label}
                  <span className="text-gray-300 font-mono">{s.count}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Table */}
          <div className="flex-1 bg-white border border-[#DCE3E2] rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#DCE3E2] flex items-center gap-3">
              <h2 className="text-xs font-semibold text-[#0B1F1D]">{sections.find((s) => s.key === section)?.label}</h2>
              <input
                type="text"
                placeholder="Search…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="border border-[#DCE3E2] rounded-md px-2 py-1 text-xs focus:outline-none focus:border-[#0E9C8F] ml-auto"
              />
            </div>
            <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-200px)]">
              {renderTable()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
