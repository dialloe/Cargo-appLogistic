import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { crudApi } from '../services/api';

const STORAGE_KEY = 'cargo_hub_settings_v1';

const DEFAULT_SETTINGS = {
  appTitle: 'Cargo Hub',
  freightSubtitle: 'Fret • Entrepôt • Caisses',
  logoUrl: ''
};

const AppSettingsContext = createContext(null);

export function AppSettingsProvider({ children }) {
  const [settings, setSettings] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch {
      // ignorer erreur de lecture localStorage
    }
    return DEFAULT_SETTINGS;
  });

  const refreshSettings = useCallback(async () => {
    if (!crudApi.getSettings) return;
    try {
      const remote = await crudApi.getSettings();
      if (remote && typeof remote === 'object') {
        const merged = { ...DEFAULT_SETTINGS, ...remote };
        setSettings(merged);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      }
    } catch {
      // garder le cache local si l'API n'est pas encore prête
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  useEffect(() => {
    document.title = settings.freightSubtitle
      ? `${settings.appTitle} — ${settings.freightSubtitle}`
      : settings.appTitle;
  }, [settings.appTitle, settings.freightSubtitle]);

  const saveSettings = useCallback(async (nextValues) => {
    const merged = {
      ...DEFAULT_SETTINGS,
      ...nextValues,
      appTitle: String(nextValues.appTitle ?? '').trim() || DEFAULT_SETTINGS.appTitle,
      freightSubtitle: String(nextValues.freightSubtitle ?? '').trim()
    };

    if (crudApi.updateSettings) {
      await crudApi.updateSettings(merged);
    }

    setSettings(merged);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    return merged;
  }, []);

  return (
    <AppSettingsContext.Provider
      value={{ settings, saveSettings, refreshSettings }}
    >
      {children}
    </AppSettingsContext.Provider>
  );
}

export function useAppSettings() {
  const ctx = useContext(AppSettingsContext);
  if (!ctx) {
    throw new Error('useAppSettings must be used inside AppSettingsProvider');
  }
  return ctx;
}