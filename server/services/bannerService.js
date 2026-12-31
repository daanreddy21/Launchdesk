const fs = require('fs');
const path = require('path');
const net = require('net');
const satori = require('satori').default;
const { Resvg } = require('@resvg/resvg-js');
const {
  detectRasterImage,
  getObjectBufferFromStorage,
  uploadBufferToStorage,
} = require('../lib/storage');

const BANNER_WIDTH = 1200;
const BANNER_HEIGHT = 630;

const BANNER_TEMPLATES = [
  {
    id: 'split-indigo',
    name: 'Diagonal Split',
    description: 'Clean white hero with angled accent panel & Explore Job CTA',
  },
  {
    id: 'editorial-dark',
    name: 'Midnight Focus',
    description: 'Deep navy canvas with concentric launch rings & bold CTA',
  },
  {
    id: 'modern-card',
    name: 'Clean Horizon',
    description: 'Crisp bordered showcase card on soft Paper background',
  },
];

const BANNER_COLORS = [
  { id: 'indigo', label: 'Launch Indigo', hex: '#4F46E5' },
  { id: 'royal', label: 'Deep Blue', hex: '#1D4ED8' },
  { id: 'mint', label: 'Emerald Mint', hex: '#059669' },
  { id: 'violet', label: 'Royal Violet', hex: '#7C3AED' },
  { id: 'amber', label: 'Warm Amber', hex: '#D97706' },
  { id: 'slate', label: 'Desk Ink', hex: '#0F172A' },
];

const TEMPLATE_IDS = new Set(BANNER_TEMPLATES.map((t) => t.id));
const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

let cachedFonts = null;

function loadFonts() {
  if (cachedFonts) return cachedFonts;
  const fontsDir = path.resolve(__dirname, '../assets/fonts');
  cachedFonts = [
    { name: 'Inter', data: fs.readFileSync(path.join(fontsDir, 'Inter-400.ttf')), weight: 400, style: 'normal' },
    { name: 'Inter', data: fs.readFileSync(path.join(fontsDir, 'Inter-600.ttf')), weight: 600, style: 'normal' },
    { name: 'Inter', data: fs.readFileSync(path.join(fontsDir, 'Inter-700.ttf')), weight: 700, style: 'normal' },
    { name: 'Inter', data: fs.readFileSync(path.join(fontsDir, 'Inter-800.ttf')), weight: 800, style: 'normal' },
  ];
  return cachedFonts;
}

function normalizeBannerTemplate(raw) {
  const clean = String(raw || '').trim();
  return TEMPLATE_IDS.has(clean) ? clean : 'split-indigo';
}

