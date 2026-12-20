import type {
  DocumentTextOverrides,
  SurveyOperation,
  SurveyProject,
  TankEntry,
  TimeLogItem,
  VesselPreset
} from '../../types/survey';
import { DEFAULT_TANK_TEMPLATE } from '../calculations';
import { DEFAULT_HYDRO_TEXT } from './defaultHydroData';

export function createDefaultTanks(
  overrides?: Partial<Record<string, { volume: number; density?: number; sounding?: number }>>
): TankEntry[] {
  return DEFAULT_TANK_TEMPLATE.map((t, idx) => {
    const key = `${t.name}_${t.side}`;
    const custom = overrides?.[key];
    return {
      id: `tank_${idx + 1}`,
      name: t.name,
      side: t.side,
      category: t.category,
      sounding: custom?.sounding ?? 0,
      trimCorr: 0,
      volume: custom ? Number(custom.volume.toFixed(3)) : 0,
      density: custom?.density ?? t.density
    };
  });
}

export function createDefaultDocumentOverrides(
  operation: SurveyOperation = 'loading',
  reportNumber = '',
  defaultSurveyor = 'M. BURHANUDIN',
  defaultChiefOfficer = 'ZARRAGA FRANCISCO SUMAGUE'
): DocumentTextOverrides {
  const opWord = operation === 'loading' ? 'Loading' : 'Discharging';
  return {
    showStamp: true,
    burhanudinSignaturePng: undefined,
    assignmentLetter: {
      title: 'LETTER OF ASSIGNMENT',
      letterNo: reportNumber ? `ST/${reportNumber}` : 'ST/OMI/DS/001',
      date: new Date().toISOString().slice(0, 10),
      assignorName: 'M. BURHANUDIN',
      assignorTitle: 'Operational & Attending Surveyor',
      assigneeName: defaultSurveyor,
      assigneePosition: 'Attending Marine Surveyor',
      openingText:
        'The undersigned, Management of PT. Optimus Marine Indonesia, hereby assigns the following marine surveyor to carry out draught survey inspection and related marine survey duties:',
      assignmentScope:
        'To conduct Initial Draught Survey, Cargo Hold Inspection, Tank Sounding, monitor loading/discharging operations (Time Log), Final Draught Survey, and issue official survey documents (Draft Statement, Certificate of Draft Survey, and Letter of Protest if any discrepancy exceeds tolerance).',
      closingText:
        'This Letter of Assignment is issued to be executed with full responsibility and to report all survey findings to management and relevant parties.'
    },
    timeLog: {
      title: 'TIME LOG',
      remark1: 'During initial and final draught survey, weather and sea condition in calm/smooth state.',
      remark2: 'All operations monitored and recorded in accordance with standard marine survey procedure.',
      surveyorName: defaultSurveyor,
      chiefOfficerName: defaultChiefOfficer
    },
    tankSounding: {
      title: 'TANK SOUNDING',
      holdInspectionTitle: 'CARGO HOLD INSPECTION & REMARKS',
      holdInspectionNote:
        'Cargo holds inspected prior to loading: clean, dry, free from residues and odors, hatch covers & coamings in good watertight condition, suitable to receive intended cargo.',
      surveyorName: defaultSurveyor,
      chiefOfficerName: defaultChiefOfficer
    },
    certificate: {
      title: 'CERTIFICATE OF DRAFT SURVEY',
      attendingDate: 'NOVEMBER 19 - 22, 2026',
      introText: `THIS IS TO CERTIFY That The Undersigned Did Carry Out a Draft Survey on The Following Vessel Based on The Tables Provided On Board, The Total Weight of Cargo ${opWord} on The Vessel is Determined and Reported as Follows :`,
      surveyorName: defaultSurveyor,
      chiefOfficerName: defaultChiefOfficer
    },
    draftStatement: {
      title: 'DRAFT STATEMENT',
      remark1: '1. During reading initial draft survey sea smooth condition ( 0.1 - 0.3 M )',
      remark2: '2. During reading final draft survey sea smooth condition ( 0.1 - 0.3 M )',
      surveyorName: defaultSurveyor,
      chiefOfficerName: defaultChiefOfficer
    },
    discrepancy: {
      title: 'LETTER OF PROTEST APPARENTLY DISCREPANCY',
      compareTarget: 'bl',
      recipientMode: 'both',
      stageNoticeMode: 'completion',
      figureType: operation === 'loading' ? 'SFAL' : 'SFBD',
      introLine:
        'We found that the quantity determined by us showed a discrepancy against the B/L quantity. The details were as follows:',
      closingBody:
        'Accordingly, you are hereby notified that further investigation is intended to resolve this discrepancy.',
      acknowledgeNote:
        'Will you kindly acknowledge receipt on the copy thereof and return it to us. The signature thus obtained are for receipt only and in no way acknowledge responsibility for the discrepancy.',
      disclaimerFooter:
        'This report reflects our findings at time and place of inspection/testing only and is hereby given to the best of our knowledge and ability but without prejudice towards any question of rights and/or liability of any party concerned. Our responsibility is limited to the exercise of reasonable care.',
      surveyorName: defaultSurveyor,
      chiefOfficerName: defaultChiefOfficer
    }
  };
}

