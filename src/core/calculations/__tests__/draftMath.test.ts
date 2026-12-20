import { describe, expect, it } from 'vitest';
import {
  aggregateTanksByCategory,
  calculateStageResult,
  computeCargoQuantity,
  computeConstant,
  computeDischargingCargoPlusConstant,
  computeSurveyConstant,
  detectHydroAnomalies,
  estimateTargetDraft,
  evaluateDiscrepancy,
  formatNum,
  formatSigned,
  getCorrectedSounding,
  getSuggestedDraftBracket,
  hasTankSummaryMismatch,
  interpolateHydro,
  pairTanksByIdentity,
  parseHydroFieldNumber,
  parseHydroTable,
  roundValue,
  sumLiquids,
  upsertHydroRowsInText
} from '../index';
import {
  createDefaultDocumentOverrides,
  createIrisTriumphExcelProject,
  createSplendorDemoProject,
  mergeDocumentOverrides,
  syncChiefOfficerAcrossDocuments,
  syncOperationAcrossDocuments,
  syncSurveyorAcrossDocuments
} from '../../presets/demoVessels';
import {
  sanitizeSignatureDataUrl,
  validateAndSanitizeProjectJson
} from '../../validation/projectValidator';

describe('Draught Survey Calculation Engine', () => {
  it('parses DEFAULT_HYDRO_TEXT with 801 rows and no anomalies after fix', () => {
    const project = createIrisTriumphExcelProject();
    const rows = parseHydroTable(project.hydroRaw);
    expect(rows).toHaveLength(801);
    expect(rows[0].draft).toBe(2.0);
    expect(rows[rows.length - 1].draft).toBe(10.0);
    const anomalies = detectHydroAnomalies(rows);
    expect(anomalies).toHaveLength(0);
  });

  it('detects sudden TPC drop anomaly in hydrostatic table', () => {
    const sample = `
9.52 18894.95 193.63 22.14 3.92
9.53 18917.10 193.72 22.14 3.92
9.54 18939.26 193.81 21.14 3.92
9.55 18961.41 193.90 22.15 3.92`;
    const rows = parseHydroTable(sample);
    const anomalies = detectHydroAnomalies(rows);
    expect(anomalies.length).toBeGreaterThanOrEqual(1);
    expect(anomalies[0].field).toBe('tpc');
    expect(anomalies[0].draft).toBe(9.54);
  });

  it('matches MV. IRIS TRIUMPH Excel Initial & Final values exactly', () => {
    const project = createIrisTriumphExcelProject();
    const rows = parseHydroTable(project.hydroRaw);

    const initRes = calculateStageResult(
      project.stages[0],
      project.vessel,
      rows,
      project.roundingMode,
      project.roundDecimals
    );
    const finalRes = calculateStageResult(
      project.stages[1],
      project.vessel,
      rows,
      project.roundingMode,
      project.roundDecimals
    );

    expect(initRes.effectiveLbm).toBeCloseTo(111.2, 3);
    expect(initRes.dF).toBeCloseTo(2.744, 3);
    expect(initRes.dA).toBeCloseTo(5.377, 3);
    expect(initRes.trueTrim).toBeCloseTo(2.633, 3);
    expect(initRes.qMean).toBeCloseTo(4.022625, 6);
    expect(initRes.displ).toBeCloseTo(7390.648, 3);
    expect(initRes.firstTrimCorr).toBeCloseTo(-98.046, 3);
    expect(initRes.secondTrimCorr).toBeCloseTo(21.871, 3);
    expect(initRes.displTrim).toBeCloseTo(7314.473, 3);
    expect(initRes.densCorr).toBeCloseTo(-64.225, 3);
    expect(initRes.displDens).toBeCloseTo(7250.248, 3);
    expect(initRes.totalLiquids).toBeCloseTo(2727.17, 3);
    expect(initRes.netDispl).toBeCloseTo(4523.078, 3);

    const constant = computeConstant(initRes.netDispl, project.vessel.lightShip, 'statement', 3);
    expect(constant).toBeCloseTo(178.578, 3);

    expect(finalRes.dF).toBeCloseTo(5.79, 3);
    expect(finalRes.dA).toBeCloseTo(6.955, 3);
    expect(finalRes.trueTrim).toBeCloseTo(1.165, 3);
    expect(finalRes.qMean).toBeCloseTo(6.284375, 6);
    expect(finalRes.displ).toBeCloseTo(11934.809, 3);
    expect(finalRes.firstTrimCorr).toBeCloseTo(2.395, 3);
    expect(finalRes.secondTrimCorr).toBeCloseTo(8.618, 3);
    expect(finalRes.displTrim).toBeCloseTo(11945.822, 3);
    expect(finalRes.densCorr).toBeCloseTo(-69.927, 3);
    expect(finalRes.displDens).toBeCloseTo(11875.895, 3);
    expect(finalRes.totalLiquids).toBeCloseTo(2506.268, 3);
    expect(finalRes.netDispl).toBeCloseTo(9369.627, 3);

    const cargo = computeCargoQuantity(initRes.netDispl, finalRes.netDispl, 'loading', 'statement', 3);
    expect(cargo).toBeCloseTo(4846.549, 3);
  });

  it('matches MV. SPLENDOR TAICHUNG V-1 demo dataset & tank sounding aggregation', () => {
    const project = createSplendorDemoProject();
    const rows = parseHydroTable(project.hydroRaw);

    const initRes = calculateStageResult(project.stages[0], project.vessel, rows, 'statement', 3);
    const finalRes = calculateStageResult(project.stages[1], project.vessel, rows, 'statement', 3);

    expect(initRes.netDispl).toBeCloseTo(4523.078, 3);
    expect(finalRes.qMean).toBeCloseTo(9.006, 3);
    expect(finalRes.netDispl).toBeCloseTo(15123.078, 3);

    const cargo = computeCargoQuantity(initRes.netDispl, finalRes.netDispl, 'loading', 'statement', 3);
    expect(cargo).toBeCloseTo(10600.0, 3);

    const initTankSum = sumLiquids(aggregateTanksByCategory(project.stages[0].tanks));
    const finTankSum = sumLiquids(aggregateTanksByCategory(project.stages[1].tanks));
    expect(initTankSum).toBeCloseTo(2727.17, 3);
    expect(finTankSum).toBeCloseTo(2542.329, 3);
  });

  it('applies trim-proportional midship mark correction (dam) and negative distFp', () => {
    const project = createSplendorDemoProject();
    project.vessel.dam = 0.5;
    project.vessel.distFp = -1.0;
    const rows = parseHydroTable(project.hydroRaw);
    const res = calculateStageResult(project.stages[0], project.vessel, rows, 'statement', 3);
    // effectiveLbm = 119.5 - (-1.0 + 6.2) = 114.3
    expect(res.effectiveLbm).toBeCloseTo(114.3, 3);
    // corrFp = -(-1.0 * 2.45) / 114.3 = +0.021
    expect(res.corrFp).toBeCloseTo(0.021, 3);
    // corrMid = -(0.5 * 2.45) / 114.3 = -0.011
    expect(res.corrMid).toBeCloseTo(-0.011, 3);
  });

  it('evaluates loading vs discharging, discrepancy tolerance, and document migration', () => {
    const loadingCargo = computeCargoQuantity(4000, 12600.002, 'loading', 'statement', 3);
    expect(loadingCargo).toBe(8600.002);

    const dischargingCargo = computeCargoQuantity(12600.002, 4000, 'discharging', 'statement', 3);
    expect(dischargingCargo).toBe(8600.002);

    const okDisc = evaluateDiscrepancy(8600.002, 8600, 0.3, 'statement', 3);
    expect(okDisc.withinTolerance).toBe(true);
    expect(okDisc.status).toBe('ok');

    const badDisc = evaluateDiscrepancy(8550, 8600, 0.3, 'statement', 3);
    expect(badDisc.withinTolerance).toBe(false);
    expect(badDisc.status).toBe('exceeded');

    const migrated = mergeDocumentOverrides(undefined, 'loading', 'REF-01');
    expect(migrated.showStamp).toBe(true);
    expect(migrated.assignmentLetter.letterNo).toBe('ST/REF-01');
    expect(migrated.assignmentLetter.title).toBe('LETTER OF ASSIGNMENT');
    expect(migrated.assignmentLetter.assignorName).toBe('M. BURHANUDIN');
    expect(migrated.timeLog.surveyorName).toBe('M. BURHANUDIN');
    expect(migrated.draftStatement.chiefOfficerName).toBe('ZARRAGA FRANCISCO SUMAGUE');

    const upgradedOld = mergeDocumentOverrides(
      {
        assignmentLetter: {
          title: 'SURAT TUGAS',
          letterNo: 'ST/OLD',
          date: '2026-12-01',
          assignorName: 'OPERATIONAL MANAGER',
          assignorTitle: 'Operational / Branch Manager',
          assigneeName: 'M. BURHANUDIN',
          assigneePosition: 'Attending Marine Surveyor',
          openingText: 'old',
          assignmentScope: 'old',
          closingText: 'old'
        }
      },
      'loading',
      'REF-01'
    );
    expect(upgradedOld.assignmentLetter.assignorName).toBe('M. BURHANUDIN');
    expect(upgradedOld.assignmentLetter.title).toBe('LETTER OF ASSIGNMENT');
  });

  it('flags outOfRange when draft is outside hydrostatic table', () => {
    const project = createSplendorDemoProject();
    const rows = parseHydroTable(project.hydroRaw);
    const below = interpolateHydro(rows, 1.5);
    const above = interpolateHydro(rows, 10.5);
    expect(below?.outOfRange).toBe(true);
    expect(above?.outOfRange).toBe(true);
  });

  it('parses Indonesian comma/dot sparse hydrostatic rows in any order and matches Excel interpolation', () => {
    // Deliberately unordered sparse rows (Draft | Displ | MTC | TPC | LCF)
    const sparseRaw = `
4,56 9834,96 162,22 23,16 -3,09
4,57 9858,15 162,31 23,17 -3,08
3,56 7539,27 153,84 22,69 -3,62
3,57 7561,99 153,92 22,69 -3,62
4,07 8.704,19 158,07 22,93 -3,37
4,06 8.681,23 157,99 22,93 -3,39`;

    const rows = parseHydroTable(sparseRaw);
    expect(rows).toHaveLength(6);
    expect(rows[0].draft).toBe(3.56);
    expect(rows[2].displ).toBeCloseTo(8681.23, 2);
    expect(rows[2].mtc).toBeCloseTo(157.99, 2);
    expect(rows[2].tpc).toBeCloseTo(22.93, 2);
    expect(rows[5].draft).toBe(4.57);

    // Sparse gaps (3.57 -> 4.06 -> 4.56) must NOT trigger false TPC/MTC jump anomalies
    const anomalies = detectHydroAnomalies(rows);
    expect(anomalies).toHaveLength(0);

    // Interpolate at Quarter Mean 4.061625 and MTC1/MTC2 (±0.50 m)
    const bracket = getSuggestedDraftBracket(4.061625);
    expect(bracket).toEqual({ low: 4.06, high: 4.07 });

    const main = interpolateHydro(rows, 4.061625);
    const mtc1 = interpolateHydro(rows, 4.561625);
    const mtc2 = interpolateHydro(rows, 3.561625);

    expect(main?.missingBracket).toBe(false);
    expect(main?.displ).toBeCloseTo(8684.961, 3);
    expect(main?.lcf).toBeCloseTo(-3.387, 3);
    expect(mtc1?.missingBracket).toBe(false);
    expect(mtc1?.mtc).toBeCloseTo(162.235, 3);
    expect(mtc2?.missingBracket).toBe(false);
    expect(mtc2?.mtc).toBeCloseTo(153.853, 3);

    // If middle bracket (4.06-4.07) is missing, missingBracket should warn true
    const withoutMain = rows.filter((r) => r.draft < 4.0 || r.draft > 4.1);
    const missingMain = interpolateHydro(withoutMain, 4.061625);
    expect(missingMain?.missingBracket).toBe(true);

    // Upsert merges & sorts back cleanly in Draft | Displ | MTC | TPC | LCF format
    const updatedRaw = upsertHydroRowsInText('3,56 7539,27 153,84 22,69 -3,62', [
      { draft: 4.06, displ: 8681.23, mtc: 157.99, tpc: 22.93, lcf: -3.39 }
    ]);
    const reparsed = parseHydroTable(updatedRaw);
    expect(reparsed).toHaveLength(2);
    expect(reparsed[1].mtc).toBeCloseTo(157.99, 2);
    expect(reparsed[1].tpc).toBeCloseTo(22.93, 2);
  });

  it('syncs vessel Chief Officer name across all signed documents without altering surveyor', () => {
    const docs = createDefaultDocumentOverrides('loading', 'REF-02', 'M. BURHANUDIN', 'OLD OFFICER');
    const synced = syncChiefOfficerAcrossDocuments(docs, 'BUDI SANTOSO');
    expect(synced.timeLog.chiefOfficerName).toBe('BUDI SANTOSO');
    expect(synced.tankSounding.chiefOfficerName).toBe('BUDI SANTOSO');
    expect(synced.certificate.chiefOfficerName).toBe('BUDI SANTOSO');
    expect(synced.draftStatement.chiefOfficerName).toBe('BUDI SANTOSO');
    expect(synced.discrepancy.chiefOfficerName).toBe('BUDI SANTOSO');
    expect(synced.draftStatement.surveyorName).toBe('M. BURHANUDIN');
  });

  it('computes operation-aware Constant correctly for Loading vs Discharging', () => {
    // Loading: empty at Initial (4523.078), loaded at Final (15123.078), LightShip 4344.500
    const loadingConst = computeSurveyConstant(4523.078, 15123.078, 4344.5, 'loading', 'statement', 3);
    expect(loadingConst).toBeCloseTo(178.578, 3);

    // Discharging: loaded at Initial (15123.078), empty at Final (4523.078), LightShip 4344.500
    const dischargingConst = computeSurveyConstant(15123.078, 4523.078, 4344.5, 'discharging', 'statement', 3);
    expect(dischargingConst).toBeCloseTo(178.578, 3);

    // Discharging Initial: Cargo + Constant = Initial Net - Light Ship
    const cargoPlusConst = computeDischargingCargoPlusConstant(15123.078, 4344.5, 'statement', 3);
    expect(cargoPlusConst).toBeCloseTo(10778.578, 3);
  });

  it('parses Indonesian 3-decimal & US thousands hydrostatic tables accurately', () => {
    const id3dpWithDotThousands = `
4,020 7.385,500 142,890 19,600 -2,270
4,030 7.405,110 142,970 19,610 -2,270`;
    const rowsId1 = parseHydroTable(id3dpWithDotThousands);
    expect(rowsId1).toHaveLength(2);
    expect(rowsId1[0].draft).toBeCloseTo(4.02, 3);
    expect(rowsId1[0].displ).toBeCloseTo(7385.5, 3);
    expect(rowsId1[0].mtc).toBeCloseTo(142.89, 3);
    expect(rowsId1[0].tpc).toBeCloseTo(19.6, 3);
    expect(rowsId1[0].lcf).toBeCloseTo(-2.27, 3);

    const id3dpNoDot = `
4,020 7385,500 142,890 19,600 -2,270
4,025 7395,305 142,930 19,605 -2,275`;
    const rowsId2 = parseHydroTable(id3dpNoDot);
    expect(rowsId2).toHaveLength(2);
    expect(rowsId2[1].draft).toBeCloseTo(4.025, 3);
    expect(rowsId2[1].displ).toBeCloseTo(7395.305, 3);
    expect(rowsId2[1].tpc).toBeCloseTo(19.605, 3);
    expect(rowsId2[1].lcf).toBeCloseTo(-2.275, 3);

    const usThousands = `
4.02 11,925 169.10 20.64 0.11
4.03 11,946 169.27 20.65 0.13`;
    const rowsUs = parseHydroTable(usThousands);
    expect(rowsUs).toHaveLength(2);
    expect(rowsUs[0].displ).toBe(11925);
    expect(rowsUs[1].displ).toBe(11946);

    // Single-field parser handles US displacement thousands vs Indonesian decimals
    expect(parseHydroFieldNumber('11,925', 'displ')).toBe(11925);
    expect(parseHydroFieldNumber('7.385,500', 'displ')).toBeCloseTo(7385.5, 3);
    expect(parseHydroFieldNumber('7385,500', 'displ')).toBeCloseTo(7385.5, 3);
    expect(parseHydroFieldNumber('4,020', 'draft')).toBeCloseTo(4.02, 3);
    expect(parseHydroFieldNumber('-2,275', 'lcf')).toBeCloseTo(-2.275, 3);
  });

  it('preserves 3-decimal precision and merges partial MTC upserts without wiping Displ/TPC/LCF', () => {
    const initialRaw = `
4.020 7385.505 142.890 19.603 -2.275
4.030 7405.115 142.970 19.612 -2.271`;

    // Upsert partial MTC-only update on existing draft 4.020 and brand new MTC row at 4.520
    const updated = upsertHydroRowsInText(initialRaw, [
      { draft: 4.02, mtc: 143.125 },
      { draft: 4.52, mtc: 147.885 }
    ]);

    const reparsed = parseHydroTable(updated);
    expect(reparsed).toHaveLength(3);
    // Existing row kept its 3-decimal Displ, TPC, LCF while updating MTC!
    expect(reparsed[0].displ).toBeCloseTo(7385.505, 3);
    expect(reparsed[0].tpc).toBeCloseTo(19.603, 3);
    expect(reparsed[0].lcf).toBeCloseTo(-2.275, 3);
    expect(reparsed[0].mtc).toBeCloseTo(143.125, 3);
    // Row 2 kept 3rd decimals intact
    expect(reparsed[1].displ).toBeCloseTo(7405.115, 3);
    expect(reparsed[1].tpc).toBeCloseTo(19.612, 3);
    // New MTC-only row stored without poisoning 'full' interpolation
    expect(reparsed[2].draft).toBeCloseTo(4.52, 3);
    expect(reparsed[2].mtc).toBeCloseTo(147.885, 3);
    expect(detectHydroAnomalies(reparsed)).toHaveLength(0);

    // Main interpolation ignores MTC-only row (displ === 0)
    const mainInterp = interpolateHydro(reparsed, 4.025, 'full');
    expect(mainInterp?.displ).toBeCloseTo(7395.31, 2);
  });

  it('supports LCF from AP, LCF from FP, fwd_pos, Trim by Head, and flags LCF convention mismatch', () => {
    const project = createIrisTriumphExcelProject();
    // Test Excel Input Initial row 44 convention: LBP = 217 -> LBP/2 = 108.5; LCF_ap = 113.7 -> lcfEff = 108.5 - 113.7 = -5.2 (Forward)
    project.vessel.lpp = 217;
    project.vessel.distFp = 0;
    project.vessel.distAp = 0;
    project.vessel.lbmAuto = true;
    project.vessel.lcfConvention = 'from_ap';

    const customRows = parseHydroTable(`
4.50 15000.00 200.00 30.00 113.70
5.00 16500.00 205.00 30.00 113.70
5.50 18000.00 210.00 30.00 113.70`);

    const stage = {
      ...project.stages[0],
      dfp: 4.5,
      dfs: 4.5,
      dmp: 5.0,
      dms: 5.0,
      dap: 5.5,
      das: 5.5,
      density: 1.025
    };

    const resAp = calculateStageResult(stage, project.vessel, customRows, 'statement', 3);
    expect(resAp.lcfRaw).toBeCloseTo(113.7, 3);
    expect(resAp.lcfEffective).toBeCloseTo(-5.2, 3);
    expect(resAp.lcfWarning).toBeNull();
    // FTC = (1.0 * 30 * -5.2 * 100) / 217 = -71.889
    expect(resAp.firstTrimCorr).toBeCloseTo(-71.889, 3);

    // Same LCF from FP: LCF_fp = 217 - 113.7 = 103.3 -> lcfEff = 103.3 - 108.5 = -5.2
    const rowsFp = parseHydroTable(`
4.50 15000.00 200.00 30.00 103.30
5.00 16500.00 205.00 30.00 103.30
5.50 18000.00 210.00 30.00 103.30`);
    const resFp = calculateStageResult(
      stage,
      { ...project.vessel, lcfConvention: 'from_fp' },
      rowsFp,
      'statement',
      3
    );
    expect(resFp.lcfEffective).toBeCloseTo(-5.2, 3);
    expect(resFp.firstTrimCorr).toBeCloseTo(-71.889, 3);
    expect(resFp.lcfWarning).toBeNull();

    // Trim by Head (dF = 5.5, dA = 4.5 -> trueTrim = -1.0) flips FTC to POSITIVE (+71.889)
    const headStage = { ...stage, dfp: 5.5, dfs: 5.5, dap: 4.5, das: 4.5 };
    const resHead = calculateStageResult(headStage, project.vessel, customRows, 'statement', 3);
    expect(resHead.trueTrim).toBeCloseTo(-1.0, 3);
    expect(resHead.firstTrimCorr).toBeCloseTo(71.889, 3);

    // If user leaves lcfConvention as 'aft_pos' (Midship) with LCF_ap = 113.7, lcfWarning MUST trigger!
    const resMismatch = calculateStageResult(
      stage,
      { ...project.vessel, lcfConvention: 'aft_pos' },
      customRows,
      'statement',
      3
    );
    expect(resMismatch.lcfWarning).not.toBeNull();
  });

  it('applies Keel Plate Thickness, computes List/Heel, and normalizes boundary ΔMTC accurately', () => {
    const project = createIrisTriumphExcelProject();
    // Linear MTC table: slope = 10.000 per meter (MTC(2.00)=120, MTC(2.70)=127)
    const linearRows = parseHydroTable(`
2.00 3500.00 120.00 18.00 -2.00
2.20 3860.00 122.00 18.00 -2.00
2.50 4400.00 125.00 18.00 -2.00
2.70 4760.00 127.00 18.00 -2.00
3.00 5300.00 130.00 18.00 -2.00`);

    const stage = {
      ...project.stages[0],
      dfp: 2.02,
      dfs: 2.02,
      dmp: 2.32,
      dms: 2.12, // List Mid = +0.200 m (Port deeper)
      dap: 2.42,
      das: 2.42,
      density: 1.025
    };

    const res = calculateStageResult(
      stage,
      { ...project.vessel, distFp: 0, distAp: 0, keelThickness: 0.02 },
      linearRows,
      'statement',
      3
    );

    // Raw dMf = 2.220 -> minus Keel Thickness 0.020 = 2.200
    expect(res.qMeanRaw).toBeCloseTo(2.22, 6);
    expect(res.qMean).toBeCloseTo(2.2, 6);
    expect(res.listMid).toBeCloseTo(0.2, 3);
    expect(res.maxList).toBeCloseTo(0.2, 3);

    // qMean - 0.50 = 1.70 < 2.00 (outOfRange), qMean + 0.50 = 2.70 (inRange).
    // Span-normalized ΔMTC = (127 - 120) / (2.70 - 2.00) = 10.000 (instead of buggy clamped 7.000!)
    expect(res.mtcOutOfRange).toBe(true);
    expect(res.mtcSpanUsed).toBeCloseTo(0.7, 3);
    expect(res.dMtc).toBeCloseTo(10.0, 3);
  });

  it('normalizes -0 in roundValue/formatters and avoids double ceil/floor bias', () => {
    const negZero = roundValue(-0.0001, 'round', 3);
    expect(Object.is(negZero, -0)).toBe(false);
    expect(negZero).toBe(0);
    expect(formatNum(-0, 3)).toBe('0.000');
    expect(formatSigned(-0.0001, 3)).toBe('0.000');
    expect(roundValue(-0.0465, 'round', 3)).toBe(-0.047);

    // Non-statement ceil mode should not double-round each liquid before subtracting
    const project = createIrisTriumphExcelProject();
    const rows = parseHydroTable(project.hydroRaw);
    const st = {
      ...project.stages[0],
      deductibleMode: 'summary' as const,
      summaryLiquids: { bw: 100.0004, fw: 50.0004, fo: 0, do: 0, lo: 0, others: 0 }
    };
    const resCeil = calculateStageResult(st, project.vessel, rows, 'ceil', 2);
    // Raw sum liquids = 150.0008 -> ceiled once to 2dp = 150.01 (not 100.001 + 50.001)
    expect(resCeil.totalLiquids).toBe(150.01);
  });

  it('pairs tanks by identity, computes corrected sounding, and detects summary/tank mismatch', () => {
    const initTanks = [
      { id: 't1', name: 'F.P.T', side: 'C' as const, category: 'ballast' as const, sounding: 1.2, trimCorr: -0.025, volume: 100, density: 1.02 },
      { id: 't2', name: 'W.B.T No. 1', side: 'P' as const, category: 'ballast' as const, sounding: 0, trimCorr: 0, volume: 50, density: 1.02 },
      { id: 't3', name: 'HFO Tank 1', side: 'P' as const, category: 'fo' as const, sounding: 0, trimCorr: 0, volume: 200, density: 1.0 }
    ];
    // Final deletes W.B.T No. 1 and adds HFO Tank 2
    const finalTanks = [
      { id: 'f1', name: 'F.P.T', side: 'C' as const, category: 'ballast' as const, sounding: 0.5, trimCorr: 0.01, volume: 40, density: 1.02 },
      { id: 'f2', name: 'HFO Tank 1', side: 'P' as const, category: 'fo' as const, sounding: 0, trimCorr: 0, volume: 180, density: 1.0 },
      { id: 'f3', name: 'HFO Tank 2', side: 'S' as const, category: 'fo' as const, sounding: 0, trimCorr: 0, volume: 70, density: 1.0 }
    ];

    expect(getCorrectedSounding(initTanks[0])).toBeCloseTo(1.175, 3);

    const paired = pairTanksByIdentity(initTanks, finalTanks);
    expect(paired).toHaveLength(4);
    // F.P.T paired together
    expect(paired[0].init?.volume).toBe(100);
    expect(paired[0].fin?.volume).toBe(40);
    // W.B.T No. 1 only in init
    expect(paired[1].init?.name).toBe('W.B.T No. 1');
    expect(paired[1].fin).toBeUndefined();
    // HFO Tank 1 paired properly even though index shifted!
    expect(paired[2].init?.name).toBe('HFO Tank 1');
    expect(paired[2].fin?.name).toBe('HFO Tank 1');
    expect(paired[2].fin?.volume).toBe(180);
    // HFO Tank 2 appended as final-only
    expect(paired[3].init).toBeUndefined();
    expect(paired[3].fin?.name).toBe('HFO Tank 2');

    // Summary vs tank mismatch detection
    const proj = createIrisTriumphExcelProject();
    expect(hasTankSummaryMismatch(proj.stages[0])).toBe(false);
    const mismatchedStage = {
      ...proj.stages[0],
      deductibleMode: 'summary' as const,
      summaryLiquids: { ...proj.stages[0].summaryLiquids, bw: 999.0 }
    };
    expect(hasTankSummaryMismatch(mismatchedStage)).toBe(true);
  });

  it('syncs surveyor name and Loading/Discharging wording across documents', () => {
    const docs = createDefaultDocumentOverrides('loading', 'REF-09', 'M. BURHANUDIN', 'CHIEF A');
    const withNewSurveyor = syncSurveyorAcrossDocuments(docs, 'CAPT. ANDI WIJAYA');
    expect(withNewSurveyor.assignmentLetter.assigneeName).toBe('CAPT. ANDI WIJAYA');
    expect(withNewSurveyor.certificate.surveyorName).toBe('CAPT. ANDI WIJAYA');
    expect(withNewSurveyor.draftStatement.surveyorName).toBe('CAPT. ANDI WIJAYA');
    expect(withNewSurveyor.draftStatement.chiefOfficerName).toBe('CHIEF A');

    const switchedToDisch = syncOperationAcrossDocuments(withNewSurveyor, 'discharging');
    expect(switchedToDisch.certificate.introText).toContain('Cargo Discharging');
    expect(switchedToDisch.discrepancy.figureType).toBe('SFBD');

    const switchedBackToLoad = syncOperationAcrossDocuments(switchedToDisch, 'loading');
    expect(switchedBackToLoad.certificate.introText).toContain('Cargo Loading');
    expect(switchedBackToLoad.discrepancy.figureType).toBe('SFAL');
  });

  it('validates imported project JSON strictly and strips unsafe signature URIs', () => {
    expect(validateAndSanitizeProjectJson('{bad json').ok).toBe(false);
    expect(validateAndSanitizeProjectJson('{"vessel":{}}').ok).toBe(false);

    // Unsafe SVG / external / javascript URIs must be rejected
    expect(sanitizeSignatureDataUrl('https://evil.example/sig.png')).toBeUndefined();
    expect(sanitizeSignatureDataUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBeUndefined();
    expect(sanitizeSignatureDataUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(
      'data:image/png;base64,iVBORw0KGgo='
    );

    const payload = JSON.stringify({
      operation: 'discharging',
      vessel: { vesselName: 'MV. TEST SAFE', lpp: '125,5', lcfConvention: 'from_ap' },
      stages: [
        {
          id: 'st_1',
          kind: 'initial',
          label: 'Initial',
          dfp: '5,2',
          dfs: '5.2',
          summaryLiquids: { bw: -10, fw: 50 }
        }
      ],
      documents: {
        burhanudinSignaturePng: 'javascript:alert(1)'
      }
    });

    const parsed = validateAndSanitizeProjectJson(payload);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.project.vessel.lpp).toBeCloseTo(125.5, 3);
      expect(parsed.project.vessel.lcfConvention).toBe('from_ap');
      expect(parsed.project.stages[0].dfp).toBeCloseTo(5.2, 3);
      expect(parsed.project.stages[0].summaryLiquids.bw).toBe(0);
      expect(parsed.project.documents?.burhanudinSignaturePng).toBeUndefined();
    }
  });

  it('estimates target draft accurately via hydrostatic reverse interpolation and TPC fallback', () => {
    const project = createIrisTriumphExcelProject();
    const rows = parseHydroTable(project.hydroRaw);
    const initRes = calculateStageResult(project.stages[0], project.vessel, rows, 'statement', 3);

    // Loading +2000 MT cargo with -500 MT de-ballast (net +1500 MT displacement) at density 1.016
    const estLoad = estimateTargetDraft({
      operation: 'loading',
      currentQMean: initRes.qMean,
      currentDisplDens: initRes.displDens,
      currentTpc: initRes.tpc,
      observedDensity: 1.016,
      standardDensity: 1.025,
      remainingCargoMt: 2000,
      plannedLiquidDeltaMt: -500,
      hydroRows: rows
    });
    expect(estLoad.method).toBe('hydro_table');
    expect(estLoad.outOfTableRange).toBe(false);
    expect(estLoad.targetDisplDens).toBeCloseTo(initRes.displDens + 1500, 2);
    // Target draft should increase by ~0.75 m (~75 cm) since TPC ~ 20 t/cm
    expect(estLoad.deltaDraftM).toBeGreaterThan(0.65);
    expect(estLoad.deltaDraftM).toBeLessThan(0.85);
    expect(estLoad.deltaDraftCm).toBeCloseTo(estLoad.deltaDraftM * 100, 1);

    // Discharging -1000 MT reduces draft
    const finalRes = calculateStageResult(project.stages[1], project.vessel, rows, 'statement', 3);
    const estDisch = estimateTargetDraft({
      operation: 'discharging',
      currentQMean: finalRes.qMean,
      currentDisplDens: finalRes.displDens,
      currentTpc: finalRes.tpc,
      observedDensity: 1.019,
      standardDensity: 1.025,
      remainingCargoMt: 1000,
      plannedLiquidDeltaMt: 0,
      hydroRows: rows
    });
    expect(estDisch.method).toBe('hydro_table');
    expect(estDisch.deltaDraftM).toBeLessThan(0);

    // Out-of-table fallback uses density-adjusted TPC
    const estFallback = estimateTargetDraft({
      operation: 'loading',
      currentQMean: 9.8,
      currentDisplDens: 19500,
      currentTpc: 22.3,
      observedDensity: 1.025,
      standardDensity: 1.025,
      remainingCargoMt: 2230,
      plannedLiquidDeltaMt: 0,
      hydroRows: rows
    });
    expect(estFallback.method).toBe('tpc_fallback');
    expect(estFallback.outOfTableRange).toBe(true);
    // 2230 MT / 22.3 t/cm = +100 cm = +1.000 m -> target 10.800 m
    expect(estFallback.deltaDraftCm).toBeCloseTo(100, 1);
    expect(estFallback.targetQMean).toBeCloseTo(10.8, 3);
  });
});
