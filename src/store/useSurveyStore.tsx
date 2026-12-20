import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  calculateStageResult,
  computeCargoQuantity,
  computeDischargingCargoPlusConstant,
  computeSurveyConstant,
  detectHydroAnomalies,
  evaluateDiscrepancy,
  hasTankSummaryMismatch,
  parseHydroTable,
  syncSummaryLiquidsFromTanks,
  syncTanksFromSummaryLiquids,
  toNumber,
  upsertHydroRowsInText
} from '../core/calculations';
import {
  createBlankProject,
  createDefaultDocumentOverrides,
  createDefaultTanks,
  createIrisTriumphExcelProject,
  createSplendorDemoProject,
  mergeDocumentOverrides,
  syncChiefOfficerAcrossDocuments,
  syncOperationAcrossDocuments,
  syncSurveyorAcrossDocuments,
  VESSEL_PRESETS
} from '../core/presets/demoVessels';
import { DEFAULT_HYDRO_TEXT } from '../core/presets/defaultHydroData';
import {
  sanitizeSignatureDataUrl,
  validateAndSanitizeProjectJson
} from '../core/validation/projectValidator';
import type {
  DiscrepancyResult,
  DocumentTextOverrides,
  HydroAnomaly,
  HydroRow,
  HydroRowUpsert,
  StageInput,
  StageResult,
  SurveyHistoryItem,
  SurveyProject,
  TimeLogItem,
  VesselParticulars
} from '../types/survey';

export type NavTab = 'vessel' | 'survey' | 'tanks' | 'documents' | 'history';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'warning' | 'danger';
}

const STORAGE_PROJECT_KEY = 'draughtSurvey_project_v4';
const STORAGE_HISTORY_KEY = 'draughtSurvey_history_v4';
const STORAGE_SIGNATURE_KEY = 'draughtSurvey_burhanSignature_v1';

interface SurveyContextValue {
  project: SurveyProject;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  activeStageId: string;
  setActiveStageId: (id: string) => void;
  hydroRows: HydroRow[];
  hydroAnomalies: HydroAnomaly[];
  stageResults: Record<string, StageResult>;
  orderedResults: StageResult[];
  initialResult: StageResult | null;
  finalResult: StageResult | null;
  constant: number;
  initialCargoPlusConstant: number;
  cargo: number;
  blDiscrepancy: DiscrepancyResult;
  shoreDiscrepancy: DiscrepancyResult;
  history: SurveyHistoryItem[];
  toastState: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  updateProjectMeta: (
    patch: Partial<
      Pick<
        SurveyProject,
        'operation' | 'targetQty' | 'shoreScaleQty' | 'tolerancePercent' | 'roundingMode' | 'roundDecimals'
      >
    >
  ) => void;
  updateVessel: (patch: Partial<VesselParticulars>) => void;
  setHydroRaw: (raw: string) => void;
  upsertHydroRows: (rows: HydroRowUpsert[]) => void;
  updateStage: (stageId: string, patch: Partial<StageInput>) => void;
  syncPortToStarboard: (stageId: string, section: 'fwd' | 'mid' | 'aft' | 'all') => void;
  copyDeductiblesFromInitial: (targetStageId: string) => void;
  addIntermediateStage: () => void;
  removeStage: (stageId: string) => void;
  addTimeLog: () => void;
  updateTimeLog: (id: string, patch: Partial<TimeLogItem>) => void;
  removeTimeLog: (id: string) => void;
  loadDemoPreset: (presetId: 'splendor-taichung' | 'iris-triumph') => void;
  applyVesselPresetOnly: (presetId: string) => void;
  createNewVessel: (vesselName: string, keepHydro: boolean) => void;
  resetProject: () => void;
  saveCurrentToHistory: (notify?: boolean) => void;
  loadFromHistory: (id: string) => void;
  deleteFromHistory: (id: string) => void;
  importProjectJson: (jsonText: string) => boolean;
  updateDocumentSection: <
    K extends Exclude<keyof DocumentTextOverrides, 'showStamp' | 'burhanudinSignaturePng'>
  >(
    section: K,
    patch: Partial<DocumentTextOverrides[K]>
  ) => void;
  setShowStamp: (show: boolean) => void;
  setBurhanudinSignaturePng: (pngDataUrl: string | undefined) => void;
  resetDocumentSection: (
    section: Exclude<keyof DocumentTextOverrides, 'showStamp' | 'burhanudinSignaturePng'>
  ) => void;
}

