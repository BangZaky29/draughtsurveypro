import type {
  HydroAnomaly,
  HydroInterpolationResult,
  HydroRow,
  HydroRowUpsert
} from '../../types/survey';

/**
 * Parse a single numeric token supporting both Indonesian/European ("8.681,23" / "4,020")
 * and US/International ("8,681.23" / "11,925" / "4.020") formats.
 */
export function parseHydroNumber(token: string, commaIsDecimalHint = false): number {
  const cleaned = token.trim();
  if (!cleaned) return Number.NaN;

  const hasDot = cleaned.includes('.');
  const hasComma = cleaned.includes(',');

  let normalized = cleaned;
  if (hasDot && hasComma) {
    // Whichever separator appears last is the decimal separator
    if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
      normalized = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = cleaned.replace(/,/g, '');
    }
  } else if (hasComma) {
    const commaCount = (cleaned.match(/,/g) ?? []).length;
    if (commaCount > 1) {
      normalized = cleaned.replace(/,/g, '');
    } else {
      const [beforeComma = '', afterComma = ''] = cleaned.split(',');
      const beforeDigits = beforeComma.replace(/^-/, '');
      // A single comma is definitely a decimal if hinted, fractional digits != 3,
      // starts with "0," (e.g. "-0,435"), or has 4+ integer digits before comma (e.g. "7385,500").
      if (
        commaIsDecimalHint ||
        afterComma.length !== 3 ||
        beforeDigits === '0' ||
        beforeDigits.length > 3
      ) {
        normalized = cleaned.replace(',', '.');
      } else {
        normalized = cleaned.replace(/,/g, '');
      }
    }
  } else if (hasDot) {
    const dotCount = (cleaned.match(/\./g) ?? []).length;
    if (dotCount > 1) {
      normalized = cleaned.replace(/\./g, '');
    } else if (commaIsDecimalHint) {
      // On an Indonesian comma-decimal line, e.g. "4,02 7.385 142,89 ...",
      // "7.385" is a thousands-grouped integer (7385), not 7.385.
      const [beforeDot = '', afterDot = ''] = cleaned.split('.');
      const beforeDigits = beforeDot.replace(/^-/, '');
      if (beforeDigits.length >= 1 && beforeDigits.length <= 3 && beforeDigits !== '0' && afterDot.length === 3) {
        normalized = cleaned.replace('.', '');
      }
    }
  }

  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

/**
 * Field-aware parser for single-cell editors (e.g., QuickBracketEditor).
 * - For `displ`, thousands commas like "11,925" parse as 11925 while "7385,500" / "7.385,500" / "11925,5" parse as decimals.
 * - For `draft`, `tpc`, `mtc`, `lcf`, single commas like "4,020" or "-2,270" parse as decimals.
 */
export function parseHydroFieldNumber(token: string, field: keyof HydroRow): number {
  return parseHydroNumber(token, field !== 'displ');
}

function detectLineCommaIsDecimal(firstFive: string[]): boolean {
  // 1. Explicit mixed separators in any token (e.g., "7.385,500" vs "7,385.500")
  for (const tok of firstFive) {
    if (tok.includes('.') && tok.includes(',')) {
      return tok.lastIndexOf(',') > tok.lastIndexOf('.');
    }
  }

  // 2. Explicit 1-2 decimal digits after comma (e.g. "3,56", "22,93")
  if (firstFive.some((tok) => /^-?\d[\d.]*,\d{1,2}$/.test(tok))) {
    return true;
  }

  // 3. Explicit 1-2 decimal digits after dot (e.g. "3.56", "22.93")
  if (firstFive.some((tok) => /^-?\d[\d,]*\.\d{1,2}$/.test(tok))) {
    return false;
  }

  // 4. 3-decimal Indonesian lines (e.g. "4,020 7385,500 142,890 19,600 -2,270"):
  // Draft token with 1-2 digits before comma ("4,020") cannot be 4020 m draft,
  // or tokens starting with "0," / "-0," or 4+ digits before comma ("7385,500").
  const draftTok = firstFive[0] ?? '';
  if (/^\d{1,2},\d{1,4}$/.test(draftTok)) {
    return true;
  }
  if (firstFive.some((tok) => /^-?0,\d+$/.test(tok) || /^-?\d{4,},\d+$/.test(tok))) {
    return true;
  }

  return false;
}

/**
 * Format a hydrostatic numeric cell keeping at least 2 decimals while preserving
 * 3rd/4th decimal precision when present (never truncates 3-decimal books to 2dp).
 */
