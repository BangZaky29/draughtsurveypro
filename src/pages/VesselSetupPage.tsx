import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Database, Lock, Search, Ship, Table2, Unlock } from 'lucide-react';
import { formatNum, getSuggestedDraftBracket } from '../core/calculations';
import { VESSEL_PRESETS } from '../core/presets/demoVessels';
import { useSurvey } from '../store/useSurveyStore';
import { NumericInput } from '../components/common/NumericInput';
import { SectionCard } from '../components/common/SectionCard';
import { StatusBadge } from '../components/common/StatusBadge';

type DraftRangeFilter = 'all' | '2_4' | '4_6' | '6_8' | '8_10';

export const VesselSetupPage: React.FC = () => {
  const {
    project,
    updateVessel,
    updateProjectMeta,
    setHydroRaw,
    hydroRows,
    hydroAnomalies,
    orderedResults,
    applyVesselPresetOnly,
    loadDemoPreset,
    showToast
  } = useSurvey();

  const [showHydroPreview, setShowHydroPreview] = useState(true);
  const [draftQuery, setDraftQuery] = useState('');
  const [rangeFilter, setRangeFilter] = useState<DraftRangeFilter>('all');

  const { vessel } = project;
  const computedLbm = Math.max(0, vessel.lpp - (vessel.distFp + vessel.distAp));

  const anomalyDraftSet = useMemo(
    () => new Set(hydroAnomalies.map((a) => a.draft.toFixed(2))),
    [hydroAnomalies]
  );

  const filteredHydroRows = useMemo(() => {
    const q = draftQuery.trim().replace(',', '.');
    return hydroRows.filter((row) => {
      if (rangeFilter === '2_4' && (row.draft < 2 || row.draft >= 4)) return false;
      if (rangeFilter === '4_6' && (row.draft < 4 || row.draft >= 6)) return false;
      if (rangeFilter === '6_8' && (row.draft < 6 || row.draft >= 8)) return false;
      if (rangeFilter === '8_10' && row.draft < 8) return false;
      if (q) {
        return row.draft.toFixed(2).includes(q) || String(row.draft).includes(q);
      }
      return true;
    });
  }, [hydroRows, rangeFilter, draftQuery]);

  return (
    <div className="space-y-4">
      {/* Quick Vessel Presets */}
      <SectionCard
        title="Preset Kapal & Data Demo"
        subtitle="Pilih muat full demo (kapal + angka survei) atau profil & tabel kapal saja."
        icon={<Database className="w-4 h-4" />}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {VESSEL_PRESETS.map((preset) => (
            <div
              key={preset.id}
              className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5"
            >
              <div>
                <div className="text-xs font-extrabold text-slate-900">{preset.name}</div>
                <p className="text-[11px] text-slate-500 mt-0.5">{preset.subtitle}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    loadDemoPreset(preset.id as 'iris-triumph' | 'splendor-taichung')
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold transition"
                >
                  Muat Full Demo
                </button>
                <button
                  type="button"
                  onClick={() => applyVesselPresetOnly(preset.id)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-bold transition"
                >
                  Profil &amp; Tabel Saja
                </button>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Dimensi Utama & Identitas */}
      <SectionCard
        title="Identitas & Dimensi Utama Kapal"
        subtitle="Parameter perpendicular dan konvensi tabel hidrostatik."
        icon={<Ship className="w-4 h-4" />}
        rightSlot={
          <StatusBadge tone={vessel.lpp > 0 ? 'success' : 'warning'} dot>
            {vessel.lpp > 0 ? `LBM ${formatNum(vessel.lbmAuto ? computedLbm : vessel.lbm, 3)} m` : 'LPP Kosong'}
          </StatusBadge>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Nama Kapal (Vessel Name)
              </label>
              <input
                type="text"
                value={vessel.vesselName}
                onChange={(e) => updateVessel({ vesselName: e.target.value })}
                placeholder="Contoh: MV. IRIS TRIUMPH"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Report / Ref. Number
              </label>
              <input
                type="text"
                value={vessel.reportNumber}
                onChange={(e) => updateVessel({ reportNumber: e.target.value })}
                placeholder="PKS/L/0063 - 1126/PDG"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-num font-semibold focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Jenis Muatan (Cargo)
              </label>
              <input
                type="text"
                value={vessel.cargoKind}
                onChange={(e) => updateVessel({ cargoKind: e.target.value })}
                placeholder="PALM KERNEL SHELL IN BULK"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Loading / Discharge Port
              </label>
              <input
                type="text"
                value={vessel.loadingPort}
                onChange={(e) => updateVessel({ loadingPort: e.target.value })}
                placeholder="JETTY 103 TELUK BAYUR"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Applicant / Charterer
              </label>
              <input
                type="text"
                value={vessel.applicant}
                onChange={(e) => updateVessel({ applicant: e.target.value })}
                placeholder="PT. ALPHA PACIFIC AGENCY"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold focus:outline-none focus:border-blue-600"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Chief Officer (Patokan TTD Semua Dokumen)
              </label>
              <input
                type="text"
                value={vessel.chiefOfficerName ?? ''}
                onChange={(e) => updateVessel({ chiefOfficerName: e.target.value })}
                placeholder="Contoh: ZARRAGA FRANCISCO SUMAGUE"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold uppercase focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                Otomatis menjadi nama perwakilan kapal (Chief Officer) pada kolom tanda tangan semua dokumen.
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            <NumericInput
              label="Light Ship"
              unit="MT"
              value={vessel.lightShip}
              onChange={(v) => updateVessel({ lightShip: v === '' ? 0 : v })}
            />
            <NumericInput
              label="LPP / LBP"
              unit="m"
              value={vessel.lpp}
              onChange={(v) => updateVessel({ lpp: v === '' ? 0 : v })}
              highlight
            />
            <NumericInput
              label="dF (Mark Depan -> FP)"
              unit="m"
              value={vessel.distFp}
              onChange={(v) => updateVessel({ distFp: v === '' ? 0 : v })}
              hint="Isi negatif jika mark di depan FPP"
            />
            <NumericInput
              label="dA (Mark Belakang -> AP)"
              unit="m"
              value={vessel.distAp}
              onChange={(v) => updateVessel({ distAp: v === '' ? 0 : v })}
              hint="Isi negatif jika mark di belakang APP"
            />
            <NumericInput
              label="LBM (Between Marks)"
              unit="m"
              value={vessel.lbmAuto ? Number(computedLbm.toFixed(3)) : vessel.lbm}
              disabled={vessel.lbmAuto}
              onChange={(v) => updateVessel({ lbm: v === '' ? 0 : v })}
              rightSlot={
                <button
                  type="button"
                  onClick={() => updateVessel({ lbmAuto: !vessel.lbmAuto, lbm: computedLbm })}
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 hover:underline"
                >
                  {vessel.lbmAuto ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                  {vessel.lbmAuto ? 'Auto' : 'Manual'}
                </button>
              }
            />
            <NumericInput
              label="dM / dam (Offset Midship)"
              unit="m"
              value={vessel.dam}
              onChange={(v) => updateVessel({ dam: v === '' ? 0 : v })}
              hint="0 jika tepat di midship; (+) aft / (-) fwd"
            />
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-600">
                Konvensi LCF Tabel
              </label>
              <select
                value={vessel.lcfConvention}
                onChange={(e) =>
                  updateVessel({ lcfConvention: e.target.value as typeof vessel.lcfConvention })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold focus:outline-none focus:border-blue-600"
              >
                <option value="aft_pos">(-) Forward / (+) Aft</option>
                <option value="fwd_pos">(+) Forward / (-) Aft</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-600">
                Std. Density Tabel
              </label>
              <select
                value={vessel.standardDensity}
                onChange={(e) => updateVessel({ standardDensity: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono-num font-bold focus:outline-none focus:border-blue-600"
              >
                <option value={1.025}>1.025 (Sea Water)</option>
                <option value={1.0}>1.000 (Fresh Water)</option>
              </select>
            </div>
          </div>

          {/* Target B/L & Shore Scale & Tolerance */}
          <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <NumericInput
              label="Target B/L Quantity (Opsional)"
              unit="MT"
              value={project.targetQty}
              onChange={(v) => updateProjectMeta({ targetQty: v })}
              placeholder="10600.000"
            />
            <NumericInput
              label="Shore Scale / Timbangan Darat"
              unit="MT"
              value={project.shoreScaleQty}
              onChange={(v) => updateProjectMeta({ shoreScaleQty: v })}
              placeholder="Opsional"
            />
            <NumericInput
              label="Batas Toleransi Selisih"
              unit="%"
              step="0.05"
              value={project.tolerancePercent}
              onChange={(v) => updateProjectMeta({ tolerancePercent: v === '' ? 0.3 : v })}
            />
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-600">
                Mode Pembulatan
              </label>
              <select
                value={project.roundingMode}
                onChange={(e) =>
                  updateProjectMeta({ roundingMode: e.target.value as typeof project.roundingMode })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold focus:outline-none focus:border-blue-600"
              >
                <option value="statement">Standar Statement</option>
                <option value="round">Terdekat (Full)</option>
                <option value="ceil">Ke Atas (Ceil)</option>
                <option value="floor">Ke Bawah (Floor)</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-600">
                Presisi Desimal
              </label>
              <select
                value={project.roundDecimals}
                onChange={(e) =>
                  updateProjectMeta({
                    roundDecimals: Number(e.target.value) as typeof project.roundDecimals
                  })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono-num font-bold focus:outline-none focus:border-blue-600"
              >
                <option value={3}>3 Desimal</option>
                <option value={2}>2 Desimal</option>
                <option value={1}>1 Desimal</option>
                <option value={0}>0 Desimal</option>
              </select>
            </div>
          </div>
        </div>
      </SectionCard>

      {/* Hydrostatic Table Input + Anomaly Validator */}
      <SectionCard
        title="Hydrostatic Table (Copy-Paste Excel / PDF)"
        subtitle="Format 5 kolom per baris: Draft | Displ | MTC | TPC | LCF"
        icon={<Table2 className="w-4 h-4" />}
        rightSlot={
          <div className="flex items-center gap-2">
            <StatusBadge tone={hydroRows.length > 0 ? 'success' : 'danger'} dot>
              {hydroRows.length} baris
            </StatusBadge>
            <button
              type="button"
              onClick={() => setShowHydroPreview((p) => !p)}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
            >
              {showHydroPreview ? 'Tutup Preview' : 'Preview Tabel'}
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          {/* Active Stage Target Drafts Guide (dMf & MTC ±0.50 m) */}
          {orderedResults.some((r) => r.qMean > 0) && (
            <div className="p-3 rounded-lg bg-blue-50/70 border border-blue-200 space-y-1.5 text-xs">
              <div className="font-bold text-blue-950">
                Target Draft Aktif (Acuan Baris yang Dicari di Hydrostatic Book):
              </div>
              <div className="space-y-1">
                {orderedResults
                  .filter((r) => r.qMean > 0)
                  .map((r) => {
                    const bMain = getSuggestedDraftBracket(r.qMean);
                    const bMtc1 = getSuggestedDraftBracket(r.qMean + 0.5);
                    const bMtc2 = getSuggestedDraftBracket(r.qMean - 0.5);
                    const okMain = !r.hydroMain.missingBracket && !r.hydroMain.outOfRange;
                    const okMtc1 = !r.hydroMtc1.missingBracket && !r.hydroMtc1.outOfRange;
                    const okMtc2 = !r.hydroMtc2.missingBracket && !r.hydroMtc2.outOfRange;
                    return (
                      <div
                        key={r.id}
                        className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono-num"
                      >
                        <span className="font-sans font-bold text-slate-800 min-w-[68px]">
                          {r.label}:
                        </span>
                        <StatusBadge tone={okMain ? 'success' : 'warning'}>
                          dMf {formatNum(r.qMean, 4)} → {bMain.low.toFixed(2)}–{bMain.high.toFixed(2)} m
                        </StatusBadge>
                        <StatusBadge tone={okMtc1 ? 'success' : 'warning'}>
                          MTC1 {formatNum(r.qMean + 0.5, 4)} → {bMtc1.low.toFixed(2)}–{bMtc1.high.toFixed(2)} m
                        </StatusBadge>
                        <StatusBadge tone={okMtc2 ? 'success' : 'warning'}>
                          MTC2 {formatNum(r.qMean - 0.5, 4)} → {bMtc2.low.toFixed(2)}–{bMtc2.high.toFixed(2)} m
                        </StatusBadge>
                      </div>
                    );
                  })}
              </div>
              <p className="text-[11px] text-blue-900/80">
                Anda cukup memasukkan baris di sekitar target di atas (tidak harus berurutan dari awal sampai akhir). Tabel otomatis diurutkan.
              </p>
            </div>
          )}

          {hydroAnomalies.length > 0 ? (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>Terdeteksi {hydroAnomalies.length} potensi typo/anomali pada tabel:</span>
              </div>
              <ul className="list-disc pl-5 font-mono-num text-[11px] space-y-0.5">
                {hydroAnomalies.slice(0, 5).map((a, i) => (
                  <li key={i}>{a.message}</li>
                ))}
              </ul>
            </div>
          ) : hydroRows.length > 0 ? (
            <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                Tabel tervalidasi mulus ({formatNum(hydroRows[0].draft, 2)} m –{' '}
                {formatNum(hydroRows[hydroRows.length - 1].draft, 2)} m).
              </span>
            </div>
          ) : null}

          <textarea
            rows={7}
            value={project.hydroRaw}
            onChange={(e) => setHydroRaw(e.target.value)}
            placeholder="Paste baris Hydrostatic Table di sini (Draft Displ MTC TPC LCF), boleh acak & mendukung koma Indonesia (mis: 4,06 8.681,23 157,99 22,93 -3,39)..."
            className="w-full p-3 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white font-mono-num text-xs focus:outline-none focus:border-blue-600"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-slate-500">
              Mendukung desimal koma/titik (mis. 3,56 atau 3.56), pemisah ribuan (8.681,23), spasi, tab Excel, atau CSV. Baris otomatis diurutkan berdasarkan Draft.
            </p>
            <button
              type="button"
              onClick={() => showToast(`Tabel hidrostatik aktif (${hydroRows.length} baris).`, 'success')}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
            >
              Validasi Tabel
            </button>
          </div>

          {showHydroPreview && hydroRows.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  {(
                    [
                      { id: 'all', label: `Semua (${hydroRows.length})` },
                      { id: '2_4', label: '2.00 – 3.99 m' },
                      { id: '4_6', label: '4.00 – 5.99 m' },
                      { id: '6_8', label: '6.00 – 7.99 m' },
                      { id: '8_10', label: '8.00 – 10.00+ m' }
                    ] as const
                  ).map((btn) => (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => setRangeFilter(btn.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                        rangeFilter === btn.id
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-48">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={draftQuery}
                    onChange={(e) => setDraftQuery(e.target.value)}
                    placeholder="Cari draft (mis. 9.54)"
                    className="w-full pl-8 pr-2.5 py-1 rounded-lg border border-slate-300 text-xs font-mono-num focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="max-h-72 overflow-auto rounded-lg border border-slate-200">
                <table className="w-full text-xs font-mono-num text-right">
                  <thead className="bg-slate-100 text-slate-600 sticky top-0 z-10">
                    <tr>
                      <th className="px-2.5 py-1.5 text-left">Draft</th>
                      <th className="px-2.5 py-1.5">Displ</th>
                      <th className="px-2.5 py-1.5">MTC</th>
                      <th className="px-2.5 py-1.5">TPC</th>
                      <th className="px-2.5 py-1.5">LCF</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredHydroRows.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-4 text-center font-sans text-slate-400">
                          Tidak ada baris draft yang cocok.
                        </td>
                      </tr>
                    ) : (
                      filteredHydroRows.map((row, idx) => {
                        const isAnomaly = anomalyDraftSet.has(row.draft.toFixed(2));
                        return (
                          <tr
                            key={`${row.draft}_${idx}`}
                            className={
                              isAnomaly ? 'bg-amber-50 text-amber-950' : 'hover:bg-slate-50'
                            }
                          >
                            <td className="px-2.5 py-1 text-left font-bold">
                              {formatNum(row.draft, 2)}
                              {isAnomaly && (
                                <span className="ml-1.5 text-[10px] font-sans font-bold text-amber-700">
                                  ⚠
                                </span>
                              )}
                            </td>
                            <td className="px-2.5 py-1">{formatNum(row.displ, 2)}</td>
                            <td className="px-2.5 py-1">{formatNum(row.mtc, 2)}</td>
                            <td className="px-2.5 py-1">{formatNum(row.tpc, 2)}</td>
                            <td className="px-2.5 py-1">{formatNum(row.lcf, 2)}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              <div className="text-[11px] text-slate-500 flex justify-between">
                <span>Menampilkan {filteredHydroRows.length} dari {hydroRows.length} baris</span>
                <span>
                  Rentang aktif: {formatNum(hydroRows[0].draft, 2)} m –{' '}
                  {formatNum(hydroRows[hydroRows.length - 1].draft, 2)} m
                </span>
              </div>
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  );
};