export function mergeDocumentOverrides(
  existing: Partial<DocumentTextOverrides> | undefined,
  operation: SurveyOperation,
  reportNumber: string,
  defaultSurveyor = 'M. BURHANUDIN',
  defaultChiefOfficer = 'ZARRAGA FRANCISCO SUMAGUE'
): DocumentTextOverrides {
  const base = createDefaultDocumentOverrides(
    operation,
    reportNumber,
    defaultSurveyor,
    defaultChiefOfficer
  );
  if (!existing) return base;

  const prevAssign = existing.assignmentLetter;
  const wasOldIndonesianAssignment = prevAssign?.title === 'SURAT TUGAS';
  const normalizedAssign = {
    ...base.assignmentLetter,
    ...(prevAssign ?? {}),
    ...(prevAssign?.assignorName === 'OPERATIONAL MANAGER'
      ? { assignorName: 'M. BURHANUDIN', assignorTitle: base.assignmentLetter.assignorTitle }
      : {}),
    ...(wasOldIndonesianAssignment
      ? {
          title: base.assignmentLetter.title,
          openingText: base.assignmentLetter.openingText,
          assignmentScope: base.assignmentLetter.assignmentScope,
          closingText: base.assignmentLetter.closingText
        }
      : {})
  };

  return {
    showStamp: existing.showStamp ?? base.showStamp,
    burhanudinSignaturePng: existing.burhanudinSignaturePng ?? base.burhanudinSignaturePng,
    assignmentLetter: normalizedAssign,
    timeLog: { ...base.timeLog, ...(existing.timeLog ?? {}) },
    tankSounding: { ...base.tankSounding, ...(existing.tankSounding ?? {}) },
    certificate: { ...base.certificate, ...(existing.certificate ?? {}) },
    draftStatement: { ...base.draftStatement, ...(existing.draftStatement ?? {}) },
    discrepancy: { ...base.discrepancy, ...(existing.discrepancy ?? {}) }
  };
}

/**
 * Propagates vessel-level Chief Officer name as the default signatory
 * across all vessel-representative signed documents.
 */
export function syncChiefOfficerAcrossDocuments(
  docs: DocumentTextOverrides,
  chiefOfficerName: string
): DocumentTextOverrides {
  return {
    ...docs,
    timeLog: { ...docs.timeLog, chiefOfficerName },
    tankSounding: { ...docs.tankSounding, chiefOfficerName },
    certificate: { ...docs.certificate, chiefOfficerName },
    draftStatement: { ...docs.draftStatement, chiefOfficerName },
    discrepancy: { ...docs.discrepancy, chiefOfficerName }
  };
}

/**
 * Propagates vessel-level Attending Surveyor name across all signed documents
 * without altering the vessel representative (Chief Officer).
 */
export function syncSurveyorAcrossDocuments(
  docs: DocumentTextOverrides,
  surveyorName: string
): DocumentTextOverrides {
  return {
    ...docs,
    assignmentLetter: { ...docs.assignmentLetter, assigneeName: surveyorName },
    timeLog: { ...docs.timeLog, surveyorName },
    tankSounding: { ...docs.tankSounding, surveyorName },
    certificate: { ...docs.certificate, surveyorName },
    draftStatement: { ...docs.draftStatement, surveyorName },
    discrepancy: { ...docs.discrepancy, surveyorName }
  };
}

/**
 * Synchronizes operation-dependent wording in Certificate and LOP Discrepancy
 * when the user switches between Loading and Discharging.
 */
export function syncOperationAcrossDocuments(
  docs: DocumentTextOverrides,
  operation: SurveyOperation
): DocumentTextOverrides {
  const nextIntro =
    operation === 'loading'
      ? docs.certificate.introText.replace(/\bCargo Discharging\b/g, 'Cargo Loading')
      : docs.certificate.introText.replace(/\bCargo Loading\b/g, 'Cargo Discharging');

  const nextFigureType =
    docs.discrepancy.figureType === 'SFAL' || docs.discrepancy.figureType === 'SFBD'
      ? operation === 'loading'
        ? 'SFAL'
        : 'SFBD'
      : docs.discrepancy.figureType;

  return {
    ...docs,
    certificate: { ...docs.certificate, introText: nextIntro },
    discrepancy: { ...docs.discrepancy, figureType: nextFigureType }
  };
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
      loadingPort: 'JETTY 103 PORT OF TELUK BAYUR, PADANG - INDONESIA',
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
      keelThickness: 0,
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
      keelThickness: 0,
      lcfConvention: 'aft_pos',
      standardDensity: 1.025
    },
    hydroRaw: DEFAULT_HYDRO_TEXT
  }
];

