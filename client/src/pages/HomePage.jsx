import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  Bookmark,
  SlidersHorizontal,
  ArrowRight,
  Bell,
  X,
  Briefcase,
  RefreshCw,
  AlertCircle,
  Calendar,
  ShieldCheck,
  Globe,
} from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { CompanyAvatar } from '../components/CompanyAvatar';
import { AlertModal } from '../components/AlertModal';
import { RichText } from '../components/RichText';
import { AdSlot } from '../components/AdSlot';
import { useSavedJobs } from '../context/SavedJobsContext';
import { useSettings } from '../context/SettingsContext';
import { cachedGet } from '../lib/api';
import { formatRelativeTime, formatShortDate } from '../lib/format';
import { usePageMeta } from '../lib/seo';
import { ADSENSE_CONFIG } from '../lib/adsense';

const JOB_TYPES = ['Full-time', 'Part-time', 'Internship', 'Contract'];
const WORK_MODES = ['Remote', 'Hybrid', 'On-site'];
const EXPERIENCE_LEVELS = ['Fresher', '1-3 yrs', '3-6 yrs', '6+ yrs'];
const POSTED_OPTIONS = [
  { label: '24 hours', value: '24h' },
  { label: '7 days', value: '7d' },
  { label: '30 days', value: '30d' },
];

