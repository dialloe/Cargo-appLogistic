import React, { useMemo, useState } from 'react';
import { LoginPage } from './components/LoginPage';
import { CrudManager } from './components/CrudManager';
import { AppHeader } from './components/AppHeader';
import { AppFooter } from './components/AppFooter';
import { AdminSettingsPage } from './pages/AdminSettingsPage';
import { ManagerUsersPage } from './pages/ManagerUsersPage';
import { useLanguage } from './context/LanguageContext';
import { AppSettingsProvider } from './context/AppSettingsContext';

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
  },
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
};function getRoles(user) {
  if (!user) return [];
  const root = user?.user && typeof user.user === 'object' ? user.user : user;
  const raw = root?.roles ?? user?.roles ?? [];
  return Array.isArray(raw) ? raw.map((r) => String(r).trim()) : [];
}

function AppContent() {
  const { t, lang } = useLanguage();
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('cargo_logistic_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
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

  if (!user) {
    return (
      <LoginPage
        onLoginSuccess={(loggedUser) => {
          setUser(loggedUser);
          setActiveKey('warehouses');
        }}
      />
    );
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

  const handleLogout = () => {
    localStorage.removeItem('cargo_logistic_user');
    setUser(null);
    setActiveKey('warehouses');
  };

  return (
    <main style={styles.appShell}>
      <AppHeader
        user={user}
        entities={headerEntities}
        activeKey={safeActiveKey}
        onSelectEntity={setActiveKey}
        onLogout={handleLogout}
      />

      <div style={styles.pageContentWrapper}>
        <div style={styles.pagePanel}>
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
  return (
    <AppSettingsProvider>
      <AppContent />
    </AppSettingsProvider>
  );
}

const styles = {
  appShell: {
    height: '100vh',
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    background: '#e2e8f0',
    fontFamily: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    boxSizing: 'border-box'
  },
  pageContentWrapper: {
    flex: 1,
    minHeight: 0,
    width: '100%',
    padding: 16,
    overflowY: 'auto',
    boxSizing: 'border-box'
  },
  pagePanel: {
    width: '100%',
    background: '#f1f5f9',
    border: '1px solid #94a3b8',
    borderRadius: 10,
    boxSizing: 'border-box'
  }
};