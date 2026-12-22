// import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
// import { crudApi } from '../services/api';

// const STORAGE_KEY = 'cargo_hub_settings_v1';

// const DEFAULT_SETTINGS = {
//   appTitle: 'Cargo Hub',
//   freightSubtitle: 'Fret • Entrepôt • Caisses',
//   logoUrl: ''
// };

// const AppSettingsContext = createContext(null);

// export function AppSettingsProvider({ children }) {
//   const [settings, setSettings] = useState(() => {
//     try {
//       const raw = localStorage.getItem(STORAGE_KEY);
//       if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
//     } catch {
//       // ignorer erreur de lecture localStorage
//     }
//     return DEFAULT_SETTINGS;
//   });

//   const refreshSettings = useCallback(async () => {
//     if (!crudApi.getSettings) return;
//     try {
//       const remote = await crudApi.getSettings();
//       if (remote && typeof remote === 'object') {
//         const merged = { ...DEFAULT_SETTINGS, ...remote };
//         setSettings(merged);
//         localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
//       }
//     } catch {
//       // garder le cache local si l'API n'est pas encore prête
//     }
//   }, []);

//   useEffect(() => {
//     refreshSettings();
//   }, [refreshSettings]);

//   useEffect(() => {
//     document.title = settings.freightSubtitle
//       ? `${settings.appTitle} — ${settings.freightSubtitle}`
//       : settings.appTitle;
//   }, [settings.appTitle, settings.freightSubtitle]);

//   const saveSettings = useCallback(async (nextValues) => {
//     const merged = {
//       ...DEFAULT_SETTINGS,
//       ...nextValues,
//       appTitle: String(nextValues.appTitle ?? '').trim() || DEFAULT_SETTINGS.appTitle,
//       freightSubtitle: String(nextValues.freightSubtitle ?? '').trim()
//     };

//     if (crudApi.updateSettings) {
//       await crudApi.updateSettings(merged);
//     }

//     setSettings(merged);
//     localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
//     return merged;
//   }, []);

//   return (
//     <AppSettingsContext.Provider
//       value={{ settings, saveSettings, refreshSettings }}
//     >
//       {children}
//     </AppSettingsContext.Provider>
//   );
// }

// export function useAppSettings() {
//   const ctx = useContext(AppSettingsContext);
//   if (!ctx) {
//     throw new Error('useAppSettings must be used inside AppSettingsProvider');
//   }
//   return ctx;
// }

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { crudApi } from '../services/api';

const STORAGE_KEY = 'cargo_hub_settings_v1';
const SITE_STORAGE_KEY = 'cargo_hub_active_site_id';

const DEFAULT_SETTINGS = {
  siteId: null,
  siteCode: null,
  siteName: null,
  appTitle: 'Cargo Hub',
  freightSubtitle: 'Fret • Entrepôt • Caisses',
  logoUrl: ''
};

const RAW_API_URL =
  import.meta.env?.VITE_API_URL ||
  import.meta.env?.VITE_API_BASE_URL ||
  'http://localhost:3000';

const API_ORIGIN = String(RAW_API_URL).replace(/\/api\/?$/, '').replace(/\/+$/, '');

