import { Outlet } from 'react-router-dom';
import { TopBar } from './TopBar';
import { LeftNav } from './LeftNav';
import { ToastHost } from './ToastHost';
import { useStore } from '../../store';

interface AppShellProps {
  dark?: boolean;
}

export function AppShell({ dark = false }: AppShellProps) {
  const currentPersonaId = useStore((s) => s.currentPersonaId);

  return (
    <div className={`min-h-screen ${dark ? 'theme-dark' : ''}`}>
      <TopBar />
      {currentPersonaId && <LeftNav />}
      <main
        className={`
          pt-14 transition-all duration-200
          ${currentPersonaId ? 'pl-56' : ''}
          min-h-screen
          ${dark ? 'bg-[#0F1B1A]' : 'bg-[#F5F7F7]'}
        `}
      >
        <Outlet />
      </main>
      <ToastHost />
    </div>
  );
}
