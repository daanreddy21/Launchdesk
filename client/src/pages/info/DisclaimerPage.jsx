import { Link } from 'react-router-dom';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { InfoPageLayout } from '../../components/InfoPageLayout';
import { useSettings } from '../../context/SettingsContext';
import { SITE_META } from '../../config/siteMeta';

export function DisclaimerPage() {
  const { settings } = useSettings();

  return (
    <InfoPageLayout
      title="Disclaimer"
      subtitle={`Important information about job listings, third-party applications, and candidate safety on ${settings.site_name}.`}
      badge="Important notice"
      currentPath="/disclaimer"
    >
      <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-amber-950">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-xs leading-relaxed">
          <strong>Verify before applying:</strong> {settings.site_name} is an independent job
          discovery platform. Always confirm eligibility, deadlines, compensation, and recruiter
          authenticity directly on the hiring organization&apos;s official career website before
          submitting personal documents or attending interviews.
        </p>
      </div>

      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#0F172A]">1. Job discovery platform only</h2>
        <p>
          {settings.site_name} publishes job, internship, and fresher opportunity summaries for
          informational and career-discovery purposes. Unless explicitly stated otherwise,{' '}
          {settings.site_name} is not the hiring employer, does not conduct interviews, and is not a
          partner or authorized representative of the companies listed on the site.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#0F172A]">2. No guarantee of employment</h2>
        <p>
          Listing an opening on {settings.site_name} does <strong>not guarantee</strong> job
          availability, application review, interview shortlisting, salary figures, or an offer of
          employment. All hiring criteria, selection timelines, and final decisions rest solely with
          the respective employer.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#0F172A]">3. Verification through official company sources</h2>
        <p>
          Employers may close roles early, update role requirements, or modify application links at
          any time. Job seekers are strongly advised to verify all recruitment details through the
          company&apos;s official website, verified career domain, or official HR channels before
          proceeding.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#0F172A]">4. Anti-fraud &amp; zero-fee warning</h2>
        <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs text-[#475569] space-y-1.5 leading-relaxed">
            <p>
              {settings.site_name} does not charge candidates any registration, placement, or
              application fee.
            </p>
            <p>
              Never pay money, security deposits, training charges, or share bank/UPI OTPs with
              anyone promising a job or interview. If you encounter a suspicious listing,{' '}
              <Link to="/report-job" className="text-[#4F46E5] font-semibold underline">
                report it immediately
              </Link>
              .
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold text-[#0F172A]">5. Listing takedown or correction requests</h2>
        <p>
          If you represent a listed company and wish to update or remove a job posting, please email{' '}
          <a href={`mailto:${SITE_META.contactEmail}`} className="text-[#4F46E5] underline">
            {SITE_META.contactEmail}
          </a>{' '}
          from your official company email domain.
        </p>
      </section>
    </InfoPageLayout>
  );
}
