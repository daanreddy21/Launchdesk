import { Link } from 'react-router-dom';
import { InfoPageLayout } from '../../components/InfoPageLayout';
import { useSettings } from '../../context/SettingsContext';
import { SITE_META } from '../../config/siteMeta';

export function TermsPage() {
  const { settings } = useSettings();

  return (
    <InfoPageLayout
      title="Terms and Conditions"
      subtitle={`Effective date: ${SITE_META.policyEffectiveDate} · Rules for using ${settings.site_name}.`}
      badge="Terms of use"
      currentPath="/terms"
    >
      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#0F172A]">1. Acceptance of terms</h2>
        <p>
          By accessing or using {settings.site_name} (operated by{' '}
          <strong>{SITE_META.operatorLegalName}</strong>), you agree to these Terms and Conditions
          and our{' '}
          <Link to="/privacy-policy" className="text-[#4F46E5] underline">
            Privacy Policy
          </Link>{' '}
          and{' '}
          <Link to="/disclaimer" className="text-[#4F46E5] underline">
            Disclaimer
          </Link>
          . If you do not agree, please discontinue use of the website.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#0F172A]">2. Nature of service</h2>
        <p>
          {settings.site_name} is an online job discovery platform that compiles and displays
          employment, internship, and fresher opportunities alongside links to external employer
          application portals. We do not act as an employment agency, recruiter, or party to any
          employment contract between candidates and employers.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#0F172A]">3. Acceptable use</h2>
        <p>You agree not to:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Attempt unauthorized access to the Admin Console, APIs, or database.</li>
          <li>
            Use automated scrapers, bots, or scripts in a way that degrades service availability or
            artificially inflates view or apply-click analytics.
          </li>
          <li>
            Submit false, abusive, or spam email addresses into the job-alert subscription form.
          </li>
          <li>
            Misrepresent affiliation with {settings.site_name} or use listings for fraudulent
            recruitment or fee collection.
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#0F172A]">4. Third-party links &amp; accuracy</h2>
        <p>
          Listings may contain links to third-party company career pages and external websites.{' '}
          {settings.site_name} does not control external websites and is not responsible for their
          availability, content, application workflows, or hiring decisions. Job details, salaries,
          and deadlines can change without notice.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#0F172A]">5. Intellectual property &amp; trademarks</h2>
        <p>
          Company names, logos, and trademarks displayed in listings belong to their respective
          owners and are shown solely to identify the hiring organization. Platform code, branding,
          and original text on {settings.site_name} belong to{' '}
          <strong>{SITE_META.operatorLegalName}</strong> (subject to applicable open-source
          licenses where noted).
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#0F172A]">6. Limitation of liability</h2>
        <p>
          To the fullest extent permitted by applicable law, {settings.site_name} and{' '}
          <strong>{SITE_META.operatorLegalName}</strong> are provided on an &ldquo;as is&rdquo;
          and &ldquo;as available&rdquo; basis without warranties of any kind, and shall not be
          liable for any indirect, incidental, or consequential damages arising from reliance on job
          listings or external application links.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#0F172A]">7. Governing law &amp; contact</h2>
        <p>
          These Terms are governed by the laws of India, with disputes subject to the courts in{' '}
          <strong>{SITE_META.governingJurisdiction}</strong>. Questions may be sent to{' '}
          <a href={`mailto:${SITE_META.contactEmail}`} className="text-[#4F46E5] underline">
            {SITE_META.contactEmail}
          </a>
          .
        </p>
      </section>
    </InfoPageLayout>
  );
}
