import React from 'react';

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
  rightSlot
}) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === '') {
      onChange('');
      return;
    }
    const parsed = Number.parseFloat(raw);
    if (Number.isFinite(parsed)) {
      onChange(parsed);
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
          type="number"
          inputMode="decimal"
          step={step}
          value={value}
          disabled={disabled}
          onChange={handleChange}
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
