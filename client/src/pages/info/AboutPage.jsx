import { Link } from 'react-router-dom';
import { InfoPageLayout } from '../../components/InfoPageLayout';
import { useSettings } from '../../context/SettingsContext';
import { SITE_META } from '../../config/siteMeta';

export function AboutPage() {
  const { settings } = useSettings();

  return (
    <InfoPageLayout
      title={`About ${settings.site_name}`}
      subtitle="Every opening, one desk. Find it, track it, land it."
      badge="Independent job discovery"
      currentPath="/about"
    >
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#0F172A]">Why {settings.site_name} exists</h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          Students, fresh graduates, interns, and working professionals across India often have to
          dig through scattered social posts, broken redirects, and cluttered portals just to find
          an official career link. {settings.site_name} (operated by {SITE_META.operatorLegalName}{' '}
          from {SITE_META.registeredLocation}) brings open opportunities together in one clean,
          searchable place.
        </p>
        <p className="text-sm text-[#475569] leading-relaxed">
          We keep browsing simple and open: you never need to create an account, enter a password,
          or pay a fee to explore roles, save listings locally on your device, or head directly to
          the employer&rsquo;s application portal.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#0F172A]">How it helps job seekers</h2>
        <ul className="list-disc pl-5 space-y-2 text-sm text-[#475569] leading-relaxed">
          <li>
            <strong>Filter what fits:</strong> Narrow listings quickly by category, work mode
            (Remote, Hybrid, On-site), employment type, and experience level—from fresher and
            internship roles to experienced engineering and product positions.
          </li>
          <li>
            <strong>Browse by company:</strong> Visit the{' '}
            <Link to="/companies" className="text-[#4F46E5] font-medium hover:underline">
              Companies directory
            </Link>{' '}
            to view employers and jump straight to their active listings.
          </li>
          <li>
            <strong>Apply directly:</strong> Every active role highlights responsibilities,
            required skills, and an application link so you apply straight through the hiring
            organization&rsquo;s official channel rather than an unverified middleman.
          </li>
          <li>
            <strong>Follow updates your way:</strong> Keep track of roles in our optional{' '}
            <a
              href={SITE_META.whatsappCommunityUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#4F46E5] font-medium hover:underline"
            >
              WhatsApp Community
            </a>{' '}
            or subscribe to our live RSS feed (<code className="text-xs bg-slate-100 px-1 py-0.5 rounded">/jobs.rss</code>).
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#0F172A]">Transparency &amp; job safety</h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          {settings.site_name} is an independent discovery platform, not a recruitment agency or
          the hiring employer. Listings can close or change on short notice, so we always encourage
          verifying role details on the company&rsquo;s official career website and reporting any
          expired links or suspicious activity on our{' '}
          <Link to="/report-job" className="text-[#4F46E5] font-medium hover:underline">
            Report a Fake Job
          </Link>{' '}
          page.
        </p>
      </section>

      <section className="pt-4 border-t border-[#E2E8F0] flex flex-wrap gap-3">
        <Link
          to="/"
          className="px-4 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold transition-colors"
        >
          Browse open roles
        </Link>
        <Link
          to="/contact"
          className="px-4 py-2 rounded-xl border border-[#E2E8F0] text-xs font-medium text-[#0F172A] hover:bg-slate-50 transition-colors"
        >
          Contact us
        </Link>
      </section>
    </InfoPageLayout>
  );
}
