export function LaunchdeskLogo({ size = 32, inverted = false, showWordmark = true, siteName = 'Launchdesk', logoUrl = '' }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      {logoUrl ? (
        <img
          src={logoUrl}
          alt=""
          style={{ width: size, height: size }}
          className="rounded-lg object-cover border border-[#E2E8F0] bg-white shrink-0"
        />
      ) : (
        <svg
          width={size}
          height={size}
          viewBox="0 0 40 40"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect
            width="40"
            height="40"
            rx="10"
            fill={inverted ? '#FFFFFF' : '#4F46E5'}
          />
          {/* L (desk) mark */}
          <path
            d="M12.5 11.5V27.5H28.5"
            stroke={inverted ? '#4F46E5' : '#FFFFFF'}
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Upward launch arrow (growth, momentum, next step) */}
          <path
            d="M17.5 22.5L27 13M27 13H20.5M27 13V19.5"
            stroke="#10B981"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {showWordmark && (
        <span className="inline-flex flex-col leading-none">
          <span className="font-bold tracking-tight text-xl leading-none">
            {siteName === 'Launchdesk' ? (
              <>
                <span className={inverted ? 'text-white' : 'text-[#0F172A]'}>Launch</span>
                <span className={inverted ? 'text-indigo-200' : 'text-[#4F46E5]'}>desk</span>
              </>
            ) : (
              <span className={inverted ? 'text-white' : 'text-[#0F172A]'}>{siteName}</span>
            )}
          </span>
          <span className="flex items-center gap-2 mt-1">
            <span
              aria-hidden="true"
              className={`h-px flex-1 ${inverted ? 'bg-white/25' : 'bg-[#E2E8F0]'}`}
            />
            <span
              className={`text-[10px] font-medium tracking-[0.26em] lowercase leading-none ${
                inverted ? 'text-[#6EE7B7]' : 'text-[#059669]'
              }`}
            >
              jobs
            </span>
          </span>
        </span>
      )}
    </span>
  );
}
