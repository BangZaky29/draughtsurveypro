import { describe, expect, it } from 'vitest';
import {
  aggregateTanksByCategory,
  calculateStageResult,
  computeCargoQuantity,
  computeConstant,
  detectHydroAnomalies,
  evaluateDiscrepancy,
  getSuggestedDraftBracket,
  interpolateHydro,
  parseHydroTable,
  sumLiquids,
  upsertHydroRowsInText
} from '../index';
import {
  createDefaultDocumentOverrides,
  createIrisTriumphExcelProject,
  createSplendorDemoProject,
  mergeDocumentOverrides,
  syncChiefOfficerAcrossDocuments
} from '../../presets/demoVessels';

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
});
