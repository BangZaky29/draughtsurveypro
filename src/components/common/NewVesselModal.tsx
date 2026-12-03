import React, { useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { Ship, X } from 'lucide-react';
import { useSurvey } from '../../store/useSurveyStore';

interface NewVesselModalProps {
  open: boolean;
  onClose: () => void;
}

export const NewVesselModal: React.FC<NewVesselModalProps> = ({ open, onClose }) => {
  const { project, createNewVessel } = useSurvey();
  const [name, setName] = useState('');
  const [keepHydro, setKeepHydro] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createNewVessel(name, keepHydro);
    setName('');
    setKeepHydro(false);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-0 sm:p-4 no-print"
          onClick={onClose}
        >
          <m.form
            initial={{ y: 32, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.18 }}
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center">
                  <Ship className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Kapal / Survei Baru</h3>
                  <p className="text-[11px] text-slate-500">Data aktif otomatis disimpan ke History</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                aria-label="Tutup modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {project.vessel.vesselName && (
              <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
                Kapal saat ini: <strong className="text-slate-900">{project.vessel.vesselName}</strong> akan diarsipkan.
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Kapal Baru</label>
              <input
                type="text"
                autoFocus
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: MV. PACIFIC STAR"
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={keepHydro}
                onChange={(e) => setKeepHydro(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <span>
                Pertahankan dimensi kapal &amp; Hydrostatic Table saat ini (cocok untuk <em>sister ship</em> atau voyage berikutnya).
              </span>
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition"
              >
                Simpan &amp; Buat Baru
              </button>
            </div>
          </m.form>
        </m.div>
      )}
    </AnimatePresence>
  );
};