export function formatHydroCell(val: number): string {
  if (!Number.isFinite(val)) return '0.00';
  const clean = Object.is(val, -0) || Math.abs(val) < 1e-12 ? 0 : val;
  const fixed4 = clean.toFixed(4);
  const trimmed = fixed4.replace(/0+$/, '');
  const dotIdx = trimmed.indexOf('.');
  const decimals = dotIdx >= 0 ? trimmed.length - dotIdx - 1 : 0;
  return clean.toFixed(Math.max(2, decimals));
}

/**
 * Parse raw pasted hydrostatic table text (spaces, tabs, semicolons, pipes, or CSV commas).
 * Expected 5 columns per line: Draft | Displ | MTC | TPC | LCF
 * Automatically handles Indonesian 2dp/3dp comma decimals ("4,020 7.385,500 142,890 19,600 -2,270")
 * and US/International formats ("4.020 7,385.500 ..." or "4.02 11,925 ...") in any row order.
 */
export function parseHydroTable(raw: string): HydroRow[] {
  if (!raw) return [];
  const lines = raw.split(/\r?\n/);
  const parsed: HydroRow[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // First split on whitespace, tabs, semicolons, or pipes (preserving commas inside numbers)
    let rawTokens = trimmed.split(/[\s;|\t]+/).filter(Boolean);

    // Fallback to pure CSV splitting only when line has <5 whitespace-separated tokens
    if (rawTokens.length < 5 && trimmed.includes(',')) {
      rawTokens = trimmed.split(',').map((s) => s.trim()).filter(Boolean);
    }

    if (rawTokens.length < 5) continue;

    const firstFive = rawTokens.slice(0, 5);
    const commaIsDecimalHint = detectLineCommaIsDecimal(firstFive);
    const nums = firstFive.map((tok) => parseHydroNumber(tok, commaIsDecimalHint));

    if (nums.every((n) => Number.isFinite(n))) {
      parsed.push({
        draft: nums[0],
        displ: nums[1],
        mtc: nums[2],
        tpc: nums[3],
        lcf: nums[4]
      });
    }
  }

  parsed.sort((a, b) => a.draft - b.draft);
  return parsed;
}

/**
 * Merge/upsert hydrostatic rows into raw text and keep sorted by draft (Draft Displ MTC TPC LCF).
 * Preserves existing non-edited fields on partial upserts (e.g. MTC-only rows) and preserves 3+ decimal precision.
 */
export function upsertHydroRowsInText(rawText: string, newRows: HydroRowUpsert[]): string {
  const existing = parseHydroTable(rawText);
  const map = new Map<string, HydroRow>();

  for (const r of existing) {
    map.set(r.draft.toFixed(3), r);
  }
  for (const r of newRows) {
    if (!Number.isFinite(r.draft)) continue;
    const key = r.draft.toFixed(3);
    const prev = map.get(key);
    map.set(key, {
      draft: r.draft,
      displ: r.displ !== undefined && Number.isFinite(r.displ) ? r.displ : (prev?.displ ?? 0),
      mtc: r.mtc !== undefined && Number.isFinite(r.mtc) ? r.mtc : (prev?.mtc ?? 0),
      tpc: r.tpc !== undefined && Number.isFinite(r.tpc) ? r.tpc : (prev?.tpc ?? 0),
      lcf: r.lcf !== undefined && Number.isFinite(r.lcf) ? r.lcf : (prev?.lcf ?? 0)
    });
  }

  const merged = Array.from(map.values()).sort((a, b) => a.draft - b.draft);
  return merged
    .map(
      (r) =>
        `${formatHydroCell(r.draft)} ${formatHydroCell(r.displ)} ${formatHydroCell(r.mtc)} ${formatHydroCell(r.tpc)} ${formatHydroCell(r.lcf)}`
    )
    .join('\n');
}

/**
 * Detect potential OCR / typo anomalies in a sorted hydrostatic table.
 * Step-jump checks (TPC/MTC) only run across adjacent rows (gap <= 0.055 m)
 * so sparse 6-row selective tables don't trigger false alarms.
 */