const SurveyContext = createContext<SurveyContextValue | null>(null);

function loadSavedBurhanSignature(): string | undefined {
  try {
    return sanitizeSignatureDataUrl(localStorage.getItem(STORAGE_SIGNATURE_KEY));
  } catch {
    return undefined;
  }
}

/**
 * Strip base64 signature PNG from persisted project/history snapshots so
 * localStorage only stores the signature once in STORAGE_SIGNATURE_KEY.
 */
function stripSignatureForStorage(proj: SurveyProject): SurveyProject {
  if (!proj.documents?.burhanudinSignaturePng) return proj;
  return {
    ...proj,
    documents: {
      ...proj.documents,
      burhanudinSignaturePng: undefined
    }
  };
}

function normalizeProject(proj: SurveyProject): SurveyProject {
  const resolvedChiefOfficer =
    proj.vessel.chiefOfficerName ??
    proj.documents?.draftStatement?.chiefOfficerName ??
    'ZARRAGA FRANCISCO SUMAGUE';
  const mergedDocs = mergeDocumentOverrides(
    proj.documents,
    proj.operation,
    proj.vessel.reportNumber,
    proj.vessel.surveyorName || 'M. BURHANUDIN',
    resolvedChiefOfficer
  );
  if (!mergedDocs.burhanudinSignaturePng) {
    mergedDocs.burhanudinSignaturePng = loadSavedBurhanSignature();
  }
  const upgradedHydro = proj.hydroRaw?.trim().startsWith('2.00 3509.16 18.69 123.06 -2.83')
    ? DEFAULT_HYDRO_TEXT
    : proj.hydroRaw;
  const syncedStages = Array.isArray(proj.stages)
    ? proj.stages.map((st) => {
        if (st.deductibleMode === 'summary' && hasTankSummaryMismatch(st)) {
          return {
            ...st,
            tanks: syncTanksFromSummaryLiquids(st.tanks, st.summaryLiquids)
          };
        }
        if (st.deductibleMode === 'detailed') {
          return {
            ...st,
            summaryLiquids: syncSummaryLiquidsFromTanks(st.tanks)
          };
        }
        return st;
      })
    : proj.stages;

  return {
    ...proj,
    stages: syncedStages,
    vessel: {
      ...proj.vessel,
      keelThickness: proj.vessel.keelThickness ?? 0,
      chiefOfficerName: resolvedChiefOfficer
    },
    hydroRaw: upgradedHydro,
    documents: mergedDocs
  };
}

function loadInitialProject(): SurveyProject {
  try {
    const raw = localStorage.getItem(STORAGE_PROJECT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SurveyProject;
      if (parsed && parsed.vessel && Array.isArray(parsed.stages) && parsed.stages.length >= 2) {
        return normalizeProject(parsed);
      }
    }
  } catch {
    // ignore corrupted storage
  }
  return normalizeProject(createIrisTriumphExcelProject());
}

