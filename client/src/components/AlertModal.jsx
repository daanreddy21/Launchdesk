import { useEffect, useState } from 'react';
import { Bell, CheckCircle2 } from 'lucide-react';
import { ModalDialog } from './ModalDialog';
import { api, getRssUrl } from '../lib/api';

export function AlertModal({ open, onClose, initialQuery = '', initialFilters = {} }) {
  const [email, setEmail] = useState('');
  const [query, setQuery] = useState(initialQuery);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (open) {
      setQuery(initialQuery);
    }
  }, [open, initialQuery]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSavedMsg('');
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/alerts', {
        email: email.trim(),
        query: (query || initialQuery).trim(),
        filters: initialFilters,
      });
      setSavedMsg(data.message || `Alert subscribed for ${email.trim()}`);
      setEmail('');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save alert. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeFilterPills = [];
  if (initialFilters.job_type?.length) activeFilterPills.push(...initialFilters.job_type);
  if (initialFilters.work_mode?.length) activeFilterPills.push(...initialFilters.work_mode);
  if (initialFilters.experience?.length) activeFilterPills.push(...initialFilters.experience);
  if (initialFilters.location) activeFilterPills.push(initialFilters.location);

  return (
    <ModalDialog
      open={open}
      onClose={() => {
        setError('');
        setSavedMsg('');
        onClose();
      }}
      title="Save search & job alerts"
      subtitle="Get notified when matching roles go live. No account or password needed."
    >
      {savedMsg ? (
        <div className="rounded-xl bg-[#D1FAE5]/60 border border-[#10B981]/30 p-4 text-sm text-[#065F46] flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">{savedMsg}</p>
            <p className="text-xs text-[#065F46]/80 mt-1">
              You can also subscribe via our live{' '}
              <a
                href={getRssUrl()}
                target="_blank"
                rel="noreferrer"
                className="underline font-medium"
              >
                RSS feed
              </a>
              .
            </p>
            <button
              type="button"
              onClick={() => {
                setSavedMsg('');
                onClose();
              }}
              className="mt-3 px-3.5 py-1.5 rounded-lg bg-[#4F46E5] text-white text-xs font-medium hover:bg-[#4338CA]"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="alert-email" className="block text-sm font-medium text-[#0F172A] mb-1.5">
              Email address <span className="text-rose-500" aria-hidden="true">*</span>
            </label>
            <input
              id="alert-email"
              name="email"
              type="email"
              autoFocus
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#4F46E5]"
            />
          </div>

          <div>
            <label htmlFor="alert-query" className="block text-sm font-medium text-[#0F172A] mb-1.5">
              Keywords or role
            </label>
            <input
              id="alert-query"
              name="query"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. React, Product Designer, Remote"
              className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#4F46E5]"
            />
          </div>

          {activeFilterPills.length > 0 && (
            <div>
              <p className="text-xs font-medium text-[#64748B] mb-1.5">Active filters included</p>
              <div className="flex flex-wrap gap-1.5">
                {activeFilterPills.map((pill) => (
                  <span
                    key={pill}
                    className="px-2.5 py-1 rounded-full text-xs font-medium bg-[#EEF2FF] text-[#4F46E5]"
                  >
                    {pill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm text-rose-600 font-medium">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#E2E8F0] text-sm font-medium text-[#0F172A] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-sm font-medium hover:bg-[#4338CA] disabled:opacity-60"
            >
              <Bell className="w-4 h-4" />
              {submitting ? 'Saving...' : 'Create alert'}
            </button>
          </div>
        </form>
      )}
    </ModalDialog>
  );
}
