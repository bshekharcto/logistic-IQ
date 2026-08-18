// ─── Seed Loader — normalises arrays → keyed maps ──────────────────────────
import type { SeedData } from './types';

const SEED_URL = '/seed.json';

export async function loadSeedData(): Promise<SeedData> {
  const res = await fetch(SEED_URL);
  if (!res.ok) throw new Error(`Failed to load seed: ${res.status}`);
  const raw = await res.json();
  return raw as SeedData;
}

/** Convert an array to a Record keyed by the given field */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function keyById<T = any>(arr: T[], key: string): Record<string, T> {
  const out: Record<string, T> = {};
  for (const item of arr) {
    const k = String((item as Record<string, unknown>)[key]);
    out[k] = item;
  }
  return out;
}

/** Get status color from ui_tokens */
export function getStatusColor(
  statusColors: Record<string, string>,
  status: string
): string {
  return statusColors[status] || '#8A8F8C';
}

/** Get severity color from ui_tokens */
export function getSeverityColor(
  severityColors: Record<string, string>,
  severity: string
): string {
  return severityColors[severity] || '#8A8F8C';
}

/** Format AED currency */
export function formatAED(value: number | undefined): string {
  if (value === undefined || value === null) return '—';
  return new Intl.NumberFormat('en-AE', {
    style: 'currency',
    currency: 'AED',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

/** Format tonnes */
export function formatTonnes(value: number | undefined): string {
  if (value === undefined || value === null) return '—';
  return `${value.toFixed(1)} t`;
}

/** Interpolate toast template with entity_id */
export function interpolateToast(template: string, entityId: string): string {
  return template.replace(/\{entity_id\}/g, entityId);
}

/** Check if cert is expiring within N days */
export function isExpiringWithinDays(
  expiryDate: string | undefined,
  days: number = 7
): boolean {
  if (!expiryDate) return false;
  const expiry = new Date(expiryDate);
  const now = new Date('2026-08-18');
  const diff = (expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  return diff >= 0 && diff <= days;
}

/** Session clock — returns simulated time offset from snapshot */
let _sessionStartReal = Date.now();
const _sessionStartSim = new Date('2026-08-18T12:16:00+04:00').getTime();

export function getSimulatedNow(): string {
  const elapsed = Date.now() - _sessionStartReal;
  const simNow = new Date(_sessionStartSim + elapsed);
  return simNow.toISOString();
}

export function resetSessionClock(): void {
  _sessionStartReal = Date.now();
}
