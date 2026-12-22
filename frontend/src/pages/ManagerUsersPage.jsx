// import React, { useCallback, useEffect, useState } from 'react';
// import { useLanguage } from '../context/LanguageContext';
// import { crudApi } from '../services/api';

// const MANAGER_ROLES = ['Warehouse', 'Agent', 'Secretary'];

// function getCurrentUserId(user) {
//   if (!user) return '';
//   const root = user?.user && typeof user.user === 'object' ? user.user : user;
//   return String(root?.id || root?.Id || user?.id || user?.Id || '');
// }

// export function ManagerUsersPage({ user }) {
//   const { lang } = useLanguage();
//   const [users, setUsers] = useState([]);
//   const [form, setForm] = useState({
//     userName: '',
//     email: '',
//     password: '',
//     roleName: 'Agent'
//   });
//   const [error, setError] = useState('');
//   const [feedback, setFeedback] = useState('');
//   const [loading, setLoading] = useState(false);
//   const [deletingId, setDeletingId] = useState(null);

//   const currentUserId = getCurrentUserId(user);

//   const loadSiteUsers = useCallback(async () => {
//     if (typeof crudApi.listManagerUsers !== 'function') {
//       setError(
//         lang === 'en'
//           ? 'crudApi.listManagerUsers is missing in src/services/api.js.'
//           : 'crudApi.listManagerUsers est manquant dans src/services/api.js.'
//       );
//       return;
//     }
//     try {
//       const data = await crudApi.listManagerUsers();
//       setUsers(Array.isArray(data) ? data : []);
//     } catch (err) {
//       setError(err.message);
//     }
//   }, [lang]);

//   useEffect(() => {
//     loadSiteUsers();
//   }, [loadSiteUsers]);

//   const handleCreate = async (e) => {
//     e.preventDefault();
//     setError('');
//     setFeedback('');
//     setLoading(true);
//     try {
//       await crudApi.createManagerUser(form);
//       setForm({ userName: '', email: '', password: '', roleName: 'Agent' });
//       setFeedback(
//         lang === 'en' ? 'Site user created.' : 'Utilisateur créé pour votre site.'
//       );
//       await loadSiteUsers();
//     } catch (err) {
//       setError(err.message);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleDelete = async (member) => {
//     const id = member.id || member.Id;
//     const name = member.userName || member.UserName || id;
//     if (!id) return;

//     const confirmed = window.confirm(
//       lang === 'en'
//         ? `Remove user "${name}" from this site?`
//         : `Supprimer l'utilisateur « ${name} » de ce site ?`
//     );
//     if (!confirmed) return;

//     setError('');
//     setFeedback('');
//     setDeletingId(id);
//     try {
//       await crudApi.deleteManagerUser(id, user?.siteId);
//       setFeedback(
//         lang === 'en' ? 'Site user deleted.' : 'Utilisateur supprimé du site.'
//       );
//       await loadSiteUsers();
//     } catch (err) {
//       setError(err.message);
//     } finally {
//       setDeletingId(null);
//     }
//   };

//   return (
//     <section style={styles.container}>
//       <h2 style={styles.title}>
//         {lang === 'en' ? 'Site Team Management' : 'Équipe du site'}
//         {user?.siteName ? ` — ${user.siteName}` : ''}
//       </h2>

//       {error && <p style={styles.error}>{error}</p>}
//       {feedback && <p style={styles.success}>{feedback}</p>}

