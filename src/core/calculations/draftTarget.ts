import type { HydroRow, SurveyOperation } from '../../types/survey';
import { interpolateHydro } from './hydrostatic';
import { roundValue } from './rounding';

export interface DraftTargetInput {
  operation: SurveyOperation;
  currentQMean: number;
  currentDisplDens: number;
  currentTpc: number;
  observedDensity: number;
  standardDensity: number;
  remainingCargoMt: number;
  plannedLiquidDeltaMt?: number;
  hydroRows: HydroRow[];
}

export interface DraftTargetResult {
  method: 'hydro_table' | 'tpc_fallback';
  currentQMean: number;
  targetQMean: number;
  deltaDraftM: number;
  deltaDraftCm: number;
  currentDisplDens: number;
  targetDisplDens: number;
  targetDisplSw: number;
  tpcAtTarget: number;
  tpcObserved: number;
  outOfTableRange: boolean;
}

/**
 * Reverse linear interpolation on a sorted hydrostatic table:
 * finds the draft corresponding to a target Sea Water displacement.
 */
export function reverseInterpolateDraftByDispl(
  rows: HydroRow[],
  targetSwDispl: number
): { draft: number; tpc: number; outOfRange: boolean } | null {
  const validRows = rows.filter((r) => r.displ > 0);
  if (validRows.length < 2 || !Number.isFinite(targetSwDispl)) return null;

  const first = validRows[0];
  const last = validRows[validRows.length - 1];

  if (targetSwDispl < first.displ) {
    return { draft: first.draft, tpc: first.tpc, outOfRange: true };
  }
  if (targetSwDispl > last.displ) {
    return { draft: last.draft, tpc: last.tpc, outOfRange: true };
  }

  let lo = 0;
  let hi = validRows.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (validRows[mid].displ <= targetSwDispl) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const r1 = validRows[lo];
  const r2 = validRows[hi];
  const span = r2.displ - r1.displ;
  const ratio = span > 0 ? (targetSwDispl - r1.displ) / span : 0;

  return {
    draft: r1.draft + ratio * (r2.draft - r1.draft),
    tpc: r1.tpc + ratio * (r2.tpc - r1.tpc),
    outOfRange: false
  };
}

/**
 * Estimate the target Quarter Mean Draft (dMf) required to load or discharge
 * a given remaining cargo weight (optionally accounting for planned ballast/consumable changes).
 *
 * Uses exact reverse interpolation on the vessel's Hydrostatic Table when in range,
 * and falls back cleanly to density-adjusted TPC when out of range or table is unavailable.
 */
export function estimateTargetDraft(input: DraftTargetInput): DraftTargetResult {
  const stdDens = input.standardDensity > 0 ? input.standardDensity : 1.025;
  const obsDens = input.observedDensity > 0 ? input.observedDensity : stdDens;
  const cargoSign = input.operation === 'loading' ? 1 : -1;
  const liquidDelta = Number.isFinite(input.plannedLiquidDeltaMt)
    ? input.plannedLiquidDeltaMt!
    : 0;
  const weightDelta = cargoSign * input.remainingCargoMt + liquidDelta;

  const targetDisplDens = Math.max(0, input.currentDisplDens + weightDelta);
  const targetDisplSw = targetDisplDens * (stdDens / obsDens);

  // Try exact hydrostatic reverse interpolation first
  const rev = reverseInterpolateDraftByDispl(input.hydroRows, targetDisplSw);
  if (rev && !rev.outOfRange) {
    const targetQMean = roundValue(rev.draft, 'round', 4);
    const deltaDraftM = roundValue(targetQMean - input.currentQMean, 'round', 4);
    const tpcAtTarget = roundValue(rev.tpc, 'round', 3);
    const tpcObserved = roundValue(rev.tpc * (obsDens / stdDens), 'round', 3);

    return {
      method: 'hydro_table',
      currentQMean: roundValue(input.currentQMean, 'round', 4),
      targetQMean,
      deltaDraftM,
      deltaDraftCm: roundValue(deltaDraftM * 100, 'round', 1),
      currentDisplDens: roundValue(input.currentDisplDens, 'round', 3),
      targetDisplDens: roundValue(targetDisplDens, 'round', 3),
      targetDisplSw: roundValue(targetDisplSw, 'round', 3),
      tpcAtTarget,
      tpcObserved,
      outOfTableRange: false
    };
  }

  // Fallback to density-adjusted TPC when table is missing or target exceeds table bounds
  const hydroNow = interpolateHydro(input.hydroRows, input.currentQMean, 'full');
  const baseTpc =
    input.currentTpc > 0
      ? input.currentTpc
      : hydroNow && hydroNow.tpc > 0
      ? hydroNow.tpc
      : rev?.tpc ?? 0;
  const tpcObservedRaw = baseTpc * (obsDens / stdDens);
  const deltaCmRaw = tpcObservedRaw > 0 ? weightDelta / tpcObservedRaw : 0;
  const deltaDraftM = roundValue(deltaCmRaw / 100, 'round', 4);
  const targetQMean = roundValue(Math.max(0, input.currentQMean + deltaDraftM), 'round', 4);

  return {
    method: 'tpc_fallback',
    currentQMean: roundValue(input.currentQMean, 'round', 4),
    targetQMean,
    deltaDraftM,
    deltaDraftCm: roundValue(deltaDraftM * 100, 'round', 1),
    currentDisplDens: roundValue(input.currentDisplDens, 'round', 3),
    targetDisplDens: roundValue(targetDisplDens, 'round', 3),
    targetDisplSw: roundValue(targetDisplSw, 'round', 3),
    tpcAtTarget: roundValue(baseTpc, 'round', 3),
    tpcObserved: roundValue(tpcObservedRaw, 'round', 3),
    outOfTableRange: Boolean(rev?.outOfRange) || input.hydroRows.length === 0
  };
}
