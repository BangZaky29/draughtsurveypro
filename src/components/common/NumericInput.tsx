import React, { useEffect, useState } from 'react';

interface NumericInputProps {
  label: string;
  value: number | '';
  onChange: (val: number | '') => void;
  unit?: string;
  step?: string;
  placeholder?: string;
  highlight?: boolean;
  disabled?: boolean;
  hint?: string;
  rightSlot?: React.ReactNode;
  inputRef?: React.Ref<HTMLInputElement>;
  onEnterKey?: () => void;
  enterKeyHint?: React.InputHTMLAttributes<HTMLInputElement>['enterKeyHint'];
}

export const NumericInput: React.FC<NumericInputProps> = ({
  label,
  value,
  onChange,
  unit,
  step = '0.001',
  placeholder = '0.000',
  highlight = false,
  disabled = false,
  hint,
  rightSlot,
  inputRef,
  onEnterKey,
  enterKeyHint
}) => {
  const [text, setText] = useState<string>(() => (value === '' ? '' : String(value)));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (focused) return;
    setText(value === '' ? '' : String(value));
  }, [value, focused]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    // Allow digits, dot, comma, and optional leading minus for clean Indonesian/US decimal input
    if (!/^-?[\d.,]*$/.test(raw)) {
      return;
    }
    setText(raw);

    if (raw === '') {
      onChange('');
      return;
    }

    // Allow intermediate typing states like "-", "-.", ".", ",", "-," without wiping input
    if (raw === '-' || raw === '.' || raw === ',' || raw === '-.' || raw === '-,') {
      return;
    }

    const normalized = raw.replace(',', '.');
    const parsed = Number.parseFloat(normalized);
    if (Number.isFinite(parsed)) {
      onChange(parsed);
    }
  };

  const handleBlur = () => {
    setFocused(false);
    if (text === '' || text === '-' || text === '.' || text === ',' || text === '-.' || text === '-,') {
      setText(value === '' ? '' : String(value));
      return;
    }
    const parsed = Number.parseFloat(text.replace(',', '.'));
    if (Number.isFinite(parsed)) {
      onChange(parsed);
      setText(String(parsed));
    } else {
      setText(value === '' ? '' : String(value));
    }
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-[11px] font-semibold text-slate-600 truncate">{label}</label>
        {rightSlot}
      </div>
      <div className="relative flex items-center">
        <input
          ref={inputRef}
          type="text"
          inputMode="decimal"
          enterKeyHint={enterKeyHint}
          autoComplete="off"
          spellCheck={false}
          data-step={step}
          value={text}
          disabled={disabled}
          onFocus={() => setFocused(true)}
          onBlur={handleBlur}
          onChange={handleChange}
          onKeyDown={(e) => {
            if (
              e.key === 'Enter' &&
              !e.shiftKey &&
              !e.ctrlKey &&
              !e.altKey &&
              !e.metaKey &&
              onEnterKey
            ) {
              e.preventDefault();
              onEnterKey();
            }
          }}
          placeholder={placeholder}
          className={`w-full rounded-lg border px-3 py-2 text-sm font-mono-num font-semibold transition focus:outline-none ${
            unit ? 'pr-10' : ''
          } ${
            disabled
              ? 'bg-slate-100 text-slate-500 border-slate-200 cursor-not-allowed'
              : highlight
              ? 'bg-blue-50/50 border-blue-300 text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15'
              : 'bg-white border-slate-300 text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15'
          }`}
        />
        {unit && (
          <span className="pointer-events-none absolute right-2.5 text-[11px] font-semibold text-slate-400">
            {unit}
          </span>
        )}
      </div>
      {hint && <p className="text-[10px] text-slate-500 leading-tight">{hint}</p>}
    </div>
  );
};
