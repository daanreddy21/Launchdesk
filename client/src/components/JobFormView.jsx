import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bold,
  Italic,
  List,
  Quote,
  Link as LinkIcon,
  Upload,
  Check,
  Bookmark,
  Trash2,
  Image as ImageIcon,
  X,
  AlertTriangle,
  ShieldCheck,
  RefreshCw,
  Download,
  Sparkles,
} from 'lucide-react';
import { CompanyAvatar } from './CompanyAvatar';
import { BannerPreview, BANNER_TEMPLATES, BANNER_COLORS } from './BannerPreview';
import { ModalDialog } from './ModalDialog';
import { useSettings } from '../context/SettingsContext';
import { api, invalidateApiCache } from '../lib/api';
import { formatShortDate, stripMarkdown } from '../lib/format';

function isValidUrlInput(raw, { allowMailto = false, allowRelative = false } = {}) {
  const val = String(raw || '').trim();
  if (!val) return true;
  if (allowRelative && val.startsWith('/') && !val.startsWith('//')) return true;
  try {
    const parsed = new URL(val);
    if (allowMailto && parsed.protocol === 'mailto:') {
      return Boolean(parsed.pathname && parsed.pathname.includes('@'));
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    return Boolean(parsed.hostname && (parsed.hostname.includes('.') || parsed.hostname === 'localhost'));
  } catch {
    return false;
  }
}

export function JobFormView({ initialJob = null }) {
  const isEdit = Boolean(initialJob?.id);
  const navigate = useNavigate();
  const { settings } = useSettings();
  const descRef = useRef(null);
  const fileInputRef = useRef(null);
  const jobImageInputRef = useRef(null);
  const errorAlertRef = useRef(null);

  const [companies, setCompanies] = useState([]);
  const [title, setTitle] = useState(initialJob?.title || '');
  const [category, setCategory] = useState(initialJob?.category || 'Engineering');
  const [jobType, setJobType] = useState(initialJob?.job_type || 'Full-time');
  const [workMode, setWorkMode] = useState(initialJob?.work_mode || 'Hybrid');
  const [location, setLocation] = useState(initialJob?.location || '');
  const [deadline, setDeadline] = useState(
    initialJob?.deadline ? String(initialJob.deadline).slice(0, 10) : ''
  );

  const [companyId, setCompanyId] = useState(initialJob?.company_id || '');
  const [companyName, setCompanyName] = useState(initialJob?.company_name || '');
  const [companyWebsite, setCompanyWebsite] = useState(initialJob?.company_website || '');
  const [companyLogoUrl, setCompanyLogoUrl] = useState(initialJob?.company_logo_url || '');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [description, setDescription] = useState(initialJob?.description || '');
  const [responsibilities, setResponsibilities] = useState(initialJob?.responsibilities || '');
  const [requirements, setRequirements] = useState(initialJob?.requirements || '');
  const [eligibility, setEligibility] = useState(initialJob?.eligibility || '');
  const [applicationProcess, setApplicationProcess] = useState(initialJob?.application_process || '');
  const [editorialGuidance, setEditorialGuidance] = useState(initialJob?.editorial_guidance || '');
  const [skillsText, setSkillsText] = useState(
    Array.isArray(initialJob?.skills) ? initialJob.skills.join(', ') : ''
  );
  const [education, setEducation] = useState(initialJob?.education || '');

  const [salaryMin, setSalaryMin] = useState(initialJob?.salary_min || '');
  const [salaryMax, setSalaryMax] = useState(initialJob?.salary_max || '');
  const [salaryDisplay, setSalaryDisplay] = useState(initialJob?.salary_display || '');
  const [salaryVerified, setSalaryVerified] = useState(Boolean(initialJob?.salary_verified));
  const [experienceLevel, setExperienceLevel] = useState(
    initialJob?.experience_level || '1-3 yrs'
  );
  const [benefits, setBenefits] = useState(initialJob?.benefits || '');
  const [applyUrl, setApplyUrl] = useState(initialJob?.apply_url || '');
  const [sourceName, setSourceName] = useState(initialJob?.source_name || '');
  const [sourceUrl, setSourceUrl] = useState(initialJob?.source_url || '');
  const [isThirdParty, setIsThirdParty] = useState(Boolean(initialJob?.is_third_party));
  const [isVerified, setIsVerified] = useState(Boolean(initialJob?.is_verified));
  const [imageUrl, setImageUrl] = useState(initialJob?.image_url || '');
  const [bannerTemplate, setBannerTemplate] = useState(initialJob?.banner_template || 'split-indigo');
  const [bannerColor, setBannerColor] = useState(initialJob?.banner_color || '#4F46E5');
  const [bannerCustom, setBannerCustom] = useState(Boolean(initialJob?.banner_custom));
  const [uploadingJobImage, setUploadingJobImage] = useState(false);
  const [generatingBanner, setGeneratingBanner] = useState(false);
  const [downloadingBanner, setDownloadingBanner] = useState(false);
  const [bannerNotice, setBannerNotice] = useState('');
  const [status, setStatus] = useState(initialJob?.status || 'Draft');

  const [duplicates, setDuplicates] = useState([]);
  const [allowDuplicate, setAllowDuplicate] = useState(false);
  const [touched, setTouched] = useState({});

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);

  const markTouched = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  useEffect(() => {
    api
      .get('/companies')
      .then(({ data }) => {
        setCompanies(data.companies || []);
      })
      .catch(() => {});
  }, []);

  // Debounced duplicate check while admin enters title / company / apply URL
  useEffect(() => {
    const cleanTitle = title.trim();
    const cleanCompany = companyName.trim();
    const cleanApply = applyUrl.trim();
    if ((!cleanTitle || (!companyId && !cleanCompany)) && !cleanApply) {
      setDuplicates([]);
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      api
        .get('/jobs/check-duplicate', {
          params: {
            title: cleanTitle,
            company_id: companyId || undefined,
            company_name: cleanCompany || undefined,
            location: location.trim() || undefined,
            apply_url: cleanApply || undefined,
            exclude_id: isEdit ? initialJob.id : undefined,
          },
          signal: controller.signal,
        })
        .then(({ data }) => {
          setDuplicates(data.duplicates || []);
        })
        .catch(() => {});
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [title, companyId, companyName, location, applyUrl, isEdit, initialJob?.id]);

  const handleSelectCompany = (selectedId) => {
    setCompanyId(selectedId);
    const match = companies.find((c) => String(c.id) === String(selectedId));
    if (match) {
      setCompanyName(match.name);
      setCompanyWebsite(match.website || '');
      setCompanyLogoUrl(match.logo_url || '');
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setCompanyLogoUrl(data.url);
      setUploadedFileName(file.name);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to upload company logo');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleJobImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingJobImage(true);
    setError('');
    setBannerNotice('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setImageUrl(data.url);
      setBannerCustom(true);
      setBannerNotice('Custom banner image uploaded.');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to upload job image');
    } finally {
      setUploadingJobImage(false);
    }
  };

  const getBannerRequestPayload = () => ({
    title: title.trim() || 'Untitled Job Opening',
    company_name: companyName.trim() || 'Launchdesk Partner',
    company_logo_url: companyLogoUrl.trim(),
    experience_level: experienceLevel,
    location: location.trim() || workMode,
    job_type: jobType,
    banner_template: bannerTemplate,
    banner_color: bannerColor,
  });

  const handleRegenerateBanner = async () => {
    if (title.trim().length < 2 || companyName.trim().length < 1) {
      setError('Enter both a Job title and Company name before generating the banner.');
      setTimeout(() => errorAlertRef.current?.focus(), 0);
      return;
    }
    setGeneratingBanner(true);
    setError('');
    setBannerNotice('');
    try {
      const reqPayload = getBannerRequestPayload();
      if (isEdit) {
        const { data } = await api.post(`/jobs/${initialJob.id}/banner/regenerate`, reqPayload);
        setImageUrl(data.job?.image_url || data.banner?.url || '');
        setBannerCustom(false);
        invalidateApiCache();
        setBannerNotice('1200 × 630 banner regenerated & saved to storage.');
      } else {
        const { data } = await api.post('/banners/generate', reqPayload);
        setImageUrl(data.url || '');
        setBannerCustom(false);
        setBannerNotice('1200 × 630 banner generated & uploaded.');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to generate job banner.');
    } finally {
      setGeneratingBanner(false);
    }
  };

  const handleDownloadBanner = async () => {
    if (title.trim().length < 2 || companyName.trim().length < 1) {
      setError('Enter both a Job title and Company name before downloading the banner.');
      setTimeout(() => errorAlertRef.current?.focus(), 0);
      return;
    }
    setDownloadingBanner(true);
    setError('');
    try {
      const { data } = await api.post(
        '/banners/generate',
        { ...getBannerRequestPayload(), download: true },
        { responseType: 'blob' }
      );
      const blobUrl = URL.createObjectURL(new Blob([data], { type: 'image/png' }));
      const anchor = document.createElement('a');
      const slug = `${companyName}-${title}`
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 48);
      anchor.href = blobUrl;
      anchor.download = `${slug || 'launchdesk-job'}-banner.png`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to download PNG banner.');
    } finally {
      setDownloadingBanner(false);
    }
  };

  const applyFormat = (wrapperStart, wrapperEnd = wrapperStart) => {
    const el = descRef.current;
    if (!el) return;
    const start = el.selectionStart || 0;
    const end = el.selectionEnd || 0;
    const selected = description.slice(start, end) || 'text';
    const next =
      description.slice(0, start) +
      wrapperStart +
      selected +
      wrapperEnd +
      description.slice(end);
    setDescription(next);
    setTimeout(() => el.focus(), 0);
  };

  const buildPayload = (targetStatus) => {
    const computedDisplay =
      salaryDisplay.trim() ||
      (salaryMin && salaryMax
        ? `₹${Math.round(Number(salaryMin) / 100000)}–${Math.round(Number(salaryMax) / 100000)}L`
        : '');

    return {
      title: title.trim(),
      category,
      job_type: jobType,
      work_mode: workMode,
      location: location.trim(),
      deadline: deadline || null,
      company_id: companyId || undefined,
      company_name: companyName.trim(),
      company_website: companyWebsite.trim(),
      company_logo_url: companyLogoUrl.trim(),
      description: description.trim(),
      responsibilities: responsibilities.trim(),
      requirements: requirements.trim(),
      eligibility: eligibility.trim(),
      application_process: applicationProcess.trim(),
      editorial_guidance: editorialGuidance.trim(),
      skills: skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      education: education.trim(),
      salary_min: Number(salaryMin) || 0,
      salary_max: Number(salaryMax) || 0,
      salary_display: computedDisplay,
      salary_verified: salaryVerified,
      experience_level: experienceLevel,
      benefits: benefits.trim(),
      apply_url: applyUrl.trim(),
      source_name: sourceName.trim(),
      source_url: sourceUrl.trim(),
      is_third_party: isThirdParty,
      is_verified: isVerified,
      image_url: imageUrl.trim(),
      banner_template: bannerTemplate,
      banner_color: bannerColor,
      banner_custom: bannerCustom,
      status: targetStatus,
      allow_duplicate: allowDuplicate,
    };
  };

  const handleSave = async (targetStatus) => {
    setError('');
    setTouched({
      title: true,
      companyName: true,
      location: true,
      description: true,
      applyUrl: true,
      sourceUrl: true,
      companyWebsite: true,
    });

    if (!title.trim() || !companyName.trim()) {
      setError('Please enter both a job title and company name.');
      setTimeout(() => errorAlertRef.current?.focus(), 0);
      return;
    }

    if (!isValidUrlInput(applyUrl, { allowMailto: true })) {
      setError('Official application URL must start with https://, http://, or mailto:.');
      setTimeout(() => errorAlertRef.current?.focus(), 0);
      return;
    }

    if (!isValidUrlInput(sourceUrl)) {
      setError('Source URL must be a valid https:// or http:// URL.');
      setTimeout(() => errorAlertRef.current?.focus(), 0);
      return;
    }

    if (!isValidUrlInput(companyWebsite)) {
      setError('Company website must be a valid https:// or http:// URL.');
      setTimeout(() => errorAlertRef.current?.focus(), 0);
      return;
    }

    if (salaryMin && salaryMax && Number(salaryMax) < Number(salaryMin)) {
      setError('Maximum salary cannot be lower than minimum salary.');
      setTimeout(() => errorAlertRef.current?.focus(), 0);
      return;
    }

    if (targetStatus === 'Live') {
      if (!location.trim()) {
        setError('Location is required before publishing a Live job.');
        setTimeout(() => errorAlertRef.current?.focus(), 0);
        return;
      }
      if (description.trim().length < 10) {
        setError('Please provide a clear job description before publishing.');
        setTimeout(() => errorAlertRef.current?.focus(), 0);
        return;
      }
      if (!applyUrl.trim()) {
        setError('Official application URL is required before publishing a Live job.');
        setTimeout(() => errorAlertRef.current?.focus(), 0);
        return;
      }
      if (isThirdParty && !sourceName.trim() && !sourceUrl.trim()) {
        setError('Third-party job listings require a Source name or Source URL.');
        setTimeout(() => errorAlertRef.current?.focus(), 0);
        return;
      }
    }

    setSaving(true);
    try {
      const payload = buildPayload(targetStatus);
      if (isEdit) {
        await api.put(`/jobs/${initialJob.id}`, payload);
      } else {
        await api.post('/jobs', payload);
      }
      invalidateApiCache();
      navigate('/admin/jobs');
    } catch (err) {
      if (err.response?.status === 409 && Array.isArray(err.response?.data?.duplicates)) {
        setDuplicates(err.response.data.duplicates);
      }
      setError(err.response?.data?.error || 'Could not save job listing.');
      setTimeout(() => errorAlertRef.current?.focus(), 0);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!isEdit) return;
    if (!window.confirm(`Delete "${title}" permanently?`)) return;
    setSaving(true);
    try {
      await api.delete(`/jobs/${initialJob.id}`);
      invalidateApiCache();
      navigate('/admin/jobs');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete job.');
      setSaving(false);
    }
  };

  const previewSalary =
    salaryDisplay.trim() ||
    (salaryMin && salaryMax
      ? `₹${Math.round(Number(salaryMin) / 100000)}–${Math.round(Number(salaryMax) / 100000)}L`
      : '');

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="text-2xl font-bold text-[#0F172A]">
          {isEdit ? 'Edit job' : 'Post a new job'}
        </h1>

        <div className="flex flex-wrap items-center gap-2.5">
          {isEdit ? (
            <>
              <button
                type="button"
                onClick={() => navigate('/admin/jobs')}
                className="px-4 py-2 rounded-xl bg-white border border-[#E2E8F0] text-sm font-medium text-[#0F172A] hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(status === 'Live' ? 'Draft' : 'Live')}
                className="px-4 py-2 rounded-xl bg-white border border-[#E2E8F0] text-sm font-medium text-[#0F172A] hover:bg-slate-50"
              >
                {status === 'Live' ? 'Unpublish' : 'Publish'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(status)}
                className="px-5 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save changes'}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('Draft')}
                className="px-4 py-2 rounded-xl bg-white border border-[#E2E8F0] text-sm font-medium text-[#0F172A] hover:bg-slate-50"
              >
                Save draft
              </button>
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="px-4 py-2 rounded-xl bg-white border border-[#E2E8F0] text-sm font-medium text-[#0F172A] hover:bg-slate-50"
              >
                Preview
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('Live')}
                className="px-5 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold disabled:opacity-60"
              >
                {saving ? 'Publishing...' : 'Publish'}
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div
          ref={errorAlertRef}
          tabIndex={-1}
          role="alert"
          className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 focus:outline-none"
        >
          {error}
        </div>
      )}

      {duplicates.length > 0 && (
        <div
          role="status"
          className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3.5 text-sm text-amber-900 space-y-2"
        >
          <div className="flex items-start gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Possible duplicate {duplicates.length === 1 ? 'listing' : 'listings'} already active for this company or application link:
            </span>
          </div>
          <ul className="list-disc pl-6 text-xs space-y-1">
            {duplicates.map((dup) => (
              <li key={dup.id}>
                <span className="font-medium">{dup.title}</span> · {dup.company_name} ({dup.location}) [{dup.status}] —{' '}
                <Link to={`/admin/jobs/${dup.id}/edit`} className="underline text-[#4F46E5]">
                  Open existing #{dup.id}
                </Link>
              </li>
            ))}
          </ul>
          <label className="inline-flex items-center gap-2 pt-1 text-xs font-medium text-amber-950 cursor-pointer">
            <input
              type="checkbox"
              checked={allowDuplicate}
              onChange={(e) => setAllowDuplicate(e.target.checked)}
              className="w-4 h-4 rounded accent-[#4F46E5]"
            />
            Confirm this is a separate opening and allow saving anyway
          </label>
        </div>
      )}

      {/* Split Screen Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 4 Numbered Form Sections */}
        <div className="xl:col-span-8 space-y-5">
          {/* Section 1: Basics */}
          <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
            <h2 className="text-sm font-bold text-[#0F172A]">1 · Basics</h2>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-6">
                <label htmlFor="job-title" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Job title
                </label>
                <input
                  id="job-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Senior Frontend Engineer"
                  className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
                />
              </div>

              <div className="md:col-span-3">
                <label htmlFor="job-category" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Category
                </label>
                <select
                  id="job-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] bg-white"
                >
                  {(settings.categories || ['Engineering', 'Design', 'Marketing', 'Sales', 'Data']).map(
                    (cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div className="md:col-span-3">
                <label htmlFor="job-type" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Job type
                </label>
                <select
                  id="job-type"
                  value={jobType}
                  onChange={(e) => setJobType(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] bg-white"
                >
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Internship">Internship</option>
                  <option value="Contract">Contract</option>
                </select>
              </div>

              <div className="md:col-span-3">
                <label htmlFor="work-mode" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Work mode
                </label>
                <select
                  id="work-mode"
                  value={workMode}
                  onChange={(e) => setWorkMode(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] bg-white"
                >
                  <option value="Hybrid">Hybrid</option>
                  <option value="Remote">Remote</option>
                  <option value="On-site">On-site</option>
                </select>
              </div>

              <div className="md:col-span-5">
                <label htmlFor="job-location" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Location
                </label>
                <input
                  id="job-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Bengaluru, IN"
                  className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
                />
              </div>

              <div className="md:col-span-4">
                <label htmlFor="job-deadline" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Deadline
                </label>
                <input
                  id="job-deadline"
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>
            </div>
          </section>

          {/* Section 2: Company */}
          <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#0F172A]">2 · Company</h2>
              {companies.length > 0 && (
                <select
                  aria-label="Choose existing company"
                  value={companyId}
                  onChange={(e) => handleSelectCompany(e.target.value)}
                  className="text-xs rounded-lg border border-[#E2E8F0] px-2.5 py-1 bg-white text-[#64748B]"
                >
                  <option value="">Select existing company...</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              <div className="md:col-span-4">
                <label htmlFor="company-name" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Company name
                </label>
                <input
                  id="company-name"
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => {
                    setCompanyName(e.target.value);
                    setCompanyId('');
                  }}
                  placeholder="Acme Labs"
                  className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
                />
              </div>

              <div className="md:col-span-3">
                <span className="block text-xs font-medium text-[#64748B] mb-1.5">Logo</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingLogo}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] hover:bg-slate-50 truncate"
                >
                  {uploadingLogo ? (
                    'Uploading...'
                  ) : uploadedFileName ? (
                    <>
                      <span className="truncate">{uploadedFileName}</span>
                      <Check className="w-4 h-4 text-[#10B981] shrink-0" />
                    </>
                  ) : companyLogoUrl ? (
                    <>
                      <span>Logo uploaded</span>
                      <Check className="w-4 h-4 text-[#10B981] shrink-0" />
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 text-[#64748B]" />
                      Upload
                    </>
                  )}
                </button>
              </div>

              <div className="md:col-span-5">
                <label htmlFor="company-website" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Website
                </label>
                <input
                  id="company-website"
                  type="url"
                  value={companyWebsite}
                  onChange={(e) => setCompanyWebsite(e.target.value)}
                  placeholder="https://"
                  className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
                />
              </div>
            </div>
          </section>

          {/* Section 3: Details */}
          <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
            <h2 className="text-sm font-bold text-[#0F172A]">3 · Details</h2>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="job-description" className="text-xs font-medium text-[#64748B]">
                  Description (rich text)
                </label>
                <div className="flex items-center gap-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-0.5">
                  <button
                    type="button"
                    onClick={() => applyFormat('**')}
                    aria-label="Bold"
                    className="p-1.5 rounded hover:bg-white text-[#64748B] hover:text-[#0F172A]"
                  >
                    <Bold className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyFormat('*')}
                    aria-label="Italic"
                    className="p-1.5 rounded hover:bg-white text-[#64748B] hover:text-[#0F172A]"
                  >
                    <Italic className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyFormat('\n- ', '')}
                    aria-label="Bullet list"
                    className="p-1.5 rounded hover:bg-white text-[#64748B] hover:text-[#0F172A]"
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyFormat('\n> ', '')}
                    aria-label="Quote"
                    className="p-1.5 rounded hover:bg-white text-[#64748B] hover:text-[#0F172A]"
                  >
                    <Quote className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyFormat('[', '](https://)')}
                    aria-label="Insert link"
                    className="p-1.5 rounded hover:bg-white text-[#64748B] hover:text-[#0F172A]"
                  >
                    <LinkIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <textarea
                ref={descRef}
                id="job-description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the team, product, and role impact..."
                className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="job-responsibilities" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Responsibilities (one per line)
                </label>
                <textarea
                  id="job-responsibilities"
                  rows={3}
                  value={responsibilities}
                  onChange={(e) => setResponsibilities(e.target.value)}
                  placeholder="Lead UI architecture..."
                  className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
                />
              </div>

              <div>
                <label htmlFor="job-requirements" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Requirements &amp; skills (one per line)
                </label>
                <textarea
                  id="job-requirements"
                  rows={3}
                  value={requirements}
                  onChange={(e) => setRequirements(e.target.value)}
                  placeholder="5+ yrs React, TypeScript..."
                  className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="job-skills" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Skill tags (comma-separated)
                </label>
                <input
                  id="job-skills"
                  type="text"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  placeholder="React, TypeScript, Design systems"
                  className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
                />
              </div>
              <div>
                <label htmlFor="job-education" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Educational qualifications
                </label>
                <input
                  id="job-education"
                  type="text"
                  value={education}
                  onChange={(e) => setEducation(e.target.value)}
                  placeholder="Only enter if specified in official JD (e.g. B.E / B.Tech)"
                  className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="job-eligibility" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Eligibility criteria (optional)
                </label>
                <textarea
                  id="job-eligibility"
                  rows={2}
                  value={eligibility}
                  onChange={(e) => setEligibility(e.target.value)}
                  placeholder="Graduation batch, CGPA cut-off, work authorization..."
                  className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
                />
              </div>
              <div>
                <label htmlFor="job-app-process" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Application &amp; selection process (optional)
                </label>
                <textarea
                  id="job-app-process"
                  rows={2}
                  value={applicationProcess}
                  onChange={(e) => setApplicationProcess(e.target.value)}
                  placeholder="Only enter verified stages (one per line, e.g. Online assessment)"
                  className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="job-editorial" className="block text-xs font-medium text-[#64748B] mb-1.5">
                Original editorial guidance for candidates (recommended for SEO &amp; AdSense quality)
              </label>
              <textarea
                id="job-editorial"
                rows={2}
                value={editorialGuidance}
                onChange={(e) => setEditorialGuidance(e.target.value)}
                placeholder="Write concise, original candidate guidance: role context, resume tips, or verification notes..."
                className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
              />
            </div>

            {/* Job Image / Automatic Banner Studio */}
            <div className="pt-4 border-t border-[#E2E8F0] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                    <Sparkles className="w-3.5 h-3.5 text-[#4F46E5]" />
                    Job Banner Studio (1200 × 630 Open Graph)
                  </span>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Auto-generates on Publish and regenerates when job details change, or replace manually.
                  </p>
                </div>
                {bannerCustom && (
                  <button
                    type="button"
                    onClick={() => {
                      setBannerCustom(false);
                      setImageUrl('');
                      setBannerNotice('Switched back to automatic Launchdesk banner generation.');
                    }}
                    className="px-3 py-1.5 rounded-lg border border-[#4F46E5]/30 bg-[#EEF2FF] text-xs font-semibold text-[#4F46E5] hover:bg-[#E0E7FF]"
                  >
                    Use auto-banner
                  </button>
                )}
              </div>

              {/* Template & Colour Selectors */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7 space-y-2">
                  <span className="block text-xs font-medium text-[#64748B]">Banner template</span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {BANNER_TEMPLATES.map((tpl) => {
                      const active = bannerTemplate === tpl.id && !bannerCustom;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => {
                            setBannerTemplate(tpl.id);
                            setBannerCustom(false);
                          }}
                          aria-pressed={bannerTemplate === tpl.id}
                          className={`text-left p-2.5 rounded-xl border transition-all ${
                            active
                              ? 'border-[#4F46E5] bg-[#EEF2FF]/60 ring-1 ring-[#4F46E5]'
                              : bannerTemplate === tpl.id
                                ? 'border-[#4F46E5]/50 bg-slate-50'
                                : 'border-[#E2E8F0] hover:border-slate-300 bg-white'
                          }`}
                        >
                          <div className="text-xs font-semibold text-[#0F172A]">{tpl.name}</div>
                          <div className="text-[11px] text-[#64748B] mt-0.5 leading-snug">
                            {tpl.description}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-2">
                  <span className="block text-xs font-medium text-[#64748B]">Accent colour</span>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {BANNER_COLORS.map((swatch) => {
                      const selected = bannerColor.toUpperCase() === swatch.hex;
                      return (
                        <button
                          key={swatch.id}
                          type="button"
                          title={swatch.label}
                          aria-label={`Select ${swatch.label} (${swatch.hex})`}
                          onClick={() => {
                            setBannerColor(swatch.hex);
                            setBannerCustom(false);
                          }}
                          className={`w-8 h-8 rounded-full border-2 transition-transform ${
                            selected ? 'border-[#0F172A] scale-110 ring-2 ring-[#4F46E5]/30' : 'border-white shadow-sm'
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                        />
                      );
                    })}
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-mono text-[#334155] cursor-pointer">
                      <input
                        type="color"
                        aria-label="Custom banner colour"
                        value={/^#[0-9A-Fa-f]{6}$/.test(bannerColor) ? bannerColor : '#4F46E5'}
                        onChange={(e) => {
                          setBannerColor(e.target.value.toUpperCase());
                          setBannerCustom(false);
                        }}
                        className="w-5 h-5 border-0 bg-transparent p-0 cursor-pointer"
                      />
                      <span>{bannerColor}</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Live Banner Studio Preview */}
              <div className="rounded-2xl border border-[#E2E8F0] overflow-hidden bg-slate-50 shadow-sm max-w-xl">
                {bannerCustom && imageUrl ? (
                  <img
                    src={imageUrl}
                    alt={`${title || 'Job'} custom cover preview`}
                    className="w-full aspect-[1200/630] object-contain bg-white"
                    decoding="async"
                  />
                ) : (
                  <BannerPreview
                    title={title}
                    companyName={companyName}
                    companyLogoUrl={companyLogoUrl}
                    experienceLevel={experienceLevel}
                    location={location || workMode}
                    jobType={jobType}
                    template={bannerTemplate}
                    color={bannerColor}
                  />
                )}
              </div>

              {/* Banner Actions: Regenerate, Download, Manual Upload / URL */}
              <input
                ref={jobImageInputRef}
                type="file"
                accept="image/*"
                onChange={handleJobImageUpload}
                className="hidden"
              />
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={generatingBanner}
                  onClick={handleRegenerateBanner}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${generatingBanner ? 'animate-spin' : ''}`} />
                  {generatingBanner ? 'Generating...' : imageUrl && !bannerCustom ? 'Regenerate banner' : 'Generate 1200×630 PNG'}
                </button>
                <button
                  type="button"
                  disabled={downloadingBanner}
                  onClick={handleDownloadBanner}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-medium text-[#0F172A] disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5 text-[#4F46E5]" />
                  {downloadingBanner ? 'Preparing...' : 'Download PNG'}
                </button>
                <button
                  type="button"
                  disabled={uploadingJobImage}
                  onClick={() => jobImageInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-slate-100 text-xs font-medium text-[#0F172A]"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-[#64748B]" />
                  {uploadingJobImage ? 'Uploading...' : 'Replace manually'}
                </button>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setImageUrl('');
                      setBannerCustom(false);
                      setBannerNotice('');
                    }}
                    aria-label="Clear saved banner URL"
                    className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-medium text-[#64748B] hover:text-rose-600 hover:bg-rose-50"
                  >
                    <X className="w-3.5 h-3.5" /> Clear URL
                  </button>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <input
                  type="url"
                  aria-label="Job image URL"
                  value={imageUrl}
                  onChange={(e) => {
                    const val = e.target.value;
                    setImageUrl(val);
                    setBannerCustom(Boolean(val.trim()));
                  }}
                  placeholder="Generated or custom banner image URL (https://...)"
                  className="flex-1 rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-xs text-[#0F172A]"
                />
              </div>

              {bannerNotice && (
                <p className="text-xs font-medium text-[#059669]">{bannerNotice}</p>
              )}
            </div>
          </section>

          {/* Section 4: Pay, source, verification & apply */}
          <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-5">
            <h2 className="text-sm font-bold text-[#0F172A]">4 · Pay, source, verification &amp; apply</h2>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-3">
                <label htmlFor="salary-display" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Salary display (optional)
                </label>
                <input
                  id="salary-display"
                  type="text"
                  value={salaryDisplay}
                  onChange={(e) => setSalaryDisplay(e.target.value)}
                  placeholder="Leave blank if undisclosed"
                  className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="salary-min" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Min (₹/yr)
                </label>
                <input
                  id="salary-min"
                  type="number"
                  min={0}
                  value={salaryMin}
                  onChange={(e) => setSalaryMin(e.target.value)}
                  placeholder="e.g. 2800000"
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="salary-max" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Max (₹/yr)
                </label>
                <input
                  id="salary-max"
                  type="number"
                  min={0}
                  value={salaryMax}
                  onChange={(e) => setSalaryMax(e.target.value)}
                  placeholder="e.g. 4000000"
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="experience-level" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Experience
                </label>
                <select
                  id="experience-level"
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] bg-white"
                >
                  <option value="Fresher">Fresher</option>
                  <option value="1-3 yrs">1-3 yrs</option>
                  <option value="3-6 yrs">3-6 yrs</option>
                  <option value="6+ yrs">6+ yrs</option>
                </select>
              </div>

              <div className="md:col-span-3">
                <label htmlFor="job-benefits" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Benefits (tags)
                </label>
                <input
                  id="job-benefits"
                  type="text"
                  value={benefits}
                  onChange={(e) => setBenefits(e.target.value)}
                  placeholder="Health, WFH, ESOP"
                  className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
                />
              </div>

              <div className="md:col-span-12">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={salaryVerified}
                    onChange={(e) => setSalaryVerified(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#4F46E5]"
                  />
                  Salary range verified from official company source / job notice
                </label>
              </div>

              <div className="md:col-span-7">
                <label htmlFor="apply-url" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Official application URL or email
                </label>
                <input
                  id="apply-url"
                  type="text"
                  value={applyUrl}
                  onChange={(e) => setApplyUrl(e.target.value)}
                  onBlur={() => markTouched('applyUrl')}
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-invalid={
                    touched.applyUrl && !isValidUrlInput(applyUrl, { allowMailto: true })
                      ? 'true'
                      : 'false'
                  }
                  placeholder="https://company.com/careers/role"
                  className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
                />
              </div>

              {isEdit && (
                <div className="md:col-span-5 flex items-end justify-between gap-3">
                  <div className="flex-1">
                    <label htmlFor="job-status" className="block text-xs font-medium text-[#64748B] mb-1.5">
                      Status
                    </label>
                    <select
                      id="job-status"
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] bg-white"
                    >
                      <option value="Live">Live</option>
                      <option value="Draft">Draft</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              )}
            </div>

            {/* Source Attribution & Verification */}
            <fieldset className="pt-4 border-t border-[#E2E8F0] space-y-3">
              <legend className="text-xs font-semibold text-[#0F172A] px-1">
                Source attribution &amp; admin verification
              </legend>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                <div className="md:col-span-5">
                  <label htmlFor="source-name" className="block text-xs font-medium text-[#64748B] mb-1.5">
                    Source label (optional)
                  </label>
                  <input
                    id="source-name"
                    type="text"
                    value={sourceName}
                    onChange={(e) => setSourceName(e.target.value)}
                    placeholder="e.g. Official Company Careers"
                    className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
                  />
                </div>

                <div className="md:col-span-7">
                  <label htmlFor="source-url" className="block text-xs font-medium text-[#64748B] mb-1.5">
                    Source URL (if aggregated / third-party reference)
                  </label>
                  <input
                    id="source-url"
                    type="url"
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    onBlur={() => markTouched('sourceUrl')}
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    aria-invalid={touched.sourceUrl && !isValidUrlInput(sourceUrl) ? 'true' : 'false'}
                    placeholder="https://company.com/careers"
                    className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isThirdParty}
                    onChange={(e) => setIsThirdParty(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#4F46E5]"
                  />
                  Mark as third-party / external job source
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#065F46] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isVerified}
                    onChange={(e) => setIsVerified(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#10B981]"
                  />
                  <ShieldCheck className="w-4 h-4 text-[#10B981]" />
                  Verified listing (checked against official source)
                </label>
              </div>

              {isEdit && initialJob?.last_verified_at && (
                <p className="text-xs text-[#64748B]">
                  Last verified on {formatShortDate(initialJob.last_verified_at)}
                  {initialJob.verified_by ? ` by ${initialJob.verified_by}` : ''}
                </p>
              )}
            </fieldset>
          </section>
        </div>

        {/* Right Sticky Live Preview Card */}
        <aside className="xl:col-span-4 sticky top-6">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#0F172A]">Live preview</h2>

            <div className="rounded-xl border border-[#E2E8F0] overflow-hidden bg-[#F8FAFC]/50">
              {bannerCustom && imageUrl ? (
                <img
                  src={imageUrl}
                  alt={`${title || 'Job'} cover`}
                  className="w-full aspect-[1200/630] object-contain bg-white border-b border-[#E2E8F0]"
                  decoding="async"
                />
              ) : (
                <BannerPreview
                  title={title}
                  companyName={companyName}
                  companyLogoUrl={companyLogoUrl}
                  experienceLevel={experienceLevel}
                  location={location || workMode}
                  jobType={jobType}
                  template={bannerTemplate}
                  color={bannerColor}
                  compact
                  className="border-b border-[#E2E8F0]"
                />
              )}
              <div className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <CompanyAvatar
                    name={companyName || 'Acme Labs'}
                    logoUrl={companyLogoUrl}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[#0F172A] leading-snug">
                      {title || 'Untitled job opening'}
                    </div>
                    <div className="text-xs text-[#64748B] mt-0.5">
                      {companyName || 'Company name'} · {location || 'Location'}
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#64748B]">
                  <Bookmark className="w-3 h-3" /> Save
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap gap-1.5">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EEF2FF] text-[#4F46E5] font-medium">
                    {jobType}
                  </span>
                  {previewSalary && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EEF2FF] text-[#4F46E5] font-medium">
                      {previewSalary}
                    </span>
                  )}
                </div>
                <span className="text-[#64748B]">Just now</span>
              </div>
              </div>
            </div>

            <div className="text-xs text-[#64748B]">
              {isEdit
                ? `Status: ${status} · Last edited ${formatShortDate(initialJob.updated_at || new Date())}`
                : 'Status: Draft · Ready to publish'}
            </div>
          </div>
        </aside>
      </div>

      {/* Preview Modal */}
      <ModalDialog
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={title || 'Untitled opening'}
        subtitle={`${companyName || 'Company'} · ${location || 'Location'} · ${workMode}`}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4 text-sm text-[#334155]">
          {bannerCustom && imageUrl ? (
            <img
              src={imageUrl}
              alt={`${title || 'Job'} banner`}
              className="w-full aspect-[1200/630] object-contain bg-white rounded-xl border border-[#E2E8F0]"
              decoding="async"
            />
          ) : (
            <BannerPreview
              title={title}
              companyName={companyName}
              companyLogoUrl={companyLogoUrl}
              experienceLevel={experienceLevel}
              location={location || workMode}
              jobType={jobType}
              template={bannerTemplate}
              color={bannerColor}
              className="rounded-xl border border-[#E2E8F0]"
            />
          )}
          <div className="flex flex-wrap gap-2">
            <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-[#EEF2FF] text-[#4F46E5]">
              {jobType}
            </span>
            {previewSalary && (
              <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-[#0F172A]">
                {previewSalary}
              </span>
            )}
            <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-[#D1FAE5] text-[#065F46]">
              {category}
            </span>
          </div>
          <div>
            <h3 className="font-semibold text-[#0F172A] mb-1">About the role</h3>
            <p className="whitespace-pre-line">{stripMarkdown(description) || 'No description entered yet.'}</p>
          </div>
          {responsibilities && (
            <div>
              <h3 className="font-semibold text-[#0F172A] mb-1">Responsibilities</h3>
              <p className="whitespace-pre-line">{stripMarkdown(responsibilities)}</p>
            </div>
          )}
          {requirements && (
            <div>
              <h3 className="font-semibold text-[#0F172A] mb-1">Requirements</h3>
              <p className="whitespace-pre-line">{stripMarkdown(requirements)}</p>
            </div>
          )}
        </div>
      </ModalDialog>
    </div>
  );
}
