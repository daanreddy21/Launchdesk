import { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';

export const BANNER_TEMPLATES = [
  {
    id: 'split-indigo',
    name: 'Diagonal Split',
    description: 'White hero with angled accent panel & Explore Job CTA',
  },
  {
    id: 'editorial-dark',
    name: 'Midnight Focus',
    description: 'Deep navy canvas with concentric launch rings & bold CTA',
  },
  {
    id: 'modern-card',
    name: 'Clean Horizon',
    description: 'Crisp bordered showcase card on soft Paper canvas',
  },
];

export const BANNER_COLORS = [
  { id: 'indigo', label: 'Launch Indigo', hex: '#4F46E5' },
  { id: 'royal', label: 'Deep Blue', hex: '#1D4ED8' },
  { id: 'mint', label: 'Emerald Mint', hex: '#059669' },
  { id: 'violet', label: 'Royal Violet', hex: '#7C3AED' },
  { id: 'amber', label: 'Warm Amber', hex: '#D97706' },
  { id: 'slate', label: 'Desk Ink', hex: '#0F172A' },
];

function hexToRgb(hex) {
  const clean = String(hex || '#4F46E5').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { r: 79, g: 70, b: 229 };
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function getLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function getInitials(name) {
  const words = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'LD';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function LogoOrMonogram({ logoUrl, companyName, accentHex, darkSurface = false, compact = false }) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [logoUrl]);

  const showImg = Boolean(String(logoUrl || '').trim()) && !imgFailed;
  const initials = getInitials(companyName);
  const boxSize = compact ? 'w-7 h-7 rounded-md text-[10px]' : 'w-10 h-10 sm:w-11 sm:h-11 rounded-xl text-xs sm:text-sm';

  if (showImg) {
    return (
      <div
        className={`${boxSize} bg-white border ${
          darkSurface ? 'border-white/25' : 'border-[#E2E8F0]'
        } flex items-center justify-center p-1 shrink-0 overflow-hidden`}
      >
        <img
          src={logoUrl}
          alt=""
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      className={`${boxSize} flex items-center justify-center font-extrabold shrink-0 border`}
      style={{
        backgroundColor: darkSurface ? accentHex : `${accentHex}1A`,
        borderColor: darkSurface ? 'rgba(255,255,255,0.3)' : `${accentHex}40`,
        color: darkSurface ? (getLuminance(accentHex) > 0.48 ? '#0F172A' : '#FFFFFF') : accentHex,
      }}
    >
      {initials}
    </div>
  );
}

/**
 * Live 1200x630 aspect preview of Launchdesk's 3 job banner templates.
 */
export function BannerPreview({
  title,
  companyName,
  companyLogoUrl,
  experienceLevel,
  location,
  jobType,
  template = 'split-indigo',
  color = '#4F46E5',
  compact = false,
  className = '',
}) {
  const safeColor = /^#[0-9A-Fa-f]{6}$/.test(color) ? color : '#4F46E5';
  const onAccent = getLuminance(safeColor) > 0.48 ? '#0F172A' : '#FFFFFF';
  const safeTitle = String(title || '').trim() || 'Untitled Job Opening';
  const safeCompany = String(companyName || '').trim() || 'Company Name';
  const safeExp = String(experienceLevel || '1-3 yrs').trim();
  const safeLocation = String(location || 'India').trim();
  const safeJobType = String(jobType || 'Full-time').trim();

  const titleClass =
    safeTitle.length > 52
      ? compact
        ? 'text-xs leading-tight line-clamp-2'
        : 'text-sm sm:text-base leading-snug line-clamp-2'
      : safeTitle.length > 30
        ? compact
          ? 'text-sm leading-tight line-clamp-2'
          : 'text-base sm:text-lg leading-snug line-clamp-2'
        : compact
          ? 'text-sm leading-tight line-clamp-2'
          : 'text-lg sm:text-xl leading-tight line-clamp-2';

  const companyClass =
    safeCompany.length > 26
      ? compact
        ? 'text-[10px]'
        : 'text-xs sm:text-sm'
      : compact
        ? 'text-xs'
        : 'text-sm sm:text-base';

  if (template === 'editorial-dark') {
    const accentMint =
      safeColor === '#4F46E5' || safeColor === '#1D4ED8' ? '#34D399' : safeColor;
    const mintText = getLuminance(accentMint) > 0.48 ? '#0B1120' : '#FFFFFF';

    return (
      <div
        className={`relative w-full aspect-[1200/630] bg-[#0B1120] text-white overflow-hidden select-none flex flex-col justify-between ${
          compact ? 'p-3.5' : 'p-5 sm:p-6'
        } ${className}`}
      >
        <svg
          viewBox="0 0 1200 630"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <circle cx="975" cy="315" r="150" stroke={accentMint} strokeOpacity="0.18" strokeWidth="2" fill="none" />
          <circle cx="975" cy="315" r="235" stroke={accentMint} strokeOpacity="0.12" strokeWidth="2" fill="none" />
          <circle cx="975" cy="315" r="320" stroke="#94A3B8" strokeOpacity="0.1" strokeWidth="2" fill="none" />
          <path
            d="M910 380L1035 255M935 255h100v100"
            stroke={accentMint}
            strokeWidth="18"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity="0.85"
            fill="none"
          />
        </svg>

        <div className="relative z-10 flex items-center justify-between gap-2 max-w-[78%]">
          <div className="flex items-center gap-1.5">
            <span
              className={`${compact ? 'w-4 h-4 rounded' : 'w-5 h-5 rounded-md'} flex items-center justify-center`}
              style={{ backgroundColor: safeColor, color: onAccent }}
            >
              <ArrowUpRight className={compact ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'} strokeWidth={2.8} />
            </span>
            <span className={`font-extrabold tracking-tight ${compact ? 'text-xs' : 'text-sm sm:text-base'}`}>
              Launchdesk
            </span>
          </div>
          <span
            className={`font-bold uppercase tracking-wider rounded-full border ${
              compact ? 'text-[8px] px-1.5 py-0.5' : 'text-[9px] sm:text-[10px] px-2.5 py-0.5'
            }`}
            style={{
              backgroundColor: 'rgba(16,185,129,0.14)',
              borderColor: accentMint,
              color: accentMint,
            }}
          >
            Career Opportunity
          </span>
        </div>

        <div className="relative z-10 max-w-[74%] space-y-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <LogoOrMonogram
              logoUrl={companyLogoUrl}
              companyName={safeCompany}
              accentHex={safeColor}
              darkSurface
              compact={compact}
            />
            <span className={`font-bold text-slate-100 truncate ${companyClass}`}>
              {safeCompany}
            </span>
          </div>
          <div className={`font-extrabold text-white break-words ${titleClass}`}>
            {safeTitle}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <span
              className={`rounded-md bg-slate-800 text-slate-200 font-medium ${
                compact ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px] sm:text-xs px-2 py-0.5'
              }`}
            >
              Experience: {safeExp}
            </span>
            <span
              className={`rounded-md bg-slate-800 text-slate-300 font-medium truncate max-w-[180px] ${
                compact ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px] sm:text-xs px-2 py-0.5'
              }`}
            >
              {safeJobType} · {safeLocation}
            </span>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-3">
          <span
            className={`font-extrabold rounded-lg ${
              compact ? 'text-[10px] px-2.5 py-1' : 'text-xs sm:text-sm px-3.5 py-1.5'
            }`}
            style={{ backgroundColor: accentMint, color: mintText }}
          >
            View Opening
          </span>
          {!compact && (
            <span className="text-[10px] sm:text-xs text-slate-400">Every opening, one desk.</span>
          )}
        </div>
      </div>
    );
  }

  if (template === 'modern-card') {
    return (
      <div
        className={`w-full aspect-[1200/630] bg-[#F1F5F9] overflow-hidden select-none flex ${
          compact ? 'p-2.5' : 'p-3.5 sm:p-4'
        } ${className}`}
      >
        <div className="w-full h-full bg-white rounded-xl border border-[#E2E8F0] overflow-hidden flex flex-col justify-between">
          <div className="h-1.5 w-full shrink-0" style={{ backgroundColor: safeColor }} />
          <div className={`flex-1 flex flex-col justify-between ${compact ? 'p-2.5' : 'p-3.5 sm:p-4'}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span
                  className={`${compact ? 'w-4 h-4 rounded' : 'w-5 h-5 rounded-md'} flex items-center justify-center`}
                  style={{ backgroundColor: safeColor, color: onAccent }}
                >
                  <ArrowUpRight className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} strokeWidth={2.8} />
                </span>
                <span className={`font-extrabold text-[#0F172A] ${compact ? 'text-[11px]' : 'text-xs sm:text-sm'}`}>
                  Launchdesk
                </span>
                <span className={`font-bold ${compact ? 'text-[10px]' : 'text-xs'}`} style={{ color: safeColor }}>
                  jobs
                </span>
              </div>
              <span
                className={`rounded-full font-bold border truncate max-w-[45%] ${
                  compact ? 'text-[8px] px-1.5 py-0.5' : 'text-[10px] px-2.5 py-0.5'
                }`}
                style={{
                  backgroundColor: `${safeColor}14`,
                  borderColor: `${safeColor}35`,
                  color: safeColor,
                }}
              >
                Experience: {safeExp}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <LogoOrMonogram
                  logoUrl={companyLogoUrl}
                  companyName={safeCompany}
                  accentHex={safeColor}
                  compact={compact}
                />
                <span className={`font-extrabold text-[#0F172A] truncate ${companyClass}`}>
                  {safeCompany}
                </span>
              </div>
              <div className={`font-extrabold text-[#0F172A] break-words ${titleClass}`}>
                {safeTitle}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9]">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`rounded-md bg-[#F8FAFC] border border-[#E2E8F0] font-semibold text-[#334155] shrink-0 ${
                    compact ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px] sm:text-xs px-2 py-0.5'
                  }`}
                >
                  {safeJobType}
                </span>
                <span className={`font-medium text-[#475569] truncate ${compact ? 'text-[9px]' : 'text-[10px] sm:text-xs'}`}>
                  {safeLocation}
                </span>
              </div>
              <span
                className={`font-extrabold rounded-lg shrink-0 ${
                  compact ? 'text-[9px] px-2 py-1' : 'text-[10px] sm:text-xs px-3 py-1'
                }`}
                style={{ backgroundColor: safeColor, color: onAccent }}
              >
                Apply Now
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Default: 'split-indigo'
  return (
    <div
      className={`relative w-full aspect-[1200/630] bg-white overflow-hidden select-none flex ${className}`}
    >
      <svg
        viewBox="0 0 1200 630"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        <defs>
          <linearGradient id="previewSplitGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={safeColor} />
            <stop offset="100%" stopColor="#0F172A" stopOpacity="0.92" />
          </linearGradient>
        </defs>
        <polygon points="800,0 1200,0 1200,630 720,630" fill={safeColor} />
        <polygon points="800,0 1200,0 1200,630 720,630" fill="url(#previewSplitGrad)" fillOpacity="0.45" />
        <circle cx="1135" cy="75" r="155" fill="#FFFFFF" fillOpacity="0.08" />
      </svg>

      {/* Left Main Content */}
      <div
        className={`relative z-10 w-[63%] h-full flex flex-col justify-between ${
          compact ? 'p-3' : 'p-4 sm:p-5'
        }`}
      >
        <div>
          <div className="flex items-center gap-1.5">
            <span
              className={`${compact ? 'w-4 h-4 rounded' : 'w-5 h-5 rounded-md'} flex items-center justify-center`}
              style={{ backgroundColor: safeColor, color: onAccent }}
            >
              <ArrowUpRight className={compact ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'} strokeWidth={2.8} />
            </span>
            <span
              className={`font-extrabold tracking-tight ${compact ? 'text-xs' : 'text-sm sm:text-base'}`}
              style={{ color: safeColor }}
            >
              Launchdesk
            </span>
          </div>
          {!compact && (
            <div className="text-[10px] sm:text-xs text-[#64748B] mt-0.5">Every opening, one desk.</div>
          )}
        </div>

        <div className="space-y-1.5 sm:space-y-2">
          <span
            className={`inline-block rounded-full font-extrabold uppercase tracking-wide border truncate max-w-full ${
              compact ? 'text-[7px] px-1.5 py-0.5' : 'text-[9px] sm:text-[10px] px-2.5 py-0.5'
            }`}
            style={{
              backgroundColor: `${safeColor}14`,
              borderColor: `${safeColor}35`,
              color: safeColor,
            }}
          >
            {safeJobType} · {safeExp}
          </span>
          <div className="flex items-center gap-2 min-w-0">
            <LogoOrMonogram
              logoUrl={companyLogoUrl}
              companyName={safeCompany}
              accentHex={safeColor}
              compact={compact}
            />
            <span className={`font-extrabold text-[#0F172A] truncate ${companyClass}`}>
              {safeCompany}
            </span>
          </div>
          <div className={`font-extrabold text-[#0F172A] break-words ${titleClass}`}>
            {safeTitle}
          </div>
        </div>

        <div className={`font-bold uppercase tracking-wider text-[#64748B] truncate ${compact ? 'text-[7px]' : 'text-[9px] sm:text-[10px]'}`}>
          Launchdesk Jobs · {safeLocation}
        </div>
      </div>

      {/* Right Angled CTA Panel */}
      <div className="relative z-10 w-[37%] h-full flex flex-col items-center justify-center pl-4 pr-2 gap-1.5 sm:gap-2.5 text-center">
        <div
          className={`${
            compact ? 'w-9 h-9 rounded-xl' : 'w-12 h-12 sm:w-14 sm:h-14 rounded-2xl'
          } bg-white/15 border border-white/25 flex items-center justify-center text-white`}
        >
          <ArrowUpRight className={compact ? 'w-4 h-4' : 'w-6 h-6'} strokeWidth={2.5} />
        </div>
        <div className={`font-extrabold text-white ${compact ? 'text-[10px]' : 'text-xs sm:text-sm'}`}>
          Start your career
        </div>
        <span
          className={`bg-white font-extrabold rounded-lg shadow-sm ${
            compact ? 'text-[8px] px-2 py-0.5' : 'text-[10px] sm:text-xs px-3 py-1'
          }`}
          style={{ color: safeColor === '#0F172A' ? '#0F172A' : safeColor }}
        >
          Explore Job
        </span>
      </div>
    </div>
  );
}
