import React, { useRef, useState } from 'react';
import { Download, FolderOpen, History, Save, Search, Trash2, Upload } from 'lucide-react';
import { formatNum } from '../core/calculations';
import { useSurvey } from '../store/useSurveyStore';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { SectionCard } from '../components/common/SectionCard';
import { StatusBadge } from '../components/common/StatusBadge';

export const HistoryPage: React.FC = () => {
  const {
    project,
    history,
    saveCurrentToHistory,
    loadFromHistory,
    deleteFromHistory,
    importProjectJson,
    showToast
  } = useSurvey();

  const [query, setQuery] = useState('');
  const [pendingDelete, setPendingDelete] = useState<{ id: string; vesselName: string } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = history.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.vesselName.toLowerCase().includes(q) ||
      item.reportNumber.toLowerCase().includes(q)
    );
  });

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = (project.vessel.vesselName || 'draft-survey').replace(/[^a-z0-9_-]/gi, '_');
    a.download = `${safeName}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('File backup JSON berhasil diunduh.', 'success');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        importProjectJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      <SectionCard
        title="Riwayat Survei & Backup Offline"
        subtitle="Simpan data kapal secara lokal di browser atau ekspor ke file JSON."
        icon={<History className="w-4 h-4" />}
        rightSlot={
          <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => saveCurrentToHistory(true)}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] sm:text-xs font-bold whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5 shrink-0" />
              <span>Simpan</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-[11px] sm:text-xs font-bold whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Export</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-[11px] sm:text-xs font-bold whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 shrink-0" />
              <span>Import</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        }
      >
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama kapal atau nomor laporan..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold focus:outline-none focus:border-blue-600"
            />
          </div>

          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center rounded-xl bg-slate-50 border border-dashed border-slate-300 space-y-1.5">
              <History className="w-6 h-6 text-slate-400 mx-auto" />
              <p className="text-xs font-semibold text-slate-600">
                {history.length === 0
                  ? 'Belum ada riwayat tersimpan.'
                  : 'Tidak ada riwayat yang cocok dengan pencarian.'}
              </p>
              {history.length === 0 && (
                <p className="text-[11px] text-slate-500">
                  Tekan <strong>Simpan</strong> di atas untuk menyimpan kapal aktif, atau{' '}
                  <strong>+ Baru</strong> di header.
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="text-sm font-extrabold text-slate-900 truncate">
                        {item.vesselName}
                      </span>
                      <StatusBadge tone="info">{item.operation.toUpperCase()}</StatusBadge>
                      {item.reportNumber && (
                        <span className="text-[11px] font-mono-num text-slate-500">
                          {item.reportNumber}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3 text-[11px] font-mono-num">
                      <div className="px-2 py-1 sm:p-0 rounded-md bg-white sm:bg-transparent border border-slate-200 sm:border-0">
                        <span className="block sm:inline text-[9px] sm:text-[11px] text-slate-500 sm:mr-1">
                          Init
                        </span>
                        <strong className="text-slate-800">{formatNum(item.initNet, 3)}</strong>
                      </div>
                      <div className="px-2 py-1 sm:p-0 rounded-md bg-white sm:bg-transparent border border-slate-200 sm:border-0">
                        <span className="block sm:inline text-[9px] sm:text-[11px] text-slate-500 sm:mr-1">
                          Final
                        </span>
                        <strong className="text-slate-800">{formatNum(item.finalNet, 3)}</strong>
                      </div>
                      <div className="px-2 py-1 sm:p-0 rounded-md bg-emerald-50 sm:bg-transparent border border-emerald-200 sm:border-0">
                        <span className="block sm:inline text-[9px] sm:text-[11px] text-emerald-700 sm:mr-1">
                          Cargo
                        </span>
                        <strong className="text-emerald-700">{formatNum(item.cargo, 3)} MT</strong>
                      </div>
                    </div>

                    <div className="text-[10px] text-slate-400">Disimpan: {item.savedAt}</div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => loadFromHistory(item.id)}
                      className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>Buka</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingDelete({ id: item.id, vesselName: item.vesselName })
                      }
                      className="inline-flex items-center justify-center gap-1 px-3 py-2 sm:py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </SectionCard>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Hapus Riwayat Kapal?"
        message={`Data riwayat "${pendingDelete?.vesselName ?? ''}" akan dihapus permanen dari penyimpanan browser.`}
        confirmLabel="Ya, Hapus"
        onConfirm={() => {
          if (pendingDelete) deleteFromHistory(pendingDelete.id);
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
};
