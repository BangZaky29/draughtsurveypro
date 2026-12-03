import React from 'react';
import { formatNum, getTankWeight, toNumber } from '../../../core/calculations';
import { createDefaultDocumentOverrides } from '../../../core/presets/demoVessels';
import { useSurvey } from '../../../store/useSurveyStore';
import type { TankEntry } from '../../../types/survey';
import { A4SheetWrapper } from '../shared/A4SheetWrapper';
import { InlineText, InlineTextarea } from '../shared/InlineEditable';
import { LetterheadHeader } from '../shared/LetterheadHeader';
import { SignatureBlock } from '../shared/SignatureBlock';

export const TankSoundingDoc: React.FC = () => {
  const { project, initialResult, finalResult, updateVessel, updateStage, updateDocumentSection } =
    useSurvey();

  const docs =
    project.documents ?? createDefaultDocumentOverrides(project.operation, project.vessel.reportNumber);
  const ts = docs.tankSounding;
  const dec = project.roundDecimals;

  const initStage = project.stages.find((s) => s.kind === 'initial') ?? project.stages[0];
  const finalStage =
    [...project.stages].reverse().find((s) => s.kind === 'final') ??
    project.stages[project.stages.length - 1];

  const setTs = (patch: Partial<typeof ts>) => updateDocumentSection('tankSounding', patch);

  // Pair initial and final tanks into Ballast, FWT/APT, and Consumables groups matching Excel template
  const maxRows = Math.max(initStage.tanks.length, finalStage.tanks.length);
  const paired = Array.from({ length: maxRows }, (_, idx) => ({
    idx,
    init: initStage.tanks[idx],
    fin: finalStage.tanks[idx]
  }));

  const ballastRows = paired.filter(
    (p) => (p.init?.category ?? p.fin?.category) === 'ballast'
  );
  const fwRows = paired.filter((p) => (p.init?.category ?? p.fin?.category) === 'fw');
  const consumableRows = paired.filter((p) => {
    const cat = p.init?.category ?? p.fin?.category;
    return cat !== 'ballast' && cat !== 'fw';
  });

  const updateCell = (
    stageId: string,
    tanks: TankEntry[],
    idx: number,
    patch: Partial<TankEntry>
  ) => {
    const next = tanks.map((t, i) => (i === idx ? { ...t, ...patch } : t));
    updateStage(stageId, { deductibleMode: 'detailed', tanks: next });
  };

  const renderPairedRow = (p: { idx: number; init?: TankEntry; fin?: TankEntry }) => {
    const ref = p.init ?? p.fin;
    if (!ref) return null;
    const initQty = p.init ? getTankWeight(p.init) : 0;
    const finQty = p.fin ? getTankWeight(p.fin) : 0;
    const initHasVol = (p.init?.volume ?? 0) > 0;
    const finHasVol = (p.fin?.volume ?? 0) > 0;

    return (
      <tr key={`${ref.name}_${ref.side}_${p.idx}`}>
        <td className="border border-slate-700 px-1.5 py-[1px] font-semibold text-left">
          {ref.name}
        </td>
        <td className="border border-slate-700 px-1 py-[1px] text-center font-bold w-6">
          {ref.side}
        </td>

        {/* INITIAL 4 COLS */}
        <td className="border border-slate-700 px-1 py-[1px] text-right font-mono-num">
          {p.init ? formatNum(p.init.sounding, 3) : '0.000'}
        </td>
        <td
          className={`border border-slate-700 px-1 py-[1px] text-right font-mono-num ${
            initHasVol ? 'bg-amber-100/80 font-bold' : ''
          }`}
        >
          {p.init ? (
            <EditableNumber
              value={p.init.volume}
              onChange={(v) => updateCell(initStage.id, initStage.tanks, p.idx, { volume: v })}
            />
          ) : (
            '0.000'
          )}
        </td>
        <td className="border border-slate-700 px-1 py-[1px] text-right font-mono-num">
          {p.init ? formatNum(p.init.density, 3) : '1.000'}
        </td>
        <td className="border border-slate-700 px-1 py-[1px] text-right font-mono-num font-semibold">
          {formatNum(initQty, 3)}
        </td>

        {/* FINAL 4 COLS */}
        <td className="border border-slate-700 px-1 py-[1px] text-right font-mono-num">
          {p.fin ? formatNum(p.fin.sounding, 3) : '0.000'}
        </td>
        <td
          className={`border border-slate-700 px-1 py-[1px] text-right font-mono-num ${
            finHasVol ? 'bg-amber-100/80 font-bold' : ''
          }`}
        >
          {p.fin ? (
            <EditableNumber
              value={p.fin.volume}
              onChange={(v) => updateCell(finalStage.id, finalStage.tanks, p.idx, { volume: v })}
            />
          ) : (
            '0.000'
          )}
        </td>
        <td className="border border-slate-700 px-1 py-[1px] text-right font-mono-num">
          {p.fin ? formatNum(p.fin.density, 3) : '1.000'}
        </td>
        <td className="border border-slate-700 px-1 py-[1px] text-right font-mono-num font-semibold">
          {formatNum(finQty, 3)}
        </td>
      </tr>
    );
  };

  return (
    <A4SheetWrapper>
      <LetterheadHeader companyName={project.vessel.surveyCompany} />

      <div className="space-y-1.5 text-[9.5px] text-slate-900">
        {/* Title */}
        <div className="text-center pb-0.5">
          <InlineText
            value={ts.title}
            onChange={(v) => setTs({ title: v })}
            align="center"
            className="text-sm font-extrabold uppercase tracking-wider underline underline-offset-4 w-64"
          />
        </div>

        {/* Metadata Particulars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-0.5 text-[9.5px]">
          <MetaPair
            label="REPORT NUMBER"
            value={project.vessel.reportNumber}
            onChange={(v) => updateVessel({ reportNumber: v })}
            mono
          />
          <MetaPair
            label="APPLICANT"
            value={project.vessel.applicant}
            onChange={(v) => updateVessel({ applicant: v })}
          />
          <MetaPair
            label="NAME OF VESSEL"
            value={project.vessel.vesselName}
            onChange={(v) => updateVessel({ vesselName: v })}
            bold
          />
          <MetaPair
            label={project.operation === 'loading' ? 'LOADING PORT' : 'DISCHARGE PORT'}
            value={project.vessel.loadingPort}
            onChange={(v) => updateVessel({ loadingPort: v })}
          />
          <MetaPair
            label="KIND OF CARGO"
            value={project.vessel.cargoKind}
            onChange={(v) => updateVessel({ cargoKind: v })}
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

        {/* Excel-Matched Side-by-Side Tank Sounding Table */}
        <table className="w-full border-collapse border border-slate-700 text-[9px]">
          <thead>
            <tr className="bg-slate-100 font-bold text-center">
              <th className="border border-slate-700 py-0.5 px-1" colSpan={2}>
                DEDUCTION
              </th>
              <th className="border border-slate-700 py-0.5 px-1" colSpan={4}>
                INITIAL
              </th>
              <th className="border border-slate-700 py-0.5 px-1" colSpan={4}>
                FINAL
              </th>
            </tr>
            <tr className="bg-slate-50 font-semibold text-center">
              <th className="border border-slate-700 py-0.5 px-1 text-left" colSpan={2}>
                TIME &amp; DATE
              </th>
              <th className="border border-slate-700 py-0.5 px-1 font-mono-num" colSpan={2}>
                {initStage.date || '-'}
              </th>
              <th className="border border-slate-700 py-0.5 px-1 font-mono-num" colSpan={2}>
                {initStage.timeRange || '-'}
              </th>
              <th className="border border-slate-700 py-0.5 px-1 font-mono-num" colSpan={2}>
                {finalStage.date || '-'}
              </th>
              <th className="border border-slate-700 py-0.5 px-1 font-mono-num" colSpan={2}>
                {finalStage.timeRange || '-'}
              </th>
            </tr>
            <tr className="bg-slate-100 font-bold text-center">
              <th className="border border-slate-700 py-0.5 px-1" colSpan={2}>
                COMPARTMENT
              </th>
              <th className="border border-slate-700 py-0.5 px-1">SOUNDING</th>
              <th className="border border-slate-700 py-0.5 px-1">VOLUME</th>
              <th className="border border-slate-700 py-0.5 px-1">DENSITY</th>
              <th className="border border-slate-700 py-0.5 px-1">QUANTITY</th>
              <th className="border border-slate-700 py-0.5 px-1">SOUNDING</th>
              <th className="border border-slate-700 py-0.5 px-1">VOLUME</th>
              <th className="border border-slate-700 py-0.5 px-1">DENSITY</th>
              <th className="border border-slate-700 py-0.5 px-1">QUANTITY</th>
            </tr>
          </thead>
          <tbody>
            {ballastRows.map(renderPairedRow)}
            <tr className="bg-slate-100 font-extrabold">
              <td className="border border-slate-700 px-1.5 py-0.5" colSpan={2}>
                TOTAL BALLAST
              </td>
              <td className="border border-slate-700 px-1.5 py-0.5 text-right font-mono-num" colSpan={4}>
                {formatNum(initialResult?.liquids.bw ?? 0, 3)}
              </td>
              <td className="border border-slate-700 px-1.5 py-0.5 text-right font-mono-num" colSpan={4}>
                {formatNum(finalResult?.liquids.bw ?? 0, 3)}
              </td>
            </tr>

            {fwRows.map(renderPairedRow)}
            <tr className="bg-slate-100 font-extrabold">
              <td className="border border-slate-700 px-1.5 py-0.5" colSpan={2}>
                TOTAL F.W.T
              </td>
              <td className="border border-slate-700 px-1.5 py-0.5 text-right font-mono-num" colSpan={4}>
                {formatNum(initialResult?.liquids.fw ?? 0, 3)}
              </td>
              <td className="border border-slate-700 px-1.5 py-0.5 text-right font-mono-num" colSpan={4}>
                {formatNum(finalResult?.liquids.fw ?? 0, 3)}
              </td>
            </tr>

            {consumableRows.map((p) => {
              const ref = p.init ?? p.fin;
              if (!ref) return null;
              const cat = ref.category;
              const initCatVal =
                cat === 'fo'
                  ? initialResult?.liquids.fo ?? 0
                  : cat === 'do'
                  ? initialResult?.liquids.do ?? 0
                  : cat === 'lo'
                  ? initialResult?.liquids.lo ?? 0
                  : initialResult?.liquids.others ?? 0;
              const finCatVal =
                cat === 'fo'
                  ? finalResult?.liquids.fo ?? 0
                  : cat === 'do'
                  ? finalResult?.liquids.do ?? 0
                  : cat === 'lo'
                  ? finalResult?.liquids.lo ?? 0
                  : finalResult?.liquids.others ?? 0;

              return (
                <tr key={`cons_${ref.name}_${p.idx}`}>
                  <td className="border border-slate-700 px-1.5 py-0.5 font-bold uppercase" colSpan={2}>
                    {ref.name}
                  </td>
                  <td
                    className="border border-slate-700 px-1.5 py-0.5 text-right font-mono-num font-semibold"
                    colSpan={4}
                  >
                    {formatNum(initCatVal, 3)}
                  </td>
                  <td
                    className="border border-slate-700 px-1.5 py-0.5 text-right font-mono-num font-semibold"
                    colSpan={4}
                  >
                    {formatNum(finCatVal, 3)}
                  </td>
                </tr>
              );
            })}

            <tr className="bg-slate-900 text-white font-extrabold">
              <td className="border border-slate-700 px-1.5 py-1" colSpan={2}>
                TOTAL DEDUCTION (MT)
              </td>
              <td className="border border-slate-700 px-1.5 py-1 text-right font-mono-num" colSpan={4}>
                {formatNum(initialResult?.totalLiquids ?? 0, dec)}
              </td>
              <td className="border border-slate-700 px-1.5 py-1 text-right font-mono-num" colSpan={4}>
                {formatNum(finalResult?.totalLiquids ?? 0, dec)}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Cargo Hold Inspection / Remarks */}
        <div className="border border-slate-500 rounded px-2 py-1 space-y-0.5 text-[9px]">
          <InlineText
            value={ts.holdInspectionTitle}
            onChange={(v) => setTs({ holdInspectionTitle: v })}
            className="font-bold uppercase w-full text-[9px]"
          />
          <InlineTextarea
            value={ts.holdInspectionNote}
            onChange={(v) => setTs({ holdInspectionNote: v })}
            rows={2}
            className="text-[9px] leading-snug"
          />
        </div>

        {/* Signatures */}
        <SignatureBlock
          leftCompany={project.vessel.surveyCompany || 'PT. OPTIMUS MARINE INDONESIA'}
          leftName={ts.surveyorName}
          leftRole="Attending Surveyor"
          onLeftNameChange={(v) => setTs({ surveyorName: v })}
          leftStamped
          rightHeading="VESSEL REPRESENTATIVE"
          rightName={ts.chiefOfficerName}
          rightRole="Chief Officer"
          onRightNameChange={(v) => setTs({ chiefOfficerName: v })}
          showStamp={docs.showStamp}
          burhanudinSignaturePng={docs.burhanudinSignaturePng}
          compact
        />
      </div>
    </A4SheetWrapper>
  );
};

const MetaPair: React.FC<{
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

const EditableNumber: React.FC<{ value: number; onChange: (v: number) => void }> = ({
  value,
  onChange
}) => (
  <input
    type="number"
    step="0.001"
    value={value || ''}
    placeholder="0.000"
    onChange={(e) => onChange(Number.parseFloat(e.target.value) || 0)}
    className="w-14 text-right bg-transparent focus:bg-white focus:outline-none font-mono-num text-[9px]"
  />
);
