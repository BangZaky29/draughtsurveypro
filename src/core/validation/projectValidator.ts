import type {
  DocumentTextOverrides,
  LcfConvention,
  RoundingDecimals,
  RoundingMode,
  StageInput,
  StageKind,
  SummaryLiquids,
  SurveyOperation,
  SurveyProject,
  TankCategory,
  TankEntry,
  TimeLogItem,
  VesselParticulars
} from '../../types/survey';
import { toNumber } from '../calculations/rounding';
import { createDefaultTanks, mergeDocumentOverrides } from '../presets/demoVessels';

const SAFE_SIGNATURE_DATA_URI = /^data:image\/(png|webp);base64,[A-Za-z0-9+/=\s]+$/;

const VALID_LCF: LcfConvention[] = ['aft_pos', 'fwd_pos', 'from_ap', 'from_fp'];
const VALID_ROUND_MODE: RoundingMode[] = ['statement', 'round', 'ceil', 'floor'];
const VALID_ROUND_DEC: RoundingDecimals[] = [0, 1, 2, 3];
const VALID_OP: SurveyOperation[] = ['loading', 'discharging'];
const VALID_STAGE_KIND: StageKind[] = ['initial', 'intermediate', 'final'];
const VALID_TANK_CAT: TankCategory[] = ['ballast', 'fw', 'fo', 'do', 'lo', 'others'];

/**
 * Validate and sanitize a digital signature image data URI.
 * Rejects external URLs, SVG/HTML, or arbitrary schemes.
 */
export function sanitizeSignatureDataUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500_000) return undefined;
  return SAFE_SIGNATURE_DATA_URI.test(trimmed) ? trimmed : undefined;
}

function asString(val: unknown, fallback = ''): string {
  return typeof val === 'string' ? val : fallback;
}

function asOptionalNum(val: unknown): number | '' {
  if (val === '' || val === null || val === undefined) return '';
  const n = toNumber(val, Number.NaN);
  return Number.isFinite(n) ? n : '';
}

function sanitizeLiquids(raw: unknown): SummaryLiquids {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    bw: Math.max(0, toNumber(obj.bw, 0)),
    fw: Math.max(0, toNumber(obj.fw, 0)),
    fo: Math.max(0, toNumber(obj.fo, 0)),
    do: Math.max(0, toNumber(obj.do, 0)),
    lo: Math.max(0, toNumber(obj.lo, 0)),
    others: Math.max(0, toNumber(obj.others, 0))
  };
}

function sanitizeTanks(raw: unknown): TankEntry[] {
  if (!Array.isArray(raw) || raw.length === 0) return createDefaultTanks();
  const out: TankEntry[] = [];
  raw.forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const t = item as Record<string, unknown>;
    const side = t.side === 'P' || t.side === 'S' || t.side === 'C' ? t.side : 'C';
    const category = VALID_TANK_CAT.includes(t.category as TankCategory)
      ? (t.category as TankCategory)
      : 'ballast';
    out.push({
      id: asString(t.id, `tank_${idx + 1}`),
      name: asString(t.name, `Tank ${idx + 1}`),
      side,
      category,
      sounding: toNumber(t.sounding, 0),
      trimCorr: toNumber(t.trimCorr, 0),
      volume: Math.max(0, toNumber(t.volume, 0)),
      density: Math.max(0, toNumber(t.density, 1.0)),
      manualWeight:
        t.manualWeight !== undefined && Number.isFinite(toNumber(t.manualWeight, Number.NaN))
          ? toNumber(t.manualWeight, 0)
          : undefined
    });
  });
  return out.length > 0 ? out : createDefaultTanks();
}

function sanitizeStages(raw: unknown): StageInput[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const stages: StageInput[] = [];
  raw.forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const s = item as Record<string, unknown>;
    const defaultKind: StageKind =
      idx === 0 ? 'initial' : idx === raw.length - 1 ? 'final' : 'intermediate';
    const kind = VALID_STAGE_KIND.includes(s.kind as StageKind)
      ? (s.kind as StageKind)
      : defaultKind;
    stages.push({
      id: asString(s.id, `stage_${kind}_${idx}`),
      kind,
      label: asString(s.label, kind === 'initial' ? 'Initial' : kind === 'final' ? 'Final' : `Intermediate #${idx}`),
      date: asString(s.date, new Date().toISOString().slice(0, 10)),
      timeRange: asString(s.timeRange, ''),
      weatherRemarks: asString(s.weatherRemarks, ''),
      dfp: asOptionalNum(s.dfp),
      dfs: asOptionalNum(s.dfs),
      dmp: asOptionalNum(s.dmp),
      dms: asOptionalNum(s.dms),
      dap: asOptionalNum(s.dap),
      das: asOptionalNum(s.das),
      density: asOptionalNum(s.density),
      deductibleMode: s.deductibleMode === 'detailed' ? 'detailed' : 'summary',
      summaryLiquids: sanitizeLiquids(s.summaryLiquids),
      tanks: sanitizeTanks(s.tanks)
    });
  });
  return stages.length > 0 ? stages : null;
}

