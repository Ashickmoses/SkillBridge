import { useState } from 'react';

interface CompanyLogoProps {
  name?: string;
  logoInitials?: string;
  logoUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-9 h-9 text-xs',
  lg: 'w-11 h-11 text-sm',
};

export function CompanyLogo({
  name = 'Partner Company',
  logoInitials = 'SB',
  logoUrl,
  size = 'md',
}: CompanyLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (logoUrl && !imgFailed) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center overflow-hidden shrink-0 p-1`}
      >
        <img
          src={logoUrl}
          alt={`${name} logo`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${SIZE_CLASSES[size]} rounded-md bg-[#172554] dark:bg-slate-800 text-white font-semibold flex items-center justify-center shrink-0`}
    >
      {logoInitials}
    </div>
  );
}
