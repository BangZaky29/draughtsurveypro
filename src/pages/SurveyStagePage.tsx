import React, { useState } from 'react';
import { Copy, Droplets, Equal, Layers, Plus, Trash2 } from 'lucide-react';
import { formatNum } from '../core/calculations';
import { useSurvey } from '../store/useSurveyStore';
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
    updateStage,
    syncPortToStarboard,
    copyDeductiblesFromInitial,
    addIntermediateStage,
    removeStage,
    setActiveTab
  } = useSurvey();

  const [mobileSection, setMobileSection] = useState<'all' | 'fwd' | 'mid' | 'aft'>('all');

  const stage = project.stages.find((s) => s.id === activeStageId) ?? project.stages[0];
  const result = stageResults[stage.id];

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
    <div className="space-y-4">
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
                    onClick={() => removeStage(st.id)}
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

      {/* Desktop Split Workspace: Left = Input, Right = Live Calculation */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-7 space-y-4">
          {/* 6-Point Draft Reading */}
          <SectionCard
            title={`Pembacaan Draf — ${stage.label}`}
            subtitle="Masukkan pembacaan Port & Starboard (meter)."
            icon={<Layers className="w-4 h-4" />}
            rightSlot={
              <button
                type="button"
                onClick={() => syncPortToStarboard(stage.id, 'all')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold transition"
              >
                <Equal className="w-3 h-3" />
                <span>Samakan P = S</span>
              </button>
            }
          >
            {/* Mobile Quick Filter */}
            <div className="grid grid-cols-4 gap-1 mb-3 sm:hidden bg-slate-100 p-1 rounded-lg text-[11px] font-bold">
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
                  className={`py-1.5 rounded-md transition ${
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
                      className="text-[10px] font-bold text-blue-700 hover:underline"
                    >
                      P = S
                    </button>
                  </div>
                  <NumericInput
                    label="Port (m)"
                    value={stage.dfp}
                    onChange={(v) => updateStage(stage.id, { dfp: v })}
                  />
                  <NumericInput
                    label="Starboard (m)"
                    value={stage.dfs}
                    onChange={(v) => updateStage(stage.id, { dfs: v })}
                  />
                  <div className="pt-1 border-t border-slate-200 flex justify-between text-[11px] font-mono-num text-slate-600">
                    <span>Mean: {formatNum(result?.df ?? 0, 3)}</span>
                    <span>dF: {formatNum(result?.dF ?? 0, 3)}</span>
                  </div>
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
                      className="text-[10px] font-bold text-blue-700 hover:underline"
                    >
                      P = S
                    </button>
                  </div>
                  <NumericInput
                    label="Port (m)"
                    value={stage.dmp}
                    onChange={(v) => updateStage(stage.id, { dmp: v })}
                  />
                  <NumericInput
                    label="Starboard (m)"
                    value={stage.dms}
                    onChange={(v) => updateStage(stage.id, { dms: v })}
                  />
                  <div className="pt-1 border-t border-slate-200 flex justify-between text-[11px] font-mono-num text-slate-600">
                    <span>Mean: {formatNum(result?.dm ?? 0, 3)}</span>
                    <span>Corr: {formatNum(result?.dmCorr ?? 0, 3)}</span>
                  </div>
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
                      className="text-[10px] font-bold text-blue-700 hover:underline"
                    >
                      P = S
                    </button>
                  </div>
                  <NumericInput
                    label="Port (m)"
                    value={stage.dap}
                    onChange={(v) => updateStage(stage.id, { dap: v })}
                  />
                  <NumericInput
                    label="Starboard (m)"
                    value={stage.das}
                    onChange={(v) => updateStage(stage.id, { das: v })}
                  />
                  <div className="pt-1 border-t border-slate-200 flex justify-between text-[11px] font-mono-num text-slate-600">
                    <span>Mean: {formatNum(result?.da ?? 0, 3)}</span>
                    <span>dA: {formatNum(result?.dA ?? 0, 3)}</span>
                  </div>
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
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono-num font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Jam Survei</label>
                <input
                  type="text"
                  value={stage.timeRange}
                  onChange={(e) => updateStage(stage.id, { timeRange: e.target.value })}
                  placeholder="07.40 - 10.40"
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono-num font-semibold"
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
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold"
                />
              </div>
            </div>
          </SectionCard>

          {/* Observed Density & Deductibles */}
          <SectionCard
            title="Density & Deductibles (Ballast / Consumables)"
            subtitle={
              stage.deductibleMode === 'detailed'
                ? 'Total dihitung otomatis dari rincian Tank Sounding.'
                : 'Input cepat total MT atau beralih ke rincian Tank Sounding.'
            }
            icon={<Droplets className="w-4 h-4" />}
            rightSlot={
              <div className="flex flex-wrap items-center gap-1.5">
                {stage.kind !== 'initial' && (
                  <button
                    type="button"
                    onClick={() => copyDeductiblesFromInitial(stage.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Salin dari Initial</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveTab('tanks')}
                  className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold"
                >
                  Buka Tank Sounding
                </button>
              </div>
            }
          >
            <div className="space-y-3">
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

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <NumericInput
                  label="Observed Density"
                  unit="t/m³"
                  step="0.0001"
                  highlight
                  value={stage.density}
                  onChange={(v) => updateStage(stage.id, { density: v })}
                />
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
        </div>

        {/* Right Split Column: Live Calculation Panel */}
        <div className="xl:col-span-5 xl:sticky xl:top-4">
          {result && <LiveCalculationPanel result={result} defaultOpen />}
        </div>
      </div>
    </div>
  );
};
