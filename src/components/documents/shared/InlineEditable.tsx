import React, { useEffect, useRef } from 'react';

interface InlineTextProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
  align?: 'left' | 'center' | 'right';
}

export const InlineText: React.FC<InlineTextProps> = ({
  value,
  onChange,
  placeholder = '-',
  className = '',
  align = 'left'
}) => {
  const alignCls =
    align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left';

  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`bg-transparent border-b border-dashed border-transparent hover:border-blue-400 focus:border-blue-600 focus:bg-blue-50/40 focus:outline-none px-0.5 py-0 transition print:border-transparent print:bg-transparent ${alignCls} ${className}`}
    />
  );
};

interface InlineTextareaProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
  rows?: number;
}

export const InlineTextarea: React.FC<InlineTextareaProps> = ({
  value,
  onChange,
  placeholder = '',
  className = '',
  rows = 2
}) => {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={rows}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-full resize-none overflow-hidden bg-transparent border border-dashed border-transparent hover:border-blue-400 focus:border-blue-600 focus:bg-blue-50/40 focus:outline-none rounded px-1 py-0.5 transition print:border-transparent print:bg-transparent ${className}`}
    />
  );
};
