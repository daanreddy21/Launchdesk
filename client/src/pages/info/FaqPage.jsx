import { Link } from 'react-router-dom';
import { InfoPageLayout } from '../../components/InfoPageLayout';
import { useSettings } from '../../context/SettingsContext';
import { SITE_META } from '../../config/siteMeta';

const FAQS = [
  {
    q: 'Do job seekers need to create an account or sign in?',
    a: 'No. Launchdesk requires zero sign-up for job seekers. You can search, filter, bookmark jobs locally on your device, and open official company apply links directly.',
  },
  {
    q: 'Does Launchdesk charge any fee to apply for jobs or internships?',
    a: 'No. Browsing Launchdesk, joining our WhatsApp community, and applying through official job links are completely free. Never pay registration fees, security deposits, or training charges to anyone claiming to represent a job listing.',
  },
  {
    q: 'How do job updates via WhatsApp Community work?',
    a: 'Instead of email-based alert forms, we share job updates through the optional Launchdesk WhatsApp Community. Joining is voluntary, you do not submit your phone number to Launchdesk through any website form, and you can leave the WhatsApp community anytime. You can also follow newly published listings via our live RSS feed (/jobs.rss).',
  },
  {
    q: 'What happened to email job alerts ("Save this search")?',
    a: 'Email-based job alert subscriptions have been discontinued. If you previously entered an email address before alerts were retired and would like that record deleted immediately, please email launchdesk.jobs@gmail.com and we will remove it.',
  },
  {
    q: 'How do applications work?',
    a: 'Launchdesk is a job discovery platform. Clicking "Apply on company site" sends you to the external application link or hiring portal specified for that role. Your resume and application details go directly to the hiring organization rather than staying on Launchdesk.',
  },
  {
    q: 'Where are my "Saved" jobs stored?',
    a: 'Bookmarked jobs are stored only in your own web browser’s localStorage. Clearing your browser site data or opening Launchdesk on a different device will start a fresh saved list.',
  },
  {
    q: 'Does Launchdesk guarantee interviews or job placement?',
    a: 'No. Launchdesk organizes public job discovery links and cannot guarantee shortlisting, interview calls, or job offers. Always confirm final role terms on the hiring company’s official site.',
  },
  {
    q: 'How can I report a fake, expired, or suspicious job listing?',
    a: 'Please submit the listing on our Report a Fake or Suspicious Job page (/report-job) or write to us directly so we can review and remove misleading or expired posts.',
  },
  {
    q: 'How can an employer update or remove its listing?',
    a: `Company representatives can email ${SITE_META.contactEmail} from an official company email address with the listing link to request updates or removal.`,
  },
];

export function FaqPage() {
  const { settings } = useSettings();

  return (
    <InfoPageLayout
      title="Frequently Asked Questions"
      subtitle={`Helpful answers for students, freshers, experienced job seekers, and employers using ${settings.site_name}.`}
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
