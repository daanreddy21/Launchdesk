import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { PublicLayout } from './PublicLayout';
import { useSettings } from '../context/SettingsContext';
import { usePageMeta } from '../lib/seo';

const LEGAL_NAV = [
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact Us' },
  { to: '/privacy-policy', label: 'Privacy Policy' },
  { to: '/terms', label: 'Terms & Conditions' },
  { to: '/disclaimer', label: 'Disclaimer' },
  { to: '/cookie-policy', label: 'Cookie Policy' },
  { to: '/faq', label: 'FAQ' },
  { to: '/report-job', label: 'Report a Job' },
];

export function InfoPageLayout({ title, subtitle, metaDescription, badge, currentPath, children }) {
  const { settings } = useSettings();

  usePageMeta({
    title: `${title} | ${settings.site_name}`,
    description: metaDescription || subtitle || settings.meta_description,
    canonicalPath: currentPath,
  });

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]">
          <Link to="/" className="hover:text-[#0F172A] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="text-[#0F172A] font-medium">{title}</span>
        </nav>

        <header className="bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8">
          {badge && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#EEF2FF] text-[#4F46E5] mb-3">
              {badge}
            </span>
          )}
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm text-[#64748B] mt-2 leading-relaxed">{subtitle}</p>
          )}
        </header>

        <article className="bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 space-y-6 text-sm text-[#334155] leading-relaxed">
          {children}
        </article>

        <nav
          aria-label="Information and legal pages"
          className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-3">
            More information &amp; policies
          </p>
          <div className="flex flex-wrap gap-2">
            {LEGAL_NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                  currentPath === item.to
                    ? 'bg-[#EEF2FF] border-[#4F46E5]/30 text-[#4F46E5]'
                    : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A] hover:border-[#4F46E5]/40'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      </div>
    </PublicLayout>
  );
}