function normalizeBannerColor(raw) {
  const clean = String(raw || '').trim();
  return HEX_COLOR_RE.test(clean) ? clean.toUpperCase() : '#4F46E5';
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex({ r, g, b }) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${[clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function mixColors(hexA, hexB, ratioA) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const ratioB = 1 - ratioA;
  return rgbToHex({
    r: a.r * ratioA + b.r * ratioB,
    g: a.g * ratioA + b.g * ratioB,
    b: a.b * ratioA + b.b * ratioB,
  });
}

function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function derivePalette(rawHex) {
  const base = normalizeBannerColor(rawHex);
  const lum = relativeLuminance(base);
  return {
    base,
    dark: mixColors(base, '#0B1120', 0.55),
    lightTint: mixColors(base, '#FFFFFF', 0.12),
    softBorder: mixColors(base, '#FFFFFF', 0.3),
    brightHighlight: lum < 0.15 ? '#34D399' : mixColors(base, '#FFFFFF', 0.65),
    onAccent: lum > 0.48 ? '#0F172A' : '#FFFFFF',
  };
}

function fitText(raw, maxChars, fallback = '') {
  const normalized = String(raw || '').replace(/\s+/g, ' ').trim();
  if (!normalized) return fallback;
  if (normalized.length <= maxChars) return normalized;
  return `${normalized.slice(0, maxChars - 1).trim()}…`;
}

function getTitleSizing(title, { compact = false } = {}) {
  const clean = fitText(title, 96, 'Software Opening');
  const len = clean.length;
  let fontSize = compact ? 40 : 44;
  if (len > 26) fontSize = compact ? 35 : 38;
  if (len > 44) fontSize = compact ? 30 : 33;
  if (len > 68) fontSize = compact ? 26 : 28;
  return { text: clean, fontSize };
}

function getCompanySizing(companyName) {
  const clean = fitText(companyName, 54, 'Company');
  const len = clean.length;
  let fontSize = 30;
  if (len > 18) fontSize = 25;
  if (len > 30) fontSize = 21;
  if (len > 42) fontSize = 18;
  return { text: clean, fontSize };
}

function getCompanyInitials(companyName) {
  const words = String(companyName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'LD';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function isBlockedPrivateHost(hostname) {
  const lower = String(hostname || '').toLowerCase();
  if (!lower || lower === 'localhost' || lower.endsWith('.local') || lower.endsWith('.internal')) {
    return true;
  }
  const ipType = net.isIP(lower);
  if (ipType === 4) {
    const parts = lower.split('.').map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
  }
  if (ipType === 6 && (lower === '::1' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80'))) {
    return true;
  }
  return false;
}

function toSatoriSafeImageDataUri(buffer, contentType = '') {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return null;
  const detected = detectRasterImage(buffer);
  if (detected && (detected.mime === 'image/png' || detected.mime === 'image/jpeg' || detected.mime === 'image/gif')) {
    return `data:${detected.mime};base64,${buffer.toString('base64')}`;
  }
  // Safe SVG rasterization (Satori renders SVG data URIs only when clean SVG markup, strip scripts)
  const ctLower = String(contentType || '').toLowerCase();
  if (ctLower.includes('svg')) {
    const text = buffer.toString('utf8');
    if (text.includes('<svg') && !/<script/i.test(text)) {
      return `data:image/svg+xml;base64,${buffer.toString('base64')}`;
    }
  }
  return null;
}

/**
 * Fetches or reads a company logo into a Satori-compatible data URI, returning null cleanly on fallback.
 */
async function resolveCompanyLogoDataUri(rawUrl) {
  const candidate = String(rawUrl || '').trim();
  if (!candidate) return null;

  try {
    if (candidate.startsWith('data:image/')) {
      const m = candidate.match(/^data:(image\/(?:png|jpeg|jpg|gif|svg\+xml));base64,([A-Za-z0-9+/=]+)$/i);
      if (!m) return null;
      const buf = Buffer.from(m[2], 'base64');
      return toSatoriSafeImageDataUri(buf, m[1]);
    }

    // Internal storage proxy path `/api/upload/object/logos/...`
    if (candidate.startsWith('/api/upload/object/')) {
      const key = candidate.replace(/^\/api\/upload\/object\//, '');
      const obj = await getObjectBufferFromStorage(key);
      if (!obj) return null;
      return toSatoriSafeImageDataUri(obj.buffer, obj.contentType);
    }

    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (isBlockedPrivateHost(parsed.hostname)) return null;

    const res = await fetch(candidate, {
      headers: { 'User-Agent': 'Launchdesk-Banner-Generator/1.0' },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;

    const ct = res.headers.get('content-type') || '';
    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength > 2 * 1024 * 1024) return null;

    return toSatoriSafeImageDataUri(Buffer.from(arrayBuf), ct);
  } catch {
    return null;
  }
}

function el(type, props = {}, ...children) {
  const flat = children.flat().filter((c) => c !== null && c !== undefined && c !== false);
  return {
    type,
    props: {
      ...props,
      children: flat.length === 0 ? undefined : flat.length === 1 ? flat[0] : flat,
    },
  };
}

function launchdeskLogoSvg(size = 24, strokeColor = '#FFFFFF') {
  return el(
    'svg',
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
    },
    el('path', {
      d: 'M7 17L17 7M8 7h9v9',
      stroke: strokeColor,
      strokeWidth: 2.8,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    })
  );
}

function companyIdentityBlock({ logoDataUri, companyName, palette, darkSurface = false }) {
  const { text: safeName, fontSize } = getCompanySizing(companyName);
  const initials = getCompanyInitials(safeName);

  const emblem = logoDataUri
    ? el(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 72,
            height: 72,
            borderRadius: 16,
            backgroundColor: '#FFFFFF',
            border: `2px solid ${darkSurface ? 'rgba(255,255,255,0.22)' : '#E2E8F0'}`,
            padding: 8,
            flexShrink: 0,
          },
        },
        el('img', {
          src: logoDataUri,
          width: 56,
          height: 56,
          style: { width: '100%', height: '100%', objectFit: 'contain' },
        })
      )
    : el(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 68,
            height: 68,
            borderRadius: 16,
            backgroundColor: darkSurface ? palette.base : palette.lightTint,
            border: `2px solid ${darkSurface ? palette.brightHighlight : palette.softBorder}`,
            color: darkSurface ? palette.onAccent : palette.base,
            fontSize: 24,
            fontWeight: 800,
            flexShrink: 0,
          },
        },
        initials
      );

  return el(
    'div',
    {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 18,
        maxWidth: 660,
      },
    },
    emblem,
    el(
      'div',
      {
        style: {
          display: 'flex',
          flexDirection: 'column',
          maxWidth: 540,
          overflow: 'hidden',
        },
      },
      el(
        'div',
        {
          style: {
            display: 'flex',
            fontSize,
            fontWeight: 800,
            color: darkSurface ? '#F8FAFC' : '#0F172A',
            lineHeight: 1.15,
            wordBreak: 'break-word',
          },
        },
        safeName
      )
    )
  );
}

function buildSplitIndigoTree({ title, companyName, experienceLevel, location, jobType, logoDataUri, palette }) {
  const { text: safeTitle, fontSize: titleSize } = getTitleSizing(title);
  const expLabel = fitText(experienceLevel || 'Open Experience', 24);
  const locLabel = fitText(location || 'India', 30);
  const typeLabel = fitText(jobType || 'Full-time', 18);

  return el(
    'div',
    {
      style: {
        position: 'relative',
        width: BANNER_WIDTH,
        height: BANNER_HEIGHT,
        display: 'flex',
        backgroundColor: '#FFFFFF',
        fontFamily: 'Inter',
        overflow: 'hidden',
      },
    },
    // Angled right background polygon SVG (100% deterministic in Satori + Resvg)
    el(
      'svg',
      {
        width: BANNER_WIDTH,
        height: BANNER_HEIGHT,
        viewBox: `0 0 ${BANNER_WIDTH} ${BANNER_HEIGHT}`,
        style: { position: 'absolute', top: 0, left: 0 },
      },
      el(
        'defs',
        {},
        el(
          'linearGradient',
          { id: 'splitPanelGrad', x1: '0', y1: '0', x2: '1', y2: '1' },
          el('stop', { offset: '0%', stopColor: palette.base }),
          el('stop', { offset: '100%', stopColor: palette.dark })
        )
      ),
      el('polygon', { points: '800,0 1200,0 1200,630 720,630', fill: 'url(#splitPanelGrad)' }),
      el('circle', { cx: '1135', cy: '75', r: '155', fill: '#FFFFFF', fillOpacity: '0.07' })
    ),

    // Left main column (outer bounds 755x630; inner wrapper uses margin so boxSizing never shifts height)
    el(
      'div',
      {
        style: {
          position: 'relative',
          width: 755,
          height: BANNER_HEIGHT,
          display: 'flex',
        },
      },
      el(
        'div',
        {
          style: {
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            marginTop: 38,
            marginBottom: 36,
            marginLeft: 54,
            marginRight: 44,
          },
        },
        // Header: Launchdesk brand
        el(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
          el(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: 12 } },
            el(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  backgroundColor: palette.base,
                },
              },
              launchdeskLogoSvg(20, palette.onAccent)
            ),
            el(
              'div',
              { style: { display: 'flex', fontSize: 30, fontWeight: 800, color: palette.base, letterSpacing: '-0.02em' } },
              'Launchdesk'
            )
          ),
          el('div', { style: { display: 'flex', fontSize: 16, fontWeight: 500, color: '#475569' } }, 'Every opening, one desk.')
        ),

        // Middle: Badge + Company + Job Title
        el(
          'div',
          { style: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 16 } },
          el(
            'div',
            {
              style: {
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                backgroundColor: palette.lightTint,
                border: `1.5px solid ${palette.softBorder}`,
                color: palette.base,
                fontSize: 15,
                fontWeight: 800,
                padding: '7px 16px',
                borderRadius: 999,
              },
            },
            `${typeLabel.toUpperCase()} · ${expLabel.toUpperCase()}`
          ),
          companyIdentityBlock({ logoDataUri, companyName, palette, darkSurface: false }),
          el(
            'div',
            {
              style: {
                display: 'flex',
                maxWidth: 650,
                fontSize: titleSize,
                fontWeight: 800,
                color: '#0F172A',
                lineHeight: 1.12,
                letterSpacing: '-0.02em',
                wordBreak: 'break-word',
                overflow: 'hidden',
              },
            },
            safeTitle
          )
        ),

        // Footer
        el(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              fontSize: 16,
              fontWeight: 700,
              color: '#64748B',
            },
          },
          `LAUNCHDESK JOBS · ${locLabel.toUpperCase()}`
        )
      )
    ),

    // Right accent panel content
    el(
      'div',
      {
        style: {
          position: 'relative',
          width: 445,
          height: BANNER_HEIGHT,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 24,
        },
      },
      el(
        'div',
        {
          style: {
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 22,
            marginLeft: 32,
          },
        },
        el(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 132,
              height: 132,
              borderRadius: 26,
              backgroundColor: 'rgba(255, 255, 255, 0.16)',
              border: '2px solid rgba(255, 255, 255, 0.28)',
            },
          },
          launchdeskLogoSvg(62, '#FFFFFF')
        ),
        el(
          'div',
          { style: { display: 'flex', fontSize: 28, fontWeight: 800, color: '#FFFFFF', textAlign: 'center' } },
          'Start your career'
        ),
        el(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              backgroundColor: '#FFFFFF',
              color: palette.base === '#0F172A' ? '#0F172A' : palette.base,
              fontSize: 24,
              fontWeight: 800,
              padding: '15px 30px',
              borderRadius: 14,
            },
          },
          'Explore Job'
        )
      )
    )
  );
}

