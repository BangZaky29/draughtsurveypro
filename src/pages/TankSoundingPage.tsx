import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Droplets,
  Plus,
  Search,
  Trash2
} from 'lucide-react';
import {
  aggregateTanksByCategory,
  formatNum,
  getCorrectedSounding,
  getTankWeight,
  sumLiquids
} from '../core/calculations';
import { handleOfficeKeyDown } from '../core/navigation/officeKeyboardNav';
import { useSurvey } from '../store/useSurveyStore';
import type { TankCategory, TankEntry } from '../types/survey';
import { SectionCard } from '../components/common/SectionCard';
import { StatusBadge } from '../components/common/StatusBadge';

/**
 * Compact decimal cell input accepting both Indonesian comma (,) and dot (.) cleanly on mobile & desktop.
 */
const CompactDecimalInput: React.FC<{
  value: number;
  onChange: (val: number) => void;
  placeholder?: string;
  className?: string;
  title?: string;
}> = ({ value, onChange, placeholder = '0.000', className = '', title }) => {
  const [text, setText] = useState<string>(() => (value === 0 ? '' : String(value)));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (focused) return;
    setText(value === 0 ? '' : String(value));
  }, [value, focused]);

  return (
    <input
      type="text"
      inputMode="decimal"
      data-nav-cell="true"
      autoComplete="off"
      spellCheck={false}
      title={title}
      value={text}
      placeholder={placeholder}
      onFocus={() => setFocused(true)}
      onBlur={() => {
        setFocused(false);
        const parsed = Number.parseFloat(text.replace(',', '.'));
        if (Number.isFinite(parsed)) {
          onChange(parsed);
          setText(parsed === 0 ? '' : String(parsed));
        } else {
          onChange(0);
          setText('');
        }
      }}
      onChange={(e) => {
        const raw = e.target.value;
        if (!/^-?[\d.,]*$/.test(raw)) return;
        setText(raw);
        if (raw === '') {
          onChange(0);
          return;
        }
        if (raw === '-' || raw === '.' || raw === ',' || raw === '-.' || raw === '-,') return;
        const parsed = Number.parseFloat(raw.replace(',', '.'));
        if (Number.isFinite(parsed)) onChange(parsed);
      }}
      onKeyDown={handleOfficeKeyDown}
      className={`scroll-mt-36 scroll-mb-24 focus:ring-2 focus:ring-blue-500/75 focus:outline-none ${className}`}
    />
  );
};

const CATEGORY_LABELS: Record<TankCategory, string> = {
  ballast: 'Ballast (BW)',
  fw: 'Fresh Water (FW)',
  fo: 'Fuel Oil (FO)',
  do: 'Diesel Oil (DO)',
  lo: 'Lubricant Oil (LO)',
  others: 'Others'
};

type TankFilterMode = 'all' | 'filled' | 'ballast' | 'fw' | 'bunker';

