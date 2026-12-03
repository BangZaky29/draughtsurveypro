import type { SurveyProject, TankEntry, TimeLogItem, VesselPreset } from '../../types/survey';
import { DEFAULT_TANK_TEMPLATE } from '../calculations';
import { DEFAULT_HYDRO_TEXT } from './defaultHydroData';

export function createDefaultTanks(
  overrides?: Partial<Record<string, { volume: number; density?: number }>>
): TankEntry[] {
  return DEFAULT_TANK_TEMPLATE.map((t, idx) => {
    const key = `${t.name}_${t.side}`;
    const custom = overrides?.[key];
    return {
      id: `tank_${idx + 1}`,
      name: t.name,
      side: t.side,
      category: t.category,
      sounding: 0,
      trimCorr: 0,
      volume: custom ? Number(custom.volume.toFixed(3)) : 0,
      density: custom?.density ?? t.density
    };
  });
}

export const VESSEL_PRESETS: VesselPreset[] = [
  {
    id: 'iris-triumph',
    name: 'MV. IRIS TRIUMPH',
    subtitle: 'PKS in Bulk • Teluk Bayur, Padang • LPP 119.500 m',
    vessel: {
      vesselName: 'MV. IRIS TRIUMPH',
      reportNumber: 'PKS/L/0063 - 1126/PDG',
      cargoKind: 'PALM KERNEL SHELL (PKS) IN BULK',
      applicant: 'PT. ALPHA PACIFIC AGENCY',
      loadingPort: 'JETTY 103 PORT OF TELUK BAYUR, PADANG',
      destinationPort: 'HIROHATA PORT - JAPAN',
      callSign: 'DYTF',
      flag: 'MANILA',
      grossTonnage: '12,974 MT',
      owners: 'AGLAIA SEA TRANSPORT INC.',
      masterName: 'ALLAN C SEVILLES',
      chiefOfficerName: 'ZARRAGA FRANCISCO SUMAGUE',
      surveyorName: 'M. BURHANUDIN',
      surveyCompany: 'PT. OPTIMUS MARINE INDONESIA',
      lightShip: 4344.5,
      lpp: 119.5,
      lbm: 111.2,
      lbmAuto: true,
      distFp: 2.1,
      distAp: 6.2,
      dam: 0,
      lcfConvention: 'aft_pos',
      standardDensity: 1.025
    },
    hydroRaw: DEFAULT_HYDRO_TEXT
  },
  {
    id: 'splendor-taichung',
    name: 'MV. SPLENDOR TAICHUNG V-1',
    subtitle: 'Demo Data Mr. Burhan • Target 10,600 MT • LPP 119.500 m',
    vessel: {
      vesselName: 'MV. SPLENDOR TAICHUNG V-1',
      reportNumber: 'DS/DEMO/001',
      cargoKind: 'BULK CARGO',
      applicant: 'PT. MARINE SURVEYOR INDONESIA',
      loadingPort: 'PORT OF TELUK BAYUR',
      destinationPort: 'DISCHARGE PORT',
      callSign: '-',
      flag: 'PANAMA',
      grossTonnage: '12,974 MT',
      owners: '-',
      masterName: '-',
      chiefOfficerName: 'CHIEF OFFICER',
      surveyorName: 'M. BURHANUDIN',
      surveyCompany: 'PT. OPTIMUS MARINE INDONESIA',
      lightShip: 4344.5,
      lpp: 119.5,
      lbm: 111.2,
      lbmAuto: true,
      distFp: 2.1,
      distAp: 6.2,
      dam: 0,
      lcfConvention: 'aft_pos',
      standardDensity: 1.025
    },
    hydroRaw: DEFAULT_HYDRO_TEXT
  }
];

