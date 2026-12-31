const net = require('net');
const { Resvg } = require('@resvg/resvg-js');
const { detectRasterImage, uploadBufferToStorage } = require('../lib/storage');

const ATS_SKIP_HOSTS = [
  'smartrecruiters.com',
  'greenhouse.io',
  'lever.co',
  'workday.com',
  'myworkdayjobs.com',
  'ashbyhq.com',
  'breezy.hr',
  'recruitee.com',
  'linkedin.com',
  'naukri.com',
  'indeed.com',
];

function isBlockedHost(hostname) {
  const lower = String(hostname || '').toLowerCase();
  if (!lower || lower === 'localhost' || lower.endsWith('.local') || lower.endsWith('.internal')) {
    return true;
  }
  const ipType = net.isIP(lower);
  if (ipType === 4) {
    const p = lower.split('.').map(Number);
    if (p[0] === 10 || p[0] === 127 || p[0] === 0) return true;
    if (p[0] === 169 && p[1] === 254) return true;
    if (p[0] === 172 && p[1] >= 16 && p[1] <= 31) return true;
    if (p[0] === 192 && p[1] === 168) return true;
  }
  if (ipType === 6 && (lower === '::1' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80'))) {
    return true;
  }
  return false;
}

function normalizeSiteUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || isBlockedHost(parsed.hostname)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function extractLogoUrls(html, baseUrl) {
  const urls = [];
  const seen = new Set();
  const add = (raw) => {
    if (!raw || raw.startsWith('data:')) return;
    try {
      const abs = new URL(raw, baseUrl).href;
      if (!seen.has(abs)) {
        seen.add(abs);
        urls.push(abs);
      }
    } catch {}
  };

  for (const m of html.matchAll(/<img[^>]+>/gi)) {
    const tag = m[0];
    if (/\b(?:logo|brand)\b/i.test(tag)) {
      const src = tag.match(/\bsrc=["']([^"']+)["']/i)?.[1];
      if (src) add(src);
    }
  }
  for (const m of html.matchAll(/<link[^>]+rel=["'][^"']*(?:apple-touch-icon|icon)[^"']*["'][^>]*>/gi)) {
    const href = m[0].match(/\bhref=["']([^"']+)["']/i)?.[1];
    if (href) add(href);
  }
  add('/favicon.png');
  return urls;
}

async function normalizeToPngOrRaster(buffer, contentType) {
  const detected = detectRasterImage(buffer);
  if (detected) {
    return { buffer, mime: detected.mime, ext: detected.ext };
  }
  const ct = String(contentType || '').toLowerCase();
  if (ct.includes('svg') || buffer.toString('utf8', 0, 256).includes('<svg')) {
    const svgText = buffer.toString('utf8');
    if (svgText.includes('<svg') && !/<script/i.test(svgText)) {
      const resvg = new Resvg(svgText, { fitTo: { mode: 'width', value: 420 } });
      const pngBuffer = Buffer.from(resvg.render().asPng());
      return { buffer: pngBuffer, mime: 'image/png', ext: '.png' };
    }
  }
  return null;
}

/**
 * Automatically resolves an official company logo from the company's website (when no logo was uploaded)
 * and stores it in Neon Object Storage so CompanyAvatar and Job Banners use the exact same asset.
 */
async function resolveAndStoreCompanyLogo({ website, applyUrl, companyName }) {
  let target = normalizeSiteUrl(website);
  if (!target && applyUrl) {
    const parsedApply = normalizeSiteUrl(applyUrl);
    if (parsedApply && !ATS_SKIP_HOSTS.some((h) => parsedApply.hostname.toLowerCase().endsWith(h))) {
      target = new URL(parsedApply.origin);
    }
  }
  if (!target) return '';

  try {
    const pageRes = await fetch(target.origin, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; LaunchdeskBot/1.0)' },
      signal: AbortSignal.timeout(3500),
      redirect: 'follow',
    });
    if (!pageRes.ok) return '';
    const html = await pageRes.text();
    const candidates = extractLogoUrls(html, pageRes.url || target.origin);

    for (const candidateUrl of candidates.slice(0, 5)) {
      try {
        const parsedCand = new URL(candidateUrl);
        if (isBlockedHost(parsedCand.hostname)) continue;

        const imgRes = await fetch(candidateUrl, {
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; LaunchdeskBot/1.0)' },
          signal: AbortSignal.timeout(3000),
        });
        if (!imgRes.ok) continue;

        const ct = imgRes.headers.get('content-type') || '';
        const arr = await imgRes.arrayBuffer();
        if (arr.byteLength < 250 || arr.byteLength > 2 * 1024 * 1024) continue;

        const normalized = await normalizeToPngOrRaster(Buffer.from(arr), ct);
        if (!normalized) continue;

        const uploaded = await uploadBufferToStorage({
          buffer: normalized.buffer,
          prefix: 'logos',
          nameSlug: companyName || parsedCand.hostname,
          mime: normalized.mime,
          ext: normalized.ext,
        });
        return uploaded.url;
      } catch {
        // try next candidate
      }
    }
  } catch {
    return '';
  }
  return '';
}

module.exports = {
  resolveAndStoreCompanyLogo,
};
