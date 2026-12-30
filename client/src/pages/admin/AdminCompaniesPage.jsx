import { useEffect, useRef, useState, useCallback } from 'react';
import { Search, Plus, Upload, Check } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { CompanyAvatar } from '../../components/CompanyAvatar';
import { ModalDialog } from '../../components/ModalDialog';
import { useSettings } from '../../context/SettingsContext';
import { api, cachedGet } from '../../lib/api';

export function AdminCompaniesPage() {
  const { settings } = useSettings();
  const [companies, setCompanies] = useState([]);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [name, setName] = useState('');
  const [website, setWebsite] = useState('https://');
  const [location, setLocation] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    document.title = `Companies | ${settings.site_name} Admin`;
  }, [settings.site_name]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 200);
    return () => clearTimeout(t);
  }, [query]);

  const fetchCompanies = useCallback(async (signal) => {
    setLoading(true);
    try {
      const { data } = await cachedGet('/companies', {
        params: debouncedQuery ? { q: debouncedQuery } : {},
        signal,
      });
      setCompanies(data.companies || []);
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
      setCompanies([]);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [debouncedQuery]);

  useEffect(() => {
    const controller = new AbortController();
    fetchCompanies(controller.signal);
    return () => controller.abort();
  }, [fetchCompanies]);

  const openAddModal = () => {
    setEditingCompany(null);
    setName('');
    setWebsite('https://');
    setLocation('');
    setLogoUrl('');
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (company) => {
    setEditingCompany(company);
    setName(company.name || '');
    setWebsite(company.website || 'https://');
    setLocation(company.location || '');
    setLogoUrl(company.logo_url || '');
    setError('');
    setModalOpen(true);
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setLogoUrl(data.url);
    } catch (err) {
      setError(err.response?.data?.error || 'Logo upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Company name is required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        website: website.trim(),
        location: location.trim(),
        logo_url: logoUrl.trim(),
      };
      if (editingCompany) {
        await api.put(`/companies/${editingCompany.id}`, payload);
      } else {
        await api.post('/companies', payload);
      }
      setModalOpen(false);
      await fetchCompanies();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save company.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h1 className="text-2xl font-bold text-[#0F172A]">Companies</h1>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> Add company
          </button>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <label htmlFor="admin-companies-search" className="visually-hidden">
            Search companies
          </label>
          <input
            id="admin-companies-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search companies"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
          />
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-32 rounded-2xl bg-white border border-[#E2E8F0] animate-pulse" />
            ))}
          </div>
        ) : companies.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-10 text-center text-sm text-[#64748B]">
            No companies found.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {companies.map((company) => (
              <div
                key={company.id}
                className="bg-white rounded-2xl border border-[#E2E8F0] p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <CompanyAvatar name={company.name} logoUrl={company.logo_url} size="md" />
                  <button
                    type="button"
                    onClick={() => openEditModal(company)}
                    className="px-3 py-1 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-slate-50"
                  >
                    Edit
                  </button>
                </div>

                <div>
                  <h2 className="font-semibold text-[#0F172A]">{company.name}</h2>
                  <p className="text-xs text-[#64748B] mt-1">
                    {company.open_jobs_count} open {company.open_jobs_count === 1 ? 'job' : 'jobs'}
                    {company.website ? ` · ${company.website.replace(/^https?:\/\//, '')}` : ''}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCompany ? `Edit ${editingCompany.name}` : 'Add company'}
        subtitle="Company logos are uploaded directly to Neon Object Storage."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="modal-company-name" className="block text-xs font-medium text-[#64748B] mb-1.5">
              Company name <span className="text-rose-500" aria-hidden="true">*</span>
            </label>
            <input
              id="modal-company-name"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Acme Labs"
              className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="modal-company-website" className="block text-xs font-medium text-[#64748B] mb-1.5">
                Website
              </label>
              <input
                id="modal-company-website"
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://acmelabs.com"
                className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
              />
            </div>

            <div>
              <label htmlFor="modal-company-location" className="block text-xs font-medium text-[#64748B] mb-1.5">
                Location
              </label>
              <input
                id="modal-company-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Bengaluru, IN"
                className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#64748B] mb-1.5">Company logo</span>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleUpload}
              className="hidden"
            />
            <div className="flex items-center gap-3">
              <CompanyAvatar name={name || 'Co'} logoUrl={logoUrl} size="md" />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8F0] text-sm text-[#0F172A] hover:bg-slate-50"
              >
                {uploading ? (
                  'Uploading...'
                ) : logoUrl ? (
                  <>
                    <Check className="w-4 h-4 text-[#10B981]" /> Replace logo
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 text-[#64748B]" /> Upload image
                  </>
                )}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-sm text-rose-600">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E2E8F0] text-sm font-medium text-[#0F172A]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingCompany ? 'Save changes' : 'Create company'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </AdminLayout>
  );
}
