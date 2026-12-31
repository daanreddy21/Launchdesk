import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, AlertCircle, Clock, FileWarning, Flag, ShieldCheck, CalendarOff } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { StatusPill } from '../../components/StatusPill';
import { useSettings } from '../../context/SettingsContext';
import { api, cachedGet, invalidateApiCache } from '../../lib/api';
import { formatCompactNumber, formatShortDate } from '../../lib/format';

export function AdminDashboardPage() {
  const { settings } = useSettings();
  const [analytics, setAnalytics] = useState(null);
  const [recentJobs, setRecentJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expiringBusy, setExpiringBusy] = useState(false);

  useEffect(() => {
    document.title = `Dashboard | ${settings.site_name} Admin`;
  }, [settings.site_name]);

  const loadDashboard = useCallback(async (signal, bypassCache = false) => {
    try {
      const getter = bypassCache ? api.get.bind(api) : cachedGet;
      const [analyticsRes, jobsRes] = await Promise.all([
        getter('/analytics', { params: { range: '7d' }, signal }),
        getter('/jobs', { params: { status: 'All', limit: 6, sort: 'newest' }, signal }),
      ]);
      setAnalytics(analyticsRes.data);
      setRecentJobs(jobsRes.data.jobs || []);
    } catch {
      // Ignore canceled or transient load error
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadDashboard(controller.signal);
    return () => controller.abort();
  }, [loadDashboard]);

  const handleExpireOverdue = async () => {
    setExpiringBusy(true);
    try {
      await api.post('/jobs/expire-overdue');
      invalidateApiCache();
      await loadDashboard(undefined, true);
    } finally {
      setExpiringBusy(false);
    }
  };

  const kpis = analytics?.kpis || {
    liveJobs: 0,
    drafts: 0,
    viewsThisWeek: 0,
    applyClicks: 0,
  };

  const attention = analytics?.needsAttention || {
    expiringCount: 0,
    expiringJobs: [],
    expiredLiveCount: 0,
    expiredLiveJobs: [],
    draftsCount: 0,
    missingApplyUrlCount: 0,
    openReportsCount: 0,
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h1 className="text-2xl font-bold text-[#0F172A]">Dashboard</h1>
          <Link
            to="/admin/jobs/new"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" /> Post a job
          </Link>
        </div>

        {/* 4 KPI Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5">
            <div className="text-xs font-medium text-[#64748B]">Live jobs</div>
            <div className="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-2">
              {loading ? '—' : kpis.liveJobs}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5">
            <div className="text-xs font-medium text-[#64748B]">Drafts</div>
            <div className="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-2">
              {loading ? '—' : kpis.drafts}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5">
            <div className="text-xs font-medium text-[#64748B]">Views this week</div>
            <div className="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-2">
              {loading ? '—' : formatCompactNumber(kpis.viewsThisWeek)}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5">
            <div className="text-xs font-medium text-[#64748B]">Apply clicks</div>
            <div className="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-2">
              {loading ? '—' : formatCompactNumber(kpis.applyClicks)}
            </div>
          </div>
        </div>

        {/* Recent Jobs + Needs Attention */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Recent Jobs Table */}
          <div className="xl:col-span-8 bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0F172A]">Recent jobs</h2>
              <Link to="/admin/jobs" className="text-xs font-medium text-[#4F46E5] hover:underline">
                View all
              </Link>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-label="Recent jobs table"
              className="table-wrapper"
            >
              <table className="w-full text-left border-collapse">
                <caption className="visually-hidden">Recent job listings</caption>
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#64748B]">
                    <th scope="col" className="py-3 px-5">Job title</th>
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
                      <td colSpan={7} className="py-8 text-center text-[#64748B]">
                        Loading recent jobs...
                      </td>
                    </tr>
                  ) : recentJobs.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[#64748B]">
                        No jobs yet. Post your first opening!
                      </td>
                    </tr>
                  ) : (
                    recentJobs.map((job) => (
                      <tr key={job.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-5 font-semibold text-[#0F172A] whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            {job.image_url && (
                              <img
                                src={job.image_url}
                                alt=""
                                width={64}
                                height={36}
                                loading="lazy"
                                decoding="async"
                                className="w-16 aspect-[16/9] rounded-md object-contain bg-white border border-[#E2E8F0] shrink-0"
                              />
                            )}
                            <span>{job.title}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-[#64748B] whitespace-nowrap">
                          {job.company_name}
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <StatusPill status={job.status} />
                            {job.is_verified && (
                              <span title="Admin verified listing" className="text-[#10B981]">
                                <ShieldCheck className="w-4 h-4" />
                              </span>
                            )}
                          </div>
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

          {/* Needs Attention Panel */}
          <aside className="xl:col-span-4 bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#0F172A]">Needs attention</h2>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5 text-[#334155]">
                <Clock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <Link to="/admin/jobs?status=Live" className="hover:text-[#4F46E5] font-medium">
                    {attention.expiringCount} {attention.expiringCount === 1 ? 'job expires' : 'jobs expire'} within 3 days
                  </Link>
                  {attention.expiringJobs?.length > 0 && (
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {attention.expiringJobs.map((j) => j.title).join(', ')}
                    </p>
                  )}
                </div>
              </li>

              <li className="flex items-start gap-2.5 text-[#334155]">
                <FileWarning className="w-4 h-4 text-[#4F46E5] shrink-0 mt-0.5" aria-hidden="true" />
                <Link to="/admin/jobs?status=Draft" className="hover:text-[#4F46E5] font-medium">
                  {attention.draftsCount} {attention.draftsCount === 1 ? 'draft' : 'drafts'} not published
                </Link>
              </li>

              <li className="flex items-start gap-2.5 text-[#334155]">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="font-medium">
                  {attention.missingApplyUrlCount} missing apply {attention.missingApplyUrlCount === 1 ? 'link' : 'links'}
                </span>
              </li>

              <li className="flex items-start gap-2.5 text-[#334155]">
                <Flag className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                <Link to="/admin/reports" className="hover:text-[#4F46E5] font-medium">
                  {attention.openReportsCount || 0} open suspicious job {attention.openReportsCount === 1 ? 'report' : 'reports'}
                </Link>
              </li>

              {attention.expiredLiveCount > 0 && (
                <li className="flex items-start gap-2.5 text-[#334155] pt-2 border-t border-[#E2E8F0]">
                  <CalendarOff className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-1.5">
                    <div className="font-medium text-amber-800">
                      {attention.expiredLiveCount} overdue Live {attention.expiredLiveCount === 1 ? 'job past deadline' : 'jobs past deadline'}
                    </div>
                    <button
                      type="button"
                      disabled={expiringBusy}
                      onClick={handleExpireOverdue}
                      className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                    >
                      {expiringBusy ? 'Closing...' : 'Close expired jobs'}
                    </button>
                  </div>
                </li>
              )}
            </ul>
          </aside>
        </div>
      </div>
    </AdminLayout>
  );
}
