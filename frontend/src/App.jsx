import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { LoginPage } from './components/LoginPage';
import { CrudManager } from './components/CrudManager';
import { AppHeader } from './components/AppHeader';
import { AppFooter } from './components/AppFooter';
import { AdminSettingsPage } from './pages/AdminSettingsPage';
import { ManagerUsersPage } from './pages/ManagerUsersPage';
import { useLanguage } from './context/LanguageContext';
import { AppSettingsProvider, useAppSettings } from './context/AppSettingsContext';

const RESPONSIVE_TABLE_CSS = `
  .cargo-page-panel {
    width: 100%;
    max-width: 100%;
    min-width: 0;
    background: #f1f5f9;
    border: 1px solid #94a3b8;
    border-radius: 10px;
    box-sizing: border-box;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }

  .cargo-page-panel table {
    width: 100%;
    max-width: 100%;
    table-layout: fixed;
    border-collapse: collapse;
    font-size: clamp(0.65rem, 1.05vw, 0.875rem);
    line-height: 1.25;
  }

  .cargo-page-panel th,
  .cargo-page-panel td {
    padding: clamp(0.25rem, 0.65vw, 0.55rem) clamp(0.3rem, 0.7vw, 0.65rem);
    overflow-wrap: anywhere;
    word-break: break-word;
    white-space: normal;
    vertical-align: middle; /* centrage vertical dans les cellules */
    text-align: center;     /* centrage horizontal du texte et des en-têtes */
    border: 1px solid #cbd5e1;
  }

  .cargo-page-panel th {
    background: #e2e8f0;
    color: #0f172a;
    font-weight: 700;
    text-align: center;
  }

  @media (max-width: 768px) {
    .cargo-page-panel table {
      font-size: clamp(0.58rem, 2.2vw, 0.75rem);
    }
    .cargo-page-panel th,
    .cargo-page-panel td {
      padding: 0.25rem 0.28rem;
    }
  }

  .cargo-crud-section {
    width: 100%;
    min-width: 0;
    padding: clamp(8px, 2vw, 16px);
    box-sizing: border-box;
  }

  .cargo-crud-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 12px;
  }

  .cargo-crud-heading {
    min-width: 0;
  }

  .cargo-crud-title {
    margin: 0;
    font-size: clamp(1.05rem, 2vw, 1.35rem);
    color: #0f172a;
  }

  .cargo-search-block {
    display: flex;
    flex-direction: column;
    gap: 4px;
    flex: 1 1 320px;
    max-width: 660px;
    min-width: 0;
  }

  .cargo-search-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    min-width: 0;
  }

  .cargo-crud-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .cargo-pagination-bar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    margin-bottom: 10px;
  }

  .cargo-pagination-bar--top {
    justify-content: flex-start;
  }

  .cargo-pagination-controls {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
  }

  .cargo-pagination-label {
    font-size: 12px;
    color: #334155;
    font-weight: 600;
  }

  .cargo-pagination-select {
    padding: 5px 8px;
    border-radius: 6px;
    border: 1px solid #cbd5e1;
    background-color: #ffffff;
    font-size: 12.5px;
  }

  .cargo-pagination-page {
    font-size: 12.5px;
    font-weight: 600;
    color: #0f172a;
  }

  .cargo-pagination-summary {
    font-size: 12.5px;
    color: #334155;
  }

  .cargo-table-wrap {
    width: 100%;
    min-width: 0;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }
    
  .cargo-actions-cell {
    width: 84px;
    text-align: center;
    vertical-align: middle;
  }

  .cargo-actions-group {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    align-items: center;
    justify-content: center; /* centre les boutons Modifier / Supprimer */
  }
 
`;
const ENTITIES = {
  warehouses: {
    resource: 'warehouses',
    idField: 'WarehouseId',
    title: 'Gestion Entrepôt',
    fields: [
      { name: 'RECEIPTNUMBER', label: 'N° de reçu', required: true },
      { name: 'DATERECEPTION', label: 'Date de réception', type: 'datetime-local' },
      { name: 'CUSTOMERNAME', label: 'Nom client', required: true },
      { name: 'CUSTOMERTEL', label: 'Tél. client' },
      { name: 'SUPPLIERTEL', label: 'Tél. fournisseur' },
      { name: 'DESCRIPTION', label: 'Description' },
      { name: 'QUANTITY', label: 'Quantité', type: 'number' },
      { name: 'UNIT', label: 'Unité' },
      { name: 'LOCATION', label: 'Emplacement' },
      { name: 'TYPEPACKED', label: 'Type de colisage' },
      { name: 'STATUS', label: 'Statut' },
      { name: 'DESTINATION',  label: 'Destination' },
      { name: 'OBSERVATION', label: 'Observation' }
    ]
  },
  shipps: {
    resource: 'shipps',
    idField: 'ShippId',
    title: 'Expéditions',
    fields: [
      { name: 'RECEIPTNUMBER', label: 'N° de reçu', required: true },
      { name: 'CTNNUMBER', label: 'N° de conteneur' },
      { name: 'QTE', label: 'Quantité', type: 'number' },
      { name: 'UNIT', label: 'Unité' },
      { name: 'STATUS', label: 'Statut' },
      { name: 'VALUE', label: 'Valeur', type: 'number' },
      { name: 'TYPEPACKED', label: 'Type de colisage' },
      { name: 'COMMENT', label: 'Commentaire' },
      { name: 'CUSTOMERNAME', label: 'Nom client', required: true },
      { name: 'CUSTOMERTEL', label: 'Tél. client' },
      { name: 'DESCRIPTION', label: 'Description' }
    ]
  }

  // assignes: {
  //   resource: 'assignes',
  //   idField: 'AssigneId',
  //   title: 'Gestion des Assignés (Assigne)',
  //   fields: [
  //     { name: 'CodeNif', label: 'Code NIF', required: true },
  //     { name: 'Identifier', label: 'Identifiant', required: true },
  //     { name: 'Surname', label: 'Nom' },
  //     { name: 'Firstname', label: 'Prénom' },
  //     { name: 'Address', label: 'Adresse' },
  //     { name: 'Tel', label: 'Téléphone' },
  //     { name: 'SecondaryTel', label: 'Tél. secondaire' }
  //   ]
  // },
  // warehouseArchives: {
  //   resource: 'warehouse-archives',
  //   idField: 'WarehouseArchiveId',
  //   title: 'Archives Entrepôts (WarehouseArchive)',
  //   fields: [
  //     { name: 'Name', label: 'Nom', required: true },
  //     { name: 'Code', label: 'Code' },
  //     { name: 'ArchiveDate', label: 'Date archive', type: 'datetime-local' },
  //     { name: 'Notes', label: 'Notes' }
  //   ]
  // },
  // dyfCashregisters: {
  //   resource: 'dyf-cashregisters',
  //   idField: 'DyfCashregisterId',
  //   title: 'Caisses (dyfCashregister)',
  //   fields: [
  //     { name: 'Label', label: 'Libellé', required: true },
  //     { name: 'Balance', label: 'Solde', type: 'number' },
  //     { name: 'Currency', label: 'Devise' },
  //     { name: 'Status', label: 'Statut' }
  //   ]
  // }
};

