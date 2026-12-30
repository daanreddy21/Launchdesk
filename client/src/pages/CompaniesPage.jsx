import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ExternalLink, MapPin, ArrowRight } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { CompanyAvatar } from '../components/CompanyAvatar';
import { useSettings } from '../context/SettingsContext';
import { cachedGet } from '../lib/api';

export function CompaniesPage() {
  const { settings } = useSettings();
  const [companies, setCompanies] = useState([]);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = `Companies | ${settings.site_name}`;
  }, [settings.site_name]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 200);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    cachedGet('/companies', { params: debouncedQuery ? { q: debouncedQuery } : {}, signal: controller.signal })
      .then(({ data }) => {
        if (active) setCompanies(data.companies || []);
      })
      .catch((err) => {
        if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
        if (active) setCompanies([]);
      })
      .finally(() => {
        if (active && !controller.signal.aborted) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [debouncedQuery]);

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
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
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
              />
            </div>
          </search>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-36 rounded-2xl bg-white border border-[#E2E8F0] animate-pulse" />
            ))}
          </div>
        ) : companies.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-12 text-center text-sm text-[#64748B]">
            No companies match &ldquo;{query}&rdquo;.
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
                        <p className="text-xs text-[#64748B] inline-flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3" /> {company.location}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#D1FAE5] text-[#065F46] shrink-0">
                    {company.open_jobs_count} open
                  </span>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#E2E8F0] text-xs">
                  {company.website ? (
                    <a
                      href={company.website.startsWith('http') ? company.website : `https://${company.website}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#64748B] hover:text-[#0F172A]"
                    >
                      {company.website.replace(/^https?:\/\//, '')}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-[#94A3B8]">—</span>
                  )}

                  <Link
                    to={`/?company_id=${company.id}`}
                    className="inline-flex items-center gap-1 font-semibold text-[#4F46E5] hover:text-[#4338CA]"
                  >
                    View jobs <ArrowRight className="w-3.5 h-3.5" />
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