export const DEFAULT_TIME_LOGS: TimeLogItem[] = [
  { id: 'tl_1', occurrence: 'Vessel Arrived at Pilot station', date: '2026-11-15', time: '16.24' },
  { id: 'tl_2', occurrence: 'Drop Anchor and NOR Tendered', date: '2026-11-15', time: '16.24' },
  { id: 'tl_3', occurrence: 'All made fast at Jetty 103', date: '2026-11-19', time: '03.24' },
  { id: 'tl_4', occurrence: 'Surveyor Onboard & Key meeting held', date: '2026-11-19', time: '03.40' },
  { id: 'tl_5', occurrence: 'Conducting initial draft survey', date: '2026-11-19', time: '04.00 - 10.30' },
  { id: 'tl_6', occurrence: 'Commenced Loading', date: '2026-11-19', time: '11.00' },
  { id: 'tl_7', occurrence: 'Completed Loading', date: '2026-11-22', time: '08.55' },
  { id: 'tl_8', occurrence: 'Final draft survey & calculation completed', date: '2026-11-22', time: '09.20 - 10.10' }
];

export function createSplendorDemoProject(): SurveyProject {
  const preset = VESSEL_PRESETS[1];
  return {
    id: 'demo_splendor',
    operation: 'loading',
    targetQty: 10600,
    shoreScaleQty: '',
    tolerancePercent: 0.3,
    roundingMode: 'statement',
    roundDecimals: 3,
    vessel: { ...preset.vessel },
    hydroRaw: preset.hydroRaw,
    stages: [
      {
        id: 'stage_initial',
        kind: 'initial',
        label: 'Initial',
        date: '2026-11-19',
        timeRange: '07.40 - 10.40',
        weatherRemarks: 'Calm sea, good visibility during draft reading.',
        dfp: 2.79,
        dfs: 2.79,
        dmp: 4.01,
        dms: 4.01,
        dap: 5.24,
        das: 5.24,
        density: 1.016,
        deductibleMode: 'summary',
        summaryLiquids: { bw: 2190.67, fw: 79, fo: 351.27, do: 87.53, lo: 18.7, others: 0 },
        tanks: createDefaultTanks({
          'F.P.T_C': { volume: 2190.67, density: 1.0 },
          'F.W.T_P': { volume: 79, density: 1.0 },
          'Fuel Oil (HFO)_C': { volume: 351.27, density: 1.0 },
          'Diesel Oil (MDO)_C': { volume: 87.53, density: 1.0 },
          'Lubricant Oil (LO)_C': { volume: 18.7, density: 1.0 }
        })
      },
      {
        id: 'stage_final',
        kind: 'final',
        label: 'Final',
        date: '2026-11-22',
        timeRange: '14.50 - 15.50',
        weatherRemarks: 'Calm sea, loading completed.',
        dfp: 8.57,
        dfs: 8.61,
        dmp: 8.81,
        dms: 9.21,
        dap: 9.21,
        das: 9.53,
        density: 1.016,
        deductibleMode: 'summary',
        summaryLiquids: { bw: 2020.799, fw: 69, fo: 351.27, do: 82.56, lo: 18.7, others: 0 },
        tanks: createDefaultTanks({
          'F.P.T_C': { volume: 2020.799, density: 1.0 },
          'F.W.T_P': { volume: 69, density: 1.0 },
          'Fuel Oil (HFO)_C': { volume: 351.27, density: 1.0 },
          'Diesel Oil (MDO)_C': { volume: 82.56, density: 1.0 },
          'Lubricant Oil (LO)_C': { volume: 18.7, density: 1.0 }
        })
      }
    ],
    timeLogs: DEFAULT_TIME_LOGS.map((t) => ({ ...t })),
    updatedAt: new Date().toISOString()
  };
}

