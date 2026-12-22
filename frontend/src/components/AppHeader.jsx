import React, { useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAppSettings, resolveAssetUrl } from '../context/AppSettingsContext';

const FALLBACK_LOGO = '/logo-dyf.png';

function extractRoles(user) {
  if (!user) return [];
  const root =
    user?.user && typeof user.user === 'object' ? user.user : user;

  const raw =
    root?.roles ??
    root?.Roles ??
    user?.roles ??
    user?.Roles ??
    root?.role ??
    root?.Role ??
    user?.role ??
    user?.Role ??
    [];

  if (Array.isArray(raw)) {
    return raw.map((r) => String(r).trim()).filter(Boolean);
  }
  return raw ? [String(raw).trim()].filter(Boolean) : [];
}

function getDisplayUserName(user) {
  if (!user) return '';
  const root =
    user?.user && typeof user.user === 'object' ? user.user : user;
  return (
    root?.fullName ||
    root?.FullName ||
    root?.userName ||
    root?.UserName ||
    root?.username ||
    root?.email ||
    user?.username ||
    ''
  );
}

function LogoutIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

export function AppHeader({
  user,
  entities = {},
  activeKey,
  onSelectEntity,
  onLogout
}) {
  const { lang, setLang, t } = useLanguage();
  const { settings } = useAppSettings();

  const roles = useMemo(() => extractRoles(user), [user]);
  const isAdmin = useMemo(
    () => roles.some((r) => r.toLowerCase() === 'admin'),
    [roles]
  );

  const navEntries = useMemo(() => {
    return Object.entries(entities || {}).filter(([key]) => {
      if (key === 'admin' && !isAdmin) return false;
      return true;
    });
  }, [entities, isAdmin]);

  const userName = useMemo(() => getDisplayUserName(user), [user]);
  const logoutLabel =
    t.header?.logout || (lang === 'en' ? 'Logout' : 'Déconnexion');

  const resolvedLogoUrl = useMemo(() => {
    const rawLogo = settings?.logoUrl || settings?.LogoUrl || '';
    return resolveAssetUrl(rawLogo) || FALLBACK_LOGO;
  }, [settings?.logoUrl, settings?.LogoUrl]);

  const [logoSrc, setLogoSrc] = useState(resolvedLogoUrl);

  useEffect(() => {
    setLogoSrc(resolvedLogoUrl);
  }, [resolvedLogoUrl]);

  const handleLogoError = () => {
    if (logoSrc !== FALLBACK_LOGO) {
      setLogoSrc(FALLBACK_LOGO);
    }
  };

  const siteCode = String(settings?.siteCode || settings?.SiteCode || '').trim();
  const siteName = String(settings?.siteName || settings?.SiteName || '').trim();
  const siteBadgeText =
    siteCode && siteName && siteCode.toLowerCase() !== siteName.toLowerCase()
      ? `${siteCode} · ${siteName}`
      : siteCode || siteName;

  return (
    <header style={styles.header}>
      <div style={styles.brandBlock}>
        {logoSrc && (
          <img
            src={logoSrc}
            alt={settings?.appTitle || 'Cargo Hub'}
            onError={handleLogoError}
            style={styles.logo}
          />
        )}
        <div style={styles.brandText}>
          <span style={styles.appTitle}>
            {settings?.appTitle || 'Cargo Hub'}
          </span>
          {settings?.freightSubtitle && (
            <span style={styles.subtitle}>{settings.freightSubtitle}</span>
          )}
        </div>
      </div>

      <nav style={styles.nav} aria-label="Navigation principale">
        {navEntries.map(([key, cfg]) => {
          const isActive = activeKey === key;
          const label =
            key === 'admin'
              ? t.admin?.navLabel ||
                (lang === 'en' ? 'Administration' : 'Administration')
              : t.entities?.[key]?.title || cfg?.title || key;

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectEntity?.(key)}
              style={{
                ...styles.navBtn,
                ...(isActive ? styles.navBtnActive : {}),
                ...(key === 'admin' ? styles.adminNavBtn : {}),
                ...(key === 'admin' && isActive ? styles.adminNavBtnActive : {})
              }}
            >
              {label}
            </button>
          );
        })}
      </nav>

      <div style={styles.rightBlock}>
        <div style={styles.langSwitch} role="group" aria-label="Language">
          <button
            type="button"
            aria-pressed={lang === 'fr'}
            onClick={() => setLang('fr')}
            style={{
              ...styles.langBtn,
              ...(lang === 'fr' ? styles.langBtnActive : {})
            }}
          >
            FR
          </button>
          <button
            type="button"
            aria-pressed={lang === 'en'}
            onClick={() => setLang('en')}
            style={{
              ...styles.langBtn,
              ...(lang === 'en' ? styles.langBtnActive : {})
            }}
          >
            EN
          </button>
        </div>

        {user && userName && (
          <span style={styles.userName}>{userName}</span>
        )}

        {siteBadgeText && (
          <span
            style={styles.siteBadge}
            title={siteName || siteCode}
          >
            {siteBadgeText}
          </span>
        )}

        {typeof onLogout === 'function' && (
          <button
            type="button"
            onClick={onLogout}
            aria-label={logoutLabel}
            title={logoutLabel}
            style={styles.logoutIconBtn}
          >
            <LogoutIcon />
          </button>
        )}
      </div>
    </header>
  );
}

