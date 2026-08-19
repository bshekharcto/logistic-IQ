import { useStore } from '../../store';
import type { AuditEvent } from '../../data/types';

interface AuditFeedProps {
  dark?: boolean;
  limit?: number;
  entityId?: string;
}

function relativeTime(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(iso).toLocaleDateString('en-AE', { day: '2-digit', month: 'short' });
}

function getStatusColor(status: string | undefined): string {
  const map: Record<string, string> = {
    'Approved': '#2E7D32',
    'Compliance Hold': '#C62828',
    'Posted to SAP': '#2E7D32',
    'Released': '#2E7D32',
    'Completed': '#2E7D32',
    'In Progress': '#1565C0',
  };
  return status ? (map[status] || '#0E9C8F') : '#0E9C8F';
}

export function AuditFeed({ dark = false, limit = 10, entityId }: AuditFeedProps) {
  const auditEvents = useStore((s) => s.auditEvents);

  const filtered = entityId
    ? auditEvents.filter((e) => e.entity_id === entityId)
    : auditEvents;

  const events = filtered.slice(0, limit);

  if (events.length === 0) {
    return (
      <p className={`text-sm ${dark ? 'text-white/40' : 'text-gray-400'} py-4 text-center`}>
        No audit activity yet
      </p>
    );
  }

  return (
    <div className="space-y-0">
      {events.map((event: AuditEvent, idx: number) => {
        const color = getStatusColor(event.to_status);
        return (
          <div key={event.event_id} className="flex gap-3 group">
            {/* Timeline */}
            <div className="flex flex-col items-center">
              <div
                className="w-2.5 h-2.5 rounded-full mt-1.5 flex-shrink-0 ring-2 ring-white"
                style={{ backgroundColor: color }}
              />
              {idx < events.length - 1 && (
                <div className={`w-0.5 flex-1 mt-1.5 ${dark ? 'bg-white/25' : 'bg-[#1565C0]/45'}`} />
              )}
            </div>

            {/* Content */}
            <div className={`pb-4 flex-1 ${idx < events.length - 1 ? '' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <p className={`text-xs font-semibold leading-tight ${dark ? 'text-white/80' : 'text-[#0B1F1D]'}`}>
                  {event.description || event.event_type}
                </p>
                <span className={`text-2xs flex-shrink-0 tabular-nums ${dark ? 'text-white/40' : 'text-gray-600 font-medium'}`}>
                  {relativeTime(event.event_time)}
                </span>
              </div>
              {event.entity_id && (
                <p className={`text-2xs mt-0.5 ${dark ? 'text-white/40' : 'text-gray-600 font-medium'}`}>
                  <span className="font-mono">{event.entity_type}</span>{' '}
                  <span className="font-mono font-bold" style={{ color }}>{event.entity_id}</span>
                  {event.from_status && event.to_status && (
                    <> · {event.from_status} → {event.to_status}</>
                  )}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