export const DEFAULT_TIME_LOGS: TimeLogItem[] = [
  { id: 'tl_1', occurrence: 'Vessel Arrived at Pilot station', date: '2026-11-15', time: '16.24' },
  { id: 'tl_2', occurrence: 'Drop Anchor and NOR Tendered', date: '2026-11-15', time: '16.24' },
  { id: 'tl_3', occurrence: 'Free Pratique', date: '2026-11-15', time: '18.05' },
  { id: 'tl_4', occurrence: 'Pilot on board', date: '2026-11-19', time: '02.42' },
  { id: 'tl_5', occurrence: 'First line at Jetty 103 port of Teluk Bayur - Padang', date: '2026-11-19', time: '03.12' },
  { id: 'tl_6', occurrence: 'All made fast at Jetty 103 port of Teluk Bayur - Padang', date: '2026-11-19', time: '03.24' },
  { id: 'tl_7', occurrence: 'Gang way down', date: '2026-11-19', time: '03.25' },
  { id: 'tl_8', occurrence: 'Surveyor Onboard', date: '2026-11-19', time: '03.40' },
  { id: 'tl_9', occurrence: 'Key meeting held', date: '2026-11-19', time: '03.40 - 04.00' },
  { id: 'tl_10', occurrence: 'Conducting initial draft survey', date: '2026-11-19', time: '04.00' },
  { id: 'tl_11', occurrence: 'Completed initial draft', date: '2026-11-19', time: '10.30' },
  { id: 'tl_12', occurrence: 'Cargo holds Inspection', date: '2026-11-19', time: '07.40 - 10.30' },
  { id: 'tl_13', occurrence: 'Commenced Loading', date: '2026-11-19', time: '11.00' },
  { id: 'tl_14', occurrence: 'Completed Loading', date: '2026-11-22', time: '08.55' },
  { id: 'tl_15', occurrence: 'Final draft survey', date: '2026-11-22', time: '09.20' },
  { id: 'tl_16', occurrence: 'Final draft survey calculation completed & figures ascertained', date: '2026-11-22', time: '10.10' },
  { id: 'tl_17', occurrence: 'Document on board', date: '2026-11-22', time: '10.30' },
  { id: 'tl_18', occurrence: 'Vessel sailed', date: '2026-11-22', time: '-' }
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
          'F.P.T_C': { volume: 2190.67, density: 1.0, sounding: 0.03 },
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
    documents: createDefaultDocumentOverrides(
      'loading',
      preset.vessel.reportNumber,
      preset.vessel.surveyorName,
      preset.vessel.chiefOfficerName
    ),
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
        weatherRemarks: 'During reading initial draft survey sea smooth condition (0.1 - 0.3 M).',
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
          'F.P.T_C': { volume: 2190.67, density: 1.0, sounding: 0.03 },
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
        weatherRemarks: 'During reading final draft survey sea smooth condition (0.1 - 0.3 M).',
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
          'F.P.T_C': { volume: 1983.678, density: 1.0, sounding: 0 },
          'F.W.T_P': { volume: 67.56, density: 1.0 },
          'Fuel Oil (HFO)_C': { volume: 349.45, density: 1.0 },
          'Diesel Oil (MDO)_C': { volume: 86.88, density: 1.0 },
          'Lubricant Oil (LO)_C': { volume: 18.7, density: 1.0 }
        })
      }
    ],
    timeLogs: DEFAULT_TIME_LOGS.map((t) => ({ ...t })),
    documents: createDefaultDocumentOverrides(
      'loading',
      preset.vessel.reportNumber,
      preset.vessel.surveyorName,
      preset.vessel.chiefOfficerName
    ),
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
        surveyorName: 'M. BURHANUDIN',
        surveyCompany: 'PT. OPTIMUS MARINE INDONESIA',
        lightShip: 0,
        lpp: 0,
        lbm: 0,
        lbmAuto: true,
        distFp: 0,
        distAp: 0,
        dam: 0,
        keelThickness: 0,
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

  const op = keepFrom?.operation ?? 'loading';

  return {
    id: `proj_${Date.now()}`,
    operation: op,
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
    timeLogs: DEFAULT_TIME_LOGS.map((t) => ({ ...t, date: new Date().toISOString().slice(0, 10), time: '' })),
    documents: createDefaultDocumentOverrides(
      op,
      emptyVessel.reportNumber,
      emptyVessel.surveyorName,
      emptyVessel.chiefOfficerName
    ),
    updatedAt: new Date().toISOString()
  };
}
