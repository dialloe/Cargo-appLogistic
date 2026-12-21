export function extractUserRoles(user) {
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

export function hasRole(user, roleName) {
  const target = String(roleName || '').trim().toLowerCase();
  if (!target) return false;
  return extractUserRoles(user).some((r) => r.toLowerCase() === target);
}

export function isAdminUser(user) {
  return hasRole(user, 'admin');
}

export function isManagerUser(user) {
  return hasRole(user, 'manager');
}

export function isWarehouseUser(user) {
  return hasRole(user, 'warehouse');
}

export function canDeleteRecords(user) {
  const roles = extractUserRoles(user).map((r) => r.toLowerCase());
  if (roles.length === 0) return false;
  const isWarehouseOnly =
    roles.includes('warehouse') && !roles.includes('admin');
  return !isWarehouseOnly;
}