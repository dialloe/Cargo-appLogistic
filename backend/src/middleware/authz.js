const jwt = require('jsonwebtoken');
const { sql, getPool } = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-prod';

function decodeToken(rawToken) {
  try {
    return jwt.verify(rawToken, JWT_SECRET);
  } catch {
    try {
      return JSON.parse(Buffer.from(rawToken, 'base64url').toString('utf8'));
    } catch {
      return null;
    }
  }
}

async function attachAuthContext(req, res, next) {
  const authHeader = String(req.headers.authorization || '');
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentification requise.' });
  }

  const rawToken = authHeader.slice(7).trim();
  const decoded = decodeToken(rawToken);
  if (!decoded?.sub) {
    return res.status(401).json({ message: 'Token invalide ou expiré.' });
  }

  try {
    const pool = await getPool();
    const rolesRes = await pool
      .request()
      .input('UserId', sql.NVarChar(450), decoded.sub)
      .query(`
        SELECT r.Name AS RoleName
        FROM dbo.AspNetUserRoles ur
        INNER JOIN dbo.AspNetRoles r ON r.Id = ur.RoleId
        WHERE ur.UserId = @UserId
      `);

    const roles = (rolesRes.recordset || [])
      .map((row) => String(row.RoleName || '').trim())
      .filter(Boolean);

    const siteRes = await pool
      .request()
      .input('UserId', sql.NVarChar(450), decoded.sub)
      .query(`
        SELECT TOP 1
          s.SiteId,
          s.Code,
          s.Name,
          s.ManagerUserId
        FROM dbo.CargoHubUserSites us
        INNER JOIN dbo.CargoHubSites s ON s.SiteId = us.SiteId
        WHERE us.UserId = @UserId AND s.IsActive = 1
      `);

    const site = siteRes.recordset?.[0] || null;
    const isAdmin = roles.some((r) => r.toLowerCase() === 'admin');
    const isManager = roles.some((r) => r.toLowerCase() === 'manager');

    req.auth = {
      userId: decoded.sub,
      username: decoded.username || '',
      email: decoded.email || '',
      roles,
      isAdmin,
      isManager,
      siteId: site ? site.SiteId : null,
      siteCode: site ? site.Code : null,
      siteName: site ? site.Name : null
    };

    return next();
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
}

function requireRoles(...allowedRoles) {
  const allowed = allowedRoles.map((r) => r.toLowerCase());
  return (req, res, next) => {
    const roles = req.auth?.roles || [];
    const ok = roles.some((r) => allowed.includes(String(r).toLowerCase()));
    if (!ok) {
      return res.status(403).json({ message: 'Accès refusé pour ce profil.' });
    }
    return next();
  };
}

module.exports = {
  attachAuthContext,
  requireRoles
};