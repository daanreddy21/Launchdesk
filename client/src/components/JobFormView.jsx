import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
} from 'lucide-react';
import { CompanyAvatar } from './CompanyAvatar';
import { ModalDialog } from './ModalDialog';
import { useSettings } from '../context/SettingsContext';
import { api } from '../lib/api';
import { formatShortDate, stripMarkdown } from '../lib/format';

export function JobFormView({ initialJob = null }) {
  const isEdit = Boolean(initialJob?.id);
  const navigate = useNavigate();
  const { settings } = useSettings();
  const descRef = useRef(null);
  const fileInputRef = useRef(null);
  const jobImageInputRef = useRef(null);

  const [companies, setCompanies] = useState([]);
  const [title, setTitle] = useState(initialJob?.title || '');
  const [category, setCategory] = useState(initialJob?.category || 'Engineering');
  const [jobType, setJobType] = useState(initialJob?.job_type || 'Full-time');
  const [workMode, setWorkMode] = useState(initialJob?.work_mode || 'Hybrid');
  const [location, setLocation] = useState(initialJob?.location || 'Bengaluru, IN');
  const [openings, setOpenings] = useState(initialJob?.openings || 1);
  const [deadline, setDeadline] = useState(
    initialJob?.deadline ? String(initialJob.deadline).slice(0, 10) : ''
  );

  const [companyId, setCompanyId] = useState(initialJob?.company_id || '');
  const [companyName, setCompanyName] = useState(initialJob?.company_name || '');
  const [companyWebsite, setCompanyWebsite] = useState(initialJob?.company_website || 'https://');
  const [companyLogoUrl, setCompanyLogoUrl] = useState(initialJob?.company_logo_url || '');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [description, setDescription] = useState(initialJob?.description || '');
  const [responsibilities, setResponsibilities] = useState(initialJob?.responsibilities || '');
  const [requirements, setRequirements] = useState(initialJob?.requirements || '');
  const [skillsText, setSkillsText] = useState(
    Array.isArray(initialJob?.skills) ? initialJob.skills.join(', ') : ''
  );
  const [education, setEducation] = useState(initialJob?.education || 'B.E / B.Tech');

  const [salaryMin, setSalaryMin] = useState(initialJob?.salary_min || '');
  const [salaryMax, setSalaryMax] = useState(initialJob?.salary_max || '');
  const [salaryDisplay, setSalaryDisplay] = useState(initialJob?.salary_display || '');
  const [experienceLevel, setExperienceLevel] = useState(
    initialJob?.experience_level || '3-6 yrs'
  );
  const [benefits, setBenefits] = useState(initialJob?.benefits || '');
  const [applyUrl, setApplyUrl] = useState(initialJob?.apply_url || 'https://');
  const [imageUrl, setImageUrl] = useState(initialJob?.image_url || '');
  const [uploadingJobImage, setUploadingJobImage] = useState(false);
  const [status, setStatus] = useState(initialJob?.status || 'Draft');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    api
      .get('/companies')
      .then(({ data }) => {
        setCompanies(data.companies || []);
      })
      .catch(() => {});
  }, []);

  const handleSelectCompany = (selectedId) => {
    setCompanyId(selectedId);
    const match = companies.find((c) => String(c.id) === String(selectedId));
    if (match) {
      setCompanyName(match.name);
      setCompanyWebsite(match.website || 'https://');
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
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setImageUrl(data.url);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to upload job image');
    } finally {
      setUploadingJobImage(false);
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
      openings: Number(openings) || 1,
      deadline: deadline || null,
      company_id: companyId || undefined,
      company_name: companyName.trim(),
      company_website: companyWebsite.trim(),
      company_logo_url: companyLogoUrl.trim(),
      description,
      responsibilities,
      requirements,
      skills: skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      education: education.trim(),
      salary_min: Number(salaryMin) || 0,
      salary_max: Number(salaryMax) || 0,
      salary_display: computedDisplay,
      experience_level: experienceLevel,
      benefits: benefits.trim(),
      apply_url: applyUrl.trim(),
      image_url: imageUrl.trim(),
      status: targetStatus,
    };
  };

  const handleSave = async (targetStatus) => {
    setError('');
    if (!title.trim() || !companyName.trim()) {
      setError('Please enter both a job title and company name.');
      return;
    }

    setSaving(true);
    try {
      const payload = buildPayload(targetStatus);
      if (isEdit) {
        await api.put(`/jobs/${initialJob.id}`, payload);
      } else {
        await api.post('/jobs', payload);
      }
      navigate('/admin/jobs');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save job listing.');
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
      : '₹28–40L');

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
        <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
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

              <div className="md:col-span-4">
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

              <div className="md:col-span-2">
                <label htmlFor="job-openings" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Openings
                </label>
                <input
                  id="job-openings"
                  type="number"
                  min={1}
                  value={openings}
                  onChange={(e) => setOpenings(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>

              <div className="md:col-span-3">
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
                  Education
                </label>
                <input
                  id="job-education"
                  type="text"
                  value={education}
                  onChange={(e) => setEducation(e.target.value)}
                  placeholder="B.E / B.Tech"
                  className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
                />
              </div>
            </div>

            {/* Job Image / Banner Section */}
            <div className="pt-2 border-t border-[#E2E8F0]">
              <span className="block text-xs font-medium text-[#64748B] mb-2">
                Job cover image (shown on job cards, preview &amp; details page)
              </span>
              <input
                ref={jobImageInputRef}
                type="file"
                accept="image/*"
                onChange={handleJobImageUpload}
                className="hidden"
              />
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  disabled={uploadingJobImage}
                  onClick={() => jobImageInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-slate-100 text-sm font-medium text-[#0F172A] shrink-0"
                >
                  <ImageIcon className="w-4 h-4 text-[#4F46E5]" />
                  {uploadingJobImage ? 'Uploading image...' : imageUrl ? 'Replace job image' : 'Upload job image'}
                </button>
                <input
                  type="url"
                  aria-label="Job image URL"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Or paste an image URL (https://...)"
                  className="flex-1 rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A]"
                />
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    aria-label="Remove job image"
                    className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-medium text-[#64748B] hover:text-rose-600 hover:bg-rose-50"
                  >
                    <X className="w-3.5 h-3.5" /> Remove
                  </button>
                )}
              </div>
              {imageUrl && (
                <div className="mt-3 rounded-xl overflow-hidden border border-[#E2E8F0] max-w-sm bg-slate-50">
                  <img
                    src={imageUrl}
                    alt={`${title || 'Job'} cover preview`}
                    className="w-full h-32 object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              )}
            </div>
          </section>

          {/* Section 4: Pay, perks & apply */}
          <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
            <h2 className="text-sm font-bold text-[#0F172A]">4 · Pay, perks &amp; apply</h2>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-3">
                <label htmlFor="salary-display" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Salary display
                </label>
                <input
                  id="salary-display"
                  type="text"
                  value={salaryDisplay}
                  onChange={(e) => setSalaryDisplay(e.target.value)}
                  placeholder="₹28–40L"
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
                  value={salaryMin}
                  onChange={(e) => setSalaryMin(e.target.value)}
                  placeholder="2800000"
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
                  value={salaryMax}
                  onChange={(e) => setSalaryMax(e.target.value)}
                  placeholder="4000000"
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

              <div className="md:col-span-7">
                <label htmlFor="apply-url" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Apply link or email
                </label>
                <input
                  id="apply-url"
                  type="text"
                  value={applyUrl}
                  onChange={(e) => setApplyUrl(e.target.value)}
                  placeholder="https://acme.com/careers"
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
          </section>
        </div>

        {/* Right Sticky Live Preview Card */}
        <aside className="xl:col-span-4 sticky top-6">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#0F172A]">Live preview</h2>

            <div className="rounded-xl border border-[#E2E8F0] overflow-hidden bg-[#F8FAFC]/50">
              {imageUrl && (
                <img
                  src={imageUrl}
                  alt={`${title || 'Job'} cover`}
                  className="w-full h-32 object-cover border-b border-[#E2E8F0]"
                  decoding="async"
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
                      {title || 'Senior Frontend Engineer'}
                    </div>
                    <div className="text-xs text-[#64748B] mt-0.5">
                      {companyName || 'Acme Labs'} · {location || 'Bengaluru, IN'}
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
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EEF2FF] text-[#4F46E5] font-medium">
                    {previewSalary}
                  </span>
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
        subtitle={`${companyName || 'Company'} · ${location} · ${workMode}`}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4 text-sm text-[#334155]">
          {imageUrl && (
            <img
              src={imageUrl}
              alt={`${title || 'Job'} banner`}
              className="w-full h-44 object-cover rounded-xl border border-[#E2E8F0]"
              decoding="async"
            />
          )}
          <div className="flex flex-wrap gap-2">
            <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-[#EEF2FF] text-[#4F46E5]">
              {jobType}
            </span>
            <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-[#0F172A]">
              {previewSalary}
            </span>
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