function buildEditorialDarkTree({ title, companyName, experienceLevel, location, jobType, logoDataUri, palette }) {
  const { text: safeTitle, fontSize: titleSize } = getTitleSizing(title);
  const expLabel = fitText(experienceLevel || 'Open Experience', 24);
  const locLabel = fitText(location || 'India', 30);
  const typeLabel = fitText(jobType || 'Full-time', 18);
  const accentMint = palette.base === '#4F46E5' || palette.base === '#1D4ED8' ? '#34D399' : palette.brightHighlight;

  return el(
    'div',
    {
      style: {
        position: 'relative',
        width: BANNER_WIDTH,
        height: BANNER_HEIGHT,
        display: 'flex',
        backgroundColor: '#0B1120',
        fontFamily: 'Inter',
        overflow: 'hidden',
      },
    },
    // Concentric launch rings SVG watermark on the right
    el(
      'svg',
      {
        width: BANNER_WIDTH,
        height: BANNER_HEIGHT,
        viewBox: `0 0 ${BANNER_WIDTH} ${BANNER_HEIGHT}`,
        style: { position: 'absolute', top: 0, left: 0 },
      },
      el('circle', { cx: '975', cy: '315', r: '150', stroke: accentMint, strokeOpacity: '0.18', strokeWidth: 2, fill: 'none' }),
      el('circle', { cx: '975', cy: '315', r: '235', stroke: accentMint, strokeOpacity: '0.12', strokeWidth: 2, fill: 'none' }),
      el('circle', { cx: '975', cy: '315', r: '320', stroke: '#94A3B8', strokeOpacity: '0.09', strokeWidth: 2, fill: 'none' }),
      el('path', {
        d: 'M910 380L1035 255M935 255h100v100',
        stroke: accentMint,
        strokeWidth: 18,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        strokeOpacity: '0.88',
        fill: 'none',
      })
    ),

    // Main Left Column (outer 820x630; inner wrapper uses margin so bottom CTA is never shifted out of 630px)
    el(
      'div',
      {
        style: {
          position: 'relative',
          width: 820,
          height: BANNER_HEIGHT,
          display: 'flex',
        },
      },
      el(
        'div',
        {
          style: {
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            marginTop: 38,
            marginBottom: 38,
            marginLeft: 54,
            marginRight: 44,
          },
        },
        // Brand + badge
        el(
          'div',
          { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: 690 } },
          el(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: 12 } },
            el(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  backgroundColor: palette.base,
                },
              },
              launchdeskLogoSvg(20, palette.onAccent)
            ),
            el(
              'div',
              { style: { display: 'flex', fontSize: 28, fontWeight: 800, color: '#FFFFFF' } },
              'Launchdesk'
            )
          ),
          el(
            'div',
            {
              style: {
                display: 'flex',
                backgroundColor: 'rgba(16, 185, 129, 0.16)',
                border: `1.5px solid ${accentMint}`,
                color: accentMint,
                fontSize: 14,
                fontWeight: 700,
                padding: '6px 15px',
                borderRadius: 999,
              },
            },
            'CAREER OPPORTUNITY'
          )
        ),

        // Company + Role Title + Experience Pill
        el(
          'div',
          { style: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 16 } },
          companyIdentityBlock({ logoDataUri, companyName, palette, darkSurface: true }),
          el(
            'div',
            {
              style: {
                display: 'flex',
                maxWidth: 700,
                fontSize: titleSize,
                fontWeight: 800,
                color: '#FFFFFF',
                lineHeight: 1.12,
                letterSpacing: '-0.02em',
                wordBreak: 'break-word',
                overflow: 'hidden',
              },
            },
            safeTitle
          ),
          el(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' } },
            el(
              'div',
              {
                style: {
                  display: 'flex',
                  backgroundColor: '#1E293B',
                  color: '#E2E8F0',
                  fontSize: 17,
                  fontWeight: 600,
                  padding: '7px 16px',
                  borderRadius: 10,
                },
              },
              `Experience: ${expLabel}`
            ),
            el(
              'div',
              {
                style: {
                  display: 'flex',
                  backgroundColor: '#1E293B',
                  color: '#CBD5E1',
                  fontSize: 17,
                  fontWeight: 600,
                  padding: '7px 16px',
                  borderRadius: 10,
                },
              },
              `${typeLabel} · ${locLabel}`
            )
          )
        ),

        // Bottom CTA row
        el(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: 18 } },
          el(
            'div',
            {
              style: {
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                backgroundColor: accentMint,
                color: '#0B1120',
                fontSize: 20,
                fontWeight: 800,
                padding: '12px 26px',
                borderRadius: 12,
              },
            },
            'View Opening'
          ),
          el(
            'div',
            { style: { display: 'flex', fontSize: 16, fontWeight: 500, color: '#94A3B8' } },
            'Every opening, one desk.'
          )
        )
      )
    )
  );
}

