import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  Bookmark,
  SlidersHorizontal,
  ArrowRight,
  Bell,
  X,
  Briefcase,
} from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { CompanyAvatar } from '../components/CompanyAvatar';
import { AlertModal } from '../components/AlertModal';
import { useSavedJobs } from '../context/SavedJobsContext';
import { useSettings } from '../context/SettingsContext';
import { cachedGet } from '../lib/api';
import { formatRelativeTime, formatShortDate, stripMarkdown } from '../lib/format';

const JOB_TYPES = ['Full-time', 'Part-time', 'Internship', 'Contract'];
const WORK_MODES = ['Remote', 'Hybrid', 'On-site'];
const EXPERIENCE_LEVELS = ['Fresher', '1-3 yrs', '3-6 yrs', '6+ yrs'];
const POSTED_OPTIONS = [
  { label: '24 hours', value: '24h' },
  { label: '7 days', value: '7d' },
  { label: '30 days', value: '30d' },
];

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isJobSaved, toggleSaveJob } = useSavedJobs();
  const { settings } = useSettings();

  const [queryInput, setQueryInput] = useState(() => searchParams.get('q') || '');
  const [locationInput, setLocationInput] = useState(() => searchParams.get('location') || '');
  const [appliedQuery, setAppliedQuery] = useState(() => searchParams.get('q') || '');
  const [appliedLocation, setAppliedLocation] = useState(() => searchParams.get('location') || '');

  const [selectedJobTypes, setSelectedJobTypes] = useState([]);
  const [selectedWorkModes, setSelectedWorkModes] = useState([]);
  const [selectedExperience, setSelectedExperience] = useState([]);
  const [selectedPosted, setSelectedPosted] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(() => searchParams.get('category') || '');
  const [selectedCompanyId, setSelectedCompanyId] = useState(() => searchParams.get('company_id') || '');
  const [sortBy, setSortBy] = useState('newest');

  const [jobs, setJobs] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [alertModalOpen, setAlertModalOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    document.title = `${settings.site_name} — ${settings.tagline}`;
  }, [settings.site_name, settings.tagline]);

  // Debounce search inputs for responsive filtering without excessive requests
  useEffect(() => {
    const t = setTimeout(() => {
      setAppliedQuery(queryInput.trim());
      setAppliedLocation(locationInput.trim());
    }, 250);
    return () => clearTimeout(t);
  }, [queryInput, locationInput]);

  const fetchJobs = useCallback(async (signal) => {
    setLoading(true);
    try {
      const params = {
        status: 'Live',
        sort: sortBy,
        limit: 50,
      };
      if (appliedQuery) params.q = appliedQuery;
      if (appliedLocation) params.location = appliedLocation;
      if (selectedJobTypes.length) params.job_type = selectedJobTypes.join(',');
      if (selectedWorkModes.length) params.work_mode = selectedWorkModes.join(',');
      if (selectedExperience.length) params.experience = selectedExperience.join(',');
      if (selectedPosted) params.posted = selectedPosted;
      if (selectedCategory) params.category = selectedCategory;
      if (selectedCompanyId) params.company_id = selectedCompanyId;

      const { data } = await cachedGet('/jobs', { params, signal });
      const fetched = data.jobs || [];
      setJobs(fetched);
      setTotal(data.total ?? fetched.length);
      setSelectedJobId((prev) => {
        if (prev && fetched.some((j) => j.id === prev)) return prev;
        return fetched[0]?.id || null;
      });
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
      setJobs([]);
      setTotal(0);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [
    appliedQuery,
    appliedLocation,
    selectedJobTypes,
    selectedWorkModes,
    selectedExperience,
    selectedPosted,
    selectedCategory,
    selectedCompanyId,
    sortBy,
  ]);

  useEffect(() => {
    const controller = new AbortController();
    fetchJobs(controller.signal);
    return () => controller.abort();
  }, [fetchJobs]);

  const toggleFilter = (setter, value) => {
    setter((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setAppliedQuery(queryInput.trim());
    setAppliedLocation(locationInput.trim());
    const next = new URLSearchParams(searchParams);
    if (queryInput.trim()) next.set('q', queryInput.trim());
    else next.delete('q');
    if (locationInput.trim()) next.set('location', locationInput.trim());
    else next.delete('location');
    setSearchParams(next, { replace: true });
  };

  const clearAllFilters = () => {
    setQueryInput('');
    setLocationInput('');
    setAppliedQuery('');
    setAppliedLocation('');
    setSelectedJobTypes([]);
    setSelectedWorkModes([]);
    setSelectedExperience([]);
    setSelectedPosted('');
    setSelectedCategory('');
    setSelectedCompanyId('');
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters = Boolean(
    appliedQuery ||
      appliedLocation ||
      selectedJobTypes.length ||
      selectedWorkModes.length ||
      selectedExperience.length ||
      selectedPosted ||
      selectedCategory ||
      selectedCompanyId
  );

  const selectedJob = jobs.find((j) => j.id === selectedJobId) || jobs[0] || null;

  const filterSidebarContent = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[#0F172A]">Filters</h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-xs font-medium text-[#4F46E5] hover:underline"
          >
            Reset all
          </button>
        )}
      </div>

      <fieldset className="space-y-2.5">
        <legend className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2">
          Job type
        </legend>
        {JOB_TYPES.map((type) => (
          <label key={type} className="flex items-center gap-2.5 cursor-pointer text-sm text-[#0F172A]">
            <input
              type="checkbox"
              checked={selectedJobTypes.includes(type)}
              onChange={() => toggleFilter(setSelectedJobTypes, type)}
              className="w-4 h-4 rounded border-[#CBD5E1] accent-[#4F46E5]"
            />
            <span>{type}</span>
          </label>
        ))}
      </fieldset>

      <fieldset className="space-y-2.5 pt-4 border-t border-[#E2E8F0]">
        <legend className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2">
          Work mode
        </legend>
        {WORK_MODES.map((mode) => (
          <label key={mode} className="flex items-center gap-2.5 cursor-pointer text-sm text-[#0F172A]">
            <input
              type="checkbox"
              checked={selectedWorkModes.includes(mode)}
              onChange={() => toggleFilter(setSelectedWorkModes, mode)}
              className="w-4 h-4 rounded border-[#CBD5E1] accent-[#4F46E5]"
            />
            <span>{mode}</span>
          </label>
        ))}
      </fieldset>

      <fieldset className="space-y-2.5 pt-4 border-t border-[#E2E8F0]">
        <legend className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2">
          Experience
        </legend>
        {EXPERIENCE_LEVELS.map((exp) => (
          <label key={exp} className="flex items-center gap-2.5 cursor-pointer text-sm text-[#0F172A]">
            <input
              type="checkbox"
              checked={selectedExperience.includes(exp)}
              onChange={() => toggleFilter(setSelectedExperience, exp)}
              className="w-4 h-4 rounded border-[#CBD5E1] accent-[#4F46E5]"
            />
            <span>{exp}</span>
          </label>
        ))}
      </fieldset>

      <fieldset className="space-y-2.5 pt-4 border-t border-[#E2E8F0]">
        <legend className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2">
          Posted
        </legend>
        {POSTED_OPTIONS.map((opt) => (
          <label key={opt.value} className="flex items-center gap-2.5 cursor-pointer text-sm text-[#0F172A]">
            <input
              type="checkbox"
              checked={selectedPosted === opt.value}
              onChange={() =>
                setSelectedPosted((prev) => (prev === opt.value ? '' : opt.value))
              }
              className="w-4 h-4 rounded border-[#CBD5E1] accent-[#4F46E5]"
            />
            <span>{opt.label}</span>
          </label>
        ))}
      </fieldset>
    </div>
  );

  return (
    <PublicLayout onOpenAlerts={() => setAlertModalOpen(true)}>
      {/* Hero Banner */}
      <section className="bg-[#0F172A] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#10B981] text-xs font-medium mb-3">
                <span className="w-2 h-2 rounded-full bg-[#10B981]" aria-hidden="true" />
                Live openings · Zero sign-up required
              </div>
              <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
                Every opening, one desk.{' '}
                <span className="text-slate-300 font-semibold">Find it, track it, land it.</span>
              </h1>
            </div>
            <div className="shrink-0">
              <a
                href="#job-directory"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold transition-colors shadow-sm"
              >
                Browse jobs <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Quick Search Bar */}
          <search className="mt-7">
            <form
              onSubmit={handleSearchSubmit}
              className="bg-white rounded-2xl p-2 shadow-lg flex flex-col md:flex-row items-stretch md:items-center gap-2"
            >
              <div className="flex-1 flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white">
                <Search className="w-4 h-4 text-[#64748B] shrink-0" aria-hidden="true" />
                <label htmlFor="hero-search-query" className="visually-hidden">
                  Job title, skill or company
                </label>
                <input
                  id="hero-search-query"
                  name="q"
                  type="search"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder="Job title, skill or company"
                  className="w-full text-sm text-[#0F172A] placeholder:text-[#94A3B8] bg-transparent focus:outline-none"
                />
              </div>

              <div className="hidden md:block w-px h-7 bg-[#E2E8F0]" aria-hidden="true" />

              <div className="md:w-64 flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white">
                <MapPin className="w-4 h-4 text-[#64748B] shrink-0" aria-hidden="true" />
                <label htmlFor="hero-search-location" className="visually-hidden">
                  City or Remote
                </label>
                <input
                  id="hero-search-location"
                  name="location"
                  type="text"
                  value={locationInput}
                  onChange={(e) => setLocationInput(e.target.value)}
                  placeholder="City or Remote"
                  className="w-full text-sm text-[#0F172A] placeholder:text-[#94A3B8] bg-transparent focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 md:flex-none px-5 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold transition-colors"
                >
                  Search jobs
                </button>
                <button
                  type="button"
                  onClick={() => setAlertModalOpen(true)}
                  className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50 text-sm font-medium transition-colors whitespace-nowrap"
                >
                  Save this search
                </button>
              </div>
            </form>
          </search>

          {/* Category quick pills */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('')}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                !selectedCategory
                  ? 'bg-[#4F46E5] text-white'
                  : 'bg-white/10 text-slate-300 hover:bg-white/20'
              }`}
            >
              All categories
            </button>
            {(settings.categories || []).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory((prev) => (prev === cat ? '' : cat))}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  selectedCategory === cat
                    ? 'bg-[#4F46E5] text-white'
                    : 'bg-white/10 text-slate-300 hover:bg-white/20'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Directory Layout */}
      <section
        id="job-directory"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Mobile filter button */}
          <div className="lg:hidden flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#E2E8F0] text-sm font-medium text-[#0F172A]"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#4F46E5]" />
              Filters
            </button>
            <button
              type="button"
              onClick={() => setAlertModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#E2E8F0] text-sm font-medium text-[#0F172A]"
            >
              <Bell className="w-4 h-4 text-[#4F46E5]" />
              Save search
            </button>
          </div>

          {mobileFiltersOpen && (
            <div className="lg:hidden bg-white rounded-2xl border border-[#E2E8F0] p-5">
              {filterSidebarContent}
            </div>
          )}

          {/* Left Sidebar (Desktop) */}
          <aside className="hidden lg:block lg:col-span-3 bg-white rounded-2xl border border-[#E2E8F0] p-5 sticky top-20">
            {filterSidebarContent}
          </aside>

          {/* Center Job List */}
          <div className="lg:col-span-5 space-y-4">
            {/* Results Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <p className="text-base font-bold text-[#0F172A]" aria-live="polite">
                  {loading ? 'Loading jobs...' : `${total.toLocaleString('en-US')} ${total === 1 ? 'job' : 'jobs'}`}
                </p>
                {selectedCompanyId && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCompanyId('');
                      const next = new URLSearchParams(searchParams);
                      next.delete('company_id');
                      setSearchParams(next, { replace: true });
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EEF2FF] text-[#4F46E5] text-xs font-medium"
                  >
                    Company filter <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="sort-jobs" className="text-xs text-[#64748B]">
                  Sort:
                </label>
                <select
                  id="sort-jobs"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="text-xs font-medium text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg px-2.5 py-1.5"
                >
                  <option value="newest">Newest</option>
                  <option value="salary_desc">Salary: High to Low</option>
                  <option value="deadline">Deadline</option>
                </select>
              </div>
            </div>

            {/* Job Cards */}
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="bg-white rounded-2xl border border-[#E2E8F0] p-5 animate-pulse h-32"
                  />
                ))}
              </div>
            ) : jobs.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-10 text-center">
                <div className="w-11 h-11 rounded-full bg-slate-100 text-[#64748B] flex items-center justify-center mx-auto mb-3">
                  <Briefcase className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-semibold text-[#0F172A]">No matching openings</h3>
                <p className="text-xs text-[#64748B] mt-1">
                  Try widening your search keywords or clearing a few filters.
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="mt-4 px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-xs font-medium hover:bg-[#4338CA]"
                  >
                    Clear all filters
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {jobs.map((job) => {
                  const isSelected = selectedJob?.id === job.id;
                  const saved = isJobSaved(job.id);
                  const skills = Array.isArray(job.skills) ? job.skills.slice(0, 3) : [];

                  return (
                    <article
                      key={job.id}
                      onClick={() => setSelectedJobId(job.id)}
                      className={`job-card-perf bg-white rounded-2xl overflow-hidden border transition-all cursor-pointer ${
                        isSelected
                          ? 'border-[#4F46E5] ring-1 ring-[#4F46E5]/20 shadow-sm'
                          : 'border-[#E2E8F0] hover:border-slate-300'
                      }`}
                    >
                      {job.image_url && (
                        <img
                          src={job.image_url}
                          alt={`${job.title} at ${job.company_name}`}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-36 object-cover border-b border-[#E2E8F0]"
                        />
                      )}
                      <div className="p-4 sm:p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3.5 min-w-0">
                          <CompanyAvatar
                            name={job.company_name}
                            logoUrl={job.company_logo_url}
                            size="md"
                          />
                          <div className="min-w-0">
                            <Link
                              to={`/jobs/${job.id}?source=Search`}
                              onClick={(e) => e.stopPropagation()}
                              className="font-semibold text-[#0F172A] hover:text-[#4F46E5] transition-colors block truncate"
                            >
                              {job.title}
                            </Link>
                            <p className="text-xs text-[#64748B] mt-0.5 truncate">
                              {job.company_name} · {job.location} · {job.work_mode}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSaveJob(job.id);
                          }}
                          aria-pressed={saved}
                          aria-label={saved ? `Unsave ${job.title}` : `Save ${job.title}`}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors shrink-0 ${
                            saved
                              ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
                              : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50'
                          }`}
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
                          {saved ? 'Saved' : 'Save'}
                        </button>
                      </div>

                      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#EEF2FF] text-[#4F46E5]">
                            {job.job_type}
                          </span>
                          {job.salary_display && (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F1F5F9] text-[#0F172A]">
                              {job.salary_display}
                            </span>
                          )}
                          {skills.map((skill) => (
                            <span
                              key={skill}
                              className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#EEF2FF]/70 text-[#4338CA]"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                        <span className="text-xs text-[#64748B]">
                          {formatRelativeTime(job.created_at)}
                        </span>
                      </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Sticky Preview Card (Desktop) */}
          <aside className="hidden lg:block lg:col-span-4 sticky top-20">
            {selectedJob ? (
              <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
                {selectedJob.image_url && (
                  <img
                    src={selectedJob.image_url}
                    alt={`${selectedJob.title} cover`}
                    decoding="async"
                    className="w-full h-44 object-cover border-b border-[#E2E8F0]"
                  />
                )}
                <div className="p-6 space-y-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <CompanyAvatar
                      name={selectedJob.company_name}
                      logoUrl={selectedJob.company_logo_url}
                      size="md"
                    />
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-[#D1FAE5] text-[#065F46]">
                      {selectedJob.category}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-[#0F172A] mt-4">
                    {selectedJob.title}
                  </h2>
                  <p className="text-sm text-[#64748B] mt-1">
                    {selectedJob.company_name} · {selectedJob.location} · {selectedJob.work_mode}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-medium bg-[#EEF2FF] text-[#4F46E5]">
                    {selectedJob.job_type}
                  </span>
                  {selectedJob.salary_display && (
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-[#EEF2FF] text-[#4F46E5]">
                      {selectedJob.salary_display}
                    </span>
                  )}
                  {selectedJob.deadline && (
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-[#0F172A]">
                      Apply by {formatShortDate(selectedJob.deadline)}
                    </span>
                  )}
                </div>

                <p className="text-sm text-[#475569] leading-relaxed line-clamp-5">
                  {stripMarkdown(selectedJob.description)}
                </p>

                {Array.isArray(selectedJob.skills) && selectedJob.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selectedJob.skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-[#475569]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}

                <div className="pt-2 space-y-2.5">
                  <Link
                    to={`/jobs/${selectedJob.id}?source=Search`}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold transition-colors"
                  >
                    View full details
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleSaveJob(selectedJob.id)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#E2E8F0] hover:bg-slate-50 text-sm font-medium text-[#0F172A] transition-colors"
                  >
                    <Bookmark
                      className={`w-4 h-4 ${isJobSaved(selectedJob.id) ? 'fill-current text-[#4F46E5]' : ''}`}
                    />
                    {isJobSaved(selectedJob.id) ? 'Saved to your list' : 'Save for later'}
                  </button>
                </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 text-center text-sm text-[#64748B]">
                Select any role to preview summary and deadline details.
              </div>
            )}
          </aside>
        </div>
      </section>

      <AlertModal
        open={alertModalOpen}
        onClose={() => setAlertModalOpen(false)}
        initialQuery={appliedQuery || queryInput}
        initialFilters={{
          location: appliedLocation || locationInput,
          job_type: selectedJobTypes,
          work_mode: selectedWorkModes,
          experience: selectedExperience,
          category: selectedCategory,
        }}
      />
    </PublicLayout>
  );
}
