import React from 'react';
import { formatNum } from '../../../core/calculations';
import { createDefaultDocumentOverrides } from '../../../core/presets/demoVessels';
import { useSurvey } from '../../../store/useSurveyStore';
import { A4SheetWrapper } from '../shared/A4SheetWrapper';
import { InlineText, InlineTextarea } from '../shared/InlineEditable';
import { LetterheadHeader } from '../shared/LetterheadHeader';
import { SignatureBlock } from '../shared/SignatureBlock';

export const CertificateDoc: React.FC = () => {
  const { project, initialResult, finalResult, cargo, updateVessel, updateDocumentSection } =
    useSurvey();

  const docs =
    project.documents ?? createDefaultDocumentOverrides(project.operation, project.vessel.reportNumber);
  const cert = docs.certificate;
  const dec = project.roundDecimals;

  const finalStage =
    [...project.stages].reverse().find((s) => s.kind === 'final') ??
    project.stages[project.stages.length - 1];

  const setCert = (patch: Partial<typeof cert>) => updateDocumentSection('certificate', patch);

  return (
    <A4SheetWrapper>
      <LetterheadHeader companyName={project.vessel.surveyCompany} />

      <div className="space-y-3 text-[10.5px] text-slate-900">
        {/* Stacked Title matching Excel Certificate */}
        <div className="text-center pt-1">
          <InlineText
            value={cert.title}
            onChange={(v) => setCert({ title: v })}
            align="center"
            className="text-base font-extrabold uppercase tracking-wider underline underline-offset-4 w-full"
          />
        </div>

        {/* Date & Ref No aligned right */}
        <div className="flex justify-end">
          <div className="w-64 space-y-0.5 text-[10px]">
            <div className="grid grid-cols-[65px_8px_1fr] items-center">
              <span className="font-semibold">Date</span>
              <span>:</span>
              <span className="font-mono-num font-bold">{finalStage?.date || '-'}</span>
            </div>
            <div className="grid grid-cols-[65px_8px_1fr] items-center">
              <span className="font-semibold">Ref. No</span>
              <span>:</span>
              <InlineText
                value={project.vessel.reportNumber}
                onChange={(v) => updateVessel({ reportNumber: v })}
                className="font-mono-num font-bold w-full"
              />
            </div>
          </div>
        </div>

        {/* Certification Intro */}
        <InlineTextarea
          value={cert.introText}
          onChange={(v) => setCert({ introText: v })}
          rows={2}
          className="text-[10.5px] leading-relaxed"
        />

        {/* GENERAL PARTICULARS */}
        <div className="space-y-1">
          <div className="font-extrabold uppercase underline underline-offset-2 text-[11px]">
            GENERAL PARTICULARS
          </div>
          <div className="space-y-0.5 pl-1">
            <ParticularRow
              no="1."
              label="Name of Vessel"
              value={project.vessel.vesselName}
              onChange={(v) => updateVessel({ vesselName: v })}
              bold
            />
            <ParticularRow
              no="2."
              label="Description of Cargo"
              value={project.vessel.cargoKind}
              onChange={(v) => updateVessel({ cargoKind: v })}
            />
            <ParticularRow
              no="a."
              label="Call Sign"
              value={project.vessel.callSign}
              onChange={(v) => updateVessel({ callSign: v })}
              indent
            />
            <ParticularRow
              no="b."
              label="Flag"
              value={project.vessel.flag}
              onChange={(v) => updateVessel({ flag: v })}
              indent
            />
            <ParticularRow
              no="3."
              label="Gross Tonnage"
              value={project.vessel.grossTonnage}
              onChange={(v) => updateVessel({ grossTonnage: v })}
            />
            <ParticularRow
              no="4."
              label="Owners"
              value={project.vessel.owners}
              onChange={(v) => updateVessel({ owners: v })}
            />
            <ParticularRow
              no="5."
              label="Name of Master"
              value={project.vessel.masterName}
              onChange={(v) => updateVessel({ masterName: v })}
            />
            <ParticularRow
              no="6."
              label="Port of Shipment"
              value={project.vessel.loadingPort}
              onChange={(v) => updateVessel({ loadingPort: v })}
            />
            <ParticularRow
              no="7."
              label="Port of Destination"
              value={project.vessel.destinationPort}
              onChange={(v) => updateVessel({ destinationPort: v })}
            />
            <ParticularRow
              no="8."
              label="Attending Date"
              value={cert.attendingDate}
              onChange={(v) => setCert({ attendingDate: v })}
            />
          </div>
        </div>

        {/* DRAFT STATEMENT SUMMARY */}
        <div className="space-y-1">
          <div className="font-extrabold uppercase underline underline-offset-2 text-[11px]">
            DRAFT STATEMENT
          </div>
          <table className="w-full border-collapse border border-slate-700 text-[10px]">
            <thead>
              <tr className="bg-slate-100 font-bold">
                <th className="border border-slate-700 px-2 py-1 text-left">Description</th>
                <th className="border border-slate-700 px-2 py-1 text-right w-36">INITIAL</th>
                <th className="border border-slate-700 px-2 py-1 text-right w-36">FINAL</th>
              </tr>
            </thead>
            <tbody className="font-mono-num">
              <CertRow
                label="Observed Density at Berth"
                init={formatNum(initialResult?.density ?? 0, 4)}
                fin={formatNum(finalResult?.density ?? 0, 4)}
              />
              <tr>
                <td className="border border-slate-700 px-2 py-0.5 font-sans font-bold" colSpan={3}>
                  Ship Draft :
                </td>
              </tr>
              <CertRow
                label="   Forward ( Corrected to F.P.P )"
                init={`${formatNum(initialResult?.dF ?? 0, 3)} m`}
                fin={`${formatNum(finalResult?.dF ?? 0, 3)} m`}
              />
              <CertRow
                label="   Aft ( Corrected to A.P.P )"
                init={`${formatNum(initialResult?.dA ?? 0, 3)} m`}
                fin={`${formatNum(finalResult?.dA ?? 0, 3)} m`}
              />
              <CertRow
                label="   Midship"
                init={`${formatNum(initialResult?.dmCorr ?? 0, 3)} m`}
                fin={`${formatNum(finalResult?.dmCorr ?? 0, 3)} m`}
              />
              <CertRow
                label="   Mean of Means"
                init={`${formatNum(initialResult?.mom ?? 0, 5)} m`}
                fin={`${formatNum(finalResult?.mom ?? 0, 5)} m`}
              />
              <CertRow
                label="Corrected for Hull Deformation"
                init={`${formatNum(initialResult?.qMean ?? 0, 6)} m`}
                fin={`${formatNum(finalResult?.qMean ?? 0, 6)} m`}
                bold
              />
              <CertRow
                label="Corresponding Displacement"
                init={`${formatNum(initialResult?.displDens ?? 0, 3)} MT`}
                fin={`${formatNum(finalResult?.displDens ?? 0, 3)} MT`}
              />
              <CertRow
                label="Total Consumable Store and Ballast"
                init={`${formatNum(initialResult?.totalLiquids ?? 0, dec)} MT`}
                fin={`${formatNum(finalResult?.totalLiquids ?? 0, dec)} MT`}
              />
              <CertRow
                label="Corrected Displacement"
                init={`${formatNum(initialResult?.netDispl ?? 0, dec)} MT`}
                fin={`${formatNum(finalResult?.netDispl ?? 0, dec)} MT`}
                highlight
              />
            </tbody>
          </table>

          <div className="border-2 border-slate-900 px-3 py-1.5 flex items-center justify-between bg-slate-50 font-extrabold text-xs">
            <span>
              Total Cargo {project.operation === 'loading' ? 'Loading' : 'Discharging'} :
            </span>
            <span className="font-mono-num text-sm">{formatNum(cargo, dec)} M/T</span>
          </div>
        </div>

        {/* Signatures */}
        <SignatureBlock
          leftCompany={project.vessel.surveyCompany || 'PT. OPTIMUS MARINE INDONESIA'}
          leftName={cert.surveyorName}
          leftRole="Attending Surveyor"
          onLeftNameChange={(v) => setCert({ surveyorName: v })}
          leftStamped
          rightHeading="VESSEL REPRESENTATIVE"
          rightName={cert.chiefOfficerName}
          rightRole="Chief Officer"
          onRightNameChange={(v) => setCert({ chiefOfficerName: v })}
          showStamp={docs.showStamp}
          burhanudinSignaturePng={docs.burhanudinSignaturePng}
          compact
        />
      </div>
    </A4SheetWrapper>
  );
};