function WorkModeBadge({ mode }) {
  if (mode === 'Remote') {
    return (
      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#D1FAE5] text-[#065F46]">
        Remote
      </span>
    );
  }
  return (
    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-[#475569]">
      {mode}
    </span>
  );
}

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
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
  const [fetchError, setFetchError] = useState('');
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [alertModalOpen, setAlertModalOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  usePageMeta({
    title: `${settings.site_name} — ${settings.tagline}`,
    description:
      settings.meta_description ||
      'Browse fresher, graduate, internship, and experienced job openings across India on Launchdesk with direct application links.',
    canonicalPath: '/',
  });

  // Debounce search inputs for responsive filtering without excessive requests
  useEffect(() => {
    const t = setTimeout(() => {
      setAppliedQuery(queryInput.trim());
      setAppliedLocation(locationInput.trim());
    }, 250);
    return () => clearTimeout(t);
  }, [queryInput, locationInput]);

  const fetchJobs = useCallback(
    async (signal) => {
      setLoading(true);
      setFetchError('');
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
        setFetchError('Unable to load job openings right now. Please check your connection and try again.');
        setJobs([]);
        setTotal(0);
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [
      appliedQuery,
      appliedLocation,
      selectedJobTypes,
      selectedWorkModes,
      selectedExperience,
      selectedPosted,
      selectedCategory,
      selectedCompanyId,
      sortBy,
    ]
  );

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
    document.getElementById('job-directory')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

  const activeFilterCount =
    selectedJobTypes.length +
    selectedWorkModes.length +
    selectedExperience.length +
    (selectedPosted ? 1 : 0) +
    (selectedCategory ? 1 : 0) +
    (selectedCompanyId ? 1 : 0);

  const hasActiveFilters = Boolean(appliedQuery || appliedLocation || activeFilterCount > 0);

  const activeChips = useMemo(() => {
    const chips = [];
    if (appliedQuery) chips.push({ key: 'q', label: `"${appliedQuery}"`, onRemove: () => { setQueryInput(''); setAppliedQuery(''); } });
    if (appliedLocation) chips.push({ key: 'loc', label: appliedLocation, onRemove: () => { setLocationInput(''); setAppliedLocation(''); } });
    if (selectedCategory) chips.push({ key: 'cat', label: selectedCategory, onRemove: () => setSelectedCategory('') });
    selectedJobTypes.forEach((v) => chips.push({ key: `jt-${v}`, label: v, onRemove: () => toggleFilter(setSelectedJobTypes, v) }));
    selectedWorkModes.forEach((v) => chips.push({ key: `wm-${v}`, label: v, onRemove: () => toggleFilter(setSelectedWorkModes, v) }));
    selectedExperience.forEach((v) => chips.push({ key: `exp-${v}`, label: v, onRemove: () => toggleFilter(setSelectedExperience, v) }));
    if (selectedPosted) {
      const opt = POSTED_OPTIONS.find((o) => o.value === selectedPosted);
      chips.push({ key: 'post', label: `Last ${opt?.label || selectedPosted}`, onRemove: () => setSelectedPosted('') });
    }
    if (selectedCompanyId) {
      chips.push({
        key: 'comp',
        label: 'Company filter',
        onRemove: () => {
          setSelectedCompanyId('');
          const next = new URLSearchParams(searchParams);
          next.delete('company_id');
          setSearchParams(next, { replace: true });
        },
      });
    }
    return chips;
  }, [
    appliedQuery,
    appliedLocation,
    selectedCategory,
    selectedJobTypes,
    selectedWorkModes,
    selectedExperience,
    selectedPosted,
    selectedCompanyId,
    searchParams,
    setSearchParams,
  ]);

  const selectedJob = jobs.find((j) => j.id === selectedJobId) || jobs[0] || null;

  const handleCardClick = (jobId) => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      navigate(`/jobs/${jobId}?source=Search`);
      return;
    }
    setSelectedJobId(jobId);
  };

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
          <label key={type} className="flex items-center gap-2.5 cursor-pointer text-sm text-[#0F172A] py-0.5">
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
          <label key={mode} className="flex items-center gap-2.5 cursor-pointer text-sm text-[#0F172A] py-0.5">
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
          <label key={exp} className="flex items-center gap-2.5 cursor-pointer text-sm text-[#0F172A] py-0.5">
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
          <label key={opt.value} className="flex items-center gap-2.5 cursor-pointer text-sm text-[#0F172A] py-0.5">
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#10B981] text-xs font-medium mb-3">
                <span className="w-2 h-2 rounded-full bg-[#10B981]" aria-hidden="true" />
                Live openings · Zero sign-up required
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white leading-tight">
                Every opening, one desk.{' '}
                <span className="text-slate-300 font-semibold block sm:inline">
                  Find it, track it, land it.
                </span>
              </h1>
            </div>
            <div className="shrink-0">
              <a
                href="#job-directory"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold transition-colors shadow-sm"
              >
                Browse jobs <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Quick Search Bar */}
          <search className="mt-6 sm:mt-7">
            <form
              onSubmit={handleSearchSubmit}
              className="bg-white rounded-2xl p-2 shadow-lg flex flex-col lg:flex-row items-stretch lg:items-center gap-2"
            >
              <div className="flex-1 min-w-0 flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white">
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
                  className="w-full min-w-0 text-sm text-[#0F172A] placeholder:text-[#94A3B8] bg-transparent focus:outline-none"
                />
                {queryInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setQueryInput('');
                      setAppliedQuery('');
                    }}
                    aria-label="Clear search query"
                    className="p-1 rounded-md text-[#94A3B8] hover:text-[#0F172A]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="hidden lg:block w-px h-7 bg-[#E2E8F0]" aria-hidden="true" />

              <div className="lg:w-60 min-w-0 flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white border-t border-[#F1F5F9] lg:border-t-0">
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
                  className="w-full min-w-0 text-sm text-[#0F172A] placeholder:text-[#94A3B8] bg-transparent focus:outline-none"
                />
                {locationInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setLocationInput('');
                      setAppliedLocation('');
                    }}
                    aria-label="Clear location"
                    className="p-1 rounded-md text-[#94A3B8] hover:text-[#0F172A]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold transition-colors"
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
          <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
            <button
              type="button"
              aria-pressed={!selectedCategory}
              onClick={() => setSelectedCategory('')}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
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
                aria-pressed={selectedCategory === cat}
                onClick={() => setSelectedCategory((prev) => (prev === cat ? '' : cat))}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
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
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Mobile filter bar */}
          <div className="lg:hidden flex items-center justify-between gap-2.5">
            <button
              type="button"
              aria-expanded={mobileFiltersOpen}
              aria-controls="mobile-filters-panel"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-[#E2E8F0] text-sm font-medium text-[#0F172A] hover:bg-slate-50"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#4F46E5]" aria-hidden="true" />
              <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
            </button>
            <button
              type="button"
              onClick={() => setAlertModalOpen(true)}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-[#E2E8F0] text-sm font-medium text-[#0F172A] hover:bg-slate-50"
            >
              <Bell className="w-4 h-4 text-[#4F46E5]" aria-hidden="true" />
              <span>Save search</span>
            </button>
          </div>

          {mobileFiltersOpen && (
            <div
              id="mobile-filters-panel"
              className="lg:hidden bg-white rounded-2xl border border-[#E2E8F0] p-5"
            >
              {filterSidebarContent}
            </div>
          )}

          {/* Left Sidebar (Desktop) */}
          <aside className="hidden lg:block lg:col-span-3 bg-white rounded-2xl border border-[#E2E8F0] p-5 sticky top-20">
            {filterSidebarContent}
          </aside>

          {/* Center Job List */}
          <div className="lg:col-span-5 space-y-4 min-w-0">
            {/* Results Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-base font-bold text-[#0F172A] tabular-nums" aria-live="polite">
                {loading
                  ? 'Loading jobs...'
                  : `${total.toLocaleString('en-US')} ${total === 1 ? 'job' : 'jobs'}`}
              </p>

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

            {/* Active Filter Chips */}
            {activeChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={chip.onRemove}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EEF2FF] text-[#4F46E5] text-xs font-medium hover:bg-[#E0E7FF] transition-colors"
                  >
                    <span className="truncate max-w-[160px]">{chip.label}</span>
                    <X className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="px-2 py-1 text-xs font-medium text-[#64748B] hover:text-[#0F172A]"
                >
                  Clear all
                </button>
              </div>
            )}

            {/* Job Cards / States */}
            {loading ? (
              <div className="space-y-3" aria-busy="true">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3 animate-pulse"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="w-11 h-11 rounded-xl bg-slate-200 shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-slate-200 rounded w-3/4" />
                        <div className="h-3 bg-slate-100 rounded w-1/2" />
                      </div>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <div className="h-5 w-16 bg-slate-100 rounded-full" />
                      <div className="h-5 w-20 bg-slate-100 rounded-full" />
                      <div className="h-5 w-14 bg-slate-100 rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : fetchError ? (
              <div
                role="alert"
                className="bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-3"
              >
                <div className="w-11 h-11 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                  <AlertCircle className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="text-sm font-semibold text-[#0F172A]">Couldn&apos;t load openings</h3>
                <p className="text-xs text-[#64748B] max-w-sm mx-auto">{fetchError}</p>
                <button
                  type="button"
                  onClick={() => fetchJobs()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Try again
                </button>
              </div>
            ) : jobs.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-10 text-center">
                <div className="w-11 h-11 rounded-full bg-slate-100 text-[#64748B] flex items-center justify-center mx-auto mb-3">
                  <Briefcase className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="text-sm font-semibold text-[#0F172A]">No matching openings</h3>
                <p className="text-xs text-[#64748B] mt-1 max-w-xs mx-auto">
                  Try widening your search keywords, changing location, or clearing active filters.
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-xs font-semibold hover:bg-[#4338CA]"
                    >
                      Clear all filters
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setAlertModalOpen(true)}
                    className="px-4 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-slate-50"
                  >
                    Alert me when posted
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {jobs.map((job) => {
                  const isSelected = selectedJob?.id === job.id;
                  const saved = isJobSaved(job.id);
                  const allSkills = Array.isArray(job.skills) ? job.skills : [];
                  const skills = allSkills.slice(0, 3);
                  const extraSkills = Math.max(0, allSkills.length - 3);

                  return (
                    <article
                      key={job.id}
                      onClick={() => handleCardClick(job.id)}
                      className={`job-card-perf bg-white rounded-2xl overflow-hidden border transition-all cursor-pointer p-4 sm:p-5 ${
                        isSelected
                          ? 'lg:border-[#4F46E5] lg:ring-1 lg:ring-[#4F46E5]/20 border-[#E2E8F0] shadow-sm'
                          : 'border-[#E2E8F0] hover:border-slate-300'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                        {job.image_url ? (
                          <img
                            src={job.image_url}
                            alt={`${job.company_name} — ${job.title}`}
                            width={320}
                            height={180}
                            loading="lazy"
                            decoding="async"
                            className="w-full aspect-[16/9] sm:w-44 sm:shrink-0 rounded-xl object-contain bg-white border border-[#E2E8F0]"
                          />
                        ) : (
                          <CompanyAvatar
                            name={job.company_name}
                            logoUrl={job.company_logo_url}
                            size="lg"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="min-w-0">
                              <Link
                                to={`/jobs/${job.id}?source=Search`}
                                onClick={(e) => e.stopPropagation()}
                                className="font-bold text-base text-[#0F172A] hover:text-[#4F46E5] transition-colors block leading-snug line-clamp-2"
                              >
                                {job.title}
                              </Link>
                              <p className="text-xs font-semibold text-[#475569] mt-1 truncate">
                                {job.company_name} · <span className="font-normal text-[#64748B]">{job.location}</span>
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleSaveJob(job.id);
                              }}
                              aria-pressed={saved}
                              aria-label={saved ? `Unsave ${job.title}` : `Save ${job.title}`}
                              className={`inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors shrink-0 ${
                                saved
                                  ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
                                  : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50'
                              }`}
                            >
                              <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
                              {saved ? 'Saved' : 'Save'}
                            </button>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center gap-1.5">
                            <WorkModeBadge mode={job.work_mode} />
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#EEF2FF] text-[#4F46E5]">
                              {job.job_type}
                            </span>
                            {job.is_verified && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]">
                                <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                                Verified
                              </span>
                            )}
                            {job.is_third_party && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
                                <Globe className="w-3 h-3" aria-hidden="true" />
                                {job.source_name || 'Third-party'}
                              </span>
                            )}
                            {job.salary_display && (
                              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F1F5F9] text-[#0F172A]">
                                {job.salary_display}
                              </span>
                            )}
                            {skills.map((skill) => (
                              <span
                                key={skill}
                                className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-[#475569]"
                              >
                                {skill}
                              </span>
                            ))}
                            {extraSkills > 0 && (
                              <span className="text-[11px] font-medium text-[#64748B] px-1">
                                +{extraSkills}
                              </span>
                            )}
                          </div>

                          <div className="mt-3 pt-2.5 border-t border-[#F1F5F9] flex items-center justify-between gap-2 text-xs text-[#64748B]">
                            <div className="flex items-center gap-3 min-w-0">
                              <span>{formatShortDate(job.created_at) || formatRelativeTime(job.created_at)}</span>
                              {job.deadline && (
                                <span className="inline-flex items-center gap-1 truncate">
                                  <Calendar className="w-3 h-3 shrink-0" aria-hidden="true" />
                                  Apply by {formatShortDate(job.deadline)}
                                </span>
                              )}
                            </div>
                            <Link
                              to={`/jobs/${job.id}?source=Search`}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 font-semibold text-[#4F46E5] hover:text-[#4338CA] shrink-0"
                            >
                              View details <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}

                <AdSlot
                  slotId={ADSENSE_CONFIG.feedSlotId}
                  disabled={loading || Boolean(fetchError) || jobs.length === 0}
                  className="mt-4"
                />
              </div>
            )}
          </div>

          {/* Right Sticky Preview Card (Desktop) */}
          <aside className="hidden lg:block lg:col-span-4 sticky top-20">
            {loading ? (
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4 animate-pulse">
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-slate-200" />
                  <div className="w-20 h-6 rounded-full bg-slate-100" />
                </div>
                <div className="h-6 bg-slate-200 rounded w-3/4" />
                <div className="h-4 bg-slate-100 rounded w-1/2" />
                <div className="space-y-2 pt-2">
                  <div className="h-3 bg-slate-100 rounded" />
                  <div className="h-3 bg-slate-100 rounded w-5/6" />
                  <div className="h-3 bg-slate-100 rounded w-4/6" />
                </div>
                <div className="h-11 bg-slate-200 rounded-xl mt-4" />
              </div>
            ) : selectedJob ? (
              <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
                {selectedJob.image_url && (
                  <img
                    src={selectedJob.image_url}
                    alt={`${selectedJob.company_name} — ${selectedJob.title}`}
                    width={480}
                    height={270}
                    decoding="async"
                    className="w-full aspect-[16/9] object-contain bg-white border-b border-[#E2E8F0]"
                  />
                )}
                <div className="p-6 space-y-5">
                  <div>
                    <div className="flex items-center justify-between gap-3">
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
                    {selectedJob.is_verified && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]">
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        Verified
                      </span>
                    )}
                    {selectedJob.is_third_party && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
                        <Globe className="w-3 h-3" aria-hidden="true" />
                        {selectedJob.source_name || 'Third-party source'}
                      </span>
                    )}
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

                  <div className="line-clamp-5">
                    <RichText text={selectedJob.description} />
                  </div>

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
                      View full details <ArrowRight className="w-4 h-4" />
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
