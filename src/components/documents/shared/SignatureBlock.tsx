import React from 'react';
import { InlineText } from './InlineEditable';

interface SignatureBlockProps {
  leftCompany: string;
  leftName: string;
  leftRole: string;
  onLeftNameChange: (val: string) => void;
  onLeftRoleChange?: (val: string) => void;
  leftStamped?: boolean;
  leftShowSignature?: boolean;
  rightHeading: string;
  rightName: string;
  rightRole: string;
  onRightNameChange: (val: string) => void;
  onRightRoleChange?: (val: string) => void;
  rightStamped?: boolean;
  rightShowSignature?: boolean;
  showStamp?: boolean;
  burhanudinSignaturePng?: string;
  compact?: boolean;
}

interface SignatoryColumnProps {
  heading: string;
  name: string;
  role: string;
  placeholder: string;
  onNameChange: (val: string) => void;
  onRoleChange?: (val: string) => void;
  stamped: boolean;
  showSignature: boolean;
  showStamp: boolean;
  signaturePng?: string;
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
  showSignature,
  showStamp,
  signaturePng,
  boxHeight
}) => {
  const showPng = Boolean(signaturePng && showSignature);
  const stampUrl = `${import.meta.env.BASE_URL}assets/logo-optimus.png`;

  return (
    <div className="flex flex-col items-center">
      <div className="font-bold uppercase tracking-wide text-slate-900">{heading}</div>

      {/*
        AREA STEMPEL & TTD:
        - Stempel berada di bawah (z-0), TTD PNG di atas (z-10)
        - Mendukung multi-surveyor (tidak lagi terkunci hanya pada satu nama)
      */}
      <div className={`relative w-52 max-w-full flex items-center justify-center ${boxHeight}`}>
        {showStamp && stamped && (
          <img
            src={stampUrl}
            alt={`Stempel ${heading}`}
            className="absolute z-0 w-14 h-14 object-contain opacity-90 -translate-x-6 select-none pointer-events-none"
          />
        )}
        {showPng && (
          <img
            src={signaturePng}
            alt={`TTD ${name || 'Surveyor'}`}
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
  leftShowSignature = true,
  rightHeading,
  rightName,
  rightRole,
  onRightNameChange,
  onRightRoleChange,
  rightStamped = false,
  rightShowSignature = false,
  showStamp = true,
  burhanudinSignaturePng,
  compact = false
}) => {
  const boxHeight = compact ? 'h-14' : 'h-16';

  return (
    <div
      className={`grid grid-cols-2 gap-8 print-break-inside-avoid text-center ${
        compact ? 'pt-3 text-[10px]' : 'pt-5 text-[11px]'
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
        showSignature={leftShowSignature}
        showStamp={showStamp}
        signaturePng={burhanudinSignaturePng}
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
        showSignature={rightShowSignature}
        showStamp={showStamp}
        signaturePng={burhanudinSignaturePng}
        boxHeight={boxHeight}
      />
    </div>
  );
};
