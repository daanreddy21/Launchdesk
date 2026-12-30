import { getCompanyInitials } from '../lib/format';

export function CompanyAvatar({ name, logoUrl, size = 'md' }) {
  const sizeClass =
    size === 'lg'
      ? 'w-14 h-14 text-base rounded-xl'
      : size === 'sm'
      ? 'w-9 h-9 text-xs rounded-lg'
      : 'w-11 h-11 text-sm rounded-xl';

  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={`${name || 'Company'} logo`}
        className={`${sizeClass} object-cover border border-[#E2E8F0] bg-white shrink-0`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} bg-[#EEF2FF] text-[#4F46E5] border border-[#E0E7FF] font-semibold flex items-center justify-center shrink-0`}
    >
      {getCompanyInitials(name)}
    </div>
  );
}
