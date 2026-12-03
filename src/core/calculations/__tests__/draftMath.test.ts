import { describe, expect, it } from 'vitest';
import {
  calculateStageResult,
  computeCargoQuantity,
  computeConstant,
  detectHydroAnomalies,
  evaluateDiscrepancy,
  interpolateHydro,
  parseHydroTable
} from '../index';
import { createIrisTriumphExcelProject, createSplendorDemoProject } from '../../presets/demoVessels';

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
9.52 18894.95 22.14 193.63 3.92
9.53 18917.10 22.14 193.72 3.92
9.54 18939.26 21.14 193.81 3.92
9.55 18961.41 22.15 193.90 3.92`;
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

    // Initial check against Excel Input Initial sheet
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

    // Constant check
    const constant = computeConstant(initRes.netDispl, project.vessel.lightShip, 'statement', 3);
    expect(constant).toBeCloseTo(178.578, 3);

    // Final check against Excel Input Final sheet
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

    // Cargo loaded check (Draft Statement!M47 = 4846.549)
    const cargo = computeCargoQuantity(initRes.netDispl, finalRes.netDispl, 'loading', 'statement', 3);
    expect(cargo).toBeCloseTo(4846.549, 3);
  });

  it('applies trim-proportional midship mark correction (dam)', () => {
    const project = createSplendorDemoProject();
    project.vessel.dam = 0.5;
    const rows = parseHydroTable(project.hydroRaw);
    const res = calculateStageResult(project.stages[0], project.vessel, rows, 'statement', 3);
    // corrMid = -(0.5 * 2.45) / 111.2 = -0.011 m
    expect(res.corrMid).toBeCloseTo(-0.011, 3);
    expect(res.dmCorr).toBeCloseTo(4.01 - 0.011, 3);
  });

  it('evaluates loading vs discharging and discrepancy tolerance', () => {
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
  });

  it('flags outOfRange when draft is outside hydrostatic table', () => {
    const project = createSplendorDemoProject();
    const rows = parseHydroTable(project.hydroRaw);
    const below = interpolateHydro(rows, 1.5);
    const above = interpolateHydro(rows, 10.5);
    expect(below?.outOfRange).toBe(true);
    expect(above?.outOfRange).toBe(true);
  });
});
