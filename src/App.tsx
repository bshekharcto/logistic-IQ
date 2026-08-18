import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useStore } from './store';

// Shell
import { AppShell } from './components/shell/AppShell';

// Pages
import { PersonaSwitcher } from './pages/PersonaSwitcher';
import { CommandCenter } from './pages/CommandCenter';
import { DemandPlanning } from './pages/DemandPlanning';
import { MyApprovals } from './pages/MyApprovals';
import { SupplyBase } from './pages/SupplyBase';
import { InspectionQueue } from './pages/InspectionQueue';
import { VoyagePlanning } from './pages/VoyagePlanning';
import { JettyOperations } from './pages/JettyOperations';
import { MarineMap } from './pages/MarineMap';
import { BillingWorkbench } from './pages/BillingWorkbench';
import { CommercialApprovals } from './pages/CommercialApprovals';
import { DocumentIntelligence } from './pages/DocumentIntelligence';
import { MasterData } from './pages/MasterData';
import { CustomerPortal, SupplierPortal } from './pages/Portals';
import { Administration } from './pages/Administration';

// ── App Loader — loads seed data on first render ────────────────────────────
function AppLoader() {
  const { initStore, loaded } = useStore((s) => ({
    initStore: s.initStore,
    loaded: s.loaded,
  }));

  useEffect(() => {
    initStore();
  }, [initStore]);

  if (!loaded) {
    return (
      <div className="min-h-screen bg-[#0B3D3A] flex items-center justify-center flex-col gap-4">
        <div className="w-12 h-12 rounded-xl bg-[#0E9C8F] flex items-center justify-center shadow-lg animate-pulse">
          <span className="text-white font-bold text-xl">LQ</span>
        </div>
        <div className="text-white/60 text-sm">Loading ADNOC LogistiQ…</div>
        <div className="w-32 h-0.5 bg-white/10 rounded-full overflow-hidden">
          <div className="h-full bg-[#0E9C8F] animate-[loadBar_1.5s_ease-in-out_infinite]" style={{ width: '60%' }} />
        </div>
      </div>
    );
  }

  return <RouterContent />;
}

// ── Router — routes with correct shell theme ─────────────────────────────────
function RouterContent() {
  return (
    <Routes>
      {/* Persona Switcher — no app shell */}
      <Route path="/switch-persona" element={<PersonaSwitcher />} />

      {/* Dark-theme routes */}
      <Route element={<AppShell dark />}>
        <Route path="/" element={<CommandCenter />} />
        <Route path="/marine-map" element={<MarineMap />} />
      </Route>

      {/* Light-theme routes */}
      <Route element={<AppShell dark={false} />}>
        <Route path="/demands" element={<DemandPlanning />} />
        <Route path="/approvals" element={<MyApprovals />} />
        <Route path="/supply-base" element={<SupplyBase />} />
        <Route path="/inspections" element={<InspectionQueue />} />
        <Route path="/voyage-planning" element={<VoyagePlanning />} />
        <Route path="/jetty" element={<JettyOperations />} />
        <Route path="/billing" element={<BillingWorkbench />} />
        <Route path="/commercial-approvals" element={<CommercialApprovals />} />
        <Route path="/documents" element={<DocumentIntelligence />} />
        <Route path="/master-data" element={<MasterData />} />
        <Route path="/portal/customer" element={<CustomerPortal />} />
        <Route path="/portal/supplier" element={<SupplierPortal />} />
        <Route path="/admin" element={<Administration />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/switch-persona" replace />} />
    </Routes>
  );
}

// ── Root App ─────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <BrowserRouter>
      <AppLoader />
    </BrowserRouter>
  );
}