const styles = {
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: '10px 16px',
    backgroundColor: '#0f172a',
    color: '#f8fafc',
    borderBottom: '1px solid #1e293b',
    flexWrap: 'wrap',
    boxSizing: 'border-box'
  },
  brandBlock: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    minWidth: 0
  },
  logo: {
    height: 34,
    maxWidth: 110,
    objectFit: 'contain',
    borderRadius: 4,
    backgroundColor: '#ffffff',
    padding: 2
  },
  brandText: {
    display: 'flex',
    flexDirection: 'column',
    lineHeight: 1.15
  },
  appTitle: {
    fontSize: 16,
    fontWeight: 700,
    color: '#ffffff'
  },
  subtitle: {
    fontSize: 11.5,
    color: '#94a3b8'
  },
  nav: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap'
  },
  navBtn: {
    padding: '6px 12px',
    borderRadius: 6,
    border: '1px solid #334155',
    backgroundColor: '#1e293b',
    color: '#e2e8f0',
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer'
  },
  navBtnActive: {
    backgroundColor: '#2563eb',
    borderColor: '#3b82f6',
    color: '#ffffff',
    fontWeight: 600
  },
  adminNavBtn: {
    borderColor: '#d97706',
    color: '#fde68a'
  },
  adminNavBtnActive: {
    backgroundColor: '#b45309',
    borderColor: '#f59e0b',
    color: '#ffffff'
  },
  rightBlock: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap'
  },
  langSwitch: {
    display: 'inline-flex',
    gap: 2,
    padding: 2,
    borderRadius: 7,
    border: '1px solid #334155',
    backgroundColor: '#1e293b'
  },
  langBtn: {
    padding: '4px 8px',
    borderRadius: 5,
    border: 'none',
    backgroundColor: 'transparent',
    color: '#cbd5e1',
    fontSize: 11.5,
    fontWeight: 700,
    cursor: 'pointer'
  },
  langBtnActive: {
    backgroundColor: '#2563eb',
    color: '#ffffff'
  },
  userName: {
    color: '#f1f5f9',
    fontWeight: 600,
    fontSize: 12.5
  },
  siteBadge: {
    padding: '3px 8px',
    borderRadius: 999,
    border: '1px solid rgba(59, 130, 246, 0.45)',
    backgroundColor: 'rgba(37, 99, 235, 0.18)',
    color: '#93c5fd',
    fontSize: 11.5,
    fontWeight: 600,
    whiteSpace: 'nowrap'
  },
  logoutIconBtn: {
    width: 34,
    height: 34,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    border: '1px solid rgba(239, 68, 68, 0.45)',
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    color: '#fca5a5',
    cursor: 'pointer'
  }
};