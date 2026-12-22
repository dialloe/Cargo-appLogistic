const rawBase = import.meta.env.VITE_API_URL || '';
const API_BASE = rawBase.replace(/\/+$/, '');
const STORAGE_USER_KEY = 'cargo_logistic_user';
const STORAGE_ACTIVE_SITE_KEY = 'cargo_hub_active_site_id';

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getAuthToken() {
  try {
    const parsed = getStoredUser();
    if (parsed && typeof parsed === 'object') {
      const fromUser =
        parsed.token ||
        parsed.accessToken ||
        parsed.access_token ||
        parsed.jwt ||
        parsed.data?.token ||
        '';
      if (fromUser) return fromUser;
    }
    return (
      localStorage.getItem('token') ||
      localStorage.getItem('accessToken') ||
      sessionStorage.getItem('token') ||
      ''
    );
  } catch {
    return '';
  }
}

function getActiveSiteId() {
  try {
    const storedSite = localStorage.getItem(STORAGE_ACTIVE_SITE_KEY);
    if (storedSite && Number.isInteger(Number(storedSite)) && Number(storedSite) > 0) {
      return Number(storedSite);
    }
    const user = getStoredUser();
    const userSite =
      user?.siteId ??
      user?.SiteId ??
      user?.user?.siteId ??
      user?.user?.SiteId ??
      null;
    if (userSite && Number.isInteger(Number(userSite)) && Number(userSite) > 0) {
      return Number(userSite);
    }
    return null;
  } catch {
    return null;
  }
}

function buildQuery(params = {}) {
  const entries = Object.entries(params).filter(
    ([, value]) => value !== undefined && value !== null && value !== ''
  );
  if (entries.length === 0) return '';
  const search = new URLSearchParams();
  for (const [key, value] of entries) {
    search.set(key, String(value));
  }
  return `?${search.toString()}`;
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
  const {
    skipAuth = false,
    siteId,
    headers: customHeaders,
    body: rawBody,
    ...rest
  } = options;

  const token = skipAuth ? '' : getAuthToken();
  const { body, isFormData } = normalizeBody(rawBody);

  const effectiveSiteId =
    siteId !== undefined && siteId !== null && siteId !== ''
      ? Number(siteId)
      : getActiveSiteId();

  const headers = {
    ...(isFormData || body === undefined ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(effectiveSiteId && Number.isInteger(effectiveSiteId) && effectiveSiteId > 0
      ? { 'X-Site-Id': String(effectiveSiteId) }
      : {}),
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

  if (
    contentType.includes('application/json') ||
    text.trim().startsWith('{') ||
    text.trim().startsWith('[')
  ) {
    return JSON.parse(text);
  }
  return text;
}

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
    }),
  me: (siteId) =>
    request(`/api/auth/me${buildQuery({ siteId })}`, {
      method: 'GET',
      siteId
    }),
  getBranding: (siteId) =>
    request(`/api/auth/branding${buildQuery({ siteId })}`, {
      method: 'GET',
      siteId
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
  getSettings: (siteId) => authApi.getBranding(siteId),
  updateSettings: (payload) => {
    const siteId = payload?.siteId ?? payload?.SiteId ?? getActiveSiteId();
    if (siteId) {
      return request(`/api/admin/sites/${encodeURIComponent(siteId)}/branding`, {
        method: 'PUT',
        siteId,
        body: payload
      });
    }
    return request('/api/admin/settings', { method: 'PUT', body: payload });
  },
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
      { method: 'DELETE', siteId }
    ),

  // Équipe du site (Manager / Admin)
  listManagerUsers: (siteId) =>
    request(`/api/manager/users${buildQuery({ siteId })}`, { siteId }),
  createManagerUser: (payload) =>
    request('/api/manager/users', {
      method: 'POST',
      body: payload
    }),

  // Administration (Admin)
  listRoles: () => request('/api/admin/roles'),
  listUsers: (siteId) =>
    request(`/api/admin/users${buildQuery({ siteId })}`, { siteId }),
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
  getSiteBranding: (siteId) =>
    request(`/api/admin/sites/${encodeURIComponent(siteId)}/branding`, {
      method: 'GET',
      siteId
    }),
  saveSiteBranding: (siteId, payload) =>
    request(`/api/admin/sites/${encodeURIComponent(siteId)}/branding`, {
      method: 'PUT',
      siteId,
      body: payload
    })
};