//       <form onSubmit={handleCreate} style={styles.card}>
//         <div style={styles.grid}>
//           <input
//             type="text"
//             placeholder={lang === 'en' ? 'Username' : "Nom d'utilisateur"}
//             value={form.userName}
//             onChange={(e) => setForm((p) => ({ ...p, userName: e.target.value }))}
//             required
//             style={styles.input}
//           />
//           <input
//             type="email"
//             placeholder="Email"
//             value={form.email}
//             onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
//             required
//             style={styles.input}
//           />
//           <input
//             type="password"
//             placeholder={
//               lang === 'en' ? 'Password (min 6)' : 'Mot de passe (min 6)'
//             }
//             value={form.password}
//             onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
//             required
//             minLength={6}
//             style={styles.input}
//           />
//           <select
//             value={form.roleName}
//             onChange={(e) => setForm((p) => ({ ...p, roleName: e.target.value }))}
//             style={styles.input}
//           >
//             {MANAGER_ROLES.map((r) => (
//               <option key={r} value={r}>
//                 {r}
//               </option>
//             ))}
//           </select>
//         </div>
//         <div style={styles.actions}>
//           <button type="submit" disabled={loading} style={styles.btn}>
//             {loading ? '...' : lang === 'en' ? 'Add to site' : 'Ajouter au site'}
//           </button>
//         </div>
//       </form>

//       <div style={styles.card}>
//         <table style={styles.table}>
//           <thead>
//             <tr>
//               <th style={styles.th}>
//                 {lang === 'en' ? 'Username' : 'Utilisateur'}
//               </th>
//               <th style={styles.th}>Email</th>
//               <th style={styles.th}>{lang === 'en' ? 'Role' : 'Rôle'}</th>
//               <th style={styles.th}>
//                 {lang === 'en' ? 'Actions' : 'Actions'}
//               </th>
//             </tr>
//           </thead>
//           <tbody>
//             {users.map((u) => {
//               const id = u.id || u.Id;
//               const isSelf = String(id) === currentUserId;
//               const roleLower = String(u.roleName || '').toLowerCase();
//               const isProtected =
//                 isSelf || roleLower === 'admin' || roleLower === 'manager';

//               return (
//                 <tr key={id}>
//                   <td style={styles.td}>{u.userName}</td>
//                   <td style={styles.td}>{u.email}</td>
//                   <td style={styles.td}>{u.roleName || '—'}</td>
//                   <td style={styles.td}>
//                     <button
//                       type="button"
//                       disabled={deletingId === id || isProtected}
//                       onClick={() => handleDelete(u)}
//                       style={{
//                         ...styles.deleteBtn,
//                         ...(isProtected ? styles.deleteBtnDisabled : {})
//                       }}
//                     >
//                       {deletingId === id
//                         ? '...'
//                         : lang === 'en'
//                           ? 'Delete'
//                           : 'Supprimer'}
//                     </button>
//                   </td>
//                 </tr>
//               );
//             })}
//           </tbody>
//         </table>
//       </div>
//     </section>
//   );
// }

// const styles = {
//   container: { padding: 16, maxWidth: 1040 },
//   title: { marginTop: 0, color: '#0f172a' },
//   error: { color: '#dc2626', fontWeight: 600 },
//   success: { color: '#047857', fontWeight: 600 },
//   card: {
//     background: '#fff',
//     border: '1px solid #e2e8f0',
//     borderRadius: 8,
//     padding: 16,
//     marginBottom: 16
//   },
//   grid: {
//     display: 'grid',
//     gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
//     gap: 10
//   },
//   input: { padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e1' },
//   actions: { marginTop: 12, display: 'flex', justifyContent: 'flex-end' },
//   btn: {
//     padding: '8px 16px',
//     borderRadius: 6,
//     border: 'none',
//     background: '#1d4ed8',
//     color: '#fff',
//     fontWeight: 600,
//     cursor: 'pointer'
//   },
//   table: { width: '100%', borderCollapse: 'collapse' },
//   th: {
//     textAlign: 'left',
//     padding: 8,
//     borderBottom: '1px solid #cbd5e1',
//     fontSize: 13
//   },
//   td: { padding: 8, borderBottom: '1px solid #e2e8f0', fontSize: 13.5 },
//   deleteBtn: {
//     padding: '6px 12px',
//     borderRadius: 6,
//     border: 'none',
//     background: '#dc2626',
//     color: '#fff',
//     fontSize: 12.5,
//     fontWeight: 600,
//     cursor: 'pointer'
//   },
//   deleteBtnDisabled: {
//     opacity: 0.45,
//     cursor: 'not-allowed'
//   }
// };

