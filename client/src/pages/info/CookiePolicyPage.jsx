import { InfoPageLayout } from '../../components/InfoPageLayout';
import { useSettings } from '../../context/SettingsContext';
import { SITE_META } from '../../config/siteMeta';

export function CookiePolicyPage() {
  const { settings } = useSettings();

  return (
    <InfoPageLayout
      title="Cookie Policy"
      subtitle={`Effective ${SITE_META.policyEffectiveDate} · Clear summary of browser storage and cookies on ${settings.site_name}`}
      badge="Cookies & browser storage"
      currentPath="/cookie-policy"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">
          1. How {settings.site_name} Uses Browser Storage Today
        </h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          For regular visitors and job seekers, {settings.site_name} does not currently set
          marketing, analytics, or advertising cookies in your browser. Instead, we rely only on
          minimal local browser storage to keep essential bookmarking and administrative sign-in
          features working.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">2. Specific Storage Keys Used</h2>
        <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
          <table className="w-full text-left text-xs text-[#475569]">
            <thead className="bg-[#F8FAFC] text-[#0F172A] border-b border-[#E2E8F0]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Storage Key</th>
                <th className="px-4 py-2.5 font-semibold">Where</th>
                <th className="px-4 py-2.5 font-semibold">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              <tr>
                <td className="px-4 py-2.5 font-mono text-[#0F172A]">launchdesk_saved_jobs</td>
                <td className="px-4 py-2.5">localStorage</td>
                <td className="px-4 py-2.5">
                  Functional — stores job IDs you bookmark locally on your device without needing an
                  account.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-mono text-[#0F172A]">launchdesk_token</td>
                <td className="px-4 py-2.5">localStorage / sessionStorage</td>
                <td className="px-4 py-2.5">
                  Essential (Admin only) — keeps an authorized administrator signed into the admin
                  console.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">
          3. Third-Party Links, WhatsApp &amp; Future Advertising
        </h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          We do not currently run Google Analytics, Meta Pixel, or third-party ad-tracking scripts
          on {settings.site_name}. If you follow a link to an employer&rsquo;s career portal or join
          our optional WhatsApp Community, those external websites and apps may set their own
          cookies or storage under their own policies.
        </p>
        <p className="text-sm text-[#475569] leading-relaxed">{SITE_META.adsenseStatusNote}</p>
        <p className="text-sm text-[#475569] leading-relaxed">
          If Google AdSense or another advertising service is introduced in the future, this Cookie
          Policy and any applicable visitor consent controls will be updated before live ads are
          enabled.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">4. Managing Your Browser Storage</h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          You can clear <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">localStorage</code>{' '}
          and cookies anytime in your browser&rsquo;s privacy or site-data settings. Clearing local
          storage will also remove your locally bookmarked jobs list. Questions? Write to{' '}
          <a href={`mailto:${SITE_META.contactEmail}`} className="text-[#4F46E5] underline">
            {SITE_META.contactEmail}
          </a>
          .
        </p>
      </section>
    </InfoPageLayout>
  );
}
