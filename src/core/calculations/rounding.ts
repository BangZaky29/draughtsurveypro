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
  let result: number;
  if (mode === 'ceil') {
    result = Math.ceil((val - 1e-11) * factor) / factor;
  } else if (mode === 'floor') {
    result = Math.floor((val + 1e-11) * factor) / factor;
  } else {
    const eps = val >= 0 ? 1e-11 : -1e-11;
    result = Math.round((val + eps) * factor) / factor;
  }
  return result === 0 ? 0 : result;
}

/**
 * Format numeric value with fixed decimal places and tabular thousands separator.
 */
export function formatNum(val: number, decimals = 3): string {
  if (!Number.isFinite(val)) return (0).toFixed(decimals);
  const rounded = roundValue(val, 'round', decimals);
  return rounded.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

/**
 * Format numeric value with explicit + / - sign prefix for trim and corrections.
 */
export function formatSigned(val: number, decimals = 3): string {
  if (!Number.isFinite(val)) return `+${(0).toFixed(decimals)}`;
  const rounded = roundValue(val, 'round', decimals);
  const prefix = rounded > 0 ? '+' : rounded < 0 ? '-' : '';
  return `${prefix}${formatNum(Math.abs(rounded), decimals)}`;
}
