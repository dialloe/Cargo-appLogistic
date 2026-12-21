const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { sql, getPool } = require('../config/db');

let jwt = null;
try {
  jwt = require('jsonwebtoken');
} catch {
  jwt = null;
}

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-prod';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '8h';

function verifyAspNetIdentityHash(storedHash, password) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  try {
    const decoded = Buffer.from(storedHash, 'base64');
    if (decoded.length > 13 && decoded[0] === 0x01) {
      const prf = decoded.readUInt32BE(1);
      const iterCount = decoded.readUInt32BE(5);
      const saltLen = decoded.readUInt32BE(9);
      if (decoded.length < 13 + saltLen) return false;
      const salt = decoded.subarray(13, 13 + saltLen);
      const expectedSubkey = decoded.subarray(13 + saltLen);
      const digest = prf === 0 ? 'sha1' : prf === 2 ? 'sha512' : 'sha256';
      const derivedKey = crypto.pbkdf2Sync(password, salt, iterCount, expectedSubkey.length, digest);
      return derivedKey.length === expectedSubkey.length && crypto.timingSafeEqual(derivedKey, expectedSubkey);
    }
  } catch {
    return false;
  }
  return false;
}

function verifyPassword(storedHash, password) {
  if (!storedHash) return false;
  if (storedHash.startsWith('$2a$') || storedHash.startsWith('$2b$') || storedHash.startsWith('$2y$')) {
    return bcrypt.compareSync(password, storedHash);
  }
  if (verifyAspNetIdentityHash(storedHash, password)) return true;
  if (process.env.ALLOW_PLAIN_PASSWORD === 'true' && storedHash === password) return true;
  return false;
}

async function getUserContext(pool, userId) {
  const rolesRes = await pool
    .request()
    .input('userId', sql.NVarChar(450), userId)
    .query(`
      SELECT r.Name AS RoleName
      FROM dbo.AspNetUserRoles ur
      INNER JOIN dbo.AspNetRoles r ON r.Id = ur.RoleId
      WHERE ur.UserId = @userId
      ORDER BY r.Name
    `);

  const roles = (rolesRes.recordset || [])
    .map((row) => String(row.RoleName || '').trim())
    .filter(Boolean);

  const siteRes = await pool
    .request()
    .input('userId', sql.NVarChar(450), userId)
    .query(`
      SELECT TOP 1 s.SiteId, s.Code, s.Name, s.ManagerUserId
      FROM dbo.CargoHubUserSites us
      INNER JOIN dbo.CargoHubSites s ON s.SiteId = us.SiteId
      WHERE us.UserId = @userId AND s.IsActive = 1
    `);

  const site = siteRes.recordset?.[0] || null;

  const brandingRes = await pool
    .request()
    .input('userId', sql.NVarChar(450), userId)
    .input('siteId', sql.Int, site ? site.SiteId : null)
    .input('managerUserId', sql.NVarChar(450), site ? site.ManagerUserId : null)
    .query(`
      SELECT TOP 1 AppTitle, FreightSubtitle, LogoUrl
      FROM dbo.CargoHubAdminBrandings
      WHERE UserId = @userId
         OR (@managerUserId IS NOT NULL AND UserId = @managerUserId)
         OR (@siteId IS NOT NULL AND SiteId = @siteId)
      ORDER BY
        CASE
          WHEN UserId = @userId THEN 0
          WHEN @managerUserId IS NOT NULL AND UserId = @managerUserId THEN 1
          ELSE 2
        END,
        UpdatedAt DESC
    `);

  const branding = brandingRes.recordset?.[0] || null;

  return {
    roles,
    siteId: site ? site.SiteId : null,
    siteCode: site ? site.Code : null,
    siteName: site ? site.Name : null,
    branding: branding
      ? {
          appTitle: branding.AppTitle,
          freightSubtitle: branding.FreightSubtitle,
          logoUrl: branding.LogoUrl || '/logo-dyf.png'
        }
      : null
  };
}

router.post('/login', async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const identifier = String(body.identifier ?? body.username ?? body.userName ?? body.email ?? '').trim();
    const password = String(body.password ?? '');

    if (!identifier || !password) {
      return res.status(400).json({ message: 'Identifiant et mot de passe requis.' });
    }

    const normalized = identifier.toUpperCase();
    const pool = await getPool();

    const result = await pool
      .request()
      .input('normalized', sql.NVarChar(512), normalized)
      .query(`
        SELECT TOP 1 Id, UserName, Email, FullName, PasswordHash, LockoutEnabled, LockoutEnd
        FROM dbo.AspNetUsers
        WHERE NormalizedUserName = @normalized
           OR NormalizedEmail = @normalized
           OR UPPER(UserName) = @normalized
           OR UPPER(Email) = @normalized
      `);

    const user = result.recordset[0];
    if (!user) return res.status(401).json({ message: 'Identifiants invalides.' });

    if (user.LockoutEnabled && user.LockoutEnd && new Date(user.LockoutEnd) > new Date()) {
      return res.status(423).json({ message: 'Compte temporairement verrouillé.' });
    }

    if (!verifyPassword(user.PasswordHash, password)) {
      return res.status(401).json({ message: 'Identifiants invalides.' });
    }

    const ctx = await getUserContext(pool, user.Id);
    const payload = {
      sub: user.Id,
      username: user.UserName,
      email: user.Email || '',
      roles: ctx.roles,
      siteId: ctx.siteId
    };

    const token = jwt
      ? jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN })
      : Buffer.from(JSON.stringify(payload)).toString('base64url');

    const userDto = {
      id: user.Id,
      userName: user.UserName,
      email: user.Email,
      fullName: user.FullName,
      roles: ctx.roles,
      siteId: ctx.siteId,
      siteCode: ctx.siteCode,
      siteName: ctx.siteName,
      branding: ctx.branding
    };

    return res.json({
      token,
      roles: ctx.roles,
      siteId: ctx.siteId,
      branding: ctx.branding,
      user: userDto
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;