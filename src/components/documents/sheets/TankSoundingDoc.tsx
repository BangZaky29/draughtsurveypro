import React, { useMemo } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  formatNum,
  getCorrectedSounding,
  getTankWeight,
  hasTankSummaryMismatch,
  pairTanksByIdentity,
  toNumber,
  type PairedTankRow
} from '../../../core/calculations';
import { createDefaultDocumentOverrides } from '../../../core/presets/demoVessels';
import { useSurvey } from '../../../store/useSurveyStore';
import type { TankCategory, TankEntry } from '../../../types/survey';
import { A4SheetWrapper } from '../shared/A4SheetWrapper';
import { paginateRowsForA4, type A4PaginationConfig } from '../shared/a4Pagination';
import { InlineNumber, InlineText, InlineTextarea } from '../shared/InlineEditable';
import { LetterheadHeader } from '../shared/LetterheadHeader';
import { SignatureBlock } from '../shared/SignatureBlock';

const TANK_SOUNDING_PAGINATION: A4PaginationConfig = {
  firstPageWithFooterMaxRows: 33,
  firstPageMaxRows: 44,
  nextPageWithFooterMaxRows: 44,
  nextPageMaxRows: 54
};

type TankTableRowItem =
  | { kind: 'paired'; key: string; paired: PairedTankRow }
  | { kind: 'subtotal'; key: string; label: string; initVal: number; finVal: number }
  | { kind: 'consumable'; key: string; label: string; initVal: number; finVal: number }
  | { kind: 'grand_total'; key: string; initVal: number; finVal: number };

