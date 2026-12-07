import type {
  HydroRow,
  RoundingDecimals,
  RoundingMode,
  StageInput,
  StageResult,
  SummaryLiquids,
  VesselParticulars
} from '../../types/survey';
import { interpolateHydro } from './hydrostatic';
import { roundValue, toNumber } from './rounding';
import { aggregateTanksByCategory, sumLiquids } from './tankSounding';

/**
 * Compute full naval-architectural draught survey stage result.
 *
 * Formulas aligned with standard Draught Survey practice and verified against
 * Draft Survey_MV. IRIS TRIUMPH.xlsx:
 * 1. LBM = LBP - (dF + dA) when auto, or manual LBM.
 * 2. Perpendicular corrections:
 *    - corrFp = -(dF * appTrim) / LBM
 *    - corrMid = -(dam * appTrim) / LBM
 *    - corrAp = +(dA * appTrim) / LBM
 * 3. Quarter Mean Draft: dMf = dM + 0.75 * (dmCorr - dM) = (dF + 6*dmCorr + dA) / 8.
 * 4. 1st Trim Corr:
 *    - If LCF convention is (-) Fwd / (+) Aft ('aft_pos'): FTC = (TrueTrim * TPC * LCF * 100) / LBP
 *    - If LCF convention is (+) Fwd / (-) Aft ('fwd_pos'): FTC = -(TrueTrim * TPC * LCF * 100) / LBP
 * 5. 2nd Trim Corr: STC = (TrueTrim^2 * (MTC(+0.5) - MTC(-0.5)) * 50) / LBP.
 * 6. Density Corr: DisplTrim * ((ObsDens - StdDens) / StdDens).
 */
