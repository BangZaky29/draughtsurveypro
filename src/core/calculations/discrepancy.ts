import type {
  DiscrepancyResult,
  RoundingDecimals,
  RoundingMode,
  SurveyOperation
} from '../../types/survey';
import { roundValue } from './rounding';

/**
 * Compute Ship's Constant from the empty-ship net displacement (Net Displ - Light Ship).
 */
export function computeConstant(
  emptyStageNetDispl: number,
  lightShip: number,
  mode: RoundingMode,
  decimals: RoundingDecimals
): number {
  const rMode = mode === 'statement' ? 'round' : mode;
  return roundValue(emptyStageNetDispl - lightShip, rMode, decimals);
}

/**
 * Operation-aware Ship's Constant:
 * - Loading: vessel is empty at Initial -> Initial Net Displ - Light Ship.
 * - Discharging: vessel is empty at Final -> Final Net Displ - Light Ship.
 */
export function computeSurveyConstant(
  initialNetDispl: number,
  finalNetDispl: number,
  lightShip: number,
  operation: SurveyOperation,
  mode: RoundingMode,
  decimals: RoundingDecimals
): number {
  const emptyNet = operation === 'discharging' ? finalNetDispl : initialNetDispl;
  return computeConstant(emptyNet, lightShip, mode, decimals);
}

/**
 * For Discharging Initial stage: Net Initial - Light Ship represents Cargo On Board + Constant
 * ("Cargo Going to be Discharged + Constant").
 */
export function computeDischargingCargoPlusConstant(
  initialNetDispl: number,
  lightShip: number,
  mode: RoundingMode,
  decimals: RoundingDecimals
): number {
  const rMode = mode === 'statement' ? 'round' : mode;
  return roundValue(initialNetDispl - lightShip, rMode, decimals);
}

export function computeCargoQuantity(
  initialNetDispl: number,
  finalNetDispl: number,
  operation: SurveyOperation,
  mode: RoundingMode,
  decimals: RoundingDecimals
): number {
  const rMode = mode === 'statement' ? 'round' : mode;
  const raw = operation === 'loading' ? finalNetDispl - initialNetDispl : initialNetDispl - finalNetDispl;
  return roundValue(raw, rMode, decimals);
}

export function evaluateDiscrepancy(
  surveyCargo: number,
  referenceQty: number,
  tolerancePercent = 0.3,
  mode: RoundingMode = 'statement',
  decimals: RoundingDecimals = 3
): DiscrepancyResult {
  if (!Number.isFinite(referenceQty) || referenceQty <= 0) {
    return {
      referenceQty: 0,
      surveyCargo,
      diffMt: 0,
      diffPercent: 0,
      absPercent: 0,
      withinTolerance: true,
      status: 'none'
    };
  }

  const rMode = mode === 'statement' ? 'round' : mode;
  const diffMt = roundValue(surveyCargo - referenceQty, rMode, decimals);
  const diffPercent = (diffMt / referenceQty) * 100;
  const absPercent = Math.abs(diffPercent);

  let status: DiscrepancyResult['status'] = 'ok';
  if (absPercent > tolerancePercent) {
    status = 'exceeded';
  } else if (absPercent > tolerancePercent * 0.7) {
    status = 'warning';
  }

  return {
    referenceQty,
    surveyCargo,
    diffMt,
    diffPercent,
    absPercent,
    withinTolerance: absPercent <= tolerancePercent,
    status
  };
}
