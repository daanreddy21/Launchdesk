import { Link } from 'react-router-dom';
import { InfoPageLayout } from '../../components/InfoPageLayout';
import { useSettings } from '../../context/SettingsContext';
import { SITE_META } from '../../config/siteMeta';

export function PrivacyPolicyPage() {
  const { settings } = useSettings();

  return (
    <InfoPageLayout
      title="Privacy Policy"
      subtitle={`Effective date: ${SITE_META.policyEffectiveDate} · How ${settings.site_name} handles information.`}
      badge="Legal & privacy"
      currentPath="/privacy-policy"
    >
      <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 space-y-1">
        <p className="font-semibold">Pre-launch legal &amp; configuration notice</p>
        <p>
          Bracketed fields (such as operator name, effective date, retention schedule, and grievance
          officer details) are configuration placeholders in{' '}
          <code>client/src/config/siteMeta.js</code> and should be completed and reviewed under
          applicable Indian law (including the Digital Personal Data Protection Act, 2023) before
          public launch.
        </p>
      </div>

      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#0F172A]">1. Who operates {settings.site_name}</h2>
        <p>
          {settings.site_name} is operated by <strong>{SITE_META.operatorLegalName}</strong>, located
          at <strong>{SITE_META.registeredLocation}</strong>. You can browse job listings on{' '}
          {settings.site_name} without creating an account or signing in.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#0F172A]">2. Information we actually collect</h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>Job Alert Subscriptions (voluntary):</strong> If you submit the &ldquo;Save this
            search&rdquo; / Job Alerts form, we collect your <strong>email address</strong>, your
            optional search keywords, selected filter criteria (job type, work mode, experience
            level, category, location), and the submission timestamp.
          </li>
          <li>
            <strong>Saved Jobs in Browser Storage:</strong> When you click <em>Save</em> on a job
            listing, the job ID is stored locally in your browser&apos;s{' '}
            <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">localStorage</code> (key:{' '}
            <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">launchdesk_saved_jobs</code>
            ). This list is not uploaded to or stored on our servers.
          </li>
          <li>
            <strong>Aggregate Listing Telemetry:</strong> When you open a job details page or click{' '}
            <em>Apply on company site</em>, {settings.site_name} increments aggregate view and
            apply-click counters and records a non-personal event containing the job ID, event type
            (<code className="text-xs bg-slate-100 px-1 py-0.5 rounded">view</code> or{' '}
            <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">apply_click</code>), referral
            source category (such as Search, Direct, Social, or RSS), and timestamp. We do not
            store user IDs, names, or personal profiles in these analytics records.
          </li>
          <li>
            <strong>Admin Console Accounts (administrators only):</strong> For authorized site
            administrators and editors, we store account email addresses, bcrypt-hashed passwords,
            and role assignments (<code className="text-xs bg-slate-100 px-1 py-0.5 rounded">Owner</code>{' '}
            or <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">Editor</code>), and store
            an authentication token (<code className="text-xs bg-slate-100 px-1 py-0.5 rounded">launchdesk_token</code>)
            in browser storage during active admin sessions.
          </li>
          <li>
            <strong>Standard Infrastructure &amp; Font Requests:</strong> Our hosting, database, and
            object storage providers, as well as Google Fonts (used to load the Inter typeface),
            automatically receive standard HTTP metadata (such as IP address and browser user-agent)
            when your browser requests pages or assets.
          </li>
          <li>
            <strong>Direct Emails &amp; Reports:</strong> If you email{' '}
            <a href={`mailto:${SITE_META.contactEmail}`} className="text-[#4F46E5] underline">
              {SITE_META.contactEmail}
            </a>{' '}
            or join our external WhatsApp community, your email or message is handled by your email
            provider or WhatsApp under their respective privacy policies.
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#0F172A]">3. How we use and store information</h2>
        <p>
          Database records (job listings, company profiles, aggregate view/click events, and
          voluntarily submitted job alert emails) are stored in PostgreSQL hosted on Neon. Uploaded
          company logos and job cover images are stored in Neon Object Storage.
        </p>
        <p>
          We use collected information solely to display job openings, maintain basic listing
          performance counts, store your requested job-alert criteria, respond to support or removal
          requests, and secure the Admin Console. We do not sell your personal information.
        </p>
        <p className="text-xs text-[#64748B]">
          Note: Automated email delivery for saved job alerts is not yet active in the current
          version of the platform.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#0F172A]">4. Cookies &amp; internal analytics</h2>
        <p>
          Currently, {settings.site_name} does <strong>not</strong> set third-party advertising
          cookies or third-party behavioral analytics scripts (such as Google Analytics) in its
          application code. Essential client-side state uses browser{' '}
          <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">localStorage</code> /{' '}
          <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">sessionStorage</code> as
          described above. See our{' '}
          <Link to="/cookie-policy" className="text-[#4F46E5] underline">
            Cookie Policy
          </Link>{' '}
          for full details.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#0F172A]">
          5. Google AdSense, advertising identifiers &amp; personalized ads (when enabled)
        </h2>
        <p className="text-xs font-medium text-[#4F46E5] bg-[#EEF2FF] border border-[#4F46E5]/20 rounded-xl px-3.5 py-2.5">
          Status: {SITE_META.adsenseStatusNote}
        </p>
        <p>
          If and when Google AdSense is enabled on {settings.site_name}:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            Third-party vendors, including Google, may use cookies or mobile/browser advertising
            identifiers to serve ads based on a user&apos;s prior visits to this website or other
            websites on the internet.
          </li>
          <li>
            Google&apos;s use of advertising cookies enables it and its partners to serve personalized
            or non-personalized advertisements based on your visits to this site and/or other sites.
            Learn more in Google&apos;s notice on{' '}
            <a
              href="https://policies.google.com/technologies/partner-sites"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#4F46E5] underline"
            >
              how Google uses information from sites or apps that use our services
            </a>
            .
          </li>
          <li>
            Where required by regional law or Google&apos;s EU User Consent Policy (including visitors
            in the EEA, UK, and Switzerland), personalized advertising cookies will only be used
            after valid user consent is collected through a Google-certified Consent Management
            Platform (CMP), and users may revoke or update consent preferences at any time.
          </li>
          <li>
            Users may opt out of personalized advertising by visiting{' '}
            <a
              href="https://www.google.com/settings/ads"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#4F46E5] underline"
            >
              Google Ads Settings
            </a>{' '}
            or by visiting{' '}
            <a
              href="https://optout.aboutads.info/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#4F46E5] underline"
            >
              www.aboutads.info
            </a>
            .
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#0F172A]">6. Your privacy choices</h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>Bookmarks:</strong> Remove individual saved jobs or click <em>Clear all saved</em>{' '}
            inside the Saved jobs drawer, or clear browser site data at any time.
          </li>
          <li>
            <strong>Alert Emails:</strong> Because automated self-serve unsubscribe links are not
            yet implemented, you may request access to or deletion of your saved job-alert record at
            any time by emailing{' '}
            <a href={`mailto:${SITE_META.contactEmail}`} className="text-[#4F46E5] underline">
              {SITE_META.contactEmail}
            </a>
            .
          </li>
          <li>
            <strong>Browser Controls:</strong> You can block or delete cookies and site storage in
            your browser settings, and manage ad personalization preferences once advertising is
            enabled.
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#0F172A]">7. Data retention &amp; deletion</h2>
        <p>
          Saved job-alert subscriptions in the database are currently retained until you request
          deletion by contacting{' '}
          <a href={`mailto:${SITE_META.contactEmail}`} className="text-[#4F46E5] underline">
            {SITE_META.contactEmail}
          </a>{' '}
          (or until an automated retention schedule of{' '}
          <strong>[RETENTION_PERIOD — e.g., 12 months]</strong> is configured). Aggregate job view
          and apply-click counts do not contain personal user identities and remain attached to
          listings until the listing is deleted.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#0F172A]">8. External websites &amp; employers</h2>
        <p>
          Job listings link to external employer career portals, application forms, or third-party
          websites. Once you leave {settings.site_name}, your application data and privacy are
          governed by that third party&apos;s privacy policy, not ours.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#0F172A]">9. Contact for privacy requests</h2>
        <p>
          For privacy questions, access or deletion requests, or grievance inquiries, contact:
        </p>
        <ul className="list-none space-y-1 text-xs text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
          <li>
            <strong>Email:</strong>{' '}
            <a href={`mailto:${SITE_META.contactEmail}`} className="text-[#4F46E5] underline">
              {SITE_META.contactEmail}
            </a>
          </li>
          <li>
            <strong>Grievance / Privacy Contact:</strong> {SITE_META.grievanceOfficerName}
          </li>
          <li>
            <strong>Operator:</strong> {SITE_META.operatorLegalName} ({SITE_META.registeredLocation})
          </li>
        </ul>
      </section>
    </InfoPageLayout>
  );
}