export function calculateStageResult(
  stage: StageInput,
  vessel: VesselParticulars,
  hydroRows: HydroRow[],
  roundMode: RoundingMode,
  roundDecimals: RoundingDecimals
): StageResult {
  const isStatement = roundMode === 'statement';
  const stepRound = (v: number, dec = 3) => (isStatement ? roundValue(v, 'round', dec) : v);

  const lpp = toNumber(vessel.lpp);
  const distFp = toNumber(vessel.distFp);
  const distAp = toNumber(vessel.distAp);
  const dam = toNumber(vessel.dam);
  const effectiveLbm = vessel.lbmAuto
    ? Math.max(0, lpp - (distFp + distAp))
    : toNumber(vessel.lbm) || lpp;
  const stdDens = toNumber(vessel.standardDensity, 1.025) || 1.025;

  const dfp = toNumber(stage.dfp);
  const dfs = toNumber(stage.dfs);
  const dmp = toNumber(stage.dmp);
  const dms = toNumber(stage.dms);
  const dap = toNumber(stage.dap);
  const das = toNumber(stage.das);
  const density = toNumber(stage.density, stdDens) || stdDens;

  // 1. Observed Means & Apparent Trim (+ = by stern)
  const df = stepRound((dfp + dfs) / 2, 3);
  const dm = stepRound((dmp + dms) / 2, 3);
  const da = stepRound((dap + das) / 2, 3);
  const appTrim = stepRound(da - df, 3);

  // 2. Perpendicular Corrections & True Trim
  const corrFp = stepRound(effectiveLbm > 0 ? -(distFp * appTrim) / effectiveLbm : 0, 3);
  const corrMid = stepRound(effectiveLbm > 0 ? -(dam * appTrim) / effectiveLbm : 0, 3);
  const corrAp = stepRound(effectiveLbm > 0 ? (distAp * appTrim) / effectiveLbm : 0, 3);

  const dF = stepRound(df + corrFp, 3);
  const dmCorr = stepRound(dm + corrMid, 3);
  const dA = stepRound(da + corrAp, 3);
  const trueTrim = stepRound(dA - dF, 3);

  // 3. Mean Drafts, Deflection & Quarter Mean (dMf)
  // Keep AMD & deflection unrounded to 3dp during Quarter Mean derivation (matches Excel W11/W12/W13)
  const dM = stepRound((dF + dA) / 2, 6);
  const mom = stepRound((dM + dmCorr) / 2, 6);
  const deflection = stepRound(dmCorr - dM, 6);
  const qMean = stepRound(dM + 0.75 * deflection, 6);

  // 4. Hydrostatic Table Interpolation at dMf and dMf ± 0.50 m
  const hydroMain = interpolateHydro(hydroRows, qMean) ?? {
    draft: qMean,
    displ: 0,
    tpc: 0,
    mtc: 0,
    lcf: 0,
    outOfRange: true,
    missingBracket: true
  };
  const hydroMtc1 = interpolateHydro(hydroRows, qMean + 0.5) ?? {
    draft: qMean + 0.5,
    displ: 0,
    tpc: 0,
    mtc: 0,
    lcf: 0,
    outOfRange: true,
    missingBracket: true
  };
  const hydroMtc2 = interpolateHydro(hydroRows, qMean - 0.5) ?? {
    draft: qMean - 0.5,
    displ: 0,
    tpc: 0,
    mtc: 0,
    lcf: 0,
    outOfRange: true,
    missingBracket: true
  };

  const displ = stepRound(hydroMain.displ, 3);
  const tpc = stepRound(hydroMain.tpc, 3);
  const lcfRaw = stepRound(hydroMain.lcf, 3);
  const mtc1 = stepRound(hydroMtc1.mtc, 3);
  const mtc2 = stepRound(hydroMtc2.mtc, 3);
  const dMtc = stepRound(mtc1 - mtc2, 3);

  // 5. 1st & 2nd Trim Corrections
  const lcfSignFactor = vessel.lcfConvention === 'aft_pos' ? 1 : -1;
  const firstTrimCorr = stepRound(
    lpp > 0 ? (lcfSignFactor * trueTrim * tpc * lcfRaw * 100) / lpp : 0,
    3
  );
  const secondTrimCorr = stepRound(
    lpp > 0 ? (trueTrim * trueTrim * dMtc * 50) / lpp : 0,
    3
  );
  const displTrim = stepRound(displ + firstTrimCorr + secondTrimCorr, 3);

  // 6. Density Correction
  const densCorr = stepRound(displTrim * ((density - stdDens) / stdDens), 3);
  const displDens = stepRound(displTrim + densCorr, 3);

  // 7. Deductibles & Net Displacement
  const rawLiquids: SummaryLiquids =
    stage.deductibleMode === 'detailed'
      ? aggregateTanksByCategory(stage.tanks)
      : {
          bw: toNumber(stage.summaryLiquids.bw),
          fw: toNumber(stage.summaryLiquids.fw),
          fo: toNumber(stage.summaryLiquids.fo),
          do: toNumber(stage.summaryLiquids.do),
          lo: toNumber(stage.summaryLiquids.lo),
          others: toNumber(stage.summaryLiquids.others)
        };

  const finalRoundMode = isStatement ? 'round' : roundMode;
  const liquids: SummaryLiquids = {
    bw: roundValue(rawLiquids.bw, finalRoundMode, 3),
    fw: roundValue(rawLiquids.fw, finalRoundMode, 3),
    fo: roundValue(rawLiquids.fo, finalRoundMode, 3),
    do: roundValue(rawLiquids.do, finalRoundMode, 3),
    lo: roundValue(rawLiquids.lo, finalRoundMode, 3),
    others: roundValue(rawLiquids.others, finalRoundMode, 3)
  };

  const totalLiquids = roundValue(sumLiquids(liquids), finalRoundMode, roundDecimals);
  const netDispl = roundValue(displDens - totalLiquids, finalRoundMode, roundDecimals);

  return {
    id: stage.id,
    kind: stage.kind,
    label: stage.label,
    dfp,
    dfs,
    dmp,
    dms,
    dap,
    das,
    density,
    effectiveLbm,
    df,
    dm,
    da,
    appTrim,
    corrFp,
    corrMid,
    corrAp,
    dF,
    dmCorr,
    dA,
    trueTrim,
    dM,
    mom,
    deflection,
    qMean,
    displ,
    tpc,
    lcfRaw,
    mtc1,
    mtc2,
    dMtc,
    hydroMain,
    hydroMtc1,
    hydroMtc2,
    firstTrimCorr,
    secondTrimCorr,
    displTrim,
    densCorr,
    displDens,
    liquids,
    totalLiquids,
    netDispl,
    outOfRange: hydroMain.outOfRange || hydroMtc1.outOfRange || hydroMtc2.outOfRange,
    roundDec: roundDecimals
  };
}
