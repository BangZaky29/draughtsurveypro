import React from 'react';
import { AlertTriangle, ChevronRight } from 'lucide-react';
import { formatNum, formatSigned, hasTankSummaryMismatch, toNumber } from '../../core/calculations';
import { useSurvey, type NavTab } from '../../store/useSurveyStore';
import { StatusBadge } from '../common/StatusBadge';

interface PreflightAlert {
  label: string;
  targetTab: NavTab;
}

export const StickyKpiStrip: React.FC = () => {
  const {
    project,
    setActiveTab,
    orderedResults,
    hydroAnomalies,
    initialResult,
    finalResult,
    constant,
    initialCargoPlusConstant,
    cargo,
    blDiscrepancy
  } = useSurvey();
  const dec = project.roundDecimals;
  const targetQty = toNumber(project.targetQty);

  const preflightWarnings: PreflightAlert[] = [];
  if (toNumber(project.vessel.lpp) <= 0) {
    preflightWarnings.push({ label: 'LPP belum diisi', targetTab: 'vessel' });
  }
  for (const r of orderedResults) {
    if (r.qMean <= 0) continue;
    if (r.hydroMain.outOfRange || r.hydroMain.missingBracket) {
      preflightWarnings.push({
        label: `${r.label}: dMf (${formatNum(r.qMean, 3)} m) butuh bracket tabel`,
        targetTab: 'survey'
      });
    } else if (r.mtcOutOfRange || r.hydroMtc1.missingBracket || r.hydroMtc2.missingBracket) {
      preflightWarnings.push({
        label: `${r.label}: MTC ±0.50 m belum lengkap`,
        targetTab: 'survey'
      });
    }
    if (r.lcfWarning) {
      preflightWarnings.push({ label: `${r.label}: Cek konvensi LCF`, targetTab: 'vessel' });
    }
  }
  if (hydroAnomalies.length > 0) {
    preflightWarnings.push({
      label: `${hydroAnomalies.length} anomali Tabel Hidrostatik`,
      targetTab: 'vessel'
    });
  }
  if (project.stages.some((st) => hasTankSummaryMismatch(st))) {
    preflightWarnings.push({
      label: 'Tank Sounding & Summary belum sinkron',
      targetTab: 'tanks'
    });
  }

  const blTone =
    blDiscrepancy.status === 'ok'
      ? 'success'
      : blDiscrepancy.status === 'warning'
      ? 'warning'
      : blDiscrepancy.status === 'exceeded'
      ? 'danger'
      : 'neutral';

  return (
    <section className="no-print bg-white border-b border-slate-200 sticky top-0 z-20 shadow-sm">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 py-2">
        {/* Compact 2×2 Mobile Strip (Includes Constant!) */}
        <div className="grid grid-cols-2 gap-1.5 lg:hidden">
          <div className="bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200 flex items-baseline justify-between gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Init
            </span>
            <span className="text-xs sm:text-sm font-extrabold font-mono-num text-slate-900 truncate">
              {formatNum(initialResult?.netDispl ?? 0, dec)}
            </span>
          </div>
          <div className="bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200 flex items-baseline justify-between gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              {finalResult?.label ?? 'Final'}
            </span>
            <span className="text-xs sm:text-sm font-extrabold font-mono-num text-blue-700 truncate">
              {formatNum(finalResult?.netDispl ?? 0, dec)}
            </span>
          </div>
          <div className="bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200 flex items-baseline justify-between gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Const
            </span>
            <span
              className={`text-xs sm:text-sm font-extrabold font-mono-num truncate ${
                constant < 0 ? 'text-rose-700' : 'text-slate-900'
              }`}
            >
              {formatNum(constant, dec)}
            </span>
          </div>
          <div className="bg-slate-900 text-white rounded-lg px-2.5 py-1.5 border border-slate-800 flex items-center justify-between gap-1">
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                  Cargo
                </span>
                {targetQty > 0 && (
                  <span
                    className={`text-[9px] font-bold px-1 rounded ${
                      blDiscrepancy.withinTolerance
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    {formatSigned(blDiscrepancy.diffPercent, 2)}%
                  </span>
                )}
              </div>
              <div className="text-xs sm:text-sm font-extrabold font-mono-num truncate">
                {formatNum(cargo, dec)} MT
              </div>
            </div>
          </div>
        </div>

        {/* Full Sticky Desktop KPI Cards */}
        <div className="hidden lg:grid lg:grid-cols-4 gap-3">
          <div className="bg-slate-50 rounded-xl px-3.5 py-2.5 border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                Net Displ. Initial
              </span>
              <span className="text-[11px] font-mono-num text-slate-500">
                dMf {formatNum(initialResult?.qMean ?? 0, 4)} m
              </span>
            </div>
            <div className="text-lg font-extrabold font-mono-num text-slate-900 mt-0.5">
              {formatNum(initialResult?.netDispl ?? 0, dec)}{' '}
              <span className="text-xs font-semibold text-slate-500">MT</span>
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl px-3.5 py-2.5 border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                Net Displ. {finalResult?.label ?? 'Final'}
              </span>
              <span className="text-[11px] font-mono-num text-slate-500">
                dMf {formatNum(finalResult?.qMean ?? 0, 4)} m
              </span>
            </div>
            <div className="text-lg font-extrabold font-mono-num text-blue-700 mt-0.5">
              {formatNum(finalResult?.netDispl ?? 0, dec)}{' '}
              <span className="text-xs font-semibold text-blue-500">MT</span>
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl px-3.5 py-2.5 border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                Constant ({project.operation === 'discharging' ? 'Final − LS' : 'Init − LS'})
              </span>
              <span className="text-[11px] font-mono-num text-slate-500">
                LS {formatNum(toNumber(project.vessel.lightShip), 1)}
              </span>
            </div>
            <div
              className={`text-lg font-extrabold font-mono-num mt-0.5 ${
                constant < 0 ? 'text-rose-700' : 'text-slate-900'
              }`}
            >
              {formatNum(constant, dec)}{' '}
              <span className="text-xs font-semibold text-slate-500">MT</span>
            </div>
            {project.operation === 'discharging' && (
              <div className="text-[10px] font-mono-num text-slate-500">
                Cargo+Const (Init): {formatNum(initialCargoPlusConstant, dec)} MT
              </div>
            )}
          </div>

          <div className="bg-slate-900 text-white rounded-xl px-3.5 py-2.5 border border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-300">
                Total Cargo ({project.operation === 'loading' ? 'Loaded' : 'Discharged'})
              </span>
              {targetQty > 0 ? (
                <StatusBadge tone={blTone} dot>
                  {formatSigned(blDiscrepancy.diffMt, dec)} ({formatSigned(blDiscrepancy.diffPercent, 2)}%)
                </StatusBadge>
              ) : (
                <StatusBadge tone="neutral">No B/L</StatusBadge>
              )}
            </div>
            <div className="text-lg font-extrabold font-mono-num text-white mt-0.5">
              {formatNum(cargo, dec)} <span className="text-xs font-semibold text-slate-300">MT</span>
            </div>
          </div>
        </div>

        {/* Clickable Pre-Flight Precision Warning Chips */}
        {preflightWarnings.length > 0 && (
          <div className="mt-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {preflightWarnings.slice(0, 3).map((item, idx) => (
              <button
                key={`${item.targetTab}_${idx}`}
                type="button"
                onClick={() => setActiveTab(item.targetTab)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-[10.5px] font-bold whitespace-nowrap transition shrink-0"
              >
                <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                <span>{item.label}</span>
                <ChevronRight className="w-3 h-3 opacity-60 shrink-0" />
              </button>
            ))}
            {preflightWarnings.length > 3 && (
              <span className="text-[10px] font-bold text-amber-700 whitespace-nowrap shrink-0 px-1">
                +{preflightWarnings.length - 3} lainnya
              </span>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
