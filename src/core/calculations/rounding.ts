import type { RoundingDecimals, RoundingMode } from '../../types/survey';

/**
 * Parse arbitrary user input (handling comma or dot decimal separators) into a finite number.
 */
export function toNumber(val: unknown, fallback = 0): number {
  if (val === null || val === undefined || val === '') return fallback;
  if (typeof val === 'number') return Number.isFinite(val) ? val : fallback;
  const cleaned = String(val).replace(',', '.').trim();
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/**
 * Round a numeric value using standard maritime rounding modes.
 * Epsilon guard prevents floating-point representation drift (e.g. 1.005 * 100 = 100.49999999999999).
 */
export function roundValue(
  val: number,
  mode: RoundingMode = 'statement',
  decimals: RoundingDecimals | number = 3
): number {
  if (!Number.isFinite(val)) return 0;
  const safeDec = Math.min(6, Math.max(0, Math.trunc(decimals)));
  const factor = 10 ** safeDec;
  if (mode === 'ceil') return Math.ceil((val - 1e-11) * factor) / factor;
  if (mode === 'floor') return Math.floor((val + 1e-11) * factor) / factor;
  const eps = val >= 0 ? 1e-11 : -1e-11;
  return Math.round((val + eps) * factor) / factor;
}

/**
 * Format numeric value with fixed decimal places and tabular thousands separator.
 */
export function formatNum(val: number, decimals = 3): string {
  if (!Number.isFinite(val)) return (0).toFixed(decimals);
  return val.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

/**
 * Format numeric value with explicit + / - sign prefix for trim and corrections.
 */
export function formatSigned(val: number, decimals = 3): string {
  if (!Number.isFinite(val)) return `+${(0).toFixed(decimals)}`;
  const prefix = val > 0 ? '+' : val < 0 ? '-' : '';
  return `${prefix}${formatNum(Math.abs(val), decimals)}`;
}
