import { useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ShieldAlert, Mail, Copy, Check, CheckCircle2, Send } from 'lucide-react';
import { InfoPageLayout } from '../../components/InfoPageLayout';
import { SITE_META } from '../../config/siteMeta';
import { api } from '../../lib/api';

const REASONS = [
  'Asking for money, registration fee, or security deposit',
  'Requesting OTP, bank details, Aadhaar/PAN upfront, or sensitive personal data',
  'Broken or misleading application link / phishing site',
  'Job listing is expired or closed on official company site',
  'Impersonating a real company or fake recruiter email',
  'Other suspicious activity',
];

export function ReportJobPage() {
  const [searchParams] = useSearchParams();
  const initialJobId = searchParams.get('jobId') || '';
  const initialTitle = searchParams.get('title') || '';
  const errorAlertRef = useRef(null);

  const [jobRef, setJobRef] = useState(
    initialJobId
      ? `${initialTitle ? `${initialTitle} ` : ''}(Job ID #${initialJobId})`
      : initialTitle
  );
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState('');
  const [reporterEmail, setReporterEmail] = useState('');
  const [copied, setCopied] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedReport, setSubmittedReport] = useState(null);

  const reportText = [
    `Suspicious Job Report — Launchdesk`,
    `Job Reference / URL: ${jobRef || '(not provided)'}`,
    `Reason: ${reason}`,
    `Reporter Email (optional): ${reporterEmail || '(anonymous)'}`,
    ``,
    `Details:`,
    details || '(no additional details provided)',
  ].join('\n');

  const mailtoHref = `mailto:${SITE_META.contactEmail}?subject=${encodeURIComponent(
    `[Report Job] ${jobRef || reason}`
  )}&body=${encodeURIComponent(reportText)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!jobRef.trim()) {
      setSubmitError('Please enter the job title, Job ID, or listing URL you are reporting.');
      setTimeout(() => errorAlertRef.current?.focus(), 0);
      return;
    }

    if (reporterEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reporterEmail.trim())) {
      setSubmitError('Please enter a valid email address or leave it blank.');
      setTimeout(() => errorAlertRef.current?.focus(), 0);
      return;
    }

    setSubmitting(true);
    try {
      const parsedId = initialJobId && /^\d+$/.test(initialJobId) ? Number(initialJobId) : null;
      const { data } = await api.post('/reports', {
        job_id: parsedId,
        job_ref: jobRef.trim(),
        reason,
        details: details.trim(),
        reporter_email: reporterEmail.trim(),
      });
      setSubmittedReport(data.report);
      setDetails('');
    } catch (err) {
      setSubmitError(err.response?.data?.error || 'Could not submit your report. Please try again or email us directly.');
      setTimeout(() => errorAlertRef.current?.focus(), 0);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <InfoPageLayout
      title="Report a Fake or Suspicious Job"
      subtitle="Help keep freshers and job seekers safe by flagging misleading, expired, or fraudulent listings."
      badge="Candidate safety"
      currentPath="/report-job"
    >
      <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-3 text-rose-900">
        <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-xs space-y-1 leading-relaxed">
          <p className="font-semibold">Warning signs of recruitment scams</p>
          <p>
            Legitimate employers do not ask candidates to pay application, training, laptop, or
            verification fees, and never ask for bank OTPs or UPI transfers. Always verify openings
            on the company&apos;s official career website.
          </p>
        </div>
      </div>

      <section className="space-y-4">
        <h2 id="report-form-heading" className="text-base font-bold text-[#0F172A]">
          Submit a report
        </h2>
        <p className="text-xs text-[#64748B]">
          Submit directly to Launchdesk moderation for review, or use email/copy below as a backup.
        </p>

        {submittedReport && (
          <div
            role="status"
            className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-4 flex items-start gap-3 text-[#065F46]"
          >
            <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-sm space-y-1">
              <p className="font-semibold">Report #{submittedReport.id} submitted</p>
              <p className="text-xs">
                Thank you. Launchdesk moderators will review this listing and close it if fraudulent or expired.
              </p>
            </div>
          </div>
        )}

        {submitError && (
          <div
            ref={errorAlertRef}
            tabIndex={-1}
            role="alert"
            className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 focus:outline-none"
          >
            {submitError}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          aria-labelledby="report-form-heading"
          noValidate
          className="space-y-4"
        >
          <div>
            <label htmlFor="report-job-ref" className="block text-xs font-medium text-[#64748B] mb-1.5">
              Job title, Job ID, or listing URL <span className="text-rose-500" aria-hidden="true">*</span>
            </label>
            <input
              id="report-job-ref"
              name="job_ref"
              type="text"
              required
              value={jobRef}
              onChange={(e) => setJobRef(e.target.value)}
              placeholder="e.g. Data Analyst Intern (#3) or https://..."
              className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A]"
            />
          </div>

          <div>
            <label htmlFor="report-reason" className="block text-xs font-medium text-[#64748B] mb-1.5">
              Reason for reporting
            </label>
            <select
              id="report-reason"
              name="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A] bg-white"
            >
              {REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="report-details" className="block text-xs font-medium text-[#64748B] mb-1.5">
              What happened? (links, recruiter email, or evidence)
            </label>
            <textarea
              id="report-details"
              name="details"
              rows={4}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Describe why this listing appears suspicious or outdated..."
              className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A]"
            />
          </div>

          <div>
            <label htmlFor="report-email" className="block text-xs font-medium text-[#64748B] mb-1.5">
              Your email (optional, only if you want a follow-up)
            </label>
            <input
              id="report-email"
              name="reporter_email"
              type="email"
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={reporterEmail}
              onChange={(e) => setReporterEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full sm:w-80 rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold transition-colors disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Submitting report...' : 'Submit report'}
            </button>
            <a
              href={mailtoHref}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm font-medium text-[#0F172A] hover:bg-slate-50 transition-colors"
            >
              <Mail className="w-4 h-4" /> Email instead
            </a>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm font-medium text-[#0F172A] hover:bg-slate-50"
            >
              {copied ? <Check className="w-4 h-4 text-[#10B981]" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied report' : 'Copy report details'}
            </button>
            <Link to="/disclaimer" className="text-xs font-medium text-[#4F46E5] hover:underline">
              Read safety disclaimer
            </Link>
          </div>
        </form>
      </section>
    </InfoPageLayout>
  );
}
