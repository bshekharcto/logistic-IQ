import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../store';

export function TopBar() {
  const navigate = useNavigate();
  const [showNotifs, setShowNotifs] = useState(false);
  const [showPersonaMenu, setShowPersonaMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ id: string; label: string; route: string }>>([]);
  const notifRef = useRef<HTMLDivElement>(null);
  const personaRef = useRef<HTMLDivElement>(null);

  const { currentPersonaId, seedData, notifications, demands, ccus, manifests, voyages, billingRequests, markAllNotificationsRead, resetDemo, setPersona } = useStore((s) => ({
    currentPersonaId: s.currentPersonaId,
    seedData: s.seedData,
    notifications: s.notifications,
    demands: s.demands,
    ccus: s.ccus,
    manifests: s.manifests,
    voyages: s.voyages,
    billingRequests: s.billingRequests,
    markAllNotificationsRead: s.markAllNotificationsRead,
    resetDemo: s.resetDemo,
    setPersona: s.setPersona,
  }));

  const currentPersona = seedData?.personas?.find((p) => p.persona_id === currentPersonaId);
  const myNotifs = Object.values(notifications).filter(
    (n) => !currentPersonaId || n.recipient_persona_id === currentPersonaId || !n.recipient_persona_id
  );
  const unreadCount = myNotifs.filter((n) => !n.read).length;

  // Global search
  useEffect(() => {
    if (!searchQuery.trim() || !seedData) { setSearchResults([]); return; }
    const q = searchQuery.toLowerCase();
    const results: typeof searchResults = [];

    Object.values(demands).forEach((d) => {
      if (d.demand_id.toLowerCase().includes(q) || d.notes?.toLowerCase().includes(q) || d.customer_id?.toLowerCase().includes(q)) {
        results.push({ id: d.demand_id, label: `Demand ${d.demand_id}`, route: `/demands?id=${d.demand_id}` });
      }
    });
    Object.values(ccus).forEach((c) => {
      if (c.ccu_id.toLowerCase().includes(q) || c.ccu_type?.toLowerCase().includes(q)) {
        results.push({ id: c.ccu_id, label: `CCU ${c.ccu_id}`, route: `/supply-base?id=${c.ccu_id}` });
      }
    });
    Object.values(manifests || {}).forEach((m) => {
      if (m.manifest_id.toLowerCase().includes(q)) {
        results.push({ id: m.manifest_id, label: `Manifest ${m.manifest_id}`, route: `/voyage-planning?id=${m.manifest_id}` });
      }
    });
    Object.values(voyages).forEach((v) => {
      if (v.voyage_id.toLowerCase().includes(q) || v.vessel_id?.toLowerCase().includes(q)) {
        results.push({ id: v.voyage_id, label: `Voyage ${v.voyage_id}`, route: `/marine-map?id=${v.voyage_id}` });
      }
    });
    Object.values(billingRequests || {}).forEach((b) => {
      if (b.billing_request_id.toLowerCase().includes(q)) {
        results.push({ id: b.billing_request_id, label: `Billing ${b.billing_request_id}`, route: `/billing?id=${b.billing_request_id}` });
      }
    });

    setSearchResults(results.slice(0, 8));
  }, [searchQuery, seedData, demands, ccus, manifests, voyages, billingRequests]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setShowNotifs(false);
      if (personaRef.current && !personaRef.current.contains(e.target as Node)) setShowPersonaMenu(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <header className="fixed top-0 left-0 right-0 z-40 h-14 bg-[#0B3D3A] border-b border-white/10 flex items-center px-4 gap-3">
      {/* Logo */}
      <div className="flex items-center gap-2.5 flex-shrink-0">
        <div className="w-7 h-7 rounded bg-[#0E9C8F] flex items-center justify-center">
          <span className="text-white font-bold text-xs">LQ</span>
        </div>
        <span className="text-white font-semibold text-sm tracking-wide hidden sm:block">
          ADNOC <span className="text-[#0E9C8F]">LogistiQ</span>
        </span>
      </div>

      {/* Search */}
      <div className="flex-1 max-w-sm mx-4 relative">
        <input
          type="text"
          placeholder="Search demands, CCUs, voyages…"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-white/10 border border-white/20 rounded-md px-3 py-1.5 text-sm text-white placeholder-white/40 focus:outline-none focus:border-[#0E9C8F] focus:bg-white/15 transition-all"
        />
        {searchResults.length > 0 && (
          <div className="absolute top-full mt-1 left-0 right-0 bg-[#0B3D3A] border border-white/20 rounded-md shadow-lg z-50 overflow-hidden">
            {searchResults.map((r) => (
              <button
                key={r.id}
                onMouseDown={(e) => {
                  e.preventDefault();
                  navigate(r.route);
                  setSearchQuery('');
                  setSearchResults([]);
                }}
                className="w-full text-left px-3 py-2 text-xs text-white hover:bg-white/10 flex items-center gap-2 cursor-pointer"
              >
                <span className="font-mono text-[#0E9C8F] font-bold">{r.id}</span>
                <span className="text-white/70">{r.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="ml-auto flex items-center gap-2">
        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            id="notif-bell-btn"
            onClick={() => { setShowNotifs(!showNotifs); setShowPersonaMenu(false); }}
            className="relative w-8 h-8 rounded-full flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-all"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-[#C99A3A] text-white text-2xs font-bold rounded-full flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifs && (
            <div className="absolute right-0 top-10 w-80 bg-[#0B3D3A] border border-white/20 rounded-lg shadow-xl z-50 overflow-hidden animate-fade-in">
              <div className="flex items-center justify-between px-3 py-2 border-b border-white/10">
                <span className="text-xs font-semibold text-white">Notifications</span>
                <button onClick={markAllNotificationsRead} className="text-2xs text-[#0E9C8F] hover:underline">
                  Mark all read
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto">
                {myNotifs.slice(0, 15).map((n) => (
                  <div
                    key={n.notification_id}
                    className={`px-3 py-2 border-b border-white/5 transition-colors ${n.read ? 'opacity-50' : 'bg-white/5'}`}
                  >
                    <p className="text-xs font-medium text-white leading-tight">{n.title}</p>
                    <p className="text-2xs text-white/50 mt-0.5">{n.body}</p>
                  </div>
                ))}
                {myNotifs.length === 0 && (
                  <p className="text-center text-xs text-white/40 py-6">No notifications</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Reset Demo */}
        <button
          id="reset-demo-btn"
          onClick={() => { if (window.confirm('Reset all demo data to T=0 snapshot?')) resetDemo(); }}
          className="text-white/40 hover:text-[#C99A3A] transition-colors"
          title="Reset Demo Data"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>

        {/* Persona avatar */}
        <div ref={personaRef} className="relative">
          <button
            id="persona-avatar-btn"
            onClick={() => { setShowPersonaMenu(!showPersonaMenu); setShowNotifs(false); }}
            className="flex items-center gap-2 hover:bg-white/10 rounded-full pl-1 pr-2 py-1 transition-all"
          >
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
              style={{ backgroundColor: currentPersona?.avatar_color || '#0E9C8F' }}
            >
              {currentPersona?.avatar_initials || '?'}
            </div>
            <span className="text-white text-xs font-medium hidden md:block max-w-24 truncate">
              {currentPersona?.name || 'Select Persona'}
            </span>
            <svg className="w-3 h-3 text-white/50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {showPersonaMenu && (
            <div className="absolute right-0 top-10 w-56 bg-[#0B3D3A] border border-white/20 rounded-lg shadow-xl z-50 overflow-hidden animate-fade-in">
              <div className="px-3 py-2 border-b border-white/10">
                <p className="text-2xs text-white/40 uppercase tracking-wider">Current Persona</p>
                <p className="text-xs font-semibold text-white mt-0.5">{currentPersona?.name || '—'}</p>
              </div>
              <button
                onClick={() => { navigate('/switch-persona'); setShowPersonaMenu(false); }}
                className="w-full text-left px-3 py-2 text-xs text-[#0E9C8F] hover:bg-white/10 flex items-center gap-2 font-medium"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                </svg>
                Switch Persona
              </button>
              <div className="border-t border-white/10">
                {seedData?.personas?.slice(0, 8).map((p) => (
                  <button
                    key={p.persona_id}
                    onClick={() => {
                      setPersona(p.persona_id);
                      const landing = seedData?.nav_config?.find((n) => n.visible_to.includes(p.persona_id))?.route || '/';
                      navigate(landing);
                      setShowPersonaMenu(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-xs hover:bg-white/10 flex items-center gap-2 ${p.persona_id === currentPersonaId ? 'text-[#0E9C8F]' : 'text-white/70'}`}
                  >
                    <div
                      className="w-5 h-5 rounded-full flex items-center justify-center text-white text-2xs font-bold flex-shrink-0"
                      style={{ backgroundColor: p.avatar_color || '#4A8080' }}
                    >
                      {p.avatar_initials || p.name?.[0]}
                    </div>
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
