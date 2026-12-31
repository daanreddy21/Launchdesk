import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, ExternalLink, MapPin, ArrowRight, RefreshCw, AlertCircle, X, Building2 } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { CompanyAvatar } from '../components/CompanyAvatar';
import { useSettings } from '../context/SettingsContext';
import { cachedGet } from '../lib/api';
import { usePageMeta } from '../lib/seo';

function resolveSafeWebsiteUrl(raw) {
  const val = String(raw || '').trim();
  if (!val) return null;
  const candidate = /^https?:\/\//i.test(val) ? val : `https://${val}`;
  try {
    const parsed = new URL(candidate);
    if ((parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname) {
      return candidate;
    }
    return null;
  } catch {
    return null;
  }
}

export function CompaniesPage() {
  const { settings } = useSettings();
  const [companies, setCompanies] = useState([]);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  usePageMeta({
    title: `Companies Hiring | ${settings.site_name}`,
    description: `Explore verified companies hiring freshers, interns, and experienced talent on ${settings.site_name}. View open roles and official career websites.`,
    canonicalPath: '/companies',
  });

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 200);
    return () => clearTimeout(t);
  }, [query]);

  const loadCompanies = useCallback(
    (signal) => {
      setLoading(true);
      setFetchError('');
      cachedGet('/companies', { params: debouncedQuery ? { q: debouncedQuery } : {}, signal })
        .then(({ data }) => {
          setCompanies(data.companies || []);
        })
        .catch((err) => {
          if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
          setFetchError('Unable to load companies right now. Please try again.');
          setCompanies([]);
        })
        .finally(() => {
          if (!signal?.aborted) setLoading(false);
        });
    },
    [debouncedQuery]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadCompanies(controller.signal);
    return () => controller.abort();
  }, [loadCompanies]);

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-[#0F172A]">Companies hiring</h1>
            <p className="text-sm text-[#64748B] mt-1">
              Explore teams actively posting openings on {settings.site_name}.
            </p>
          </div>

          <search className="w-full sm:w-80">
            <label htmlFor="public-company-search" className="visually-hidden">
              Search companies
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="public-company-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search companies..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setDebouncedQuery('');
                  }}
                  aria-label="Clear company search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#94A3B8] hover:text-[#0F172A]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </search>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" aria-busy="true">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-36 rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-4 animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-slate-200" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-slate-200 rounded w-2/3" />
                    <div className="h-3 bg-slate-100 rounded w-1/2" />
                  </div>
                </div>
                <div className="h-3 bg-slate-100 rounded w-full" />
              </div>
            ))}
          </div>
        ) : fetchError ? (
          <div role="alert" className="bg-white rounded-2xl border border-rose-200 p-10 text-center space-y-3">
            <div className="w-11 h-11 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="text-sm font-semibold text-[#0F172A]">Couldn&apos;t load companies</h2>
            <p className="text-xs text-[#64748B]">{fetchError}</p>
            <button
              type="button"
              onClick={() => loadCompanies()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Try again
            </button>
          </div>
        ) : companies.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-12 text-center space-y-3">
            <div className="w-11 h-11 rounded-full bg-slate-100 text-[#64748B] flex items-center justify-center mx-auto">
              <Building2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-[#0F172A]">
              {query ? `No companies match "${query}"` : 'No companies listed yet'}
            </p>
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setDebouncedQuery('');
                }}
                className="px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-xs font-semibold hover:bg-[#4338CA]"
              >
                Clear search
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {companies.map((company) => (
              <div
                key={company.id}
                className="bg-white rounded-2xl border border-[#E2E8F0] p-5 flex flex-col justify-between gap-4 hover:border-[#4F46E5]/50 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <CompanyAvatar name={company.name} logoUrl={company.logo_url} size="md" />
                    <div className="min-w-0">
                      <h2 className="font-semibold text-[#0F172A] truncate">{company.name}</h2>
                      {company.location && (
                        <p className="text-xs text-[#64748B] inline-flex items-center gap-1 mt-0.5 truncate max-w-full">
                          <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span className="truncate">{company.location}</span>
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#D1FAE5] text-[#065F46] shrink-0 tabular-nums">
                    {company.open_jobs_count} open
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#E2E8F0] text-xs">
                  {(() => {
                    const safeWebsite = resolveSafeWebsiteUrl(company.website);
                    return safeWebsite ? (
                      <a
                        href={safeWebsite}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#64748B] hover:text-[#0F172A] truncate min-w-0"
                      >
                        <span className="truncate">{company.website.replace(/^https?:\/\//, '')}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-[#94A3B8]">—</span>
                    );
                  })()}

                  <Link
                    to={`/?company_id=${company.id}`}
                    className="inline-flex items-center gap-1 font-semibold text-[#4F46E5] hover:text-[#4338CA] shrink-0"
                  >
                    View jobs <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
