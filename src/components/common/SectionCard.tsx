import React from 'react';

interface SectionCardProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const SectionCard: React.FC<SectionCardProps> = ({
  title,
  subtitle,
  icon,
  rightSlot,
  children,
  className = ''
}) => {
  return (
    <section className={`bg-white rounded-xl border border-slate-200 shadow-sm ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 px-4 py-3 border-b border-slate-100">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          {icon && (
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
              {icon}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-slate-900 leading-tight">{title}</h2>
            {subtitle && (
              <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {rightSlot && (
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto sm:shrink-0">
            {rightSlot}
          </div>
        )}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
};
