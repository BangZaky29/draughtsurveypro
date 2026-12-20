import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckSquare,
  ClipboardList,
  Clock,
  Copy,
  Droplets,
  FileSpreadsheet,
  Layers,
  MessageSquare,
  PenTool,
  Printer,
  RotateCcw,
  ShieldCheck,
  X
} from 'lucide-react';
import { hasTankSummaryMismatch, toNumber } from '../core/calculations';
import { buildWhatsAppReport, type WhatsAppFormatMode } from '../core/formatters/whatsappReport';
import { createDefaultDocumentOverrides } from '../core/presets/demoVessels';
import { useSurvey } from '../store/useSurveyStore';
import { SectionCard } from '../components/common/SectionCard';
import { StatusBadge } from '../components/common/StatusBadge';
import { BurhanudinSignatureModal } from '../components/documents/shared/BurhanudinSignatureModal';
import { AssignmentLetterDoc } from '../components/documents/sheets/AssignmentLetterDoc';
import { CertificateDoc } from '../components/documents/sheets/CertificateDoc';
import { DiscrepancyLopDoc } from '../components/documents/sheets/DiscrepancyLopDoc';
import { DraftStatementDoc } from '../components/documents/sheets/DraftStatementDoc';
import { TankSoundingDoc } from '../components/documents/sheets/TankSoundingDoc';
import { TimeSheetDoc } from '../components/documents/sheets/TimeSheetDoc';

type DocTab =
  | 'assignment'
  | 'timelog'
  | 'tanksounding'
  | 'certificate'
  | 'statement'
  | 'lop'
  | 'whatsapp';

type PrintableDocKey = 'assignment' | 'timelog' | 'tanksounding' | 'certificate' | 'statement' | 'lop';

const DOC_META: Array<{
  id: DocTab;
  label: string;
  shortLabel: string;
  required?: boolean;
  optional?: boolean;
  icon: React.ComponentType<{ className?: string }>;
  resetKey?: 'assignmentLetter' | 'timeLog' | 'tankSounding' | 'certificate' | 'draftStatement' | 'discrepancy';
}> = [
  {
    id: 'assignment',
    label: '1. Surat Tugas',
    shortLabel: 'Surat Tugas',
    required: true,
    icon: ClipboardList,
    resetKey: 'assignmentLetter'
  },
  {
    id: 'timelog',
    label: '2. Time Sheet',
    shortLabel: 'Time Sheet',
    required: true,
    icon: Clock,
    resetKey: 'timeLog'
  },
  {
    id: 'tanksounding',
    label: '3. Tank Sounding',
    shortLabel: 'Tank Sound.',
    required: true,
    icon: Droplets,
    resetKey: 'tankSounding'
  },
  {
    id: 'certificate',
    label: '4. Certificate',
    shortLabel: 'Certificate',
    required: true,
    icon: Award,
    resetKey: 'certificate'
  },
  {
    id: 'statement',
    label: '5. Draft Statement',
    shortLabel: 'Statement',
    required: true,
    icon: FileSpreadsheet,
    resetKey: 'draftStatement'
  },
  {
    id: 'lop',
    label: '6. LOP Discrepancy',
    shortLabel: 'LOP',
    optional: true,
    icon: AlertTriangle,
    resetKey: 'discrepancy'
  },
  {
    id: 'whatsapp',
    label: 'Teks WhatsApp',
    shortLabel: 'WhatsApp',
    icon: MessageSquare
  }
];

const PRINTABLE_ORDER: PrintableDocKey[] = [
  'assignment',
  'timelog',
  'tanksounding',
  'certificate',
  'statement',
  'lop'
];

