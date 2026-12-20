import React from 'react';
import { formatNum, formatSigned, toNumber } from '../../../core/calculations';
import { createDefaultDocumentOverrides } from '../../../core/presets/demoVessels';
import { useSurvey } from '../../../store/useSurveyStore';
import { A4SheetWrapper } from '../shared/A4SheetWrapper';
import { InlineText } from '../shared/InlineEditable';
import { LetterheadHeader } from '../shared/LetterheadHeader';
import { SignatureBlock } from '../shared/SignatureBlock';

export const DraftStatementDoc: React.FC = () => {
  const {
    project,
    initialResult,
    finalResult,
    constant,
    cargo,
    updateVessel,
    updateStage,
    updateDocumentSection
  } = useSurvey();

  const docs =
    project.documents ?? createDefaultDocumentOverrides(project.operation, project.vessel.reportNumber);
  const ds = docs.draftStatement;
  const dec = project.roundDecimals;

  const initStage = project.stages.find((s) => s.kind === 'initial') ?? project.stages[0];
  const finalStage =
    [...project.stages].reverse().find((s) => s.kind === 'final') ??
    project.stages[project.stages.length - 1];

  const setDs = (patch: Partial<typeof ds>) => updateDocumentSection('draftStatement', patch);

  return (
    <A4SheetWrapper>
      <LetterheadHeader companyName={project.vessel.surveyCompany} />

      <div className="space-y-2 text-[9.5px] text-slate-900">
        {/* Title */}
        <div className="text-center pb-0.5">
          <InlineText
            value={ds.title}
            onChange={(v) => setDs({ title: v })}
            align="center"
            className="text-sm font-extrabold uppercase tracking-wider underline underline-offset-4 w-64"
          />
        </div>

        {/* 2-Column Header Particulars */}
        <div className="grid grid-cols-[1fr_210px] gap-6 text-[9.5px]">
          <div className="space-y-0.5">
            <PairField
              label="REPORT NUMBER"
              value={project.vessel.reportNumber}
              onChange={(v) => updateVessel({ reportNumber: v })}
              mono
            />
            <PairField
              label="NAME OF VESSEL"
              value={project.vessel.vesselName}
              onChange={(v) => updateVessel({ vesselName: v })}
              bold
            />
            <PairField
              label="KIND OF CARGO"
              value={project.vessel.cargoKind}
              onChange={(v) => updateVessel({ cargoKind: v })}
            />
            <PairField
              label="APPLICANT"
              value={project.vessel.applicant}
              onChange={(v) => updateVessel({ applicant: v })}
            />
            <PairField
              label={project.operation === 'loading' ? 'LOADING PORT' : 'DISCHARGE PORT'}
              value={project.vessel.loadingPort}
              onChange={(v) => updateVessel({ loadingPort: v })}
            />
            <div className="grid grid-cols-[105px_8px_1fr] items-center">
              <span className="font-bold">B/L QUANTITY</span>
              <span>:</span>
              <span className="font-mono-num font-bold">
                {toNumber(project.targetQty) > 0
                  ? `${formatNum(toNumber(project.targetQty), dec)} MT`
                  : '-'}
              </span>
            </div>
          </div>

          <div className="space-y-0.5">
            <div className="grid grid-cols-[85px_8px_1fr] items-center">
              <span className="font-bold">LIGHT SHIP</span>
              <span>:</span>
              <span className="font-mono-num font-bold text-right">
                {formatNum(project.vessel.lightShip, dec)} MT
              </span>
            </div>
            <div className="grid grid-cols-[85px_8px_1fr] items-center">
              <span className="font-bold">CONSTANT</span>
              <span>:</span>
              <span className="font-mono-num font-bold text-right">
                {formatNum(constant, dec)} MT
              </span>
            </div>
            <div className="grid grid-cols-[85px_8px_1fr] items-center">
              <span className="font-bold">LPP / LBM</span>
              <span>:</span>
              <span className="font-mono-num text-right">
                {formatNum(project.vessel.lpp, 2)} / {formatNum(initialResult?.effectiveLbm ?? project.vessel.lbm, 2)} m
              </span>
            </div>
          </div>
        </div>

        {/* Excel-Matched Draft Statement Table */}
        <table className="w-full border-collapse border border-slate-700 text-[9.5px]">
          <thead>
            <tr className="bg-slate-50">
              <th className="border border-slate-700 px-2 py-0.5 text-left font-bold">
                DATE &amp; TIME
              </th>
              <th className="border border-slate-700 px-1 py-0.5 text-center font-mono-num" colSpan={2}>
                <InlineText
                  value={initStage.date}
                  onChange={(v) => updateStage(initStage.id, { date: v })}
                  align="center"
                  className="w-full font-mono-num text-[9px] font-bold whitespace-nowrap"
                />
              </th>
              <th className="border border-slate-700 px-1 py-0.5 text-center font-mono-num">
                <InlineText
                  value={initStage.timeRange}
                  onChange={(v) => updateStage(initStage.id, { timeRange: v })}
                  align="center"
                  className="w-full font-mono-num text-[9px] font-bold whitespace-nowrap"
                />
              </th>
              <th className="border border-slate-700 px-1 py-0.5 text-center font-mono-num" colSpan={2}>
                <InlineText
                  value={finalStage.date}
                  onChange={(v) => updateStage(finalStage.id, { date: v })}
                  align="center"
                  className="w-full font-mono-num text-[9px] font-bold whitespace-nowrap"
                />
              </th>
              <th className="border border-slate-700 px-1 py-0.5 text-center font-mono-num">
                <InlineText
                  value={finalStage.timeRange}
                  onChange={(v) => updateStage(finalStage.id, { timeRange: v })}
                  align="center"
                  className="w-full font-mono-num text-[9px] font-bold whitespace-nowrap"
                />
              </th>
            </tr>
            <tr className="bg-slate-100 font-extrabold text-center">
              <th className="border border-slate-700 px-2 py-0.5 text-left uppercase">
                {project.operation}
              </th>
              <th className="border border-slate-700 px-1 py-0.5" colSpan={3}>
                INITIAL
              </th>
              <th className="border border-slate-700 px-1 py-0.5" colSpan={3}>
                {finalResult?.label.toUpperCase() || 'FINAL'}
              </th>
            </tr>
            <tr className="bg-slate-50 font-bold text-center text-[9px]">
              <th className="border border-slate-700 px-2 py-0.5 text-left">Description</th>
              <th className="border border-slate-700 px-1 py-0.5 w-14">PORT</th>
              <th className="border border-slate-700 px-1 py-0.5 w-14">STBD</th>
              <th className="border border-slate-700 px-1 py-0.5 w-24">MEAN</th>
              <th className="border border-slate-700 px-1 py-0.5 w-14">PORT</th>
              <th className="border border-slate-700 px-1 py-0.5 w-14">STBD</th>
              <th className="border border-slate-700 px-1 py-0.5 w-24">MEAN</th>
            </tr>
          </thead>
          <tbody className="font-mono-num">
            <Draft6Row
              label="Draft Forward"
              ip={formatNum(initialResult?.dfp ?? 0, 3)}
              is={formatNum(initialResult?.dfs ?? 0, 3)}
              im={formatNum(initialResult?.df ?? 0, 3)}
              fp={formatNum(finalResult?.dfp ?? 0, 3)}
              fs={formatNum(finalResult?.dfs ?? 0, 3)}
              fm={formatNum(finalResult?.df ?? 0, 3)}
            />
            <SingleMeanRow
              label="Stem Correction (Fwd)"
              im={formatSigned(initialResult?.corrFp ?? 0, 3)}
              fm={formatSigned(finalResult?.corrFp ?? 0, 3)}
            />
            <SingleMeanRow
              label="Corrected to F.P.P"
              im={formatNum(initialResult?.dF ?? 0, 3)}
              fm={formatNum(finalResult?.dF ?? 0, 3)}
              bold
            />

            <Draft6Row
              label="Draft Aft"
              ip={formatNum(initialResult?.dap ?? 0, 3)}
              is={formatNum(initialResult?.das ?? 0, 3)}
              im={formatNum(initialResult?.da ?? 0, 3)}
              fp={formatNum(finalResult?.dap ?? 0, 3)}
              fs={formatNum(finalResult?.das ?? 0, 3)}
              fm={formatNum(finalResult?.da ?? 0, 3)}
            />
            <SingleMeanRow
              label="Stern Correction (Aft)"
              im={formatSigned(initialResult?.corrAp ?? 0, 3)}
              fm={formatSigned(finalResult?.corrAp ?? 0, 3)}
            />
            <SingleMeanRow
              label="Corrected to A.P.P"
              im={formatNum(initialResult?.dA ?? 0, 3)}
              fm={formatNum(finalResult?.dA ?? 0, 3)}
              bold
            />

            <SingleMeanRow
              label="Mean Draft Fwd & Aft"
              im={formatNum(initialResult?.dM ?? 0, 4)}
              fm={formatNum(finalResult?.dM ?? 0, 4)}
            />

            <Draft6Row
              label="Draft Midship"
              ip={formatNum(initialResult?.dmp ?? 0, 3)}
              is={formatNum(initialResult?.dms ?? 0, 3)}
              im={formatNum(initialResult?.dm ?? 0, 3)}
              fp={formatNum(finalResult?.dmp ?? 0, 3)}
              fs={formatNum(finalResult?.dms ?? 0, 3)}
              fm={formatNum(finalResult?.dm ?? 0, 3)}
            />
            <SingleMeanRow
              label="Midship Correction"
              im={formatSigned(initialResult?.corrMid ?? 0, 3)}
              fm={formatSigned(finalResult?.corrMid ?? 0, 3)}
            />
            <SingleMeanRow
              label="Corrected to Midship"
              im={formatNum(initialResult?.dmCorr ?? 0, 3)}
              fm={formatNum(finalResult?.dmCorr ?? 0, 3)}
              bold
            />
            <SingleMeanRow
              label="Mean of Means"
              im={formatNum(initialResult?.mom ?? 0, 5)}
              fm={formatNum(finalResult?.mom ?? 0, 5)}
            />
            <SingleMeanRow
              label={
                (project.vessel.keelThickness ?? 0) > 0
                  ? `Draft Corrected for Sagging/Hogging & Keel (-${formatNum(project.vessel.keelThickness ?? 0, 3)} m)`
                  : 'Draft Corrected for Sagging & Hogging (dMf)'
              }
              im={formatNum(initialResult?.qMean ?? 0, 6)}
              fm={formatNum(finalResult?.qMean ?? 0, 6)}
              highlight
            />
            <SingleMeanRow
              label="Displacement at Sea Water"
              im={formatNum(initialResult?.displ ?? 0, 3)}
              fm={formatNum(finalResult?.displ ?? 0, 3)}
            />
            <tr>
              <td className="border border-slate-700 px-2 py-0.5 font-sans">
                Trim &amp; Correction for Trim 1st
              </td>
              <td className="border border-slate-700 px-1 py-0.5 text-center" colSpan={2}>
                {formatSigned(initialResult?.trueTrim ?? 0, 3)} m
              </td>
              <td className="border border-slate-700 px-1 py-0.5 text-right">
                {formatSigned(initialResult?.firstTrimCorr ?? 0, 3)}
              </td>
              <td className="border border-slate-700 px-1 py-0.5 text-center" colSpan={2}>
                {formatSigned(finalResult?.trueTrim ?? 0, 3)} m
              </td>
              <td className="border border-slate-700 px-1 py-0.5 text-right">
                {formatSigned(finalResult?.firstTrimCorr ?? 0, 3)}
              </td>
            </tr>
            <SingleMeanRow
              label="Correction for Trim 2nd"
              im={formatSigned(initialResult?.secondTrimCorr ?? 0, 3)}
              fm={formatSigned(finalResult?.secondTrimCorr ?? 0, 3)}
            />
            <SingleMeanRow
              label="Displacement Corrected for Trim"
              im={formatNum(initialResult?.displTrim ?? 0, 3)}
              fm={formatNum(finalResult?.displTrim ?? 0, 3)}
            />
            <tr>
              <td className="border border-slate-700 px-2 py-0.5 font-sans">
                Observed Density &amp; Density Corr
              </td>
              <td className="border border-slate-700 px-1 py-0.5 text-center" colSpan={2}>
                {formatNum(initialResult?.density ?? 0, 4)}
              </td>
              <td className="border border-slate-700 px-1 py-0.5 text-right">
                {formatSigned(initialResult?.densCorr ?? 0, 3)}
              </td>
              <td className="border border-slate-700 px-1 py-0.5 text-center" colSpan={2}>
                {formatNum(finalResult?.density ?? 0, 4)}
              </td>
              <td className="border border-slate-700 px-1 py-0.5 text-right">
                {formatSigned(finalResult?.densCorr ?? 0, 3)}
              </td>
            </tr>
            <SingleMeanRow
              label="Displacement Corrected for Density"
              im={formatNum(initialResult?.displDens ?? 0, 3)}
              fm={formatNum(finalResult?.displDens ?? 0, 3)}
              bold
            />
            <SingleMeanRow
              label="Total Consumable, Store & Ballast"
              im={formatNum(initialResult?.totalLiquids ?? 0, dec)}
              fm={formatNum(finalResult?.totalLiquids ?? 0, dec)}
            />
            <SingleMeanRow
              label="Displacement Corrected for Cons, Store & Ballast"
              im={formatNum(initialResult?.netDispl ?? 0, dec)}
              fm={formatNum(finalResult?.netDispl ?? 0, dec)}
              highlight
            />
          </tbody>
        </table>

        {/* Bottom Summary Box matching Excel R44-R47 */}
        <div className="border border-slate-800 rounded p-2 bg-slate-50/70 space-y-0.5 text-[10px]">
          <div className="font-extrabold uppercase">CORRECTED DISPLACEMENT :</div>
          <div className="grid grid-cols-[180px_140px_40px] font-mono-num">
            <span className="font-sans font-semibold">INITIAL</span>
            <span className="text-right font-bold">{formatNum(initialResult?.netDispl ?? 0, dec)}</span>
            <span className="pl-2 font-sans">M/T</span>
          </div>
          <div className="grid grid-cols-[180px_140px_40px] font-mono-num">
            <span className="font-sans font-semibold">FINAL</span>
            <span className="text-right font-bold">{formatNum(finalResult?.netDispl ?? 0, dec)}</span>
            <span className="pl-2 font-sans">M/T</span>
          </div>
          <div className="grid grid-cols-[180px_140px_40px] font-mono-num border-t border-slate-400 pt-0.5 font-extrabold text-xs">
            <span className="font-sans">
              TOTAL CARGO {project.operation === 'loading' ? 'LOADING' : 'DISCHARGING'}
            </span>
            <span className="text-right">{formatNum(cargo, dec)}</span>
            <span className="pl-2 font-sans">M/T</span>
          </div>
        </div>

        {/* Remarks */}
        <div className="border border-slate-500 rounded px-2 py-1 space-y-0.5 text-[9.5px]">
          <div className="font-bold">Remarks :</div>
          <InlineText
            value={ds.remark1}
            onChange={(v) => setDs({ remark1: v })}
            className="w-full text-[9.5px]"
          />
          <InlineText
            value={ds.remark2}
            onChange={(v) => setDs({ remark2: v })}
            className="w-full text-[9.5px]"
          />
        </div>

        {/* Signatures */}
        <SignatureBlock
          leftCompany={project.vessel.surveyCompany || 'PT. OPTIMUS MARINE INDONESIA'}
          leftName={ds.surveyorName}
          leftRole="Attending Surveyor"
          onLeftNameChange={(v) => setDs({ surveyorName: v })}
          leftStamped
          rightHeading="VESSEL REPRESENTATIVE"
          rightName={ds.chiefOfficerName}
          rightRole="Chief Officer"
          onRightNameChange={(v) => setDs({ chiefOfficerName: v })}
          showStamp={docs.showStamp}
          burhanudinSignaturePng={docs.burhanudinSignaturePng}
          compact
        />
      </div>
    </A4SheetWrapper>
  );
};