export function detectHydroAnomalies(rows: HydroRow[]): HydroAnomaly[] {
  const anomalies: HydroAnomaly[] = [];
  for (let i = 1; i < rows.length; i++) {
    const prev = rows[i - 1];
    const curr = rows[i];
    const draftGap = curr.draft - prev.draft;

    if (Math.abs(draftGap) < 1e-6) {
      anomalies.push({
        rowIndex: i,
        draft: curr.draft,
        field: 'draft',
        message: `Draft duplikat pada ${curr.draft.toFixed(2)} m`,
        value: curr.draft,
        prevValue: prev.draft
      });
    }

    // Skip displ-drop check when one row is an MTC-only sparse row (displ === 0 && mtc > 0)
    const isSparseMtcOnly =
      (curr.displ === 0 && curr.mtc > 0) || (prev.displ === 0 && prev.mtc > 0);
    if (!isSparseMtcOnly && curr.displ < prev.displ) {
      anomalies.push({
        rowIndex: i,
        draft: curr.draft,
        field: 'displ',
        message: `Displacement turun pada draft ${curr.draft.toFixed(2)} m (${curr.displ} < ${prev.displ})`,
        value: curr.displ,
        prevValue: prev.displ
      });
    }

    if (draftGap > 0 && draftGap <= 0.055) {
      const tpcDelta = Math.abs(curr.tpc - prev.tpc);
      const tpcThreshold = Math.max(0.5, prev.tpc * 0.04);
      if (tpcDelta > tpcThreshold) {
        anomalies.push({
          rowIndex: i,
          draft: curr.draft,
          field: 'tpc',
          message: `Lonjakan TPC pada draft ${curr.draft.toFixed(2)} m (${prev.tpc} -> ${curr.tpc})`,
          value: curr.tpc,
          prevValue: prev.tpc
        });
      }

      const mtcDelta = Math.abs(curr.mtc - prev.mtc);
      const mtcThreshold = Math.max(2.5, prev.mtc * 0.05);
      if (mtcDelta > mtcThreshold) {
        anomalies.push({
          rowIndex: i,
          draft: curr.draft,
          field: 'mtc',
          message: `Lonjakan MTC pada draft ${curr.draft.toFixed(2)} m (${prev.mtc} -> ${curr.mtc})`,
          value: curr.mtc,
          prevValue: prev.mtc
        });
      }
    }
  }
  return anomalies;
}

/**
 * Compute suggested 1-cm book lookup bracket [low, high] for a given target draft.
 */
export function getSuggestedDraftBracket(targetDraft: number): { low: number; high: number } {
  if (!Number.isFinite(targetDraft)) return { low: 0, high: 0 };
  const low = Math.floor((targetDraft + 1e-9) * 100) / 100;
  const high = Math.round((low + 0.01) * 100) / 100;
  return { low, high };
}

/**
 * Linear interpolation across all hydrostatic columns strictly by Draft.
 * - `mode = 'full'` (default) filters out MTC-only sparse rows (displ === 0 && mtc > 0) so they never poison dMf Displ/TPC/LCF.
 * - `mode = 'mtc'` filters to rows with positive MTC so Displ-only rows never poison MTC lookup.
 * Flags `missingBracket` when rows don't closely bracket the target draft (gap > 0.11 m or out of range).
 */
export function interpolateHydro(
  rows: HydroRow[],
  targetDraft: number,
  mode: 'full' | 'mtc' = 'full'
): HydroInterpolationResult | null {
  if (!rows || rows.length === 0 || !Number.isFinite(targetDraft)) return null;

  const filtered =
    mode === 'full'
      ? rows.filter((r) => r.displ > 0)
      : rows.filter((r) => r.mtc > 0);
  const source = filtered.length > 0 ? filtered : rows;

  const first = source[0];
  if (targetDraft < first.draft) {
    return {
      ...first,
      outOfRange: true,
      missingBracket: true,
      lowerRow: first,
      upperRow: first
    };
  }
  if (Math.abs(targetDraft - first.draft) < 1e-9) {
    return {
      ...first,
      outOfRange: false,
      missingBracket: false,
      lowerRow: first,
      upperRow: first,
      bracketGap: 0
    };
  }

  const last = source[source.length - 1];
  if (targetDraft > last.draft) {
    return {
      ...last,
      outOfRange: true,
      missingBracket: true,
      lowerRow: last,
      upperRow: last
    };
  }
  if (Math.abs(targetDraft - last.draft) < 1e-9) {
    return {
      ...last,
      outOfRange: false,
      missingBracket: false,
      lowerRow: last,
      upperRow: last,
      bracketGap: 0
    };
  }

  let lo = 0;
  let hi = source.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (source[mid].draft <= targetDraft) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const r1 = source[lo];
  const r2 = source[hi];

  if (Math.abs(targetDraft - r1.draft) < 1e-9) {
    return {
      ...r1,
      outOfRange: false,
      missingBracket: false,
      lowerRow: r1,
      upperRow: r1,
      bracketGap: 0
    };
  }

  const span = r2.draft - r1.draft;
  const ratio = span > 0 ? (targetDraft - r1.draft) / span : 0;

  return {
    draft: targetDraft,
    displ: r1.displ + ratio * (r2.displ - r1.displ),
    tpc: r1.tpc + ratio * (r2.tpc - r1.tpc),
    mtc: r1.mtc + ratio * (r2.mtc - r1.mtc),
    lcf: r1.lcf + ratio * (r2.lcf - r1.lcf),
    outOfRange: false,
    missingBracket: span > 0.11,
    lowerRow: r1,
    upperRow: r2,
    bracketGap: span
  };
}
