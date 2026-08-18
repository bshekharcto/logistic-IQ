import { useStore } from '../../store';
import { formatAED } from '../../data/seedLoader';
import { ResponsiveContainer, AreaChart, Area } from 'recharts';

interface KpiCardProps {
  label: string;
  value: number | string;
  unit?: string;
  trend?: number[];
  trendPositive?: boolean;
  icon?: string;
  drillRoute?: string;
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
        rounded-lg p-4 transition-all duration-200 cursor-pointer
        ${dark
          ? 'glass-card-dark border border-white/10 hover:border-white/20'
          : 'bg-white border border-[#DCE3E2] shadow-card hover:shadow-card-hover'}
      `}
    >
      <div className="flex items-start justify-between mb-1">
        <p className={`text-xs font-medium uppercase tracking-wider ${dark ? 'text-white/60' : 'text-gray-500'}`}>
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
                <linearGradient id={`grad-${label}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={areaColor} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={areaColor} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="v"
                stroke={areaColor}
                strokeWidth={1.5}
                fill={`url(#grad-${label})`}
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {accentColor && <div className="mt-3 h-0.5 rounded-full" style={{ background: `linear-gradient(90deg, ${accentColor}40, transparent)` }} />}
    </div>
  );
}

// ── KPI Row built from kpi_cards_config ──────────────────────────────────────
export function KpiRow({ dark = false }: { dark?: boolean }) {
  const { seedData, kpis } = useStore((s) => ({ seedData: s.seedData, kpis: s.kpis }));
  if (!seedData || !kpis) return null;

  const configs = seedData.kpi_cards_config || [];
  const dailyMetrics = seedData.daily_metrics || [];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
      {configs.map((cfg) => {
        const rawValue = (kpis as Record<string, unknown>)[cfg.kpi_field as string];
        const value = typeof rawValue === 'number' ? rawValue : String(rawValue ?? '—');
        const trend = cfg.trend_field
          ? dailyMetrics.map((d) => Number((d as Record<string, unknown>)[cfg.trend_field!] ?? 0))
          : undefined;

        return (
          <KpiCard
            key={cfg.id}
            label={cfg.label}
            value={value}
            unit={cfg.unit}
            trend={trend}
            format={cfg.format}
            dark={dark}
          />
        );
      })}
    </div>
  );
}
