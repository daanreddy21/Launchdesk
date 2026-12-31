import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  PlusCircle,
  Building2,
  BarChart3,
  Settings,
  Flag,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import { LaunchdeskLogo } from './LaunchdeskLogo';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { usePageMeta } from '../lib/seo';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/jobs', label: 'All jobs', icon: Briefcase, end: true },
  { to: '/admin/jobs/new', label: 'Post a job', icon: PlusCircle, end: true },
  { to: '/admin/companies', label: 'Companies', icon: Building2, end: true },
  { to: '/admin/reports', label: 'Reports', icon: Flag, end: true },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3, end: true },
  { to: '/admin/settings', label: 'Settings', icon: Settings, end: true },
];

export function AdminLayout({ children }) {
  const { user, logout } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  usePageMeta({ noindex: true });

  const handleSignOut = () => {
    logout();
    navigate('/admin/login');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E2E8F0]">
      <div className="px-5 h-16 flex items-center justify-between border-b border-[#E2E8F0] lg:border-b-0">
        <Link to="/" title="View public job board">
          <LaunchdeskLogo size={30} siteName={settings.site_name} logoUrl={settings.logo_url} />
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Admin console" className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#EEF2FF] text-[#4F46E5]'
                    : 'text-[#64748B] hover:text-[#0F172A] hover:bg-slate-50'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              {item.label}
            </NavLink>
          );
        })}

        <div className="pt-4 mt-4 border-t border-[#E2E8F0]">
          <Link
            to="/"
            className="flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium text-[#64748B] hover:text-[#4F46E5] hover:bg-slate-50"
          >
            <span>Public job board</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </nav>

      <div className="p-4 border-t border-[#E2E8F0] text-xs text-[#64748B]">
        <div className="truncate font-medium text-[#0F172A]">{user?.email || 'Signed in admin'}</div>
        <div className="flex items-center justify-between mt-1">
          <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-[#64748B]">
            {user?.role || 'Owner'}
          </span>
          <button
            type="button"
            onClick={handleSignOut}
            className="text-xs font-medium text-[#64748B] hover:text-[#4F46E5] transition-colors"
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] h-full z-50">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top mobile bar & signed-in status */}
        <header className="lg:hidden bg-white border-b border-[#E2E8F0] px-4 h-14 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="p-2 rounded-lg text-[#0F172A] hover:bg-slate-100"
          >
            <Menu className="w-5 h-5" />
          </button>
          <LaunchdeskLogo size={26} siteName={settings.site_name} logoUrl={settings.logo_url} />
          <button
            type="button"
            onClick={handleSignOut}
            className="text-xs font-medium text-[#64748B] hover:text-[#4F46E5]"
          >
            Sign out
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
