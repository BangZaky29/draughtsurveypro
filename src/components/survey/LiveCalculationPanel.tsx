import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Plus,
  Table2
} from 'lucide-react';
import {
  formatNum,
  formatSigned,
  getSuggestedDraftBracket,
  parseHydroNumber
} from '../../core/calculations';
import { useSurvey } from '../../store/useSurveyStore';
import type { HydroInterpolationResult, HydroRow, StageResult } from '../../types/survey';
import { StatusBadge } from '../common/StatusBadge';

interface LiveCalculationPanelProps {
  result: StageResult;
  defaultOpen?: boolean;
}

export const LiveCalculationPanel: React.FC<LiveCalculationPanelProps> = ({
  result,
  defaultOpen = true
}) => {
  const { upsertHydroRows } = useSurvey();
  const [expanded, setExpanded] = useState(defaultOpen);
  const [editingTarget, setEditingTarget] = useState<'main' | 'mtc1' | 'mtc2' | null>(null);
  const dec = result.roundDec;

  const deflectionLabel =
    result.deflection < -0.0005
      ? 'Hogging (-)'
      : result.deflection > 0.0005
      ? 'Sagging (+)'
      : 'Even Keel';

  const trimLabel =
    result.trueTrim > 0.0005
      ? 'By Stern (+)'
      : result.trueTrim < -0.0005
      ? 'By Head (-)'
      : 'Even Keel';

  const { hydroMain, hydroMtc1, hydroMtc2 } = result;
  const mainBracket = getSuggestedDraftBracket(result.qMean);
  const mtc1Bracket = getSuggestedDraftBracket(result.qMean + 0.5);
  const mtc2Bracket = getSuggestedDraftBracket(result.qMean - 0.5);

  const missingTargets: string[] = [];
  if (hydroMain.missingBracket || hydroMain.outOfRange) {
    missingTargets.push(`dMf (${mainBracket.low.toFixed(2)}–${mainBracket.high.toFixed(2)} m)`);
  }
  if (hydroMtc1.missingBracket || hydroMtc1.outOfRange) {
    missingTargets.push(`MTC 1 (${mtc1Bracket.low.toFixed(2)}–${mtc1Bracket.high.toFixed(2)} m)`);
  }
  if (hydroMtc2.missingBracket || hydroMtc2.outOfRange) {
    missingTargets.push(`MTC 2 (${mtc2Bracket.low.toFixed(2)}–${mtc2Bracket.high.toFixed(2)} m)`);
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full flex items-center justify-between gap-2 px-4 py-3 bg-slate-900 text-white text-left"
      >
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Live Calculation Breakdown
          </div>
          <div className="text-sm font-bold flex items-center gap-2">
            <span>{result.label}</span>
            <span className="font-mono-num text-blue-300">
              dMf {formatNum(result.qMean, 6)} m
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-extrabold font-mono-num text-emerald-300">
            {formatNum(result.netDispl, dec)} MT
          </span>
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="p-4 space-y-3 text-xs">
          {missingTargets.length > 0 && (
            <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-bold">Data tabel hidrostatik belum lengkap untuk:</div>
                <div className="font-mono-num text-[11px]">{missingTargets.join(' • ')}</div>
                <div className="text-[11px]">
                  Cari rentang draft tersebut di Hydrostatic Book lalu klik <strong>+ Input 2 Baris</strong> di bawah atau paste di tab <strong>Data Kapal &amp; Tabel</strong>.
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-1.5">
            <StatusBadge tone="info">{trimLabel}</StatusBadge>
            <StatusBadge tone={Math.abs(result.deflection) > 0.1 ? 'warning' : 'neutral'}>
              {deflectionLabel}: {formatSigned(result.deflection, 3)} m
            </StatusBadge>
            <StatusBadge tone="neutral">LBM: {formatNum(result.effectiveLbm, 3)} m</StatusBadge>
          </div>

          {/* Excel-Style Interpolation Targets (dMf, MTC 1 +0.50m, MTC 2 -0.50m) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-extrabold text-slate-800 text-[11px] uppercase tracking-wider">
                <Table2 className="w-3.5 h-3.5 text-blue-700" />
                <span>Interpolation of Hydrostatic (Acuan Input Tabel)</span>
              </div>
              <span className="text-[10px] font-mono-num text-slate-500">
                ΔMTC: {formatSigned(result.dMtc, 3)}
              </span>
            </div>

            {/* 1. Quarter Mean dMf Interpolation Box */}
            <InterpolationBracketCard
              title="Quarter Mean (dMf)"
              targetDraft={result.qMean}
              suggestedBracket={mainBracket}
              interp={hydroMain}
              mode="main"
              isEditing={editingTarget === 'main'}
              onToggleEdit={() => setEditingTarget(editingTarget === 'main' ? null : 'main')}
              onSaveRows={(rows) => {
                upsertHydroRows(rows);
                setEditingTarget(null);
              }}
            />

            {/* 2. MTC 1 (+0.50 m) & MTC 2 (-0.50 m) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <InterpolationBracketCard
                title="MTC 1 (dMf + 0.50)"
                targetDraft={result.qMean + 0.5}
                suggestedBracket={mtc1Bracket}
                interp={hydroMtc1}
                mode="mtc"
                isEditing={editingTarget === 'mtc1'}
                onToggleEdit={() => setEditingTarget(editingTarget === 'mtc1' ? null : 'mtc1')}
                onSaveRows={(rows) => {
                  upsertHydroRows(rows);
                  setEditingTarget(null);
                }}
              />
              <InterpolationBracketCard
                title="MTC 2 (dMf - 0.50)"
                targetDraft={result.qMean - 0.5}
                suggestedBracket={mtc2Bracket}
                interp={hydroMtc2}
                mode="mtc"
                isEditing={editingTarget === 'mtc2'}
                onToggleEdit={() => setEditingTarget(editingTarget === 'mtc2' ? null : 'mtc2')}
                onSaveRows={(rows) => {
                  upsertHydroRows(rows);
                  setEditingTarget(null);
                }}
              />
            </div>
          </div>

          {/* Structured Step Rows */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-slate-200 border border-slate-200 rounded-lg overflow-hidden">
            <StepRow
              title="1. Mean Drafts (F / M / A)"
              value={`${formatNum(result.df, 3)} / ${formatNum(result.dm, 3)} / ${formatNum(result.da, 3)} m`}
              sub={`Apparent Trim: ${formatSigned(result.appTrim, 3)} m`}
            />
            <StepRow
              title="2. Corr. Perpendicular (F / M / A)"
              value={`${formatSigned(result.corrFp, 3)} / ${formatSigned(result.corrMid, 3)} / ${formatSigned(result.corrAp, 3)} m`}
              sub={`dF ${formatNum(result.dF, 3)} | dM ${formatNum(result.dmCorr, 3)} | dA ${formatNum(result.dA, 3)} m`}
            />
            <StepRow
              title="3. True Trim & Quarter Mean (dMf)"
              value={`${formatNum(result.qMean, 6)} m`}
              highlight
              sub={`True Trim: ${formatSigned(result.trueTrim, 3)} m | AMD: ${formatNum(result.dM, 4)} m`}
            />
            <StepRow
              title="4. Hydrostatic Table Lookup"
              value={`${formatNum(result.displ, 3)} MT`}
              sub={`TPC ${formatNum(result.tpc, 3)} | LCF ${formatSigned(result.lcfRaw, 3)} m | ΔMTC ${formatSigned(result.dMtc, 3)}`}
            />
            <StepRow
              title="5. 1st & 2nd Trim Correction"
              value={`${formatSigned(result.firstTrimCorr, 3)} / ${formatSigned(result.secondTrimCorr, 3)} MT`}
              sub={`Displ. Corr. Trim: ${formatNum(result.displTrim, 3)} MT`}
            />
            <StepRow
              title={`6. Density Correction (${formatNum(result.density, 4)})`}
              value={`${formatSigned(result.densCorr, 3)} MT`}
              sub={`Displ. Corr. Density: ${formatNum(result.displDens, 3)} MT`}
            />
            <StepRow
              title="7. Total Deductibles (Liquids)"
              value={`-${formatNum(result.totalLiquids, dec)} MT`}
              sub={`BW ${formatNum(result.liquids.bw, 2)} | FW ${formatNum(result.liquids.fw, 2)} | FO ${formatNum(result.liquids.fo, 2)} | DO ${formatNum(result.liquids.do, 2)}`}
              fullWidth
            />
          </div>

          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
            <span className="font-bold text-emerald-900">NET DISPLACEMENT</span>
            <span className="text-base font-extrabold font-mono-num text-emerald-800">
              {formatNum(result.netDispl, dec)} MT
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>
              MTC(+0.5m): {formatNum(result.mtc1, 3)} • MTC(-0.5m): {formatNum(result.mtc2, 3)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

interface InterpolationBracketCardProps {
  title: string;
  targetDraft: number;
  suggestedBracket: { low: number; high: number };
  interp: HydroInterpolationResult;
  mode: 'main' | 'mtc';
  isEditing: boolean;
  onToggleEdit: () => void;
  onSaveRows: (rows: HydroRow[]) => void;
}

const InterpolationBracketCard: React.FC<InterpolationBracketCardProps> = ({
  title,
  targetDraft,
  suggestedBracket,
  interp,
  mode,
  isEditing,
  onToggleEdit,
  onSaveRows
}) => {
  const needsData = interp.missingBracket || interp.outOfRange;
  const lowInit = (!needsData && interp.lowerRow) ? interp.lowerRow : undefined;
  const highInit = (!needsData && interp.upperRow) ? interp.upperRow : undefined;

  return (
    <div
      className={`rounded-lg border p-2.5 bg-white space-y-1.5 ${
        needsData ? 'border-amber-300' : 'border-slate-200'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5">
          {needsData ? (
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          )}
          <span className="font-bold text-slate-800 text-[11px]">{title}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 font-mono-num text-[10px] font-bold">
            Cari: {suggestedBracket.low.toFixed(2)} – {suggestedBracket.high.toFixed(2)} m
          </span>
          <button
            type="button"
            onClick={onToggleEdit}
            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-700 text-white text-[10px] font-bold"
          >
            <Plus className="w-2.5 h-2.5" />
            <span>{isEditing ? 'Tutup' : needsData ? 'Input 2 Baris' : 'Edit'}</span>
          </button>
        </div>
      </div>

      {/* Excel-style 3-Row Bracket Display */}
      <div className="overflow-x-auto">
        <table className="w-full text-[10px] font-mono-num border border-slate-200">
          <thead>
            <tr className="bg-slate-100 text-slate-600">
              <th className="px-1.5 py-0.5 text-left">Draft</th>
              {mode === 'main' ? (
                <>
                  <th className="px-1.5 py-0.5 text-right">Displ</th>
                  <th className="px-1.5 py-0.5 text-right">LCF</th>
                  <th className="px-1.5 py-0.5 text-right">TPC</th>
                </>
              ) : (
                <th className="px-1.5 py-0.5 text-right">MTC</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <tr className="bg-amber-50/60 text-slate-600">
              <td className="px-1.5 py-0.5 text-left">
                {interp.lowerRow ? formatNum(interp.lowerRow.draft, 3) : '-'}
              </td>
              {mode === 'main' ? (
                <>
                  <td className="px-1.5 py-0.5 text-right">
                    {interp.lowerRow ? formatNum(interp.lowerRow.displ, 3) : '-'}
                  </td>
                  <td className="px-1.5 py-0.5 text-right">
                    {interp.lowerRow ? formatNum(interp.lowerRow.lcf, 3) : '-'}
                  </td>
                  <td className="px-1.5 py-0.5 text-right">
                    {interp.lowerRow ? formatNum(interp.lowerRow.tpc, 3) : '-'}
                  </td>
                </>
              ) : (
                <td className="px-1.5 py-0.5 text-right">
                  {interp.lowerRow ? formatNum(interp.lowerRow.mtc, 3) : '-'}
                </td>
              )}
            </tr>

            <tr className="bg-blue-50/70 text-rose-700 font-extrabold">
              <td className="px-1.5 py-0.5 text-left">{formatNum(targetDraft, 6)}</td>
              {mode === 'main' ? (
                <>
                  <td className="px-1.5 py-0.5 text-right">{formatNum(interp.displ, 3)}</td>
                  <td className="px-1.5 py-0.5 text-right">{formatNum(interp.lcf, 3)}</td>
                  <td className="px-1.5 py-0.5 text-right">{formatNum(interp.tpc, 3)}</td>
                </>
              ) : (
                <td className="px-1.5 py-0.5 text-right">{formatNum(interp.mtc, 3)}</td>
              )}
            </tr>

            <tr className="bg-amber-50/60 text-slate-600">
              <td className="px-1.5 py-0.5 text-left">
                {interp.upperRow ? formatNum(interp.upperRow.draft, 3) : '-'}
              </td>
              {mode === 'main' ? (
                <>
                  <td className="px-1.5 py-0.5 text-right">
                    {interp.upperRow ? formatNum(interp.upperRow.displ, 3) : '-'}
                  </td>
                  <td className="px-1.5 py-0.5 text-right">
                    {interp.upperRow ? formatNum(interp.upperRow.lcf, 3) : '-'}
                  </td>
                  <td className="px-1.5 py-0.5 text-right">
                    {interp.upperRow ? formatNum(interp.upperRow.tpc, 3) : '-'}
                  </td>
                </>
              ) : (
                <td className="px-1.5 py-0.5 text-right">
                  {interp.upperRow ? formatNum(interp.upperRow.mtc, 3) : '-'}
                </td>
              )}
            </tr>
          </tbody>
        </table>
      </div>

      {isEditing && (
        <QuickBracketEditor
          key={`${suggestedBracket.low}_${suggestedBracket.high}_${mode}`}
          suggestedBracket={suggestedBracket}
          lowInit={lowInit}
          highInit={highInit}
          mode={mode}
          onCancel={onToggleEdit}
          onSave={onSaveRows}
        />
      )}
    </div>
  );
};

interface QuickBracketEditorProps {
  suggestedBracket: { low: number; high: number };
  lowInit?: HydroRow;
  highInit?: HydroRow;
  mode: 'main' | 'mtc';
  onCancel: () => void;
  onSave: (rows: HydroRow[]) => void;
}

const QuickBracketEditor: React.FC<QuickBracketEditorProps> = ({
  suggestedBracket,
  lowInit,
  highInit,
  mode,
  onCancel,
  onSave
}) => {
  const [r1, setR1] = useState({
    draft: (lowInit?.draft ?? suggestedBracket.low).toFixed(2),
    displ: lowInit ? String(lowInit.displ) : '',
    tpc: lowInit ? String(lowInit.tpc) : '',
    mtc: lowInit ? String(lowInit.mtc) : '',
    lcf: lowInit ? String(lowInit.lcf) : ''
  });
  const [r2, setR2] = useState({
    draft: (highInit?.draft ?? suggestedBracket.high).toFixed(2),
    displ: highInit ? String(highInit.displ) : '',
    tpc: highInit ? String(highInit.tpc) : '',
    mtc: highInit ? String(highInit.mtc) : '',
    lcf: highInit ? String(highInit.lcf) : ''
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parseRow = (row: typeof r1): HydroRow | null => {
      const draft = parseHydroNumber(row.draft, true);
      if (!Number.isFinite(draft)) return null;
      const displ = parseHydroNumber(row.displ, true);
      const tpc = parseHydroNumber(row.tpc, true);
      const mtc = parseHydroNumber(row.mtc, true);
      const lcf = parseHydroNumber(row.lcf, true);
      return {
        draft,
        displ: Number.isFinite(displ) ? displ : 0,
        tpc: Number.isFinite(tpc) ? tpc : 0,
        mtc: Number.isFinite(mtc) ? mtc : 0,
        lcf: Number.isFinite(lcf) ? lcf : 0
      };
    };

    const rows = [parseRow(r1), parseRow(r2)].filter((x): x is HydroRow => x !== null);
    if (rows.length > 0) {
      onSave(rows);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="p-2 rounded-lg bg-slate-50 border border-blue-200 space-y-2 text-[10px]"
    >
      <div className="font-bold text-slate-700">
        {mode === 'main'
          ? 'Masukkan 2 baris batas untuk dMf (Draft | Displ | MTC | TPC | LCF):'
          : 'Masukkan 2 baris batas MTC (boleh isi Draft & MTC saja):'}
      </div>

      <div className="grid grid-cols-5 gap-1.5 text-[9px] font-bold uppercase text-slate-500 px-0.5">
        <span>Draft</span>
        <span>Displ</span>
        <span>MTC</span>
        <span>TPC</span>
        <span>LCF</span>
      </div>

      {[
        { label: 'Bawah', state: r1, setState: setR1 },
        { label: 'Atas', state: r2, setState: setR2 }
      ].map(({ label, state, setState }) => (
        <div key={label} className="grid grid-cols-5 gap-1.5">
          <input
            type="text"
            inputMode="decimal"
            value={state.draft}
            onChange={(e) => setState({ ...state, draft: e.target.value })}
            placeholder="Draft"
            className="w-full min-w-0 px-2 py-1 rounded border border-slate-300 bg-white font-mono-num font-bold"
          />
          <input
            type="text"
            inputMode="decimal"
            value={state.displ}
            onChange={(e) => setState({ ...state, displ: e.target.value })}
            placeholder="Displ"
            className="w-full min-w-0 px-2 py-1 rounded border border-slate-300 bg-white font-mono-num"
          />
          <input
            type="text"
            inputMode="decimal"
            value={state.mtc}
            onChange={(e) => setState({ ...state, mtc: e.target.value })}
            placeholder="MTC"
            className="w-full min-w-0 px-2 py-1 rounded border border-slate-300 bg-white font-mono-num"
          />
          <input
            type="text"
            inputMode="decimal"
            value={state.tpc}
            onChange={(e) => setState({ ...state, tpc: e.target.value })}
            placeholder="TPC"
            className="w-full min-w-0 px-2 py-1 rounded border border-slate-300 bg-white font-mono-num"
          />
          <input
            type="text"
            inputMode="decimal"
            value={state.lcf}
            onChange={(e) => setState({ ...state, lcf: e.target.value })}
            placeholder="LCF"
            className="w-full min-w-0 px-2 py-1 rounded border border-slate-300 bg-white font-mono-num"
          />
        </div>
      ))}

      <div className="flex justify-end gap-1.5">
        <button
          type="button"
          onClick={onCancel}
          className="px-2 py-1 rounded bg-white border border-slate-300 text-slate-600 font-bold"
        >
          Batal
        </button>
        <button
          type="submit"
          className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white font-bold"
        >
          Simpan ke Tabel
        </button>
      </div>
    </form>
  );
};

const StepRow: React.FC<{
  title: string;
  value: string;
  sub: string;
  highlight?: boolean;
  fullWidth?: boolean;
}> = ({ title, value, sub, highlight = false, fullWidth = false }) => (
  <div
    className={`px-3 py-2 ${highlight ? 'bg-blue-50/50' : 'bg-white'} ${
      fullWidth ? 'md:col-span-2' : ''
    }`}
  >
    <div className="flex items-center justify-between gap-2">
      <span className="font-semibold text-slate-700">{title}</span>
      <span className={`font-mono-num font-bold ${highlight ? 'text-blue-700' : 'text-slate-900'}`}>
        {value}
      </span>
    </div>
    <div className="text-[11px] font-mono-num text-slate-500 mt-0.5">{sub}</div>
  </div>
);
