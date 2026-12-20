export type SurveyOperation = 'loading' | 'discharging';

export type LcfConvention = 'aft_pos' | 'fwd_pos' | 'from_ap' | 'from_fp';

export type RoundingMode = 'statement' | 'round' | 'ceil' | 'floor';

export type RoundingDecimals = 0 | 1 | 2 | 3;

export type StageKind = 'initial' | 'intermediate' | 'final';

export type TankCategory = 'ballast' | 'fw' | 'fo' | 'do' | 'lo' | 'others';

export interface HydroRow {
  draft: number;
  displ: number;
  tpc: number;
  mtc: number;
  lcf: number;
}

export interface HydroRowUpsert {
  draft: number;
  displ?: number;
  tpc?: number;
  mtc?: number;
  lcf?: number;
}

export interface HydroAnomaly {
  rowIndex: number;
  draft: number;
  field: keyof HydroRow;
  message: string;
  value: number;
  prevValue: number;
}

export interface HydroInterpolationResult extends HydroRow {
  outOfRange: boolean;
  missingBracket: boolean;
  lowerRow?: HydroRow;
  upperRow?: HydroRow;
  bracketGap?: number;
}

export interface VesselParticulars {
  vesselName: string;
  reportNumber: string;
  cargoKind: string;
  applicant: string;
  loadingPort: string;
  destinationPort: string;
  callSign: string;
  flag: string;
  grossTonnage: string;
  owners: string;
  masterName: string;
  chiefOfficerName: string;
  surveyorName: string;
  surveyCompany: string;
  lightShip: number;
  lpp: number;
  lbm: number;
  lbmAuto: boolean;
  distFp: number;
  distAp: number;
  dam: number;
  keelThickness?: number;
  lcfConvention: LcfConvention;
  standardDensity: number;
}

export interface SummaryLiquids {
  bw: number;
  fw: number;
  fo: number;
  do: number;
  lo: number;
  others: number;
}

export interface TankEntry {
  id: string;
  name: string;
  side: 'P' | 'S' | 'C';
  category: TankCategory;
  sounding: number;
  trimCorr: number;
  volume: number;
  density: number;
  manualWeight?: number;
}

export interface StageInput {
  id: string;
  kind: StageKind;
  label: string;
  date: string;
  timeRange: string;
  weatherRemarks: string;
  dfp: number | '';
  dfs: number | '';
  dmp: number | '';
  dms: number | '';
  dap: number | '';
  das: number | '';
  density: number | '';
  deductibleMode: 'summary' | 'detailed';
  summaryLiquids: SummaryLiquids;
  tanks: TankEntry[];
}

export interface StageResult {
  id: string;
  kind: StageKind;
  label: string;
  dfp: number;
  dfs: number;
  dmp: number;
  dms: number;
  dap: number;
  das: number;
  density: number;
  effectiveLbm: number;
  df: number;
  dm: number;
  da: number;
  appTrim: number;
  corrFp: number;
  corrMid: number;
  corrAp: number;
  dF: number;
  dmCorr: number;
  dA: number;
  trueTrim: number;
  dM: number;
  mom: number;
  deflection: number;
  keelThickness: number;
  qMeanRaw: number;
  qMean: number;
  listFwd: number;
  listMid: number;
  listAft: number;
  maxList: number;
  displ: number;
  tpc: number;
  lcfRaw: number;
  lcfEffective: number;
  lcfWarning: string | null;
  mtc1: number;
  mtc2: number;
  dMtc: number;
  mtcSpanUsed: number;
  mtcOutOfRange: boolean;
  hydroMain: HydroInterpolationResult;
  hydroMtc1: HydroInterpolationResult;
  hydroMtc2: HydroInterpolationResult;
  firstTrimCorr: number;
  secondTrimCorr: number;
  displTrim: number;
  densCorr: number;
  displDens: number;
  liquids: SummaryLiquids;
  totalLiquids: number;
  netDispl: number;
  outOfRange: boolean;
  roundDec: RoundingDecimals;
}

export interface DiscrepancyResult {
  referenceQty: number;
  surveyCargo: number;
  diffMt: number;
  diffPercent: number;
  absPercent: number;
  withinTolerance: boolean;
  status: 'none' | 'ok' | 'warning' | 'exceeded';
}

export interface TimeLogItem {
  id: string;
  occurrence: string;
  date: string;
  time: string;
}

export interface DocumentTextOverrides {
  showStamp: boolean;
  burhanudinSignaturePng?: string;
  assignmentLetter: {
    title: string;
    letterNo: string;
    date: string;
    assignorName: string;
    assignorTitle: string;
    assigneeName: string;
    assigneePosition: string;
    openingText: string;
    assignmentScope: string;
    closingText: string;
  };
  timeLog: {
    title: string;
    remark1: string;
    remark2: string;
    surveyorName: string;
    chiefOfficerName: string;
  };
  tankSounding: {
    title: string;
    holdInspectionTitle: string;
    holdInspectionNote: string;
    surveyorName: string;
    chiefOfficerName: string;
  };
  certificate: {
    title: string;
    attendingDate: string;
    introText: string;
    surveyorName: string;
    chiefOfficerName: string;
  };
  draftStatement: {
    title: string;
    remark1: string;
    remark2: string;
    surveyorName: string;
    chiefOfficerName: string;
  };
  discrepancy: {
    title: string;
    compareTarget: 'bl' | 'shore';
    recipientMode: 'master' | 'terminal' | 'both';
    stageNoticeMode: 'completion' | 'prior';
    figureType: 'SFAL' | 'SFBD' | 'Outturn';
    introLine: string;
    closingBody: string;
    acknowledgeNote: string;
    disclaimerFooter: string;
    surveyorName: string;
    chiefOfficerName: string;
  };
}

export interface SurveyProject {
  id: string;
  operation: SurveyOperation;
  targetQty: number | '';
  shoreScaleQty: number | '';
  tolerancePercent: number;
  roundingMode: RoundingMode;
  roundDecimals: RoundingDecimals;
  vessel: VesselParticulars;
  hydroRaw: string;
  stages: StageInput[];
  timeLogs: TimeLogItem[];
  documents?: DocumentTextOverrides;
  updatedAt: string;
}

export interface SurveyHistoryItem {
  id: string;
  savedAt: string;
  vesselName: string;
  reportNumber: string;
  operation: SurveyOperation;
  initNet: number;
  finalNet: number;
  constant: number;
  cargo: number;
  project: SurveyProject;
}

export interface VesselPreset {
  id: string;
  name: string;
  subtitle: string;
  vessel: VesselParticulars;
  hydroRaw: string;
}
