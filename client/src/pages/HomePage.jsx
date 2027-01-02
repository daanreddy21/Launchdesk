import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  Bookmark,
  ArrowRight,
  MessageCircle,
  X,
  Briefcase,
  RefreshCw,
  AlertCircle,
  Calendar,
  ShieldCheck,
  Globe,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { CompanyAvatar } from '../components/CompanyAvatar';
import {
  JobFilterBar,
  EXPERIENCE_OPTIONS,
  POSTED_DATE_OPTIONS,
} from '../components/JobFilterBar';
import { RichText } from '../components/RichText';
import { AdSlot } from '../components/AdSlot';
import { useSavedJobs } from '../context/SavedJobsContext';
import { useSettings } from '../context/SettingsContext';
import { cachedGet } from '../lib/api';
import { formatRelativeTime, formatShortDate } from '../lib/format';
import { usePageMeta } from '../lib/seo';
import { ADSENSE_CONFIG } from '../lib/adsense';
import { SITE_META } from '../config/siteMeta';

const PAGE_SIZE = 20;

function parseListParam(val) {
  if (!val) return [];
  return String(val)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function getPlainExcerpt(text) {
  if (!text) return '';
  return String(text)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`>#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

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

  const [selectedJobTypes, setSelectedJobTypes] = useState(() =>
    parseListParam(searchParams.get('job_type'))
  );
  const [selectedWorkModes, setSelectedWorkModes] = useState(() =>
    parseListParam(searchParams.get('work_mode'))
  );
  const [selectedExperience, setSelectedExperience] = useState(() =>
    parseListParam(searchParams.get('experience'))
  );
  const [selectedPosted, setSelectedPosted] = useState(() => searchParams.get('posted') || '');
  const [selectedCategory, setSelectedCategory] = useState(
    () => searchParams.get('category') || ''
  );
  const [selectedCompanyId, setSelectedCompanyId] = useState(
    () => searchParams.get('company_id') || ''
  );
  const [sortBy, setSortBy] = useState(() => searchParams.get('sort') || 'newest');
  const [page, setPage] = useState(() =>
    Math.max(1, parseInt(searchParams.get('page'), 10) || 1)
  );

  const [jobs, setJobs] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [selectedJobId, setSelectedJobId] = useState(null);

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
      const nextQ = queryInput.trim();
      const nextLoc = locationInput.trim();
      setAppliedQuery((prev) => {
        if (prev !== nextQ) setPage(1);
        return nextQ;
      });
      setAppliedLocation((prev) => {
        if (prev !== nextLoc) setPage(1);
        return nextLoc;
      });
    }, 250);
    return () => clearTimeout(t);
  }, [queryInput, locationInput]);

  // Keep URL query parameters synchronized with active search, filters, sort, and page
  useEffect(() => {
    const next = new URLSearchParams();
    if (appliedQuery) next.set('q', appliedQuery);
    if (appliedLocation) next.set('location', appliedLocation);
    if (selectedCategory) next.set('category', selectedCategory);
    if (selectedCompanyId) next.set('company_id', selectedCompanyId);
    if (selectedJobTypes.length) next.set('job_type', selectedJobTypes.join(','));
    if (selectedWorkModes.length) next.set('work_mode', selectedWorkModes.join(','));
    if (selectedExperience.length) next.set('experience', selectedExperience.join(','));
    if (selectedPosted) next.set('posted', selectedPosted);
    if (sortBy && sortBy !== 'newest') next.set('sort', sortBy);
    if (page > 1) next.set('page', String(page));

    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true });
    }
  }, [
    appliedQuery,
    appliedLocation,
    selectedCategory,
    selectedCompanyId,
    selectedJobTypes,
    selectedWorkModes,
    selectedExperience,
    selectedPosted,
    sortBy,
    page,
    searchParams,
    setSearchParams,
  ]);

  const fetchJobs = useCallback(
    async (signal) => {
      setLoading(true);
      setFetchError('');
      try {
        const params = {
          status: 'Live',
          sort: sortBy,
          page,
          limit: PAGE_SIZE,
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
        const totalCount = data.total ?? fetched.length;
        const pagesCount = data.totalPages ?? Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

        setJobs(fetched);
        setTotal(totalCount);
        setTotalPages(pagesCount);
        setSelectedJobId((prev) => {
          if (prev && fetched.some((j) => j.id === prev)) return prev;
          return fetched[0]?.id || null;
        });
      } catch (err) {
        if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
        setFetchError(
          'Unable to load job openings right now. Please check your connection and try again.'
        );
        setJobs([]);
        setTotal(0);
        setTotalPages(1);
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
      page,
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
    setPage(1);
  };

  const handleSelectPosted = (value) => {
    setSelectedPosted((prev) => (prev === value ? '' : value));
    setPage(1);
  };

  const handleApplyMobileFilters = ({ jobTypes, workModes, experience, posted }) => {
    setSelectedJobTypes(jobTypes);
    setSelectedWorkModes(workModes);
    setSelectedExperience(experience);
    setSelectedPosted(posted);
    setPage(1);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setAppliedQuery(queryInput.trim());
    setAppliedLocation(locationInput.trim());
    setPage(1);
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
    setPage(1);
  };

  const dropdownFilterCount =
    selectedJobTypes.length +
    selectedWorkModes.length +
    selectedExperience.length +
    (selectedPosted ? 1 : 0);

  const hasActiveFilters = Boolean(
    appliedQuery ||
      appliedLocation ||
      selectedCategory ||
      selectedCompanyId ||
      dropdownFilterCount > 0
  );

  const activeChips = useMemo(() => {
    const chips = [];
    if (appliedQuery) {
      chips.push({
        key: 'q',
        label: `"${appliedQuery}"`,
        onRemove: () => {
          setQueryInput('');
          setAppliedQuery('');
          setPage(1);
        },
      });
    }
    if (appliedLocation) {
      chips.push({
        key: 'loc',
        label: appliedLocation,
        onRemove: () => {
          setLocationInput('');
          setAppliedLocation('');
          setPage(1);
        },
      });
    }
    if (selectedCategory) {
      chips.push({
        key: 'cat',
        label: selectedCategory,
        onRemove: () => {
          setSelectedCategory('');
          setPage(1);
        },
      });
    }
    selectedJobTypes.forEach((v) =>
      chips.push({
        key: `jt-${v}`,
        label: v,
        onRemove: () => toggleFilter(setSelectedJobTypes, v),
      })
    );
    selectedWorkModes.forEach((v) =>
      chips.push({
        key: `wm-${v}`,
        label: v,
        onRemove: () => toggleFilter(setSelectedWorkModes, v),
      })
    );
    selectedExperience.forEach((v) => {
      const opt = EXPERIENCE_OPTIONS.find((o) => o.value === v);
      chips.push({
        key: `exp-${v}`,
        label: opt?.label || v,
        onRemove: () => toggleFilter(setSelectedExperience, v),
      });
    });
    if (selectedPosted) {
      const opt = POSTED_DATE_OPTIONS.find((o) => o.value === selectedPosted);
      chips.push({
        key: 'post',
        label: opt?.label || selectedPosted,
        onRemove: () => {
          setSelectedPosted('');
          setPage(1);
        },
      });
    }
    if (selectedCompanyId) {
      chips.push({
        key: 'comp',
        label: 'Company filter',
        onRemove: () => {
          setSelectedCompanyId('');
          setPage(1);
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
  ]);

  const selectedJob = jobs.find((j) => j.id === selectedJobId) || jobs[0] || null;

  const handleCardClick = (jobId) => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      navigate(`/jobs/${jobId}?source=Search`);
      return;
    }
    setSelectedJobId(jobId);
  };

  const handlePageChange = (nextPage) => {
    if (nextPage < 1 || nextPage > totalPages || nextPage === page) return;
    setPage(nextPage);
    document.getElementById('job-directory')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <PublicLayout>
      {/* Hero Banner */}
      <section className="bg-[#0F172A] text-white border-b border-slate-800">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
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
                      setPage(1);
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
                      setPage(1);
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
              </div>
            </form>
          </search>

          {/* Category quick pills */}
          <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
            <button
              type="button"
              aria-pressed={!selectedCategory}
              onClick={() => {
                setSelectedCategory('');
                setPage(1);
              }}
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
                onClick={() => {
                  setSelectedCategory((prev) => (prev === cat ? '' : cat));
                  setPage(1);
                }}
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
        className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-7"
      >
        {/* Sticky Horizontal Dropdown Filter Bar (Desktop/Tablet) + Mobile Drawer */}
        <JobFilterBar
          selectedJobTypes={selectedJobTypes}
          selectedWorkModes={selectedWorkModes}
          selectedExperience={selectedExperience}
          selectedPosted={selectedPosted}
          onToggleJobType={(val) => toggleFilter(setSelectedJobTypes, val)}
          onToggleWorkMode={(val) => toggleFilter(setSelectedWorkModes, val)}
          onToggleExperience={(val) => toggleFilter(setSelectedExperience, val)}
          onSelectPosted={handleSelectPosted}
          onApplyMobileFilters={handleApplyMobileFilters}
          onClearAll={clearAllFilters}
          activeFilterCount={dropdownFilterCount}
          hasActiveFilters={hasActiveFilters}
        />

        {/* Two-Column Optimized Desktop Layout (55% Job List / 45% Sticky Preview) */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] lg:gap-[20px] gap-6 items-start">
          {/* Left Job Listings Column (55%) */}
          <div className="space-y-4 min-w-0">
            {/* Results Header (directly below filter bar, above job listings) */}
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
                  onChange={(e) => {
                    setSortBy(e.target.value);
                    setPage(1);
                  }}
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
                {hasActiveFilters && (
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-xs font-semibold hover:bg-[#4338CA]"
                    >
                      Clear all filters
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3.5">
                {jobs.map((job) => {
                  const isSelected = selectedJob?.id === job.id;
                  const saved = isJobSaved(job.id);
                  const allSkills = Array.isArray(job.skills) ? job.skills : [];
                  const skills = allSkills.slice(0, 4);
                  const extraSkills = Math.max(0, allSkills.length - 4);
                  const excerpt = getPlainExcerpt(job.description);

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
                            className="w-full aspect-[16/9] sm:w-44 lg:w-48 sm:shrink-0 rounded-xl object-contain bg-white border border-[#E2E8F0]"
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
                                className="font-bold text-base sm:text-[17px] text-[#0F172A] hover:text-[#4F46E5] transition-colors block leading-snug line-clamp-2"
                              >
                                {job.title}
                              </Link>
                              <p className="text-xs font-semibold text-[#475569] mt-1 truncate">
                                {job.company_name} ·{' '}
                                <span className="font-normal text-[#64748B]">{job.location}</span>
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

                          {excerpt && (
                            <p className="mt-2 text-xs text-[#64748B] leading-relaxed line-clamp-2">
                              {excerpt}
                            </p>
                          )}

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
                              <span>
                                {formatShortDate(job.created_at) ||
                                  formatRelativeTime(job.created_at)}
                              </span>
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

                {/* Pagination */}
                {totalPages > 1 && (
                  <nav
                    aria-label="Job listings pagination"
                    className="pt-2 flex flex-wrap items-center justify-between gap-3"
                  >
                    <p className="text-xs text-[#64748B] tabular-nums">
                      Page {page} of {totalPages}
                    </p>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={page <= 1}
                        onClick={() => handlePageChange(page - 1)}
                        className="inline-flex items-center gap-1 h-9 px-3 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        Prev
                      </button>
                      {Array.from({ length: totalPages }, (_, i) => i + 1)
                        .filter(
                          (p) =>
                            p === 1 || p === totalPages || Math.abs(p - page) <= 1
                        )
                        .map((p, idx, arr) => (
                          <span key={p} className="inline-flex items-center gap-1.5">
                            {idx > 0 && arr[idx - 1] !== p - 1 && (
                              <span className="px-1 text-xs text-[#94A3B8]">…</span>
                            )}
                            <button
                              type="button"
                              aria-current={p === page ? 'page' : undefined}
                              onClick={() => handlePageChange(p)}
                              className={`h-9 min-w-[36px] px-2.5 rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                                p === page
                                  ? 'bg-[#4F46E5] border-[#4F46E5] text-white'
                                  : 'bg-white border-[#E2E8F0] text-[#0F172A] hover:bg-slate-50'
                              }`}
                            >
                              {p}
                            </button>
                          </span>
                        ))}
                      <button
                        type="button"
                        disabled={page >= totalPages}
                        onClick={() => handlePageChange(page + 1)}
                        className="inline-flex items-center gap-1 h-9 px-3 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none"
                      >
                        Next
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </nav>
                )}

                <AdSlot
                  slotId={ADSENSE_CONFIG.feedSlotId}
                  disabled={loading || Boolean(fetchError) || jobs.length === 0}
                  className="mt-4"
                />
              </div>
            )}
          </div>

          {/* Right Sticky Preview Column (45%, Desktop) */}
          <aside className="hidden lg:block lg:sticky lg:top-[132px]">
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
              <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden max-h-[calc(100vh-148px)] overflow-y-auto">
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

      {/* WhatsApp Community Banner */}
      <section
        aria-labelledby="whatsapp-community-heading"
        className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-4"
      >
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="max-w-2xl space-y-2">
            <h2 id="whatsapp-community-heading" className="text-lg sm:text-xl font-bold text-[#0F172A]">
              Stay Updated with Launchdesk
            </h2>
            <p className="text-sm text-[#64748B] leading-relaxed">
              Discover the latest job openings, internships and career opportunities by joining our
              WhatsApp community. Get job updates in one place without creating an account on
              Launchdesk.
            </p>
          </div>
          <div className="shrink-0">
            <a
              href={SITE_META.whatsappCommunityUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold transition-colors shadow-sm w-full sm:w-auto"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>Join WhatsApp Community</span>
            </a>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
