import { InfoPageLayout } from '../../components/InfoPageLayout';
import { useSettings } from '../../context/SettingsContext';
import { SITE_META } from '../../config/siteMeta';

export function PrivacyPolicyPage() {
  const { settings } = useSettings();

  return (
    <InfoPageLayout
      title="Privacy Policy"
      subtitle={`Effective ${SITE_META.policyEffectiveDate} · How ${settings.site_name} handles data, browser storage, and external services`}
      badge="Privacy & data protection"
      currentPath="/privacy-policy"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">1. Overview</h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          {settings.site_name} (operated by {SITE_META.operatorLegalName}, based in{' '}
          {SITE_META.registeredLocation}) is an independent job discovery website. Job seekers can
          browse listings, filter roles, view company pages, and open official application links
          without creating an account or sharing a password.
        </p>
        <p className="text-sm text-[#475569] leading-relaxed">
          This policy explains strictly what information {settings.site_name} collects today, how it
          is used and stored, what stays on your own device, and how optional third-party services
          like WhatsApp and external employer portals operate separately from us.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0F172A]">2. Information We Collect</h2>
        <ul className="list-disc pl-5 space-y-2 text-sm text-[#475569] leading-relaxed">
          <li>
            <strong>No account details or phone-number forms for job seekers:</strong> We do not
            require registration to browse jobs, and our website does not collect phone numbers
            through any job alert subscription form.
          </li>
          <li>
            <strong>Fake or suspicious job reports (voluntary):</strong> If you submit a report on{' '}
            <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">/report-job</code>, we store
            the job reference you entered, your selected reason, any optional description or evidence
            you provide, and your email address only if you choose to leave one for follow-up.
          </li>
          <li>
            <strong>Contact Us messages:</strong> The{' '}
            <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">/contact</code> page opens a
            pre-filled draft in your own email app addressed to{' '}
            <a href={`mailto:${SITE_META.contactEmail}`} className="text-[#4F46E5] underline">
              {SITE_META.contactEmail}
            </a>
            . Typing into that helper form does not transmit or save anything on our servers unless
            you send the email yourself, in which case standard email correspondence applies.
          </li>
          <li>
            <strong>Discontinued email job alerts (historical records only):</strong> Email-based job
            alert subscriptions (&ldquo;Save this search&rdquo;) have been discontinued, and our
            platform no longer accepts new email alert submissions. Previously submitted email
            addresses and saved search filter preferences remain in our database solely until
            cleared or deleted upon request (see Sections 6 and 9).
          </li>
          <li>
            <strong>Aggregate job view and click counts:</strong> When a listing is opened or an
            external apply link is clicked, we increment basic aggregate counts (such as view and
            apply-click totals and broad referral source categories like Search, Direct, Social, or
            RSS). These counters do not create personal user profiles.
          </li>
          <li>
            <strong>Technical security &amp; rate-limiting data:</strong> Our hosting infrastructure
            and backend server may briefly process your IP address, request route, browser user
            agent, and timestamp in temporary server logs and short-lived in-memory rate-limit
            counters to protect the website from automated abuse and keep services running safely.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">
          3. Browser Storage (Stored Locally on Your Device)
        </h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          {settings.site_name} does not set third-party tracking or advertising cookies for job
          seekers. Two functional browser storage keys may be used locally in your browser:
        </p>
        <ul className="list-disc pl-5 space-y-2 text-sm text-[#475569] leading-relaxed">
          <li>
            <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">launchdesk_saved_jobs</code>{' '}
            (stored in <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">localStorage</code>
            ): Saves the IDs of jobs you bookmark on your own device so your Saved list stays
            available across visits. This list is never linked to an account on our servers.
          </li>
          <li>
            <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">launchdesk_token</code>{' '}
            (stored in <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">localStorage</code>{' '}
            or <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">sessionStorage</code>):
            Used strictly when an authorized site administrator signs into the admin console.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">
          4. Where Information Is Stored &amp; Third-Party Services
        </h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          Platform data (published job listings, company records, fake-job reports, aggregate
          analytics counts, and any previously collected alert records) is stored in PostgreSQL
          hosted on <strong>Neon</strong>. Publicly displayed company logos and job banners are
          stored in <strong>Neon Object Storage</strong>. Our web frontend and API run on third-party
          cloud hosting providers (such as Vercel and Render or our configured backend host).
        </p>
        <p className="text-sm text-[#475569] leading-relaxed">
          We do not sell or rent user email addresses or submitted report details to data brokers or
          outside marketers. Information is disclosed only where reasonably required to operate the
          service, investigate abuse, or respond to a lawful request under applicable Indian law.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">
          5. Optional WhatsApp Community &amp; External Application Links
        </h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          Job updates are shared through our optional <strong>WhatsApp Community</strong>. Joining
          is completely voluntary—you do not need to join WhatsApp to use {settings.site_name}.
          WhatsApp is an independent third-party service governed by WhatsApp&rsquo;s own Privacy
          Policy and Terms of Service. Depending on your personal WhatsApp settings and group
          interactions, WhatsApp may process or display your phone number, profile name, or activity
          to administrators or other participants. You can leave the WhatsApp community at any time
          using WhatsApp&rsquo;s built-in controls.
        </p>
        <p className="text-sm text-[#475569] leading-relaxed">
          Similarly, clicking &ldquo;Apply on company site&rdquo; sends you to an employer&rsquo;s
          external website or careers portal. Any resume, contact details, or forms you submit on an
          external site are governed solely by that organization&rsquo;s own privacy policy.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">
          6. Data Retention &amp; Deletion of Historical Records
        </h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          We retain submitted fake-job reports only as long as reasonably needed to investigate
          listing quality, resolve safety concerns, and prevent repeat spam. Temporary rate-limiting
          entries expire automatically in server memory.
        </p>
        <p className="text-sm text-[#475569] leading-relaxed">
          For users who previously submitted an email address before email-based job alerts were
          discontinued: we retain those historical records only until administrative cleanup is
          completed or you ask us to remove them. If you previously subscribed and want your record
          removed immediately, please email{' '}
          <a href={`mailto:${SITE_META.contactEmail}`} className="text-[#4F46E5] underline">
            {SITE_META.contactEmail}
          </a>{' '}
          with the subject &ldquo;Delete My Data&rdquo; and we will erase any matching entry.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">
          7. Advertising Status &amp; Google AdSense
        </h2>
        <p className="text-sm text-[#475569] leading-relaxed">{SITE_META.adsenseStatusNote}</p>
        <p className="text-sm text-[#475569] leading-relaxed">
          {settings.site_name} may introduce Google AdSense or other advertising in the future to
          support keeping the platform free. Before any advertising scripts or third-party ad cookies
          are activated, we will update this Privacy Policy, our Cookie Policy, and any required
          consent controls so you know clearly how advertising works and what choices you have.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">8. Security Safeguards</h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          We use reasonable technical safeguards—including HTTPS/TLS transport encryption,
          parameterized database queries, input validation, and role-restricted admin access—to help
          protect stored data. Because no online system or storage provider can guarantee absolute
          security, please avoid submitting sensitive personal documents through public report or
          contact forms.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">
          9. Your Choices &amp; Privacy Contact (India)
        </h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          You can clear your saved jobs anytime by clearing your browser&rsquo;s site storage, leave
          the WhatsApp community whenever you choose, and contact us to confirm, update, or delete
          any optional email address you previously shared (including historical job-alert records
          or optional report follow-up emails).
        </p>
        <p className="text-sm text-[#475569] leading-relaxed">
          This website is primarily intended for adult students, graduates, and job seekers; we do
          not knowingly collect personal information from children. To raise a privacy question,
          data deletion request, or grievance—including inquiries aligned with India&rsquo;s Digital
          Personal Data Protection framework—please contact:
        </p>
        <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-sm text-[#475569] space-y-1">
          <p>
            <strong className="text-[#0F172A]">Privacy / Grievance Contact:</strong>{' '}
            {SITE_META.grievanceOfficerName}
          </p>
          <p>
            <strong className="text-[#0F172A]">Email:</strong>{' '}
            <a href={`mailto:${SITE_META.contactEmail}`} className="text-[#4F46E5] underline">
              {SITE_META.contactEmail}
            </a>
          </p>
          <p>
            <strong className="text-[#0F172A]">Operating Location:</strong>{' '}
            {SITE_META.registeredLocation}
          </p>
        </div>
      </section>
    </InfoPageLayout>
  );
}
