interface EmptyStateProps {
  heading: string;
  body: string;
  action?: string;
  onAction?: () => void;
  dark?: boolean;
}

export function EmptyState({ heading, body, action, onAction, dark = false }: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center py-16 px-4 text-center ${dark ? 'text-white/60' : 'text-gray-400'}`}>
      <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-4 ${dark ? 'bg-white/5' : 'bg-gray-100'}`}>
        <svg className="w-6 h-6 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      </div>
      <h3 className={`font-semibold text-sm mb-1 ${dark ? 'text-white/70' : 'text-gray-600'}`}>{heading}</h3>
      <p className={`text-xs max-w-xs ${dark ? 'text-white/40' : 'text-gray-400'}`}>{body}</p>
      {action && onAction && (
        <button
          onClick={onAction}
          className="mt-4 text-xs font-medium text-[#0E9C8F] hover:underline"
        >
          {action}
        </button>
      )}
    </div>
  );
}
