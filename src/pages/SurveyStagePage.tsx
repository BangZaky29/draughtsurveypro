import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  Copy,
  Droplets,
  Equal,
  Layers,
  Plus,
  Trash2,
  TrendingUp,
  Waves
} from 'lucide-react';
import { computeCargoQuantity, formatNum, formatSigned, toNumber } from '../core/calculations';
import { handleOfficeScopeKeyDown } from '../core/navigation/officeKeyboardNav';
import { useSurvey } from '../store/useSurveyStore';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { openFormulaGuideDrawer } from '../components/common/FormulaGuideDrawer';
import { NumericInput } from '../components/common/NumericInput';
import { SectionCard } from '../components/common/SectionCard';
import { StatusBadge } from '../components/common/StatusBadge';
import { LiveCalculationPanel } from '../components/survey/LiveCalculationPanel';

export const SurveyStagePage: React.FC = () => {
  const {
    project,
    activeStageId,
    setActiveStageId,
    stageResults,
    initialResult,
    updateStage,
    syncPortToStarboard,
    copyDeductiblesFromInitial,
    addIntermediateStage,
    removeStage,
    setActiveTab
  } = useSurvey();

  const [mobileSection, setMobileSection] = useState<'all' | 'fwd' | 'mid' | 'aft'>('all');
  const [stageToDelete, setStageToDelete] = useState<{ id: string; label: string } | null>(null);

  // Refs for rapid Enter-to-Next navigation across the 6 draft readings -> Observed Density
  const dfpRef = useRef<HTMLInputElement | null>(null);
  const dfsRef = useRef<HTMLInputElement | null>(null);
  const dmpRef = useRef<HTMLInputElement | null>(null);
  const dmsRef = useRef<HTMLInputElement | null>(null);
  const dapRef = useRef<HTMLInputElement | null>(null);
  const dasRef = useRef<HTMLInputElement | null>(null);
  const densityRef = useRef<HTMLInputElement | null>(null);

  const focusNext = (ref: React.RefObject<HTMLInputElement | null>) => {
    const el = ref.current;
    if (el) {
      el.focus();
      el.select();
    }
  };

  const stage = project.stages.find((s) => s.id === activeStageId) ?? project.stages[0];
  const result = stageResults[stage.id];
  const dec = project.roundDecimals;
  const targetQty = toNumber(project.targetQty);
  const stageCargoSoFar =
    stage.kind !== 'initial' && initialResult && result
      ? computeCargoQuantity(
          initialResult.netDispl,
          result.netDispl,
          project.operation,
          project.roundingMode,
          dec
        )
      : null;
  const balanceToTarget =
    stageCargoSoFar !== null && targetQty > 0 ? targetQty - stageCargoSoFar : null;
  const progressPct =
    stageCargoSoFar !== null && targetQty > 0
      ? Math.max(0, Math.min(100, (stageCargoSoFar / targetQty) * 100))
      : 0;

  const updateLiquid = (key: keyof typeof stage.summaryLiquids, val: number | '') => {
    updateStage(stage.id, {
      deductibleMode: 'summary',
      summaryLiquids: {
        ...stage.summaryLiquids,
        [key]: val === '' ? 0 : val
      }
    });
  };

  return (
    <div
      className="space-y-4"
      data-nav-scope="auto"
      onKeyDown={handleOfficeScopeKeyDown}
    >
      {/* Stage Switcher Bar (Initial / Intermediate / Final) */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          {project.stages.map((st) => {
            const isActive = st.id === stage.id;
            const stRes = stageResults[st.id];
            return (
              <div key={st.id} className="inline-flex items-center">
                <button
                  type="button"
                  onClick={() => setActiveStageId(st.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <span>{st.label}</span>
                  <span
                    className={`font-mono-num text-[11px] ${
                      isActive ? 'text-blue-300' : 'text-slate-500'
                    }`}
                  >
                    {formatNum(stRes?.netDispl ?? 0, project.roundDecimals)}
                  </span>
                </button>
                {st.kind === 'intermediate' && isActive && (
                  <button
                    type="button"
                    onClick={() => setStageToDelete({ id: st.id, label: st.label })}
                    title="Hapus Intermediate"
                    className="ml-1 p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={addIntermediateStage}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Intermediate</span>
        </button>
      </div>

      {/* Intermediate / Final Cargo Progress & Balance to Load Card */}
      {stageCargoSoFar !== null && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
              <TrendingUp className="w-4 h-4 text-blue-600" />
              <span>
                Progress {stage.label} ({project.operation === 'loading' ? 'Muatan Termuat' : 'Muatan Terbongkar'})
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {balanceToTarget !== null && (
                <StatusBadge tone={balanceToTarget <= 0 ? 'success' : 'info'}>
                  {balanceToTarget > 0
                    ? `Sisa Target: ${formatNum(balanceToTarget, dec)} MT`
                    : `Melebihi Target: +${formatNum(Math.abs(balanceToTarget), dec)} MT`}
                </StatusBadge>
              )}
              <button
                type="button"
                onClick={() => openFormulaGuideDrawer('calculator')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold transition"
              >
                <Calculator className="w-3 h-3" />
                <span>Estimasi Draft Target</span>
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono-num">
            <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-1.5">
              <div className="text-[10px] font-sans font-bold uppercase text-slate-500">
                Cargo {stage.label}
              </div>
              <div className="text-sm font-extrabold text-slate-900">
                {formatNum(stageCargoSoFar, dec)} MT
              </div>
            </div>
            {targetQty > 0 && (
              <>
                <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-1.5">
                  <div className="text-[10px] font-sans font-bold uppercase text-slate-500">
                    Target B/L
                  </div>
                  <div className="text-sm font-extrabold text-slate-700">
                    {formatNum(targetQty, dec)} MT
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-1 rounded-lg bg-blue-50/70 border border-blue-200 px-3 py-1.5">
                  <div className="text-[10px] font-sans font-bold uppercase text-blue-700">
                    Balance to {project.operation === 'loading' ? 'Load' : 'Discharge'}
                  </div>
                  <div className="text-sm font-extrabold text-blue-900">
                    {formatNum(balanceToTarget ?? 0, dec)} MT ({progressPct.toFixed(1)}%)
                  </div>
                </div>
              </>
            )}
          </div>
          {targetQty > 0 && (
            <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-blue-600 transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* Full-Width Stacked Workspace: Draft Reading -> Density & Deductibles -> Live Calculation */}
      <div className="space-y-4">
        {/* 6-Point Draft Reading */}
          <SectionCard
            title={`Pembacaan Draf — ${stage.label}`}
            subtitle="Ketik Port & Starboard (meter) • Shift+Enter (↓) & Shift+Panah (↑↓←→) pindah antar kolom."
            icon={<Layers className="w-4 h-4" />}
            rightSlot={
              <button
                type="button"
                onClick={() => syncPortToStarboard(stage.id, 'all')}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold transition"
              >
                <Equal className="w-3.5 h-3.5" />
                <span>Samakan P = S</span>
              </button>
            }
          >
            {/* Mobile Quick Filter (40px touch target) */}
            <div className="grid grid-cols-4 gap-1 mb-3 sm:hidden bg-slate-100 p-1 rounded-lg text-xs font-bold">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'fwd', label: 'Fwd' },
                  { id: 'mid', label: 'Mid' },
                  { id: 'aft', label: 'Aft' }
                ] as const
              ).map((seg) => (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setMobileSection(seg.id)}
                  className={`min-h-[38px] py-1.5 rounded-md transition ${
                    mobileSection === seg.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  {seg.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Forward */}
              {(mobileSection === 'all' || mobileSection === 'fwd') && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      Forward
                    </span>
                    <button
                      type="button"
                      onClick={() => syncPortToStarboard(stage.id, 'fwd')}
                      className="px-2 py-1 rounded bg-blue-50 hover:bg-blue-100 text-[11px] font-bold text-blue-700 transition"
                    >
                      P = S
                    </button>
                  </div>
                  <NumericInput
                    label="Port (m)"
                    value={stage.dfp}
                    inputRef={dfpRef}
                    enterKeyHint="next"
                    onEnterKey={() => focusNext(dfsRef)}
                    onChange={(v) => updateStage(stage.id, { dfp: v })}
                  />
                  <NumericInput
                    label="Starboard (m)"
                    value={stage.dfs}
                    inputRef={dfsRef}
                    enterKeyHint="next"
                    onEnterKey={() => focusNext(dmpRef)}
                    onChange={(v) => updateStage(stage.id, { dfs: v })}
                  />
                  <div className="pt-1 border-t border-slate-200 flex justify-between text-[11px] font-mono-num text-slate-600">
                    <span>Mean: {formatNum(result?.df ?? 0, 3)}</span>
                    <span>dF: {formatNum(result?.dF ?? 0, 3)}</span>
                  </div>
                  {result && Math.abs(result.listFwd) > 0.0005 && (
                    <div
                      className={`text-[10px] font-mono-num font-bold ${
                        Math.abs(result.listFwd) > 0.3
                          ? 'text-rose-700'
                          : Math.abs(result.listFwd) > 0.15
                          ? 'text-amber-700'
                          : 'text-slate-500'
                      }`}
                    >
                      List |P−S|: {formatNum(Math.abs(result.listFwd), 3)} m (
                      {result.listFwd > 0 ? 'Port' : 'Stbd'})
                    </div>
                  )}
                </div>
              )}

              {/* Midship */}
              {(mobileSection === 'all' || mobileSection === 'mid') && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      Midship
                    </span>
                    <button
                      type="button"
                      onClick={() => syncPortToStarboard(stage.id, 'mid')}
                      className="px-2 py-1 rounded bg-blue-50 hover:bg-blue-100 text-[11px] font-bold text-blue-700 transition"
                    >
                      P = S
                    </button>
                  </div>
                  <NumericInput
                    label="Port (m)"
                    value={stage.dmp}
                    inputRef={dmpRef}
                    enterKeyHint="next"
                    onEnterKey={() => focusNext(dmsRef)}
                    onChange={(v) => updateStage(stage.id, { dmp: v })}
                  />
                  <NumericInput
                    label="Starboard (m)"
                    value={stage.dms}
                    inputRef={dmsRef}
                    enterKeyHint="next"
                    onEnterKey={() => focusNext(dapRef)}
                    onChange={(v) => updateStage(stage.id, { dms: v })}
                  />
                  <div className="pt-1 border-t border-slate-200 flex justify-between text-[11px] font-mono-num text-slate-600">
                    <span>Mean: {formatNum(result?.dm ?? 0, 3)}</span>
                    <span>Corr: {formatNum(result?.dmCorr ?? 0, 3)}</span>
                  </div>
                  {result && Math.abs(result.listMid) > 0.0005 && (
                    <div
                      className={`text-[10px] font-mono-num font-bold ${
                        Math.abs(result.listMid) > 0.3
                          ? 'text-rose-700'
                          : Math.abs(result.listMid) > 0.15
                          ? 'text-amber-700'
                          : 'text-slate-500'
                      }`}
                    >
                      List |P−S|: {formatNum(Math.abs(result.listMid), 3)} m (
                      {result.listMid > 0 ? 'Port' : 'Stbd'})
                    </div>
                  )}
                </div>
              )}

              {/* Afterward */}
              {(mobileSection === 'all' || mobileSection === 'aft') && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      Afterward
                    </span>
                    <button
                      type="button"
                      onClick={() => syncPortToStarboard(stage.id, 'aft')}
                      className="px-2 py-1 rounded bg-blue-50 hover:bg-blue-100 text-[11px] font-bold text-blue-700 transition"
                    >
                      P = S
                    </button>
                  </div>
                  <NumericInput
                    label="Port (m)"
                    value={stage.dap}
                    inputRef={dapRef}
                    enterKeyHint="next"
                    onEnterKey={() => focusNext(dasRef)}
                    onChange={(v) => updateStage(stage.id, { dap: v })}
                  />
                  <NumericInput
                    label="Starboard (m)"
                    value={stage.das}
                    inputRef={dasRef}
                    enterKeyHint="next"
                    onEnterKey={() => focusNext(densityRef)}
                    onChange={(v) => updateStage(stage.id, { das: v })}
                  />
                  <div className="pt-1 border-t border-slate-200 flex justify-between text-[11px] font-mono-num text-slate-600">
                    <span>Mean: {formatNum(result?.da ?? 0, 3)}</span>
                    <span>dA: {formatNum(result?.dA ?? 0, 3)}</span>
                  </div>
                  {result && Math.abs(result.listAft) > 0.0005 && (
                    <div
                      className={`text-[10px] font-mono-num font-bold ${
                        Math.abs(result.listAft) > 0.3
                          ? 'text-rose-700'
                          : Math.abs(result.listAft) > 0.15
                          ? 'text-amber-700'
                          : 'text-slate-500'
                      }`}
                    >
                      List |P−S|: {formatNum(Math.abs(result.listAft), 3)} m (
                      {result.listAft > 0 ? 'Port' : 'Stbd'})
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Time & Weather Metadata */}
            <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Tanggal</label>
                <input
                  type="date"
                  value={stage.date}
                  onChange={(e) => updateStage(stage.id, { date: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-mono-num font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Jam Survei</label>
                <input
                  type="text"
                  value={stage.timeRange}
                  onChange={(e) => updateStage(stage.id, { timeRange: e.target.value })}
                  placeholder="07.40 - 10.40"
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-mono-num font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Cuaca / Kondisi Laut
                </label>
                <input
                  type="text"
                  value={stage.weatherRemarks}
                  onChange={(e) => updateStage(stage.id, { weatherRemarks: e.target.value })}
                  placeholder="Calm sea, good visibility"
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-semibold"
                />
              </div>
            </div>
          </SectionCard>

          {/* Separated Observed Density + Deductibles */}
          <SectionCard
            title="Density Air & Deductibles (Ballast / Consumables)"
            subtitle={
              stage.deductibleMode === 'detailed'
                ? 'Deductibles dihitung otomatis dari rincian Tank Sounding.'
                : 'Input cepat total MT atau beralih ke rincian Tank Sounding.'
            }
            icon={<Droplets className="w-4 h-4" />}
            rightSlot={
              <div className="flex flex-wrap items-center gap-1.5">
                {stage.kind !== 'initial' && (
                  <button
                    type="button"
                    onClick={() => copyDeductiblesFromInitial(stage.id)}
                    className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Salin Initial</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveTab('tanks')}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold"
                >
                  Buka Tank Sounding
                </button>
              </div>
            }
          >
            <div className="space-y-3.5">
              {/* Dedicated Observed Sea Water Density Highlight Box */}
              <div className="p-3 rounded-xl bg-blue-50/50 border border-blue-200 grid grid-cols-1 sm:grid-cols-[210px_1fr] items-center gap-3">
                <NumericInput
                  label="Observed Sea Water Density"
                  unit="t/m³"
                  step="0.0001"
                  highlight
                  inputRef={densityRef}
                  enterKeyHint="done"
                  value={stage.density}
                  onChange={(v) => updateStage(stage.id, { density: v })}
                />
                <div className="flex items-start gap-2 text-[11px] text-slate-600">
                  <Waves className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="font-bold text-slate-800">
                      Koreksi Density:{' '}
                      <span className="font-mono-num text-blue-700">
                        {formatSigned(result?.densCorr ?? 0, 3)} MT
                      </span>
                    </div>
                    <div className="text-[10.5px]">
                      Acuan tabel standar:{' '}
                      <span className="font-mono-num font-semibold">
                        {formatNum(project.vessel.standardDensity || 1.025, 3)} t/m³
                      </span>{' '}
                      • Displ. terkoreksi:{' '}
                      <span className="font-mono-num font-semibold">
                        {formatNum(result?.displDens ?? 0, 3)} MT
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Deductibles Mode Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-600">Sumber Deductibles:</span>
                  <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => updateStage(stage.id, { deductibleMode: 'summary' })}
                      className={`px-2.5 py-1 rounded-md transition ${
                        stage.deductibleMode === 'summary'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-500'
                      }`}
                    >
                      Ringkas (Total)
                    </button>
                    <button
                      type="button"
                      onClick={() => updateStage(stage.id, { deductibleMode: 'detailed' })}
                      className={`px-2.5 py-1 rounded-md transition ${
                        stage.deductibleMode === 'detailed'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-500'
                      }`}
                    >
                      Tank Sounding
                    </button>
                  </div>
                </div>
                <StatusBadge tone="neutral">
                  Total: {formatNum(result?.totalLiquids ?? 0, project.roundDecimals)} MT
                </StatusBadge>
              </div>

              {/* 6 Pure Deductibles Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <NumericInput
                  label="Ballast Water (BW)"
                  unit="MT"
                  disabled={stage.deductibleMode === 'detailed'}
                  value={
                    stage.deductibleMode === 'detailed'
                      ? Number((result?.liquids.bw ?? 0).toFixed(3))
                      : stage.summaryLiquids.bw || ''
                  }
                  onChange={(v) => updateLiquid('bw', v)}
                />
                <NumericInput
                  label="Fresh Water (FW)"
                  unit="MT"
                  disabled={stage.deductibleMode === 'detailed'}
                  value={
                    stage.deductibleMode === 'detailed'
                      ? Number((result?.liquids.fw ?? 0).toFixed(3))
                      : stage.summaryLiquids.fw || ''
                  }
                  onChange={(v) => updateLiquid('fw', v)}
                />
                <NumericInput
                  label="Fuel Oil (FO/HFO)"
                  unit="MT"
                  disabled={stage.deductibleMode === 'detailed'}
                  value={
                    stage.deductibleMode === 'detailed'
                      ? Number((result?.liquids.fo ?? 0).toFixed(3))
                      : stage.summaryLiquids.fo || ''
                  }
                  onChange={(v) => updateLiquid('fo', v)}
                />
                <NumericInput
                  label="Diesel Oil (DO/MDO)"
                  unit="MT"
                  disabled={stage.deductibleMode === 'detailed'}
                  value={
                    stage.deductibleMode === 'detailed'
                      ? Number((result?.liquids.do ?? 0).toFixed(3))
                      : stage.summaryLiquids.do || ''
                  }
                  onChange={(v) => updateLiquid('do', v)}
                />
                <NumericInput
                  label="Lubricant Oil (LO)"
                  unit="MT"
                  disabled={stage.deductibleMode === 'detailed'}
                  value={
                    stage.deductibleMode === 'detailed'
                      ? Number((result?.liquids.lo ?? 0).toFixed(3))
                      : stage.summaryLiquids.lo || ''
                  }
                  onChange={(v) => updateLiquid('lo', v)}
                />
                <NumericInput
                  label="Others / Sludge"
                  unit="MT"
                  disabled={stage.deductibleMode === 'detailed'}
                  value={
                    stage.deductibleMode === 'detailed'
                      ? Number((result?.liquids.others ?? 0).toFixed(3))
                      : stage.summaryLiquids.others || ''
                  }
                  onChange={(v) => updateLiquid('others', v)}
                />
              </div>
            </div>
          </SectionCard>

          {/* Full-Width Live Calculation Breakdown right below Density & Deductibles */}
          {result && <LiveCalculationPanel result={result} defaultOpen />}

          {/* Workflow Navigation Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setActiveTab('vessel')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>1. Data Kapal &amp; Tabel</span>
            </button>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('tanks')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition"
              >
                <span>3. Tank Sounding</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('documents')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition"
              >
                <span>4. Laporan &amp; Dokumen</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
      </div>

      <ConfirmDialog
        open={Boolean(stageToDelete)}
        title="Hapus Stage Intermediate?"
        message={`Seluruh data pembacaan draf dan tangki pada "${stageToDelete?.label ?? ''}" akan dihapus.`}
        confirmLabel="Ya, Hapus Stage"
        onConfirm={() => {
          if (stageToDelete) removeStage(stageToDelete.id);
          setStageToDelete(null);
        }}
        onCancel={() => setStageToDelete(null)}
      />
    </div>
  );
};
