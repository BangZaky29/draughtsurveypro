import React, { useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import {
  Anchor,
  Compass,
  Droplets,
  FileText,
  History,
  Plus,
  RotateCcw,
  Ship
} from 'lucide-react';
import { useSurvey, type NavTab } from '../../store/useSurveyStore';
import { NewVesselModal } from '../common/NewVesselModal';
import { StatusBadge } from '../common/StatusBadge';
import { StickyKpiStrip } from './StickyKpiStrip';

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'vessel', label: 'Data Kapal & Tabel', mobileLabel: 'Kapal', icon: Ship },
  { id: 'survey', label: 'Input Draft Survey', mobileLabel: 'Survey', icon: Compass },
  { id: 'tanks', label: 'Tank Sounding', mobileLabel: 'Tangki', icon: Droplets },
  { id: 'documents', label: 'Laporan & Dokumen', mobileLabel: 'Dokumen', icon: FileText },
  { id: 'history', label: 'Riwayat Kapal', mobileLabel: 'History', icon: History }
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    project,
    activeTab,
    setActiveTab,
    history,
    toastState,
    updateProjectMeta,
    loadDemoPreset,
    resetProject,
    hydroAnomalies,
    hydroRows
  } = useSurvey();
  const [newModalOpen, setNewModalOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 print:min-h-0 print:bg-white">
      {/* TOP BAR */}
      <header className="bg-slate-900 text-white border-b border-slate-800 no-print">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
              <Anchor className="w-5 h-5 text-blue-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-extrabold tracking-tight truncate">
                  DRAUGHT SURVEY PRO
                </h1>
                <span className="hidden sm:inline-flex px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-slate-800 text-slate-300 border border-slate-700">
                  Marine Precision
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {project.vessel.vesselName || 'Kapal Belum Dinamai'}
                {project.vessel.reportNumber ? ` • ${project.vessel.reportNumber}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Operation Toggle */}
            <div className="inline-flex rounded-lg bg-slate-800 p-0.5 border border-slate-700 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => updateProjectMeta({ operation: 'loading' })}
                className={`px-2.5 py-1 rounded-md transition ${
                  project.operation === 'loading'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Loading
              </button>
              <button
                type="button"
                onClick={() => updateProjectMeta({ operation: 'discharging' })}
                className={`px-2.5 py-1 rounded-md transition ${
                  project.operation === 'discharging'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Discharging
              </button>
            </div>

            <button
              type="button"
              onClick={() => setNewModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Kapal Baru</span>
            </button>

            <button
              type="button"
              onClick={() => loadDemoPreset('iris-triumph')}
              className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition"
            >
              Demo Iris Triumph
            </button>

            <button
              type="button"
              onClick={resetProject}
              title="Reset semua input"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>
      </header>

      {/* STICKY KPI BAR */}
      <StickyKpiStrip />

      {/* BODY: DESKTOP SIDEBAR + WORKSPACE */}
      <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col lg:flex-row gap-5 px-3 sm:px-5 py-4 pb-24 lg:pb-6 print:block print:max-w-none print:p-0 print:m-0">
        {/* Desktop Left Navigation Rail */}
        <aside className="hidden lg:flex lg:flex-col lg:w-56 shrink-0 space-y-4 no-print">
          <nav className="bg-white rounded-xl border border-slate-200 p-2 space-y-1 shadow-sm">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-bold transition ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-blue-400' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'history' && history.length > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono-num ${
                        isActive ? 'bg-slate-700 text-slate-200' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {history.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Compact Hydrostatic & Settings Status Box */}
          <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2.5 shadow-sm text-xs">
            <div className="font-bold text-slate-800">Status Sistem</div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Hydro Table</span>
              <StatusBadge tone={hydroRows.length > 0 ? 'success' : 'danger'}>
                {hydroRows.length} baris
              </StatusBadge>
            </div>
            {hydroAnomalies.length > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Anomali Tabel</span>
                <StatusBadge tone="warning">{hydroAnomalies.length} cek</StatusBadge>
              </div>
            )}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-semibold text-slate-600">Pembulatan</label>
                <select
                  value={project.roundingMode}
                  onChange={(e) =>
                    updateProjectMeta({ roundingMode: e.target.value as typeof project.roundingMode })
                  }
                  className="px-2 py-1 rounded border border-slate-300 bg-white text-[11px] font-semibold"
                >
                  <option value="statement">Statement</option>
                  <option value="round">Nearest</option>
                  <option value="ceil">Ceil</option>
                  <option value="floor">Floor</option>
                </select>
              </div>
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-semibold text-slate-600">Desimal</label>
                <select
                  value={project.roundDecimals}
                  onChange={(e) =>
                    updateProjectMeta({
                      roundDecimals: Number(e.target.value) as typeof project.roundDecimals
                    })
                  }
                  className="px-2 py-1 rounded border border-slate-300 bg-white text-[11px] font-semibold font-mono-num"
                >
                  <option value={3}>3 desimal</option>
                  <option value={2}>2 desimal</option>
                  <option value={1}>1 desimal</option>
                  <option value={0}>0 desimal</option>
                </select>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 print-container">{children}</main>
      </div>

      {/* MOBILE BOTTOM NAVIGATION */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 px-1 py-1.5 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] no-print">
        <div className="grid grid-cols-5 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center py-1.5 rounded-lg text-[10px] font-bold transition ${
                  isActive ? 'text-blue-700 bg-blue-50/80' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <div className="relative">
                  <Icon className="w-4 h-4 mb-0.5" />
                  {item.id === 'history' && history.length > 0 && (
                    <span className="absolute -top-1 -right-2.5 px-1 rounded-full bg-slate-800 text-white text-[8px] font-mono-num">
                      {history.length}
                    </span>
                  )}
                </div>
                <span className="truncate max-w-full">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* TOAST NOTIFICATION */}
      <AnimatePresence>
        {toastState && (
          <m.div
            key={toastState.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className={`fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg text-xs font-bold shadow-lg border no-print ${
              toastState.tone === 'success'
                ? 'bg-emerald-900 text-emerald-50 border-emerald-700'
                : toastState.tone === 'warning'
                ? 'bg-amber-900 text-amber-50 border-amber-700'
                : toastState.tone === 'danger'
                ? 'bg-rose-900 text-rose-50 border-rose-700'
                : 'bg-slate-900 text-white border-slate-700'
            }`}
          >
            {toastState.text}
          </m.div>
        )}
      </AnimatePresence>

      <NewVesselModal open={newModalOpen} onClose={() => setNewModalOpen(false)} />
    </div>
  );
};
