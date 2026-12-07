import React from 'react';
import { InlineText } from './InlineEditable';

interface SignatureBlockProps {
  leftCompany: string;
  leftName: string;
  leftRole: string;
  onLeftNameChange: (val: string) => void;
  onLeftRoleChange?: (val: string) => void;
  leftStamped?: boolean;
  rightHeading: string;
  rightName: string;
  rightRole: string;
  onRightNameChange: (val: string) => void;
  onRightRoleChange?: (val: string) => void;
  rightStamped?: boolean;
  showStamp?: boolean;
  burhanudinSignaturePng?: string;
  compact?: boolean;
}

function isBurhanudinName(name: string): boolean {
  return name.toUpperCase().includes('BURHANUDIN');
}

interface SignatoryColumnProps {
  heading: string;
  name: string;
  role: string;
  placeholder: string;
  onNameChange: (val: string) => void;
  onRoleChange?: (val: string) => void;
  stamped: boolean;
  showStamp: boolean;
  burhanudinSignaturePng?: string;
  boxHeight: string;
}

const SignatoryColumn: React.FC<SignatoryColumnProps> = ({
  heading,
  name,
  role,
  placeholder,
  onNameChange,
  onRoleChange,
  stamped,
  showStamp,
  burhanudinSignaturePng,
  boxHeight
}) => {
  const showPng = Boolean(burhanudinSignaturePng && isBurhanudinName(name));

  return (
    <div className="flex flex-col items-center">
      <div className="font-bold uppercase tracking-wide text-slate-900">{heading}</div>

      {/*
        AREA STEMPEL & TTD (Bisa disesuaikan posisinya di sini):
        - Stempel: atur ukuran via `w-14 h-14` dan geser horizontal via `-translate-x-4`
          (angka lebih besar = lebih ke kiri, mis. `-translate-x-6`; lebih kecil = lebih ke kanan, mis. `-translate-x-2`)
        - TTD PNG: selalu di atas stempel (`z-10` vs `z-0`), atur ukuran via `max-h-14 max-w-[140px]`
          dan geser horizontal via `translate-x-2` (`translate-x-0` untuk tepat di tengah)
      */}
      <div className={`relative w-52 max-w-full flex items-center justify-center ${boxHeight}`}>
        {showStamp && stamped && (
          <img
            src="/assets/logo-optimus.png"
            alt="Stempel PT. Optimus Marine Indonesia"
            className="absolute z-0 w-14 h-14 object-contain opacity-90 -translate-x-6 select-none pointer-events-none"
          />
        )}
        {showPng && (
          <img
            src={burhanudinSignaturePng}
            alt="TTD M. Burhanudin"
            className="relative z-10 max-h-14 max-w-[140px] object-contain translate-x-2 select-none pointer-events-none"
          />
        )}
      </div>

      <InlineText
        value={name}
        onChange={onNameChange}
        align="center"
        placeholder={placeholder}
        className="font-extrabold uppercase text-slate-900 border-b border-slate-700 w-52 max-w-full"
      />
      {onRoleChange ? (
        <InlineText
          value={role}
          onChange={onRoleChange}
          align="center"
          className="text-slate-600 mt-0.5 w-52 max-w-full"
        />
      ) : (
        <div className="text-slate-600 mt-0.5">{role}</div>
      )}
    </div>
  );
};

export const SignatureBlock: React.FC<SignatureBlockProps> = ({
  leftCompany,
  leftName,
  leftRole,
  onLeftNameChange,
  onLeftRoleChange,
  leftStamped = true,
  rightHeading,
  rightName,
  rightRole,
  onRightNameChange,
  onRightRoleChange,
  rightStamped = false,
  showStamp = true,
  burhanudinSignaturePng,
  compact = false
}) => {
  const boxHeight = compact ? 'h-14' : 'h-16';

  return (
    <div
      className={`grid grid-cols-2 gap-8 print-break-inside-avoid text-center ${compact ? 'pt-3 text-[10px]' : 'pt-5 text-[11px]'
        }`}
    >
      <SignatoryColumn
        heading={leftCompany}
        name={leftName}
        role={leftRole}
        placeholder="Nama Surveyor"
        onNameChange={onLeftNameChange}
        onRoleChange={onLeftRoleChange}
        stamped={leftStamped}
        showStamp={showStamp}
        burhanudinSignaturePng={burhanudinSignaturePng}
        boxHeight={boxHeight}
      />

      <SignatoryColumn
        heading={rightHeading}
        name={rightName}
        role={rightRole}
        placeholder={
          rightRole.toLowerCase().includes('chief officer')
            ? 'Nama Chief Officer'
            : 'Nama Perwakilan'
        }
        onNameChange={onRightNameChange}
        onRoleChange={onRightRoleChange}
        stamped={rightStamped}
        showStamp={showStamp}
        burhanudinSignaturePng={burhanudinSignaturePng}
        boxHeight={boxHeight}
      />
    </div>
  );
};
