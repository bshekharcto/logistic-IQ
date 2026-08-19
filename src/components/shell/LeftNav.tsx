import { NavLink, useLocation } from 'react-router-dom';
import { useStore } from '../../store';

const ICON_PATHS: Record<string, string> = {
  'layout-dashboard': 'M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z',
  'clipboard-list': 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01',
  'boxes': 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4',
  'route': 'M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7',
  'anchor': 'M12 22V12m0 0C9.79 12 8 10.21 8 8s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm-8 6h4m8 0h4M4 20c1.333-3.333 4-5 8-5s6.667 1.667 8 5',
  'map': 'M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7',
  'receipt': 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2',
  'check-check': 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
  'file-scan': 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
  'database': 'M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4',
  'user': 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
  'truck': 'M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 014 0m6 0a2 2 0 104 0m-4 0a2 2 0 014 0',
  'settings': 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z',
};

function NavIcon({ name }: { name: string }) {
  const d = ICON_PATHS[name] || ICON_PATHS['settings'];
  return (
    <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d={d} />
    </svg>
  );
}

export function LeftNav() {
  const { currentPersonaId, seedData, personaTasks } = useStore((s) => ({
    currentPersonaId: s.currentPersonaId,
    seedData: s.seedData,
    personaTasks: s.personaTasks,
  }));
  const location = useLocation();

  if (!seedData || !currentPersonaId) return null;

  const navItems = (seedData.nav_config || []).filter((item) =>
    item.visible_to.includes(currentPersonaId)
  );

  const myTaskCount = Object.values(personaTasks).filter(
    (t) => t.assigned_persona_id === currentPersonaId && t.status === 'Open'
  ).length;

  return (
    <nav className="fixed left-0 top-14 bottom-0 w-56 bg-[#0A2A27] border-r border-white/8 overflow-y-auto z-30 flex flex-col">
      <div className="flex-1 py-3 px-2">
        {navItems.map((item) => {
          const isActive = location.pathname === item.route ||
            (item.route !== '/' && location.pathname.startsWith(item.route));
          const isApprovals = item.module.toLowerCase().includes('approval');

          return (
            <NavLink
              key={item.module}
              to={item.route}
              id={`nav-${(item.module || '').toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')}`}
              className={`
                flex items-center gap-2.5 px-3 py-2 rounded-md mb-0.5 text-sm font-normal font-sans
                transition-all duration-150 group relative
                ${isActive
                  ? 'bg-white text-[#0A2A27] font-bold'
                  : 'text-white hover:bg-white/8'
                }
              `}
            >
              <NavIcon name={item.icon} />
              <span className="flex-1 truncate" title={item.module}>{item.module}</span>
              {isApprovals && myTaskCount > 0 && (
                <span className="w-4 h-4 bg-[#C99A3A] text-white text-2xs font-bold rounded-full flex items-center justify-center">
                  {myTaskCount > 9 ? '9+' : myTaskCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </div>

      {/* Bottom section — persona info */}
      <div className="p-3 border-t border-white/8">
        <p className="text-2xs text-white/30 uppercase tracking-wider mb-1">Active Persona</p>
        <p className="text-xs text-white/70 font-medium">
          {seedData.personas?.find((p) => p.persona_id === currentPersonaId)?.name || currentPersonaId}
        </p>
        <p className="text-2xs text-white/30 mt-0.5">
          {myTaskCount} open task{myTaskCount !== 1 ? 's' : ''}
        </p>
      </div>
    </nav>
  );
}
