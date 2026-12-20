import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import {
  Anchor,
  BookOpen,
  Compass,
  Database,
  Droplets,
  FileText,
  History,
  Moon,
  Plus,
  RotateCcw,
  Ship,
  SlidersHorizontal,
  Sun,
  WifiOff
} from 'lucide-react';
import { hasTankSummaryMismatch, toNumber } from '../../core/calculations';
import { useSurvey, type NavTab } from '../../store/useSurveyStore';
import { useDarkMode } from '../../theme/darkMode';
import { ConfirmDialog } from '../common/ConfirmDialog';
import {
  FormulaGuideDrawer,
  GUIDE_DRAWER_EVENT,
  type GuideDrawerTab
} from '../common/FormulaGuideDrawer';
import { NewVesselModal } from '../common/NewVesselModal';
import { StatusBadge } from '../common/StatusBadge';
import { StickyKpiStrip } from './StickyKpiStrip';

const NAV_ITEMS: Array<{
  id: NavTab;
  step?: number;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'vessel', step: 1, label: 'Data Kapal & Tabel', mobileLabel: 'Kapal', icon: Ship },
  { id: 'survey', step: 2, label: 'Input Draft Survey', mobileLabel: 'Survey', icon: Compass },
  { id: 'tanks', step: 3, label: 'Tank Sounding', mobileLabel: 'Tangki', icon: Droplets },
  { id: 'documents', step: 4, label: 'Laporan & Dokumen', mobileLabel: 'Dokumen', icon: FileText },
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
    saveCurrentToHistory,
    resetProject,
    orderedResults,
    hydroAnomalies,
    hydroRows
  } = useSurvey();
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideTab, setGuideTab] = useState<GuideDrawerTab>('calculator');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement | null>(null);
  const { isDark, toggleDarkMode } = useDarkMode();
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  // Live attention indicators per workflow tab
  const vesselHasAlert =
    toNumber(project.vessel.lpp) <= 0 ||
    hydroRows.length === 0 ||
    hydroAnomalies.length > 0 ||
    orderedResults.some((r) => Boolean(r.lcfWarning));
  const surveyHasAlert = orderedResults.some(
    (r) =>
      r.qMean > 0 &&
      (r.outOfRange || r.hydroMain.missingBracket || r.hydroMtc1.missingBracket || r.hydroMtc2.missingBracket)
  );
  const tanksHasAlert = project.stages.some((st) => hasTankSummaryMismatch(st));

  const tabHasAlert = (id: NavTab): boolean => {
    if (id === 'vessel') return vesselHasAlert;
    if (id === 'survey') return surveyHasAlert;
    if (id === 'tanks') return tanksHasAlert;
    return false;
  };

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    const onOpenGuide = (ev: Event) => {
      const detail = (ev as CustomEvent<GuideDrawerTab>).detail;
      setGuideTab(detail === 'formulas' ? 'formulas' : 'calculator');
      setGuideOpen(true);
    };
    const onDocClick = (ev: MouseEvent) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(ev.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener(GUIDE_DRAWER_EVENT, onOpenGuide);
    document.addEventListener('mousedown', onDocClick);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener(GUIDE_DRAWER_EVENT, onOpenGuide);
      document.removeEventListener('mousedown', onDocClick);
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-slate-50 text-slate-900 print:min-h-0 print:bg-white print:overflow-visible">
      {/* TOP BAR — Clean 1-2 row layout on Mobile & Full Toolbar on Desktop */}
      <header className="bg-slate-900 text-white border-b border-slate-800 no-print">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          {/* Brand & Active Vessel */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
              <Anchor className="w-4 h-4 sm:w-5 sm:h-5 text-blue-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h1 className="text-xs sm:text-base font-extrabold tracking-tight truncate">
                  DRAUGHT SURVEY PRO
                </h1>
                <span className="hidden md:inline-flex px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-slate-800 text-slate-300 border border-slate-700">
                  Marine Precision
                </span>
                {isOffline && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[9.5px] font-bold rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    <WifiOff className="w-3 h-3" />
                    <span>Offline</span>
                  </span>
                )}
              </div>
              <p className="text-[10.5px] sm:text-[11px] text-slate-400 truncate max-w-[200px] sm:max-w-xs">
                {project.vessel.vesselName || 'Kapal Belum Dinamai'}
                {project.vessel.reportNumber ? ` • ${project.vessel.reportNumber}` : ''}
              </p>
            </div>
          </div>

          {/* Right Controls (Top-Right Corner always ends with Dark Mode toggle) */}
          <div className="flex items-center gap-1.5 sm:gap-2 ml-auto">
            {/* Operation Toggle */}
            <div className="inline-flex rounded-lg bg-slate-800 p-0.5 border border-slate-700 text-[10.5px] sm:text-[11px] font-bold">
              <button
                type="button"
                onClick={() => updateProjectMeta({ operation: 'loading' })}
                className={`px-2 sm:px-2.5 py-1 rounded-md transition ${
                  project.operation === 'loading'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Load
                <span className="hidden sm:inline">ing</span>
              </button>
              <button
                type="button"
                onClick={() => updateProjectMeta({ operation: 'discharging' })}
                className={`px-2 sm:px-2.5 py-1 rounded-md transition ${
                  project.operation === 'discharging'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Disch
                <span className="hidden sm:inline">arging</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setGuideTab('calculator');
                setGuideOpen(true);
              }}
              title="Panduan Rumus & Kalkulator Draft Target"
              className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/35 text-blue-200 border border-blue-500/40 text-[11px] sm:text-xs font-bold transition"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Rumus &amp; Target</span>
            </button>

            <button
              type="button"
              onClick={() => setNewModalOpen(true)}
              title="Buat kapal baru"
              className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] sm:text-xs font-bold transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Kapal Baru</span>
              <span className="sm:hidden">Baru</span>
            </button>

            {/* Desktop Secondary Actions */}
            <button
              type="button"
              onClick={() => loadDemoPreset('iris-triumph')}
              className="hidden lg:inline-flex items-center px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition"
            >
              Demo Iris Triumph
            </button>

            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              title="Reset semua input"
              className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            {/* Mobile / Tablet Quick Settings & Actions Popover */}
            <div ref={mobileMenuRef} className="relative lg:hidden">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                title="Pengaturan & Aksi Lainnya"
                aria-label="Pengaturan dan aksi lainnya"
                className="inline-flex items-center justify-center p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>

              {mobileMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl bg-white text-slate-900 border border-slate-200 shadow-xl p-3 space-y-2.5 z-50 text-xs">
                  <div className="font-extrabold text-slate-800 border-b border-slate-100 pb-1.5">
                    Pengaturan Cepat
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[11px] font-semibold text-slate-600">Pembulatan</label>
                    <select
                      value={project.roundingMode}
                      onChange={(e) =>
                        updateProjectMeta({
                          roundingMode: e.target.value as typeof project.roundingMode
                        })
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
                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        loadDemoPreset('iris-triumph');
                        setMobileMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-left"
                    >
                      <Database className="w-3.5 h-3.5 text-blue-600" />
                      <span>Muat Demo Iris Triumph</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setResetConfirmOpen(true);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-left"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Semua Input</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 1-Click Dark / Light Mode Toggle at Very Top-Right Corner */}
            <button
              type="button"
              onClick={toggleDarkMode}
              title={isDark ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
              aria-label={isDark ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'}
              className={`inline-flex items-center justify-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg border text-xs font-bold transition ${
                isDark
                  ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border-amber-400/40'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
              }`}
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span className="hidden md:inline">{isDark ? 'Terang' : 'Gelap'}</span>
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
              const hasAlert = tabHasAlert(item.id);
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
                  <span className="flex items-center gap-2 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-300' : 'text-slate-400'}`} />
                    <span className="truncate">
                      {item.step ? `${item.step}. ` : ''}
                      {item.label}
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    {hasAlert && (
                      <span
                        title="Perlu pengecekan"
                        className="w-2 h-2 rounded-full bg-amber-500"
                      />
                    )}
                    {item.id === 'history' && history.length > 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono-num ${
                          isActive ? 'bg-slate-700 text-slate-200' : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {history.length}
                      </span>
                    )}
                  </span>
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

      {/* MOBILE BOTTOM NAVIGATION (Safe-Area Aware + Status Dots) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 px-1.5 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(15,23,42,0.08)] no-print">
        <div className="grid grid-cols-5 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const hasAlert = tabHasAlert(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center min-h-[44px] py-1 rounded-lg text-[10px] font-bold transition ${
                  isActive ? 'text-blue-700 bg-blue-50/80' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <div className="relative">
                  <Icon className="w-4 h-4 mb-0.5" />
                  {hasAlert && (
                    <span className="absolute -top-0.5 -right-1.5 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white" />
                  )}
                  {item.id === 'history' && history.length > 0 && (
                    <span className="absolute -top-1 -right-2.5 px-1 rounded-full bg-slate-800 text-white text-[8px] font-mono-num">
                      {history.length}
                    </span>
                  )}
                </div>
                <span className="truncate max-w-full">
                  {item.step ? `${item.step}. ` : ''}
                  {item.mobileLabel}
                </span>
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

      <FormulaGuideDrawer
        open={guideOpen}
        initialTab={guideTab}
        onClose={() => setGuideOpen(false)}
      />

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Kosongkan Seluruh Data Survei?"
        message={
          project.vessel.vesselName
            ? `Semua input untuk "${project.vessel.vesselName}" akan dikosongkan. Anda dapat mengarsipkannya ke Riwayat terlebih dahulu agar data tidak hilang.`
            : 'Semua input draf, tangki, dan dokumen aktif akan dikosongkan.'
        }
        confirmLabel="Reset Tanpa Simpan"
        secondaryActionLabel={project.vessel.vesselName ? 'Arsipkan & Reset' : undefined}
        onSecondaryAction={() => {
          saveCurrentToHistory(false);
          resetProject();
          setResetConfirmOpen(false);
        }}
        onConfirm={() => {
          resetProject();
          setResetConfirmOpen(false);
        }}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </div>
  );
};
