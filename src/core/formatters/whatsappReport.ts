import type { DiscrepancyResult, StageResult, SurveyProject } from '../../types/survey';
import { formatNum, formatSigned, toNumber } from '../calculations';

export type WhatsAppFormatMode = 'compact' | 'detailed';

export function buildWhatsAppReport(
  project: SurveyProject,
  initRes: StageResult | null,
  finalRes: StageResult | null,
  constant: number,
  cargo: number,
  blDisc: DiscrepancyResult,
  shoreDisc: DiscrepancyResult,
  mode: WhatsAppFormatMode = 'detailed'
): string {
  const { vessel, operation, roundDecimals: dec } = project;
  const vName = (vessel.vesselName || 'UNNAMED VESSEL').trim();
  const opLabel = operation === 'loading' ? 'LOADING' : 'DISCHARGING';
  const nowStr = new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

  const targetLine =
    toNumber(project.targetQty) > 0
      ? `• B/L Target Qty     : ${formatNum(toNumber(project.targetQty), dec)} MT (${formatSigned(blDisc.diffMt, dec)} MT / ${formatSigned(blDisc.diffPercent, 3)}%)\n`
      : '';

  const shoreLine =
    toNumber(project.shoreScaleQty) > 0
      ? `• Shore Scale Qty    : ${formatNum(toNumber(project.shoreScaleQty), dec)} MT (${formatSigned(shoreDisc.diffMt, dec)} MT / ${formatSigned(shoreDisc.diffPercent, 3)}%)\n`
      : '';

  if (mode === 'compact') {
    return [
      `🚢 *RINGKASAN DRAUGHT SURVEY (${opLabel})*`,
      `Vessel : *${vName}*`,
      vessel.reportNumber ? `Ref No : ${vessel.reportNumber}` : '',
      vessel.cargoKind ? `Cargo  : ${vessel.cargoKind}` : '',
      `Waktu  : ${nowStr}`,
      `--------------------------------`,
      initRes ? `• Net Initial  : ${formatNum(initRes.netDispl, dec)} MT (dMf ${formatNum(initRes.qMean, 4)} m)` : '',
      finalRes ? `• Net ${finalRes.label.padEnd(8)} : ${formatNum(finalRes.netDispl, dec)} MT (dMf ${formatNum(finalRes.qMean, 4)} m)` : '',
      `• Constant     : ${formatNum(constant, dec)} MT`,
      targetLine.trimEnd(),
      shoreLine.trimEnd(),
      `• *TOTAL CARGO : ${formatNum(cargo, dec)} MT*`
    ]
      .filter(Boolean)
      .join('\n');
  }

  const formatStageBlock = (idx: number, res: StageResult | null) => {
    if (!res) return '';
    return `*${idx}. SURVEY ${res.label.toUpperCase()}*
• Obs. Draft Fwd (P/S) : ${formatNum(res.dfp, 3)} / ${formatNum(res.dfs, 3)} m
• Obs. Draft Mid (P/S) : ${formatNum(res.dmp, 3)} / ${formatNum(res.dms, 3)} m
• Obs. Draft Aft (P/S) : ${formatNum(res.dap, 3)} / ${formatNum(res.das, 3)} m
• Mean F/M/A           : ${formatNum(res.df, 3)} / ${formatNum(res.dm, 3)} / ${formatNum(res.da, 3)} m
• Apparent Trim        : ${formatSigned(res.appTrim, 3)} m
• Corr. Draft dF / dA  : ${formatNum(res.dF, 3)} / ${formatNum(res.dA, 3)} m
• True Trim / Defl     : ${formatSigned(res.trueTrim, 3)} m | ${formatSigned(res.deflection, 3)} m
• Quarter Mean (dMf)   : *${formatNum(res.qMean, 6)} m*
• Displ. Tabel         : ${formatNum(res.displ, 3)} MT
• TPC / LCF / ΔMTC     : ${formatNum(res.tpc, 3)} / ${formatNum(res.lcfRaw, 3)} / ${formatNum(res.dMtc, 3)}
• 1st / 2nd Trim Corr  : ${formatSigned(res.firstTrimCorr, 3)} / ${formatSigned(res.secondTrimCorr, 3)} MT
• Displ. Corr. Trim    : ${formatNum(res.displTrim, 3)} MT
• Density (${formatNum(res.density, 4)}) Corr : ${formatSigned(res.densCorr, 3)} MT
• Displ. Corr. Density : ${formatNum(res.displDens, 3)} MT
• Liquids (BW:${formatNum(res.liquids.bw, 3)} | FW:${formatNum(res.liquids.fw, 3)} | FO:${formatNum(res.liquids.fo, 3)} | DO:${formatNum(res.liquids.do, 3)} | LO:${formatNum(res.liquids.lo, 3)} | Oth:${formatNum(res.liquids.others, 3)})
• Total Consumables    : -${formatNum(res.totalLiquids, dec)} MT
• *NET DISPLACEMENT    : ${formatNum(res.netDispl, dec)} MT*`;
  };

  return `📋 *DETAILED DRAUGHT SURVEY REPORT (${opLabel})*
Vessel : *${vName}*
${vessel.reportNumber ? `Ref No : ${vessel.reportNumber}\n` : ''}${vessel.cargoKind ? `Cargo  : ${vessel.cargoKind}\n` : ''}LPP / LBM : ${formatNum(vessel.lpp, 3)} m / ${formatNum(initRes?.effectiveLbm ?? vessel.lbm, 3)} m
Light Ship : ${formatNum(vessel.lightShip, dec)} MT
Waktu : ${nowStr}
================================

${formatStageBlock(1, initRes)}

${formatStageBlock(2, finalRes)}

================================
*RINGKASAN HASIL AKHIR*
• Net Displ. Initial   : ${formatNum(initRes?.netDispl ?? 0, dec)} MT
• Net Displ. Final     : ${formatNum(finalRes?.netDispl ?? 0, dec)} MT
• Constant Kapal       : ${formatNum(constant, dec)} MT
${targetLine}${shoreLine}• *TOTAL CARGO         : ${formatNum(cargo, dec)} MT*`;
}
