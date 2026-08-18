import { useStore } from '../../store';
import { formatAED } from '../../data/seedLoader';
import { ResponsiveContainer, AreaChart, Area } from 'recharts';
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

  const trendData = trend?.map((v, i) => ({ i, v })) || [];
  const accentColor = dark ? '#0E9C8F' : '#0B3D3A';
  const areaColor = trendPositive ? '#0E9C8F' : '#C62828';

  return (
    <div
      onClick={onClick}
      className={`
        rounded-xl p-4 transition-all duration-200 cursor-pointer
        ${dark
          ? 'glass-card-dark border border-white/10 hover:border-[#0E9C8F]/50 bg-[#0B2523]'
          : 'bg-white border border-[#DCE3E2] shadow-card hover:shadow-card-hover hover:border-[#0E9C8F]/50'}
      `}
    >
      <div className="flex items-start justify-between mb-1">
        <p className={`text-2xs font-semibold uppercase tracking-wider ${dark ? 'text-white/60' : 'text-gray-500'}`}>
          {label}
        </p>
      </div>

      <p
        className={`kpi-value text-2xl font-bold tabular-nums mt-1 ${dark ? 'text-white' : 'text-[#0B1F1D]'}`}
        style={{ color: typeof value === 'number' && value === 0 ? (dark ? '#4A6060' : '#B0BFBE') : undefined }}
      >
        {displayValue}
        {unit && <span className={`text-xs font-normal ml-1 ${dark ? 'text-white/50' : 'text-gray-400'}`}>{unit}</span>}
      </p>

      {trend && trend.length > 3 && (
        <div className="mt-3 h-10">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id={`grad-${(label || 'kpi').replace(/\s+/g, '-')}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={areaColor} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={areaColor} stopOpacity={0} />
                </linearGradient>
              </defs>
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

      {accentColor && <div className="mt-3 h-0.5 rounded-full" style={{ background: `linear-gradient(90deg, ${accentColor}60, transparent)` }} />}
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
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-4 gap-4">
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
