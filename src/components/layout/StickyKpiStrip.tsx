import React from 'react';
import { formatNum, formatSigned, toNumber } from '../../core/calculations';
import { useSurvey } from '../../store/useSurveyStore';
import { StatusBadge } from '../common/StatusBadge';

export const StickyKpiStrip: React.FC = () => {
  const { project, initialResult, finalResult, constant, cargo, blDiscrepancy } = useSurvey();
  const dec = project.roundDecimals;
  const targetQty = toNumber(project.targetQty);

  const blTone =
    blDiscrepancy.status === 'ok'
      ? 'success'
      : blDiscrepancy.status === 'warning'
      ? 'warning'
      : blDiscrepancy.status === 'exceeded'
      ? 'danger'
      : 'neutral';

  return (
    <section className="no-print bg-white border-b border-slate-200 sticky top-0 z-20 lg:static">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 py-2.5">
        {/* Compact Mobile Strip */}
        <div className="grid grid-cols-3 gap-2 lg:hidden">
          <div className="bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Initial</div>
            <div className="text-xs sm:text-sm font-extrabold font-mono-num text-slate-900 truncate">
              {formatNum(initialResult?.netDispl ?? 0, dec)}
            </div>
          </div>
          <div className="bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              {finalResult?.label ?? 'Final'}
            </div>
            <div className="text-xs sm:text-sm font-extrabold font-mono-num text-blue-700 truncate">
              {formatNum(finalResult?.netDispl ?? 0, dec)}
            </div>
          </div>
          <div className="bg-slate-900 text-white rounded-lg px-2.5 py-1.5">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">Cargo</span>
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

        {/* Full Desktop KPI Cards */}
        <div className="hidden lg:grid lg:grid-cols-4 gap-3">
          <div className="bg-slate-50 rounded-xl px-4 py-3 border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Net Displ. Initial
              </span>
              <span className="text-[11px] font-mono-num text-slate-500">
                dMf {formatNum(initialResult?.qMean ?? 0, 4)} m
              </span>
            </div>
            <div className="text-xl font-extrabold font-mono-num text-slate-900 mt-1">
              {formatNum(initialResult?.netDispl ?? 0, dec)}{' '}
              <span className="text-xs font-semibold text-slate-500">MT</span>
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl px-4 py-3 border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Net Displ. {finalResult?.label ?? 'Final'}
              </span>
              <span className="text-[11px] font-mono-num text-slate-500">
                dMf {formatNum(finalResult?.qMean ?? 0, 4)} m
              </span>
            </div>
            <div className="text-xl font-extrabold font-mono-num text-blue-700 mt-1">
              {formatNum(finalResult?.netDispl ?? 0, dec)}{' '}
              <span className="text-xs font-semibold text-blue-500">MT</span>
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl px-4 py-3 border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Constant Kapal
              </span>
              <span className="text-[11px] font-mono-num text-slate-500">
                LS {formatNum(toNumber(project.vessel.lightShip), 1)} MT
              </span>
            </div>
            <div
              className={`text-xl font-extrabold font-mono-num mt-1 ${
                constant < 0 ? 'text-rose-700' : 'text-slate-900'
              }`}
            >
              {formatNum(constant, dec)}{' '}
              <span className="text-xs font-semibold text-slate-500">MT</span>
            </div>
          </div>

          <div className="bg-slate-900 text-white rounded-xl px-4 py-3 border border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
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
            <div className="text-xl font-extrabold font-mono-num text-white mt-1">
              {formatNum(cargo, dec)} <span className="text-xs font-semibold text-slate-300">MT</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
