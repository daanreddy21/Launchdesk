import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight, ShieldCheck, Compass } from 'lucide-react';
import { InfoPageLayout } from '../../components/InfoPageLayout';
import { useSettings } from '../../context/SettingsContext';
import { SITE_META } from '../../config/siteMeta';

export function AboutPage() {
  const { settings } = useSettings();

  return (
    <InfoPageLayout
      title={`About ${settings.site_name}`}
      subtitle={settings.tagline}
      metaDescription={`Learn how ${settings.site_name} helps freshers, interns, and experienced job seekers in India discover verified openings without sign-up walls.`}
      badge="Platform overview"
      currentPath="/about"
    >
      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#0F172A]">What is {settings.site_name}?</h2>
        <p>
          <strong>{settings.site_name}</strong> is a job discovery platform built to help freshers,
          graduates, interns, and experienced professionals in India find relevant career openings
          in one organized place—without mandatory account creation or login walls for job seekers.
        </p>
        <p>
          Every listing includes structured role details, work mode (Remote, Hybrid, On-site),
          experience level, compensation information (when provided), application deadlines, and
          direct links to the hiring company&apos;s application page.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#0F172A]">How it works</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
            <Compass className="w-5 h-5 text-[#4F46E5]" aria-hidden="true" />
            <h3 className="font-semibold text-[#0F172A] text-sm">Discover openings</h3>
            <p className="text-xs text-[#64748B]">
              Filter openings by job type, work mode, experience level, category, and location.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
            <CheckCircle2 className="w-5 h-5 text-[#10B981]" aria-hidden="true" />
            <h3 className="font-semibold text-[#0F172A] text-sm">Track locally</h3>
            <p className="text-xs text-[#64748B]">
              Bookmark jobs in your browser without creating an account or sharing personal resumes.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
            <ShieldCheck className="w-5 h-5 text-[#4F46E5]" aria-hidden="true" />
            <h3 className="font-semibold text-[#0F172A] text-sm">Apply directly</h3>
            <p className="text-xs text-[#64748B]">
              Follow each listing&apos;s official apply link to complete your application with the employer.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#0F172A]">Editorial independence &amp; operator details</h2>
        <p>
          {settings.site_name} is operated by <strong>{SITE_META.operatorLegalName}</strong>, based in{' '}
          <strong>{SITE_META.registeredLocation}</strong>. We are an independent job discovery
          platform and are not a recruitment agency, staffing firm, or partner of listed companies
          unless explicitly stated.
        </p>
        <p className="text-xs text-[#64748B] bg-amber-50 border border-amber-200 rounded-xl p-3.5">
          Configuration note: Replace the bracketed operator name and location placeholders in{' '}
          <code>client/src/config/siteMeta.js</code> with your verified business or individual
          operator details before launch.
        </p>
      </section>

      <div className="pt-2 flex flex-wrap gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold transition-colors"
        >
          Browse open jobs <ArrowRight className="w-3.5 h-3.5" />
        </Link>
        <Link
          to="/contact"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-medium text-[#0F172A] transition-colors"
        >
          Contact us
        </Link>
      </div>
    </InfoPageLayout>
  );
}
