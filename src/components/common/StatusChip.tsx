import { useStore } from '../../store';

interface StatusChipProps {
  status: string;
  size?: 'sm' | 'md';
}

const DEFAULT_STATUS_COLORS: Record<string, string> = {
  Draft: '#616161',
  'Pending Approval': '#C99A3A',
  Approved: '#2E7D32',
  Rejected: '#C62828',
  'Cargo Ready': '#1565C0',
  'In Execution': '#0E9C8F',
  Completed: '#2E7D32',
  'Compliance Hold': '#C62828',
  Available: '#2E7D32',
  'In Use': '#0E9C8F',
  'Ready for Approval': '#C99A3A',
  'Posted to SAP': '#2E7D32',
  Invoiced: '#2E7D32',
  Scheduled: '#616161',
  Departed: '#1565C0',
  Approaching: '#0E9C8F',
  'At Berth': '#2E7D32',
  Open: '#C99A3A',
  Acknowledged: '#1565C0',
  Resolved: '#2E7D32',
};

export function StatusChip({ status, size = 'md' }: StatusChipProps) {
  const seedData = useStore((s) => s.seedData);
  const statusColors = seedData?.ui_tokens?.status_colors || {};
  const color = statusColors[status] || DEFAULT_STATUS_COLORS[status] || '#8A8F8C';

  const bg = hexToRgba(color, 0.12);
  const border = hexToRgba(color, 0.35);

  return (
    <span
      className={`status-chip font-medium ${size === 'sm' ? 'text-2xs' : ''}`}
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
  const cleanHex = hex.startsWith('#') ? hex.slice(1) : hex;
  const r = parseInt(cleanHex.slice(0, 2), 16) || 120;
  const g = parseInt(cleanHex.slice(2, 4), 16) || 120;
  const b = parseInt(cleanHex.slice(4, 6), 16) || 120;
  return `rgba(${r},${g},${b},${alpha})`;
}