function sanitizeTimeLogs(raw: unknown): TimeLogItem[] {
  if (!Array.isArray(raw)) return [];
  const out: TimeLogItem[] = [];
  raw.forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const row = item as Record<string, unknown>;
    out.push({
      id: asString(row.id, `tl_${idx + 1}`),
      occurrence: asString(row.occurrence, ''),
      date: asString(row.date, ''),
      time: asString(row.time, '')
    });
  });
  return out;
}

/**
 * Strictly validates and sanitizes an untrusted JSON payload into a safe SurveyProject.
 */
export function validateAndSanitizeProjectJson(
  jsonText: string
): { ok: true; project: SurveyProject } | { ok: false; error: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'File bukan JSON yang valid.' };
  }

  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Struktur JSON proyek tidak dikenali.' };
  }

  const obj = raw as Record<string, unknown>;
  if (!obj.vessel || typeof obj.vessel !== 'object') {
    return { ok: false, error: 'Data kapal (vessel) tidak ditemukan dalam JSON.' };
  }

  const stages = sanitizeStages(obj.stages);
  if (!stages) {
    return { ok: false, error: 'Data tahapan survei (stages) kosong atau tidak valid.' };
  }

  const v = obj.vessel as Record<string, unknown>;
  const vessel: VesselParticulars = {
    vesselName: asString(v.vesselName, ''),
    reportNumber: asString(v.reportNumber, ''),
    cargoKind: asString(v.cargoKind, ''),
    applicant: asString(v.applicant, ''),
    loadingPort: asString(v.loadingPort, ''),
    destinationPort: asString(v.destinationPort, ''),
    callSign: asString(v.callSign, ''),
    flag: asString(v.flag, ''),
    grossTonnage: asString(v.grossTonnage, ''),
    owners: asString(v.owners, ''),
    masterName: asString(v.masterName, ''),
    chiefOfficerName: asString(v.chiefOfficerName, ''),
    surveyorName: asString(v.surveyorName, 'M. BURHANUDIN'),
    surveyCompany: asString(v.surveyCompany, 'PT. OPTIMUS MARINE INDONESIA'),
    lightShip: Math.max(0, toNumber(v.lightShip, 0)),
    lpp: Math.max(0, toNumber(v.lpp, 0)),
    lbm: Math.max(0, toNumber(v.lbm, 0)),
    lbmAuto: typeof v.lbmAuto === 'boolean' ? v.lbmAuto : true,
    distFp: toNumber(v.distFp, 0),
    distAp: toNumber(v.distAp, 0),
    dam: toNumber(v.dam, 0),
    keelThickness: Math.max(0, toNumber(v.keelThickness, 0)),
    lcfConvention: VALID_LCF.includes(v.lcfConvention as LcfConvention)
      ? (v.lcfConvention as LcfConvention)
      : 'aft_pos',
    standardDensity: Math.max(0.5, toNumber(v.standardDensity, 1.025) || 1.025)
  };

  const operation = VALID_OP.includes(obj.operation as SurveyOperation)
    ? (obj.operation as SurveyOperation)
    : 'loading';
  const roundingMode = VALID_ROUND_MODE.includes(obj.roundingMode as RoundingMode)
    ? (obj.roundingMode as RoundingMode)
    : 'statement';
  const roundDecimals = VALID_ROUND_DEC.includes(obj.roundDecimals as RoundingDecimals)
    ? (obj.roundDecimals as RoundingDecimals)
    : 3;

  const rawDocsPartial =
    obj.documents && typeof obj.documents === 'object'
      ? (obj.documents as Partial<DocumentTextOverrides>)
      : undefined;

  const docs = mergeDocumentOverrides(
    rawDocsPartial,
    operation,
    vessel.reportNumber,
    vessel.surveyorName,
    vessel.chiefOfficerName
  );
  docs.burhanudinSignaturePng = sanitizeSignatureDataUrl(rawDocsPartial?.burhanudinSignaturePng);

  const sanitized: SurveyProject = {
    id: asString(obj.id, `proj_${Date.now()}`),
    operation,
    targetQty: asOptionalNum(obj.targetQty),
    shoreScaleQty: asOptionalNum(obj.shoreScaleQty),
    tolerancePercent: Math.max(0, toNumber(obj.tolerancePercent, 0.3)),
    roundingMode,
    roundDecimals,
    vessel,
    hydroRaw: asString(obj.hydroRaw, ''),
    stages,
    timeLogs: sanitizeTimeLogs(obj.timeLogs),
    documents: docs,
    updatedAt: new Date().toISOString()
  };

  return { ok: true, project: sanitized };
}