function buildModernCardTree({ title, companyName, experienceLevel, location, jobType, logoDataUri, palette }) {
  const { text: safeTitle, fontSize: titleSize } = getTitleSizing(title, { compact: true });
  const expLabel = fitText(experienceLevel || 'Open Experience', 24);
  const locLabel = fitText(location || 'India', 30);
  const typeLabel = fitText(jobType || 'Full-time', 18);

  return el(
    'div',
    {
      style: {
        width: BANNER_WIDTH,
        height: BANNER_HEIGHT,
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#F1F5F9',
        fontFamily: 'Inter',
        padding: 36,
      },
    },
    el(
      'div',
      {
        style: {
          width: BANNER_WIDTH - 72,
          height: BANNER_HEIGHT - 72,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#FFFFFF',
          borderRadius: 24,
          border: '2px solid #E2E8F0',
          overflow: 'hidden',
        },
      },
      // Top accent bar
      el('div', { style: { width: '100%', height: 10, backgroundColor: palette.base, display: 'flex' } }),

      // Card body
      el(
        'div',
        {
          style: {
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '34px 48px 34px 48px',
          },
        },
        // Header row
        el(
          'div',
          { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' } },
          el(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: 10 } },
            el(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 36,
                  height: 36,
                  borderRadius: 9,
                  backgroundColor: palette.base,
                },
              },
              launchdeskLogoSvg(18, palette.onAccent)
            ),
            el(
              'div',
              { style: { display: 'flex', fontSize: 24, fontWeight: 800, color: '#0F172A' } },
              'Launchdesk'
            ),
            el(
              'div',
              { style: { display: 'flex', fontSize: 18, fontWeight: 700, color: palette.base } },
              'jobs'
            )
          ),
          el(
            'div',
            {
              style: {
                display: 'flex',
                backgroundColor: palette.lightTint,
                border: `1.5px solid ${palette.softBorder}`,
                color: palette.base,
                fontSize: 16,
                fontWeight: 700,
                padding: '7px 18px',
                borderRadius: 999,
              },
            },
            `Experience: ${expLabel}`
          )
        ),

        // Center content: Company + Job Title
        el(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: 20, alignItems: 'flex-start' } },
          companyIdentityBlock({ logoDataUri, companyName, palette, darkSurface: false }),
          el(
            'div',
            {
              style: {
                display: 'flex',
                maxWidth: 1020,
                fontSize: titleSize,
                fontWeight: 800,
                color: '#0F172A',
                lineHeight: 1.15,
                letterSpacing: '-0.02em',
                wordBreak: 'break-word',
                overflow: 'hidden',
              },
            },
            safeTitle
          )
        ),

        // Bottom row
        el(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: 20,
              borderTop: '2px solid #F1F5F9',
              width: '100%',
            },
          },
          el(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: 14 } },
            el(
              'div',
              {
                style: {
                  display: 'flex',
                  backgroundColor: '#F8FAFC',
                  border: '1.5px solid #E2E8F0',
                  color: '#334155',
                  fontSize: 17,
                  fontWeight: 700,
                  padding: '8px 16px',
                  borderRadius: 10,
                },
              },
              typeLabel
            ),
            el(
              'div',
              { style: { display: 'flex', fontSize: 18, fontWeight: 600, color: '#475569' } },
              locLabel
            )
          ),
          el(
            'div',
            {
              style: {
                display: 'flex',
                alignItems: 'center',
                backgroundColor: palette.base,
                color: palette.onAccent,
                fontSize: 20,
                fontWeight: 800,
                padding: '12px 26px',
                borderRadius: 12,
              },
            },
            'Apply Now'
          )
        )
      )
    )
  );
}

