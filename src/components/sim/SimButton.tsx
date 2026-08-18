interface SimButtonProps {
  label: string;
  tag?: string;
  onClick: () => void;
  disabled?: boolean;
}

export function SimButton({ label, tag = 'SIM', onClick, disabled = false }: SimButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="sim-button flex items-center gap-1.5 border"
      title="Simulated action — for demo purposes"
    >
      <span className="text-2xs font-bold bg-[#0E9C8F]/20 text-[#0E9C8F] px-1 py-0.5 rounded-sm">
        {tag}
      </span>
      {label}
    </button>
  );
}