function loadHistory(): SurveyHistoryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SurveyHistoryItem[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export const SurveyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [project, setProject] = useState<SurveyProject>(loadInitialProject);
  const [history, setHistory] = useState<SurveyHistoryItem[]>(loadHistory);
  const [activeTab, setActiveTab] = useState<NavTab>('survey');
  const [activeStageId, setActiveStageId] = useState<string>(
    () => project.stages[0]?.id ?? 'stage_initial'
  );
  const [toastState, setToastState] = useState<ToastMessage | null>(null);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    setToastState({ id: Date.now(), text, tone });
  }, []);

  useEffect(() => {
    if (!toastState) return;
    const t = setTimeout(() => setToastState(null), 2800);
    return () => clearTimeout(t);
  }, [toastState]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROJECT_KEY, JSON.stringify(stripSignatureForStorage(project)));
    } catch {
      showToast('Penyimpanan lokal browser penuh. Ekspor JSON backup atau hapus riwayat lama.', 'warning');
    }
  }, [project, showToast]);

  useEffect(() => {
    try {
      const compactHistory = history.map((item) => ({
        ...item,
        project: stripSignatureForStorage(item.project)
      }));
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(compactHistory));
    } catch {
      showToast('Gagal menyimpan riwayat: penyimpanan lokal penuh.', 'warning');
    }
  }, [history, showToast]);

  const hydroRows = useMemo(() => parseHydroTable(project.hydroRaw), [project.hydroRaw]);
  const hydroAnomalies = useMemo(() => detectHydroAnomalies(hydroRows), [hydroRows]);

  const { stageResults, orderedResults, initialResult, finalResult } = useMemo(() => {
    const map: Record<string, StageResult> = {};
    const list: StageResult[] = [];
    for (const st of project.stages) {
      const res = calculateStageResult(
        st,
        project.vessel,
        hydroRows,
        project.roundingMode,
        project.roundDecimals
      );
      map[st.id] = res;
      list.push(res);
    }
    const init = list.find((s) => s.kind === 'initial') ?? list[0] ?? null;
    const fin = [...list].reverse().find((s) => s.kind === 'final') ?? list[list.length - 1] ?? null;
    return { stageResults: map, orderedResults: list, initialResult: init, finalResult: fin };
  }, [project.stages, project.vessel, hydroRows, project.roundingMode, project.roundDecimals]);

  const constant = useMemo(() => {
    if (!initialResult) return 0;
    return computeSurveyConstant(
      initialResult.netDispl,
      finalResult?.netDispl ?? 0,
      toNumber(project.vessel.lightShip),
      project.operation,
      project.roundingMode,
      project.roundDecimals
    );
  }, [
    initialResult,
    finalResult,
    project.vessel.lightShip,
    project.operation,
    project.roundingMode,
    project.roundDecimals
  ]);

  const initialCargoPlusConstant = useMemo(() => {
    if (!initialResult) return 0;
    return computeDischargingCargoPlusConstant(
      initialResult.netDispl,
      toNumber(project.vessel.lightShip),
      project.roundingMode,
      project.roundDecimals
    );
  }, [initialResult, project.vessel.lightShip, project.roundingMode, project.roundDecimals]);

  const cargo = useMemo(() => {
    if (!initialResult || !finalResult) return 0;
    return computeCargoQuantity(
      initialResult.netDispl,
      finalResult.netDispl,
      project.operation,
      project.roundingMode,
      project.roundDecimals
    );
  }, [initialResult, finalResult, project.operation, project.roundingMode, project.roundDecimals]);

  const blDiscrepancy = useMemo(
    () =>
      evaluateDiscrepancy(
        cargo,
        toNumber(project.targetQty),
        project.tolerancePercent,
        project.roundingMode,
        project.roundDecimals
      ),
    [cargo, project.targetQty, project.tolerancePercent, project.roundingMode, project.roundDecimals]
  );

  const shoreDiscrepancy = useMemo(
    () =>
      evaluateDiscrepancy(
        cargo,
        toNumber(project.shoreScaleQty),
        project.tolerancePercent,
        project.roundingMode,
        project.roundDecimals
      ),
    [cargo, project.shoreScaleQty, project.tolerancePercent, project.roundingMode, project.roundDecimals]
  );

  const updateProjectMeta = useCallback(
    (
      patch: Partial<
        Pick<
          SurveyProject,
          'operation' | 'targetQty' | 'shoreScaleQty' | 'tolerancePercent' | 'roundingMode' | 'roundDecimals'
        >
      >
    ) => {
      setProject((prev) => {
        let nextDocuments = prev.documents;
        if (patch.operation && patch.operation !== prev.operation) {
          const currentDocs = mergeDocumentOverrides(
            prev.documents,
            prev.operation,
            prev.vessel.reportNumber,
            prev.vessel.surveyorName,
            prev.vessel.chiefOfficerName
          );
          nextDocuments = syncOperationAcrossDocuments(currentDocs, patch.operation);
        }
        return {
          ...prev,
          ...patch,
          documents: nextDocuments,
          updatedAt: new Date().toISOString()
        };
      });
    },
    []
  );

  const updateVessel = useCallback((patch: Partial<VesselParticulars>) => {
    setProject((prev) => {
      const nextVessel = { ...prev.vessel, ...patch };
      let nextDocuments = prev.documents;

      const needsDocSync =
        patch.chiefOfficerName !== undefined ||
        patch.surveyorName !== undefined ||
        patch.reportNumber !== undefined;

      if (needsDocSync) {
        let currentDocs = mergeDocumentOverrides(
          prev.documents,
          prev.operation,
          nextVessel.reportNumber,
          nextVessel.surveyorName,
          nextVessel.chiefOfficerName
        );
        if (patch.chiefOfficerName !== undefined) {
          currentDocs = syncChiefOfficerAcrossDocuments(currentDocs, patch.chiefOfficerName);
        }
        if (patch.surveyorName !== undefined) {
          currentDocs = syncSurveyorAcrossDocuments(currentDocs, patch.surveyorName);
        }
        if (patch.reportNumber !== undefined) {
          const prevAutoLetterNo = prev.vessel.reportNumber
            ? `ST/${prev.vessel.reportNumber}`
            : 'ST/OMI/DS/001';
          if (currentDocs.assignmentLetter.letterNo === prevAutoLetterNo) {
            currentDocs = {
              ...currentDocs,
              assignmentLetter: {
                ...currentDocs.assignmentLetter,
                letterNo: patch.reportNumber ? `ST/${patch.reportNumber}` : 'ST/OMI/DS/001'
              }
            };
          }
        }
        nextDocuments = currentDocs;
      }

      return {
        ...prev,
        vessel: nextVessel,
        documents: nextDocuments,
        updatedAt: new Date().toISOString()
      };
    });
  }, []);

  const setHydroRaw = useCallback((raw: string) => {
    setProject((prev) => ({ ...prev, hydroRaw: raw, updatedAt: new Date().toISOString() }));
  }, []);

  const upsertHydroRows = useCallback(
    (rows: HydroRowUpsert[]) => {
      setProject((prev) => ({
        ...prev,
        hydroRaw: upsertHydroRowsInText(prev.hydroRaw, rows),
        updatedAt: new Date().toISOString()
      }));
      showToast(`${rows.length} baris tabel hidrostatik disimpan & diurutkan.`, 'success');
    },
    [showToast]
  );

  const updateStage = useCallback((stageId: string, patch: Partial<StageInput>) => {
    setProject((prev) => ({
      ...prev,
      stages: prev.stages.map((st) => {
        if (st.id !== stageId) return st;
        const nextStage: StageInput = { ...st, ...patch };

        // Automatic 2-way synchronization between Tab 2 (Ringkas Total) <-> Tab 3 (Tank Sounding) <-> Tab 4 (Docs)
        if (patch.tanks && !patch.summaryLiquids) {
          nextStage.summaryLiquids = syncSummaryLiquidsFromTanks(patch.tanks);
        } else if (patch.summaryLiquids && !patch.tanks) {
          nextStage.tanks = syncTanksFromSummaryLiquids(st.tanks, patch.summaryLiquids);
        } else if (patch.deductibleMode === 'summary' && hasTankSummaryMismatch(nextStage)) {
          nextStage.tanks = syncTanksFromSummaryLiquids(nextStage.tanks, nextStage.summaryLiquids);
        } else if (patch.deductibleMode === 'detailed') {
          nextStage.summaryLiquids = syncSummaryLiquidsFromTanks(nextStage.tanks);
        }

        return nextStage;
      }),
      updatedAt: new Date().toISOString()
    }));
  }, []);

  const syncPortToStarboard = useCallback(
    (stageId: string, section: 'fwd' | 'mid' | 'aft' | 'all') => {
      setProject((prev) => ({
        ...prev,
        stages: prev.stages.map((st) => {
          if (st.id !== stageId) return st;
          const next = { ...st };
          if (section === 'fwd' || section === 'all') next.dfs = next.dfp;
          if (section === 'mid' || section === 'all') next.dms = next.dmp;
          if (section === 'aft' || section === 'all') next.das = next.dap;
          return next;
        }),
        updatedAt: new Date().toISOString()
      }));
      showToast('Nilai Port disalin ke Starboard (P = S).', 'success');
    },
    [showToast]
  );

  const copyDeductiblesFromInitial = useCallback(
    (targetStageId: string) => {
      setProject((prev) => {
        const initStage = prev.stages.find((s) => s.kind === 'initial') ?? prev.stages[0];
        if (!initStage || initStage.id === targetStageId) return prev;
        return {
          ...prev,
          stages: prev.stages.map((st) =>
            st.id === targetStageId
              ? {
                  ...st,
                  density: initStage.density,
                  deductibleMode: initStage.deductibleMode,
                  summaryLiquids: { ...initStage.summaryLiquids },
                  tanks: initStage.tanks.map((t) => ({ ...t }))
                }
              : st
          ),
          updatedAt: new Date().toISOString()
        };
      });
      showToast('Data density & tangki disalin dari Initial.', 'success');
    },
    [showToast]
  );

  const addIntermediateStage = useCallback(() => {
    const newId = `stage_int_${Date.now()}`;
    setProject((prev) => {
      const intCount = prev.stages.filter((s) => s.kind === 'intermediate').length + 1;
      const initStage = prev.stages.find((s) => s.kind === 'initial') ?? prev.stages[0];
      const newStage: StageInput = {
        id: newId,
        kind: 'intermediate',
        label: `Intermediate #${intCount}`,
        date: new Date().toISOString().slice(0, 10),
        timeRange: '',
        weatherRemarks: '',
        dfp: '',
        dfs: '',
        dmp: '',
        dms: '',
        dap: '',
        das: '',
        density: initStage?.density ?? 1.016,
        deductibleMode: 'summary',
        summaryLiquids: initStage ? { ...initStage.summaryLiquids } : { bw: 0, fw: 0, fo: 0, do: 0, lo: 0, others: 0 },
        tanks: createDefaultTanks()
      };
      const finalIdx = prev.stages.findIndex((s) => s.kind === 'final');
      const nextStages = [...prev.stages];
      if (finalIdx >= 0) {
        nextStages.splice(finalIdx, 0, newStage);
      } else {
        nextStages.push(newStage);
      }
      return { ...prev, stages: nextStages, updatedAt: new Date().toISOString() };
    });
    setActiveStageId(newId);
    showToast('Stage Intermediate ditambahkan.', 'success');
  }, [showToast]);

  const removeStage = useCallback(
    (stageId: string) => {
      let fallbackStageId = 'stage_initial';
      setProject((prev) => {
        const target = prev.stages.find((s) => s.id === stageId);
        if (!target || target.kind !== 'intermediate') return prev;
        const filtered = prev.stages.filter((s) => s.id !== stageId);
        fallbackStageId = filtered[0]?.id ?? 'stage_initial';
        return { ...prev, stages: filtered, updatedAt: new Date().toISOString() };
      });
      setActiveStageId(fallbackStageId);
      showToast('Stage Intermediate dihapus.', 'info');
    },
    [showToast]
  );

  const addTimeLog = useCallback(() => {
    setProject((prev) => ({
      ...prev,
      timeLogs: [
        ...prev.timeLogs,
        {
          id: `tl_${Date.now()}`,
          occurrence: '',
          date: new Date().toISOString().slice(0, 10),
          time: ''
        }
      ],
      updatedAt: new Date().toISOString()
    }));
  }, []);

  const updateTimeLog = useCallback((id: string, patch: Partial<TimeLogItem>) => {
    setProject((prev) => ({
      ...prev,
      timeLogs: prev.timeLogs.map((row) => (row.id === id ? { ...row, ...patch } : row)),
      updatedAt: new Date().toISOString()
    }));
  }, []);

  const removeTimeLog = useCallback((id: string) => {
    setProject((prev) => ({
      ...prev,
      timeLogs: prev.timeLogs.filter((row) => row.id !== id),
      updatedAt: new Date().toISOString()
    }));
  }, []);

  const saveCurrentToHistory = useCallback(
    (notify = true) => {
      const vName = project.vessel.vesselName.trim();
      if (!vName) {
        if (notify) showToast('Isi nama kapal terlebih dahulu sebelum menyimpan.', 'warning');
        return;
      }
      const entry: SurveyHistoryItem = {
        id: `hist_${Date.now()}`,
        savedAt: new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
        vesselName: vName,
        reportNumber: project.vessel.reportNumber,
        operation: project.operation,
        initNet: initialResult?.netDispl ?? 0,
        finalNet: finalResult?.netDispl ?? 0,
        constant,
        cargo,
        project: stripSignatureForStorage(JSON.parse(JSON.stringify(project)) as SurveyProject)
      };
      setHistory((prev) => [entry, ...prev].slice(0, 50));
      if (notify) showToast(`Data "${vName}" tersimpan ke History.`, 'success');
    },
    [project, initialResult, finalResult, constant, cargo, showToast]
  );

  const loadFromHistory = useCallback(
    (id: string) => {
      const found = history.find((item) => item.id === id);
      if (!found) return;
      const cloned = normalizeProject(JSON.parse(JSON.stringify(found.project)) as SurveyProject);
      setProject(cloned);
      setActiveStageId(cloned.stages[0]?.id ?? 'stage_initial');
      setActiveTab('survey');
      showToast(`Memuat data "${found.vesselName}".`, 'success');
    },
    [history, showToast]
  );

  const deleteFromHistory = useCallback(
    (id: string) => {
      setHistory((prev) => prev.filter((item) => item.id !== id));
      showToast('Item riwayat dihapus.', 'info');
    },
    [showToast]
  );

  const loadDemoPreset = useCallback(
    (presetId: 'splendor-taichung' | 'iris-triumph') => {
      const next = normalizeProject(
        presetId === 'iris-triumph' ? createIrisTriumphExcelProject() : createSplendorDemoProject()
      );
      setProject(next);
      setActiveStageId(next.stages[0]?.id ?? 'stage_initial');
      showToast(`Dataset contoh "${next.vessel.vesselName}" dimuat.`, 'success');
    },
    [showToast]
  );

  const applyVesselPresetOnly = useCallback(
    (presetId: string) => {
      const preset = VESSEL_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      setProject((prev) =>
        normalizeProject({
          ...prev,
          vessel: { ...preset.vessel },
          hydroRaw: preset.hydroRaw,
          documents: createDefaultDocumentOverrides(
            prev.operation,
            preset.vessel.reportNumber,
            preset.vessel.surveyorName,
            preset.vessel.chiefOfficerName
          ),
          updatedAt: new Date().toISOString()
        })
      );
      showToast(`Profil & tabel "${preset.name}" diterapkan.`, 'success');
    },
    [showToast]
  );

  const createNewVessel = useCallback(
    (vesselName: string, keepHydro: boolean) => {
      const trimmed = vesselName.trim();
      if (!trimmed) {
        showToast('Masukkan nama kapal baru.', 'warning');
        return;
      }
      if (project.vessel.vesselName.trim()) {
        saveCurrentToHistory(false);
      }
      const blank = normalizeProject(createBlankProject(trimmed, keepHydro ? project : undefined));
      setProject(blank);
      setActiveStageId(blank.stages[0].id);
      setActiveTab('vessel');
      showToast(`Kapal aktif disimpan. Membuka "${trimmed}".`, 'success');
    },
    [project, saveCurrentToHistory, showToast]
  );

  const resetProject = useCallback(() => {
    const blank = normalizeProject(createBlankProject(''));
    setProject(blank);
    setActiveStageId(blank.stages[0].id);
    showToast('Seluruh input survei dikosongkan.', 'info');
  }, [showToast]);

  const importProjectJson = useCallback(
    (jsonText: string): boolean => {
      const validated = validateAndSanitizeProjectJson(jsonText);
      if (!validated.ok) {
        showToast(validated.error, 'danger');
        return false;
      }
      const normalized = normalizeProject(validated.project);
      setProject(normalized);
      setActiveStageId(normalized.stages[0].id);
      setActiveTab('survey');
      showToast(`Berhasil impor data "${normalized.vessel.vesselName || 'Vessel'}".`, 'success');
      return true;
    },
    [showToast]
  );

  const updateDocumentSection = useCallback(
    <K extends Exclude<keyof DocumentTextOverrides, 'showStamp' | 'burhanudinSignaturePng'>>(
      section: K,
      patch: Partial<DocumentTextOverrides[K]>
    ) => {
      setProject((prev) => {
        const currentDocs = mergeDocumentOverrides(
          prev.documents,
          prev.operation,
          prev.vessel.reportNumber,
          prev.vessel.surveyorName,
          prev.vessel.chiefOfficerName
        );
        return {
          ...prev,
          documents: {
            ...currentDocs,
            [section]: { ...currentDocs[section], ...patch }
          },
          updatedAt: new Date().toISOString()
        };
      });
    },
    []
  );

  const setShowStamp = useCallback((show: boolean) => {
    setProject((prev) => {
      const currentDocs = mergeDocumentOverrides(
        prev.documents,
        prev.operation,
        prev.vessel.reportNumber,
        prev.vessel.surveyorName,
        prev.vessel.chiefOfficerName
      );
      return {
        ...prev,
        documents: { ...currentDocs, showStamp: show },
        updatedAt: new Date().toISOString()
      };
    });
  }, []);

  const setBurhanudinSignaturePng = useCallback(
    (pngDataUrl: string | undefined) => {
      const safePng = pngDataUrl ? sanitizeSignatureDataUrl(pngDataUrl) : undefined;
      try {
        if (safePng) {
          localStorage.setItem(STORAGE_SIGNATURE_KEY, safePng);
        } else {
          localStorage.removeItem(STORAGE_SIGNATURE_KEY);
        }
      } catch {
        showToast('Gagal menyimpan TTD ke browser (storage penuh).', 'warning');
      }
      setProject((prev) => {
        const currentDocs = mergeDocumentOverrides(
          prev.documents,
          prev.operation,
          prev.vessel.reportNumber,
          prev.vessel.surveyorName,
          prev.vessel.chiefOfficerName
        );
        return {
          ...prev,
          documents: { ...currentDocs, burhanudinSignaturePng: safePng },
          updatedAt: new Date().toISOString()
        };
      });
      showToast(
        safePng
          ? 'Tanda tangan digital PNG surveyor tersimpan.'
          : 'Tanda tangan digital surveyor dihapus.',
        safePng ? 'success' : 'info'
      );
    },
    [showToast]
  );

  const resetDocumentSection = useCallback(
    (section: Exclude<keyof DocumentTextOverrides, 'showStamp' | 'burhanudinSignaturePng'>) => {
      setProject((prev) => {
        const currentDocs = mergeDocumentOverrides(
          prev.documents,
          prev.operation,
          prev.vessel.reportNumber,
          prev.vessel.surveyorName,
          prev.vessel.chiefOfficerName
        );
        const defaults = createDefaultDocumentOverrides(
          prev.operation,
          prev.vessel.reportNumber,
          prev.vessel.surveyorName,
          prev.vessel.chiefOfficerName
        );
        return {
          ...prev,
          documents: {
            ...currentDocs,
            [section]: defaults[section]
          },
          updatedAt: new Date().toISOString()
        };
      });
      showToast('Teks dokumen dikembalikan ke template standar.', 'info');
    },
    [showToast]
  );

  const value: SurveyContextValue = {
    project,
    activeTab,
    setActiveTab,
    activeStageId,
    setActiveStageId,
    hydroRows,
    hydroAnomalies,
    stageResults,
    orderedResults,
    initialResult,
    finalResult,
    constant,
    initialCargoPlusConstant,
    cargo,
    blDiscrepancy,
    shoreDiscrepancy,
    history,
    toastState,
    showToast,
    updateProjectMeta,
    updateVessel,
    setHydroRaw,
    upsertHydroRows,
    updateStage,
    syncPortToStarboard,
    copyDeductiblesFromInitial,
    addIntermediateStage,
    removeStage,
    addTimeLog,
    updateTimeLog,
    removeTimeLog,
    loadDemoPreset,
    applyVesselPresetOnly,
    createNewVessel,
    resetProject,
    saveCurrentToHistory,
    loadFromHistory,
    deleteFromHistory,
    importProjectJson,
    updateDocumentSection,
    setShowStamp,
    setBurhanudinSignaturePng,
    resetDocumentSection
  };

  return <SurveyContext.Provider value={value}>{children}</SurveyContext.Provider>;
};

export function useSurvey(): SurveyContextValue {
  const ctx = useContext(SurveyContext);
  if (!ctx) throw new Error('useSurvey must be used inside SurveyProvider');
  return ctx;
}