/**
 * Generates a 1200x630 PNG job banner buffer using Satori and Resvg.
 */
async function generateJobBannerPng({
  title,
  companyName,
  companyLogoUrl,
  experienceLevel,
  location,
  jobType,
  template,
  color,
}) {
  const safeTemplate = normalizeBannerTemplate(template);
  const safeColor = normalizeBannerColor(color);
  const palette = derivePalette(safeColor);
  const logoDataUri = await resolveCompanyLogoDataUri(companyLogoUrl);

  const props = {
    title,
    companyName,
    experienceLevel,
    location,
    jobType,
    logoDataUri,
    palette,
  };

  let vdom;
  if (safeTemplate === 'editorial-dark') {
    vdom = buildEditorialDarkTree(props);
  } else if (safeTemplate === 'modern-card') {
    vdom = buildModernCardTree(props);
  } else {
    vdom = buildSplitIndigoTree(props);
  }

  const svg = await satori(vdom, {
    width: BANNER_WIDTH,
    height: BANNER_HEIGHT,
    fonts: loadFonts(),
  });

  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: BANNER_WIDTH },
  });
  const pngBuffer = resvg.render().asPng();

  return {
    buffer: Buffer.from(pngBuffer),
    width: BANNER_WIDTH,
    height: BANNER_HEIGHT,
    template: safeTemplate,
    color: safeColor,
    usedFallbackLogo: !logoDataUri,
  };
}

/**
 * Generates a 1200x630 PNG job banner and uploads it to Neon Object Storage.
 */
async function generateAndStoreJobBanner(options) {
  const rendered = await generateJobBannerPng(options);
  const slug = `${options.companyName || 'company'}-${options.title || 'role'}`;
  const uploaded = await uploadBufferToStorage({
    buffer: rendered.buffer,
    prefix: 'banners',
    nameSlug: slug,
    mime: 'image/png',
    ext: '.png',
  });

  return {
    ...uploaded,
    width: rendered.width,
    height: rendered.height,
    template: rendered.template,
    color: rendered.color,
    usedFallbackLogo: rendered.usedFallbackLogo,
  };
}

module.exports = {
  BANNER_WIDTH,
  BANNER_HEIGHT,
  BANNER_TEMPLATES,
  BANNER_COLORS,
  normalizeBannerTemplate,
  normalizeBannerColor,
  generateJobBannerPng,
  generateAndStoreJobBanner,
};