export function resolveAssetUrl(url) {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (/^(https?:\/\/|data:|blob:)/i.test(trimmed)) {
    return trimmed;
  }
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${API_ORIGIN}${normalizedPath}`;
}

function getAuthToken() {
  try {
    return (
      localStorage.getItem('token') ||
      localStorage.getItem('accessToken') ||
      localStorage.getItem('authToken') ||
      sessionStorage.getItem('token') ||
      sessionStorage.getItem('accessToken') ||
      ''
    );
  } catch {
    return '';
  }
}

function readStoredSiteId() {
  try {
    const raw =
      localStorage.getItem(SITE_STORAGE_KEY) ||
      localStorage.getItem('siteId') ||
      '';
    const parsed = Number(raw);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

const AppSettingsContext = createContext(null);

export function AppSettingsProvider({ children, user = null }) {
  const [activeSiteId, setActiveSiteIdState] = useState(() => {
    const fromUser = Number(user?.siteId ?? user?.SiteId);
    if (Number.isInteger(fromUser) && fromUser > 0) return fromUser;
    return readStoredSiteId();
  });

  const [settings, setSettings] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
        return { ...parsed, logoUrl: resolveAssetUrl(parsed.logoUrl) };
      }
    } catch {
      // ignorer erreur de lecture localStorage
    }
    return DEFAULT_SETTINGS;
  });

  useEffect(() => {
    const fromUser = Number(user?.siteId ?? user?.SiteId);
    if (Number.isInteger(fromUser) && fromUser > 0) {
      setActiveSiteIdState(fromUser);
      try {
        localStorage.setItem(SITE_STORAGE_KEY, String(fromUser));
      } catch {
        // ignorer erreur d'écriture localStorage
      }
    }
  }, [user]);

  const setActiveSiteId = useCallback((nextSiteId) => {
    const parsed = Number(nextSiteId);
    const cleanId = Number.isInteger(parsed) && parsed > 0 ? parsed : null;
    setActiveSiteIdState(cleanId);
    try {
      if (cleanId) {
        localStorage.setItem(SITE_STORAGE_KEY, String(cleanId));
      } else {
        localStorage.removeItem(SITE_STORAGE_KEY);
      }
    } catch {
      // ignorer erreur d'écriture localStorage
    }
  }, []);

  const refreshSettings = useCallback(
    async (overrideSiteId = undefined) => {
      const targetSiteId =
        overrideSiteId !== undefined ? overrideSiteId : activeSiteId;

      try {
        const headers = { Accept: 'application/json' };
        const token = getAuthToken();
        if (token) headers.Authorization = `Bearer ${token}`;

        const parsedSiteId = Number(targetSiteId);
        const cleanSiteId =
          Number.isInteger(parsedSiteId) && parsedSiteId > 0 ? parsedSiteId : null;
        if (cleanSiteId) headers['X-Site-Id'] = String(cleanSiteId);

        const query = cleanSiteId
          ? `?siteId=${encodeURIComponent(cleanSiteId)}`
          : '';
        const res = await fetch(`${API_ORIGIN}/api/auth/branding${query}`, {
          method: 'GET',
          headers,
          cache: 'no-store'
        });

        if (res.ok) {
          const data = await res.json();
          if (data && typeof data === 'object') {
            const merged = {
              ...DEFAULT_SETTINGS,
              siteId: data.siteId ?? data.SiteId ?? cleanSiteId ?? null,
              siteCode: data.siteCode ?? data.SiteCode ?? null,
              siteName: data.siteName ?? data.SiteName ?? null,
              appTitle:
                String(data.appTitle ?? data.AppTitle ?? '').trim() ||
                DEFAULT_SETTINGS.appTitle,
              freightSubtitle: String(
                data.freightSubtitle ?? data.FreightSubtitle ?? ''
              ).trim(),
              logoUrl: resolveAssetUrl(data.logoUrl ?? data.LogoUrl ?? '')
            };
            setSettings(merged);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
            return merged;
          }
        }
      } catch {
        // repli vers crudApi.getSettings si disponible
      }

      if (!crudApi.getSettings) return null;
      try {
        const remote = await crudApi.getSettings();
        if (remote && typeof remote === 'object') {
          const merged = {
            ...DEFAULT_SETTINGS,
            ...remote,
            logoUrl: resolveAssetUrl(remote.logoUrl ?? remote.LogoUrl ?? '')
          };
          setSettings(merged);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
          return merged;
        }
      } catch {
        // garder le cache local si l'API n'est pas encore prête
      }
      return null;
    },
    [activeSiteId]
  );

  useEffect(() => {
    refreshSettings(activeSiteId);
  }, [activeSiteId, user?.id, user?.Id, refreshSettings]);

  useEffect(() => {
    document.title = settings.freightSubtitle
      ? `${settings.appTitle} — ${settings.freightSubtitle}`
      : settings.appTitle;
  }, [settings.appTitle, settings.freightSubtitle]);

  const saveSettings = useCallback(
    async (nextValues) => {
      const merged = {
        ...DEFAULT_SETTINGS,
        ...settings,
        ...nextValues,
        appTitle:
          String(nextValues.appTitle ?? '').trim() || DEFAULT_SETTINGS.appTitle,
        freightSubtitle: String(nextValues.freightSubtitle ?? '').trim(),
        logoUrl: resolveAssetUrl(nextValues.logoUrl ?? nextValues.LogoUrl ?? '')
      };

      if (crudApi.updateSettings) {
        await crudApi.updateSettings(merged);
      }

      setSettings(merged);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      return merged;
    },
    [settings]
  );

  return (
    <AppSettingsContext.Provider
      value={{
        settings,
        activeSiteId,
        setActiveSiteId,
        saveSettings,
        refreshSettings
      }}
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