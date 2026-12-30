import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../../components/AdminLayout';
import { useSettings } from '../../context/SettingsContext';
import { cachedGet } from '../../lib/api';
import { formatCompactNumber } from '../../lib/format';

export function AdminAnalyticsPage() {
  const { settings } = useSettings();
  const [range, setRange] = useState('7d');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = `Analytics | ${settings.site_name} Admin`;
  }, [settings.site_name]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    cachedGet('/analytics', { params: { range }, signal: controller.signal })
      .then(({ data: res }) => {
        if (active) setData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active && !controller.signal.aborted) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [range]);

  const kpis = data?.kpis || { viewsThisWeek: 0, applyClicks: 0, ctr: 0, newJobs: 0 };
  const dailyViews = data?.dailyViews || [];
  const topJobs = data?.topJobs || [];
  const trafficSources = data?.trafficSources || [];

  const maxViews = Math.max(1, ...dailyViews.map((d) => d.views));

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h1 className="text-2xl font-bold text-[#0F172A]">Analytics</h1>
          <div>
            <label htmlFor="analytics-range" className="visually-hidden">
              Date range
            </label>
            <select
              id="analytics-range"
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-white border border-[#E2E8F0] text-sm font-medium text-[#0F172A]"
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
            </select>
          </div>
        </div>

        {/* 4 Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5">
            <div className="text-xs font-medium text-[#64748B]">Views</div>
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
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5">
            <div className="text-xs font-medium text-[#64748B]">Click-through</div>
            <div className="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-2">
              {loading ? '—' : `${kpis.ctr}%`}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5">
            <div className="text-xs font-medium text-[#64748B]">New jobs</div>
            <div className="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-2">
              {loading ? '—' : kpis.newJobs}
            </div>
          </div>
        </div>

        {/* Chart + Top Jobs / Traffic Sources */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Views per day Bar Chart */}
          <div className="xl:col-span-8 bg-white rounded-2xl border border-[#E2E8F0] p-6">
            <h2 className="text-sm font-bold text-[#0F172A] mb-6">Views per day</h2>

            {loading ? (
              <div className="h-56 rounded-xl bg-slate-50 animate-pulse" />
            ) : dailyViews.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-sm text-[#64748B]">
                No view events recorded in this period.
              </div>
            ) : (
              <div>
                <div
                  className="h-56 flex items-end gap-2 sm:gap-3 pt-6"
                  role="img"
                  aria-label="Bar chart showing job views per day"
                >
                  {dailyViews.map((day) => {
                    const heightPct = Math.max(8, Math.round((day.views / maxViews) * 100));
                    return (
                      <div
                        key={day.day}
                        className="flex-1 flex flex-col items-center gap-2 h-full justify-end group"
                      >
                        <div className="text-[11px] font-medium text-[#64748B] opacity-0 group-hover:opacity-100 transition-opacity">
                          {day.views}
                        </div>
                        <div
                          style={{ height: `${heightPct}%` }}
                          title={`${day.label}: ${day.views} views, ${day.clicks} clicks`}
                          className="w-full rounded-t-lg bg-[#4F46E5] hover:bg-[#4338CA] transition-all"
                        />
                        <span className="text-xs text-[#64748B] truncate max-w-full">
                          {range === '7d' ? day.label : String(day.day).slice(8, 10)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Panel: Top Jobs & Traffic Sources */}
          <div className="xl:col-span-4 bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-6">
            <div>
              <h2 className="text-sm font-bold text-[#0F172A] mb-3">Top jobs</h2>
              <ol className="space-y-2.5 text-sm">
                {topJobs.map((job, idx) => (
                  <li key={job.id} className="flex items-center justify-between gap-2">
                    <Link
                      to={`/admin/jobs/${job.id}/edit`}
                      className="text-[#334155] hover:text-[#4F46E5] truncate"
                    >
                      {idx + 1}. {job.title}
                    </Link>
                    <span className="text-xs text-[#64748B] tabular-nums shrink-0">
                      {job.views_count}
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="pt-4 border-t border-[#E2E8F0]">
              <h2 className="text-sm font-bold text-[#0F172A] mb-3">Traffic sources</h2>
              <div className="space-y-2.5">
                {trafficSources.map((src) => (
                  <div key={src.source} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#0F172A]">{src.source}</span>
                      <span className="text-[#64748B]">
                        {src.count} ({src.percentage}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#4F46E5]"
                        style={{ width: `${src.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
