import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import {
  AlertTriangle,
  BookOpen,
  Calculator,
  Compass,
  Info,
  Sparkles,
  X
} from 'lucide-react';
import {
  computeCargoQuantity,
  estimateTargetDraft,
  formatNum,
  formatSigned,
  toNumber
} from '../../core/calculations';
import { useSurvey } from '../../store/useSurveyStore';
import { NumericInput } from './NumericInput';
import { StatusBadge } from './StatusBadge';

export type GuideDrawerTab = 'calculator' | 'formulas';

export const GUIDE_DRAWER_EVENT = 'draughtSurvey:openGuideDrawer';

export function openFormulaGuideDrawer(tab: GuideDrawerTab = 'calculator'): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<GuideDrawerTab>(GUIDE_DRAWER_EVENT, { detail: tab }));
}

interface FormulaGuideDrawerProps {
  open: boolean;
  initialTab?: GuideDrawerTab;
  onClose: () => void;
}

export const FormulaGuideDrawer: React.FC<FormulaGuideDrawerProps> = ({
  open,
  initialTab = 'calculator',
  onClose
}) => {
  const { project, activeStageId, stageResults, initialResult, hydroRows } = useSurvey();
  const [tab, setTab] = useState<GuideDrawerTab>(initialTab);

  // Draft Target Calculator local inputs
  const [baseStageId, setBaseStageId] = useState<string>(activeStageId);
  const [remainingCargo, setRemainingCargo] = useState<number | ''>('');
  const [plannedLiquidDelta, setPlannedLiquidDelta] = useState<number | ''>(0);
  const [targetDensity, setTargetDensity] = useState<number | ''>('');

  // Quick LCF AP/FP Converter local inputs
  const [lcfRefMode, setLcfRefMode] = useState<'from_ap' | 'from_fp'>('from_ap');
  const [lcfInputVal, setLcfInputVal] = useState<number | ''>('');

  const dec = project.roundDecimals;
  const targetQty = toNumber(project.targetQty);

  // Sync active tab & default base stage when drawer opens
  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    const chosenId = stageResults[activeStageId]
      ? activeStageId
      : project.stages[project.stages.length - 1]?.id ?? project.stages[0]?.id ?? '';
    setBaseStageId(chosenId);

    const chosenRes = stageResults[chosenId];
    if (chosenRes) {
      setTargetDensity(chosenRes.density);
      if (targetQty > 0 && initialResult) {
        const cargoNow =
          chosenRes.id === initialResult.id
            ? 0
            : computeCargoQuantity(
                initialResult.netDispl,
                chosenRes.netDispl,
                project.operation,
                project.roundingMode,
                dec
              );
        const bal = Math.max(0, Number((targetQty - cargoNow).toFixed(dec)));
        setRemainingCargo(bal > 0 ? bal : 500);
      } else {
        setRemainingCargo(500);
      }
    }
    setPlannedLiquidDelta(0);
  }, [open, initialTab, activeStageId, stageResults, project.stages, project.operation, project.roundingMode, targetQty, initialResult, dec]);

  const baseRes = stageResults[baseStageId] ?? stageResults[activeStageId] ?? initialResult;

  const baseCargoSoFar = useMemo(() => {
    if (!baseRes || !initialResult) return 0;
    if (baseRes.id === initialResult.id) return 0;
    return computeCargoQuantity(
      initialResult.netDispl,
      baseRes.netDispl,
      project.operation,
      project.roundingMode,
      dec
    );
  }, [baseRes, initialResult, project.operation, project.roundingMode, dec]);

  const balanceFromBl = targetQty > 0 ? Math.max(0, Number((targetQty - baseCargoSoFar).toFixed(dec))) : 0;

  const draftEstimate = useMemo(() => {
    if (!baseRes) return null;
    const rem = Math.max(0, toNumber(remainingCargo, 0));
    const liqDelta = toNumber(plannedLiquidDelta, 0);
    const dens = toNumber(targetDensity, baseRes.density || project.vessel.standardDensity);
    return estimateTargetDraft({
      operation: project.operation,
      currentQMean: baseRes.qMean,
      currentDisplDens: baseRes.displDens,
      currentTpc: baseRes.tpc,
      observedDensity: dens,
      standardDensity: project.vessel.standardDensity || 1.025,
      remainingCargoMt: rem,
      plannedLiquidDeltaMt: liqDelta,
      hydroRows
    });
  }, [
    baseRes,
    remainingCargo,
    plannedLiquidDelta,
    targetDensity,
    project.operation,
    project.vessel.standardDensity,
    hydroRows
  ]);

  const lpp = toNumber(project.vessel.lpp);
  const convertedLcfMid = useMemo(() => {
    if (lpp <= 0 || lcfInputVal === '') return null;
    const raw = toNumber(lcfInputVal);
    return lcfRefMode === 'from_ap' ? lpp / 2 - raw : raw - lpp / 2;
  }, [lpp, lcfInputVal, lcfRefMode]);

  return (
    <AnimatePresence>
      {open && (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[2px] no-print"
          onClick={onClose}
        >
          <m.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl h-full bg-white shadow-2xl border-l border-slate-200 flex flex-col"
          >
            {/* Header */}
            <div className="px-4 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4 text-blue-400" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-extrabold truncate">
                    Panduan Rumus &amp; Kalkulator Bantu
                  </h2>
                  <p className="text-[11px] text-slate-400 truncate">
                    Referensi cepat Draught Survey &amp; estimasi Draft Target
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
                aria-label="Tutup drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tab Switcher */}
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 shrink-0">
              <div className="grid grid-cols-2 gap-1 bg-slate-200/70 p-1 rounded-lg text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setTab('calculator')}
                  className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md transition ${
                    tab === 'calculator'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Calculator className="w-3.5 h-3.5" />
                  <span>Kalkulator Draft Target</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('formulas')}
                  className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md transition ${
                    tab === 'formulas'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Rumus &amp; Istilah Draft</span>
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
              {tab === 'calculator' ? (
                <>
                  {/* Draft Target Estimator Card */}
                  <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                    <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                      <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
                        <Compass className="w-4 h-4 text-blue-600" />
                        <span>
                          Estimasi Draft Target ({project.operation === 'loading' ? 'Loading' : 'Discharging'})
                        </span>
                      </div>
                      {targetQty > 0 && (
                        <button
                          type="button"
                          onClick={() => setRemainingCargo(balanceFromBl)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[10px] font-bold"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Pakai Sisa B/L ({formatNum(balanceFromBl, dec)} MT)</span>
                        </button>
                      )}
                    </div>

                    <div className="p-3.5 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-slate-600">
                            Stage Kondisi Saat Ini
                          </label>
                          <select
                            value={baseStageId}
                            onChange={(e) => {
                              const nextId = e.target.value;
                              setBaseStageId(nextId);
                              const nextRes = stageResults[nextId];
                              if (nextRes) setTargetDensity(nextRes.density);
                            }}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold focus:outline-none focus:border-blue-600"
                          >
                            {project.stages.map((st) => {
                              const res = stageResults[st.id];
                              return (
                                <option key={st.id} value={st.id}>
                                  {st.label} (dMf {formatNum(res?.qMean ?? 0, 3)} m)
                                </option>
                              );
                            })}
                          </select>
                        </div>

                        <NumericInput
                          label={`Sisa Muatan (${project.operation === 'loading' ? 'Akan Dimuat' : 'Akan Dibongkar'})`}
                          unit="MT"
                          highlight
                          value={remainingCargo}
                          onChange={setRemainingCargo}
                          placeholder="500.000"
                        />

                        <NumericInput
                          label="Rencana Δ Ballast / Liquids"
                          unit="MT"
                          value={plannedLiquidDelta}
                          onChange={setPlannedLiquidDelta}
                          hint="Negatif (-) jika buang ballast, positif (+) jika tambah"
                        />

                        <NumericInput
                          label="Density Air Pelabuhan"
                          unit="t/m³"
                          step="0.0001"
                          value={targetDensity}
                          onChange={setTargetDensity}
                          placeholder="1.0160"
                        />
                      </div>

                      {draftEstimate && (
                        <div className="space-y-2.5 pt-2 border-t border-slate-100">
                          <div className="grid grid-cols-2 gap-2.5">
                            <div className="rounded-xl bg-slate-900 text-white p-3">
                              <div className="text-[10px] font-bold uppercase text-slate-400">
                                Estimasi Draft Target (dMf)
                              </div>
                              <div className="text-xl font-extrabold font-mono-num text-emerald-300 mt-0.5">
                                {formatNum(draftEstimate.targetQMean, 3)}{' '}
                                <span className="text-xs font-semibold text-slate-300">m</span>
                              </div>
                              <div className="text-[10px] font-mono-num text-slate-400 mt-0.5">
                                Saat ini: {formatNum(draftEstimate.currentQMean, 3)} m
                              </div>
                            </div>

                            <div className="rounded-xl bg-blue-50 border border-blue-200 p-3">
                              <div className="text-[10px] font-bold uppercase text-blue-700">
                                Perubahan Draft (Δ Draft)
                              </div>
                              <div className="text-xl font-extrabold font-mono-num text-blue-900 mt-0.5">
                                {formatSigned(draftEstimate.deltaDraftCm, 1)}{' '}
                                <span className="text-xs font-semibold text-blue-700">cm</span>
                              </div>
                              <div className="text-[10px] font-mono-num text-blue-700 mt-0.5">
                                ({formatSigned(draftEstimate.deltaDraftM, 3)} m)
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <StatusBadge
                              tone={draftEstimate.method === 'hydro_table' ? 'success' : 'warning'}
                              dot
                            >
                              {draftEstimate.method === 'hydro_table'
                                ? 'Reverse Interpolasi Tabel Hidrostatik'
                                : 'Estimasi TPC (Di Luar Rentang Tabel)'}
                            </StatusBadge>
                            <span className="font-mono-num text-slate-600">
                              TPC Target: <strong>{formatNum(draftEstimate.tpcAtTarget, 2)}</strong> (Obs:{' '}
                              {formatNum(draftEstimate.tpcObserved, 2)})
                            </span>
                          </div>

                          <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 border border-slate-200 p-2.5 text-[11px] font-mono-num">
                            <div>
                              <div className="text-[9.5px] font-sans font-bold uppercase text-slate-500">
                                Displ. Kini (Obs)
                              </div>
                              <div className="font-bold text-slate-800">
                                {formatNum(draftEstimate.currentDisplDens, 2)} MT
                              </div>
                            </div>
                            <div>
                              <div className="text-[9.5px] font-sans font-bold uppercase text-slate-500">
                                Displ. Target (Obs)
                              </div>
                              <div className="font-bold text-slate-900">
                                {formatNum(draftEstimate.targetDisplDens, 2)} MT
                              </div>
                            </div>
                            <div>
                              <div className="text-[9.5px] font-sans font-bold uppercase text-slate-500">
                                Target SW ({project.vessel.standardDensity})
                              </div>
                              <div className="font-bold text-blue-800">
                                {formatNum(draftEstimate.targetDisplSw, 2)} MT
                              </div>
                            </div>
                          </div>

                          {draftEstimate.outOfTableRange && (
                            <div className="flex items-start gap-2 p-2 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-[11px]">
                              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                              <span>
                                Displacement target berada di luar rentang Tabel Hidrostatik saat ini. Hasil dihitung menggunakan pendekatan TPC (asumsi trim konstan).
                              </span>
                            </div>
                          )}

                          <div className="flex items-start gap-1.5 text-[10.5px] text-slate-500">
                            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>
                              Catatan lapangan: Estimasi mengasumsikan kondisi trim &amp; hogging/sagging relatif tetap; cek ulang draf akhir setelah trimming selesai.
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quick LCF AP / FP Converter (Adapted from Excel Input Initial Row 42-44) */}
                  <div className="rounded-xl border border-slate-200 bg-white shadow-sm p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-extrabold text-slate-900">
                        Konverter Cepat LCF Besar (AP / FP → Midship)
                      </div>
                      <StatusBadge tone="neutral">LPP {formatNum(lpp, 2)} m</StatusBadge>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Jika buku hidrostatik mencantumkan LCF dari AP/FP (mis. <span className="font-mono-num">113.7 m</span> pada LPP <span className="font-mono-num">217 m</span>), konversi cepat ke acuan Midship (<span className="font-mono-num">LPP/2 = {formatNum(lpp / 2, 3)} m</span>):
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-slate-600">
                          Acuan di Buku Tabel
                        </label>
                        <select
                          value={lcfRefMode}
                          onChange={(e) => setLcfRefMode(e.target.value as 'from_ap' | 'from_fp')}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold"
                        >
                          <option value="from_ap">LCF dari AP (LPP/2 − LCF)</option>
                          <option value="from_fp">LCF dari FP (LCF − LPP/2)</option>
                        </select>
                      </div>
                      <NumericInput
                        label="Nilai LCF dari Tabel"
                        unit="m"
                        value={lcfInputVal}
                        onChange={setLcfInputVal}
                        placeholder={lpp > 0 ? (lpp / 2).toFixed(2) : '58.50'}
                      />
                    </div>
                    {convertedLcfMid !== null && (
                      <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 flex items-center justify-between font-mono-num">
                        <span className="font-sans font-semibold text-slate-600">
                          LCF dari Midship (+Aft / -Fwd):
                        </span>
                        <span className="font-extrabold text-blue-800">
                          {formatSigned(convertedLcfMid, 3)} m ({convertedLcfMid < 0 ? 'Forward' : convertedLcfMid > 0 ? 'Aft' : 'Midship'})
                        </span>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                /* Tab 2: Panduan Rumus & Istilah (Adapted from RUMUS ISTILAH DRAFT & Manual sheets) */
                <div className="space-y-3.5">
                  {/* 1. Sign Convention: Trim by Stern vs Trim by Head */}
                  <div className="rounded-xl border border-slate-200 overflow-hidden">
                    <div className="px-3.5 py-2 bg-slate-900 text-white font-bold text-[11px] uppercase tracking-wider">
                      1. Aturan Tanda Koreksi Bidang Tegak (Perpendicular)
                    </div>
                    <table className="w-full text-[11px] border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700 font-bold">
                          <th className="px-2.5 py-1.5 text-left border-b border-slate-200">Kondisi Trim</th>
                          <th className="px-2 py-1.5 text-center border-b border-slate-200">Fwd (FC)</th>
                          <th className="px-2 py-1.5 text-center border-b border-slate-200">Mid (MC)*</th>
                          <th className="px-2 py-1.5 text-center border-b border-slate-200">Aft (AC)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr>
                          <td className="px-2.5 py-2">
                            <div className="font-bold text-slate-900">Trim by Stern (+)</div>
                            <div className="text-[10px] text-slate-500">Berat belakang (Aft &gt; Fwd)</div>
                          </td>
                          <td className="px-2 py-2 text-center font-mono-num font-extrabold text-rose-700">
                            Negatif (−)
                          </td>
                          <td className="px-2 py-2 text-center font-mono-num font-extrabold text-rose-700">
                            Negatif (−)
                          </td>
                          <td className="px-2 py-2 text-center font-mono-num font-extrabold text-emerald-700">
                            Positif (+)
                          </td>
                        </tr>
                        <tr>
                          <td className="px-2.5 py-2">
                            <div className="font-bold text-slate-900">Trim by Head (−)</div>
                            <div className="text-[10px] text-slate-500">Berat depan (Fwd &gt; Aft)</div>
                          </td>
                          <td className="px-2 py-2 text-center font-mono-num font-extrabold text-emerald-700">
                            Positif (+)
                          </td>
                          <td className="px-2 py-2 text-center font-mono-num font-extrabold text-emerald-700">
                            Positif (+)
                          </td>
                          <td className="px-2 py-2 text-center font-mono-num font-extrabold text-rose-700">
                            Negatif (−)
                          </td>
                        </tr>
                      </tbody>
                    </table>
                    <div className="px-3 py-1.5 bg-slate-50 text-[10px] text-slate-500 border-t border-slate-200">
                      *Berlaku bila draft mark Fwd di belakang FPP (+dF), mark Aft di depan APP (+dA), dan mark Mid di belakang Midship (+dam).
                    </div>
                  </div>

                  {/* 2. Sign Convention: 1st Trim Correction (FTC) */}
                  <div className="rounded-xl border border-slate-200 overflow-hidden">
                    <div className="px-3.5 py-2 bg-slate-900 text-white font-bold text-[11px] uppercase tracking-wider">
                      2. Aturan Tanda 1st Trim Correction (FTC)
                    </div>
                    <table className="w-full text-[11px] border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700 font-bold">
                          <th className="px-2.5 py-1.5 text-left border-b border-slate-200">Trim Kapal</th>
                          <th className="px-2.5 py-1.5 text-center border-b border-slate-200">LCF di Depan Midship</th>
                          <th className="px-2.5 py-1.5 text-center border-b border-slate-200">LCF di Belakang Midship</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr>
                          <td className="px-2.5 py-2 font-bold">Trim by Stern (+)</td>
                          <td className="px-2.5 py-2 text-center font-mono-num font-extrabold text-rose-700">
                            FTC Negatif (−)
                          </td>
                          <td className="px-2.5 py-2 text-center font-mono-num font-extrabold text-emerald-700">
                            FTC Positif (+)
                          </td>
                        </tr>
                        <tr>
                          <td className="px-2.5 py-2 font-bold">Trim by Head (−)</td>
                          <td className="px-2.5 py-2 text-center font-mono-num font-extrabold text-emerald-700">
                            FTC Positif (+)
                          </td>
                          <td className="px-2.5 py-2 text-center font-mono-num font-extrabold text-rose-700">
                            FTC Negatif (−)
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* 3. Deflection: Hogging vs Sagging */}
                  <div className="rounded-xl border border-slate-200 p-3.5 space-y-2">
                    <div className="font-extrabold text-slate-900 uppercase text-[11px]">
                      3. Deflection (Hogging vs Sagging)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200">
                        <div className="font-extrabold text-amber-900">HOGGING (−)</div>
                        <p className="text-amber-950/80 mt-0.5 leading-snug">
                          Tengah kapal melengkung ke atas (<span className="font-mono-num font-bold">Mid &lt; AMD</span>). Konsentrasi berat berada di depan &amp; belakang.
                        </p>
                      </div>
                      <div className="p-2.5 rounded-lg bg-blue-50/70 border border-blue-200">
                        <div className="font-extrabold text-blue-900">SAGGING (+)</div>
                        <p className="text-blue-950/80 mt-0.5 leading-snug">
                          Tengah kapal melengkung ke bawah (<span className="font-mono-num font-bold">Mid &gt; AMD</span>). Konsentrasi berat berada di tengah (palka).
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 4. Complete Formula Reference */}
                  <div className="rounded-xl border border-slate-200 p-3.5 space-y-2.5">
                    <div className="font-extrabold text-slate-900 uppercase text-[11px]">
                      4. Urutan Rumus Standar Draught Survey
                    </div>
                    <div className="space-y-2 font-mono-num text-[11px]">
                      <FormulaItem
                        step="A. LBM (Length Between Marks)"
                        formula="LBM = LBP − (dF + dA)"
                      />
                      <FormulaItem
                        step="B. Koreksi Perpendicular (FC / MC / AC)"
                        formula="AppTrim = dA_mean − dF_mean | FC = −(dF × AppTrim)/LBM | AC = +(dA × AppTrim)/LBM"
                      />
                      <FormulaItem
                        step="C. Quarter Mean Draft (dMf / MMC)"
                        formula="AMD = (dF + dA)/2 → MoM = (AMD + dMid)/2 → dMf = (MoM + dMid)/2 − Keel"
                      />
                      <FormulaItem
                        step="D. Interpolasi Linear Hidrostatik"
                        formula="Y = Y₁ + ((dMf − D₁) / (D₂ − D₁)) × (Y₂ − Y₁)"
                      />
                      <FormulaItem
                        step="E. 1st Trim (FTC) & 2nd Trim (STC)"
                        formula="FTC = (TrueTrim × TPC × LCF_mid × 100) / LBP | STC = (TrueTrim² × ΔMTC × 50) / LBP"
                      />
                      <FormulaItem
                        step="F. Koreksi Density (Berat Jenis Air)"
                        formula="DensCorr = Displ_Trim × ((ρ_obs − 1.025) / 1.025)"
                      />
                      <FormulaItem
                        step="G. Net Displacement, Constant & Cargo"
                        formula="Net = Displ_Dens − TotalLiquids | Constant = Net_Empty − LightShip | Cargo = |Net_Final − Net_Initial|"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </m.aside>
        </m.div>
      )}
    </AnimatePresence>
  );
};

const FormulaItem: React.FC<{ step: string; formula: string }> = ({ step, formula }) => (
  <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
    <div className="font-sans font-bold text-slate-700 text-[10.5px]">{step}</div>
    <div className="text-slate-900 font-semibold mt-0.5 break-words">{formula}</div>
  </div>
);
