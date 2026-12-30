import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../lib/api';

const DEFAULT_SETTINGS = {
  site_name: 'Launchdesk',
  tagline: 'Every opening, one desk.',
  logo_url: '',
  categories: ['Engineering', 'Design', 'Marketing', 'Sales', 'Data'],
  notify_on_expiry: true,
  meta_description: 'Every opening, one desk. Find it, track it, land it.',
  rss_path: '/jobs.rss',
};

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const refreshSettings = useCallback(async () => {
    try {
      const { data } = await api.get('/settings');
      if (data?.settings) {
        setSettings({ ...DEFAULT_SETTINGS, ...data.settings });
      }
    } catch {
      // Fall back to defaults cleanly
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  return (
    <SettingsContext.Provider value={{ settings, setSettings, refreshSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
