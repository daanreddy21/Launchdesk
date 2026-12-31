import { Link } from 'react-router-dom';
import { ArrowLeft, Building2, Compass } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { useSettings } from '../context/SettingsContext';
import { usePageMeta } from '../lib/seo';

export function NotFoundPage() {
  const { settings } = useSettings();

  usePageMeta({
    title: `Page not found | ${settings.site_name}`,
    description: 'The requested page or job opening could not be found on Launchdesk.',
    noindex: true,
  });

  return (
    <PublicLayout>
      <div className="max-w-xl mx-auto px-4 py-16 sm:py-24 text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center mx-auto mb-4">
          <Compass className="w-6 h-6" aria-hidden="true" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">404 · Page not found</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-2">
          We couldn&apos;t find that page
        </h1>
        <p className="text-sm text-[#64748B] mt-2 leading-relaxed">
          The link may have moved or the job opening may no longer be available.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Browse open jobs
          </Link>
          <Link
            to="/companies"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-sm font-medium text-[#0F172A] transition-colors"
          >
            <Building2 className="w-4 h-4 text-[#64748B]" /> Explore companies
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