function readStoredUser() {
  try {
    const saved = localStorage.getItem('cargo_logistic_user');
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

function getRoles(user) {
  if (!user) return [];
  const root = user?.user && typeof user.user === 'object' ? user.user : user;
  const raw = root?.roles ?? user?.roles ?? [];
  return Array.isArray(raw) ? raw.map((r) => String(r).trim()) : [];
}

function getUserSiteId(user) {
  if (!user) return undefined;
  const root = user?.user && typeof user.user === 'object' ? user.user : user;
  const raw = root?.siteId ?? root?.SiteId ?? user?.siteId ?? user?.SiteId;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

function AppContent({ user, onLoginSuccess, onLogout }) {
  const { t, lang } = useLanguage();
  const { refreshSettings, setActiveSiteId } = useAppSettings();
  const [activeKey, setActiveKey] = useState('warehouses');

  const roles = useMemo(() => getRoles(user), [user]);
  const isAdmin = roles.some((r) => r.toLowerCase() === 'admin');
  const isManager = roles.some((r) => r.toLowerCase() === 'manager');

  const headerEntities = useMemo(() => {
    const base = { ...ENTITIES };
    if (isManager || isAdmin) {
      base.team = {
        resource: 'team',
        idField: 'Team',
        title: lang === 'en' ? 'Site Team' : 'Équipe du site',
        fields: []
      };
    }
    if (isAdmin) {
      base.admin = {
        resource: 'admin',
        idField: 'Admin',
        title: t.admin?.navLabel || 'Administration',
        fields: []
      };
    }
    return base;
  }, [isAdmin, isManager, lang, t.admin?.navLabel]);

  useEffect(() => {
    const siteId = getUserSiteId(user);
    if (siteId && typeof setActiveSiteId === 'function') {
      setActiveSiteId(siteId);
    }
    if (typeof refreshSettings === 'function') {
      refreshSettings(siteId);
    }
  }, [user, refreshSettings, setActiveSiteId]);

  const handleLoginSuccess = useCallback(
    async (loggedUser) => {
      onLoginSuccess(loggedUser);
      setActiveKey('warehouses');
      const siteId = getUserSiteId(loggedUser);
      if (siteId && typeof setActiveSiteId === 'function') {
        setActiveSiteId(siteId);
      }
      if (typeof refreshSettings === 'function') {
        await refreshSettings(siteId);
      }
    },
    [onLoginSuccess, refreshSettings, setActiveSiteId]
  );

  const handleLogoutClick = useCallback(async () => {
    onLogout();
    setActiveKey('warehouses');
    if (typeof setActiveSiteId === 'function') {
      setActiveSiteId(null);
    }
    if (typeof refreshSettings === 'function') {
      await refreshSettings(null);
    }
  }, [onLogout, refreshSettings, setActiveSiteId]);

  if (!user) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  const safeActiveKey =
    activeKey === 'admin' && !isAdmin
      ? 'warehouses'
      : activeKey === 'team' && !isManager && !isAdmin
        ? 'warehouses'
        : headerEntities[activeKey]
          ? activeKey
          : 'warehouses';

  const current = ENTITIES[safeActiveKey];
  const currentTitle = current ? t.entities?.[safeActiveKey]?.title || current.title : '';

  return (
    <main style={styles.appShell}>
      <style>{RESPONSIVE_TABLE_CSS}</style>
      <AppHeader
        user={user}
        entities={headerEntities}
        activeKey={safeActiveKey}
        onSelectEntity={setActiveKey}
        onLogout={handleLogoutClick}
      />

      <div style={styles.pageContentWrapper}>
        <div className="cargo-page-panel">
          {safeActiveKey === 'admin' && isAdmin ? (
            <AdminSettingsPage />
          ) : safeActiveKey === 'team' && (isManager || isAdmin) ? (
            <ManagerUsersPage user={user} />
          ) : (
            <CrudManager
              user={user}
              resource={current.resource}
              idField={current.idField}
              fields={current.fields}
              title={currentTitle}
              showIdColumn={!['warehouses', 'shipps'].includes(safeActiveKey)}
              onNavigate={setActiveKey}
            />
          )}
        </div>
      </div>
      <AppFooter />
    </main>
  );
}

export default function App() {
  const [user, setUser] = useState(() => readStoredUser());

  const handleLogout = useCallback(() => {
    localStorage.removeItem('cargo_logistic_user');
    localStorage.removeItem('cargo_hub_active_site_id');
    setUser(null);
  }, []);

  return (
    <AppSettingsProvider user={user}>
      <AppContent
        user={user}
        onLoginSuccess={setUser}
        onLogout={handleLogout}
      />
    </AppSettingsProvider>
  );
}

const styles = {
  appShell: {
    minHeight: '100dvh',
    width: '100%',
    maxWidth: '100vw',
    display: 'flex',
    flexDirection: 'column',
    overflowX: 'hidden',
    background: '#e2e8f0',
    fontFamily: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    boxSizing: 'border-box'
  },
  pageContentWrapper: {
    flex: 1,
    minHeight: 0,
    minWidth: 0,
    width: '100%',
    padding: 'clamp(8px, 2vw, 16px)',
    overflowY: 'auto',
    overflowX: 'hidden',
    boxSizing: 'border-box'
  }
};