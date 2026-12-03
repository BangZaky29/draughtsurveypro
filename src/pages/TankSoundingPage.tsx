import React from 'react';
import { CheckCircle2, Droplets, Plus, Trash2 } from 'lucide-react';
import {
  aggregateTanksByCategory,
  formatNum,
  getTankWeight,
  sumLiquids
} from '../core/calculations';
import { useSurvey } from '../store/useSurveyStore';
import type { TankCategory, TankEntry } from '../types/survey';
import { SectionCard } from '../components/common/SectionCard';
import { StatusBadge } from '../components/common/StatusBadge';

const CATEGORY_LABELS: Record<TankCategory, string> = {
  ballast: 'Ballast (BW)',
  fw: 'Fresh Water (FW)',
  fo: 'Fuel Oil (FO)',
  do: 'Diesel Oil (DO)',
  lo: 'Lubricant Oil (LO)',
  others: 'Others'
};

export const TankSoundingPage: React.FC = () => {
  const { project, activeStageId, setActiveStageId, updateStage, showToast } = useSurvey();
  const stage = project.stages.find((s) => s.id === activeStageId) ?? project.stages[0];

  const categoryTotals = aggregateTanksByCategory(stage.tanks);
  const grandTotal = sumLiquids(categoryTotals);

  const updateTankRow = (tankId: string, patch: Partial<TankEntry>) => {
    const nextTanks = stage.tanks.map((t) => (t.id === tankId ? { ...t, ...patch } : t));
    updateStage(stage.id, { tanks: nextTanks });
  };

  const addTankRow = () => {
    const newRow: TankEntry = {
      id: `tank_${Date.now()}`,
      name: 'W.B.T Tambahan',
      side: 'C',
      category: 'ballast',
      sounding: 0,
      trimCorr: 0,
      volume: 0,
      density: 1.025
    };
    updateStage(stage.id, { tanks: [...stage.tanks, newRow] });
  };

  const removeTankRow = (tankId: string) => {
    updateStage(stage.id, { tanks: stage.tanks.filter((t) => t.id !== tankId) });
  };

  const activateDetailedMode = () => {
    updateStage(stage.id, { deductibleMode: 'detailed' });
    showToast(`Mode Tank Sounding aktif untuk ${stage.label}.`, 'success');
  };

  const applyToSummaryMode = () => {
    updateStage(stage.id, {
      deductibleMode: 'summary',
      summaryLiquids: {
        bw: Number(categoryTotals.bw.toFixed(3)),
        fw: Number(categoryTotals.fw.toFixed(3)),
        fo: Number(categoryTotals.fo.toFixed(3)),
        do: Number(categoryTotals.do.toFixed(3)),
        lo: Number(categoryTotals.lo.toFixed(3)),
        others: Number(categoryTotals.others.toFixed(3))
      }
    });
    showToast(`Total tangki (${formatNum(grandTotal, 3)} MT) disalin ke Summary.`, 'success');
  };

  return (
    <div className="space-y-4">
      {/* Stage Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          {project.stages.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setActiveStageId(st.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                st.id === stage.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone={stage.deductibleMode === 'detailed' ? 'success' : 'neutral'} dot>
            {stage.deductibleMode === 'detailed' ? 'Terhubung Otomatis' : 'Mode Summary Aktif'}
          </StatusBadge>
          {stage.deductibleMode !== 'detailed' ? (
            <button
              type="button"
              onClick={activateDetailedMode}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Gunakan Hitungan Tangki Ini</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={applyToSummaryMode}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition"
            >
              Salin ke Summary &amp; Mode Ringkas
            </button>
          )}
        </div>
      </div>

      {/* Category Totals Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
        {(
          [
            ['Ballast (BW)', categoryTotals.bw],
            ['Fresh Water', categoryTotals.fw],
            ['Fuel Oil', categoryTotals.fo],
            ['Diesel Oil', categoryTotals.do],
            ['Lube Oil', categoryTotals.lo],
            ['Others', categoryTotals.others]
          ] as Array<[string, number]>
        ).map(([lbl, val]) => (
          <div key={lbl} className="bg-white rounded-xl border border-slate-200 px-3 py-2">
            <div className="text-[10px] font-bold uppercase text-slate-500">{lbl}</div>
            <div className="text-sm font-extrabold font-mono-num text-slate-900 mt-0.5">
              {formatNum(val, 3)} <span className="text-[10px] font-normal text-slate-400">MT</span>
            </div>
          </div>
        ))}
        <div className="col-span-2 sm:col-span-3 lg:col-span-1 bg-slate-900 text-white rounded-xl px-3 py-2">
          <div className="text-[10px] font-bold uppercase text-slate-400">Total Deduction</div>
          <div className="text-sm font-extrabold font-mono-num text-emerald-300 mt-0.5">
            {formatNum(grandTotal, 3)} MT
          </div>
        </div>
      </div>

      {/* Tank Sounding Table */}
      <SectionCard
        title={`Rincian Tank Sounding — ${stage.label}`}
        subtitle="Berat (MT) = Volume (m³) × Density (t/m³)."
        icon={<Droplets className="w-4 h-4" />}
        rightSlot={
          <button
            type="button"
            onClick={addTankRow}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Tangki</span>
          </button>
        }
      >
        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-2 pr-2 text-left">Tangki / Compartment</th>
                <th className="py-2 px-2 text-center">Sisi</th>
                <th className="py-2 px-2 text-left">Kategori</th>
                <th className="py-2 px-2 text-right">Sounding (m)</th>
                <th className="py-2 px-2 text-right">Trim Corr (m)</th>
                <th className="py-2 px-2 text-right">Volume (m³)</th>
                <th className="py-2 px-2 text-right">Density</th>
                <th className="py-2 px-2 text-right">Weight (MT)</th>
                <th className="py-2 pl-2 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stage.tanks.map((tank) => {
                const weight = getTankWeight(tank);
                return (
                  <tr key={tank.id} className="hover:bg-slate-50/70">
                    <td className="py-1.5 pr-2">
                      <input
                        type="text"
                        value={tank.name}
                        onChange={(e) => updateTankRow(tank.id, { name: e.target.value })}
                        className="w-full rounded border border-slate-200 px-2 py-1 font-semibold text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <select
                        value={tank.side}
                        onChange={(e) =>
                          updateTankRow(tank.id, { side: e.target.value as TankEntry['side'] })
                        }
                        className="rounded border border-slate-200 px-1.5 py-1 font-bold bg-white"
                      >
                        <option value="P">P</option>
                        <option value="S">S</option>
                        <option value="C">C</option>
                      </select>
                    </td>
                    <td className="py-1.5 px-2">
                      <select
                        value={tank.category}
                        onChange={(e) =>
                          updateTankRow(tank.id, { category: e.target.value as TankCategory })
                        }
                        className="rounded border border-slate-200 px-2 py-1 font-semibold bg-white"
                      >
                        {Object.entries(CATEGORY_LABELS).map(([k, lbl]) => (
                          <option key={k} value={k}>
                            {lbl}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-1.5 px-2">
                      <input
                        type="number"
                        step="0.001"
                        value={tank.sounding || ''}
                        onChange={(e) =>
                          updateTankRow(tank.id, {
                            sounding: Number.parseFloat(e.target.value) || 0
                          })
                        }
                        placeholder="0.000"
                        className="w-20 text-right rounded border border-slate-200 px-2 py-1 font-mono-num"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <input
                        type="number"
                        step="0.001"
                        value={tank.trimCorr || ''}
                        onChange={(e) =>
                          updateTankRow(tank.id, {
                            trimCorr: Number.parseFloat(e.target.value) || 0
                          })
                        }
                        placeholder="0.000"
                        className="w-20 text-right rounded border border-slate-200 px-2 py-1 font-mono-num"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <input
                        type="number"
                        step="0.001"
                        value={tank.volume || ''}
                        onChange={(e) =>
                          updateTankRow(tank.id, {
                            volume: Number.parseFloat(e.target.value) || 0
                          })
                        }
                        placeholder="0.000"
                        className="w-24 text-right rounded border border-slate-300 px-2 py-1 font-mono-num font-bold bg-blue-50/30"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <input
                        type="number"
                        step="0.001"
                        value={tank.density || ''}
                        onChange={(e) =>
                          updateTankRow(tank.id, {
                            density: Number.parseFloat(e.target.value) || 0
                          })
                        }
                        placeholder="1.025"
                        className="w-20 text-right rounded border border-slate-200 px-2 py-1 font-mono-num"
                      />
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono-num font-extrabold text-slate-900">
                      {formatNum(weight, 3)}
                    </td>
                    <td className="py-1.5 pl-2 text-right">
                      <button
                        type="button"
                        onClick={() => removeTankRow(tank.id)}
                        className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        title="Hapus baris"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Card Stack */}
        <div className="md:hidden space-y-2.5">
          {stage.tanks.map((tank) => {
            const weight = getTankWeight(tank);
            return (
              <div key={tank.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-1 min-w-0">
                    <input
                      type="text"
                      value={tank.name}
                      onChange={(e) => updateTankRow(tank.id, { name: e.target.value })}
                      className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-bold"
                    />
                    <select
                      value={tank.side}
                      onChange={(e) =>
                        updateTankRow(tank.id, { side: e.target.value as TankEntry['side'] })
                      }
                      className="rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-bold"
                    >
                      <option value="P">P</option>
                      <option value="S">S</option>
                      <option value="C">C</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono-num text-xs font-extrabold text-blue-700">
                      {formatNum(weight, 3)} MT
                    </span>
                    <button
                      type="button"
                      onClick={() => removeTankRow(tank.id)}
                      className="p-1 rounded text-slate-400 hover:text-rose-600"
                      title="Hapus tangki"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="block text-slate-500 mb-0.5">Kategori</span>
                    <select
                      value={tank.category}
                      onChange={(e) =>
                        updateTankRow(tank.id, { category: e.target.value as TankCategory })
                      }
                      className="w-full rounded border border-slate-300 bg-white px-1.5 py-1 font-semibold"
                    >
                      {Object.entries(CATEGORY_LABELS).map(([k, lbl]) => (
                        <option key={k} value={k}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <span className="block text-slate-500 mb-0.5">Sounding / Trim Corr</span>
                    <div className="grid grid-cols-2 gap-1">
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.001"
                        value={tank.sounding || ''}
                        onChange={(e) =>
                          updateTankRow(tank.id, { sounding: Number.parseFloat(e.target.value) || 0 })
                        }
                        placeholder="Snd"
                        className="w-full rounded border border-slate-300 bg-white px-1.5 py-1 font-mono-num"
                      />
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.001"
                        value={tank.trimCorr || ''}
                        onChange={(e) =>
                          updateTankRow(tank.id, { trimCorr: Number.parseFloat(e.target.value) || 0 })
                        }
                        placeholder="Trim"
                        className="w-full rounded border border-slate-300 bg-white px-1.5 py-1 font-mono-num"
                      />
                    </div>
                  </div>
                  <div>
                    <span className="block text-slate-500 mb-0.5">Volume (m³)</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.001"
                      value={tank.volume || ''}
                      onChange={(e) =>
                        updateTankRow(tank.id, { volume: Number.parseFloat(e.target.value) || 0 })
                      }
                      placeholder="0.000"
                      className="w-full rounded border border-slate-300 bg-white px-2 py-1 font-mono-num font-bold"
                    />
                  </div>
                  <div>
                    <span className="block text-slate-500 mb-0.5">Density</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.001"
                      value={tank.density || ''}
                      onChange={(e) =>
                        updateTankRow(tank.id, { density: Number.parseFloat(e.target.value) || 0 })
                      }
                      placeholder="1.025"
                      className="w-full rounded border border-slate-300 bg-white px-2 py-1 font-mono-num"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>
    </div>
  );
};
