import { Link } from 'react-router-dom';
import { InfoPageLayout } from '../../components/InfoPageLayout';
import { useSettings } from '../../context/SettingsContext';
import { SITE_META } from '../../config/siteMeta';

export function DisclaimerPage() {
  const { settings } = useSettings();

  return (
    <InfoPageLayout
      title="Disclaimer"
      subtitle={`Effective ${SITE_META.policyEffectiveDate} · Important guidance on job listings, external links, and hiring safety`}
      badge="Important notice"
      currentPath="/disclaimer"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">1. Discovery Purpose Only</h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          {settings.site_name} is an independent job discovery platform built to help students,
          fresh graduates, interns, and working professionals locate openings more easily. We
          publish structured summaries and direct links to third-party opportunities for general
          informational use.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">
          2. Third-Party Listings &amp; Changing Availability
        </h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          While we review and organize openings carefully and include a &ldquo;Last verified&rdquo;
          note where checked, we cannot continuously monitor every employer&rsquo;s internal hiring
          status. Employers may pause hiring, adjust eligibility criteria or compensation, or close
          an application link at any time without notifying {settings.site_name}.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">
          3. Verify Details on Official Company Portals
        </h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          When you click &ldquo;Apply on company site,&rdquo; you leave {settings.site_name} for
          the employer&rsquo;s website or designated recruitment portal. Before submitting personal
          information or relying on role specifics, always verify the job title, requirements, and
          instructions directly on that official source.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">
          4. Recruitment Fraud Warning — Never Pay for a Job
        </h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          {settings.site_name} does not charge candidates to browse openings, join our WhatsApp
          community, or apply for roles. Legitimate employers do not ask applicants for registration
          fees, refundable deposits, laptop/training fees, bank OTPs, or paid interview passes. Be
          cautious if anyone contacts you via unverified personal numbers or asks for money in the
          name of a listed company.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">
          5. No Guarantee of Employment or Update Timing
        </h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          Using {settings.site_name} or joining our optional WhatsApp Community does not guarantee
          shortlisting, interview calls, selection, or uninterrupted update timing. All hiring
          decisions rest strictly with the respective employers.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">6. Report Suspicious or Expired Jobs</h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          If you spot an expired link, incorrect job detail, or suspicious recruitment activity on{' '}
          {settings.site_name}, please{' '}
          <Link to="/report-job" className="text-[#4F46E5] font-medium underline">
            submit a report here
          </Link>{' '}
          or email{' '}
          <a href={`mailto:${SITE_META.contactEmail}`} className="text-[#4F46E5] underline">
            {SITE_META.contactEmail}
          </a>{' '}
          so we can investigate and take it down if needed.
        </p>
      </section>
    </InfoPageLayout>
  );
}
