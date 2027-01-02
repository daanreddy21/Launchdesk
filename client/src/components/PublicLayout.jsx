import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Bookmark, Rss, Mail, MessageCircle, Menu, X } from 'lucide-react';
import { LaunchdeskLogo } from './LaunchdeskLogo';
import { SavedJobsDrawer } from './SavedJobsDrawer';
import { useSavedJobs } from '../context/SavedJobsContext';
import { useSettings } from '../context/SettingsContext';
import { getRssUrl } from '../lib/api';
import { SITE_META } from '../config/siteMeta';

export function PublicLayout({ children }) {
  const { savedIds, setDrawerOpen } = useSavedJobs();
  const { settings } = useSettings();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <a
        href="#main-content"
        className="visually-hidden focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#4F46E5] focus:text-white focus:rounded-lg focus:text-sm focus:font-medium"
      >
        Skip to main content
      </a>

      <header className="bg-white/95 backdrop-blur-sm border-b border-[#E2E8F0] sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <Link to="/" onClick={() => setMobileNavOpen(false)} className="shrink-0 min-w-0">
            <LaunchdeskLogo
              size={32}
              siteName={settings.site_name}
              logoUrl={settings.logo_url}
            />
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Primary" className="hidden sm:flex items-center gap-2 md:gap-5">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-[#4F46E5] bg-[#EEF2FF]'
                    : 'text-[#64748B] hover:text-[#0F172A] hover:bg-slate-50'
                }`
              }
            >
              Jobs
            </NavLink>
            <NavLink
              to="/companies"
              className={({ isActive }) =>
                `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-[#4F46E5] bg-[#EEF2FF]'
                    : 'text-[#64748B] hover:text-[#0F172A] hover:bg-slate-50'
                }`
              }
            >
              Companies
            </NavLink>
            <a
              href={SITE_META.whatsappCommunityUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-[#64748B] hover:text-[#15803D] hover:bg-emerald-50 transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
              <span>Join WhatsApp</span>
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl border border-[#E2E8F0] bg-white text-sm font-medium text-[#0F172A] hover:bg-slate-50 transition-colors"
              aria-label={`Saved jobs (${savedIds.length})`}
            >
              <Bookmark className="w-4 h-4 text-[#4F46E5]" aria-hidden="true" />
              <span className="hidden sm:inline">Saved</span>
              {savedIds.length > 0 && (
                <span className="px-1.5 py-0.5 text-xs rounded-full bg-[#EEF2FF] text-[#4F46E5] font-semibold tabular-nums">
                  {savedIds.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-expanded={mobileNavOpen}
              aria-controls="mobile-primary-nav"
              aria-label={mobileNavOpen ? 'Close menu' : 'Open menu'}
              className="sm:hidden inline-flex items-center justify-center min-w-[40px] min-h-[40px] p-2 rounded-xl border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50 transition-colors"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileNavOpen && (
          <nav
            id="mobile-primary-nav"
            aria-label="Mobile navigation"
            className="sm:hidden border-t border-[#E2E8F0] bg-white px-4 py-3 space-y-1"
          >
            <NavLink
              to="/"
              end
              onClick={() => setMobileNavOpen(false)}
              className={({ isActive }) =>
                `block px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-[#4F46E5] bg-[#EEF2FF]'
                    : 'text-[#0F172A] hover:bg-slate-50'
                }`
              }
            >
              Jobs
            </NavLink>
            <NavLink
              to="/companies"
              onClick={() => setMobileNavOpen(false)}
              className={({ isActive }) =>
                `block px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-[#4F46E5] bg-[#EEF2FF]'
                    : 'text-[#0F172A] hover:bg-slate-50'
                }`
              }
            >
              Companies
            </NavLink>
            <a
              href={SITE_META.whatsappCommunityUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileNavOpen(false)}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#0F172A] hover:bg-emerald-50 hover:text-[#15803D] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
              <span>Join WhatsApp</span>
            </a>
          </nav>
        )}
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1">
        {children}
      </main>

      <footer className="bg-white border-t border-[#E2E8F0] mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 pb-8 border-b border-[#E2E8F0]">
            {/* Brand */}
            <div className="sm:col-span-2 lg:col-span-4 space-y-3">
              <Link to="/" className="inline-block">
                <LaunchdeskLogo
                  size={28}
                  siteName={settings.site_name}
                  logoUrl={settings.logo_url}
                />
              </Link>
              <p className="text-xs text-[#64748B] max-w-sm leading-relaxed">
                {settings.tagline} Find it, track it, land it. Independent job discovery with direct company apply links and zero sign-up for job seekers.
              </p>
            </div>

            {/* Explore Links */}
            <div className="lg:col-span-2 space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                Explore
              </h2>
              <ul className="space-y-2 text-xs text-[#64748B]">
                <li>
                  <Link to="/" className="inline-block py-0.5 hover:text-[#4F46E5] transition-colors">
                    Browse jobs
                  </Link>
                </li>
                <li>
                  <Link to="/companies" className="inline-block py-0.5 hover:text-[#4F46E5] transition-colors">
                    Companies
                  </Link>
                </li>
                <li>
                  <a
                    href={SITE_META.whatsappCommunityUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block py-0.5 hover:text-[#4F46E5] transition-colors"
                  >
                    WhatsApp Community
                  </a>
                </li>
                <li>
                  <Link to="/faq" className="inline-block py-0.5 hover:text-[#4F46E5] transition-colors">
                    FAQ
                  </Link>
                </li>
                <li>
                  <Link to="/report-job" className="inline-block py-0.5 hover:text-[#4F46E5] transition-colors">
                    Report a fake job
                  </Link>
                </li>
                <li>
                  <a
                    href={getRssUrl()}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 py-0.5 hover:text-[#4F46E5] transition-colors"
                  >
                    <Rss className="w-3.5 h-3.5" aria-hidden="true" />
                    RSS feed
                  </a>
                </li>
              </ul>
            </div>

            {/* Legal & Info Links */}
            <div className="lg:col-span-2 space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                Legal &amp; Info
              </h2>
              <ul className="space-y-2 text-xs text-[#64748B]">
                <li>
                  <Link to="/about" className="inline-block py-0.5 hover:text-[#4F46E5] transition-colors">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="inline-block py-0.5 hover:text-[#4F46E5] transition-colors">
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link to="/privacy-policy" className="inline-block py-0.5 hover:text-[#4F46E5] transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="inline-block py-0.5 hover:text-[#4F46E5] transition-colors">
                    Terms &amp; Conditions
                  </Link>
                </li>
                <li>
                  <Link to="/disclaimer" className="inline-block py-0.5 hover:text-[#4F46E5] transition-colors">
                    Disclaimer
                  </Link>
                </li>
                <li>
                  <Link to="/cookie-policy" className="inline-block py-0.5 hover:text-[#4F46E5] transition-colors">
                    Cookie Policy
                  </Link>
                </li>
              </ul>
            </div>

            {/* Contact Section */}
            <div className="sm:col-span-2 lg:col-span-4 space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                Contact
              </h2>
              <p className="text-xs text-[#64748B] leading-relaxed">
                Questions about a listing, privacy request, or want to share an opening? Reach out directly:
              </p>
              <div className="flex flex-col gap-2.5">
                <a
                  href={SITE_META.whatsappCommunityUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#10B981] hover:bg-[#D1FAE5]/30 text-xs font-medium text-[#0F172A] transition-colors w-full sm:w-fit max-w-full"
                >
                  <MessageCircle className="w-4 h-4 text-[#10B981] shrink-0" aria-hidden="true" />
                  <span className="truncate">Join WhatsApp Community</span>
                </a>
                <a
                  href={`mailto:${SITE_META.contactEmail}`}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#4F46E5] hover:bg-[#EEF2FF]/50 text-xs font-medium text-[#0F172A] transition-colors w-full sm:w-fit max-w-full"
                >
                  <Mail className="w-4 h-4 text-[#4F46E5] shrink-0" aria-hidden="true" />
                  <span className="truncate">{SITE_META.contactEmail}</span>
                </a>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
            <p className="text-center sm:text-left">
              © {new Date().getFullYear()} {settings.site_name} · No sign-up required for job seekers
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
              <Link to="/about" className="hover:text-[#0F172A] transition-colors">
                About
              </Link>
              <Link to="/privacy-policy" className="hover:text-[#0F172A] transition-colors">
                Privacy
              </Link>
              <Link to="/terms" className="hover:text-[#0F172A] transition-colors">
                Terms
              </Link>
              <Link to="/disclaimer" className="hover:text-[#0F172A] transition-colors">
                Disclaimer
              </Link>
              <Link to="/contact" className="hover:text-[#0F172A] transition-colors">
                Contact
              </Link>
              <a
                href={getRssUrl()}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 hover:text-[#4F46E5] transition-colors"
              >
                <Rss className="w-3.5 h-3.5" aria-hidden="true" />
                RSS feed
              </a>
            </div>
          </div>
        </div>
      </footer>

      <SavedJobsDrawer />
    </div>
  );
}
