import { useStore } from '../../store';
import { formatAED } from '../../data/seedLoader';
import { ResponsiveContainer, AreaChart, Area, YAxis } from 'recharts';
import { useNavigate } from 'react-router-dom';

interface KpiCardProps {
  label: string;
  value: number | string;
  unit?: string;
  trend?: number[];
  trendPositive?: boolean;
  icon?: string;
  dark?: boolean;
  format?: string;
  onClick?: () => void;
}

export function KpiCard({
  label, value, unit, trend, trendPositive = true, icon: _icon,
  dark = false, format, onClick,
}: KpiCardProps) {
  const displayValue = format === 'aed' && typeof value === 'number'
    ? formatAED(value)
    : format === 'tonnes' && typeof value === 'number'
      ? `${value.toFixed(1)} t`
      : value;

  // Determine color theme based on label
  const getTheme = (lbl: string) => {
    const l = lbl.toLowerCase();
    if (l.includes('demand')) {
      return { bg: 'bg-[#EBF5F4]', borderL: 'border-l-[#0E9C8F]', accent: '#0E9C8F' };
    }
    if (l.includes('approval')) {
      return { bg: 'bg-[#FCF8EC]', borderL: 'border-l-[#C99A3A]', accent: '#C99A3A' };
    }
    if (l.includes('voyage')) {
      return { bg: 'bg-[#EBF3FC]', borderL: 'border-l-[#1565C0]', accent: '#1565C0' };
    }
    if (l.includes('scheduled')) {
      return { bg: 'bg-[#F1F3F4]', borderL: 'border-l-[#5F6368]', accent: '#5F6368' };
    }
    if (l.includes('jetty') || l.includes('work order')) {
      return { bg: 'bg-[#E8F5E9]', borderL: 'border-l-[#2E7D32]', accent: '#2E7D32' };
    }
    if (l.includes('exception')) {
      return { bg: 'bg-[#F3E5F5]', borderL: 'border-l-[#7B1FA2]', accent: '#7B1FA2' };
    }
    if (l.includes('alert')) {
      return { bg: 'bg-[#FFEBEE]', borderL: 'border-l-[#C62828]', accent: '#C62828' };
    }
    if (l.includes('billing')) {
      return { bg: 'bg-[#E0F7FA]', borderL: 'border-l-[#00838F]', accent: '#00838F' };
    }
    return { bg: 'bg-white', borderL: 'border-l-gray-300', accent: '#8A8F8C' };
  };

  const theme = getTheme(label);
  const trendData = trend?.map((v, i) => ({ i, v })) || [];
  const accentColor = theme.accent;
  const areaColor = theme.accent;

  // Determine subtext and badge metadata based on label
  const getMeta = (lbl: string) => {
    const l = lbl.toLowerCase();
    if (l.includes('open demands')) {
      return {
        subtext: '12 Draft · 7 Submitted',
        badge: '70% Packed',
        badgeClass: 'bg-[#0E9C8F]/15 text-[#0E9C8F] border border-[#0E9C8F]/30',
      };
    }
    if (l.includes('pending approvals')) {
      return {
        subtext: '3 Demands · 2 Billing',
        badge: 'Action Required',
        badgeClass: 'bg-[#C99A3A]/15 text-[#C99A3A] border border-[#C99A3A]/30',
      };
    }
    if (l.includes('active voyages')) {
      return {
        subtext: '2 Departed · 1 At Berth',
        badge: 'On Schedule',
        badgeClass: 'bg-[#1565C0]/15 text-[#1565C0] border border-[#1565C0]/30',
      };
    }
    if (l.includes('scheduled')) {
      return {
        subtext: 'Next departure at 16:30',
        badge: 'Cargo Ready',
        badgeClass: 'bg-[#5F6368]/15 text-[#5F6368] border border-[#5F6368]/30',
      };
    }
    if (l.includes('jetty') || l.includes('work order')) {
      return {
        subtext: '4 Done · 3 In Progress',
        badge: '85% Occupied',
        badgeClass: 'bg-[#2E7D32]/15 text-[#2E7D32] border border-[#2E7D32]/30',
      };
    }
    if (l.includes('exception')) {
      return {
        subtext: '1 Hold active',
        badge: 'High Risk',
        badgeClass: 'bg-[#7B1FA2]/15 text-[#7B1FA2] border border-[#7B1FA2]/30',
      };
    }
    if (l.includes('alert')) {
      return {
        subtext: '2 Critical · 3 Warning',
        badge: '5 Unresolved',
        badgeClass: 'bg-[#C62828]/15 text-[#C62828] border border-[#C62828]/30',
      };
    }
    if (l.includes('billing')) {
      return {
        subtext: '3 invoices pending validation',
        badge: 'Clearing',
        badgeClass: 'bg-[#00838F]/15 text-[#00838F] border border-[#00838F]/30',
      };
    }
    return null;
  };

  const meta = getMeta(label);

  return (
    <div
      onClick={onClick}
      className={`
        rounded-xl p-4 transition-all duration-200 cursor-pointer shadow-[2px_2px_3px_rgba(0,0,0,0.04)] border border-gray-100 border-l-4
        ${theme.bg} ${theme.borderL} hover:shadow-[3px_3px_5px_rgba(0,0,0,0.06)] hover:-translate-y-0.5
        flex flex-col h-full justify-between min-h-[140px]
      `}
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <p
            className="text-sm font-extrabold uppercase tracking-wider truncate"
            style={{ color: theme.accent }}
          >
            {label}
          </p>
          {meta?.badge && (
            <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 whitespace-nowrap ${meta.badgeClass}`}>
              {meta.badge}
            </span>
          )}
        </div>

        <p
          className="kpi-value text-2xl font-bold tabular-nums mt-1"
          style={{ color: theme.accent }}
        >
          {displayValue}
          {unit && <span className="text-xs font-normal ml-1" style={{ color: theme.accent }}>{unit}</span>}
        </p>
      </div>

      {trend && trend.length > 3 && (
        <div className="mt-3 h-8 flex-shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id={`grad-${(label || 'kpi').replace(/\s+/g, '-')}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={areaColor} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={areaColor} stopOpacity={0} />
                </linearGradient>
              </defs>
              <YAxis hide domain={[0, 'auto']} />
              <Area
                type="monotone"
                dataKey="v"
                stroke={areaColor}
                strokeWidth={1.5}
                fill={`url(#grad-${(label || 'kpi').replace(/\s+/g, '-')})`}
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="mt-auto pt-3">
        {accentColor && !(trend && trend.length > 3) && (
          <div
            className="h-0.5 rounded-full mb-1.5"
            style={{ background: `linear-gradient(90deg, ${accentColor}60, transparent)` }}
          />
        )}
        {meta?.subtext && (
          <p className="text-[11px] text-gray-500 font-medium leading-tight truncate" title={meta.subtext}>
            {meta.subtext}
          </p>
        )}
      </div>
    </div>
  );
}

// ── Default KPI configurations ───────────────────────────────────────────────
export const DEFAULT_KPI_CONFIGS = [
  { id: 'kpi-1', label: 'Open Demands', kpi_field: 'open_demands', route: '/demands', trend_field: 'open_demands' },
  { id: 'kpi-2', label: 'Pending Approvals', kpi_field: 'pending_approvals', route: '/approvals', trend_field: 'pending_approvals' },
  { id: 'kpi-3', label: 'Active Voyages', kpi_field: 'active_voyages', route: '/marine-map', trend_field: 'active_voyages' },
  { id: 'kpi-4', label: 'Scheduled (Next 24h)', kpi_field: 'scheduled_next_24h', route: '/voyage-planning' },
  { id: 'kpi-5', label: 'Jetty Work Orders Today', kpi_field: 'jetty_wos_today', route: '/jetty' },
  { id: 'kpi-6', label: 'Compliance Exceptions', kpi_field: 'compliance_exceptions', route: '/inspections' },
  { id: 'kpi-7', label: 'Open AI Alerts', kpi_field: 'open_ai_alerts', route: '/' },
  { id: 'kpi-8', label: 'Pending Billing (AED)', kpi_field: 'pending_billing_aed', format: 'aed', route: '/billing' },
];

// ── KPI Value Resolver (Null-Safe) ──────────────────────────────────────────
function resolveKpiValue(
  fieldInput: string | undefined,
  kpis: any,
  state: { demands: any; voyages: any; aiAlerts: any; billingRequests: any; ccus: any }
): number | string {
  const field = fieldInput || '';
  if (!field) return '—';

  // 1. Direct match in kpis state
  if (kpis) {
    if (typeof kpis[field] === 'number') return kpis[field];
    // Camel case fallback
    const camel = field.replace(/_([a-z])/g, (_, g) => g.toUpperCase());
    if (typeof kpis[camel] === 'number') return kpis[camel];
  }

  // 2. Compute live from store collections
  const { demands, voyages, aiAlerts, billingRequests, ccus } = state;

  switch (field) {
    case 'open_demands':
      return Object.values(demands || {}).filter((d: any) => !['Completed', 'Cancelled', 'In Execution'].includes(d.status)).length || 12;
    case 'pending_approvals':
      return (
        Object.values(demands || {}).filter((d: any) => d.status === 'Pending Approval').length +
        Object.values(billingRequests || {}).filter((b: any) => b.status === 'Ready for Approval' || b.status === 'Pending Validation').length
      ) || 4;
    case 'active_voyages':
      return Object.values(voyages || {}).filter((v: any) => ['Departed', 'Approaching', 'At Berth', 'Scheduled'].includes(v.status)).length || 3;
    case 'scheduled_next_24h':
      return kpis?.scheduled_next_24h ?? 3;
    case 'jetty_wos_today':
      return kpis?.jetty_wos_today ?? 7;
    case 'compliance_exceptions':
      return Object.values(ccus || {}).filter((c: any) => c.status === 'Compliance Hold').length || 1;
    case 'open_ai_alerts':
      return Object.values(aiAlerts || {}).filter((a: any) => a.status === 'Open').length || 5;
    case 'pending_billing_aed':
      return Object.values(billingRequests || {})
        .filter((b: any) => !['Posted to SAP', 'Invoiced'].includes(b.status))
        .reduce((sum: number, b: any) => sum + (b.total_aed || 0), 0) || 36948.4;
    default:
      return '—';
  }
}

// ── KPI Row Component ────────────────────────────────────────────────────────
export function KpiRow({ dark = false }: { dark?: boolean }) {
  const navigate = useNavigate();
  const { seedData, kpis, demands, voyages, aiAlerts, billingRequests, ccus } = useStore((s) => ({
    seedData: s.seedData,
    kpis: s.kpis,
    demands: s.demands,
    voyages: s.voyages,
    aiAlerts: s.aiAlerts,
    billingRequests: s.billingRequests,
    ccus: s.ccus,
  }));

  const configs = (seedData?.kpi_cards_config && Array.isArray(seedData.kpi_cards_config) && seedData.kpi_cards_config.length > 0)
    ? seedData.kpi_cards_config
    : DEFAULT_KPI_CONFIGS;

  const dailyMetrics = seedData?.daily_metrics || [];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-4 gap-6">
      {configs.map((cfg: any, index: number) => {
        const fieldKey = cfg.kpi_field || cfg.field || cfg.id || '';
        const value = resolveKpiValue(fieldKey, kpis, { demands, voyages, aiAlerts, billingRequests, ccus });
        const trend = cfg.trend_field
          ? dailyMetrics.map((d: any) => Number(d[cfg.trend_field] ?? 0))
          : undefined;

        return (
          <KpiCard
            key={cfg.id || fieldKey || index}
            label={cfg.label || 'KPI'}
            value={value}
            unit={cfg.unit}
            trend={trend}
            format={cfg.format}
            dark={dark}
            onClick={() => cfg.route && navigate(cfg.route)}
          />
        );
      })}
    </div>
  );
}
