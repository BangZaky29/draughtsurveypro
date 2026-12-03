import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Database, Lock, Ship, Table2, Unlock } from 'lucide-react';
import { formatNum } from '../core/calculations';
import { VESSEL_PRESETS } from '../core/presets/demoVessels';
import { useSurvey } from '../store/useSurveyStore';
import { NumericInput } from '../components/common/NumericInput';
import { SectionCard } from '../components/common/SectionCard';
import { StatusBadge } from '../components/common/StatusBadge';

export const VesselSetupPage: React.FC = () => {
  const {
    project,
    updateVessel,
    updateProjectMeta,
    setHydroRaw,
    hydroRows,
    hydroAnomalies,
    applyVesselPresetOnly,
    showToast
  } = useSurvey();

  const [showHydroPreview, setShowHydroPreview] = useState(false);
  const { vessel } = project;
  const computedLbm = Math.max(0, vessel.lpp - (vessel.distFp + vessel.distAp));

  return (
    <div className="space-y-4">
      {/* Quick Vessel Presets */}
      <SectionCard
        title="Preset Kapal & Data Demo"
        subtitle="Muat dimensi dan Hydrostatic Table standar dengan satu klik."
        icon={<Database className="w-4 h-4" />}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {VESSEL_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyVesselPresetOnly(preset.id)}
              className="text-left p-3 rounded-lg border border-slate-200 hover:border-blue-500 hover:bg-blue-50/30 transition"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-900">{preset.name}</span>
                <StatusBadge tone="info">Gunakan</StatusBadge>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">{preset.subtitle}</p>
            </button>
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
          </div>

          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            <NumericInput
              label="Light Ship"
              unit="MT"
              value={vessel.lightShip || ''}
              onChange={(v) => updateVessel({ lightShip: v === '' ? 0 : v })}
            />
            <NumericInput
              label="LPP / LBP"
              unit="m"
              value={vessel.lpp || ''}
              onChange={(v) => updateVessel({ lpp: v === '' ? 0 : v })}
              highlight
            />
            <NumericInput
              label="dF (Mark Depan -> FP)"
              unit="m"
              value={vessel.distFp || ''}
              onChange={(v) => updateVessel({ distFp: v === '' ? 0 : v })}
            />
            <NumericInput
              label="dA (Mark Belakang -> AP)"
              unit="m"
              value={vessel.distAp || ''}
              onChange={(v) => updateVessel({ distAp: v === '' ? 0 : v })}
            />
            <NumericInput
              label="LBM (Between Marks)"
              unit="m"
              value={vessel.lbmAuto ? Number(computedLbm.toFixed(3)) : vessel.lbm || ''}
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
              hint="0 jika mark tepat di midship; dihitung proporsional terhadap trim"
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
        subtitle="Format 5 kolom per baris: Draft | Displ | TPC | MTC | LCF"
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
            placeholder="Paste baris Hydrostatic Table di sini (Draft Displ TPC MTC LCF)..."
            className="w-full p-3 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white font-mono-num text-xs focus:outline-none focus:border-blue-600"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-slate-500">
              Mendukung pemisah spasi, tab Excel, koma, titik koma, atau pipe.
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
            <div className="max-h-64 overflow-auto rounded-lg border border-slate-200">
              <table className="w-full text-xs font-mono-num text-right">
                <thead className="bg-slate-100 text-slate-600 sticky top-0">
                  <tr>
                    <th className="px-2.5 py-1.5 text-left">Draft</th>
                    <th className="px-2.5 py-1.5">Displ</th>
                    <th className="px-2.5 py-1.5">TPC</th>
                    <th className="px-2.5 py-1.5">MTC</th>
                    <th className="px-2.5 py-1.5">LCF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {hydroRows.slice(0, 120).map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="px-2.5 py-1 text-left font-bold">{formatNum(row.draft, 2)}</td>
                      <td className="px-2.5 py-1">{formatNum(row.displ, 2)}</td>
                      <td className="px-2.5 py-1">{formatNum(row.tpc, 2)}</td>
                      <td className="px-2.5 py-1">{formatNum(row.mtc, 2)}</td>
                      <td className="px-2.5 py-1">{formatNum(row.lcf, 2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  );
};