export function createIrisTriumphExcelProject(): SurveyProject {
  const preset = VESSEL_PRESETS[0];
  return {
    id: 'demo_iris_triumph',
    operation: 'loading',
    targetQty: 10600,
    shoreScaleQty: '',
    tolerancePercent: 0.3,
    roundingMode: 'statement',
    roundDecimals: 3,
    vessel: { ...preset.vessel },
    hydroRaw: preset.hydroRaw,
    stages: [
      {
        id: 'stage_initial',
        kind: 'initial',
        label: 'Initial',
        date: '2026-11-19',
        timeRange: '07.40 - 10.40',
        weatherRemarks: 'During reading initial draft survey sea calm & good visibility.',
        dfp: 2.79,
        dfs: 2.79,
        dmp: 4.01,
        dms: 4.01,
        dap: 5.24,
        das: 5.24,
        density: 1.016,
        deductibleMode: 'summary',
        summaryLiquids: { bw: 2190.67, fw: 79, fo: 351.27, do: 87.53, lo: 18.7, others: 0 },
        tanks: createDefaultTanks({
          'F.P.T_C': { volume: 2190.67, density: 1.0 },
          'F.W.T_P': { volume: 79, density: 1.0 },
          'Fuel Oil (HFO)_C': { volume: 351.27, density: 1.0 },
          'Diesel Oil (MDO)_C': { volume: 87.53, density: 1.0 },
          'Lubricant Oil (LO)_C': { volume: 18.7, density: 1.0 }
        })
      },
      {
        id: 'stage_final',
        kind: 'final',
        label: 'Final',
        date: '2026-11-22',
        timeRange: '14.50 - 15.50',
        weatherRemarks: 'During reading final draft survey sea calm & good visibility.',
        dfp: 5.78,
        dfs: 5.84,
        dmp: 6.23,
        dms: 6.28,
        dap: 6.81,
        das: 6.98,
        density: 1.019,
        deductibleMode: 'summary',
        summaryLiquids: { bw: 1983.678, fw: 67.56, fo: 349.45, do: 86.88, lo: 18.7, others: 0 },
        tanks: createDefaultTanks({
          'F.P.T_C': { volume: 1983.678, density: 1.0 },
          'F.W.T_P': { volume: 67.56, density: 1.0 },
          'Fuel Oil (HFO)_C': { volume: 349.45, density: 1.0 },
          'Diesel Oil (MDO)_C': { volume: 86.88, density: 1.0 },
          'Lubricant Oil (LO)_C': { volume: 18.7, density: 1.0 }
        })
      }
    ],
    timeLogs: DEFAULT_TIME_LOGS.map((t) => ({ ...t })),
    updatedAt: new Date().toISOString()
  };
}

export function createBlankProject(vesselName: string, keepFrom?: SurveyProject): SurveyProject {
  const emptyVessel = keepFrom
    ? { ...keepFrom.vessel, vesselName }
    : {
        vesselName,
        reportNumber: '',
        cargoKind: '',
        applicant: '',
        loadingPort: '',
        destinationPort: '',
        callSign: '',
        flag: '',
        grossTonnage: '',
        owners: '',
        masterName: '',
        chiefOfficerName: '',
        surveyorName: '',
        surveyCompany: '',
        lightShip: 0,
        lpp: 0,
        lbm: 0,
        lbmAuto: true,
        distFp: 0,
        distAp: 0,
        dam: 0,
        lcfConvention: 'aft_pos' as const,
        standardDensity: 1.025
      };

  const makeBlankStage = (id: string, kind: 'initial' | 'final', label: string) => ({
    id,
    kind,
    label,
    date: new Date().toISOString().slice(0, 10),
    timeRange: '',
    weatherRemarks: '',
    dfp: '' as const,
    dfs: '' as const,
    dmp: '' as const,
    dms: '' as const,
    dap: '' as const,
    das: '' as const,
    density: 1.016,
    deductibleMode: 'summary' as const,
    summaryLiquids: { bw: 0, fw: 0, fo: 0, do: 0, lo: 0, others: 0 },
    tanks: createDefaultTanks()
  });

  return {
    id: `proj_${Date.now()}`,
    operation: keepFrom?.operation ?? 'loading',
    targetQty: '',
    shoreScaleQty: '',
    tolerancePercent: keepFrom?.tolerancePercent ?? 0.3,
    roundingMode: keepFrom?.roundingMode ?? 'statement',
    roundDecimals: keepFrom?.roundDecimals ?? 3,
    vessel: emptyVessel,
    hydroRaw: keepFrom ? keepFrom.hydroRaw : '',
    stages: [
      makeBlankStage('stage_initial', 'initial', 'Initial'),
      makeBlankStage('stage_final', 'final', 'Final')
    ],
    timeLogs: [],
    updatedAt: new Date().toISOString()
  };
}
