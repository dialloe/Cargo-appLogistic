const rawBase = import.meta.env.VITE_API_URL || '';
const API_BASE = rawBase.replace(/\/+$/, '');

function getAuthToken() {
  try {
    const raw = localStorage.getItem('cargo_logistic_user');
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== 'object') return '';
    return (
      parsed.token ||
      parsed.accessToken ||
      parsed.access_token ||
      parsed.jwt ||
      parsed.data?.token ||
      ''
    );
  } catch {
    return '';
  }
}

function buildUrl(path) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE}${normalizedPath}`;
}

function stripHtml(html) {
  return String(html)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function parseError(res) {
  const rawText = await res.text().catch(() => '');
  if (!rawText) return `HTTP ${res.status}`;

  try {
    const data = JSON.parse(rawText);
    return (
      data.message ||
      data.title ||
      data.error ||
      (Array.isArray(data.errors) ? data.errors.join(', ') : null) ||
      rawText
    );
  } catch {
    const cleaned = stripHtml(rawText);
    return cleaned.slice(0, 260) || `HTTP ${res.status}`;
  }
}

function normalizeBody(body) {
  if (body === undefined || body === null) return { body: undefined, isFormData: false };
  if (body instanceof FormData) return { body, isFormData: true };
  if (typeof body === 'string') return { body, isFormData: false };
  return { body: JSON.stringify(body), isFormData: false };
}

export async function request(path, options = {}) {
  const { skipAuth = false, headers: customHeaders, body: rawBody, ...rest } = options;
  const token = skipAuth ? '' : getAuthToken();
  const { body, isFormData } = normalizeBody(rawBody);

  const headers = {
    ...(isFormData || body === undefined ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(customHeaders || {})
  };

  const res = await fetch(buildUrl(path), {
    ...rest,
    body,
    headers
  });

  if (!res.ok) {
    const message = await parseError(res);
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }

  if (res.status === 204) return null;

  const contentType = res.headers.get('content-type') || '';
  const text = await res.text();
  if (!text) return null;

  if (contentType.includes('application/json') || text.trim().startsWith('{') || text.trim().startsWith('[')) {
    return JSON.parse(text);
  }
  return text;
}
export function getStoredUser() {
  try {
    const raw = localStorage.getItem('cargo_logistic_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// export function getStoredUser() {
//   try {
//     const raw = localStorage.getItem('cargo_logistic_user');
//     return raw ? JSON.parse(raw) : null;
//   } catch {
//     return null;
//   }
// }

export const authApi = {
  login: (credentials) =>
    request('/api/auth/login', {
      method: 'POST',
      skipAuth: true,
      body:
        typeof credentials === 'string'
          ? credentials
          : {
              username: String(credentials?.username ?? '').trim(),
              password: String(credentials?.password ?? '')
            }
    })
};

export const crudApi = {
  list: (resource) => request(`/api/${resource}`),
  create: (resource, payload) =>
    request(`/api/${resource}`, { method: 'POST', body: payload }),
  update: (resource, id, payload) =>
    request(`/api/${resource}/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload
    }),
  remove: (resource, id) =>
    request(`/api/${resource}/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Administration Cargo Hub
  getSettings: () => request('/api/admin/settings'),
  updateSettings: (payload) =>
    request('/api/admin/settings', { method: 'PUT', body: payload }),
  uploadLogo: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return request('/api/admin/logo', { method: 'POST', body: fd });
  },

  deleteUser: (userId) =>
    request(`/api/admin/users/${encodeURIComponent(userId)}`, {
      method: 'DELETE'
    }),

  deleteSite: (siteId) =>
    request(`/api/admin/sites/${encodeURIComponent(siteId)}`, {
      method: 'DELETE'
    }),

    deleteManagerUser: (userId, siteId) =>
    request(
      `/api/manager/users/${encodeURIComponent(userId)}${buildQuery({ siteId })}`,
      { method: 'DELETE' }
    ),

 // Équipe du site (Manager / Admin)
  listManagerUsers: (siteId) => {
    const query = siteId ? `?siteId=${encodeURIComponent(siteId)}` : '';
    return request(`/api/manager/users${query}`);
  },
  createManagerUser: (payload) =>
    request('/api/manager/users', {
      method: 'POST',
      body: payload
    }),

  // Administration (Admin)
  listRoles: () => request('/api/admin/roles'),
  listUsers: () => request('/api/admin/users'),
  createUser: (payload) =>
    request('/api/admin/users', { method: 'POST', body: payload }),
  updateUserRole: (userId, payload) =>
    request(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
      method: 'PUT',
      body: payload
    }),
  listAdminUsers: () => request('/api/admin/admin-users'),
  saveAdminBranding: (userId, payload) =>
    request(`/api/admin/brandings/${encodeURIComponent(userId)}`, {
      method: 'PUT',
      body: payload
    }),
  listSites: () => request('/api/admin/sites'),
  createSite: (payload) =>
    request('/api/admin/sites', { method: 'POST', body: payload }),
  listSiteBrandings: () => request('/api/admin/site-brandings'),
  saveSiteBranding: (siteId, payload) =>
    request(`/api/admin/sites/${encodeURIComponent(siteId)}/branding`, {
      method: 'PUT',
      body: payload
    })
};