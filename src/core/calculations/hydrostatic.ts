import type { HydroAnomaly, HydroInterpolationResult, HydroRow } from '../../types/survey';

/**
 * Parse a single numeric token supporting both Indonesian/European ("8.681,23" / "3,56")
 * and US/International ("8,681.23" / "3.56") formats.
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
    const afterComma = cleaned.split(',')[1] ?? '';
    if (commaIsDecimalHint || afterComma.length !== 3) {
      normalized = cleaned.replace(',', '.');
    } else {
      normalized = cleaned.replace(/,/g, '');
    }
  } else if (hasDot) {
    const dotCount = (cleaned.match(/\./g) ?? []).length;
    if (dotCount > 1) {
      normalized = cleaned.replace(/\./g, '');
    }
  }

  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

/**
 * Parse raw pasted hydrostatic table text (spaces, tabs, semicolons, pipes, or CSV commas).
 * Expected 5 columns per line: Draft | Displ | MTC | TPC | LCF
 * Automatically handles Indonesian comma decimals ("3,56 7539,27 153,84 22,69 -3,62")
 * and thousands separators ("8.681,23" or "8,681.23") in any row order.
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
    // If any token on this line clearly uses comma as decimal (1 or 2 digits after comma),
    // treat comma as decimal across the whole line (e.g. "3,56 8.681,23 ...")
    const commaIsDecimalHint = firstFive.some((tok) => /^-?\d[\d.]*,\d{1,2}$/.test(tok));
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
 * Merge/upsert new hydrostatic rows into raw text and keep sorted by draft (Draft Displ MTC TPC LCF).
 */
export function upsertHydroRowsInText(rawText: string, newRows: HydroRow[]): string {
  const existing = parseHydroTable(rawText);
  const map = new Map<string, HydroRow>();

  for (const r of existing) {
    map.set(r.draft.toFixed(3), r);
  }
  for (const r of newRows) {
    if (Number.isFinite(r.draft)) {
      map.set(r.draft.toFixed(3), r);
    }
  }

  const merged = Array.from(map.values()).sort((a, b) => a.draft - b.draft);
  return merged
    .map(
      (r) =>
        `${r.draft.toFixed(2)} ${r.displ.toFixed(2)} ${r.mtc.toFixed(2)} ${r.tpc.toFixed(2)} ${r.lcf.toFixed(2)}`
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

    if (curr.displ < prev.displ) {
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
 * Flags `missingBracket` when rows don't closely bracket the target draft (gap > 0.11 m or out of range).
 */
export function interpolateHydro(
  rows: HydroRow[],
  targetDraft: number
): HydroInterpolationResult | null {
  if (!rows || rows.length === 0 || !Number.isFinite(targetDraft)) return null;

  const first = rows[0];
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

  const last = rows[rows.length - 1];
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
  let hi = rows.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (rows[mid].draft <= targetDraft) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const r1 = rows[lo];
  const r2 = rows[hi];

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
