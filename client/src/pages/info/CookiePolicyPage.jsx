import { Link } from 'react-router-dom';
import { InfoPageLayout } from '../../components/InfoPageLayout';
import { useSettings } from '../../context/SettingsContext';
import { SITE_META } from '../../config/siteMeta';

export function CookiePolicyPage() {
  const { settings } = useSettings();

  return (
    <InfoPageLayout
      title="Cookie Policy"
      subtitle={`Effective date: ${SITE_META.policyEffectiveDate} · How cookies and browser storage are used on ${settings.site_name}.`}
      badge="Cookies & storage"
      currentPath="/cookie-policy"
    >
      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#0F172A]">1. Current browser storage usage</h2>
        <p>
          In its current codebase, {settings.site_name} does <strong>not</strong> set advertising
          cookies or third-party behavioral tracking cookies. Instead, the application uses standard
          browser storage (<code className="text-xs bg-slate-100 px-1 py-0.5 rounded">localStorage</code>{' '}
          and <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">sessionStorage</code>) for
          strictly functional purposes:
        </p>

        <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <th scope="col" className="py-2.5 px-4 font-semibold">Storage Key</th>
                <th scope="col" className="py-2.5 px-4 font-semibold">Type</th>
                <th scope="col" className="py-2.5 px-4 font-semibold">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              <tr>
                <td className="py-2.5 px-4 font-mono text-[#0F172A]">launchdesk_saved_jobs</td>
                <td className="py-2.5 px-4">localStorage</td>
                <td className="py-2.5 px-4">
                  Remembers job IDs you bookmarked using the Save button on your device.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-mono text-[#0F172A]">launchdesk_token</td>
                <td className="py-2.5 px-4">localStorage / sessionStorage</td>
                <td className="py-2.5 px-4">
                  Strictly for authenticated Admin Console sessions (<code className="font-mono">/admin/*</code>); not used for job seekers.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#0F172A]">
          2. Third-party &amp; Google AdSense cookies (when enabled)
        </h2>
        <p className="text-xs font-medium text-[#4F46E5] bg-[#EEF2FF] border border-[#4F46E5]/20 rounded-xl px-3.5 py-2.5">
          Status: {SITE_META.adsenseStatusNote}
        </p>
        <p>
          When Google AdSense or third-party advertising partners are enabled on{' '}
          {settings.site_name}, Google and its partners may place and read cookies (such as{' '}
          <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">__gads</code> and{' '}
          <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">__gpi</code>) or use
          advertising identifiers in your browser to serve and measure advertisements, prevent
          ad fraud, and (where permitted) personalize ads based on your visits to this or other
          websites. See{' '}
          <a
            href="https://policies.google.com/technologies/partner-sites"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#4F46E5] underline"
          >
            how Google uses information from sites or apps that use our services
          </a>{' '}
          for full details. Before personalized advertising cookies are set for visitors in regions
          governed by consent mandates (such as the EEA, UK, and Switzerland under Google&apos;s EU
          User Consent Policy), a Google-certified Consent Management Platform (CMP) will be used to
          obtain and respect your consent choices.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#0F172A]">3. Managing your preferences</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            You can clear or block cookies and{' '}
            <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">localStorage</code> via your
            browser&apos;s privacy settings at any time.
          </li>
          <li>
            When personalized advertising is active, you can manage or opt out via{' '}
            <a
              href="https://www.google.com/settings/ads"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#4F46E5] underline"
            >
              Google Ads Settings
            </a>{' '}
            or{' '}
            <a
              href="https://optout.aboutads.info/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#4F46E5] underline"
            >
              aboutads.info
            </a>
            .
          </li>
        </ul>
      </section>

      <p className="text-xs text-[#64748B]">
        For more details, review our{' '}
        <Link to="/privacy-policy" className="text-[#4F46E5] underline">
          Privacy Policy
        </Link>{' '}
        or contact{' '}
        <a href={`mailto:${SITE_META.contactEmail}`} className="text-[#4F46E5] underline">
          {SITE_META.contactEmail}
        </a>
        .
      </p>
    </InfoPageLayout>
  );
}