const PairField: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
  bold?: boolean;
  mono?: boolean;
}> = ({ label, value, onChange, bold, mono }) => (
  <div className="grid grid-cols-[105px_8px_1fr] items-center">
    <span className="font-bold">{label}</span>
    <span>:</span>
    <InlineText
      value={value}
      onChange={onChange}
      className={`w-full text-[9.5px] ${bold ? 'font-extrabold' : 'font-semibold'} ${
        mono ? 'font-mono-num' : ''
      }`}
    />
  </div>
);

const Draft6Row: React.FC<{
  label: string;
  ip: string;
  is: string;
  im: string;
  fp: string;
  fs: string;
  fm: string;
}> = ({ label, ip, is, im, fp, fs, fm }) => (
  <tr>
    <td className="border border-slate-700 px-2 py-0.5 font-sans">{label}</td>
    <td className="border border-slate-700 px-1 py-0.5 text-right">{ip}</td>
    <td className="border border-slate-700 px-1 py-0.5 text-right">{is}</td>
    <td className="border border-slate-700 px-1 py-0.5 text-right font-semibold">{im}</td>
    <td className="border border-slate-700 px-1 py-0.5 text-right">{fp}</td>
    <td className="border border-slate-700 px-1 py-0.5 text-right">{fs}</td>
    <td className="border border-slate-700 px-1 py-0.5 text-right font-semibold">{fm}</td>
  </tr>
);

const SingleMeanRow: React.FC<{
  label: string;
  im: string;
  fm: string;
  bold?: boolean;
  highlight?: boolean;
}> = ({ label, im, fm, bold = false, highlight = false }) => (
  <tr className={highlight ? 'bg-blue-50/70 font-extrabold' : bold ? 'font-bold' : ''}>
    <td className="border border-slate-700 px-2 py-0.5 font-sans">{label}</td>
    <td className="border border-slate-700 px-1 py-0.5 text-center text-slate-400" colSpan={2} />
    <td className="border border-slate-700 px-1 py-0.5 text-right">{im}</td>
    <td className="border border-slate-700 px-1 py-0.5 text-center text-slate-400" colSpan={2} />
    <td className="border border-slate-700 px-1 py-0.5 text-right">{fm}</td>
  </tr>
);
