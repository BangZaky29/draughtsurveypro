import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FileStack, Maximize2, Minimize2 } from 'lucide-react';

interface A4SheetWrapperProps {
  children?: React.ReactNode;
  /**
   * Optional explicit multi-sheet pages. When provided, each item renders as its own
   * distinct physical 210mm x 297mm A4 paper card separated by a studio gap on screen
   * and prints 1:1 as separate A4 pages in `@media print`.
   */
  pages?: React.ReactNode[];
  className?: string;
}

const MM_TO_PX = 96 / 25.4;
const A4_WIDTH_PX = Math.round(210 * MM_TO_PX); // 794px (210mm @ 96dpi)
const A4_PRINTABLE_PAGE_PX = Math.round(285 * MM_TO_PX); // ~1077px

/**
 * Renders one or more authentic 210mm x 297mm A4 paper cards inside a contrasting studio
 * canvas frame on screen (matching Print Preview's multi-sheet visual separation),
 * with quick page-jump navigation and Fit-Width vs 100% Detail Zoom toggle on narrow screens,
 * while printing at exact 1:1 A4 size with zero shadows, borders, or screen-only UI.
 */
export const A4SheetWrapper: React.FC<A4SheetWrapperProps> = ({
  children,
  pages,
  className = ''
}) => {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const stackRef = useRef<HTMLDivElement | null>(null);
  const sheetRefs = useRef<Array<HTMLElement | null>>([]);
  const singleContentRef = useRef<HTMLDivElement | null>(null);

  const [fitScale, setFitScale] = useState(1);
  const [zoomMode, setZoomMode] = useState<'fit' | 'actual'>('fit');
  const [scaledHeight, setScaledHeight] = useState<number | undefined>(undefined);
  const [singleOverflowPages, setSingleOverflowPages] = useState(1);

  const isExplicitMulti = Boolean(pages && pages.length > 0);
  const sheetList: React.ReactNode[] = isExplicitMulti ? pages! : [children];
  const explicitPageCount = sheetList.length;
  const totalPages = isExplicitMulti ? explicitPageCount : singleOverflowPages;
  const isMultiPage = totalPages > 1;

  const needsScale = fitScale < 0.99;
  const effectiveScale = zoomMode === 'fit' ? fitScale : 1;

  const recalc = useCallback(() => {
    const outer = outerRef.current;
    const stack = stackRef.current;
    if (!outer || !stack) return;

    // Account for horizontal canvas padding (16px on mobile)
    const available = Math.max(0, outer.clientWidth - 16);
    const nextScale = available > 0 && available < A4_WIDTH_PX ? available / A4_WIDTH_PX : 1;
    setFitScale(nextScale);

    if (zoomMode === 'fit' && nextScale < 1) {
      setScaledHeight(Math.ceil(stack.scrollHeight * nextScale) + 28);
    } else {
      setScaledHeight(undefined);
    }

    // For single-sheet templates without explicit pagination, detect accidental text overflow
    if (!isExplicitMulti && singleContentRef.current && sheetRefs.current[0]) {
      const sheet = sheetRefs.current[0];
      const sheetRect = sheet.getBoundingClientRect();
      const actualScale = sheet.offsetWidth > 0 ? sheetRect.width / sheet.offsetWidth : 1;
      const contentHeight =
        actualScale > 0
          ? singleContentRef.current.getBoundingClientRect().height / actualScale
          : singleContentRef.current.offsetHeight;
      const est = Math.max(1, Math.ceil((contentHeight - 24) / A4_PRINTABLE_PAGE_PX));
      setSingleOverflowPages((prev) => (prev === est ? prev : est));
    } else {
      setSingleOverflowPages(1);
    }
  }, [zoomMode, isExplicitMulti]);

  useEffect(() => {
    const outer = outerRef.current;
    const stack = stackRef.current;
    if (!outer || !stack) return;

    recalc();
    const rafId = window.requestAnimationFrame(recalc);

    const ro = new ResizeObserver(recalc);
    ro.observe(outer);
    ro.observe(stack);
    if (singleContentRef.current) {
      ro.observe(singleContentRef.current);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [recalc, explicitPageCount, children]);

  const scrollToSheet = (sheetIndex: number) => {
    const targetEl = sheetRefs.current[sheetIndex];
    if (!targetEl) return;
    const topDoc = targetEl.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: Math.max(0, topDoc - 115), behavior: 'smooth' });
  };

  return (
    <div className="space-y-2 print:space-y-0">
      {/* Multi-Page Navigator & Narrow-Screen Zoom Bar (Hidden on Print) */}
      {(isMultiPage || needsScale) && (
        <div className="no-print flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            {isMultiPage ? (
              <>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-blue-800 font-bold">
                  <FileStack className="w-3.5 h-3.5 shrink-0" />
                  <span>Total: {totalPages} Halaman A4</span>
                </span>

                {isExplicitMulti && (
                  <div className="inline-flex items-center gap-1">
                    {sheetList.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => scrollToSheet(idx)}
                        className="px-2 py-0.5 rounded bg-white border border-slate-300 hover:bg-blue-50 hover:border-blue-300 text-slate-700 font-bold transition"
                        title={`Lompat ke Lembar Halaman ${idx + 1}`}
                      >
                        Hal. {idx + 1}
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <span className="font-semibold text-slate-600">
                Zoom Pratinjau A4 ({Math.round(effectiveScale * 100)}%)
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {!needsScale && isExplicitMulti && isMultiPage && (
              <span className="hidden lg:inline text-[10.5px] text-slate-500">
                Tampilan lembar kertas A4 sudah sesuai dengan hasil Print / PDF
              </span>
            )}

            {needsScale && (
              <div className="inline-flex rounded-md bg-white border border-slate-300 p-0.5 font-bold">
                <button
                  type="button"
                  onClick={() => setZoomMode('fit')}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded transition ${
                    zoomMode === 'fit'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Minimize2 className="w-3 h-3" />
                  <span>Fit Lebar</span>
                </button>
                <button
                  type="button"
                  onClick={() => setZoomMode('actual')}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded transition ${
                    zoomMode === 'actual'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Maximize2 className="w-3 h-3" />
                  <span>100% Detail</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Contrasting Studio Canvas Hosting Separate Physical A4 Paper Sheets */}
      <div
        ref={outerRef}
        className={`a4-outer-wrap w-full rounded-xl bg-slate-200/80 border border-slate-300/80 p-2 sm:p-5 print:p-0 print:border-0 print:rounded-none print:overflow-visible print:block print:bg-white ${
          zoomMode === 'actual' && needsScale
            ? 'overflow-x-auto flex justify-start'
            : 'overflow-hidden flex justify-center'
        }`}
        style={scaledHeight ? { height: `${scaledHeight}px` } : undefined}
      >
        <div
          ref={stackRef}
          data-nav-scope="true"
          style={
            effectiveScale < 1
              ? {
                  transform: `scale(${effectiveScale})`,
                  transformOrigin: 'top center'
                }
              : undefined
          }
          className="a4-sheet-stack flex flex-col items-center gap-6 shrink-0 print:block print:gap-0 print:w-full"
        >
          {sheetList.map((sheetContent, pageIdx) => {
            const isLast = pageIdx === sheetList.length - 1;
            return (
              <article
                key={pageIdx}
                ref={(el) => {
                  sheetRefs.current[pageIdx] = el;
                }}
                className={`a4-paper relative shrink-0 bg-white shadow-lg rounded-[2px] border border-slate-300/70 print:border-0 print:shadow-none print:rounded-none ${
                  !isLast ? 'a4-page-break' : ''
                } ${className}`}
              >
                {/* Subtle Top-Right Page Number Tag (Screen-only, visible when 2+ A4 sheets) */}
                {isExplicitMulti && explicitPageCount > 1 && (
                  <div
                    aria-hidden="true"
                    className="no-print pointer-events-none select-none absolute top-2 right-3 z-10 px-2 py-0.5 rounded bg-slate-100/95 border border-slate-300/80 text-[8.5px] font-bold font-mono-num text-slate-500"
                  >
                    Halaman {pageIdx + 1} / {explicitPageCount}
                  </div>
                )}

                {isExplicitMulti ? (
                  sheetContent
                ) : (
                  <div ref={singleContentRef}>{sheetContent}</div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
};
