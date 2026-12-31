import { Link } from 'react-router-dom';
import { InfoPageLayout } from '../../components/InfoPageLayout';
import { useSettings } from '../../context/SettingsContext';
import { SITE_META } from '../../config/siteMeta';

const FAQS = [
  {
    q: 'Do job seekers need to create an account or sign in?',
    a: 'No. Launchdesk requires zero sign-up for job seekers. You can search, filter, bookmark roles, and follow official apply links directly.',
  },
  {
    q: 'Does Launchdesk charge any fee to apply for jobs or internships?',
    a: 'No. Launchdesk is free for job seekers. Never pay money, security deposits, or training fees to any recruiter or third party claiming to represent a listing found online.',
  },
  {
    q: 'How do applications work?',
    a: 'Launchdesk is a job discovery platform. Clicking "Apply on company site" redirects you to the external application link or email configured for that listing. Your resume and application details are submitted directly to the hiring organization, not stored on Launchdesk.',
  },
  {
    q: 'Where are my "Saved" jobs stored?',
    a: 'Bookmarked jobs are stored strictly in your own web browser’s localStorage. Clearing your browser storage or switching devices will reset your saved list.',
  },
  {
    q: 'How do Job Alerts work right now?',
    a: 'When you submit your email in the "Save this search" / Alerts modal, your email address and selected filters are saved in our database. Note that automated alert email delivery is not yet active in the current release—you can subscribe to our live RSS feed (/jobs.rss) for real-time updates or email us to remove your saved alert record.',
  },
  {
    q: 'Does Launchdesk guarantee interviews or job placement?',
    a: 'No. Launchdesk provides job discovery listings for informational purposes and cannot guarantee shortlisting, interviews, or employment outcomes.',
  },
  {
    q: 'How can I report a fake, expired, or suspicious job listing?',
    a: 'Please use our Report a Fake or Suspicious Job page (/report-job) or email us directly so we can review and remove misleading or expired openings.',
  },
  {
    q: 'How can a company update or remove its job listing?',
    a: `Company representatives can contact ${SITE_META.contactEmail} with the listing URL and official company domain email to request edits or removal.`,
  },
];

export function FaqPage() {
  const { settings } = useSettings();

  return (
    <InfoPageLayout
      title="Frequently Asked Questions"
      subtitle={`Common questions from freshers, interns, experienced candidates, and employers using ${settings.site_name}.`}
      badge="Help center"
      currentPath="/faq"
    >
      <div className="divide-y divide-[#E2E8F0]">
        {FAQS.map((item, idx) => (
          <section key={idx} className="py-5 first:pt-0 last:pb-0 space-y-1.5">
            <h2 className="text-base font-semibold text-[#0F172A]">{item.q}</h2>
            <p className="text-sm text-[#475569] leading-relaxed">{item.a}</p>
          </section>
        ))}
      </div>

      <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap gap-3">
        <Link
          to="/report-job"
          className="px-4 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold transition-colors"
        >
          Report a suspicious job
        </Link>
        <Link
          to="/contact"
          className="px-4 py-2 rounded-xl border border-[#E2E8F0] text-xs font-medium text-[#0F172A] hover:bg-slate-50"
        >
          Contact support
        </Link>
      </div>
    </InfoPageLayout>
  );
}
