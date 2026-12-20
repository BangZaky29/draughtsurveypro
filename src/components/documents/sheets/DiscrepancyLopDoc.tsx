import React from 'react';
import { formatNum, formatSigned, toNumber } from '../../../core/calculations';
import { createDefaultDocumentOverrides } from '../../../core/presets/demoVessels';
import { useSurvey } from '../../../store/useSurveyStore';
import { A4SheetWrapper } from '../shared/A4SheetWrapper';
import { InlineNumber, InlineText, InlineTextarea } from '../shared/InlineEditable';
import { LetterheadHeader } from '../shared/LetterheadHeader';
import { SignatureBlock } from '../shared/SignatureBlock';

export const DiscrepancyLopDoc: React.FC = () => {
  const {
    project,
    cargo,
    blDiscrepancy,
    shoreDiscrepancy,
    updateVessel,
    updateProjectMeta,
    updateDocumentSection
  } = useSurvey();

  const docs =
    project.documents ?? createDefaultDocumentOverrides(project.operation, project.vessel.reportNumber);
  const lop = docs.discrepancy;
  const dec = project.roundDecimals;

  const setLop = (patch: Partial<typeof lop>) => updateDocumentSection('discrepancy', patch);

  const handleSwitchCompareTarget = (target: 'bl' | 'shore') => {
    const patch: Partial<typeof lop> = { compareTarget: target };
    const defaultBlPhrase = 'against the B/L quantity';
    const defaultShorePhrase = 'against the Shore Scale quantity';
    if (target === 'shore' && lop.introLine.includes(defaultBlPhrase)) {
      patch.introLine = lop.introLine.replace(defaultBlPhrase, defaultShorePhrase);
    } else if (target === 'bl' && lop.introLine.includes(defaultShorePhrase)) {
      patch.introLine = lop.introLine.replace(defaultShorePhrase, defaultBlPhrase);
    }
    setLop(patch);
  };

  const activeDisc = lop.compareTarget === 'shore' ? shoreDiscrepancy : blDiscrepancy;
  const activeRefLabel =
    lop.compareTarget === 'shore'
      ? 'Shore Scale / Weighbridge Figure'
      : 'Bill of Lading Quantity';

  return (
    <A4SheetWrapper>
      <LetterheadHeader companyName={project.vessel.surveyCompany} />

      <div className="space-y-3 text-[10.5px] text-slate-900">
        {/* Interactive Option Bar (Screen only) */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-slate-100 border border-slate-200 text-[11px] no-print">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-slate-600">Pembanding:</span>
            <button
              type="button"
              onClick={() => handleSwitchCompareTarget('bl')}
              className={`px-2 py-0.5 rounded font-bold ${
                lop.compareTarget === 'bl' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700'
              }`}
            >
              vs Bill of Lading (B/L)
            </button>
            <button
              type="button"
              onClick={() => handleSwitchCompareTarget('shore')}
              className={`px-2 py-0.5 rounded font-bold ${
                lop.compareTarget === 'shore'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-700'
              }`}
            >
              vs Shore Scale
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="font-bold text-slate-600">Figure:</span>
            {(['SFAL', 'SFBD', 'Outturn'] as const).map((fig) => (
              <button
                key={fig}
                type="button"
                onClick={() => setLop({ figureType: fig })}
                className={`px-2 py-0.5 rounded font-bold ${
                  lop.figureType === fig ? 'bg-blue-700 text-white' : 'bg-white text-slate-700'
                }`}
              >
                {fig}
              </button>
            ))}
          </div>
        </div>

        {/* Title */}
        <div className="text-center pt-1">
          <InlineText
            value={lop.title}
            onChange={(v) => setLop({ title: v })}
            align="center"
            className="text-sm font-extrabold uppercase tracking-wider underline underline-offset-4 w-full"
          />
        </div>

        {/* Header Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-0.5 text-[10.5px]">
          <div className="grid grid-cols-[105px_8px_1fr] items-center">
            <span className="font-bold">Name of Vessel</span>
            <span>:</span>
            <InlineText
              value={project.vessel.vesselName}
              onChange={(v) => updateVessel({ vesselName: v })}
              className="font-extrabold w-full"
            />
          </div>
          <div className="grid grid-cols-[75px_8px_1fr] items-center">
            <span className="font-bold">Rep. No</span>
            <span>:</span>
            <InlineText
              value={project.vessel.reportNumber}
              onChange={(v) => updateVessel({ reportNumber: v })}
              className="font-mono-num font-bold w-full"
            />
          </div>
          <div className="grid grid-cols-[105px_8px_1fr] items-center">
            <span className="font-bold">Product</span>
            <span>:</span>
            <InlineText
              value={project.vessel.cargoKind}
              onChange={(v) => updateVessel({ cargoKind: v })}
              className="font-semibold w-full"
            />
          </div>
          <div className="grid grid-cols-[75px_8px_1fr] items-center">
            <span className="font-bold">Date</span>
            <span>:</span>
            <InlineText
              value={docs.certificate.attendingDate}
              onChange={(v) => updateDocumentSection('certificate', { attendingDate: v })}
              className="font-semibold w-full"
            />
          </div>
        </div>

        {/* Recipient (Clickable *) options) */}
        <div className="space-y-0.5 pl-1">
          <div className="font-bold">To :</div>
          <button
            type="button"
            onClick={() =>
              setLop({
                recipientMode: lop.recipientMode === 'master' ? 'both' : 'master'
              })
            }
            className={`block text-left pl-6 ${
              lop.recipientMode === 'terminal' ? 'line-through text-slate-400' : 'font-semibold'
            }`}
          >
            1. Master *)
          </button>
          <button
            type="button"
            onClick={() =>
              setLop({
                recipientMode: lop.recipientMode === 'terminal' ? 'both' : 'terminal'
              })
            }
            className={`block text-left pl-6 ${
              lop.recipientMode === 'master' ? 'line-through text-slate-400' : 'font-semibold'
            }`}
          >
            2. Terminal Representative *)
          </button>
        </div>

        {/* Salutation & Notice */}
        <div className="space-y-1.5">
          <div className="font-semibold">Dear Sir,</div>
          <div>We hereby notify you that :</div>
          <div className="pl-5 space-y-0.5">
            <button
              type="button"
              onClick={() => setLop({ stageNoticeMode: 'completion' })}
              className={`block text-left ${
                lop.stageNoticeMode === 'prior' ? 'line-through text-slate-400' : 'font-semibold'
              }`}
            >
              1. Upon completion of {project.operation} *)
            </button>
            <button
              type="button"
              onClick={() => setLop({ stageNoticeMode: 'prior' })}
              className={`block text-left ${
                lop.stageNoticeMode === 'completion'
                  ? 'line-through text-slate-400'
                  : 'font-semibold'
              }`}
            >
              2. Prior to discharge *)
            </button>
          </div>
          <InlineTextarea
            value={lop.introLine}
            onChange={(v) => setLop({ introLine: v })}
            rows={2}
            className="text-[10.5px]"
          />
        </div>

        {/* Comparison Table */}
        <table className="w-full border-collapse border border-slate-700 text-[10.5px]">
          <tbody>
            <tr>
              <td className="border border-slate-700 px-2.5 py-1 font-semibold w-64">
                Full Description ( Product )
              </td>
              <td className="border border-slate-700 px-2.5 py-1 font-bold" colSpan={2}>
                <InlineText
                  value={project.vessel.cargoKind}
                  onChange={(v) => updateVessel({ cargoKind: v })}
                  className="w-full font-bold"
                />
              </td>
            </tr>
            <tr>
              <td className="border border-slate-700 px-2.5 py-1 font-semibold">
                {activeRefLabel}
              </td>
              <td className="border border-slate-700 px-2.5 py-1 text-right font-mono-num font-bold">
                <InlineNumber
                  value={lop.compareTarget === 'shore' ? project.shoreScaleQty : project.targetQty}
                  decimals={dec}
                  emptyPrintText="-"
                  onChange={(val) => {
                    if (lop.compareTarget === 'shore') {
                      updateProjectMeta({ shoreScaleQty: val });
                    } else {
                      updateProjectMeta({ targetQty: val });
                    }
                  }}
                  className="w-36 font-bold"
                />
              </td>
              <td className="border border-slate-700 px-2 py-1 w-14 text-center font-bold">MT</td>
            </tr>
            <tr>
              <td className="border border-slate-700 px-2.5 py-1 font-semibold">
                {lop.figureType} Figure ( Final Draft Survey )
              </td>
              <td className="border border-slate-700 px-2.5 py-1 text-right font-mono-num font-bold">
                {formatNum(cargo, dec)}
              </td>
              <td className="border border-slate-700 px-2 py-1 text-center font-bold">MT</td>
            </tr>
            <tr className="bg-slate-50 font-extrabold">
              <td className="border border-slate-700 px-2.5 py-1">Difference</td>
              <td className="border border-slate-700 px-2.5 py-1 text-right font-mono-num">
                {toNumber(
                  lop.compareTarget === 'shore' ? project.shoreScaleQty : project.targetQty
                ) > 0
                  ? formatSigned(activeDisc.diffMt, dec)
                  : '-'}
              </td>
              <td className="border border-slate-700 px-2 py-1 text-center">MT</td>
            </tr>
            <tr className="bg-slate-50 font-extrabold">
              <td className="border border-slate-700 px-2.5 py-1">Percentage</td>
              <td className="border border-slate-700 px-2.5 py-1 text-right font-mono-num">
                {toNumber(
                  lop.compareTarget === 'shore' ? project.shoreScaleQty : project.targetQty
                ) > 0
                  ? formatSigned(activeDisc.diffPercent, 3)
                  : '-'}
              </td>
              <td className="border border-slate-700 px-2 py-1 text-center">%</td>
            </tr>
          </tbody>
        </table>

        {/* Legend Note */}
        <div className="text-[9.5px] pl-1 space-y-0.5 text-slate-700">
          <div>
            <strong>Note :</strong> SFAL = Ship Figure / Quantity After Loading • SFBD = Ship Figure /
            Quantity Before Discharging • Outturn = Shore Receive / Final Draft Survey
          </div>
          <div className="italic">
            *) Choose the appropriate one{' '}
            <span className="no-print text-blue-700">(klik baris opsi di atas untuk toggle)</span>
          </div>
        </div>

        {/* Closing & Disclaimer */}
        <div className="space-y-1.5">
          <InlineTextarea
            value={lop.closingBody}
            onChange={(v) => setLop({ closingBody: v })}
            rows={2}
            className="text-[10.5px]"
          />
          <InlineTextarea
            value={lop.acknowledgeNote}
            onChange={(v) => setLop({ acknowledgeNote: v })}
            rows={2}
            className="text-[10.5px]"
          />
        </div>

        {/* Signatures */}
        <SignatureBlock
          leftCompany={project.vessel.surveyCompany || 'PT. OPTIMUS MARINE INDONESIA'}
          leftName={lop.surveyorName}
          leftRole="Attending Surveyor"
          onLeftNameChange={(v) => setLop({ surveyorName: v })}
          leftStamped
          rightHeading="VESSEL REPRESENTATIVE"
          rightName={lop.chiefOfficerName}
          rightRole="Chief Officer / Master"
          onRightNameChange={(v) => setLop({ chiefOfficerName: v })}
          showStamp={docs.showStamp}
          burhanudinSignaturePng={docs.burhanudinSignaturePng}
          compact
        />

        {/* Legal Footer Disclaimer matching Excel R57-R58 */}
        <div className="pt-2 border-t border-slate-300">
          <InlineTextarea
            value={lop.disclaimerFooter}
            onChange={(v) => setLop({ disclaimerFooter: v })}
            rows={2}
            className="text-[8.5px] text-slate-600 leading-tight text-center"
          />
        </div>
      </div>
    </A4SheetWrapper>
  );
};
