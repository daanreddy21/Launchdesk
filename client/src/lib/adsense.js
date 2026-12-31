const PUBLISHER_ID_RE = /^(?:ca-)?(pub-\d{16})$/;

function normalizePublisherId(raw) {
  const val = String(raw || '').trim();
  const match = val.match(PUBLISHER_ID_RE);
  return match ? `ca-${match[1]}` : '';
}

const rawEnabled =
  import.meta.env.ADSENSE_ENABLED ?? import.meta.env.VITE_ADSENSE_ENABLED ?? 'false';
const rawPublisherId =
  import.meta.env.ADSENSE_PUBLISHER_ID ?? import.meta.env.VITE_ADSENSE_PUBLISHER_ID ?? '';

export const ADSENSE_CONFIG = {
  enabled: String(rawEnabled).trim().toLowerCase() === 'true',
  publisherId: normalizePublisherId(rawPublisherId),
  feedSlotId: String(
    import.meta.env.ADSENSE_SLOT_FEED ?? import.meta.env.VITE_ADSENSE_SLOT_FEED ?? ''
  ).trim(),
  detailSlotId: String(
    import.meta.env.ADSENSE_SLOT_DETAIL ?? import.meta.env.VITE_ADSENSE_SLOT_DETAIL ?? ''
  ).trim(),
};

export function isAdSenseLive() {
  return Boolean(ADSENSE_CONFIG.enabled && ADSENSE_CONFIG.publisherId);
}

/**
 * Ensures Google AdSense site-verification meta tag is present in <head> whenever
 * ADSENSE_PUBLISHER_ID is configured, even while ADSENSE_ENABLED remains false.
 */
export function syncAdSenseVerificationMeta() {
  if (typeof document === 'undefined') return;
  const existing = document.querySelector('meta[name="google-adsense-account"]');
  if (!ADSENSE_CONFIG.publisherId) {
    if (existing) existing.remove();
    return;
  }
  if (!existing) {
    const meta = document.createElement('meta');
    meta.setAttribute('name', 'google-adsense-account');
    meta.setAttribute('content', ADSENSE_CONFIG.publisherId);
    document.head.appendChild(meta);
  } else {
    existing.setAttribute('content', ADSENSE_CONFIG.publisherId);
  }
}

let scriptRequested = false;

/**
 * Loads Google AdSense library only when live advertising is explicitly enabled
 * and a valid publisher ID is present. Never runs while ADSENSE_ENABLED=false.
 */
export function ensureAdSenseScript() {
  if (typeof document === 'undefined' || !isAdSenseLive() || scriptRequested) {
    return;
  }
  const existing = document.querySelector('script[data-launchdesk-adsense="true"]');
  if (existing) {
    scriptRequested = true;
    return;
  }
  scriptRequested = true;
  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.dataset.launchdeskAdsense = 'true';
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
    ADSENSE_CONFIG.publisherId
  )}`;
  document.head.appendChild(script);
}
