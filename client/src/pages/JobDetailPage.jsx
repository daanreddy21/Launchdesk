import { useEffect, useState, useCallback } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ChevronRight,
  ExternalLink,
  Bookmark,
  Share2,
  Check,
  Calendar,
  GraduationCap,
  Briefcase,
  ArrowLeft,
  RefreshCw,
  AlertCircle,
  Flag,
  ShieldCheck,
  Globe,
  Clock,
  Info,
  Sparkles,
} from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { CompanyAvatar } from '../components/CompanyAvatar';
import { RichText } from '../components/RichText';
import { AdSlot } from '../components/AdSlot';
import { useSavedJobs } from '../context/SavedJobsContext';
import { useSettings } from '../context/SettingsContext';
import { api } from '../lib/api';
import { formatFullDate, stripMarkdown } from '../lib/format';
import {
  usePageMeta,
  getCanonicalOrigin,
  buildJobPostingJsonLd,
  setJsonLdScript,
} from '../lib/seo';
import { ADSENSE_CONFIG } from '../lib/adsense';

function resolveSafeHttpOrMailUrl(rawUrl, { allowMailto = false } = {}) {
  const candidate = String(rawUrl || '').trim();
  if (!candidate || candidate === 'https://' || candidate === 'http://') {
    return null;
  }
  try {
    const parsed = new URL(candidate);
    if (allowMailto && parsed.protocol === 'mailto:') {
      return parsed.pathname && parsed.pathname.includes('@') ? candidate : null;
    }
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.hostname ? candidate : null;
    }
    return null;
  } catch {
    if (allowMailto && candidate.includes('@') && !candidate.includes('/') && !candidate.includes(' ')) {
      return `mailto:${candidate}`;
    }
    return null;
  }
}

function parseProcessSteps(rawProcess) {
  const text = String(rawProcess || '').trim();
  if (!text) return [];
  if (text.includes('\n')) {
    return text
      .split('\n')
      .map((line) => line.replace(/^[-*•\d.)\s]+/, '').trim())
      .filter(Boolean);
  }
  if (text.includes('→') || text.includes('->')) {
    return text
      .split(/→|->/)
      .map((step) => step.trim())
      .filter(Boolean);
  }
  return [text];
}

