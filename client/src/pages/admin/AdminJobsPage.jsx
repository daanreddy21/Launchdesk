import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Download, Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { StatusPill } from '../../components/StatusPill';
import { useSettings } from '../../context/SettingsContext';
import { api, cachedGet } from '../../lib/api';
import { formatShortDate } from '../../lib/format';

export function AdminJobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { settings } = useSettings();

  const [searchText, setSearchText] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(() => searchParams.get('status') || 'All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [page, setPage] = useState(1);

  const [jobs, setJobs] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkBusy, setBulkBusy] = useState(false);

  const limit = 10;

  useEffect(() => {
    document.title = `All jobs | ${settings.site_name} Admin`;
  }, [settings.site_name]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchText.trim()), 200);
    return () => clearTimeout(t);
  }, [searchText]);

  const fetchJobs = useCallback(async (signal, bypassCache = false) => {
    setLoading(true);
    try {
      const params = {
        status: statusFilter,
        page,
        limit,
      };
      if (debouncedSearch) params.q = debouncedSearch;
      if (categoryFilter !== 'All') params.category = categoryFilter;

      const { data } = bypassCache
        ? await api.get('/jobs', { params, signal })
        : await cachedGet('/jobs', { params, signal });
      setJobs(data.jobs || []);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
      setSelectedIds([]);
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
      setJobs([]);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [statusFilter, categoryFilter, debouncedSearch, page]);

  useEffect(() => {
    const controller = new AbortController();
    fetchJobs(controller.signal);
    return () => controller.abort();
  }, [fetchJobs]);

  const handleStatusChange = (val) => {
    setStatusFilter(val);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (val === 'All') next.delete('status');
    else next.set('status', val);
    setSearchParams(next, { replace: true });
  };

  const toggleSelectAll = (checked) => {
    if (checked) setSelectedIds(jobs.map((j) => j.id));
    else setSelectedIds([]);
  };

  const toggleRow = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBulkClose = async () => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      await api.post('/jobs/bulk-close', { ids: selectedIds });
      await fetchJobs();
    } finally {
      setBulkBusy(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await api.get('/jobs/export/csv', {
        params: {
          status: statusFilter,
          category: categoryFilter,
          q: searchText.trim(),
        },
        responseType: 'blob',
      });
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'launchdesk-jobs.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      // Ignore transient download error
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-5">
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h1 className="text-2xl font-bold text-[#0F172A]">All jobs</h1>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#E2E8F0] text-sm font-medium text-[#0F172A] hover:bg-slate-50"
            >
              <Download className="w-4 h-4" /> Export CSV
            </button>
            <Link
              to="/admin/jobs/new"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold"
            >
              <Plus className="w-4 h-4" /> Post a job
            </Link>
          </div>
        </div>

        {/* Filter & Bulk Action Bar */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <label htmlFor="admin-jobs-search" className="visually-hidden">
              Search jobs by title or company
            </label>
            <input
              id="admin-jobs-search"
              type="search"
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                setPage(1);
              }}
              placeholder="Search jobs by title or company"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A]"
            >
              <option value="All">Status: All</option>
              <option value="Live">Status: Live</option>
              <option value="Draft">Status: Draft</option>
              <option value="Closed">Status: Closed</option>
            </select>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="px-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A]"
            >
              <option value="All">Category: All</option>
              {(settings.categories || []).map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={selectedIds.length === 0 || bulkBusy}
              onClick={handleBulkClose}
              className="px-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm font-medium text-[#0F172A] hover:bg-slate-50 disabled:opacity-50"
            >
              {bulkBusy
                ? 'Closing...'
                : selectedIds.length > 0
                ? `Close selected (${selectedIds.length})`
                : 'Close selected'}
            </button>
          </div>
        </div>

        {/* Table Card */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
          <div tabIndex={0} role="region" aria-label="All jobs table" className="table-wrapper">
            <table className="w-full text-left border-collapse">
              <caption className="visually-hidden">Manage all job postings</caption>
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#64748B]">
                  <th scope="col" className="py-3 px-4 w-10">
                    <input
                      type="checkbox"
                      aria-label="Select all jobs on page"
                      checked={jobs.length > 0 && selectedIds.length === jobs.length}
                      onChange={(e) => toggleSelectAll(e.target.checked)}
                      className="w-4 h-4 rounded border-[#CBD5E1] accent-[#4F46E5]"
                    />
                  </th>
                  <th scope="col" className="py-3 px-3">Job title</th>
                  <th scope="col" className="py-3 px-3">Company</th>
                  <th scope="col" className="py-3 px-3">Status</th>
                  <th scope="col" className="py-3 px-3">Posted</th>
                  <th scope="col" className="py-3 px-3">Deadline</th>
                  <th scope="col" className="py-3 px-3">Views</th>
                  <th scope="col" className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-[#64748B]">
                      Loading jobs...
                    </td>
                  </tr>
                ) : jobs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-[#64748B]">
                      No jobs match the current filters.
                    </td>
                  </tr>
                ) : (
                  jobs.map((job) => (
                    <tr key={job.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <input
                          type="checkbox"
                          aria-label={`Select ${job.title}`}
                          checked={selectedIds.includes(job.id)}
                          onChange={() => toggleRow(job.id)}
                          className="w-4 h-4 rounded border-[#CBD5E1] accent-[#4F46E5]"
                        />
                      </td>
                      <td className="py-3.5 px-3 font-semibold text-[#0F172A] whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          {job.image_url && (
                            <img
                              src={job.image_url}
                              alt=""
                              width={32}
                              height={32}
                              loading="lazy"
                              decoding="async"
                              className="w-8 h-8 rounded-lg object-cover border border-[#E2E8F0] shrink-0"
                            />
                          )}
                          <span>{job.title}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-[#64748B] whitespace-nowrap">
                        {job.company_name}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <StatusPill status={job.status} />
                      </td>
                      <td className="py-3.5 px-3 text-[#64748B] whitespace-nowrap">
                        {job.status === 'Draft' ? '—' : formatShortDate(job.created_at)}
                      </td>
                      <td className="py-3.5 px-3 text-[#64748B] whitespace-nowrap">
                        {formatShortDate(job.deadline)}
                      </td>
                      <td className="py-3.5 px-3 text-[#0F172A] tabular-nums whitespace-nowrap">
                        {job.status === 'Draft' ? '—' : job.views_count.toLocaleString('en-US')}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <Link
                          to={`/admin/jobs/${job.id}/edit`}
                          aria-label={`Edit ${job.title}`}
                          className="inline-flex px-3 py-1 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-slate-50"
                        >
                          Edit
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination Footer */}
        <div className="flex items-center justify-between text-xs text-[#64748B]">
          <span>
            Showing {jobs.length} of {total} · Page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-[#0F172A] disabled:opacity-50"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-[#0F172A] disabled:opacity-50"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