export const TankSoundingDoc: React.FC = () => {
  const {
    project,
    initialResult,
    finalResult,
    updateVessel,
    updateStage,
    updateDocumentSection,
    showToast
  } = useSurvey();

  const docs =
    project.documents ?? createDefaultDocumentOverrides(project.operation, project.vessel.reportNumber);
  const ts = docs.tankSounding;
  const dec = project.roundDecimals;

  const initStage = project.stages.find((s) => s.kind === 'initial') ?? project.stages[0];
  const finalStage =
    [...project.stages].reverse().find((s) => s.kind === 'final') ??
    project.stages[project.stages.length - 1];

  const setTs = (patch: Partial<typeof ts>) => updateDocumentSection('tankSounding', patch);

  const initMismatch = hasTankSummaryMismatch(initStage);
  const finalMismatch = hasTankSummaryMismatch(finalStage);

  const handleSyncToDetailed = () => {
    if (initMismatch) updateStage(initStage.id, { deductibleMode: 'detailed' });
    if (finalMismatch) updateStage(finalStage.id, { deductibleMode: 'detailed' });
    showToast('Mode Tank Sounding (Detailed) diaktifkan agar total & rincian sinkron.', 'success');
  };

  // Pair initial and final tanks by identity (Name + Side + Category) instead of array index
  const paired = pairTanksByIdentity(initStage.tanks, finalStage.tanks);

  const ballastRows = paired.filter(
    (p) => (p.init?.category ?? p.fin?.category) === 'ballast'
  );
  const fwRows = paired.filter((p) => (p.init?.category ?? p.fin?.category) === 'fw');
  const consumableRows = paired.filter((p) => {
    const cat = p.init?.category ?? p.fin?.category;
    return cat !== 'ballast' && cat !== 'fw';
  });

  // Count rows per consumable category so multiple tanks in the same category render individual weights
  const consumableCatCount = consumableRows.reduce<Partial<Record<TankCategory, number>>>(
    (acc, p) => {
      const cat = p.init?.category ?? p.fin?.category;
      if (cat) acc[cat] = (acc[cat] ?? 0) + 1;
      return acc;
    },
    {}
  );

  // Build flat typed row sequence so multi-page A4 splitting handles any number of tanks cleanly
  const allTableRows: TankTableRowItem[] = useMemo(() => {
    const items: TankTableRowItem[] = [];
    for (const p of ballastRows) {
      items.push({ kind: 'paired', key: `bw_${p.key}`, paired: p });
    }
    items.push({
      kind: 'subtotal',
      key: 'sub_ballast',
      label: 'TOTAL BALLAST',
      initVal: initialResult?.liquids.bw ?? 0,
      finVal: finalResult?.liquids.bw ?? 0
    });

    for (const p of fwRows) {
      items.push({ kind: 'paired', key: `fw_${p.key}`, paired: p });
    }
    items.push({
      kind: 'subtotal',
      key: 'sub_fw',
      label: 'TOTAL F.W.T',
      initVal: initialResult?.liquids.fw ?? 0,
      finVal: finalResult?.liquids.fw ?? 0
    });

    for (const p of consumableRows) {
      const ref = p.init ?? p.fin;
      if (!ref) continue;
      const cat = ref.category;
      const isMultiTankCategory = (consumableCatCount[cat] ?? 1) > 1;
      const summaryLookup = (res: typeof initialResult) =>
        cat === 'fo'
          ? res?.liquids.fo ?? 0
          : cat === 'do'
          ? res?.liquids.do ?? 0
          : cat === 'lo'
          ? res?.liquids.lo ?? 0
          : res?.liquids.others ?? 0;

      const initCatVal =
        initStage.deductibleMode === 'detailed' || isMultiTankCategory
          ? p.init
            ? getTankWeight(p.init)
            : 0
          : summaryLookup(initialResult);
      const finCatVal =
        finalStage.deductibleMode === 'detailed' || isMultiTankCategory
          ? p.fin
            ? getTankWeight(p.fin)
            : 0
          : summaryLookup(finalResult);

      items.push({
        kind: 'consumable',
        key: `cons_${p.key}`,
        label: `${ref.name}${isMultiTankCategory && ref.side !== 'C' ? ` (${ref.side})` : ''}`,
        initVal: initCatVal,
        finVal: finCatVal
      });
    }

    items.push({
      kind: 'grand_total',
      key: 'total_deduction',
      initVal: initialResult?.totalLiquids ?? 0,
      finVal: finalResult?.totalLiquids ?? 0
    });
    return items;
  }, [
    ballastRows,
    fwRows,
    consumableRows,
    consumableCatCount,
    initStage.deductibleMode,
    finalStage.deductibleMode,
    initialResult,
    finalResult
  ]);

  const pageChunks = useMemo(
    () => paginateRowsForA4(allTableRows, TANK_SOUNDING_PAGINATION),
    [allTableRows]
  );

  const updateCell = (
    stageId: string,
    tanks: TankEntry[],
    idx: number | undefined,
    patch: Partial<TankEntry>
  ) => {
    if (idx === undefined) return;
    const next = tanks.map((t, i) => (i === idx ? { ...t, ...patch } : t));
    updateStage(stageId, { deductibleMode: 'detailed', tanks: next });
  };

  const renderPairedRow = (p: PairedTankRow, rowKey: string) => {
    const ref = p.init ?? p.fin;
    if (!ref) return null;
    const initQty = p.init ? getTankWeight(p.init) : 0;
    const finQty = p.fin ? getTankWeight(p.fin) : 0;
    const initHasVol = (p.init?.volume ?? 0) > 0;
    const finHasVol = (p.fin?.volume ?? 0) > 0;
    const initSnd = p.init ? getCorrectedSounding(p.init) : 0;
    const finSnd = p.fin ? getCorrectedSounding(p.fin) : 0;

    return (
      <tr key={rowKey}>
        <td className="border border-slate-700 px-1.5 py-[1px] font-semibold text-left">
          {ref.name}
        </td>
        <td className="border border-slate-700 px-1 py-[1px] text-center font-bold w-6">
          {ref.side}
        </td>

        {/* INITIAL 4 COLS */}
        <td
          className="border border-slate-700 px-1 py-[1px] text-right font-mono-num"
          title={
            p.init && p.init.trimCorr !== 0
              ? `Raw ${formatNum(p.init.sounding, 3)} + TrimCorr ${formatNum(p.init.trimCorr, 3)}`
              : undefined
          }
        >
          {formatNum(initSnd, 3)}
        </td>
        <td
          className={`border border-slate-700 px-1 py-[1px] text-right font-mono-num ${
            initHasVol ? 'bg-amber-100/80 font-bold' : ''
          }`}
        >
          {p.init ? (
            <InlineNumber
              value={p.init.volume}
              decimals={3}
              onChange={(v) =>
                updateCell(initStage.id, initStage.tanks, p.initIndex, {
                  volume: v === '' ? 0 : v
                })
              }
              className="w-14 text-[9px]"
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
        <td
          className="border border-slate-700 px-1 py-[1px] text-right font-mono-num"
          title={
            p.fin && p.fin.trimCorr !== 0
              ? `Raw ${formatNum(p.fin.sounding, 3)} + TrimCorr ${formatNum(p.fin.trimCorr, 3)}`
              : undefined
          }
        >
          {formatNum(finSnd, 3)}
        </td>
        <td
          className={`border border-slate-700 px-1 py-[1px] text-right font-mono-num ${
            finHasVol ? 'bg-amber-100/80 font-bold' : ''
          }`}
        >
          {p.fin ? (
            <InlineNumber
              value={p.fin.volume}
              decimals={3}
              onChange={(v) =>
                updateCell(finalStage.id, finalStage.tanks, p.finIndex, {
                  volume: v === '' ? 0 : v
                })
              }
              className="w-14 text-[9px]"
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

  const renderTableRow = (item: TankTableRowItem) => {
    switch (item.kind) {
      case 'paired':
        return renderPairedRow(item.paired, item.key);
      case 'subtotal':
        return (
          <tr key={item.key} className="bg-slate-100 font-extrabold">
            <td className="border border-slate-700 px-1.5 py-0.5" colSpan={2}>
              {item.label}
            </td>
            <td className="border border-slate-700 px-1.5 py-0.5 text-right font-mono-num" colSpan={4}>
              {formatNum(item.initVal, 3)}
            </td>
            <td className="border border-slate-700 px-1.5 py-0.5 text-right font-mono-num" colSpan={4}>
              {formatNum(item.finVal, 3)}
            </td>
          </tr>
        );
      case 'consumable':
        return (
          <tr key={item.key}>
            <td className="border border-slate-700 px-1.5 py-0.5 font-bold uppercase" colSpan={2}>
              {item.label}
            </td>
            <td
              className="border border-slate-700 px-1.5 py-0.5 text-right font-mono-num font-semibold"
              colSpan={4}
            >
              {formatNum(item.initVal, 3)}
            </td>
            <td
              className="border border-slate-700 px-1.5 py-0.5 text-right font-mono-num font-semibold"
              colSpan={4}
            >
              {formatNum(item.finVal, 3)}
            </td>
          </tr>
        );
      case 'grand_total':
        return (
          <tr key={item.key} className="bg-slate-900 text-white font-extrabold">
            <td className="border border-slate-700 px-1.5 py-1" colSpan={2}>
              TOTAL DEDUCTION (MT)
            </td>
            <td className="border border-slate-700 px-1.5 py-1 text-right font-mono-num" colSpan={4}>
              {formatNum(item.initVal, dec)}
            </td>
            <td className="border border-slate-700 px-1.5 py-1 text-right font-mono-num" colSpan={4}>
              {formatNum(item.finVal, dec)}
            </td>
          </tr>
        );
    }
  };

  const sheets = pageChunks.map((chunk) => (
    <div key={chunk.pageNumber} className="space-y-1.5 text-[9.5px] text-slate-900">
      {chunk.isFirstPage && (
        <>
          <LetterheadHeader companyName={project.vessel.surveyCompany} />

          {(initMismatch || finalMismatch) && (
            <div className="no-print flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 text-[11px]">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  Perhatian: Total di mode <strong>Summary</strong> ({initMismatch ? 'Initial' : ''}
                  {initMismatch && finalMismatch ? ' & ' : ''}
                  {finalMismatch ? 'Final' : ''}) berbeda dari rincian baris Tank Sounding di bawah.
                </span>
              </div>
              <button
                type="button"
                onClick={handleSyncToDetailed}
                className="px-2.5 py-1 rounded bg-amber-700 hover:bg-amber-800 text-white text-[10px] font-bold"
              >
                Sinkronkan ke Total Tank Sounding
              </button>
            </div>
          )}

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
        </>
      )}

      {/* Excel-Matched Side-by-Side Tank Sounding Table (with repeated thead on continuation sheets) */}
      {chunk.showTable && (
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
          <tbody>{chunk.rows.map(renderTableRow)}</tbody>
        </table>
      )}

      {/* Cargo Hold Inspection Remarks & Signatures on Final Sheet */}
      {chunk.showFooter && (
        <div className="space-y-1.5">
          <div className="print-break-inside-avoid border border-slate-500 rounded px-2 py-1 space-y-0.5 text-[9px]">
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
      )}
    </div>
  ));

  return <A4SheetWrapper pages={sheets} />;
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
