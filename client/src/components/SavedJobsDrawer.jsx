import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Trash2, ArrowRight } from 'lucide-react';
import { ModalDialog } from './ModalDialog';
import { CompanyAvatar } from './CompanyAvatar';
import { useSavedJobs } from '../context/SavedJobsContext';
import { cachedGet } from '../lib/api';

export function SavedJobsDrawer() {
  const { savedIds, drawerOpen, setDrawerOpen, toggleSaveJob, clearSaved } = useSavedJobs();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!drawerOpen || savedIds.length === 0) {
      setJobs([]);
      return;
    }
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    cachedGet('/jobs', { params: { limit: 100 }, signal: controller.signal })
      .then(({ data }) => {
        if (!active) return;
        const filtered = (data.jobs || []).filter((j) => savedIds.includes(j.id));
        setJobs(filtered);
      })
      .catch(() => {
        if (active) setJobs([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [drawerOpen, savedIds]);

  return (
    <ModalDialog
      open={drawerOpen}
      onClose={() => setDrawerOpen(false)}
      title={`Saved jobs (${savedIds.length})`}
      subtitle="Stored locally in your browser — no sign-in required."
      maxWidth="max-w-xl"
    >
      {savedIds.length === 0 ? (
        <div className="py-10 text-center">
          <div className="w-11 h-11 rounded-full bg-slate-100 text-[#64748B] flex items-center justify-center mx-auto mb-3">
            <Bookmark className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium text-[#0F172A]">No saved jobs yet</p>
          <p className="text-xs text-[#64748B] mt-1">
            Click Save on any opening to bookmark it here while you compare roles.
          </p>
        </div>
      ) : loading ? (
        <div className="py-8 text-center text-sm text-[#64748B]">Loading saved roles...</div>
      ) : jobs.length === 0 ? (
        <div className="py-8 text-center text-sm text-[#64748B]">
          Your saved roles may have been closed or removed.
        </div>
      ) : (
        <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#E2E8F0] hover:border-[#4F46E5]/50 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                {job.image_url ? (
                  <img
                    src={job.image_url}
                    alt={`${job.title} cover`}
                    width={40}
                    height={40}
                    loading="lazy"
                    fetchPriority="low"
                    decoding="async"
                    className="w-10 h-10 rounded-lg object-cover border border-[#E2E8F0] shrink-0"
                  />
                ) : (
                  <CompanyAvatar name={job.company_name} logoUrl={job.company_logo_url} size="sm" />
                )}
                <div className="min-w-0">
                  <Link
                    to={`/jobs/${job.id}`}
                    onClick={() => setDrawerOpen(false)}
                    className="font-semibold text-sm text-[#0F172A] hover:text-[#4F46E5] truncate block"
                  >
                    {job.title}
                  </Link>
                  <p className="text-xs text-[#64748B] truncate">
                    {job.company_name} · {job.location} · {job.work_mode}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  to={`/jobs/${job.id}`}
                  onClick={() => setDrawerOpen(false)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EEF2FF] text-[#4F46E5] text-xs font-medium hover:bg-[#E0E7FF]"
                >
                  View <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => toggleSaveJob(job.id)}
                  aria-label={`Remove ${job.title} from saved jobs`}
                  className="p-1.5 rounded-lg text-[#64748B] hover:text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {savedIds.length > 0 && (
        <div className="flex items-center justify-between pt-4 mt-4 border-t border-[#E2E8F0]">
          <button
            type="button"
            onClick={clearSaved}
            className="text-xs font-medium text-[#64748B] hover:text-rose-600"
          >
            Clear all saved
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-sm font-medium hover:bg-[#4338CA]"
          >
            Close
          </button>
        </div>
      )}
    </ModalDialog>
  );
}
