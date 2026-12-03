import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  Clock,
  Copy,
  FileSpreadsheet,
  MessageSquare,
  Plus,
  Printer,
  Trash2
} from 'lucide-react';
import { formatNum, formatSigned, toNumber } from '../core/calculations';
import { buildWhatsAppReport, type WhatsAppFormatMode } from '../core/formatters/whatsappReport';
import { useSurvey } from '../store/useSurveyStore';
import { SectionCard } from '../components/common/SectionCard';
import { StatusBadge } from '../components/common/StatusBadge';

type DocTab = 'statement' | 'whatsapp' | 'certificate' | 'timelog' | 'discrepancy';

export const DocumentsPage: React.FC = () => {
  const {
    project,
    initialResult,
    finalResult,
    constant,
    cargo,
    blDiscrepancy,
    shoreDiscrepancy,
    updateVessel,
    addTimeLog,
    updateTimeLog,
    removeTimeLog,
    showToast
  } = useSurvey();

  const [docTab, setDocTab] = useState<DocTab>('statement');
  const [waMode, setWaMode] = useState<WhatsAppFormatMode>('detailed');

  const dec = project.roundDecimals;
  const waText = buildWhatsAppReport(
    project,
    initialResult,
    finalResult,
    constant,
    cargo,
    blDiscrepancy,
    shoreDiscrepancy,
    waMode
  );

  const handleCopyWhatsApp = async () => {
    try {
      await navigator.clipboard.writeText(waText);
      showToast('Laporan WhatsApp disalin ke Clipboard!', 'success');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = waText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('Laporan WhatsApp disalin ke Clipboard!', 'success');
    }
  };

  const docTabs: Array<{ id: DocTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'statement', label: 'Draft Statement', icon: FileSpreadsheet },
    { id: 'whatsapp', label: 'Teks WhatsApp', icon: MessageSquare },
    { id: 'certificate', label: 'Certificate', icon: Award },
    { id: 'timelog', label: 'Time Log (SOF)', icon: Clock },
    { id: 'discrepancy', label: 'Discrepancy / LOP', icon: AlertTriangle }
  ];

  const initStage = project.stages.find((s) => s.kind === 'initial') ?? project.stages[0];
  const finalStage =
    [...project.stages].reverse().find((s) => s.kind === 'final') ??
    project.stages[project.stages.length - 1];

  return (
    <div className="space-y-4">
      {/* Sub-navigation & Print Controls */}
      <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-2 no-print">
        <div className="flex flex-wrap gap-1.5">
          {docTabs.map((t) => {
            const Icon = t.icon;
            const active = docTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setDocTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  active
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyWhatsApp}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy WA</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak / PDF</span>
          </button>
        </div>
      </div>

      {/* 1. DRAFT STATEMENT (SIDE-BY-SIDE INITIAL VS FINAL) */}
      {docTab === 'statement' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-7 space-y-5 print-container">
          <div className="text-center border-b-2 border-slate-900 pb-3">
            <div className="text-xs font-bold uppercase tracking-widest text-slate-500">
              {project.vessel.surveyCompany || 'INDEPENDENT MARINE SURVEYOR'}
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 mt-0.5">
              DRAFT STATEMENT
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1 text-xs">
            <InfoLine label="Report Number" value={project.vessel.reportNumber || '-'} />
            <InfoLine label="Light Ship" value={`${formatNum(project.vessel.lightShip, dec)} MT`} mono />
            <InfoLine label="Name of Vessel" value={project.vessel.vesselName || '-'} bold />
            <InfoLine label="Constant" value={`${formatNum(constant, dec)} MT`} mono />
            <InfoLine label="Kind of Cargo" value={project.vessel.cargoKind || '-'} />
            <InfoLine
              label="B/L Quantity"
              value={
                toNumber(project.targetQty) > 0
                  ? `${formatNum(toNumber(project.targetQty), dec)} MT`
                  : '-'
              }
              mono
            />
            <InfoLine label="Applicant" value={project.vessel.applicant || '-'} />
            <InfoLine
              label="Operation"
              value={project.operation === 'loading' ? 'LOADING' : 'DISCHARGING'}
            />
            <InfoLine label="Port" value={project.vessel.loadingPort || '-'} />
            <InfoLine label="LPP / LBM" value={`${formatNum(project.vessel.lpp, 3)} / ${formatNum(initialResult?.effectiveLbm ?? project.vessel.lbm, 3)} m`} mono />
          </div>

          {/* Comparison Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs border border-slate-300">
              <thead>
                <tr className="bg-slate-100 text-slate-700 border-b border-slate-300">
                  <th className="p-2 text-left font-bold">Description</th>
                  <th className="p-2 text-right font-bold border-l border-slate-300">
                    INITIAL ({initStage?.date || '-'})
                  </th>
                  <th className="p-2 text-right font-bold border-l border-slate-300">
                    {finalResult?.label.toUpperCase() || 'FINAL'} ({finalStage?.date || '-'})
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono-num">
                <StatementRow
                  label="Draft Forward (P / S / Mean)"
                  init={`${formatNum(initialResult?.dfp ?? 0, 3)} / ${formatNum(initialResult?.dfs ?? 0, 3)} / ${formatNum(initialResult?.df ?? 0, 3)}`}
                  fin={`${formatNum(finalResult?.dfp ?? 0, 3)} / ${formatNum(finalResult?.dfs ?? 0, 3)} / ${formatNum(finalResult?.df ?? 0, 3)}`}
                />
                <StatementRow
                  label="Stem Correction (Fwd)"
                  init={formatSigned(initialResult?.corrFp ?? 0, 3)}
                  fin={formatSigned(finalResult?.corrFp ?? 0, 3)}
                />
                <StatementRow
                  label="Corrected to F.P.P"
                  init={formatNum(initialResult?.dF ?? 0, 3)}
                  fin={formatNum(finalResult?.dF ?? 0, 3)}
                  bold
                />
                <StatementRow
                  label="Draft Aft (P / S / Mean)"
                  init={`${formatNum(initialResult?.dap ?? 0, 3)} / ${formatNum(initialResult?.das ?? 0, 3)} / ${formatNum(initialResult?.da ?? 0, 3)}`}
                  fin={`${formatNum(finalResult?.dap ?? 0, 3)} / ${formatNum(finalResult?.das ?? 0, 3)} / ${formatNum(finalResult?.da ?? 0, 3)}`}
                />
                <StatementRow
                  label="Stern Correction (Aft)"
                  init={formatSigned(initialResult?.corrAp ?? 0, 3)}
                  fin={formatSigned(finalResult?.corrAp ?? 0, 3)}
                />
                <StatementRow
                  label="Corrected to A.P.P"
                  init={formatNum(initialResult?.dA ?? 0, 3)}
                  fin={formatNum(finalResult?.dA ?? 0, 3)}
                  bold
                />
                <StatementRow
                  label="Mean Draft Fwd & Aft (AMD)"
                  init={formatNum(initialResult?.dM ?? 0, 4)}
                  fin={formatNum(finalResult?.dM ?? 0, 4)}
                />
                <StatementRow
                  label="Draft Midship (P / S / Corr)"
                  init={`${formatNum(initialResult?.dmp ?? 0, 3)} / ${formatNum(initialResult?.dms ?? 0, 3)} / ${formatNum(initialResult?.dmCorr ?? 0, 3)}`}
                  fin={`${formatNum(finalResult?.dmp ?? 0, 3)} / ${formatNum(finalResult?.dms ?? 0, 3)} / ${formatNum(finalResult?.dmCorr ?? 0, 3)}`}
                />
                <StatementRow
                  label="Mean of Means (MoM)"
                  init={formatNum(initialResult?.mom ?? 0, 5)}
                  fin={formatNum(finalResult?.mom ?? 0, 5)}
                />
                <StatementRow
                  label="Quarter Mean Draft (dMf)"
                  init={`${formatNum(initialResult?.qMean ?? 0, 6)} m`}
                  fin={`${formatNum(finalResult?.qMean ?? 0, 6)} m`}
                  highlight
                />
                <StatementRow
                  label="Displacement at Sea Water"
                  init={formatNum(initialResult?.displ ?? 0, 3)}
                  fin={formatNum(finalResult?.displ ?? 0, 3)}
                />
                <StatementRow
                  label="True Trim / 1st Trim Corr"
                  init={`${formatSigned(initialResult?.trueTrim ?? 0, 3)} m | ${formatSigned(initialResult?.firstTrimCorr ?? 0, 3)}`}
                  fin={`${formatSigned(finalResult?.trueTrim ?? 0, 3)} m | ${formatSigned(finalResult?.firstTrimCorr ?? 0, 3)}`}
                />
                <StatementRow
                  label="2nd Trim Correction"
                  init={formatSigned(initialResult?.secondTrimCorr ?? 0, 3)}
                  fin={formatSigned(finalResult?.secondTrimCorr ?? 0, 3)}
                />
                <StatementRow
                  label="Displacement Corrected for Trim"
                  init={formatNum(initialResult?.displTrim ?? 0, 3)}
                  fin={formatNum(finalResult?.displTrim ?? 0, 3)}
                />
                <StatementRow
                  label="Observed Density / Density Corr"
                  init={`${formatNum(initialResult?.density ?? 0, 4)} | ${formatSigned(initialResult?.densCorr ?? 0, 3)}`}
                  fin={`${formatNum(finalResult?.density ?? 0, 4)} | ${formatSigned(finalResult?.densCorr ?? 0, 3)}`}
                />
                <StatementRow
                  label="Displacement Corrected for Density"
                  init={formatNum(initialResult?.displDens ?? 0, 3)}
                  fin={formatNum(finalResult?.displDens ?? 0, 3)}
                  bold
                />
                <StatementRow
                  label="Total Consumable, Store & Ballast"
                  init={`-${formatNum(initialResult?.totalLiquids ?? 0, dec)}`}
                  fin={`-${formatNum(finalResult?.totalLiquids ?? 0, dec)}`}
                />
                <StatementRow
                  label="NET DISPLACEMENT (MT)"
                  init={formatNum(initialResult?.netDispl ?? 0, dec)}
                  fin={formatNum(finalResult?.netDispl ?? 0, dec)}
                  highlight
                />
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg bg-slate-900 text-white">
            <span className="text-xs font-bold uppercase tracking-wider">
              TOTAL CARGO {project.operation === 'loading' ? 'LOADED' : 'DISCHARGED'}
            </span>
            <span className="text-lg font-extrabold font-mono-num">
              {formatNum(cargo, dec)} MT
            </span>
          </div>

          <SignatureFooter
            surveyCompany={project.vessel.surveyCompany}
            surveyorName={project.vessel.surveyorName}
            chiefOfficerName={project.vessel.chiefOfficerName}
            onChangeSurveyor={(v) => updateVessel({ surveyorName: v })}
            onChangeChief={(v) => updateVessel({ chiefOfficerName: v })}
          />
        </div>
      )}

      {/* 2. WHATSAPP PREVIEW */}
      {docTab === 'whatsapp' && (
        <SectionCard
          title="Pratinjau Laporan WhatsApp"
          subtitle="Pilih mode ringkas untuk update jetty atau lengkap untuk laporan resmi."
          icon={<MessageSquare className="w-4 h-4" />}
          rightSlot={
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setWaMode('compact')}
                className={`px-3 py-1 rounded-md transition ${
                  waMode === 'compact' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
              >
                Ringkas
              </button>
              <button
                type="button"
                onClick={() => setWaMode('detailed')}
                className={`px-3 py-1 rounded-md transition ${
                  waMode === 'detailed' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
              >
                Lengkap
              </button>
            </div>
          }
        >
          <pre className="w-full p-4 rounded-xl bg-slate-50 border border-slate-200 font-mono-num text-xs leading-relaxed whitespace-pre-wrap overflow-x-auto text-slate-800">
            {waText}
          </pre>
        </SectionCard>
      )}

      {/* 3. CERTIFICATE OF DRAFT SURVEY */}
      {docTab === 'certificate' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-7 space-y-5 print-container">
          <div className="text-center border-b-2 border-slate-900 pb-3">
            <div className="text-xs font-bold uppercase tracking-widest text-slate-500">
              {project.vessel.surveyCompany || 'INDEPENDENT MARINE SURVEYOR'}
            </div>
            <h2 className="text-xl font-extrabold tracking-tight text-slate-900 mt-0.5">
              CERTIFICATE OF DRAFT SURVEY
            </h2>
            <p className="text-xs font-mono-num text-slate-600 mt-1">
              Ref No: {project.vessel.reportNumber || '-'} • Date: {finalStage?.date || '-'}
            </p>
          </div>

          <p className="text-xs text-slate-700 leading-relaxed">
            This is to certify that the undersigned Attending Surveyor conducted an official draught survey
            on board the vessel below to determine the weight of cargo{' '}
            <strong>{project.operation === 'loading' ? 'loaded' : 'discharged'}</strong>:
          </p>

          {/* Editable Ship Particulars */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <EditableParticular
              label="1. Name of Vessel"
              value={project.vessel.vesselName}
              onChange={(v) => updateVessel({ vesselName: v })}
            />
            <EditableParticular
              label="2. Description of Cargo"
              value={project.vessel.cargoKind}
              onChange={(v) => updateVessel({ cargoKind: v })}
            />
            <EditableParticular
              label="3. Call Sign"
              value={project.vessel.callSign}
              onChange={(v) => updateVessel({ callSign: v })}
            />
            <EditableParticular
              label="4. Flag"
              value={project.vessel.flag}
              onChange={(v) => updateVessel({ flag: v })}
            />
            <EditableParticular
              label="5. Gross Tonnage"
              value={project.vessel.grossTonnage}
              onChange={(v) => updateVessel({ grossTonnage: v })}
            />
            <EditableParticular
              label="6. Owners"
              value={project.vessel.owners}
              onChange={(v) => updateVessel({ owners: v })}
            />
            <EditableParticular
              label="7. Name of Master"
              value={project.vessel.masterName}
              onChange={(v) => updateVessel({ masterName: v })}
            />
            <EditableParticular
              label="8. Port of Destination"
              value={project.vessel.destinationPort}
              onChange={(v) => updateVessel({ destinationPort: v })}
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border border-slate-300 font-mono-num">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300">
                  <th className="p-2 text-left font-sans font-bold">DRAFT STATEMENT SUMMARY</th>
                  <th className="p-2 text-right font-sans font-bold border-l border-slate-300">INITIAL</th>
                  <th className="p-2 text-right font-sans font-bold border-l border-slate-300">FINAL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <StatementRow
                  label="Observed Density at Berth"
                  init={formatNum(initialResult?.density ?? 0, 4)}
                  fin={formatNum(finalResult?.density ?? 0, 4)}
                />
                <StatementRow
                  label="Forward (Corrected to F.P.P)"
                  init={`${formatNum(initialResult?.dF ?? 0, 3)} m`}
                  fin={`${formatNum(finalResult?.dF ?? 0, 3)} m`}
                />
                <StatementRow
                  label="Aft (Corrected to A.P.P)"
                  init={`${formatNum(initialResult?.dA ?? 0, 3)} m`}
                  fin={`${formatNum(finalResult?.dA ?? 0, 3)} m`}
                />
                <StatementRow
                  label="Midship Corrected"
                  init={`${formatNum(initialResult?.dmCorr ?? 0, 3)} m`}
                  fin={`${formatNum(finalResult?.dmCorr ?? 0, 3)} m`}
                />
                <StatementRow
                  label="Corrected for Hull Deformation (dMf)"
                  init={`${formatNum(initialResult?.qMean ?? 0, 6)} m`}
                  fin={`${formatNum(finalResult?.qMean ?? 0, 6)} m`}
                />
                <StatementRow
                  label="Corresponding Displacement (Density Corr.)"
                  init={`${formatNum(initialResult?.displDens ?? 0, 3)} MT`}
                  fin={`${formatNum(finalResult?.displDens ?? 0, 3)} MT`}
                />
                <StatementRow
                  label="Total Consumable, Store & Ballast"
                  init={`${formatNum(initialResult?.totalLiquids ?? 0, dec)} MT`}
                  fin={`${formatNum(finalResult?.totalLiquids ?? 0, dec)} MT`}
                />
                <StatementRow
                  label="Corrected Net Displacement"
                  init={`${formatNum(initialResult?.netDispl ?? 0, dec)} MT`}
                  fin={`${formatNum(finalResult?.netDispl ?? 0, dec)} MT`}
                  highlight
                />
              </tbody>
            </table>
          </div>

          <div className="p-4 rounded-lg border-2 border-slate-900 flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase">
              Total Cargo {project.operation === 'loading' ? 'Loading' : 'Discharging'}
            </span>
            <span className="text-xl font-extrabold font-mono-num">{formatNum(cargo, dec)} MT</span>
          </div>

          <SignatureFooter
            surveyCompany={project.vessel.surveyCompany}
            surveyorName={project.vessel.surveyorName}
            chiefOfficerName={project.vessel.chiefOfficerName}
            onChangeSurveyor={(v) => updateVessel({ surveyorName: v })}
            onChangeChief={(v) => updateVessel({ chiefOfficerName: v })}
          />
        </div>
      )}

      {/* 4. TIME LOG / STATEMENT OF FACTS */}
      {docTab === 'timelog' && (
        <SectionCard
          title="Time Log (Statement of Facts)"
          subtitle="Kronologis kegiatan survei & pemuatan/pembongkaran."
          icon={<Clock className="w-4 h-4" />}
          rightSlot={
            <button
              type="button"
              onClick={addTimeLog}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold no-print"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Baris</span>
            </button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                  <th className="py-2 pr-2 text-left w-10">No</th>
                  <th className="py-2 px-2 text-left">Occurrence / Kegiatan</th>
                  <th className="py-2 px-2 text-left w-36">Date</th>
                  <th className="py-2 px-2 text-left w-32">Time</th>
                  <th className="py-2 pl-2 text-right w-10 no-print">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {project.timeLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-400">
                      Belum ada catatan Time Log. Klik <strong>Tambah Baris</strong> untuk mencatat kronologi.
                    </td>
                  </tr>
                ) : (
                  project.timeLogs.map((row, idx) => (
                    <tr key={row.id}>
                      <td className="py-1.5 pr-2 font-mono-num font-bold text-slate-500">{idx + 1}</td>
                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          value={row.occurrence}
                          onChange={(e) => updateTimeLog(row.id, { occurrence: e.target.value })}
                          placeholder="Deskripsi aktivitas..."
                          className="w-full rounded border border-slate-200 px-2 py-1 font-semibold"
                        />
                      </td>
                      <td className="py-1.5 px-2">
                        <input
                          type="date"
                          value={row.date}
                          onChange={(e) => updateTimeLog(row.id, { date: e.target.value })}
                          className="w-full rounded border border-slate-200 px-2 py-1 font-mono-num"
                        />
                      </td>
                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          value={row.time}
                          onChange={(e) => updateTimeLog(row.id, { time: e.target.value })}
                          placeholder="08.00"
                          className="w-full rounded border border-slate-200 px-2 py-1 font-mono-num"
                        />
                      </td>
                      <td className="py-1.5 pl-2 text-right no-print">
                        <button
                          type="button"
                          onClick={() => removeTimeLog(row.id)}
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      {/* 5. DISCREPANCIES / LETTER OF PROTEST */}
      {docTab === 'discrepancy' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-7 space-y-5 print-container">
          <div className="border-b-2 border-slate-900 pb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                LETTER OF PROTEST — APPARENTLY DISCREPANCY
              </h2>
              <p className="text-xs text-slate-500">
                Evaluasi selisih hasil Draught Survey terhadap B/L Quantity dan Shore Scale (Toleransi{' '}
                {project.tolerancePercent}%).
              </p>
            </div>
            <StatusBadge
              tone={
                blDiscrepancy.status === 'exceeded' || shoreDiscrepancy.status === 'exceeded'
                  ? 'danger'
                  : 'success'
              }
              dot
            >
              {blDiscrepancy.status === 'exceeded' || shoreDiscrepancy.status === 'exceeded'
                ? 'Melebihi Toleransi'
                : 'Dalam Batas Toleransi'}
            </StatusBadge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Vs B/L Quantity */}
            <DiscrepancyCard
              title="1. Perbandingan vs Bill of Lading (B/L)"
              refLabel="Bill of Lading Quantity"
              surveyLabel="Final Draught Survey (SFAL / SFBD)"
              disc={blDiscrepancy}
              tolerance={project.tolerancePercent}
              decimals={dec}
            />

            {/* Vs Shore Scale */}
            <DiscrepancyCard
              title="2. Perbandingan vs Shore Scale (Timbangan Darat)"
              refLabel="Shore Scale / Weighbridge Figure"
              surveyLabel="Final Draught Survey Figure"
              disc={shoreDiscrepancy}
              tolerance={project.tolerancePercent}
              decimals={dec}
            />
          </div>

          <p className="text-[11px] text-slate-600 leading-relaxed border-t border-slate-200 pt-3">
            Note: SFAL = Ship Figure After Loading • SFBD = Ship Figure Before Discharging. This notice
            reflects findings at time of survey without prejudice to rights/liabilities of parties concerned.
          </p>

          <SignatureFooter
            surveyCompany={project.vessel.surveyCompany}
            surveyorName={project.vessel.surveyorName}
            chiefOfficerName={project.vessel.chiefOfficerName}
            onChangeSurveyor={(v) => updateVessel({ surveyorName: v })}
            onChangeChief={(v) => updateVessel({ chiefOfficerName: v })}
          />
        </div>
      )}
    </div>
  );
};

const InfoLine: React.FC<{ label: string; value: string; bold?: boolean; mono?: boolean }> = ({
  label,
  value,
  bold,
  mono
}) => (
  <div className="flex justify-between gap-3 py-1 border-b border-slate-100">
    <span className="text-slate-500">{label}</span>
    <span className={`text-right ${bold ? 'font-extrabold' : 'font-semibold'} ${mono ? 'font-mono-num' : ''}`}>
      {value}
    </span>
  </div>
);

const StatementRow: React.FC<{
  label: string;
  init: string;
  fin: string;
  bold?: boolean;
  highlight?: boolean;
}> = ({ label, init, fin, bold, highlight }) => (
  <tr className={highlight ? 'bg-blue-50/60 font-bold' : bold ? 'font-bold' : ''}>
    <td className="p-2 font-sans text-slate-800">{label}</td>
    <td className="p-2 text-right border-l border-slate-200">{init}</td>
    <td className="p-2 text-right border-l border-slate-200">{fin}</td>
  </tr>
);

const EditableParticular: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
}> = ({ label, value, onChange }) => (
  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1">
    <span className="text-slate-500 shrink-0">{label}</span>
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="text-right font-bold text-slate-900 bg-transparent focus:bg-slate-50 rounded px-1.5 py-0.5 w-full focus:outline-none"
    />
  </div>
);

const DiscrepancyCard: React.FC<{
  title: string;
  refLabel: string;
  surveyLabel: string;
  disc: ReturnType<typeof useSurvey>['blDiscrepancy'];
  tolerance: number;
  decimals: number;
}> = ({ title, refLabel, surveyLabel, disc, tolerance, decimals }) => {
  const tone =
    disc.status === 'ok'
      ? 'success'
      : disc.status === 'warning'
      ? 'warning'
      : disc.status === 'exceeded'
      ? 'danger'
      : 'neutral';

  return (
    <div className="rounded-xl border border-slate-200 p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-extrabold text-slate-900">{title}</h3>
        <StatusBadge tone={tone}>
          {disc.status === 'none'
            ? 'Belum Diisi'
            : disc.withinTolerance
            ? `OK (≤ ${tolerance}%)`
            : `Over (> ${tolerance}%)`}
        </StatusBadge>
      </div>
      <div className="space-y-1.5 text-xs font-mono-num">
        <div className="flex justify-between">
          <span className="font-sans text-slate-500">{refLabel}</span>
          <span className="font-bold">
            {disc.referenceQty > 0 ? `${formatNum(disc.referenceQty, decimals)} MT` : '-'}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="font-sans text-slate-500">{surveyLabel}</span>
          <span className="font-bold">{formatNum(disc.surveyCargo, decimals)} MT</span>
        </div>
        <div className="flex justify-between pt-1.5 border-t border-slate-100">
          <span className="font-sans font-bold text-slate-700">Difference</span>
          <span className="font-extrabold">
            {disc.referenceQty > 0
              ? `${formatSigned(disc.diffMt, decimals)} MT (${formatSigned(disc.diffPercent, 3)}%)`
              : '-'}
          </span>
        </div>
      </div>
    </div>
  );
};

const SignatureFooter: React.FC<{
  surveyCompany: string;
  surveyorName: string;
  chiefOfficerName: string;
  onChangeSurveyor: (val: string) => void;
  onChangeChief: (val: string) => void;
}> = ({ surveyCompany, surveyorName, chiefOfficerName, onChangeSurveyor, onChangeChief }) => (
  <div className="grid grid-cols-2 gap-8 pt-6 print-break-inside-avoid text-xs text-center">
    <div className="space-y-14">
      <div className="font-bold uppercase text-slate-700">
        {surveyCompany || 'PT. OPTIMUS MARINE INDONESIA'}
      </div>
      <div>
        <input
          type="text"
          value={surveyorName}
          onChange={(e) => onChangeSurveyor(e.target.value)}
          placeholder="Nama Surveyor"
          className="text-center font-extrabold uppercase text-slate-900 border-b border-slate-400 pb-0.5 w-full max-w-[220px] focus:outline-none"
        />
        <div className="text-[11px] text-slate-500 mt-1">Attending Surveyor</div>
      </div>
    </div>

    <div className="space-y-14">
      <div className="font-bold uppercase text-slate-700">VESSEL REPRESENTATIVE</div>
      <div>
        <input
          type="text"
          value={chiefOfficerName}
          onChange={(e) => onChangeChief(e.target.value)}
          placeholder="Nama Chief Officer"
          className="text-center font-extrabold uppercase text-slate-900 border-b border-slate-400 pb-0.5 w-full max-w-[220px] focus:outline-none"
        />
        <div className="text-[11px] text-slate-500 mt-1">Chief Officer / Master</div>
      </div>
    </div>
  </div>
);