const ParticularRow: React.FC<{
  no: string;
  label: string;
  value: string;
  onChange: (val: string) => void;
  indent?: boolean;
  bold?: boolean;
}> = ({ no, label, value, onChange, indent = false, bold = false }) => (
  <div className="grid grid-cols-[24px_150px_8px_1fr] items-center">
    <span className={`font-semibold ${indent ? 'pl-2' : ''}`}>{no}</span>
    <span className={indent ? 'pl-2' : ''}>{label}</span>
    <span>:</span>
    <InlineText
      value={value}
      onChange={onChange}
      className={`w-full text-[10.5px] ${bold ? 'font-extrabold' : 'font-semibold'}`}
    />
  </div>
);

const CertRow: React.FC<{
  label: string;
  init: string;
  fin: string;
  bold?: boolean;
  highlight?: boolean;
}> = ({ label, init, fin, bold = false, highlight = false }) => (
  <tr className={highlight ? 'bg-slate-100 font-extrabold' : bold ? 'font-bold' : ''}>
    <td className="border border-slate-700 px-2 py-0.5 font-sans whitespace-pre">{label}</td>
    <td className="border border-slate-700 px-2 py-0.5 text-right">{init}</td>
    <td className="border border-slate-700 px-2 py-0.5 text-right">{fin}</td>
  </tr>
);