export const DocumentsPage: React.FC = () => {
  const {
    project,
    orderedResults,
    hydroAnomalies,
    initialResult,
    finalResult,
    constant,
    cargo,
    blDiscrepancy,
    shoreDiscrepancy,
    setShowStamp,
    resetDocumentSection,
    showToast
  } = useSurvey();

  const [docTab, setDocTab] = useState<DocTab>('statement');
  const [waMode, setWaMode] = useState<WhatsAppFormatMode>('detailed');
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [signatureModalOpen, setSignatureModalOpen] = useState(false);
  const [batchPrintActive, setBatchPrintActive] = useState(false);
  const [selectedForBatch, setSelectedForBatch] = useState<Record<PrintableDocKey, boolean>>({
    assignment: true,
    timelog: true,
    tanksounding: true,
    certificate: true,
    statement: true,
    lop: false
  });

  const docs =
    project.documents ?? createDefaultDocumentOverrides(project.operation, project.vessel.reportNumber);

  const preflightIssues: string[] = [];
  if (toNumber(project.vessel.lpp) <= 0) {
    preflightIssues.push('LPP kapal belum diisi.');
  }
  for (const r of orderedResults) {
    if (r.qMean <= 0) continue;
    if (r.hydroMain.outOfRange || r.hydroMain.missingBracket) {
      preflightIssues.push(`${r.label}: dMf belum memiliki bracket valid di Tabel Hidrostatik.`);
    } else if (r.mtcOutOfRange || r.hydroMtc1.missingBracket || r.hydroMtc2.missingBracket) {
      preflightIssues.push(`${r.label}: MTC ±0.50 m belum lengkap/keluar batas tabel.`);
    }
    if (r.lcfWarning) {
      preflightIssues.push(`${r.label}: Konvensi LCF kemungkinan tidak sesuai tabel.`);
    }
  }
  if (hydroAnomalies.length > 0) {
    preflightIssues.push(`Terdapat ${hydroAnomalies.length} anomali di Tabel Hidrostatik.`);
  }
  if (project.stages.some((st) => hasTankSummaryMismatch(st))) {
    preflightIssues.push('Mode Summary tidak sinkron dengan rincian baris Tank Sounding.');
  }

  useEffect(() => {
    const onAfterPrint = () => {
      setBatchPrintActive(false);
    };
    window.addEventListener('afterprint', onAfterPrint);
    return () => window.removeEventListener('afterprint', onAfterPrint);
  }, []);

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

  const handlePrintSingle = () => {
    setBatchPrintActive(false);
    setTimeout(() => window.print(), 60);
  };

  const handleRunBatchPrint = () => {
    const count = PRINTABLE_ORDER.filter((k) => selectedForBatch[k]).length;
    if (count === 0) {
      showToast('Pilih minimal 1 dokumen untuk dicetak.', 'warning');
      return;
    }
    setBatchModalOpen(false);
    setBatchPrintActive(true);
    setTimeout(() => window.print(), 120);
  };

  const activeMeta = DOC_META.find((d) => d.id === docTab);

  const renderDocByKey = (key: PrintableDocKey) => {
    switch (key) {
      case 'assignment':
        return <AssignmentLetterDoc />;
      case 'timelog':
        return <TimeSheetDoc />;
      case 'tanksounding':
        return <TankSoundingDoc />;
      case 'certificate':
        return <CertificateDoc />;
      case 'statement':
        return <DraftStatementDoc />;
      case 'lop':
        return <DiscrepancyLopDoc />;
    }
  };

  return (
    <div className="space-y-4 print:space-y-0">
      {/* Control Header (Hidden on Print) */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm space-y-3 no-print">
        {/* 6 Documents + WA Selector */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {DOC_META.map((t) => {
            const Icon = t.icon;
            const active = docTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setDocTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.label}</span>
                <span className="sm:hidden">{t.shortLabel}</span>
                {t.optional && (
                  <span
                    className={`px-1 py-0.2 rounded text-[9px] uppercase ${
                      active ? 'bg-slate-700 text-slate-200' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    Ops
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setShowStamp(!docs.showStamp)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition ${
                docs.showStamp
                  ? 'bg-blue-50 text-blue-800 border-blue-200'
                  : 'bg-white text-slate-600 border-slate-300'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Stempel: {docs.showStamp ? 'Aktif' : 'Nonaktif'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSignatureModalOpen(true)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition ${
                docs.burhanudinSignaturePng
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>
                TTD Surveyor{docs.burhanudinSignaturePng ? ' ✓' : ''}
              </span>
            </button>

            {activeMeta?.resetKey && (
              <button
                type="button"
                onClick={() => resetDocumentSection(activeMeta.resetKey!)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Teks</span>
              </button>
            )}

            <span className="hidden lg:inline-flex items-center gap-1.5 text-[11px] text-slate-500">
              <span>Navigasi sel A4:</span>
              <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono-num text-[10px] font-bold text-slate-700">
                Shift+Enter ↓
              </kbd>
              <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono-num text-[10px] font-bold text-slate-700">
                Shift+↑↓←→
              </kbd>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
              onClick={() => setBatchModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Cetak Paket (A4)</span>
            </button>

            {docTab !== 'whatsapp' && (
              <button
                type="button"
                onClick={handlePrintSingle}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak Surat Ini</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Pre-Flight Verification Banner before Printing */}
      {preflightIssues.length > 0 && (
        <div className="no-print p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs space-y-1">
          <div className="font-bold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Pre-Flight Check Sebelum Cetak PDF ({preflightIssues.length} catatan):</span>
          </div>
          <ul className="list-disc pl-5 text-[11px] space-y-0.5">
            {preflightIssues.map((msg, i) => (
              <li key={i}>{msg}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Single Active Document View (Only hidden during print when batch printing is active) */}
      <div className={batchPrintActive ? 'print:hidden' : 'block'}>
        {docTab === 'whatsapp' ? (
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
        ) : (
          <div className="space-y-2 print:space-y-0">
            <div className="flex items-center justify-between text-[11px] text-slate-500 px-1 no-print">
              <span>
                Format A4 Portrait (210 × 297 mm) • Kop Surat &amp; Stempel TTD {project.vessel.surveyorName || 'M. BURHANUDIN'}
              </span>
              <StatusBadge tone={activeMeta?.optional ? 'warning' : 'success'}>
                {activeMeta?.optional ? 'Opsional Cetak' : 'Dokumen Wajib'}
              </StatusBadge>
            </div>
            {renderDocByKey(docTab)}
          </div>
        )}
      </div>

      {/* Batch Multi-Page A4 Print Container */}
      {batchPrintActive && (
        <div className="hidden print-only-block">
          {PRINTABLE_ORDER.filter((k) => selectedForBatch[k]).map((key) => (
            <div key={key} className="a4-page-break">
              {renderDocByKey(key)}
            </div>
          ))}
        </div>
      )}

      {/* Batch Print Selection Modal */}
      {batchModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-0 sm:p-4 no-print"
          onClick={() => setBatchModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-blue-700" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Cetak Paket Dokumen A4</h3>
                  <p className="text-[11px] text-slate-500">
                    Pilih dokumen yang akan digabung dalam 1 kali Print / Save PDF.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBatchModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {DOC_META.filter((d) => d.id !== 'whatsapp').map((doc) => {
                const key = doc.id as PrintableDocKey;
                const checked = selectedForBatch[key];
                return (
                  <label
                    key={key}
                    className={`flex items-center justify-between p-2.5 rounded-lg border cursor-pointer transition ${
                      checked
                        ? 'bg-blue-50/50 border-blue-300'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 text-xs font-bold text-slate-800">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setSelectedForBatch((prev) => ({
                            ...prev,
                            [key]: e.target.checked
                          }))
                        }
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                      />
                      <span>{doc.label}</span>
                    </span>
                    <StatusBadge tone={doc.optional ? 'warning' : 'success'}>
                      {doc.optional ? 'Opsional' : 'Wajib'}
                    </StatusBadge>
                  </label>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() =>
                  setSelectedForBatch({
                    assignment: true,
                    timelog: true,
                    tanksounding: true,
                    certificate: true,
                    statement: true,
                    lop: false
                  })
                }
                className="text-xs font-bold text-blue-700 hover:underline"
              >
                Pilih Semua Wajib (5)
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBatchModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleRunBatchPrint}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak / Save PDF</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <BurhanudinSignatureModal
        open={signatureModalOpen}
        onClose={() => setSignatureModalOpen(false)}
      />
    </div>
  );
};
