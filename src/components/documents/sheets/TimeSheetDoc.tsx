import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { formatNum, toNumber } from '../../../core/calculations';
import { createDefaultDocumentOverrides } from '../../../core/presets/demoVessels';
import { useSurvey } from '../../../store/useSurveyStore';
import { A4SheetWrapper } from '../shared/A4SheetWrapper';
import { InlineText } from '../shared/InlineEditable';
import { LetterheadHeader } from '../shared/LetterheadHeader';
import { SignatureBlock } from '../shared/SignatureBlock';

export const TimeSheetDoc: React.FC = () => {
  const {
    project,
    updateVessel,
    updateProjectMeta,
    updateDocumentSection,
    addTimeLog,
    updateTimeLog,
    removeTimeLog
  } = useSurvey();

  const docs =
    project.documents ?? createDefaultDocumentOverrides(project.operation, project.vessel.reportNumber);
  const tl = docs.timeLog;
  const dec = project.roundDecimals;

  const setTl = (patch: Partial<typeof tl>) => updateDocumentSection('timeLog', patch);

  return (
    <A4SheetWrapper>
      <LetterheadHeader companyName={project.vessel.surveyCompany} />

      <div className="space-y-1.5 text-[9.5px] text-slate-900">
        {/* Centered Title */}
        <div className="text-center">
          <InlineText
            value={tl.title}
            onChange={(v) => setTl({ title: v })}
            align="center"
            className="text-sm font-extrabold uppercase tracking-wider underline underline-offset-4 w-56"
          />
        </div>

        {/* Header Info + Loading/Discharging Check */}
        <div className="grid grid-cols-[1fr_140px] gap-4 items-start">
          <div className="space-y-0">
            <MetaRow
              label="REPORT NUMBER"
              value={project.vessel.reportNumber}
              onChange={(v) => updateVessel({ reportNumber: v })}
              mono
            />
            <MetaRow
              label="NAME OF VESSEL"
              value={project.vessel.vesselName}
              onChange={(v) => updateVessel({ vesselName: v })}
              bold
            />
            <MetaRow
              label="KIND OF CARGO"
              value={project.vessel.cargoKind}
              onChange={(v) => updateVessel({ cargoKind: v })}
            />
            <MetaRow
              label="APPLICANT"
              value={project.vessel.applicant}
              onChange={(v) => updateVessel({ applicant: v })}
            />
            <MetaRow
              label={project.operation === 'loading' ? 'LOADING PORT' : 'DISCHARGE PORT'}
              value={project.vessel.loadingPort}
              onChange={(v) => updateVessel({ loadingPort: v })}
            />
            <div className="grid grid-cols-[120px_10px_1fr] items-center">
              <span className="font-bold">B/L QUANTITY</span>
              <span>:</span>
              <span className="font-mono-num font-bold">
                {toNumber(project.targetQty) > 0
                  ? `${formatNum(toNumber(project.targetQty), dec)} MT`
                  : '-'}
              </span>
            </div>
          </div>

          {/* Operation Checkbox */}
          <div className="border border-slate-400 rounded p-1.5 space-y-1 text-[9.5px] font-bold">
            <button
              type="button"
              onClick={() => updateProjectMeta({ operation: 'loading' })}
              className="flex items-center gap-2 w-full text-left"
            >
              <span className="w-4 h-4 border border-slate-700 inline-flex items-center justify-center font-mono-num">
                {project.operation === 'loading' ? 'X' : ''}
              </span>
              <span>Loading</span>
            </button>
            <button
              type="button"
              onClick={() => updateProjectMeta({ operation: 'discharging' })}
              className="flex items-center gap-2 w-full text-left"
            >
              <span className="w-4 h-4 border border-slate-700 inline-flex items-center justify-center font-mono-num">
                {project.operation === 'discharging' ? 'X' : ''}
              </span>
              <span>Discharging</span>
            </button>
          </div>
        </div>

        {/* Chronological Table */}
        <div>
          <table className="w-full border-collapse border border-slate-700 text-[9.5px]">
            <thead>
              <tr className="bg-slate-100 font-bold text-center">
                <th className="border border-slate-700 py-0.5 px-1.5 w-8">NO.</th>
                <th className="border border-slate-700 py-0.5 px-2 text-left">OCCURRENCY</th>
                <th className="border border-slate-700 py-0.5 px-2 w-24">DATE</th>
                <th className="border border-slate-700 py-0.5 px-2 w-24">TIME</th>
                <th className="border border-slate-700 py-0.5 px-1 w-7 no-print" />
              </tr>
            </thead>
            <tbody>
              {project.timeLogs.map((row, idx) => (
                <tr key={row.id}>
                  <td className="border border-slate-700 py-0 px-1.5 text-center font-mono-num font-semibold">
                    {idx + 1}
                  </td>
                  <td className="border border-slate-700 py-0 px-1.5">
                    <InlineText
                      value={row.occurrence}
                      onChange={(v) => updateTimeLog(row.id, { occurrence: v })}
                      placeholder="Kegiatan..."
                      className="w-full text-[9.5px]"
                    />
                  </td>
                  <td className="border border-slate-700 py-0 px-1.5">
                    <InlineText
                      value={row.date}
                      onChange={(v) => updateTimeLog(row.id, { date: v })}
                      align="center"
                      placeholder="YYYY-MM-DD"
                      className="w-full font-mono-num text-[9.5px]"
                    />
                  </td>
                  <td className="border border-slate-700 py-0 px-1.5">
                    <InlineText
                      value={row.time}
                      onChange={(v) => updateTimeLog(row.id, { time: v })}
                      align="center"
                      placeholder="00.00"
                      className="w-full font-mono-num text-[9.5px]"
                    />
                  </td>
                  <td className="border border-slate-700 py-0 px-1 text-center no-print">
                    <button
                      type="button"
                      onClick={() => removeTimeLog(row.id)}
                      className="text-slate-400 hover:text-rose-600"
                      title="Hapus baris"
                    >
                      <Trash2 className="w-3 h-3 mx-auto" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-1 flex justify-end no-print">
            <button
              type="button"
              onClick={addTimeLog}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold"
            >
              <Plus className="w-3 h-3" />
              <span>Tambah Baris Time Log</span>
            </button>
          </div>
        </div>

        {/* Remarks */}
        <div className="border border-slate-500 rounded px-2.5 py-1.5 space-y-0.5 text-[10px]">
          <div className="font-bold">REMARKS :</div>
          <div className="flex items-center gap-1.5">
            <span className="font-bold">1.</span>
            <InlineText
              value={tl.remark1}
              onChange={(v) => setTl({ remark1: v })}
              className="w-full text-[10px]"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-bold">2.</span>
            <InlineText
              value={tl.remark2}
              onChange={(v) => setTl({ remark2: v })}
              className="w-full text-[10px]"
            />
          </div>
        </div>

        {/* Signatures */}
        <SignatureBlock
          leftCompany={project.vessel.surveyCompany || 'PT. OPTIMUS MARINE INDONESIA'}
          leftName={tl.surveyorName}
          leftRole="Attending Surveyor"
          onLeftNameChange={(v) => setTl({ surveyorName: v })}
          leftStamped
          rightHeading="VESSEL REPRESENTATIVE"
          rightName={tl.chiefOfficerName}
          rightRole="Chief Officer"
          onRightNameChange={(v) => setTl({ chiefOfficerName: v })}
          showStamp={docs.showStamp}
          burhanudinSignaturePng={docs.burhanudinSignaturePng}
          compact
        />
      </div>
    </A4SheetWrapper>
  );
};

const MetaRow: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
  bold?: boolean;
  mono?: boolean;
}> = ({ label, value, onChange, bold, mono }) => (
  <div className="grid grid-cols-[120px_10px_1fr] items-center">
    <span className="font-bold">{label}</span>
    <span>:</span>
    <InlineText
      value={value}
      onChange={onChange}
      className={`w-full ${bold ? 'font-extrabold' : 'font-semibold'} ${
        mono ? 'font-mono-num' : ''
      }`}
    />
  </div>
);
