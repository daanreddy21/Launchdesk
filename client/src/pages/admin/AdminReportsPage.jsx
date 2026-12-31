import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Flag, CheckCircle2, XCircle, ExternalLink, AlertTriangle } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { StatusPill } from '../../components/StatusPill';
import { useSettings } from '../../context/SettingsContext';
import { api } from '../../lib/api';
import { formatShortDate } from '../../lib/format';

const REPORT_BADGES = {
  Open: 'bg-rose-50 text-rose-700 border-rose-200',
  Reviewed: 'bg-amber-50 text-amber-700 border-amber-200',
  Resolved: 'bg-[#D1FAE5] text-[#065F46] border-[#A7F3D0]',
  Dismissed: 'bg-slate-100 text-[#64748B] border-[#E2E8F0]',
};

export function AdminReportsPage() {
  const { settings } = useSettings();
  const [statusFilter, setStatusFilter] = useState('All');
  const [reports, setReports] = useState([]);
  const [notesDraft, setNotesDraft] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = `Reports & Moderation | ${settings.site_name} Admin`;
  }, [settings.site_name]);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/reports', { params: { status: statusFilter } });
      const list = data.reports || [];
      setReports(list);
      const initialNotes = {};
      list.forEach((r) => {
        initialNotes[r.id] = r.admin_notes || '';
      });
      setNotesDraft(initialNotes);
    } catch {
      setError('Could not load suspicious job reports.');
      setReports([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const handleUpdateReport = async (report, { status, closeJob = false }) => {
    setBusyId(report.id);
    setError('');
    setFeedback('');
    try {
      await api.put(`/reports/${report.id}`, {
        status,
        admin_notes: notesDraft[report.id] ?? report.admin_notes ?? '',
        close_job: closeJob,
      });
      setFeedback(
        closeJob
          ? `Report #${report.id} resolved and linked job closed.`
          : `Report #${report.id} updated to ${status}.`
      );
      await fetchReports();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update report.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#0F172A]">Reports &amp; Moderation</h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              Review candidate flags for fake, expired, or misleading job listings.
            </p>
          </div>
          <select
            aria-label="Filter reports by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A]"
          >
            <option value="All">Status: All</option>
            <option value="Open">Status: Open</option>
            <option value="Reviewed">Status: Reviewed</option>
            <option value="Resolved">Status: Resolved</option>
            <option value="Dismissed">Status: Dismissed</option>
          </select>
        </div>

        {feedback && (
          <div role="status" className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-4 py-3 text-sm text-[#065F46]">
            {feedback}
          </div>
        )}
        {error && (
          <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-10 text-center text-sm text-[#64748B]">
            Loading submitted reports...
          </div>
        ) : reports.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-10 text-center space-y-2">
            <Flag className="w-8 h-8 text-[#94A3B8] mx-auto" aria-hidden="true" />
            <p className="text-sm font-medium text-[#0F172A]">No reports matching this filter</p>
            <p className="text-xs text-[#64748B]">
              Suspicious job submissions from the public report page appear here for moderation.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {reports.map((report) => {
              const badgeCls = REPORT_BADGES[report.status] || REPORT_BADGES.Open;
              const isBusy = busyId === report.id;
              return (
                <article
                  key={report.id}
                  className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badgeCls}`}>
                          {report.status}
                        </span>
                        <span className="text-xs text-[#64748B]">
                          Report #{report.id} · Submitted {formatShortDate(report.created_at)}
                        </span>
                        {report.reporter_email && (
                          <span className="text-xs text-[#64748B]">
                            · By {report.reporter_email}
                          </span>
                        )}
                      </div>
                      <h2 className="text-base font-bold text-[#0F172A]">{report.reason}</h2>
                      <p className="text-xs text-[#64748B]">
                        Listing ref: <span className="font-medium text-[#0F172A]">{report.job_ref}</span>
                      </p>
                    </div>

                    {report.job_id && (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {report.job_status && <StatusPill status={report.job_status} />}
                        <Link
                          to={`/admin/jobs/${report.job_id}/edit`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-slate-50"
                        >
                          Edit job
                        </Link>
                        <Link
                          to={`/jobs/${report.job_id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#4F46E5] hover:bg-[#EEF2FF]"
                        >
                          View <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    )}
                  </div>

                  {report.details && (
                    <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 text-sm text-[#334155] whitespace-pre-line">
                      {report.details}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor={`report-notes-${report.id}`}
                      className="block text-xs font-medium text-[#64748B] mb-1.5"
                    >
                      Admin moderation notes
                    </label>
                    <textarea
                      id={`report-notes-${report.id}`}
                      rows={2}
                      value={notesDraft[report.id] ?? ''}
                      onChange={(e) =>
                        setNotesDraft((prev) => ({ ...prev, [report.id]: e.target.value }))
                      }
                      placeholder="Record verification checks or action taken..."
                      className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {report.job_id && report.job_status !== 'Closed' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleUpdateReport(report, { status: 'Resolved', closeJob: true })}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-50"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" /> Close job &amp; resolve
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleUpdateReport(report, { status: 'Reviewed' })}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-medium text-[#0F172A] disabled:opacity-50"
                    >
                      Mark reviewed
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleUpdateReport(report, { status: 'Resolved' })}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] hover:bg-[#D1FAE5] text-xs font-medium text-[#065F46] disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleUpdateReport(report, { status: 'Dismissed' })}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-medium text-[#64748B] disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Dismiss
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
