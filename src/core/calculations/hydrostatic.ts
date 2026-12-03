import type { HydroAnomaly, HydroInterpolationResult, HydroRow } from '../../types/survey';

/**
 * Parse raw pasted hydrostatic table text (spaces, tabs, semicolons, pipes, or commas).
 * Expected 5 columns per line: Draft | Displacement | TPC | MTC | LCF
 */
export function parseHydroTable(raw: string): HydroRow[] {
  if (!raw) return [];
  const lines = raw.split(/\r?\n/);
  const parsed: HydroRow[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const parts = trimmed
      .split(/[\s,;|\t]+/)
      .map((s) => Number.parseFloat(s.replace(',', '.')));
    if (parts.length >= 5 && parts.slice(0, 5).every((n) => Number.isFinite(n))) {
      parsed.push({
        draft: parts[0],
        displ: parts[1],
        tpc: parts[2],
        mtc: parts[3],
        lcf: parts[4]
      });
    }
  }

  parsed.sort((a, b) => a.draft - b.draft);
  return parsed;
}

/**
 * Detect potential OCR / typo anomalies in a sorted hydrostatic table
 * (e.g., displacement decreasing as draft increases, or sudden TPC/MTC drops).
 */
export function detectHydroAnomalies(rows: HydroRow[]): HydroAnomaly[] {
  const anomalies: HydroAnomaly[] = [];
  for (let i = 1; i < rows.length; i++) {
    const prev = rows[i - 1];
    const curr = rows[i];

    if (curr.draft === prev.draft) {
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
  return anomalies;
}

/**
 * Linear interpolation across all hydrostatic columns strictly by Draft.
 * Uses binary search for O(log n) lookup even on large tables.
 */
export function interpolateHydro(
  rows: HydroRow[],
  targetDraft: number
): HydroInterpolationResult | null {
  if (!rows || rows.length === 0 || !Number.isFinite(targetDraft)) return null;

  const first = rows[0];
  if (targetDraft <= first.draft) {
    return { ...first, outOfRange: targetDraft < first.draft };
  }

  const last = rows[rows.length - 1];
  if (targetDraft >= last.draft) {
    return { ...last, outOfRange: targetDraft > last.draft };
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
  const span = r2.draft - r1.draft;
  const ratio = span > 0 ? (targetDraft - r1.draft) / span : 0;

  return {
    draft: targetDraft,
    displ: r1.displ + ratio * (r2.displ - r1.displ),
    tpc: r1.tpc + ratio * (r2.tpc - r1.tpc),
    mtc: r1.mtc + ratio * (r2.mtc - r1.mtc),
    lcf: r1.lcf + ratio * (r2.lcf - r1.lcf),
    outOfRange: false
  };
}
