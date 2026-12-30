import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AdminLayout } from '../../components/AdminLayout';
import { JobFormView } from '../../components/JobFormView';
import { useSettings } from '../../context/SettingsContext';
import { api } from '../../lib/api';

export function AdminJobEditorPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { settings } = useSettings();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(isEdit);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = `${isEdit ? 'Edit job' : 'Post a job'} | ${settings.site_name} Admin`;
  }, [isEdit, settings.site_name]);

  useEffect(() => {
    if (!isEdit) {
      setJob(null);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError('');
    api
      .get(`/jobs/${id}`, { params: { preview: '1' } })
      .then(({ data }) => {
        if (active) setJob(data.job);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.error || 'Could not load job.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, isEdit]);

  return (
    <AdminLayout>
      {loading ? (
        <div className="h-64 rounded-2xl bg-white border border-[#E2E8F0] animate-pulse" />
      ) : error ? (
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-8 text-center text-sm text-rose-600">
          {error}
        </div>
      ) : (
        <JobFormView key={id || 'new'} initialJob={job} />
      )}
    </AdminLayout>
  );
}
