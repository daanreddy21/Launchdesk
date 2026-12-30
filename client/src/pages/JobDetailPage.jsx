import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ChevronRight,
  ExternalLink,
  Bookmark,
  Share2,
  Check,
  Calendar,
  Users,
  GraduationCap,
  Briefcase,
} from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { CompanyAvatar } from '../components/CompanyAvatar';
import { useSavedJobs } from '../context/SavedJobsContext';
import { useSettings } from '../context/SettingsContext';
import { api } from '../lib/api';
import { formatFullDate, stripMarkdown } from '../lib/format';

const HIRING_STEPS = ['Apply', 'Screen', 'Interview', 'Offer'];

function renderLines(text) {
  const lines = String(text || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return null;
  return (
    <ul className="space-y-2 text-sm text-[#334155] list-disc pl-5">
      {lines.map((line, i) => (
        <li key={i}>{stripMarkdown(line)}</li>
      ))}
    </ul>
  );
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

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .get(`/jobs/${id}`, { params: { source } })
      .then(({ data }) => {
        if (!active) return;
        setJob(data.job);
        setSimilarJobs(data.similarJobs || []);
        document.title = `${data.job.title} at ${data.job.company_name} | ${settings.site_name}`;
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.error || 'Job opening not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, source, settings.site_name]);

  const handleApply = async () => {
    if (!job) return;
    try {
      await api.post(`/jobs/${job.id}/click`, { source });
    } catch {
      // Do not block candidate apply navigation if telemetry fails
    }
    const targetUrl = job.apply_url?.trim() || job.company_website || '#';
    if (targetUrl.startsWith('mailto:') || targetUrl.startsWith('http')) {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    } else if (targetUrl.includes('@')) {
      window.location.href = `mailto:${targetUrl}`;
    } else {
      window.open(`https://${targetUrl}`, '_blank', 'noopener,noreferrer');
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  if (loading) {
    return (
      <PublicLayout>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="h-40 rounded-2xl bg-white border border-[#E2E8F0] animate-pulse" />
        </div>
      </PublicLayout>
    );
  }

  if (error || !job) {
    return (
      <PublicLayout>
        <div className="max-w-3xl mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold text-[#0F172A]">Opening not found</h1>
          <p className="text-sm text-[#64748B] mt-2">{error || 'This job may have been closed.'}</p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 mt-6 px-5 py-2.5 rounded-xl bg-[#4F46E5] text-white text-sm font-semibold hover:bg-[#4338CA]"
          >
            Back to all jobs
          </Link>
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

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#64748B] mb-5">
          <Link to="/" className="hover:text-[#0F172A]">
            Jobs
          </Link>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          <Link to={`/?category=${encodeURIComponent(job.category)}`} className="hover:text-[#0F172A]">
            {job.category}
          </Link>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="text-[#0F172A] font-medium truncate">{job.title}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Main Content */}
          <div className="lg:col-span-8 space-y-5">
            {/* Header Card */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
              {job.image_url && (
                <img
                  src={job.image_url}
                  alt={`${job.title} at ${job.company_name}`}
                  fetchPriority="high"
                  decoding="async"
                  className="w-full h-56 sm:h-64 object-cover border-b border-[#E2E8F0]"
                />
              )}
              <div className="p-6">
              <div className="flex items-start gap-4">
                <CompanyAvatar name={job.company_name} logoUrl={job.company_logo_url} size="lg" />
                <div className="min-w-0 flex-1">
                  <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
                    {job.title}
                  </h1>
                  <p className="text-sm text-[#64748B] mt-1">
                    {job.company_name} · {job.location} · {job.work_mode}
                  </p>
                  <div className="flex flex-wrap gap-2 mt-4">
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-[#EEF2FF] text-[#4F46E5]">
                      {job.job_type}
                    </span>
                    {skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-3 py-1 rounded-full text-xs font-medium bg-[#EEF2FF]/70 text-[#4338CA]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              </div>
            </div>

            {/* About the role */}
            <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6">
              <h2 className="text-base font-bold text-[#0F172A] mb-3">About the role</h2>
              <p className="text-sm text-[#334155] leading-relaxed whitespace-pre-line">
                {stripMarkdown(job.description)}
              </p>
            </section>

            {/* Responsibilities */}
            {job.responsibilities && (
              <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6">
                <h2 className="text-base font-bold text-[#0F172A] mb-3">Responsibilities</h2>
                {renderLines(job.responsibilities)}
              </section>
            )}

            {/* Requirements & skills */}
            {job.requirements && (
              <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6">
                <h2 className="text-base font-bold text-[#0F172A] mb-3">Requirements &amp; skills</h2>
                {renderLines(job.requirements)}
              </section>
            )}

            {/* Benefits & hiring process */}
            <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-5">
              <h2 className="text-base font-bold text-[#0F172A]">Benefits &amp; hiring process</h2>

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

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-3">
                  Hiring process
                </p>
                <ol className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {HIRING_STEPS.map((step, index) => (
                    <li
                      key={step}
                      className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]"
                    >
                      <span className="w-6 h-6 rounded-full bg-[#4F46E5] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                        {index + 1}
                      </span>
                      <span className="text-xs font-semibold text-[#0F172A]">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </section>
          </div>

          {/* Right Sidebar */}
          <aside className="lg:col-span-4 space-y-5 sticky top-20">
            {/* Apply Card */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
              <div className="text-xl font-bold text-[#0F172A]">
                {job.salary_display ? `${job.salary_display}${job.salary_display.includes('/') ? '' : ' / yr'}` : 'Competitive compensation'}
              </div>

              <button
                type="button"
                onClick={handleApply}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold transition-colors"
              >
                Apply on company site
                <ExternalLink className="w-4 h-4" />
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => toggleSaveJob(job.id)}
                  aria-pressed={saved}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-sm font-medium transition-colors ${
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
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm font-medium text-[#0F172A] hover:bg-slate-50 transition-colors"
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

            {/* Job facts */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6">
              <h2 className="text-sm font-bold text-[#0F172A] mb-4">Job facts</h2>
              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#64748B] inline-flex items-center gap-2">
                    <Calendar className="w-4 h-4" /> Posted
                  </dt>
                  <dd className="font-medium text-[#0F172A]">{formatFullDate(job.created_at)}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#64748B] inline-flex items-center gap-2">
                    <Calendar className="w-4 h-4" /> Deadline
                  </dt>
                  <dd className="font-medium text-[#0F172A]">
                    {job.deadline ? formatFullDate(job.deadline) : 'Rolling'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#64748B] inline-flex items-center gap-2">
                    <Users className="w-4 h-4" /> Openings
                  </dt>
                  <dd className="font-medium text-[#0F172A]">{job.openings || 1}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#64748B] inline-flex items-center gap-2">
                    <Briefcase className="w-4 h-4" /> Experience
                  </dt>
                  <dd className="font-medium text-[#0F172A]">{job.experience_level}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#64748B] inline-flex items-center gap-2">
                    <GraduationCap className="w-4 h-4" /> Education
                  </dt>
                  <dd className="font-medium text-[#0F172A]">{job.education || 'Any Graduate'}</dd>
                </div>
              </dl>
            </div>

            {/* Similar jobs */}
            {similarJobs.length > 0 && (
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6">
                <h2 className="text-sm font-bold text-[#0F172A] mb-3">Similar jobs</h2>
                <ul className="space-y-3">
                  {similarJobs.map((sim) => (
                    <li key={sim.id}>
                      <Link
                        to={`/jobs/${sim.id}`}
                        className="flex items-center gap-3 p-3 rounded-xl border border-[#E2E8F0] hover:border-[#4F46E5] transition-colors"
                      >
                        {sim.image_url && (
                          <img
                            src={sim.image_url}
                            alt={`${sim.title} thumbnail`}
                            width={44}
                            height={44}
                            loading="lazy"
                            decoding="async"
                            className="w-11 h-11 rounded-lg object-cover border border-[#E2E8F0] shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#0F172A] truncate">{sim.title}</div>
                          <div className="text-xs text-[#64748B] mt-0.5 truncate">
                            {sim.company_name} · {sim.location} · {sim.salary_display || sim.work_mode}
                          </div>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </div>
    </PublicLayout>
  );
}
