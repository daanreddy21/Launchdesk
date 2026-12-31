import { useEffect } from 'react';
import { stripMarkdown } from './format';

const JSONLD_SCRIPT_ID = 'launchdesk-job-jsonld';

const EMPLOYMENT_TYPE_MAP = {
  'Full-time': 'FULL_TIME',
  'Part-time': 'PART_TIME',
  Contract: 'CONTRACTOR',
  Internship: 'INTERN',
};

export function getCanonicalOrigin() {
  const configured = (import.meta.env.VITE_SITE_URL || '').trim().replace(/\/+$/, '');
  if (configured) return configured;
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }
  return '';
}

function upsertMetaAttr(attrName, attrValue, content) {
  if (typeof document === 'undefined') return;
  let el = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!content) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertMetaTag(name, content) {
  upsertMetaAttr('name', name, content);
}

function upsertOgTag(property, content) {
  upsertMetaAttr('property', property, content);
}

function upsertCanonicalLink(href) {
  if (typeof document === 'undefined') return;
  let link = document.querySelector('link[rel="canonical"]');
  if (!href) {
    if (link) link.remove();
    return;
  }
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function setJsonLdScript(data) {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById(JSONLD_SCRIPT_ID);
  if (!data) {
    if (existing) existing.remove();
    return;
  }
  const script = existing || document.createElement('script');
  script.id = JSONLD_SCRIPT_ID;
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(data);
  if (!existing) {
    document.head.appendChild(script);
  }
}

export function truncateMetaDescription(text, maxLen = 158) {
  const clean = String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return '';
  if (clean.length <= maxLen) return clean;
  const clipped = clean.slice(0, maxLen - 1);
  const lastSpace = clipped.lastIndexOf(' ');
  return `${(lastSpace > 80 ? clipped.slice(0, lastSpace) : clipped).trim()}…`;
}

function isSafeHttpUrl(raw) {
  const val = String(raw || '').trim();
  if (!val) return false;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function buildJobPostingJsonLd(job, canonicalUrl) {
  if (!job || job.status !== 'Live' || job.is_expired) {
    return null;
  }

  const sections = [
    stripMarkdown(job.description),
    job.responsibilities ? `Responsibilities:\n${stripMarkdown(job.responsibilities)}` : '',
    job.requirements ? `Requirements:\n${stripMarkdown(job.requirements)}` : '',
    job.eligibility ? `Eligibility:\n${stripMarkdown(job.eligibility)}` : '',
    job.benefits ? `Benefits: ${job.benefits}` : '',
  ].filter(Boolean);

  const hiringOrg = {
    '@type': 'Organization',
    name: job.company_name,
  };
  if (isSafeHttpUrl(job.company_website)) {
    hiringOrg.sameAs = job.company_website.trim();
  }
  if (isSafeHttpUrl(job.company_logo_url)) {
    hiringOrg.logo = job.company_logo_url.trim();
  }

  const jsonLd = {
    '@context': 'https://schema.org/',
    '@type': 'JobPosting',
    title: job.title,
    description: sections.join('\n\n') || `${job.title} at ${job.company_name}`,
    identifier: {
      '@type': 'PropertyValue',
      name: job.company_name,
      value: String(job.id),
    },
    datePosted: new Date(job.created_at).toISOString().slice(0, 10),
    employmentType: EMPLOYMENT_TYPE_MAP[job.job_type] || 'OTHER',
    hiringOrganization: hiringOrg,
    url: canonicalUrl,
    directApply: false,
  };

  if (job.deadline) {
    jsonLd.validThrough = new Date(job.deadline).toISOString().slice(0, 10);
  }

  const rawLocation = String(job.location || '').trim();
  if (job.work_mode === 'Remote' || rawLocation.toLowerCase() === 'remote') {
    jsonLd.jobLocationType = 'TELECOMMUTE';
  }

  if (rawLocation && rawLocation.toLowerCase() !== 'remote') {
    const parts = rawLocation
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    const address = { '@type': 'PostalAddress', addressLocality: parts[0] };
    if (parts.length >= 2) {
      address.addressCountry = parts[parts.length - 1];
    }
    jsonLd.jobLocation = {
      '@type': 'Place',
      address,
    };
  }

  if (job.salary_verified && (Number(job.salary_min) > 0 || Number(job.salary_max) > 0)) {
    const isMonthly = /\/mo|month/i.test(String(job.salary_display || ''));
    const valueObj = {
      '@type': 'QuantitativeValue',
      unitText: isMonthly ? 'MONTH' : 'YEAR',
    };
    if (Number(job.salary_min) > 0) valueObj.minValue = Number(job.salary_min);
    if (Number(job.salary_max) > 0) valueObj.maxValue = Number(job.salary_max);
    jsonLd.baseSalary = {
      '@type': 'MonetaryAmount',
      currency: 'INR',
      value: valueObj,
    };
  }

  if (Array.isArray(job.skills) && job.skills.length > 0) {
    jsonLd.skills = job.skills.join(', ');
  }

  const qualParts = [job.education, job.experience_level].filter(Boolean);
  if (qualParts.length > 0) {
    jsonLd.qualifications = qualParts.join(' · ');
  }

  if (isSafeHttpUrl(job.image_url)) {
    jsonLd.image = job.image_url.trim();
  }

  return jsonLd;
}

/**
 * Sets document title, meta description, Open Graph/Twitter sharing tags, robots directive, and canonical link.
 * Passing `noindex = true` emits `noindex, nofollow` and removes any canonical URL.
 * Passing `noindex = 'follow'` emits `noindex, follow` (for closed/expired listings).
 */
export function usePageMeta({
  title,
  description,
  canonicalPath,
  noindex = false,
  image = '',
  imageAlt = '',
  ogType = 'website',
}) {
  useEffect(() => {
    const cleanDescription = description !== undefined ? truncateMetaDescription(description) : '';
    const origin = getCanonicalOrigin();
    const normalizedPath = canonicalPath
      ? canonicalPath.startsWith('/')
        ? canonicalPath
        : `/${canonicalPath}`
      : '';
    const canonicalHref = normalizedPath ? (origin ? `${origin}${normalizedPath}` : normalizedPath) : '';

    if (title) {
      document.title = title;
      upsertOgTag('og:title', title);
      upsertMetaTag('twitter:title', title);
    }

    if (description !== undefined) {
      upsertMetaTag('description', cleanDescription);
      upsertOgTag('og:description', cleanDescription);
      upsertMetaTag('twitter:description', cleanDescription);
    }

    upsertOgTag('og:site_name', 'Launchdesk');
    upsertOgTag('og:type', ogType || 'website');

    if (noindex === true) {
      upsertMetaTag('robots', 'noindex, nofollow');
      upsertCanonicalLink(null);
      upsertOgTag('og:url', '');
      upsertOgTag('og:image', '');
      upsertOgTag('og:image:width', '');
      upsertOgTag('og:image:height', '');
      upsertOgTag('og:image:alt', '');
      upsertMetaTag('twitter:image', '');
      upsertMetaTag('twitter:card', 'summary');
      return;
    }

    const safeImage = isSafeHttpUrl(image)
      ? image.trim()
      : String(image || '').startsWith('/') && origin
        ? `${origin}${image}`
        : '';

    if (safeImage) {
      upsertOgTag('og:image', safeImage);
      upsertOgTag('og:image:secure_url', safeImage);
      upsertOgTag('og:image:width', '1200');
      upsertOgTag('og:image:height', '630');
      upsertOgTag('og:image:alt', imageAlt || title || 'Launchdesk job banner');
      upsertMetaTag('twitter:card', 'summary_large_image');
      upsertMetaTag('twitter:image', safeImage);
    } else {
      upsertOgTag('og:image', '');
      upsertOgTag('og:image:secure_url', '');
      upsertOgTag('og:image:width', '');
      upsertOgTag('og:image:height', '');
      upsertOgTag('og:image:alt', '');
      upsertMetaTag('twitter:card', 'summary');
      upsertMetaTag('twitter:image', '');
    }

    if (noindex === 'follow') {
      upsertMetaTag('robots', 'noindex, follow');
      upsertCanonicalLink(null);
      upsertOgTag('og:url', canonicalHref);
      return;
    }

    upsertMetaTag('robots', 'index, follow');

    if (canonicalHref) {
      upsertCanonicalLink(canonicalHref);
      upsertOgTag('og:url', canonicalHref);
    } else {
      upsertCanonicalLink(null);
      upsertOgTag('og:url', '');
    }
  }, [title, description, canonicalPath, noindex, image, imageAlt, ogType]);
}
