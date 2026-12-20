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
 * Formulas aligned with standard UNECE Draught Survey Code and verified against
 * Draft Survey_MV. IRIS TRIUMPH.xlsx:
 * 1. LBM = LBP - (dF + dA) when auto, or manual LBM.
 * 2. Perpendicular corrections:
 *    - corrFp = -(dF * appTrim) / LBM
 *    - corrMid = -(dam * appTrim) / LBM
 *    - corrAp = +(dA * appTrim) / LBM
 * 3. Quarter Mean Draft:
 *    - qMeanRaw = dM + 0.75 * (dmCorr - dM) = (dF + 6*dmCorr + dA) / 8.
 *    - qMean = max(0, qMeanRaw - keelThickness) (for moulded hydrostatic tables).
 * 4. 1st Trim Corr (always converted to aft-positive LCF from Midship):
 *    - 'aft_pos': lcfEff = +lcfRaw
 *    - 'fwd_pos': lcfEff = -lcfRaw
 *    - 'from_ap': lcfEff = (LBP / 2) - lcfRaw
 *    - 'from_fp': lcfEff = lcfRaw - (LBP / 2)
 *    - FTC = (TrueTrim * TPC * lcfEff * 100) / LBP
 * 5. 2nd Trim Corr:
 *    - STC = (TrueTrim^2 * dMtcPerMeter * 50) / LBP
 *    - Normal: dMtc = MTC(dMf + 0.50) - MTC(dMf - 0.50) (span = 1.00 m).
 *    - Boundary fallback when one of dMf ± 0.50 exits table range: slope-normalized over actual span.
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
  const keelThickness = Math.max(0, toNumber(vessel.keelThickness, 0));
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

  // 1. Observed Means, List/Heel & Apparent Trim (+ = by stern)
  const listFwd = roundValue(dfp - dfs, 'round', 3);
  const listMid = roundValue(dmp - dms, 'round', 3);
  const listAft = roundValue(dap - das, 'round', 3);
  const maxList = roundValue(
    Math.max(Math.abs(listFwd), Math.abs(listMid), Math.abs(listAft)),
    'round',
    3
  );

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

  // 3. Mean Drafts, Deflection & Quarter Mean (dMf) + Keel Plate Thickness correction
  // Keep AMD & deflection unrounded to 3dp during Quarter Mean derivation (matches Excel W11/W12/W13)
  const dM = stepRound((dF + dA) / 2, 6);
  const mom = stepRound((dM + dmCorr) / 2, 6);
  const deflection = stepRound(dmCorr - dM, 6);
  const qMeanRaw = stepRound(dM + 0.75 * deflection, 6);
  const qMean = stepRound(Math.max(0, qMeanRaw - keelThickness), 6);

  // 4. Hydrostatic Table Interpolation at dMf and dMf ± 0.50 m
  const hydroMain = interpolateHydro(hydroRows, qMean, 'full') ?? {
    draft: qMean,
    displ: 0,
    tpc: 0,
    mtc: 0,
    lcf: 0,
    outOfRange: true,
    missingBracket: true
  };
  const hydroMtc1 = interpolateHydro(hydroRows, qMean + 0.5, 'mtc') ?? {
    draft: qMean + 0.5,
    displ: 0,
    tpc: 0,
    mtc: 0,
    lcf: 0,
    outOfRange: true,
    missingBracket: true
  };
  const hydroMtc2 = interpolateHydro(hydroRows, qMean - 0.5, 'mtc') ?? {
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

  // Compute ΔMTC per 1.00 m change in draft.
  // If one side (dMf + 0.50 or dMf - 0.50) falls outside table bounds while dMf itself is valid,
  // normalize by the actual available draft span instead of silently undercounting ΔMTC.
  const mtcOutOfRange = hydroMtc1.outOfRange || hydroMtc2.outOfRange;
  let mtcSpanUsed = 1.0;
  let dMtcRaw = mtc1 - mtc2;

  const mtcRows = hydroRows.filter((r) => r.mtc > 0);
  const mtcSource = mtcRows.length >= 2 ? mtcRows : hydroRows;

  if (mtcOutOfRange && !hydroMain.outOfRange && mtcSource.length >= 2) {
    const minDraft = mtcSource[0].draft;
    const maxDraft = mtcSource[mtcSource.length - 1].draft;
    const effUpperDraft = hydroMtc1.outOfRange ? maxDraft : qMean + 0.5;
    const effLowerDraft = hydroMtc2.outOfRange ? minDraft : qMean - 0.5;
    const actualSpan = effUpperDraft - effLowerDraft;
    if (actualSpan > 0.05) {
      mtcSpanUsed = roundValue(actualSpan, 'round', 3);
      dMtcRaw = (hydroMtc1.mtc - hydroMtc2.mtc) / actualSpan;
    }
  }
  const dMtc = stepRound(dMtcRaw, 3);

  // 5. LCF Effective (always signed Aft-Positive from Midship) & Anomaly Guard
  let lcfEffectiveRaw: number;
  let lcfWarning: string | null = null;
  if (vessel.lcfConvention === 'aft_pos') {
    lcfEffectiveRaw = lcfRaw;
  } else if (vessel.lcfConvention === 'fwd_pos') {
    lcfEffectiveRaw = -lcfRaw;
  } else if (vessel.lcfConvention === 'from_ap') {
    lcfEffectiveRaw = lpp > 0 ? lpp / 2 - lcfRaw : 0;
  } else {
    // 'from_fp'
    lcfEffectiveRaw = lpp > 0 ? lcfRaw - lpp / 2 : 0;
  }
  const lcfEffective = stepRound(lcfEffectiveRaw, 3);

  if (lpp > 0 && !hydroMain.outOfRange && hydroRows.length > 0) {
    const isMidshipConv = vessel.lcfConvention === 'aft_pos' || vessel.lcfConvention === 'fwd_pos';
    if (isMidshipConv && Math.abs(lcfRaw) > lpp * 0.25) {
      lcfWarning = `Nilai LCF (${lcfRaw.toFixed(2)} m) sangat besar untuk acuan Midship (>25% LPP). Kemungkinan tabel menggunakan LCF dari AP atau FP — ubah Konvensi LCF di Data Kapal.`;
    } else if (!isMidshipConv && (lcfRaw < lpp * 0.25 || lcfRaw > lpp * 0.75)) {
      lcfWarning = `Nilai LCF (${lcfRaw.toFixed(2)} m) di luar rentang wajar AP/FP (${(lpp * 0.25).toFixed(1)}–${(lpp * 0.75).toFixed(1)} m). Kemungkinan tabel memakai acuan Midship.`;
    }
  }

  // 6. 1st & 2nd Trim Corrections
  const firstTrimCorr = stepRound(
    lpp > 0 ? (trueTrim * tpc * lcfEffective * 100) / lpp : 0,
    3
  );
  const secondTrimCorr = stepRound(
    lpp > 0 ? (trueTrim * trueTrim * dMtc * 50) / lpp : 0,
    3
  );
  const displTrim = stepRound(displ + firstTrimCorr + secondTrimCorr, 3);

  // 7. Density Correction
  const densCorr = stepRound(displTrim * ((density - stdDens) / stdDens), 3);
  const displDens = stepRound(displTrim + densCorr, 3);

  // 8. Deductibles & Net Displacement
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
    bw: roundValue(rawLiquids.bw, 'round', 3),
    fw: roundValue(rawLiquids.fw, 'round', 3),
    fo: roundValue(rawLiquids.fo, 'round', 3),
    do: roundValue(rawLiquids.do, 'round', 3),
    lo: roundValue(rawLiquids.lo, 'round', 3),
    others: roundValue(rawLiquids.others, 'round', 3)
  };

  // In 'statement' mode, follow Excel step-by-step display precision;
  // in 'round'/'ceil'/'floor' modes, round once from unrounded sums to avoid double-rounding bias.
  const rawTotalLiquids = isStatement ? sumLiquids(liquids) : sumLiquids(rawLiquids);
  const totalLiquids = roundValue(rawTotalLiquids, finalRoundMode, roundDecimals);
  const netDispl = roundValue(
    (isStatement ? displDens - totalLiquids : displDens - rawTotalLiquids),
    finalRoundMode,
    roundDecimals
  );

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
    keelThickness,
    qMeanRaw,
    qMean,
    listFwd,
    listMid,
    listAft,
    maxList,
    displ,
    tpc,
    lcfRaw,
    lcfEffective,
    lcfWarning,
    mtc1,
    mtc2,
    dMtc,
    mtcSpanUsed,
    mtcOutOfRange,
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
    outOfRange: hydroMain.outOfRange || mtcOutOfRange,
    roundDec: roundDecimals
  };
}
