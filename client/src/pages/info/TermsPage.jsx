import { InfoPageLayout } from '../../components/InfoPageLayout';
import { useSettings } from '../../context/SettingsContext';
import { SITE_META } from '../../config/siteMeta';

export function TermsPage() {
  const { settings } = useSettings();

  return (
    <InfoPageLayout
      title="Terms & Conditions"
      subtitle={`Effective ${SITE_META.policyEffectiveDate} · Straightforward terms for using ${settings.site_name}`}
      badge="Terms of use"
      currentPath="/terms"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">1. Using {settings.site_name}</h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          By accessing or using {settings.site_name} (operated by {SITE_META.operatorLegalName} in{' '}
          {SITE_META.registeredLocation}), you agree to these Terms &amp; Conditions. If you do not
          agree with them, please stop using the website.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">
          2. Independent Job Discovery Platform
        </h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          {settings.site_name} is an independent job discovery and listing platform. Unless
          explicitly noted otherwise, {settings.site_name} is not the hiring employer, staffing
          agency, or recruiter for the companies listed on the site, and we do not conduct hiring
          interviews or make selection decisions on behalf of employers.
        </p>
        <p className="text-sm text-[#475569] leading-relaxed">
          Clicking &ldquo;Apply on company site&rdquo; redirects you to external employer career
          pages or third-party application portals outside our control. Those third-party websites
          have their own terms, privacy policies, and recruitment processes.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">
          3. Listing Accuracy &amp; No Guarantee of Employment
        </h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          Job openings, salaries, eligibility requirements, locations, and closing dates can change
          or close without advance notice from hiring organizations. Before applying or taking major
          career steps, always confirm role details directly on the hiring company&rsquo;s official
          website. {settings.site_name} cannot guarantee interviews, shortlisting, internship
          selection, or job offers.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">4. Optional WhatsApp Community</h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          We maintain an optional external WhatsApp Community where job updates may be shared.
          Participation is voluntary, subject to WhatsApp&rsquo;s own terms of service and
          community standards, and you are free to leave at any time. Please engage respectfully and
          never share confidential personal documents or unsolicited promotions in the group.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">5. Acceptable Use</h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          You agree not to misuse {settings.site_name}. In particular, you may not:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#475569] leading-relaxed">
          <li>
            Use automated bots or aggressive scrapers that overload or disrupt the website or its
            APIs.
          </li>
          <li>
            Submit misleading, abusive, or fabricated information through the &ldquo;Report a Fake
            Job&rdquo; form or contact channels.
          </li>
          <li>
            Attempt unauthorized access to administrative pages, databases, or hosting systems.
          </li>
          <li>
            Republish or misrepresent {settings.site_name} listings or branding as your own without
            permission.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">
          6. Company Names &amp; Intellectual Property
        </h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          Company names, logos, and trademarks shown alongside job listings remain the property of
          their respective owners and are used solely to help job seekers identify the hiring
          organization and navigate to its official opening. Any original site layout, code, and
          editorial formatting on {settings.site_name} belong to {SITE_META.operatorLegalName}.
          Employers who wish to update, correct, or remove a listing may contact{' '}
          <a href={`mailto:${SITE_META.contactEmail}`} className="text-[#4F46E5] underline">
            {SITE_META.contactEmail}
          </a>
          .
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">7. Responsibility &amp; Governing Law</h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          We work to keep {settings.site_name} reliable and helpful, though listings and external
          links are provided on an informational basis without promises of uninterrupted uptime or
          hiring results. Nothing in these terms limits or overrides any mandatory consumer or legal
          rights you hold under applicable law.
        </p>
        <p className="text-sm text-[#475569] leading-relaxed">
          These terms are governed by the laws of India, with primary operating jurisdiction in{' '}
          {SITE_META.governingJurisdiction}.
        </p>
      </section>
    </InfoPageLayout>
  );
}
