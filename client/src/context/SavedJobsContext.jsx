import { createContext, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'launchdesk_saved_jobs';
const SavedJobsContext = createContext(null);

export function SavedJobsProvider({ children }) {
  const [savedIds, setSavedIds] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.map(Number).filter(Boolean) : [];
    } catch {
      return [];
    }
  });
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage quota issues
    }
  }, [savedIds]);

  const toggleSaveJob = (jobId) => {
    const id = Number(jobId);
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const isJobSaved = (jobId) => savedIds.includes(Number(jobId));

  const clearSaved = () => setSavedIds([]);

  return (
    <SavedJobsContext.Provider
      value={{
        savedIds,
        toggleSaveJob,
        isJobSaved,
        clearSaved,
        drawerOpen,
        setDrawerOpen,
      }}
    >
      {children}
    </SavedJobsContext.Provider>
  );
}

export function useSavedJobs() {
  const ctx = useContext(SavedJobsContext);
  if (!ctx) throw new Error('useSavedJobs must be used inside SavedJobsProvider');
  return ctx;
}