export const TankSoundingPage: React.FC = () => {
  const { project, activeStageId, setActiveStageId, setActiveTab, updateStage, showToast } =
    useSurvey();
  const stage = project.stages.find((s) => s.id === activeStageId) ?? project.stages[0];

  const [tankQuery, setTankQuery] = useState('');
  const [tankFilter, setTankFilter] = useState<TankFilterMode>('all');

  const categoryTotals = aggregateTanksByCategory(stage.tanks);
  const grandTotal = sumLiquids(categoryTotals);

  const filterCounts = useMemo(() => {
    let filled = 0;
    let ballast = 0;
    let fw = 0;
    let bunker = 0;
    for (const t of stage.tanks) {
      if (getTankWeight(t) > 0 || t.volume > 0) filled++;
      if (t.category === 'ballast') ballast++;
      else if (t.category === 'fw') fw++;
      else bunker++;
    }
    return { total: stage.tanks.length, filled, ballast, fw, bunker };
  }, [stage.tanks]);

  const visibleTanks = useMemo(() => {
    const q = tankQuery.trim().toLowerCase();
    return stage.tanks.filter((t) => {
      if (tankFilter === 'filled' && !(getTankWeight(t) > 0 || t.volume > 0)) return false;
      if (tankFilter === 'ballast' && t.category !== 'ballast') return false;
      if (tankFilter === 'fw' && t.category !== 'fw') return false;
      if (tankFilter === 'bunker' && (t.category === 'ballast' || t.category === 'fw')) return false;
      if (q) {
        return (
          t.name.toLowerCase().includes(q) ||
          CATEGORY_LABELS[t.category].toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [stage.tanks, tankFilter, tankQuery]);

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
        subtitle="Berat (MT) = Volume (m³) × Density (t/m³) • Shift+Enter (↓) & Shift+Panah (↑↓←→) pindah sel."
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
        {/* Search & Filter Chips */}
        <div className="mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `Semua (${filterCounts.total})` },
                { id: 'filled', label: `Terisi >0 (${filterCounts.filled})` },
                { id: 'ballast', label: `Ballast (${filterCounts.ballast})` },
                { id: 'fw', label: `FW (${filterCounts.fw})` },
                { id: 'bunker', label: `Bunker/Lain (${filterCounts.bunker})` }
              ] as Array<{ id: TankFilterMode; label: string }>
            ).map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setTankFilter(chip.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition ${
                  tankFilter === chip.id
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-52">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={tankQuery}
              onChange={(e) => setTankQuery(e.target.value)}
              placeholder="Cari tangki (mis. W.B.T 2)"
              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-blue-600"
            />
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto" data-nav-scope="true">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-2 pr-2 text-left">Tangki / Compartment</th>
                <th className="py-2 px-2 text-center">Sisi</th>
                <th className="py-2 px-2 text-left">Kategori</th>
                <th className="py-2 px-2 text-right">Sounding (m)</th>
                <th className="py-2 px-2 text-right">Trim Corr (m)</th>
                <th className="py-2 px-2 text-right">Corr. Snd (m)</th>
                <th className="py-2 px-2 text-right">Volume (m³)</th>
                <th className="py-2 px-2 text-right">Density</th>
                <th className="py-2 px-2 text-right">Weight (MT)</th>
                <th className="py-2 pl-2 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleTanks.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-6 text-center text-slate-400 text-xs">
                    Tidak ada tangki yang cocok dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                visibleTanks.map((tank) => {
                  const weight = getTankWeight(tank);
                  const corrSnd = getCorrectedSounding(tank);
                  const missingDensity = tank.volume > 0 && tank.density <= 0;
                  const isFilled = weight > 0 || tank.volume > 0;
                  return (
                    <tr
                      key={tank.id}
                      className={
                        isFilled ? 'bg-blue-50/40 hover:bg-blue-50/70' : 'hover:bg-slate-50/70'
                      }
                    >
                    <td className="py-1.5 pr-2">
                      <input
                        type="text"
                        data-nav-cell="true"
                        value={tank.name}
                        onChange={(e) => updateTankRow(tank.id, { name: e.target.value })}
                        onKeyDown={handleOfficeKeyDown}
                        className="w-full scroll-mt-36 scroll-mb-24 rounded border border-slate-200 px-2 py-1 font-semibold text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-500/75 focus:outline-none"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <select
                        data-nav-cell="true"
                        value={tank.side}
                        onChange={(e) =>
                          updateTankRow(tank.id, { side: e.target.value as TankEntry['side'] })
                        }
                        onKeyDown={handleOfficeKeyDown}
                        className="scroll-mt-36 scroll-mb-24 rounded border border-slate-200 px-1.5 py-1 font-bold bg-white focus:ring-2 focus:ring-blue-500/75 focus:outline-none"
                      >
                        <option value="P">P</option>
                        <option value="S">S</option>
                        <option value="C">C</option>
                      </select>
                    </td>
                    <td className="py-1.5 px-2">
                      <select
                        data-nav-cell="true"
                        value={tank.category}
                        onChange={(e) =>
                          updateTankRow(tank.id, { category: e.target.value as TankCategory })
                        }
                        onKeyDown={handleOfficeKeyDown}
                        className="scroll-mt-36 scroll-mb-24 rounded border border-slate-200 px-2 py-1 font-semibold bg-white focus:ring-2 focus:ring-blue-500/75 focus:outline-none"
                      >
                        {Object.entries(CATEGORY_LABELS).map(([k, lbl]) => (
                          <option key={k} value={k}>
                            {lbl}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-1.5 px-2">
                      <CompactDecimalInput
                        value={tank.sounding}
                        onChange={(v) => updateTankRow(tank.id, { sounding: v })}
                        placeholder="0.000"
                        className="w-20 text-right rounded border border-slate-200 px-2 py-1 font-mono-num"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <CompactDecimalInput
                        value={tank.trimCorr}
                        onChange={(v) => updateTankRow(tank.id, { trimCorr: v })}
                        placeholder="0.000"
                        className="w-20 text-right rounded border border-slate-200 px-2 py-1 font-mono-num"
                      />
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono-num font-semibold text-slate-600">
                      {formatNum(corrSnd, 3)}
                    </td>
                    <td className="py-1.5 px-2">
                      <CompactDecimalInput
                        value={tank.volume}
                        onChange={(v) => updateTankRow(tank.id, { volume: Math.max(0, v) })}
                        placeholder="0.000"
                        className="w-24 text-right rounded border border-slate-300 px-2 py-1 font-mono-num font-bold bg-blue-50/30"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <CompactDecimalInput
                        value={tank.density}
                        onChange={(v) => updateTankRow(tank.id, { density: Math.max(0, v) })}
                        placeholder="1.025"
                        title={missingDensity ? 'Density 0 menghasilkan berat 0 MT!' : undefined}
                        className={`w-20 text-right rounded border px-2 py-1 font-mono-num ${
                          missingDensity
                            ? 'border-amber-500 bg-amber-50 text-amber-900 font-bold'
                            : 'border-slate-200'
                        }`}
                      />
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono-num font-extrabold text-slate-900">
                      {formatNum(weight, 3)}
                    </td>
                    <td className="py-1.5 pl-2 text-right">
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => removeTankRow(tank.id)}
                        className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        title="Hapus baris"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>

        {/* Mobile Card Stack */}
        <div className="md:hidden space-y-2.5" data-nav-scope="true">
          {visibleTanks.length === 0 ? (
            <div className="py-6 text-center text-slate-400 text-xs rounded-xl bg-slate-50 border border-dashed border-slate-300">
              Tidak ada tangki yang cocok dengan filter saat ini.
            </div>
          ) : (
            visibleTanks.map((tank) => {
              const weight = getTankWeight(tank);
              const isFilled = weight > 0 || tank.volume > 0;
              return (
                <div
                  key={tank.id}
                  className={`p-3 rounded-xl border space-y-2 ${
                    isFilled
                      ? 'bg-blue-50/50 border-blue-300'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-1 min-w-0">
                    <input
                      type="text"
                      data-nav-cell="true"
                      value={tank.name}
                      onChange={(e) => updateTankRow(tank.id, { name: e.target.value })}
                      onKeyDown={handleOfficeKeyDown}
                      className="w-full scroll-mt-36 scroll-mb-24 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-bold focus:ring-2 focus:ring-blue-500/75 focus:outline-none"
                    />
                    <select
                      data-nav-cell="true"
                      value={tank.side}
                      onChange={(e) =>
                        updateTankRow(tank.id, { side: e.target.value as TankEntry['side'] })
                      }
                      onKeyDown={handleOfficeKeyDown}
                      className="scroll-mt-36 scroll-mb-24 rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-bold focus:ring-2 focus:ring-blue-500/75 focus:outline-none"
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
                      tabIndex={-1}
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
                      data-nav-cell="true"
                      value={tank.category}
                      onChange={(e) =>
                        updateTankRow(tank.id, { category: e.target.value as TankCategory })
                      }
                      onKeyDown={handleOfficeKeyDown}
                      className="w-full scroll-mt-36 scroll-mb-24 rounded border border-slate-300 bg-white px-1.5 py-1 font-semibold focus:ring-2 focus:ring-blue-500/75 focus:outline-none"
                    >
                      {Object.entries(CATEGORY_LABELS).map(([k, lbl]) => (
                        <option key={k} value={k}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <span className="block text-slate-500 mb-0.5">
                      Sounding / Trim (Corr: {formatNum(getCorrectedSounding(tank), 3)})
                    </span>
                    <div className="grid grid-cols-2 gap-1">
                      <CompactDecimalInput
                        value={tank.sounding}
                        onChange={(v) => updateTankRow(tank.id, { sounding: v })}
                        placeholder="Snd"
                        className="w-full rounded border border-slate-300 bg-white px-1.5 py-1 font-mono-num"
                      />
                      <CompactDecimalInput
                        value={tank.trimCorr}
                        onChange={(v) => updateTankRow(tank.id, { trimCorr: v })}
                        placeholder="Trim"
                        className="w-full rounded border border-slate-300 bg-white px-1.5 py-1 font-mono-num"
                      />
                    </div>
                  </div>
                  <div>
                    <span className="block text-slate-500 mb-0.5">Volume (m³)</span>
                    <CompactDecimalInput
                      value={tank.volume}
                      onChange={(v) => updateTankRow(tank.id, { volume: Math.max(0, v) })}
                      placeholder="0.000"
                      className="w-full rounded border border-slate-300 bg-white px-2 py-1 font-mono-num font-bold"
                    />
                  </div>
                  <div>
                    <span className="block text-slate-500 mb-0.5">Density</span>
                    <CompactDecimalInput
                      value={tank.density}
                      onChange={(v) => updateTankRow(tank.id, { density: Math.max(0, v) })}
                      placeholder="1.025"
                      className="w-full rounded border border-slate-300 bg-white px-2 py-1 font-mono-num"
                    />
                  </div>
                </div>
              </div>
            );
          }))}
        </div>
      </SectionCard>

      {/* Workflow Navigation Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={() => setActiveTab('survey')}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>2. Input Draft Survey</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('documents')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition"
        >
          <span>Lanjut ke 4. Laporan &amp; Dokumen</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
