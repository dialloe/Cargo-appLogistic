import React, { useState } from 'react';
import { authApi } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { useAppSettings } from '../context/AppSettingsContext';

const DEFAULT_LOGO_URL = '/logo-dyf.png';
const LOGIN_BG_URL = '/login-register.webp';

function normalizeUserPayload(response, fallbackUsername) {
  const root =
    response?.data && typeof response.data === 'object'
      ? response.data
      : response;

  const token =
    root?.token ||
    root?.accessToken ||
    root?.access_token ||
    root?.jwt ||
    '';

  const rawRoles =
    root?.roles ??
    root?.Roles ??
    (root?.role ? [root.role] : null) ??
    (root?.Role ? [root.Role] : null) ??
    [];

  const roles = Array.isArray(rawRoles)
    ? rawRoles.map((r) => String(r).trim()).filter(Boolean)
    : [String(rawRoles).trim()].filter(Boolean);

  return {
    ...(root && typeof root === 'object' ? root : {}),
    username:
      root?.username || root?.userName || root?.UserName || fallbackUsername,
    token,
    roles
  };
}

export function LoginPage({ onLoginSuccess }) {
  const { lang, setLang, t } = useLanguage();
  const { settings } = useAppSettings();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [logoSrc, setLogoSrc] = useState(
    () => settings?.logoUrl || DEFAULT_LOGO_URL
  );
  const [logoFailed, setLogoFailed] = useState(false);

  React.useEffect(() => {
    setLogoSrc(settings?.logoUrl || DEFAULT_LOGO_URL);
    setLogoFailed(false);
  }, [settings?.logoUrl]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanUsername = String(username ?? '').trim();
    const cleanPassword = String(password ?? '');

    if (!cleanUsername || !cleanPassword) {
      setError(
        lang === 'en'
          ? 'Please enter your username and password.'
          : "Veuillez saisir votre nom d'utilisateur et votre mot de passe."
      );
      return;
    }

    setLoading(true);
    try {
      const response = await authApi.login({
        username: cleanUsername,
        password: cleanPassword
      });

      const loggedUser = normalizeUserPayload(response, cleanUsername);
      localStorage.setItem('cargo_logistic_user', JSON.stringify(loggedUser));

      if (typeof onLoginSuccess === 'function') {
        onLoginSuccess(loggedUser);
      }
    } catch (err) {
      setError(err?.message || 'Erreur de connexion.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogoError = () => {
    if (logoSrc !== DEFAULT_LOGO_URL) {
      setLogoSrc(DEFAULT_LOGO_URL);
    } else {
      setLogoFailed(true);
    }
  };

  return (
    <main style={styles.wrapper}>
      <form onSubmit={handleSubmit} style={styles.card}>
        <div style={styles.header}>
          {!logoFailed && (
            <img
              src={logoSrc}
              alt={settings?.appTitle || 'Cargo Hub'}
              style={styles.logo}
              onError={handleLogoError}
            />
          )}
          <div>
            <h1 style={styles.title}>{settings?.appTitle || 'Cargo Hub'}</h1>
            {settings?.freightSubtitle && (
              <p style={styles.subtitle}>{settings.freightSubtitle}</p>
            )}
          </div>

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
        </div>

        {error && <div style={styles.errorBox}>{error}</div>}

        <label style={styles.field}>
          <span style={styles.label}>
            {t.login?.username ||
              (lang === 'en' ? 'Username' : "Nom d'utilisateur")}
          </span>
          <input
            type="text"
            name="username"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            style={styles.input}
          />
        </label>

        <label style={styles.field}>
          <span style={styles.label}>
            {t.login?.password || (lang === 'en' ? 'Password' : 'Mot de passe')}
          </span>
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={styles.input}
          />
        </label>

        <button type="submit" disabled={loading} style={styles.submitBtn}>
          {loading
            ? lang === 'en'
              ? 'Signing in...'
              : 'Connexion...'
            : t.login?.submit || (lang === 'en' ? 'Sign in' : 'Se connecter')}
        </button>
      </form>
    </main>
  );
}

const styles = {
  wrapper: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundImage: `linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0)), url("${LOGIN_BG_URL}")`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    padding: 16,
    boxSizing: 'border-box'
  },
  card: {
    width: '100%',
    maxWidth: 400,
    background: 'rgba(255, 255, 255, 0.96)',
    border: '1px solid #cbd5e1',
    borderRadius: 10,
    padding: 24,
    display: 'flex',
    flexDirection: 'column',
    gap: 14,
    boxShadow: '0 10px 30px rgba(15, 23, 42, 0.25)'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 10
  },
  logo: {
    height: 40,
    maxWidth: 96,
    objectFit: 'contain'
  },
  title: {
    margin: 0,
    fontSize: 20,
    color: '#0f172a'
  },
  subtitle: {
    margin: 0,
    fontSize: 12,
    color: '#64748b'
  },
  langSwitch: {
    marginLeft: 'auto',
    display: 'inline-flex',
    gap: 4,
    padding: 3,
    borderRadius: 8,
    border: '1px solid #cbd5e1',
    background: '#f1f5f9'
  },
  langBtn: {
    padding: '5px 10px',
    borderRadius: 6,
    border: 'none',
    background: 'transparent',
    color: '#334155',
    cursor: 'pointer',
    fontWeight: 600,
    fontSize: 12
  },
  langBtnActive: {
    background: '#1d4ed8',
    color: '#ffffff'
  },
  errorBox: {
    background: '#fef2f2',
    color: '#b91c1c',
    border: '1px solid #fecaca',
    borderRadius: 6,
    padding: '8px 12px',
    fontSize: 13
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: 5
  },
  label: {
    fontSize: 13,
    fontWeight: 600,
    color: '#334155'
  },
  input: {
    padding: '9px 12px',
    borderRadius: 6,
    border: '1px solid #cbd5e1',
    fontSize: 14
  },
  submitBtn: {
    marginTop: 4,
    padding: '10px 14px',
    borderRadius: 6,
    border: 'none',
    background: '#1d4ed8',
    color: '#ffffff',
    fontWeight: 600,
    cursor: 'pointer'
  }
};