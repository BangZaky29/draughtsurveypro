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
  const showLeftPng = Boolean(burhanudinSignaturePng && isBurhanudinName(leftName));
  const showRightPng = Boolean(burhanudinSignaturePng && isBurhanudinName(rightName));

  return (
    <div
      className={`grid grid-cols-2 gap-8 print-break-inside-avoid text-center ${
        compact ? 'pt-3 text-[10px]' : 'pt-5 text-[11px]'
      }`}
    >
      {/* Left Signatory */}
      <div className="flex flex-col items-center">
        <div className="font-bold uppercase tracking-wide text-slate-900">{leftCompany}</div>
        <div className={`relative w-52 max-w-full flex items-center justify-center ${boxHeight}`}>
          {showStamp && leftStamped && (
            <img
              src="/assets/logo-optimus.png"
              alt="Stempel PT. Optimus Marine Indonesia"
              className="absolute left-2 w-14 h-14 object-contain opacity-90 select-none pointer-events-none"
            />
          )}
          {showLeftPng && (
            <img
              src={burhanudinSignaturePng}
              alt="TTD M. Burhanudin"
              className="relative z-10 max-h-14 max-w-[140px] ml-8 object-contain select-none pointer-events-none"
            />
          )}
        </div>
        <InlineText
          value={leftName}
          onChange={onLeftNameChange}
          align="center"
          placeholder="Nama Surveyor"
          className="font-extrabold uppercase text-slate-900 border-b border-slate-700 w-52 max-w-full"
        />
        {onLeftRoleChange ? (
          <InlineText
            value={leftRole}
            onChange={onLeftRoleChange}
            align="center"
            className="text-slate-600 mt-0.5 w-52 max-w-full"
          />
        ) : (
          <div className="text-slate-600 mt-0.5">{leftRole}</div>
        )}
      </div>

      {/* Right Signatory */}
      <div className="flex flex-col items-center">
        <div className="font-bold uppercase tracking-wide text-slate-900">{rightHeading}</div>
        <div className={`relative w-52 max-w-full flex items-center justify-center ${boxHeight}`}>
          {showStamp && rightStamped && (
            <img
              src="/assets/logo-optimus.png"
              alt="Stempel PT. Optimus Marine Indonesia"
              className="absolute left-2 w-14 h-14 object-contain opacity-90 select-none pointer-events-none"
            />
          )}
          {showRightPng && (
            <img
              src={burhanudinSignaturePng}
              alt="TTD M. Burhanudin"
              className="relative z-10 max-h-14 max-w-[140px] ml-8 object-contain select-none pointer-events-none"
            />
          )}
        </div>
        <InlineText
          value={rightName}
          onChange={onRightNameChange}
          align="center"
          placeholder="Nama Perwakilan"
          className="font-extrabold uppercase text-slate-900 border-b border-slate-700 w-52 max-w-full"
        />
        {onRightRoleChange ? (
          <InlineText
            value={rightRole}
            onChange={onRightRoleChange}
            align="center"
            className="text-slate-600 mt-0.5 w-52 max-w-full"
          />
        ) : (
          <div className="text-slate-600 mt-0.5">{rightRole}</div>
        )}
      </div>
    </div>
  );
};
