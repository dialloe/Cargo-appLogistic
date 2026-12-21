import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAppSettings } from '../context/AppSettingsContext';
import { crudApi } from '../services/api';

const IDENTITY_ROLES = [
  'Admin',
  'Manager',
  'Warehouse',
  'Secretary',
  'Agent'
];

const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml'
];

const normalizeRoles = (rolesData) => {
  const source =
    Array.isArray(rolesData) && rolesData.length > 0
      ? rolesData
      : IDENTITY_ROLES.map((name) => ({ id: name, name }));

  const uniqueByName = new Map();
  for (const r of source) {
    const rawName = String(r?.name ?? r?.Name ?? '').trim();
    if (!rawName) continue;
    const key = rawName.toLowerCase();
    if (!uniqueByName.has(key)) {
      uniqueByName.set(key, {
        id: r?.id || r?.Id || rawName,
        name: rawName
      });
    }
  }

  return uniqueByName.size > 0
    ? Array.from(uniqueByName.values())
    : IDENTITY_ROLES.map((name) => ({ id: name, name }));
};

const readImageFileAsDataUrl = (file, onError) =>
  new Promise((resolve) => {
    if (!ALLOWED_MIME.includes(file.type)) {
      onError?.('type');
      resolve(null);
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      onError?.('size');
      resolve(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });

export function AdminSettingsPage() {
  const { lang, t } = useLanguage();
  const tr = t.admin || {};
  const { settings } = useAppSettings();

  // Sites & Brandings par site
  const [sites, setSites] = useState([]);
  const [selectedSiteId, setSelectedSiteId] = useState('');
  const [siteBranding, setSiteBranding] = useState({
    appTitle: settings.appTitle || 'Cargo Hub',
    freightSubtitle: settings.freightSubtitle || '',
    logoUrl: ''
  });

  // Création d'un site + Manager associé
  const [managerMode, setManagerMode] = useState('new'); // 'new' | 'existing'
  const [siteForm, setSiteForm] = useState({
    code: '',
    name: '',
    managerUserId: '',
    managerUserName: '',
    managerEmail: '',
    managerPassword: ''
  });

  // Rôles & utilisateurs
  const [roles, setRoles] = useState(() =>
    IDENTITY_ROLES.map((name) => ({ id: name, name }))
  );
  const [users, setUsers] = useState([]);
  const [newUser, setNewUser] = useState({
    userName: '',
    email: '',
    password: '',
    roleName: 'Agent',
    siteId: ''
  });

  // États UI
  const [savingSite, setSavingSite] = useState(false);
  const [savingSiteBranding, setSavingSiteBranding] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState(null);
  const [deletingUserId, setDeletingUserId] = useState(null);
  const [deletingSiteId, setDeletingSiteId] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const getFileErrorMessage = useCallback(
    (kind) => {
      if (kind === 'type') {
        return lang === 'en'
          ? 'Unsupported format (PNG, JPG, WebP, or SVG only).'
          : 'Format non supporté (PNG, JPG, WebP ou SVG uniquement).';
      }
      return lang === 'en'
        ? 'Logo exceeds the 2 MB size limit.'
        : 'Le logo dépasse la taille maximale de 2 Mo.';
    },
    [lang]
  );

  const syncSelectedSiteBranding = useCallback(
    (siteList, preferredId = '') => {
      if (!Array.isArray(siteList) || siteList.length === 0) {
        setSelectedSiteId('');
        setSiteBranding({
          appTitle: settings.appTitle || 'Cargo Hub',
          freightSubtitle: settings.freightSubtitle || '',
          logoUrl: ''
        });
        return;
      }

      const target =
        siteList.find(
          (s) => String(s.siteId ?? s.SiteId) === String(preferredId)
        ) || siteList[0];
      const id = String(target.siteId ?? target.SiteId);
      setSelectedSiteId(id);
      setSiteBranding({
        appTitle:
          target.appTitle || target.AppTitle || settings.appTitle || 'Cargo Hub',
        freightSubtitle:
          target.freightSubtitle ??
          target.FreightSubtitle ??
          settings.freightSubtitle ??
          '',
        logoUrl: target.logoUrl || target.LogoUrl || ''
      });
    },
    [settings.appTitle, settings.freightSubtitle]
  );

  const loadAll = useCallback(
    async (preferredSiteId = '') => {
      try {
        const [rolesData, usersData, siteBrandingsData] = await Promise.all([
          crudApi.listRoles ? crudApi.listRoles() : Promise.resolve([]),
          crudApi.listUsers ? crudApi.listUsers() : Promise.resolve([]),
          crudApi.listSiteBrandings
            ? crudApi.listSiteBrandings().catch(() => null)
            : Promise.resolve(null)
        ]);

        const roleList = normalizeRoles(rolesData);
        const userList = Array.isArray(usersData) ? usersData : [];
        let siteList = Array.isArray(siteBrandingsData)
          ? siteBrandingsData
          : null;

        if (!siteList && crudApi.listSites) {
          const rawSites = await crudApi.listSites().catch(() => []);
          siteList = Array.isArray(rawSites) ? rawSites : [];
        }
        siteList = siteList || [];

        setRoles(roleList);
        setUsers(userList);
        setSites(siteList);
        syncSelectedSiteBranding(siteList, preferredSiteId || selectedSiteId);
      } catch (err) {
        setError(err.message);
      }
    },
    [selectedSiteId, syncSelectedSiteBranding]
  );

  useEffect(() => {
    loadAll();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const managerUsers = useMemo(
    () =>
      users.filter((u) => {
        const r = u.roles || u.Roles || [];
        return (
          Array.isArray(r) &&
          r.some((x) => String(x).toLowerCase() === 'manager')
        );
      }),
    [users]
  );

  const roleOptions = useMemo(
    () =>
      roles.map((r) => ({
        id: r.id,
        value: r.name,
        label:
          tr.roleLabels?.[r.name] && tr.roleLabels[r.name] !== r.name
            ? `${tr.roleLabels[r.name]} (${r.name})`
            : r.name
      })),
    [roles, tr.roleLabels]
  );

  const handleSelectSiteForBranding = (id) => {
    setError('');
    setFeedback('');
    syncSelectedSiteBranding(sites, id);
  };

  const handleSiteLogoChange = async (e) => {
    setError('');
    setFeedback('');
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readImageFileAsDataUrl(file, (kind) =>
      setError(getFileErrorMessage(kind))
    );
    if (!dataUrl) return;
    setSiteBranding((prev) => ({ ...prev, logoUrl: dataUrl }));
  };

  const handleSaveSiteBranding = async (e) => {
    e.preventDefault();
    if (!selectedSiteId) return;
    setError('');
    setFeedback('');
    setSavingSiteBranding(true);
    try {
      await crudApi.saveSiteBranding(selectedSiteId, {
        appTitle: siteBranding.appTitle.trim() || 'Cargo Hub',
        freightSubtitle: siteBranding.freightSubtitle.trim(),
        logoUrl: siteBranding.logoUrl
      });
      setFeedback(
        lang === 'en'
          ? 'Site branding and logo saved.'
          : 'Identité & logo du site enregistrés.'
      );
      await loadAll(selectedSiteId);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingSiteBranding(false);
    }
  };

  const handleCreateSite = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSavingSite(true);
    try {
      const payload = {
        code: siteForm.code.trim().toUpperCase(),
        name: siteForm.name.trim()
      };

      if (managerMode === 'existing' && siteForm.managerUserId) {
        payload.managerUserId = siteForm.managerUserId;
      } else if (managerMode === 'new') {
        payload.newManager = {
          userName: siteForm.managerUserName.trim(),
          email: siteForm.managerEmail.trim(),
          password: siteForm.managerPassword
        };
      }

      const created = await crudApi.createSite(payload);
      setSiteForm({
        code: '',
        name: '',
        managerUserId: '',
        managerUserName: '',
        managerEmail: '',
        managerPassword: ''
      });
      setFeedback(
        lang === 'en'
          ? 'Site and Manager created successfully.'
          : 'Site et profil Manager créés avec succès.'
      );
      await loadAll(created?.SiteId ?? created?.siteId ?? '');
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingSite(false);
    }
  };

  const handleDeleteSite = async (site) => {
    const siteId = site.siteId ?? site.SiteId;
    const siteName = site.name ?? site.Name ?? siteId;
    if (!siteId) return;

    const confirmed = window.confirm(
      lang === 'en'
        ? `Delete site "${siteName}"? User mappings and site branding will be removed.`
        : `Supprimer le site « ${siteName} » ? Les rattachements utilisateurs et le branding du site seront supprimés.`
    );
    if (!confirmed) return;

    setError('');
    setFeedback('');
    setDeletingSiteId(siteId);
    try {
      await crudApi.deleteSite(siteId);
      setFeedback(
        lang === 'en' ? 'Site deleted.' : 'Site supprimé avec succès.'
      );
      const nextSelected =
        String(selectedSiteId) === String(siteId) ? '' : selectedSiteId;
      await loadAll(nextSelected);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingSiteId(null);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setCreatingUser(true);
    try {
      await crudApi.createUser({
        userName: newUser.userName.trim(),
        email: newUser.email.trim(),
        password: newUser.password,
        roleName: newUser.roleName,
        siteId: newUser.siteId ? Number(newUser.siteId) : null
      });
      setNewUser((prev) => ({
        userName: '',
        email: '',
        password: '',
        roleName: prev.roleName || 'Agent',
        siteId: prev.siteId
      }));
      setFeedback(
        lang === 'en' ? 'User created.' : 'Utilisateur créé et rattaché.'
      );
      await loadAll(selectedSiteId);
    } catch (err) {
      setError(err.message);
    } finally {
      setCreatingUser(false);
    }
  };

  const handleUpdateUser = async (userId, roleName, siteId) => {
    if (!roleName) return;
    setError('');
    setFeedback('');
    setUpdatingUserId(userId);
    try {
      await crudApi.updateUserRole(userId, {
        roleName,
        siteId: siteId ? Number(siteId) : null
      });
      setFeedback(lang === 'en' ? 'User updated.' : 'Utilisateur mis à jour.');
      await loadAll(selectedSiteId);
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleDeleteUser = async (u) => {
    const userId = u.id || u.Id;
    const userName = u.userName || u.UserName || userId;
    if (!userId) return;

    const confirmed = window.confirm(
      lang === 'en'
        ? `Delete user "${userName}"?`
        : `Supprimer l'utilisateur « ${userName} » ?`
    );
    if (!confirmed) return;

    setError('');
    setFeedback('');
    setDeletingUserId(userId);
    try {
      await crudApi.deleteUser(userId);
      setFeedback(
        lang === 'en' ? 'User deleted.' : 'Utilisateur supprimé.'
      );
      await loadAll(selectedSiteId);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingUserId(null);
    }
  };

  return (
    <section style={styles.container}>
      <h2 style={styles.pageTitle}>
        {tr.title || 'Administration — Cargo Hub'}
      </h2>

      {error && <p style={styles.errorText}>{error}</p>}
      {feedback && <p style={styles.successText}>{feedback}</p>}

      {/* 1. Créer un site + profil Manager associé */}
      <form onSubmit={handleCreateSite} style={styles.card}>
        <h3 style={styles.cardTitle}>
          {lang === 'en'
            ? 'Create a Site & Associated Manager'
            : 'Créer un site & son profil Manager'}
        </h3>

        <div style={styles.grid}>
          <label style={styles.field}>
            <span style={styles.label}>
              {lang === 'en' ? 'Site code' : 'Code du site'}
            </span>
            <input
              type="text"
              placeholder="DKR"
              value={siteForm.code}
              onChange={(e) =>
                setSiteForm((p) => ({ ...p, code: e.target.value }))
              }
              required
              style={styles.input}
            />
          </label>

          <label style={styles.field}>
            <span style={styles.label}>
              {lang === 'en' ? 'Site name' : 'Nom du site'}
            </span>
            <input
              type="text"
              placeholder="Dakar Port"
              value={siteForm.name}
              onChange={(e) =>
                setSiteForm((p) => ({ ...p, name: e.target.value }))
              }
              required
              style={styles.input}
            />
          </label>

          <label style={styles.field}>
            <span style={styles.label}>
              {lang === 'en' ? 'Manager assignment' : 'Profil Manager'}
            </span>
            <select
              value={managerMode}
              onChange={(e) => setManagerMode(e.target.value)}
              style={styles.input}
            >
              <option value="new">
                {lang === 'en'
                  ? 'Create a new Manager user'
                  : 'Créer un nouveau compte Manager'}
              </option>
              <option value="existing">
                {lang === 'en'
                  ? 'Assign an existing Manager'
                  : 'Associer un Manager existant'}
              </option>
            </select>
          </label>
        </div>

        <div style={{ ...styles.grid, marginTop: 12 }}>
          {managerMode === 'existing' ? (
            <label style={styles.field}>
              <span style={styles.label}>
                {lang === 'en' ? 'Existing Manager' : 'Manager existant'}
              </span>
              <select
                value={siteForm.managerUserId}
                onChange={(e) =>
                  setSiteForm((p) => ({ ...p, managerUserId: e.target.value }))
                }
                style={styles.input}
              >
                <option value="">
                  {lang === 'en' ? '— Select —' : '— Choisir —'}
                </option>
                {managerUsers.map((u) => {
                  const id = u.id || u.Id;
                  return (
                    <option key={id} value={id}>
                      {u.userName || u.UserName} ({u.email || u.Email})
                    </option>
                  );
                })}
              </select>
            </label>
          ) : (
            <>
              <label style={styles.field}>
                <span style={styles.label}>
                  {lang === 'en'
                    ? 'Manager username'
                    : "Nom d'utilisateur Manager"}
                </span>
                <input
                  type="text"
                  value={siteForm.managerUserName}
                  onChange={(e) =>
                    setSiteForm((p) => ({
                      ...p,
                      managerUserName: e.target.value
                    }))
                  }
                  required
                  style={styles.input}
                />
              </label>

              <label style={styles.field}>
                <span style={styles.label}>
                  {lang === 'en' ? 'Manager email' : 'E-mail Manager'}
                </span>
                <input
                  type="email"
                  value={siteForm.managerEmail}
                  onChange={(e) =>
                    setSiteForm((p) => ({ ...p, managerEmail: e.target.value }))
                  }
                  required
                  style={styles.input}
                />
              </label>

              <label style={styles.field}>
                <span style={styles.label}>
                  {lang === 'en'
                    ? 'Temporary password'
                    : 'Mot de passe temporaire'}
                </span>
                <input
                  type="password"
                  value={siteForm.managerPassword}
                  onChange={(e) =>
                    setSiteForm((p) => ({
                      ...p,
                      managerPassword: e.target.value
                    }))
                  }
                  required
                  minLength={6}
                  style={styles.input}
                />
              </label>
            </>
          )}
        </div>

        <div style={styles.actionsRow}>
          <button
            type="submit"
            disabled={savingSite}
            style={styles.successButton}
          >
            {savingSite
              ? '...'
              : lang === 'en'
                ? 'Create site & Manager'
                : 'Créer le site & le Manager'}
          </button>
        </div>
      </form>

      {/* Liste des sites existants avec suppression */}
      <div style={styles.card}>
        <h3 style={styles.cardTitle}>
          {lang === 'en' ? 'Existing sites' : 'Sites existants'}
        </h3>

        {sites.length === 0 ? (
          <p style={styles.mutedText}>
            {lang === 'en' ? 'No sites yet.' : 'Aucun site enregistré.'}
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>
                    {lang === 'en' ? 'Code' : 'Code'}
                  </th>
                  <th style={styles.th}>
                    {lang === 'en' ? 'Name' : 'Nom'}
                  </th>
                  <th style={styles.th}>Manager</th>
                  <th style={styles.th}>
                    {lang === 'en' ? 'Actions' : 'Actions'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {sites.map((s) => {
                  const sid = s.siteId ?? s.SiteId;
                  return (
                    <tr key={sid}>
                      <td style={styles.td}>{s.code ?? s.Code}</td>
                      <td style={styles.td}>{s.name ?? s.Name}</td>
                      <td style={styles.td}>
                        {s.managerUserName || s.ManagerUserName || '—'}
                      </td>
                      <td style={styles.td}>
                        <button
                          type="button"
                          disabled={deletingSiteId === sid}
                          onClick={() => handleDeleteSite(s)}
                          style={styles.dangerButton}
                        >
                          {deletingSiteId === sid
                            ? '...'
                            : lang === 'en'
                              ? 'Delete'
                              : 'Supprimer'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 2. Identité & Logo associée à un site */}
      <form onSubmit={handleSaveSiteBranding} style={styles.card}>
        <h3 style={styles.cardTitle}>
          {lang === 'en'
            ? 'Identity & Logo by Site'
            : 'Identité & Logo par site'}
        </h3>

        {sites.length === 0 ? (
          <p style={styles.mutedText}>
            {lang === 'en'
              ? 'Create a site first to configure its branding and logo.'
              : 'Créez d’abord un site ci-dessus pour configurer son titre et son logo.'}
          </p>
        ) : (
          <>
            <div style={styles.grid}>
              <label style={styles.field}>
                <span style={styles.label}>
                  {lang === 'en' ? 'Site' : 'Site'}
                </span>
                <select
                  value={selectedSiteId}
                  onChange={(e) => handleSelectSiteForBranding(e.target.value)}
                  style={styles.input}
                >
                  {sites.map((s) => {
                    const id = String(s.siteId ?? s.SiteId);
                    const code = s.code ?? s.Code;
                    const name = s.name ?? s.Name;
                    return (
                      <option key={id} value={id}>
                        {name} ({code})
                      </option>
                    );
                  })}
                </select>
              </label>

              <label style={styles.field}>
                <span style={styles.label}>
                  {tr.appTitleLabel || 'Titre de l’application (appTitle)'}
                </span>
                <input
                  type="text"
                  value={siteBranding.appTitle}
                  onChange={(e) =>
                    setSiteBranding((p) => ({ ...p, appTitle: e.target.value }))
                  }
                  required
                  style={styles.input}
                />
              </label>

              <label style={styles.field}>
                <span style={styles.label}>
                  {tr.freightSubtitleLabel ||
                    'Sous-titre fret (freightSubtitle)'}
                </span>
                <input
                  type="text"
                  value={siteBranding.freightSubtitle}
                  onChange={(e) =>
                    setSiteBranding((p) => ({
                      ...p,
                      freightSubtitle: e.target.value
                    }))
                  }
                  style={styles.input}
                />
              </label>

              <label style={styles.field}>
                <span style={styles.label}>
                  {tr.logoLabel ||
                    (lang === 'en'
                      ? 'Logo (PNG, JPG, WebP, SVG — max 2 MB)'
                      : 'Logo (PNG, JPG, WebP, SVG — max 2 Mo)')}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleSiteLogoChange}
                  style={styles.fileInput}
                />
              </label>
            </div>

            {siteBranding.logoUrl && (
              <div style={styles.logoPreviewRow}>
                <img
                  src={siteBranding.logoUrl}
                  alt={siteBranding.appTitle || 'Site logo'}
                  style={styles.logoPreview}
                />
                <button
                  type="button"
                  onClick={() =>
                    setSiteBranding((p) => ({ ...p, logoUrl: '' }))
                  }
                  style={styles.secondaryButton}
                >
                  {lang === 'en' ? 'Remove logo' : 'Retirer le logo'}
                </button>
              </div>
            )}

            <div style={styles.actionsRow}>
              <button
                type="submit"
                disabled={savingSiteBranding || !selectedSiteId}
                style={styles.primaryButton}
              >
                {savingSiteBranding
                  ? '...'
                  : lang === 'en'
                    ? 'Save site branding'
                    : 'Enregistrer le branding du site'}
              </button>
            </div>
          </>
        )}
      </form>

      {/* 3. Créer un utilisateur */}
      <form onSubmit={handleCreateUser} style={styles.card}>
        <h3 style={styles.cardTitle}>
          {tr.createUserTitle ||
            (lang === 'en' ? 'Create user' : 'Créer un utilisateur')}
        </h3>

        <div style={styles.grid}>
          <label style={styles.field}>
            <span style={styles.label}>
              {lang === 'en' ? 'Username' : "Nom d'utilisateur"}
            </span>
            <input
              type="text"
              value={newUser.userName}
              onChange={(e) =>
                setNewUser((p) => ({ ...p, userName: e.target.value }))
              }
              required
              style={styles.input}
            />
          </label>

          <label style={styles.field}>
            <span style={styles.label}>
              {lang === 'en' ? 'Email' : 'Adresse e-mail'}
            </span>
            <input
              type="email"
              value={newUser.email}
              onChange={(e) =>
                setNewUser((p) => ({ ...p, email: e.target.value }))
              }
              required
              style={styles.input}
            />
          </label>

          <label style={styles.field}>
            <span style={styles.label}>
              {lang === 'en' ? 'Password' : 'Mot de passe temporaire'}
            </span>
            <input
              type="password"
              value={newUser.password}
              onChange={(e) =>
                setNewUser((p) => ({ ...p, password: e.target.value }))
              }
              required
              minLength={6}
              style={styles.input}
            />
          </label>

          <label style={styles.field}>
            <span style={styles.label}>
              {lang === 'en' ? 'Role' : 'Rôle'}
            </span>
            <select
              value={newUser.roleName}
              onChange={(e) =>
                setNewUser((p) => ({ ...p, roleName: e.target.value }))
              }
              style={styles.input}
            >
              {roleOptions.map((r) => (
                <option key={r.id} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>

          <label style={styles.field}>
            <span style={styles.label}>
              {lang === 'en' ? 'Site' : 'Site associé'}
            </span>
            <select
              value={newUser.siteId}
              onChange={(e) =>
                setNewUser((p) => ({ ...p, siteId: e.target.value }))
              }
              style={styles.input}
            >
              <option value="">
                {lang === 'en' ? '— Global / None —' : '— Global / Aucun —'}
              </option>
              {sites.map((s) => {
                const id = String(s.siteId ?? s.SiteId);
                return (
                  <option key={id} value={id}>
                    {s.name ?? s.Name} ({s.code ?? s.Code})
                  </option>
                );
              })}
            </select>
          </label>
        </div>

        <div style={styles.actionsRow}>
          <button
            type="submit"
            disabled={creatingUser}
            style={styles.successButton}
          >
            {creatingUser
              ? '...'
              : lang === 'en'
                ? 'Create user'
                : "Créer l'utilisateur"}
          </button>
        </div>
      </form>

      {/* 4. Liste des utilisateurs existants */}
      <div style={styles.card}>
        <h3 style={styles.cardTitle}>
          {lang === 'en' ? 'Existing users' : 'Utilisateurs existants'}
        </h3>

        <div style={{ overflowX: 'auto' }}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>
                  {lang === 'en' ? 'Username' : "Nom d'utilisateur"}
                </th>
                <th style={styles.th}>Email</th>
                <th style={styles.th}>{lang === 'en' ? 'Role' : 'Rôle'}</th>
                <th style={styles.th}>{lang === 'en' ? 'Site' : 'Site'}</th>
                <th style={styles.th}>
                  {lang === 'en' ? 'Actions' : 'Actions'}
                </th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const id = u.id || u.Id;
                const rolesList = u.roles || u.Roles;
                const currentRole = Array.isArray(rolesList)
                  ? rolesList[0] || ''
                  : '';
                const currentSiteId = u.siteId ? String(u.siteId) : '';

                return (
                  <tr key={id}>
                    <td style={styles.td}>{u.userName || u.UserName}</td>
                    <td style={styles.td}>{u.email || u.Email}</td>
                    <td style={styles.td}>
                      <select
                        value={currentRole}
                        disabled={updatingUserId === id || deletingUserId === id}
                        onChange={(e) =>
                          handleUpdateUser(id, e.target.value, currentSiteId)
                        }
                        style={styles.selectSmall}
                      >
                        <option value="">—</option>
                        {roleOptions.map((r) => (
                          <option key={r.id} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td style={styles.td}>
                      <select
                        value={currentSiteId}
                        disabled={updatingUserId === id || deletingUserId === id}
                        onChange={(e) =>
                          handleUpdateUser(id, currentRole, e.target.value)
                        }
                        style={styles.selectSmall}
                      >
                        <option value="">—</option>
                        {sites.map((s) => {
                          const sid = String(s.siteId ?? s.SiteId);
                          return (
                            <option key={sid} value={sid}>
                              {s.name ?? s.Name}
                            </option>
                          );
                        })}
                      </select>
                    </td>
                    <td style={styles.td}>
                      <button
                        type="button"
                        disabled={deletingUserId === id || updatingUserId === id}
                        onClick={() => handleDeleteUser(u)}
                        style={styles.dangerButton}
                      >
                        {deletingUserId === id
                          ? '...'
                          : lang === 'en'
                            ? 'Delete'
                            : 'Supprimer'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

const styles = {
  container: { padding: 16, maxWidth: 1120, boxSizing: 'border-box' },
  pageTitle: { marginTop: 0, marginBottom: 14, color: '#0f172a' },
  mutedText: { margin: 0, color: '#64748b', fontSize: 13.5 },
  errorText: { color: '#dc2626', fontWeight: 600, margin: '0 0 12px' },
  successText: { color: '#047857', fontWeight: 600, margin: '0 0 12px' },
  card: {
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: 8,
    padding: 16,
    marginBottom: 20
  },
  cardTitle: { marginTop: 0, marginBottom: 12, fontSize: 16, color: '#0f172a' },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
    gap: 12
  },
  field: { display: 'flex', flexDirection: 'column', gap: 5 },
  label: { fontSize: 13, fontWeight: 600, color: '#334155' },
  input: {
    padding: '8px 10px',
    borderRadius: 6,
    border: '1px solid #cbd5e1',
    fontSize: 13.5
  },
  fileInput: { paddingTop: 4, fontSize: 13 },
  logoPreviewRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    marginTop: 12
  },
  logoPreview: {
    height: 48,
    objectFit: 'contain',
    border: '1px solid #e2e8f0',
    borderRadius: 6,
    padding: 4,
    backgroundColor: '#f8fafc'
  },
  actionsRow: { marginTop: 14, display: 'flex', justifyContent: 'flex-end' },
  primaryButton: {
    backgroundColor: '#1d4ed8',
    color: '#ffffff',
    border: 'none',
    borderRadius: 6,
    padding: '8px 16px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  successButton: {
    backgroundColor: '#16a34a',
    color: '#ffffff',
    border: 'none',
    borderRadius: 6,
    padding: '8px 16px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  dangerButton: {
    backgroundColor: '#dc2626',
    color: '#ffffff',
    border: 'none',
    borderRadius: 6,
    padding: '6px 12px',
    fontSize: 12.5,
    fontWeight: 600,
    cursor: 'pointer'
  },
  secondaryButton: {
    backgroundColor: '#f1f5f9',
    color: '#0f172a',
    border: '1px solid #cbd5e1',
    borderRadius: 6,
    padding: '6px 12px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: {
    textAlign: 'left',
    padding: '8px 10px',
    borderBottom: '1px solid #cbd5e1',
    color: '#334155',
    fontSize: 13
  },
  td: {
    padding: '8px 10px',
    borderBottom: '1px solid #e2e8f0',
    fontSize: 13.5,
    color: '#0f172a'
  },
  selectSmall: {
    padding: '6px 8px',
    borderRadius: 6,
    border: '1px solid #cbd5e1',
    fontSize: 13
  }
};