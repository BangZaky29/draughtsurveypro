import React, { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Info } from 'lucide-react';
import { formatNum, formatSigned } from '../../core/calculations';
import type { StageResult } from '../../types/survey';
import { StatusBadge } from '../common/StatusBadge';

interface LiveCalculationPanelProps {
  result: StageResult;
  defaultOpen?: boolean;
}

export const LiveCalculationPanel: React.FC<LiveCalculationPanelProps> = ({
  result,
  defaultOpen = true
}) => {
  const [expanded, setExpanded] = useState(defaultOpen);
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
          {expanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </div>
      </button>

      {expanded && (
        <div className="p-4 space-y-3 text-xs">
          {result.outOfRange && (
            <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Draf <strong className="font-mono-num">{formatNum(result.qMean, 4)} m</strong> atau MTC ±0.50 m
                berada di luar rentang Hydrostatic Table. Nilai batas terdekat digunakan.
              </span>
            </div>
          )}

          <div className="flex flex-wrap gap-1.5">
            <StatusBadge tone="info">{trimLabel}</StatusBadge>
            <StatusBadge tone={Math.abs(result.deflection) > 0.1 ? 'warning' : 'neutral'}>
              {deflectionLabel}: {formatSigned(result.deflection, 3)} m
            </StatusBadge>
            <StatusBadge tone="neutral">LBM: {formatNum(result.effectiveLbm, 3)} m</StatusBadge>
          </div>

          {/* Structured Step Rows */}
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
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
            <span>MTC(+0.5m): {formatNum(result.mtc1, 3)} • MTC(-0.5m): {formatNum(result.mtc2, 3)}</span>
          </div>
        </div>
      )}
    </div>
  );
};

const StepRow: React.FC<{
  title: string;
  value: string;
  sub: string;
  highlight?: boolean;
}> = ({ title, value, sub, highlight = false }) => (
  <div className={`px-3 py-2 ${highlight ? 'bg-blue-50/50' : 'bg-white'}`}>
    <div className="flex items-center justify-between gap-2">
      <span className="font-semibold text-slate-700">{title}</span>
      <span className={`font-mono-num font-bold ${highlight ? 'text-blue-700' : 'text-slate-900'}`}>
        {value}
      </span>
    </div>
    <div className="text-[11px] font-mono-num text-slate-500 mt-0.5">{sub}</div>
  </div>
);
