import React, { useEffect, useRef, useState } from 'react';
import { formatNum, parseHydroNumber } from '../../../core/calculations';
import { handleOfficeKeyDown } from '../../../core/navigation/officeKeyboardNav';

interface InlineTextProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
  align?: 'left' | 'center' | 'right';
}

/**
 * Editable inline text on screen with a clean non-clipping print mirror so values
 * never get truncated by narrow `<input>` boxes during PDF/A4 printing.
 */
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
    <>
      <input
        type="text"
        data-nav-cell="true"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleOfficeKeyDown}
        placeholder={placeholder}
        className={`print:hidden scroll-mt-36 scroll-mb-24 bg-transparent border-b border-dashed border-transparent hover:border-blue-400 focus:border-blue-600 focus:bg-blue-50/75 focus:ring-2 focus:ring-blue-500/80 focus:ring-inset focus:rounded-[2px] focus:outline-none px-0.5 py-0 transition ${alignCls} ${className}`}
      />
      <span
        className={`hidden print:inline-block whitespace-pre-wrap break-words px-0.5 py-0 ${alignCls} ${className}`}
      >
        {value || placeholder}
      </span>
    </>
  );
};

interface InlineNumberProps {
  value: number | '';
  onChange: (val: number | '') => void;
  decimals?: number;
  placeholder?: string;
  className?: string;
  emptyPrintText?: string;
}

/**
 * Editable numeric field on screen (accepting dot or comma decimal) that prints
 * as cleanly formatted tabular text (with thousands separators & fixed decimals) on A4/PDF.
 */
export const InlineNumber: React.FC<InlineNumberProps> = ({
  value,
  onChange,
  decimals = 3,
  placeholder = '0.000',
  className = '',
  emptyPrintText
}) => {
  const [text, setText] = useState<string>(() =>
    value === '' || value === 0 ? (value === 0 ? '0' : '') : String(value)
  );
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (focused) return;
    setText(value === '' ? '' : value === 0 ? '' : String(value));
  }, [value, focused]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setText(raw);
    if (raw.trim() === '') {
      onChange('');
      return;
    }
    if (raw === '-' || raw === '.' || raw === ',' || raw === '-.' || raw === '-,') {
      return;
    }
    const parsed = parseHydroNumber(raw, raw.includes(',') && !raw.includes('.'));
    if (Number.isFinite(parsed)) {
      onChange(parsed);
    }
  };

  const handleBlur = () => {
    setFocused(false);
    if (text.trim() === '') {
      onChange('');
      setText('');
      return;
    }
    const parsed = parseHydroNumber(text, text.includes(',') && !text.includes('.'));
    if (Number.isFinite(parsed)) {
      onChange(parsed);
      setText(parsed === 0 ? '' : String(parsed));
    } else {
      setText(value === '' || value === 0 ? '' : String(value));
    }
  };

  const printDisplay =
    value === ''
      ? emptyPrintText ?? formatNum(0, decimals)
      : formatNum(value, decimals);

  return (
    <>
      <input
        type="text"
        inputMode="decimal"
        data-nav-cell="true"
        value={text}
        placeholder={placeholder}
        onFocus={() => setFocused(true)}
        onBlur={handleBlur}
        onChange={handleChange}
        onKeyDown={handleOfficeKeyDown}
        className={`print:hidden scroll-mt-36 scroll-mb-24 text-right bg-transparent hover:bg-blue-50/30 focus:bg-blue-50/75 focus:ring-2 focus:ring-blue-500/80 focus:ring-inset focus:rounded-[2px] focus:outline-none font-mono-num transition ${className}`}
      />
      <span className={`hidden print:inline font-mono-num ${className}`}>
        {printDisplay}
      </span>
    </>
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
    <>
      <textarea
        ref={ref}
        rows={rows}
        data-nav-cell="true"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleOfficeKeyDown}
        placeholder={placeholder}
        className={`print:hidden scroll-mt-36 scroll-mb-24 w-full resize-none overflow-hidden bg-transparent border border-dashed border-transparent hover:border-blue-400 focus:border-blue-600 focus:bg-blue-50/70 focus:ring-2 focus:ring-blue-500/75 focus:outline-none rounded px-1 py-0.5 transition ${className}`}
      />
      <div className={`hidden print:block w-full whitespace-pre-wrap break-words px-1 py-0.5 ${className}`}>
        {value}
      </div>
    </>
  );
};
