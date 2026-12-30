import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Bookmark, Rss, Mail, MessageCircle } from 'lucide-react';
import { LaunchdeskLogo } from './LaunchdeskLogo';
import { AlertModal } from './AlertModal';
import { SavedJobsDrawer } from './SavedJobsDrawer';
import { ModalDialog } from './ModalDialog';
import { useSavedJobs } from '../context/SavedJobsContext';
import { useSettings } from '../context/SettingsContext';
import { getRssUrl } from '../lib/api';

export function PublicLayout({ children, onOpenAlerts }) {
  const { savedIds, setDrawerOpen } = useSavedJobs();
  const { settings } = useSettings();
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [infoModal, setInfoModal] = useState(null);

  const handleAlertsClick = () => {
    if (onOpenAlerts) {
      onOpenAlerts();
    } else {
      setAlertsOpen(true);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <a
        href="#main-content"
        className="visually-hidden focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#4F46E5] focus:text-white focus:rounded-lg focus:text-sm focus:font-medium"
      >
        Skip to main content
      </a>

      <header className="bg-white border-b border-[#E2E8F0] sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0">
            <LaunchdeskLogo
              size={32}
              siteName={settings.site_name}
              logoUrl={settings.logo_url}
            />
          </Link>

          <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-6">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `px-2.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-[#4F46E5] bg-[#EEF2FF]'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`
              }
            >
              Jobs
            </NavLink>
            <NavLink
              to="/companies"
              className={({ isActive }) =>
                `px-2.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-[#4F46E5] bg-[#EEF2FF]'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`
              }
            >
              Companies
            </NavLink>
            <button
              type="button"
              onClick={handleAlertsClick}
              className="px-2.5 py-1.5 rounded-lg text-sm font-medium text-[#64748B] hover:text-[#0F172A] transition-colors"
            >
              Alerts
            </button>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E2E8F0] text-sm font-medium text-[#0F172A] hover:bg-slate-50 transition-colors"
              aria-label={`Saved jobs (${savedIds.length})`}
            >
              <Bookmark className="w-4 h-4 text-[#4F46E5]" />
              <span className="hidden sm:inline">Saved</span>
              {savedIds.length > 0 && (
                <span className="px-1.5 py-0.5 text-xs rounded-full bg-[#EEF2FF] text-[#4F46E5] font-semibold">
                  {savedIds.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1">
        {children}
      </main>

      <footer className="bg-white border-t border-[#E2E8F0] mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-[#E2E8F0]">
            {/* Brand */}
            <div className="md:col-span-5 space-y-3">
              <Link to="/" className="inline-block">
                <LaunchdeskLogo
                  size={28}
                  siteName={settings.site_name}
                  logoUrl={settings.logo_url}
                />
              </Link>
              <p className="text-xs text-[#64748B] max-w-sm leading-relaxed">
                {settings.tagline} Find it, track it, land it. Direct company apply links with zero sign-up required for job seekers.
              </p>
            </div>

            {/* Quick Links */}
            <div className="md:col-span-3 space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                Explore
              </h2>
              <ul className="space-y-2 text-xs text-[#64748B]">
                <li>
                  <Link to="/" className="hover:text-[#4F46E5] transition-colors">
                    Browse jobs
                  </Link>
                </li>
                <li>
                  <Link to="/companies" className="hover:text-[#4F46E5] transition-colors">
                    Companies
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={handleAlertsClick}
                    className="hover:text-[#4F46E5] transition-colors"
                  >
                    Job alerts
                  </button>
                </li>
                <li>
                  <a
                    href={getRssUrl()}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[#4F46E5] transition-colors"
                  >
                    <Rss className="w-3.5 h-3.5" aria-hidden="true" />
                    RSS feed
                  </a>
                </li>
              </ul>
            </div>

            {/* Contact Section */}
            <div className="md:col-span-4 space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                Contact
              </h2>
              <p className="text-xs text-[#64748B]">
                Questions about a listing or want to feature your openings? Reach out directly:
              </p>
              <div className="flex flex-col sm:flex-row md:flex-col gap-2.5">
                <a
                  href="https://chat.whatsapp.com/J7rOir9g3QS5zuOacnFCp6?s=cl&p=a&iam=2"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#10B981] hover:bg-[#D1FAE5]/30 text-xs font-medium text-[#0F172A] transition-colors w-fit"
                >
                  <MessageCircle className="w-4 h-4 text-[#10B981]" aria-hidden="true" />
                  <span>Join WhatsApp Community</span>
                </a>
                <a
                  href="mailto:launchdesk.jobs@gmail.com"
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#4F46E5] hover:bg-[#EEF2FF]/50 text-xs font-medium text-[#0F172A] transition-colors w-fit"
                >
                  <Mail className="w-4 h-4 text-[#4F46E5]" aria-hidden="true" />
                  <span>launchdesk.jobs@gmail.com</span>
                </a>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
            <p>
              © {settings.site_name} · Free &amp; open source · No sign-up for job seekers
            </p>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => setInfoModal('about')}
                className="hover:text-[#0F172A] transition-colors"
              >
                About
              </button>
              <button
                type="button"
                onClick={() => setInfoModal('privacy')}
                className="hover:text-[#0F172A] transition-colors"
              >
                Privacy
              </button>
              <a
                href={getRssUrl()}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 hover:text-[#4F46E5] transition-colors"
              >
                <Rss className="w-3.5 h-3.5" aria-hidden="true" />
                RSS feed
              </a>
              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#0F172A] transition-colors"
              >
                GitHub
              </a>
            </div>
          </div>
        </div>
      </footer>

      <AlertModal open={alertsOpen} onClose={() => setAlertsOpen(false)} />
      <SavedJobsDrawer />

      <ModalDialog
        open={Boolean(infoModal)}
        onClose={() => setInfoModal(null)}
        title={infoModal === 'privacy' ? 'Privacy policy' : `About ${settings.site_name}`}
      >
        {infoModal === 'privacy' ? (
          <div className="space-y-3 text-sm text-[#64748B]">
            <p>
              Launchdesk does not require accounts, passwords, or tracking cookies for job seekers.
            </p>
            <p>
              Bookmarked jobs are saved strictly in your browser&apos;s <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">localStorage</code>.
              Email addresses submitted for job alerts are used solely to deliver matching opening notifications.
            </p>
          </div>
        ) : (
          <div className="space-y-3 text-sm text-[#64748B]">
            <p>
              <strong className="text-[#0F172A]">{settings.site_name}</strong> — {settings.tagline}
            </p>
            <p>
              Every opening, one desk. Find it, track it, land it. Built for transparent hiring with direct company apply links and an open RSS feed.
            </p>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