import React, { useCallback, useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { crudApi } from '../services/api';

const MANAGER_ROLES = ['Warehouse', 'Agent', 'Secretary'];

function getCurrentUserId(user) {
  if (!user) return '';
  const root = user?.user && typeof user.user === 'object' ? user.user : user;
  return String(root?.id || root?.Id || user?.id || user?.Id || '');
}

function extractUsersList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.users)) return payload.users;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function normalizeManagerUser(u, index) {
  const id = u?.id ?? u?.Id ?? u?.userId ?? u?.UserId ?? index;
  const userName = u?.userName ?? u?.UserName ?? u?.email ?? u?.Email ?? '—';
  const email = u?.email ?? u?.Email ?? '—';

  const rawRoles =
    u?.roleName ??
    u?.RoleName ??
    u?.roles ??
    u?.Roles ??
    u?.role ??
    u?.Role ??
    '';

  const roleDisplay = Array.isArray(rawRoles)
    ? rawRoles.filter(Boolean).join(', ')
    : String(rawRoles || '').trim();

  return {
    id,
    userName,
    email,
    roleDisplay: roleDisplay || '—',
    raw: u
  };
}

export function ManagerUsersPage({ user }) {
  const { lang } = useLanguage();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({
    userName: '',
    email: '',
    password: '',
    roleName: 'Agent'
  });
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const currentUserId = getCurrentUserId(user);
  const activeSiteId = user?.siteId ?? user?.SiteId ?? null;

  const loadSiteUsers = useCallback(async () => {
    if (typeof crudApi.listManagerUsers !== 'function') {
      setError(
        lang === 'en'
          ? 'crudApi.listManagerUsers is missing in src/services/api.js.'
          : 'crudApi.listManagerUsers est manquant dans src/services/api.js.'
      );
      return;
    }

    setError('');
    try {
      const data = await crudApi.listManagerUsers(activeSiteId);
      const list = extractUsersList(data).map(normalizeManagerUser);
      setUsers(list);
    } catch (err) {
      setUsers([]);
      setError(err?.message || 'Erreur lors du chargement des utilisateurs.');
    }
  }, [lang, activeSiteId]);

  useEffect(() => {
    loadSiteUsers();
  }, [loadSiteUsers]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setLoading(true);
    try {
      await crudApi.createManagerUser({ ...form, siteId: activeSiteId });
      setForm({ userName: '', email: '', password: '', roleName: 'Agent' });
      setFeedback(
        lang === 'en' ? 'Site user created.' : 'Utilisateur créé pour votre site.'
      );
      await loadSiteUsers();
    } catch (err) {
      setError(err?.message || 'Erreur lors de la création.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (member) => {
    const id = member.id;
    const name = member.userName || id;
    if (!id) return;

    const confirmed = window.confirm(
      lang === 'en'
        ? `Remove user "${name}" from this site?`
        : `Supprimer l'utilisateur « ${name} » de ce site ?`
    );
    if (!confirmed) return;

    setError('');
    setFeedback('');
    setDeletingId(id);
    try {
      await crudApi.deleteManagerUser(id, activeSiteId);
      setFeedback(
        lang === 'en' ? 'Site user deleted.' : 'Utilisateur supprimé du site.'
      );
      await loadSiteUsers();
    } catch (err) {
      setError(err?.message || 'Erreur lors de la suppression.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section style={styles.container}>
      <h2 style={styles.title}>
        {lang === 'en' ? 'Site Team Management' : 'Équipe du site'}
        {user?.siteName ? ` — ${user.siteName}` : ''}
      </h2>

      {error && <p style={styles.error}>{error}</p>}
      {feedback && <p style={styles.success}>{feedback}</p>}

      <form onSubmit={handleCreate} style={styles.card}>
        <div style={styles.grid}>
          <input
            type="text"
            placeholder={lang === 'en' ? 'Username' : "Nom d'utilisateur"}
            value={form.userName}
            onChange={(e) => setForm((p) => ({ ...p, userName: e.target.value }))}
            required
            style={styles.input}
          />
          <input
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            required
            style={styles.input}
          />
          <input
            type="password"
            placeholder={
              lang === 'en' ? 'Password (min 6)' : 'Mot de passe (min 6)'
            }
            value={form.password}
            onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
            required
            minLength={6}
            style={styles.input}
          />
          <select
            value={form.roleName}
            onChange={(e) => setForm((p) => ({ ...p, roleName: e.target.value }))}
            style={styles.input}
          >
            {MANAGER_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <div style={styles.actions}>
          <button type="submit" disabled={loading} style={styles.btn}>
            {loading ? '...' : lang === 'en' ? 'Add to site' : 'Ajouter au site'}
          </button>
        </div>
      </form>

      <div style={styles.card}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>
                {lang === 'en' ? 'Username' : 'Utilisateur'}
              </th>
              <th style={styles.th}>Email</th>
              <th style={styles.th}>{lang === 'en' ? 'Role' : 'Rôle'}</th>
              <th style={styles.th}>
                {lang === 'en' ? 'Actions' : 'Actions'}
              </th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr>
                <td colSpan={4} style={styles.td}>
                  {lang === 'en'
                    ? 'No users found for this site.'
                    : 'Aucun utilisateur trouvé pour ce site.'}
                </td>
              </tr>
            ) : (
              users.map((u) => {
                const isSelf = String(u.id) === currentUserId;
                const roleLower = u.roleDisplay.toLowerCase();
                const isProtected =
                  isSelf ||
                  roleLower.includes('admin') ||
                  roleLower.includes('manager');

                return (
                  <tr key={u.id}>
                    <td style={styles.td}>{u.userName}</td>
                    <td style={styles.td}>{u.email}</td>
                    <td style={styles.td}>{u.roleDisplay}</td>
                    <td style={styles.td}>
                      <button
                        type="button"
                        disabled={deletingId === u.id || isProtected}
                        onClick={() => handleDelete(u.raw)}
                        style={{
                          ...styles.deleteBtn,
                          ...(isProtected ? styles.deleteBtnDisabled : {})
                        }}
                      >
                        {deletingId === u.id
                          ? '...'
                          : lang === 'en'
                            ? 'Delete'
                            : 'Supprimer'}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const styles = {
  container: { padding: 16, maxWidth: 1040 },
  title: { marginTop: 0, color: '#0f172a' },
  error: { color: '#dc2626', fontWeight: 600 },
  success: { color: '#047857', fontWeight: 600 },
  card: {
    background: '#fff',
    border: '1px solid #e2e8f0',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: 10
  },
  input: { padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e1' },
  actions: { marginTop: 12, display: 'flex', justifyContent: 'flex-end' },
  btn: {
    padding: '8px 16px',
    borderRadius: 6,
    border: 'none',
    background: '#1d4ed8',
    color: '#fff',
    fontWeight: 600,
    cursor: 'pointer'
  },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: {
    textAlign: 'left',
    padding: 8,
    borderBottom: '1px solid #cbd5e1',
    fontSize: 13
  },
  td: { padding: 8, borderBottom: '1px solid #e2e8f0', fontSize: 13.5 },
  deleteBtn: {
    padding: '6px 12px',
    borderRadius: 6,
    border: 'none',
    background: '#dc2626',
    color: '#fff',
    fontSize: 12.5,
    fontWeight: 600,
    cursor: 'pointer'
  },
  deleteBtnDisabled: {
    opacity: 0.45,
    cursor: 'not-allowed'
  }
};