import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { LaunchdeskLogo } from '../../components/LaunchdeskLogo';
import { ModalDialog } from '../../components/ModalDialog';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';

export function AdminLoginPage() {
  const { user, login } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('admin@company.com');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);

  const from = location.state?.from?.pathname || '/admin';

  useEffect(() => {
    document.title = `Admin Sign In | ${settings.site_name}`;
  }, [settings.site_name]);

  useEffect(() => {
    if (user) {
      navigate(from, { replace: true });
    }
  }, [user, navigate, from]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email.trim(), password, rememberMe);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-white">
      {/* Left Brand Panel */}
      <div className="bg-[#4F46E5] text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between">
        <div>
          <Link to="/">
            <LaunchdeskLogo
              size={36}
              inverted
              siteName={settings.site_name}
              logoUrl={settings.logo_url}
            />
          </Link>
          <div className="mt-16 max-w-md">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Admin console</h1>
            <p className="mt-3 text-indigo-100 text-base leading-relaxed">
              Post, edit and manage every job listing.
            </p>
          </div>
        </div>

        <div className="mt-12 text-xs text-indigo-200 flex items-center justify-between">
          <span>{settings.tagline}</span>
          <Link to="/" className="underline hover:text-white">
            Back to public job board
          </Link>
        </div>
      </div>

      {/* Right Sign-in Form */}
      <div className="flex items-center justify-center p-6 sm:p-12 bg-white">
        <div className="w-full max-w-md space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-[#0F172A]">Sign in</h2>
            <p className="text-sm text-[#64748B] mt-1">
              Enter your admin credentials to manage openings and companies.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                Email
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@company.com"
                className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 pr-11 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="inline-flex items-center gap-2 cursor-pointer text-[#64748B]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-[#CBD5E1] accent-[#4F46E5]"
                />
                <span>Remember me</span>
              </label>
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="text-sm font-medium text-[#64748B] hover:text-[#4F46E5]"
              >
                Forgot password?
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 flex items-center justify-between gap-3">
            <div className="text-xs text-[#64748B]">
              <span className="font-semibold text-[#0F172A]">Demo Owner:</span>{' '}
              <code>admin@company.com</code> / <code>Admin@123</code>
            </div>
            <button
              type="button"
              onClick={() => {
                setEmail('admin@company.com');
                setPassword('Admin@123');
              }}
              className="px-2.5 py-1 rounded-lg bg-white border border-[#E2E8F0] text-xs font-medium text-[#4F46E5] hover:bg-slate-50 shrink-0"
            >
              Fill
            </button>
          </div>

          <p className="text-center text-xs text-[#64748B] inline-flex items-center justify-center gap-1.5 w-full">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            Protected area · 2-step verification optional
          </p>
        </div>
      </div>

      <ModalDialog
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Password recovery"
        subtitle="Admin password resets are managed by your workspace Owner."
      >
        <div className="space-y-3 text-sm text-[#64748B]">
          <p>
            Contact your Launchdesk workspace Owner to update credentials in{' '}
            <strong className="text-[#0F172A]">Settings → Admin users &amp; roles</strong>.
          </p>
          <p className="text-xs bg-slate-50 p-3 rounded-xl border border-[#E2E8F0]">
            Seeded Owner: <code>admin@company.com</code> / <code>Admin@123</code>
            <br />
            Seeded Editor: <code>editor@company.com</code> / <code>Editor@123</code>
          </p>
        </div>
      </ModalDialog>
    </div>
  );
}
