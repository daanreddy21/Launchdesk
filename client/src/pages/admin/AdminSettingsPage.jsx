import { useEffect, useRef, useState } from 'react';
import { Upload, Check, X, Plus, Rss } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { api, getRssUrl } from '../../lib/api';

export function AdminSettingsPage() {
  const { user } = useAuth();
  const { settings, setSettings } = useSettings();
  const fileRef = useRef(null);

  const [siteName, setSiteName] = useState(settings.site_name || 'Launchdesk');
  const [tagline, setTagline] = useState(settings.tagline || 'Every opening, one desk.');
  const [logoUrl, setLogoUrl] = useState(settings.logo_url || '');
  const [categories, setCategories] = useState(
    settings.categories || ['Engineering', 'Design', 'Marketing', 'Sales', 'Data']
  );
  const [newCategory, setNewCategory] = useState('');
  const [notifyOnExpiry, setNotifyOnExpiry] = useState(Boolean(settings.notify_on_expiry));
  const [metaDescription, setMetaDescription] = useState(settings.meta_description || '');
  const [rssPath, setRssPath] = useState(settings.rss_path || '/jobs.rss');

  const [admins, setAdmins] = useState([]);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [newAdminRole, setNewAdminRole] = useState('Editor');

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    document.title = `Settings | ${settings.site_name} Admin`;
  }, [settings.site_name]);

  useEffect(() => {
    setSiteName(settings.site_name || 'Launchdesk');
    setTagline(settings.tagline || 'Every opening, one desk.');
    setLogoUrl(settings.logo_url || '');
    setCategories(settings.categories || ['Engineering', 'Design', 'Marketing', 'Sales', 'Data']);
    setNotifyOnExpiry(Boolean(settings.notify_on_expiry));
    setMetaDescription(settings.meta_description || '');
    setRssPath(settings.rss_path || '/jobs.rss');
  }, [settings]);

  useEffect(() => {
    if (user?.role !== 'Owner') return;
    api
      .get('/users')
      .then(({ data }) => setAdmins(data.users || []))
      .catch(() => {});
  }, [user?.role]);

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrorMsg('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setLogoUrl(data.url);
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Failed to upload site logo.');
    } finally {
      setUploading(false);
    }
  };

  const handleAddCategory = () => {
    const clean = newCategory.trim();
    if (!clean) return;
    if (!categories.includes(clean)) {
      setCategories([...categories, clean]);
    }
    setNewCategory('');
  };

  const handleRemoveCategory = (cat) => {
    setCategories(categories.filter((c) => c !== cat));
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    setStatusMsg('');
    setErrorMsg('');
    try {
      const { data } = await api.put('/settings', {
        site_name: siteName.trim() || 'Launchdesk',
        tagline: tagline.trim(),
        logo_url: logoUrl.trim(),
        categories,
        notify_on_expiry: notifyOnExpiry,
        meta_description: metaDescription.trim(),
        rss_path: rssPath.trim() || '/jobs.rss',
      });
      setSettings(data.settings);
      setStatusMsg('Settings saved successfully.');
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    try {
      const { data } = await api.post('/users', {
        email: newAdminEmail.trim(),
        password: newAdminPassword,
        role: newAdminRole,
      });
      setAdmins([...admins, data.user]);
      setNewAdminEmail('');
      setNewAdminPassword('');
      setStatusMsg(`Added ${data.user.email} (${data.user.role}).`);
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Could not add admin user.');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h1 className="text-2xl font-bold text-[#0F172A]">Settings</h1>
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveSettings}
            className="px-5 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save settings'}
          </button>
        </div>

        {statusMsg && (
          <div
            role="status"
            className="rounded-xl bg-[#D1FAE5] border border-[#10B981]/30 px-4 py-3 text-sm text-[#065F46] font-medium"
          >
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 font-medium"
          >
            {errorMsg}
          </div>
        )}

        {/* Site Card */}
        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
          <h2 className="text-sm font-bold text-[#0F172A]">Site</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="site-name" className="block text-xs font-medium text-[#64748B] mb-1.5">
                Site name
              </label>
              <input
                id="site-name"
                type="text"
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
              />
            </div>

            <div>
              <label htmlFor="site-tagline" className="block text-xs font-medium text-[#64748B] mb-1.5">
                Tagline
              </label>
              <input
                id="site-tagline"
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-[#64748B] mb-1.5">Logo</span>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="hidden"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A] hover:bg-slate-50"
                >
                  {uploading ? (
                    'Uploading...'
                  ) : logoUrl ? (
                    <>
                      <Check className="w-4 h-4 text-[#10B981]" /> Logo uploaded
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 text-[#64748B]" /> Upload
                    </>
                  )}
                </button>
                {logoUrl && (
                  <button
                    type="button"
                    onClick={() => setLogoUrl('')}
                    aria-label="Clear custom logo"
                    className="p-2 rounded-xl border border-[#E2E8F0] text-[#64748B] hover:text-rose-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Categories Card */}
        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
          <h2 className="text-sm font-bold text-[#0F172A]">Categories</h2>
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <span
                key={cat}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#EEF2FF] text-[#4F46E5]"
              >
                {cat}
                <button
                  type="button"
                  onClick={() => handleRemoveCategory(cat)}
                  aria-label={`Remove ${cat}`}
                  className="hover:text-[#0F172A]"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}

            <div className="inline-flex items-center gap-1.5">
              <input
                type="text"
                aria-label="New category name"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCategory();
                  }
                }}
                placeholder="New category"
                className="w-32 rounded-full border border-[#E2E8F0] px-3 py-1 text-xs text-[#0F172A]"
              />
              <button
                type="button"
                onClick={handleAddCategory}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-medium text-[#0F172A]"
              >
                <Plus className="w-3 h-3" /> Add
              </button>
            </div>
          </div>
        </section>

        {/* Admin users & roles (Owner only) */}
        {user?.role === 'Owner' && (
        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
          <h2 className="text-sm font-bold text-[#0F172A]">Admin users &amp; roles</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {admins.map((admin) => (
              <div key={admin.id}>
                <div className="text-xs font-medium text-[#64748B] mb-1.5">{admin.email}</div>
                <div className="rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A] bg-[#F8FAFC]">
                  {admin.role}
                </div>
              </div>
            ))}
          </div>

            <form onSubmit={handleCreateAdmin} className="pt-4 border-t border-[#E2E8F0] grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
              <div>
                <label htmlFor="new-admin-email" className="block text-xs font-medium text-[#64748B] mb-1">
                  Invite admin email
                </label>
                <input
                  id="new-admin-email"
                  type="email"
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="recruiter@company.com"
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="new-admin-password" className="block text-xs font-medium text-[#64748B] mb-1">
                  Temporary password
                </label>
                <input
                  id="new-admin-password"
                  type="password"
                  required
                  minLength={8}
                  value={newAdminPassword}
                  onChange={(e) => setNewAdminPassword(e.target.value)}
                  placeholder="Min 8 chars"
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="new-admin-role" className="block text-xs font-medium text-[#64748B] mb-1">
                  Role
                </label>
                <select
                  id="new-admin-role"
                  value={newAdminRole}
                  onChange={(e) => setNewAdminRole(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                >
                  <option value="Editor">Editor</option>
                  <option value="Owner">Owner</option>
                </select>
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium"
              >
                Add admin
              </button>
            </form>
        </section>
        )}

        {/* Alerts & SEO */}
        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
          <h2 className="text-sm font-bold text-[#0F172A]">Alerts &amp; SEO</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <span className="block text-xs font-medium text-[#64748B] mb-1.5">
                Notify me when a job expires
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={notifyOnExpiry}
                onClick={() => setNotifyOnExpiry((v) => !v)}
                className="w-full flex items-center justify-between rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A] hover:bg-slate-50"
              >
                <span>{notifyOnExpiry ? 'On' : 'Off'}</span>
                <span
                  className={`w-9 h-5 rounded-full transition-colors p-0.5 flex items-center ${
                    notifyOnExpiry ? 'bg-[#10B981] justify-end' : 'bg-slate-300 justify-start'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
                </span>
              </button>
            </div>

            <div>
              <label htmlFor="meta-desc" className="block text-xs font-medium text-[#64748B] mb-1.5">
                Default meta description
              </label>
              <input
                id="meta-desc"
                type="text"
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
              />
            </div>

            <div>
              <label htmlFor="rss-path" className="block text-xs font-medium text-[#64748B] mb-1.5">
                RSS feed
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="rss-path"
                  type="text"
                  value={rssPath}
                  onChange={(e) => setRssPath(e.target.value)}
                  className="flex-1 rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
                />
                <a
                  href={getRssUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-medium text-[#4F46E5] hover:bg-slate-50"
                >
                  <Rss className="w-3.5 h-3.5" /> Test
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}
