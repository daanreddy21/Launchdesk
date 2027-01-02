import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MessageCircle, Flag, Copy, Check } from 'lucide-react';
import { InfoPageLayout } from '../../components/InfoPageLayout';
import { useSettings } from '../../context/SettingsContext';
import { SITE_META } from '../../config/siteMeta';

export function ContactPage() {
  const { settings } = useSettings();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('General inquiry');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  const buildMailtoHref = () => {
    const subject = `[${settings.site_name}] ${topic}${name ? ` — ${name}` : ''}`;
    const body = [
      `Name: ${name || '(not provided)'}`,
      `Reply Email: ${email || '(not provided)'}`,
      `Topic: ${topic}`,
      '',
      message || '(Please write your message here)',
    ].join('\n');
    return `mailto:${SITE_META.contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SITE_META.contactEmail);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard denials
    }
  };

  return (
    <InfoPageLayout
      title="Contact Us"
      subtitle="Reach out for listing corrections, privacy requests, feedback, or community support."
      badge="Support & inquiries"
      currentPath="/contact"
    >
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3">
          <div className="flex items-center gap-2 text-[#0F172A] font-semibold">
            <Mail className="w-4 h-4 text-[#4F46E5]" aria-hidden="true" />
            <span>Email support</span>
          </div>
          <p className="text-xs text-[#64748B]">
            For general questions, employer corrections, or privacy/data deletion requests:
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`mailto:${SITE_META.contactEmail}`}
              className="text-sm font-semibold text-[#4F46E5] hover:underline break-all"
            >
              {SITE_META.contactEmail}
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#0F172A] hover:bg-slate-50"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3">
          <div className="flex items-center gap-2 text-[#0F172A] font-semibold">
            <MessageCircle className="w-4 h-4 text-[#10B981]" aria-hidden="true" />
            <span>WhatsApp community</span>
          </div>
          <p className="text-xs text-[#64748B] leading-relaxed">
            Discover the latest job openings, internships and career opportunities by joining our WhatsApp community. Get job updates in one place without creating an account on Launchdesk.
          </p>
          <a
            href={SITE_META.whatsappCommunityUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#D1FAE5]/60 border border-[#10B981]/30 text-xs font-semibold text-[#065F46] hover:bg-[#D1FAE5]"
          >
            <MessageCircle className="w-4 h-4 text-[#10B981]" aria-hidden="true" />
            Join WhatsApp Community
          </a>
        </div>
      </section>

      <section className="space-y-4 pt-2 border-t border-[#E2E8F0]">
        <div>
          <h2 className="text-base font-bold text-[#0F172A]">Draft an email message</h2>
          <p className="text-xs text-[#64748B] mt-1">
            This form opens your email client pre-addressed to{' '}
            <span className="font-medium text-[#0F172A]">{SITE_META.contactEmail}</span>—no message
            data is stored on our servers when you compose here.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="contact-name" className="block text-xs font-medium text-[#64748B] mb-1.5">
              Your name
            </label>
            <input
              id="contact-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A]"
            />
          </div>
          <div>
            <label htmlFor="contact-email" className="block text-xs font-medium text-[#64748B] mb-1.5">
              Your email
            </label>
            <input
              id="contact-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="contact-topic" className="block text-xs font-medium text-[#64748B] mb-1.5">
            Topic
          </label>
          <select
            id="contact-topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full sm:w-72 rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A] bg-white"
          >
            <option value="General inquiry">General inquiry</option>
            <option value="Employer listing update or removal">Employer listing update or removal</option>
            <option value="Privacy or data deletion request">Privacy or data deletion request</option>
            <option value="Report a broken link">Report a broken link</option>
          </select>
        </div>

        <div>
          <label htmlFor="contact-message" className="block text-xs font-medium text-[#64748B] mb-1.5">
            Message
          </label>
          <textarea
            id="contact-message"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share details, job link, or your question..."
            className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href={buildMailtoHref()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold transition-colors"
          >
            <Mail className="w-4 h-4" /> Open in email app
          </a>
          <Link
            to="/report-job"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-xs font-medium text-[#0F172A] hover:bg-slate-50"
          >
            <Flag className="w-3.5 h-3.5 text-rose-500" /> Report a suspicious job
          </Link>
        </div>
      </section>

      <section className="pt-4 border-t border-[#E2E8F0] text-xs text-[#64748B] space-y-1">
        <p>
          <strong className="text-[#0F172A]">Operator:</strong> {SITE_META.operatorLegalName}
        </p>
        <p>
          <strong className="text-[#0F172A]">Location:</strong> {SITE_META.registeredLocation}
        </p>
        <p>
          <strong className="text-[#0F172A]">Privacy / Grievance Contact:</strong>{' '}
          {SITE_META.grievanceOfficerName} ({SITE_META.contactEmail})
        </p>
      </section>
    </InfoPageLayout>
  );
}
