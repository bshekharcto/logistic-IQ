import { useStore } from '../../store';

const VARIANT_STYLES = {
  success: 'bg-[#1B5E20] text-white border-[#2E7D32]',
  error: 'bg-[#8E0000] text-white border-[#C62828]',
  warning: 'bg-[#4E2900] text-white border-[#C99A3A]',
  info: 'bg-[#0B3D3A] text-white border-[#0E9C8F]',
};

const ICONS = {
  success: '✓',
  error: '✕',
  warning: '⚠',
  info: 'ℹ',
};

export function ToastHost() {
  const { toasts, dismissToast } = useStore((s) => ({
    toasts: s.toasts,
    dismissToast: s.dismissToast,
  }));

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`
            toast-enter pointer-events-auto
            flex items-start gap-3 px-4 py-3 rounded-lg border shadow-lg
            max-w-sm min-w-[280px] cursor-pointer
            ${VARIANT_STYLES[toast.variant]}
          `}
          onClick={() => dismissToast(toast.id)}
        >
          <span className="text-sm font-bold mt-0.5">{ICONS[toast.variant]}</span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold leading-tight">{toast.title}</p>
            <p className="text-xs mt-0.5 opacity-80 leading-tight">{toast.body}</p>
          </div>
          <button
            className="text-xs opacity-60 hover:opacity-100 flex-shrink-0 mt-0.5"
            onClick={(e) => { e.stopPropagation(); dismissToast(toast.id); }}
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
