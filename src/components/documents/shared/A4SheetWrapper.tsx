import React, { useEffect, useRef, useState } from 'react';

interface A4SheetWrapperProps {
  children: React.ReactNode;
  className?: string;
}

const A4_WIDTH_PX = 794; // 210mm at 96dpi

/**
 * Renders an authentic 210mm x 297mm A4 paper container that auto-scales cleanly
 * on mobile or narrower viewports while printing at exact 1:1 A4 size with zero borders.
 */
export const A4SheetWrapper: React.FC<A4SheetWrapperProps> = ({ children, className = '' }) => {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const paperRef = useRef<HTMLElement | null>(null);
  const [scale, setScale] = useState(1);
  const [scaledHeight, setScaledHeight] = useState<number | undefined>(undefined);

  useEffect(() => {
    const outer = outerRef.current;
    const paper = paperRef.current;
    if (!outer || !paper) return;

    const recalc = () => {
      const available = outer.clientWidth;
      const nextScale = available > 0 && available < A4_WIDTH_PX ? available / A4_WIDTH_PX : 1;
      setScale(nextScale);
      setScaledHeight(
        nextScale < 1 ? Math.ceil(paper.scrollHeight * nextScale) : undefined
      );
    };

    recalc();
    const ro = new ResizeObserver(recalc);
    ro.observe(outer);
    ro.observe(paper);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={outerRef}
      className="a4-outer-wrap w-full flex justify-center overflow-hidden bg-white print:overflow-visible print:block print:bg-white"
      style={scaledHeight ? { height: `${scaledHeight}px` } : undefined}
    >
      <article
        ref={paperRef}
        style={
          scale < 1
            ? {
                transform: `scale(${scale})`,
                transformOrigin: 'top center'
              }
            : undefined
        }
        className={`a4-paper shrink-0 bg-white border-0 shadow-none print:border-0 print:shadow-none ${className}`}
      >
        {children}
      </article>
    </div>
  );
};
