import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import type { Persona, LoginDirectoryEntry } from '../data/types';

export function PersonaSwitcher() {
  const navigate = useNavigate();
  const { seedData, setPersona, currentPersonaId } = useStore((s) => ({
    seedData: s.seedData,
    setPersona: s.setPersona,
    currentPersonaId: s.currentPersonaId,
  }));

  if (!seedData) {
    return (
      <div className="min-h-screen bg-[#0B3D3A] flex items-center justify-center">
        <div className="text-white/60 text-sm animate-pulse">Loading ADNOC LogistiQ…</div>
      </div>
    );
  }

  const personas: Persona[] = seedData.personas || [];
  const loginDir: LoginDirectoryEntry[] = seedData.login_directory || [];

  const getLoginEntry = (personaId: string) =>
    loginDir.find((l) => l.persona_id === personaId);

  const handleSelect = (persona: Persona) => {
    setPersona(persona.persona_id);
    // Navigate to their landing page (from nav_config)
    const landing = seedData.nav_config?.find((n) => n.visible_to.includes(persona.persona_id))?.route || '/';
    navigate(landing);
  };

  const PERSONA_ROLES: Record<string, string> = {
    'PER-OPS': 'Command Center · Cross-system visibility',
    'PER-PLN': 'Demand Planning · Material logistics',
    'PER-APR': 'Approvals · Demand & billing sign-off',
    'PER-SUP': 'Supply Base · CCU & cargo readiness',
    'PER-HSE': 'Inspection Queue · Safety & compliance',
    'PER-VSL': 'Voyage Planning · Vessel assignment',
    'PER-JTY': 'Jetty Operations · Loading execution',
    'PER-MAR': 'Marine Operations · Live tracking',
    'PER-BIL': 'Billing Workbench · Invoice generation',
    'PER-FIN': 'Commercial Approvals · SAP posting',
    'PER-MDM': 'Master Data · Reference governance',
    'PER-IT': 'Administration · System health',
    'PER-CUS': 'Customer Portal · Demand tracking',
    'PER-SUPP': 'Supplier Portal · Document submission',
  };

  const DEVICE_ICONS: Record<string, string> = {
    desktop: '🖥',
    tablet: '📱',
    mobile: '📱',
    widescreen: '🖥',
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#062825] via-[#0B3D3A] to-[#0A2A27] flex flex-col">
      {/* Header */}
      <div className="pt-16 pb-8 px-6 text-center">
        <div className="inline-flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-[#0E9C8F] flex items-center justify-center shadow-lg">
            <span className="text-white font-bold text-lg">LQ</span>
          </div>
          <div className="text-left">
            <h1 className="text-white font-bold text-xl tracking-wide">ADNOC <span className="text-[#0E9C8F]">LogistiQ</span></h1>
            <p className="text-white/40 text-xs">Offshore Logistics Operations Platform</p>
          </div>
        </div>
        <p className="text-white/60 text-sm max-w-lg mx-auto">
          Select a persona to begin the demo. Each persona sees a different slice of the system.
        </p>
        {currentPersonaId && (
          <div className="mt-3 inline-flex items-center gap-2 bg-[#0E9C8F]/20 border border-[#0E9C8F]/30 rounded-full px-3 py-1">
            <span className="text-[#0E9C8F] text-xs">Currently logged in as:</span>
            <span className="text-white text-xs font-semibold">
              {personas.find((p) => p.persona_id === currentPersonaId)?.name}
            </span>
          </div>
        )}
      </div>

      {/* Persona grid */}
      <div className="flex-1 px-4 pb-12 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {personas.map((persona) => {
            const login = getLoginEntry(persona.persona_id);
            const isActive = persona.persona_id === currentPersonaId;
            const roleDesc = PERSONA_ROLES[persona.persona_id] || persona.primary_goal || '';
            const device = (persona.typical_device || 'desktop').toLowerCase();
            const deviceIcon = DEVICE_ICONS[device] || '🖥';

            return (
              <button
                key={persona.persona_id}
                id={`persona-card-${persona.persona_id}`}
                onClick={() => handleSelect(persona)}
                className={`
                  group text-left p-4 rounded-xl border transition-all duration-200 animate-fade-in
                  ${isActive
                    ? 'border-[#0E9C8F] border-2 bg-white shadow-xl shadow-[#0E9C8F]/10 scale-[1.02]'
                    : 'border-gray-200 bg-white hover:border-[#0E9C8F]/60 hover:shadow-md hover:scale-[1.01]'
                  }
                `}
              >
                {/* Avatar + name */}
                <div className="flex items-start justify-between mb-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-md flex-shrink-0"
                    style={{ backgroundColor: persona.avatar_color || '#0E9C8F' }}
                  >
                    {persona.avatar_initials || persona.name?.[0] || '?'}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-gray-400">{deviceIcon}</span>
                    {isActive && (
                      <span className="text-[10px] bg-[#0E9C8F] text-white px-1.5 py-0.5 rounded-full font-bold">
                        Active
                      </span>
                    )}
                  </div>
                </div>

                {/* Name */}
                <h3 className="text-[#0B1F1D] font-bold text-sm leading-tight mb-1">
                  {persona.name}
                </h3>

                {/* Role */}
                <p className="text-[#0E9C8F] font-semibold text-xs leading-tight mb-2">
                  {roleDesc.split('·')[0]}
                </p>

                {/* Goal */}
                {persona.primary_goal && (
                  <p className="text-gray-500 text-2xs leading-normal mb-3 font-medium italic">
                    "{persona.primary_goal}"
                  </p>
                )}

                {/* Demo credentials */}
                {login && (
                  <div className="border-t border-gray-100 pt-2 mt-2">
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">
                      Demo credentials
                    </p>
                    {login.demo_email && (
                      <p className="text-2xs font-mono text-gray-600 truncate" title={login.demo_email}>{login.demo_email}</p>
                    )}
                    {login.demo_pin && (
                      <p className="text-2xs font-mono text-gray-600">PIN: {login.demo_pin}</p>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Classification notice */}
        <div className="mt-8 text-center">
          <p className="text-white/20 text-2xs max-w-2xl mx-auto">
            DEMO / SYNTHETIC DATA ONLY — No real ADNOC operational, vessel-position, customer-commercial,
            or confidential data is included. All transactions are fabricated for demonstration purposes.
          </p>
        </div>
      </div>
    </div>
  );
}
