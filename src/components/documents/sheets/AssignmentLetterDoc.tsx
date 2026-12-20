import React from 'react';
import { formatNum, toNumber } from '../../../core/calculations';
import { createDefaultDocumentOverrides } from '../../../core/presets/demoVessels';
import { useSurvey } from '../../../store/useSurveyStore';
import { A4SheetWrapper } from '../shared/A4SheetWrapper';
import { InlineText, InlineTextarea } from '../shared/InlineEditable';
import { LetterheadHeader } from '../shared/LetterheadHeader';
import { SignatureBlock } from '../shared/SignatureBlock';

export const AssignmentLetterDoc: React.FC = () => {
  const { project, updateVessel, updateDocumentSection } = useSurvey();
  const docs =
    project.documents ??
    createDefaultDocumentOverrides(
      project.operation,
      project.vessel.reportNumber,
      project.vessel.surveyorName,
      project.vessel.chiefOfficerName
    );
  const st = docs.assignmentLetter;
  const dec = project.roundDecimals;

  const setField = (patch: Partial<typeof st>) => updateDocumentSection('assignmentLetter', patch);

  return (
    <A4SheetWrapper>
      <LetterheadHeader companyName={project.vessel.surveyCompany} />

      <div className="space-y-4 text-[11px] leading-relaxed text-slate-900">
        {/* Title */}
        <div className="text-center border-b-2 border-slate-900 pb-2">
          <InlineText
            value={st.title}
            onChange={(v) => setField({ title: v })}
            align="center"
            className="text-base font-extrabold tracking-widest uppercase w-full"
          />
          <div className="flex items-center justify-center gap-1 text-xs font-mono-num mt-0.5">
            <span>Ref. No :</span>
            <InlineText
              value={st.letterNo}
              onChange={(v) => setField({ letterNo: v })}
              align="center"
              className="font-bold w-56"
            />
          </div>
        </div>

        {/* Opening */}
        <InlineTextarea
          value={st.openingText}
          onChange={(v) => setField({ openingText: v })}
          rows={2}
          className="text-[11px] leading-relaxed"
        />

        {/* Assigned Surveyor Box */}
        <div className="border border-slate-300 rounded px-3.5 py-2.5 bg-slate-50/60 space-y-1">
          <div className="grid grid-cols-[155px_10px_1fr] items-center">
            <span className="font-semibold">Assigned Officer</span>
            <span>:</span>
            <InlineText
              value={st.assigneeName}
              onChange={(v) => setField({ assigneeName: v })}
              className="font-extrabold uppercase w-full"
            />
          </div>
          <div className="grid grid-cols-[155px_10px_1fr] items-center">
            <span className="font-semibold">Position / Title</span>
            <span>:</span>
            <InlineText
              value={st.assigneePosition}
              onChange={(v) => setField({ assigneePosition: v })}
              className="font-semibold w-full"
            />
          </div>
          <div className="grid grid-cols-[155px_10px_1fr] items-center">
            <span className="font-semibold">Company / Organization</span>
            <span>:</span>
            <InlineText
              value={project.vessel.surveyCompany}
              onChange={(v) => updateVessel({ surveyCompany: v })}
              className="font-semibold uppercase w-full"
            />
          </div>
        </div>

        {/* Assignment Vessel Details */}
        <div className="space-y-1">
          <div className="font-bold uppercase text-[11px] text-slate-800">
            Assignment &amp; Vessel Particulars :
          </div>
          <div className="border border-slate-300 rounded px-3.5 py-2.5 space-y-1">
            <RowField
              label="Report / Order Ref."
              value={project.vessel.reportNumber}
              onChange={(v) => updateVessel({ reportNumber: v })}
              mono
            />
            <RowField
              label="Name of Vessel"
              value={project.vessel.vesselName}
              onChange={(v) => updateVessel({ vesselName: v })}
              bold
            />
            <RowField
              label="Description of Cargo"
              value={project.vessel.cargoKind}
              onChange={(v) => updateVessel({ cargoKind: v })}
            />
            <RowField
              label="Applicant / Principal"
              value={project.vessel.applicant}
              onChange={(v) => updateVessel({ applicant: v })}
            />
            <RowField
              label={project.operation === 'loading' ? 'Port of Loading' : 'Port of Discharge'}
              value={project.vessel.loadingPort}
              onChange={(v) => updateVessel({ loadingPort: v })}
            />
            <RowField
              label="Port of Destination"
              value={project.vessel.destinationPort}
              onChange={(v) => updateVessel({ destinationPort: v })}
            />
            <div className="grid grid-cols-[155px_10px_1fr] items-center">
              <span className="font-semibold">Operation / B/L Qty</span>
              <span>:</span>
              <span className="font-mono-num font-bold">
                {project.operation === 'loading' ? 'LOADING' : 'DISCHARGING'}
                {toNumber(project.targetQty) > 0
                  ? ` — ${formatNum(toNumber(project.targetQty), dec)} MT`
                  : ''}
              </span>
            </div>
            <RowField
              label="Assignment Date"
              value={st.date}
              onChange={(v) => setField({ date: v })}
              mono
            />
          </div>
        </div>

        {/* Scope & Closing */}
        <div className="space-y-2">
          <div className="font-bold text-[11px]">Scope of Work :</div>
          <InlineTextarea
            value={st.assignmentScope}
            onChange={(v) => setField({ assignmentScope: v })}
            rows={3}
            className="text-[11px] leading-relaxed"
          />
          <InlineTextarea
            value={st.closingText}
            onChange={(v) => setField({ closingText: v })}
            rows={2}
            className="text-[11px] leading-relaxed"
          />
        </div>

        {/* Signatures: Left = M. Burhanudin (Stamped + PNG), Right = Assigned Surveyor */}
        <div className="pt-2">
          <div className="text-right text-[11px] mb-1">
            Issued on Date:{' '}
            <InlineText
              value={st.date}
              onChange={(v) => setField({ date: v })}
              align="right"
              className="font-mono-num font-bold w-28"
            />
          </div>
          <SignatureBlock
            leftCompany={project.vessel.surveyCompany || 'PT. OPTIMUS MARINE INDONESIA'}
            leftName={st.assignorName}
            leftRole={st.assignorTitle}
            onLeftNameChange={(v) => setField({ assignorName: v })}
            onLeftRoleChange={(v) => setField({ assignorTitle: v })}
            leftStamped
            leftShowSignature
            rightHeading="ASSIGNED SURVEYOR"
            rightName={st.assigneeName}
            rightRole={st.assigneePosition}
            onRightNameChange={(v) => setField({ assigneeName: v })}
            onRightRoleChange={(v) => setField({ assigneePosition: v })}
            rightStamped={false}
            rightShowSignature={false}
            showStamp={docs.showStamp}
            burhanudinSignaturePng={docs.burhanudinSignaturePng}
          />
        </div>
      </div>
    </A4SheetWrapper>
  );
};

const RowField: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
  bold?: boolean;
  mono?: boolean;
}> = ({ label, value, onChange, bold, mono }) => (
  <div className="grid grid-cols-[155px_10px_1fr] items-center">
    <span className="font-semibold">{label}</span>
    <span>:</span>
    <InlineText
      value={value}
      onChange={onChange}
      className={`w-full ${bold ? 'font-extrabold' : 'font-semibold'} ${mono ? 'font-mono-num' : ''
        }`}
    />
  </div>
);