export function JobDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { isJobSaved, toggleSaveJob } = useSavedJobs();
  const { settings } = useSettings();

  const [job, setJob] = useState(null);
  const [similarJobs, setSimilarJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const source = searchParams.get('source') || 'Direct';

  const loadJob = useCallback(
    (signal) => {
      setLoading(true);
      setError('');
      api
        .get(`/jobs/${id}`, { params: { source }, signal })
        .then(({ data }) => {
          setJob(data.job);
          setSimilarJobs(data.similarJobs || []);
        })
        .catch((err) => {
          if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
          setError(
            err.response?.status === 404
              ? 'This job opening may have been closed or removed.'
              : 'Unable to load job details right now. Please try again.'
          );
        })
        .finally(() => {
          if (!signal?.aborted) setLoading(false);
        });
    },
    [id, source]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadJob(controller.signal);
    return () => controller.abort();
  }, [loadJob]);

  const isUnavailableJob = Boolean(job && (job.status === 'Closed' || job.is_expired));
  const canonicalPath = job ? `/jobs/${job.id}` : `/jobs/${id}`;

  const seoMeta = loading
    ? {
        title: `Loading job opening | ${settings.site_name}`,
        description: settings.meta_description,
        canonicalPath,
        noindex: false,
      }
    : error || !job
    ? {
        title: `Opening unavailable | ${settings.site_name}`,
        description: 'This job opening is no longer available or has been removed.',
        noindex: true,
      }
    : isUnavailableJob
    ? {
        title: `Closed: ${job.title} at ${job.company_name} | ${settings.site_name}`,
        description: `This ${job.title} role at ${job.company_name} is closed or past its application deadline.`,
        image: job.image_url,
        imageAlt: `${job.title} at ${job.company_name}`,
        ogType: 'article',
        noindex: 'follow',
      }
    : {
        title: `${job.title} at ${job.company_name} (${job.location}) | ${settings.site_name}`,
        description: `${job.title} (${job.job_type}, ${job.work_mode}) at ${job.company_name} in ${job.location}. ${stripMarkdown(
          job.description
        )}`,
        image: job.image_url,
        imageAlt: `${job.title} at ${job.company_name}`,
        ogType: 'article',
        canonicalPath,
        noindex: false,
      };

  usePageMeta(seoMeta);

  useEffect(() => {
    if (loading || error || !job || isUnavailableJob) {
      setJsonLdScript(null);
      return undefined;
    }
    const origin = getCanonicalOrigin();
    const canonicalUrl = origin ? `${origin}/jobs/${job.id}` : `/jobs/${job.id}`;
    setJsonLdScript(buildJobPostingJsonLd(job, canonicalUrl));
    return () => setJsonLdScript(null);
  }, [loading, error, job, isUnavailableJob]);

  const trackApplyClick = () => {
    if (!job) return;
    api.post(`/jobs/${job.id}/click`, { source }).catch(() => {});
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission denials
    }
  };

  if (loading) {
    return (
      <PublicLayout>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-pulse" aria-busy="true">
          <div className="h-4 w-48 bg-slate-200 rounded mb-5" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-5">
              <div className="h-40 rounded-2xl bg-white border border-[#E2E8F0]" />
              <div className="h-48 rounded-2xl bg-white border border-[#E2E8F0]" />
              <div className="h-48 rounded-2xl bg-white border border-[#E2E8F0]" />
            </div>
            <div className="lg:col-span-4 space-y-5">
              <div className="h-44 rounded-2xl bg-white border border-[#E2E8F0]" />
              <div className="h-52 rounded-2xl bg-white border border-[#E2E8F0]" />
            </div>
          </div>
        </div>
      </PublicLayout>
    );
  }

  if (error || !job) {
    return (
      <PublicLayout>
        <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Opening unavailable</h1>
          <p className="text-sm text-[#64748B]">{error || 'This job may have been closed.'}</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => loadJob()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-sm font-medium text-[#0F172A]"
            >
              <RefreshCw className="w-4 h-4" /> Try again
            </button>
            <Link
              to="/"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#4F46E5] text-white text-sm font-semibold hover:bg-[#4338CA]"
            >
              <ArrowLeft className="w-4 h-4" /> Back to all jobs
            </Link>
          </div>
        </div>
      </PublicLayout>
    );
  }

  const saved = isJobSaved(job.id);
  const skills = Array.isArray(job.skills) ? job.skills : [];
  const benefitItems = String(job.benefits || '')
    .split(/,|\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  const processSteps = parseProcessSteps(job.application_process);
  const safeApplyHref = resolveSafeHttpOrMailUrl(job.apply_url, { allowMailto: true });
  const safeSourceHref = resolveSafeHttpOrMailUrl(job.source_url);
  const isClosed = job.status === 'Closed';
  const isExpired = Boolean(job.is_expired);
  const isUnavailable = isClosed || isExpired;

  const salaryLabel = job.salary_display
    ? `${job.salary_display}${job.salary_display.includes('/') ? '' : ' / yr'}`
    : 'Compensation not disclosed';

  const applyActionsBlock = (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="text-xl font-bold text-[#0F172A]">{salaryLabel}</div>
          {job.salary_display && job.salary_verified && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]">
              <ShieldCheck className="w-3 h-3" aria-hidden="true" /> Verified pay
            </span>
          )}
        </div>
      </div>

      {isUnavailable ? (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs font-medium text-amber-900 text-center">
          {isClosed
            ? 'This opening is marked Closed and is no longer accepting applications.'
            : 'The application deadline for this opening has passed.'}
        </div>
      ) : safeApplyHref ? (
        <a
          href={safeApplyHref}
          target={safeApplyHref.startsWith('mailto:') ? undefined : '_blank'}
          rel={safeApplyHref.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
          onClick={trackApplyClick}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold transition-colors"
        >
          Apply on official site
          <ExternalLink className="w-4 h-4" aria-hidden="true" />
        </a>
      ) : (
        <div className="rounded-xl bg-slate-50 border border-[#E2E8F0] px-4 py-3 text-xs text-[#64748B] text-center">
          Official application link not provided for this listing.
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => toggleSaveJob(job.id)}
          aria-pressed={saved}
          className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 rounded-xl border text-sm font-medium transition-colors ${
            saved
              ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
              : 'border-[#E2E8F0] text-[#0F172A] hover:bg-slate-50'
          }`}
        >
          <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
          {saved ? 'Saved' : 'Save'}
        </button>
        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm font-medium text-[#0F172A] hover:bg-slate-50 transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 text-[#10B981]" />
              Copied
            </>
          ) : (
            <>
              <Share2 className="w-4 h-4" />
              Share
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B] mb-5">
          <Link to="/" className="hover:text-[#0F172A] transition-colors">
            Jobs
          </Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <Link
            to={`/?category=${encodeURIComponent(job.category)}`}
            className="hover:text-[#0F172A] transition-colors"
          >
            {job.category}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="text-[#0F172A] font-medium truncate max-w-full sm:max-w-md">{job.title}</span>
        </nav>

        {/* Closed / Expired Status Banner */}
        {isUnavailable && (
          <div
            role="status"
            className="mb-5 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3.5 flex items-start gap-3 text-amber-950"
          >
            <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-sm">
              <p className="font-semibold">
                {isClosed ? 'Position closed' : 'Application deadline passed'}
              </p>
              <p className="text-xs text-amber-800 mt-0.5">
                {isClosed
                  ? 'This listing has been closed by Launchdesk moderation or the employer. Explore active roles on the job board.'
                  : `This job listed an application deadline of ${formatFullDate(job.deadline)}. External application links have been disabled.`}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Main Content */}
          <div className="lg:col-span-8 space-y-5 min-w-0">
            {/* Header Card */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
              {job.image_url && (
                <div className="bg-white border-b border-[#E2E8F0]">
                  <img
                    src={job.image_url}
                    alt={`${job.title} at ${job.company_name}`}
                    width={1200}
                    height={630}
                    fetchPriority="high"
                    decoding="async"
                    className="w-full aspect-[1200/630] max-h-[420px] object-contain mx-auto bg-white"
                  />
                </div>
              )}
              <div className="p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
                  <CompanyAvatar name={job.company_name} logoUrl={job.company_logo_url} size="lg" />
                  <div className="min-w-0 flex-1">
                    <h1 className="text-xl sm:text-3xl font-bold text-[#0F172A] tracking-tight break-words">
                      {job.title}
                    </h1>
                    <p className="text-sm text-[#64748B] mt-1">
                      {job.company_name} · {job.location} · {job.work_mode}
                    </p>
                    <div className="flex flex-wrap gap-2 mt-4">
                      {job.is_verified && (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]">
                          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          Verified listing
                        </span>
                      )}
                      <span className="px-3 py-1 rounded-full text-xs font-medium bg-[#EEF2FF] text-[#4F46E5]">
                        {job.job_type}
                      </span>
                      <span className="px-3 py-1 rounded-full text-xs font-medium bg-[#D1FAE5] text-[#065F46]">
                        {job.work_mode}
                      </span>
                      {job.is_third_party && (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
                          <Globe className="w-3 h-3" aria-hidden="true" />
                          Third-party source{job.source_name ? `: ${job.source_name}` : ''}
                        </span>
                      )}
                      {skills.map((skill) => (
                        <span
                          key={skill}
                          className="px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-[#475569]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Source Attribution Notice */}
            {(job.is_third_party || job.source_name || safeSourceHref) && (
              <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 flex items-start gap-3 text-xs text-[#334155]">
                <Info className="w-4 h-4 text-[#4F46E5] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1 leading-relaxed">
                  <p className="font-semibold text-[#0F172A]">
                    {job.is_third_party ? 'Third-party job source notice' : 'Listing source attribution'}
                  </p>
                  <p>
                    Source:{' '}
                    <span className="font-medium text-[#0F172A]">
                      {job.source_name || (job.is_third_party ? 'External recruitment portal' : 'Official employer listing')}
                    </span>
                    {safeSourceHref && (
                      <>
                        {' · '}
                        <a
                          href={safeSourceHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-[#4F46E5] hover:underline inline-flex items-center gap-1"
                        >
                          View original source <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      </>
                    )}
                  </p>
                  {job.is_third_party && (
                    <p className="text-[#64748B]">
                      This opening references an external source. Verify role details on {job.company_name}&apos;s official career site and never pay fees during recruitment.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Mobile & Tablet Apply CTA (placed before long description on < lg) */}
            <div className="lg:hidden">{applyActionsBlock}</div>

            {/* Original Editorial Guidance */}
            {job.editorial_guidance && (
              <section className="bg-[#EEF2FF]/50 rounded-2xl border border-[#C7D2FE] p-5 sm:p-6">
                <h2 className="text-sm font-bold text-[#0F172A] mb-2 inline-flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#4F46E5]" aria-hidden="true" />
                  Launchdesk editorial guidance
                </h2>
                <RichText text={job.editorial_guidance} />
              </section>
            )}

            {/* About the role */}
            <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6">
              <h2 className="text-base font-bold text-[#0F172A] mb-3">About the role</h2>
              <RichText text={job.description || 'Role summary available on the official application page.'} />
            </section>

            {/* Responsibilities */}
            {job.responsibilities && (
              <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6">
                <h2 className="text-base font-bold text-[#0F172A] mb-3">Responsibilities</h2>
                <RichText text={job.responsibilities} asList />
              </section>
            )}

            {/* Requirements & skills */}
            {job.requirements && (
              <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6">
                <h2 className="text-base font-bold text-[#0F172A] mb-3">Requirements &amp; skills</h2>
                <RichText text={job.requirements} asList />
              </section>
            )}

            {/* Eligibility criteria */}
            {job.eligibility && (
              <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6">
                <h2 className="text-base font-bold text-[#0F172A] mb-3">Eligibility criteria</h2>
                <RichText text={job.eligibility} asList />
              </section>
            )}

            {/* Safe inline ad placement separated from Apply CTA and navigation */}
            <AdSlot
              slotId={ADSENSE_CONFIG.detailSlotId}
              disabled={loading || Boolean(error) || !job || isUnavailable}
              className="my-2"
            />

            {/* Benefits & application process (only shown when verified data exists) */}
            {(benefitItems.length > 0 || processSteps.length > 0) && (
              <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-5">
                <h2 className="text-base font-bold text-[#0F172A]">
                  {benefitItems.length > 0 && processSteps.length > 0
                    ? 'Benefits & application process'
                    : benefitItems.length > 0
                    ? 'Benefits'
                    : 'Application process'}
                </h2>

                {benefitItems.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {benefitItems.map((perk) => (
                      <span
                        key={perk}
                        className="px-3 py-1.5 rounded-xl text-xs font-medium bg-[#D1FAE5]/60 text-[#065F46] border border-[#10B981]/20"
                      >
                        {perk}
                      </span>
                    ))}
                  </div>
                )}

                {processSteps.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-3">
                      Application process
                    </p>
                    {processSteps.length > 1 ? (
                      <ol className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {processSteps.map((step, index) => (
                          <li
                            key={`${index}-${step}`}
                            className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]"
                          >
                            <span className="w-6 h-6 rounded-full bg-[#4F46E5] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                              {index + 1}
                            </span>
                            <span className="text-xs font-semibold text-[#0F172A]">{step}</span>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <RichText text={job.application_process} />
                    )}
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Right Sidebar */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
            <div className="hidden lg:block">{applyActionsBlock}</div>

            {/* Job facts */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6">
              <h2 className="text-sm font-bold text-[#0F172A] mb-4">Job facts</h2>
              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#64748B] inline-flex items-center gap-2">
                    <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" /> Posted
                  </dt>
                  <dd className="font-medium text-[#0F172A] text-right">{formatFullDate(job.created_at)}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#64748B] inline-flex items-center gap-2">
                    <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" /> Deadline
                  </dt>
                  <dd className="font-medium text-[#0F172A] text-right">
                    {job.deadline ? formatFullDate(job.deadline) : 'Not specified'}
                  </dd>
                </div>
                {job.last_verified_at && (
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#64748B] inline-flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 shrink-0 text-[#10B981]" aria-hidden="true" /> Last verified
                    </dt>
                    <dd className="font-medium text-[#065F46] text-right">
                      {formatFullDate(job.last_verified_at)}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#64748B] inline-flex items-center gap-2">
                    <Briefcase className="w-4 h-4 shrink-0" aria-hidden="true" /> Experience
                  </dt>
                  <dd className="font-medium text-[#0F172A] text-right">{job.experience_level}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#64748B] inline-flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" /> Education
                  </dt>
                  <dd className="font-medium text-[#0F172A] text-right">{job.education || 'Not specified'}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#64748B] inline-flex items-center gap-2">
                    <Info className="w-4 h-4 shrink-0" aria-hidden="true" /> Status
                  </dt>
                  <dd className="font-medium text-[#0F172A] text-right">
                    {isClosed ? 'Closed' : isExpired ? 'Expired' : job.status}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Similar jobs */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6">
              <h2 className="text-sm font-bold text-[#0F172A] mb-3">Similar jobs</h2>
              {similarJobs.length === 0 ? (
                <div className="text-xs text-[#64748B] space-y-2">
                  <p>No similar openings found right now.</p>
                  <Link to="/" className="inline-block font-semibold text-[#4F46E5] hover:underline">
                    Browse all open roles →
                  </Link>
                </div>
              ) : (
                <ul className="space-y-3">
                  {similarJobs.map((sim) => (
                    <li key={sim.id}>
                      <Link
                        to={`/jobs/${sim.id}`}
                        className="group flex items-start gap-3.5 p-3 rounded-xl border border-[#E2E8F0] hover:border-[#4F46E5] bg-white transition-colors"
                      >
                        {sim.image_url ? (
                          <img
                            src={sim.image_url}
                            alt={`${sim.company_name} — ${sim.title}`}
                            width={144}
                            height={81}
                            loading="lazy"
                            decoding="async"
                            className="w-32 sm:w-36 aspect-[16/9] rounded-lg object-contain bg-white border border-[#E2E8F0] shrink-0"
                          />
                        ) : (
                          <CompanyAvatar name={sim.company_name} logoUrl={sim.company_logo_url} size="md" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold text-[#0F172A] group-hover:text-[#4F46E5] transition-colors leading-snug line-clamp-2">
                            {sim.title}
                          </div>
                          <div className="text-xs font-medium text-[#475569] mt-1">
                            {sim.company_name} · {sim.location}
                          </div>
                          <div className="text-xs text-[#64748B] mt-0.5">
                            {sim.created_at ? formatFullDate(sim.created_at) : sim.work_mode}
                          </div>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="text-center">
              <Link
                to={`/report-job?jobId=${job.id}&title=${encodeURIComponent(job.title)}`}
                className="inline-flex items-center gap-1.5 text-xs text-[#64748B] hover:text-rose-600 transition-colors"
              >
                <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                Report a fake or suspicious job
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </PublicLayout>
  );
}
