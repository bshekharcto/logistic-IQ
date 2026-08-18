import { useStore } from '../../store';

interface StatusChipProps {
  status: string;
  size?: 'sm' | 'md';
}

export function StatusChip({ status, size = 'md' }: StatusChipProps) {
  const seedData = useStore((s) => s.seedData);
  const statusColors = seedData?.ui_tokens?.status_colors || {};
  const color = statusColors[status] || '#8A8F8C';

  const bg = hexToRgba(color, 0.12);
  const border = hexToRgba(color, 0.35);

  return (
    <span
      className={`status-chip ${size === 'sm' ? 'text-2xs' : ''}`}
      style={{ backgroundColor: bg, color, border: `1px solid ${border}` }}
    >
      <span
        className="inline-block w-1.5 h-1.5 rounded-full"
        style={{ backgroundColor: color }}
      />
      {status}
    </span>
  );
}

interface SeverityChipProps {
  severity: string;
}

export function SeverityChip({ severity }: SeverityChipProps) {
  const seedData = useStore((s) => s.seedData);
  const severityColors = seedData?.ui_tokens?.severity_colors || {};
  const color = severityColors[severity] || '#8A8F8C';

  return (
    <span
      className="status-chip"
      style={{ backgroundColor: hexToRgba(color, 0.12), color, border: `1px solid ${hexToRgba(color, 0.35)}` }}
    >
      {severity}
    </span>
  );
}

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}
