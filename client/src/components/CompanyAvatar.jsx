import { useEffect, useState } from 'react';
import { getCompanyInitials } from '../lib/format';

export function CompanyAvatar({ name, logoUrl, size = 'md' }) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [logoUrl]);

  const cleanLogo = String(logoUrl || '').trim();
  const hasLogo = Boolean(cleanLogo) && !imgFailed;

  if (hasLogo) {
    const logoBoxClass =
      size === 'lg'
        ? 'h-16 sm:h-20 w-auto min-w-[72px] max-w-[190px] px-3 py-2 rounded-2xl'
        : size === 'sm'
          ? 'h-10 w-auto min-w-[44px] max-w-[112px] px-2 py-1 rounded-lg'
          : 'h-12 sm:h-14 w-auto min-w-[56px] max-w-[150px] px-2.5 py-1.5 rounded-xl';

    return (
      <div
        className={`${logoBoxClass} border border-[#E2E8F0] bg-white flex items-center justify-center shrink-0 overflow-hidden`}
      >
        <img
          src={cleanLogo}
          alt={`${name || 'Company'} logo`}
          onError={() => setImgFailed(true)}
          className="max-h-full max-w-full w-auto h-auto object-contain"
        />
      </div>
    );
  }

  const fallbackClass =
    size === 'lg'
      ? 'w-16 h-16 sm:w-20 sm:h-20 text-lg rounded-2xl'
      : size === 'sm'
        ? 'w-10 h-10 text-xs rounded-lg'
        : 'w-12 h-12 text-sm rounded-xl';

  return (
    <div
      aria-hidden="true"
      className={`${fallbackClass} bg-[#EEF2FF] text-[#4F46E5] border border-[#E0E7FF] font-semibold flex items-center justify-center shrink-0`}
    >
      {getCompanyInitials(name)}
    </div>
  );
}
