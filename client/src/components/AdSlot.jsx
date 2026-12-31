import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { ADSENSE_CONFIG, ensureAdSenseScript, isAdSenseLive } from '../lib/adsense';

/**
 * Minimal, policy-compliant responsive Google AdSense placement.
 * Renders nothing unless ADSENSE_ENABLED=true, valid ADSENSE_PUBLISHER_ID and slotId
 * are configured, and the active route is a permitted public content page.
 */
export function AdSlot({
  slotId,
  format = 'auto',
  minHeight = 100,
  disabled = false,
  className = '',
}) {
  const { pathname } = useLocation();
  const pushedRef = useRef(false);

  const isDisallowedRoute =
    pathname.startsWith('/admin') || pathname === '/404' || pathname === '/report-job';
  const cleanSlotId = String(slotId || '').trim();
  const canRender = isAdSenseLive() && Boolean(cleanSlotId) && !disabled && !isDisallowedRoute;

  useEffect(() => {
    if (!canRender || pushedRef.current) return;
    ensureAdSenseScript();
    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
      pushedRef.current = true;
    } catch {
      // Ignore ad-blocker or deferred script initialization errors
    }
  }, [canRender]);

  if (!canRender) {
    return null;
  }

  return (
    <aside
      aria-label="Advertisement"
      className={`rounded-2xl border border-[#E2E8F0] bg-white px-4 py-3 text-center overflow-hidden ${className}`}
      style={{ minHeight: `${minHeight}px` }}
    >
      <p className="text-[11px] font-medium uppercase tracking-wider text-[#64748B] mb-2">
        Advertisement
      </p>
      <ins
        className="adsbygoogle block"
        style={{ display: 'block', minHeight: `${Math.max(60, minHeight - 28)}px` }}
        data-ad-client={ADSENSE_CONFIG.publisherId}
        data-ad-slot={cleanSlotId}
        data-ad-format={format}
        data-full-width-responsive="true"
      />
    </aside>
  );
}
