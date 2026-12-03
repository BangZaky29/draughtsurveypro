import React from 'react';

interface LetterheadHeaderProps {
  companyName?: string;
}

export const LetterheadHeader: React.FC<LetterheadHeaderProps> = ({ companyName }) => {
  return (
    <div className="w-full mb-2.5 select-none">
      <img
        src="/assets/kop-surat.png"
        alt={companyName || 'PT. Optimus Marine Indonesia'}
        className="w-full h-auto max-h-[27mm] object-contain object-center block"
      />
    </div>
  );
};
