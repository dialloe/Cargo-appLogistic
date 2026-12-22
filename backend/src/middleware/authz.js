const jwt = require('jsonwebtoken');
const { sql, getPool } = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-prod';
const ALLOW_UNSIGNED_DEV_TOKEN = process.env.ALLOW_UNSIGNED_DEV_TOKEN === 'true';

function decodeToken(rawToken) {
  try {
    return jwt.verify(rawToken, JWT_SECRET);
  } catch {
    if (!ALLOW_UNSIGNED_DEV_TOKEN) {
      return null;
    }
    try {
      return JSON.parse(Buffer.from(rawToken, 'base64url').toString('utf8'));
    } catch {
      return null;
    }
  }
}

function parsePositiveInt(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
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
      .input('UserId', sql.NVarChar(450), String(decoded.sub))
      .query(`
        SELECT r.Name AS RoleName
        FROM dbo.AspNetUserRoles ur
        INNER JOIN dbo.AspNetRoles r ON r.Id = ur.RoleId
        WHERE ur.UserId = @UserId
      `);

    const roles = (rolesRes.recordset || [])
      .map((row) => String(row.RoleName || '').trim())
      .filter(Boolean);

    const sitesRes = await pool
  .request()
  .input('UserId', sql.NVarChar(450), String(decoded.sub))
  .query(`
    SELECT
      s.SiteId,
      s.Code,
      s.Name,
      s.ManagerUserId
    FROM dbo.CargoHubUserSites us
    INNER JOIN dbo.CargoHubSites s ON s.SiteId = us.SiteId
    WHERE us.UserId = @UserId AND s.IsActive = 1
    ORDER BY s.SiteId ASC
  `);

    const userSites = sitesRes.recordset || [];
    const allowedSiteIds = userSites
      .map((row) => parsePositiveInt(row.SiteId))
      .filter((id) => id !== null);

    const isAdmin = roles.some((r) => r.toLowerCase() === 'admin');
    const isManager = roles.some((r) => r.toLowerCase() === 'manager');

    const requestedSiteId =
      parsePositiveInt(req.headers['x-site-id']) ??
      parsePositiveInt(req.query?.siteId);

    let activeSite = null;

    if (requestedSiteId !== null) {
      const matched = userSites.find((s) => Number(s.SiteId) === requestedSiteId);
      if (matched) {
        activeSite = matched;
      } else if (isAdmin) {
        const adminSiteRes = await pool
          .request()
          .input('SiteId', sql.Int, requestedSiteId)
          .query(`
            SELECT TOP 1 SiteId, Code, Name, ManagerUserId
            FROM dbo.CargoHubSites
            WHERE SiteId = @SiteId AND IsActive = 1
          `);
        activeSite = adminSiteRes.recordset?.[0] || null;
        if (!activeSite) {
          return res.status(404).json({ message: 'Site demandé introuvable ou inactif.' });
        }
      } else {
        return res.status(403).json({
          message: 'Accès refusé : ce site ne fait pas partie de vos rattachements.'
        });
      }
    } else {
      activeSite = userSites[0] || null;
    }

    req.auth = {
      userId: String(decoded.sub),
      username: decoded.username || '',
      email: decoded.email || '',
      roles,
      isAdmin,
      isManager,
      allowedSiteIds,
      siteId: activeSite ? activeSite.SiteId : null,
      siteCode: activeSite ? activeSite.Code : null,
      siteName: activeSite ? activeSite.Name : null
    };

    return next();
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
}

function requireRoles(...allowedRoles) {
  const allowed = allowedRoles.map((r) => String(r).toLowerCase());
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