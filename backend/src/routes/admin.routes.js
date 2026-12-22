const express = require('express');
const router = express.Router();
const { sql, getPool } = require('../config/db');
const { attachAuthContext, requireRoles } = require('../middleware/authz');

router.use(attachAuthContext);
router.use(requireRoles('Admin'));

router.get('/users', async (req, res) => {
  try {
    const pool = await getPool();
    const rawSiteId = req.query?.siteId ?? req.headers['x-site-id'];
    const siteId = rawSiteId ? Number(rawSiteId) : null;

    const request = pool.request();
    let whereSql = '';

    if (siteId && Number.isInteger(siteId) && siteId > 0) {
      request.input('SiteId', sql.Int, siteId);
      whereSql = `
        WHERE EXISTS (
          SELECT 1
          FROM dbo.CargoHubUserSites usf
          WHERE CAST(usf.UserId AS NVARCHAR(450)) = CAST(u.Id AS NVARCHAR(450))
            AND usf.SiteId = @SiteId
        )
      `;
    }

    const result = await request.query(`
      WITH UserRolesAgg AS (
        SELECT
          CAST(ur.UserId AS NVARCHAR(450)) AS UserIdKey,
          STRING_AGG(r.Name, ', ') AS Roles
        FROM dbo.AspNetUserRoles ur
        INNER JOIN dbo.AspNetRoles r
          ON CAST(r.Id AS NVARCHAR(450)) = CAST(ur.RoleId AS NVARCHAR(450))
        GROUP BY CAST(ur.UserId AS NVARCHAR(450))
      ),
      UserPrimarySite AS (
        SELECT
          UserIdKey,
          SiteId,
          SiteCode,
          SiteName
        FROM (
          SELECT
            CAST(us.UserId AS NVARCHAR(450)) AS UserIdKey,
            s.SiteId,
            s.Code AS SiteCode,
            s.Name AS SiteName,
            ROW_NUMBER() OVER (
              PARTITION BY CAST(us.UserId AS NVARCHAR(450))
              ORDER BY s.IsActive DESC, s.SiteId ASC
            ) AS rn
          FROM dbo.CargoHubUserSites us
          INNER JOIN dbo.CargoHubSites s
            ON s.SiteId = us.SiteId
        ) ranked
        WHERE rn = 1
      )
      SELECT
        u.Id,
        u.UserName,
        u.Email,
        u.PhoneNumber,
        u.LockoutEnd,
        ups.SiteId,
        ups.SiteCode,
        ups.SiteName,
        ura.Roles
      FROM dbo.AspNetUsers u
      LEFT JOIN UserRolesAgg ura
        ON ura.UserIdKey = CAST(u.Id AS NVARCHAR(450))
      LEFT JOIN UserPrimarySite ups
        ON ups.UserIdKey = CAST(u.Id AS NVARCHAR(450))
      ${whereSql}
      ORDER BY u.UserName ASC, u.Email ASC
    `);

    res.json(result.recordset || []);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/roles', async (req, res) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT
        Id,
        Name,
        NormalizedName
      FROM dbo.AspNetRoles
      ORDER BY Name ASC
    `);

    res.json(result.recordset || []);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/sites', async (req, res) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT
        SiteId,
        Code,
        Name,
        ManagerUserId,
        IsActive,
        CreatedAt,
        UpdatedAt
      FROM dbo.CargoHubSites
      ORDER BY Name ASC, SiteId ASC
    `);

    res.json(result.recordset || []);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/site-brandings', async (req, res) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT
        SiteId,
        Code,
        Name,
        ManagerUserId,
        IsActive,
        CreatedAt,
        UpdatedAt,
        CAST(NULL AS NVARCHAR(MAX)) AS LogoUrl,
        CAST(NULL AS NVARCHAR(20)) AS PrimaryColor,
        CAST(NULL AS NVARCHAR(20)) AS SecondaryColor
      FROM dbo.CargoHubSites
      ORDER BY Name ASC, SiteId ASC
    `);

    res.json(result.recordset || []);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

function isValidHexColor(value) {
  return typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value.trim());
}

function isValidLogoUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

router.put('/site-brandings/:siteId', async (req, res) => {
  try {
    const siteId = Number(req.params.siteId);
    if (!Number.isInteger(siteId) || siteId <= 0) {
      return res.status(400).json({ message: 'Identifiant de site invalide.' });
    }

    const body = req.body || {};
    const rawLogo = body.LogoUrl ?? body.logoUrl ?? null;
    const rawPrimary = body.PrimaryColor ?? body.primaryColor ?? null;
    const rawSecondary = body.SecondaryColor ?? body.secondaryColor ?? null;

    const logoUrl = rawLogo === null || rawLogo === '' ? null : String(rawLogo).trim();
    const primaryColor =
      rawPrimary === null || rawPrimary === '' ? null : String(rawPrimary).trim();
    const secondaryColor =
      rawSecondary === null || rawSecondary === '' ? null : String(rawSecondary).trim();

    if (logoUrl !== null && !isValidLogoUrl(logoUrl)) {
      return res.status(400).json({
        message: 'LogoUrl invalide (URL http/https, chemin relatif / ou image base64 attendu).'
      });
    }

    if (primaryColor !== null && !isValidHexColor(primaryColor)) {
      return res.status(400).json({
        message: 'PrimaryColor invalide (format #RRGGBB attendu).'
      });
    }

    if (secondaryColor !== null && !isValidHexColor(secondaryColor)) {
      return res.status(400).json({
        message: 'SecondaryColor invalide (format #RRGGBB attendu).'
      });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input('SiteId', sql.Int, siteId)
      .query(`
        UPDATE dbo.CargoHubSites
        SET UpdatedAt = SYSUTCDATETIME()
        OUTPUT
          INSERTED.SiteId,
          INSERTED.Code,
          INSERTED.Name,
          INSERTED.ManagerUserId,
          INSERTED.IsActive,
          INSERTED.CreatedAt,
          INSERTED.UpdatedAt
        WHERE SiteId = @SiteId
      `);

    if (!result.recordset || result.recordset.length === 0) {
      return res.status(404).json({ message: 'Site introuvable.' });
    }

    return res.json({
      ...result.recordset[0],
      LogoUrl: logoUrl,
      PrimaryColor: primaryColor,
      SecondaryColor: secondaryColor,
      persistedBranding: false
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/settings', async (req, res) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT
        SiteId,
        Code,
        Name,
        ManagerUserId,
        IsActive,
        CreatedAt,
        UpdatedAt
      FROM dbo.CargoHubSites
      ORDER BY Name ASC, SiteId ASC
    `);

    const sites = result.recordset || [];

    res.json({
      defaultSiteId: sites.find((s) => s.IsActive)?.SiteId ?? sites[0]?.SiteId ?? null,
      allowMultiSiteContext: true,
      maxUploadSizeMb: 5,
      sites
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/sites/:siteId/branding', async (req, res) => {
  try {
    const siteId = Number(req.params.siteId);
    if (!Number.isInteger(siteId) || siteId <= 0) {
      return res.status(400).json({ message: 'Identifiant de site invalide.' });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input('SiteId', sql.Int, siteId)
      .query(`
        SELECT
          SiteId,
          Code,
          Name,
          ManagerUserId,
          IsActive,
          CreatedAt,
          UpdatedAt,
          CAST(NULL AS NVARCHAR(MAX)) AS LogoUrl,
          CAST(NULL AS NVARCHAR(20)) AS PrimaryColor,
          CAST(NULL AS NVARCHAR(20)) AS SecondaryColor
        FROM dbo.CargoHubSites
        WHERE SiteId = @SiteId
      `);

    if (!result.recordset || result.recordset.length === 0) {
      return res.status(404).json({ message: 'Site introuvable.' });
    }

    return res.json(result.recordset[0]);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.put('/sites/:siteId/branding', async (req, res) => {
  try {
    const siteId = Number(req.params.siteId);
    if (!Number.isInteger(siteId) || siteId <= 0) {
      return res.status(400).json({ message: 'Identifiant de site invalide.' });
    }

    const body = req.body || {};
    const rawLogo = body.logoUrl ?? body.LogoUrl ?? null;
    const rawPrimary = body.primaryColor ?? body.PrimaryColor ?? null;
    const rawSecondary = body.secondaryColor ?? body.SecondaryColor ?? null;
    const appTitle = body.appTitle ?? body.AppTitle ?? null;
    const freightSubtitle = body.freightSubtitle ?? body.FreightSubtitle ?? null;

    const logoUrl = rawLogo === null || rawLogo === '' ? null : String(rawLogo).trim();
    const primaryColor =
      rawPrimary === null || rawPrimary === '' ? null : String(rawPrimary).trim();
    const secondaryColor =
      rawSecondary === null || rawSecondary === '' ? null : String(rawSecondary).trim();

    if (logoUrl !== null && !isValidLogoUrl(logoUrl)) {
      return res.status(400).json({
        message: 'LogoUrl invalide (URL http/https, chemin relatif / ou image base64 attendu).'
      });
    }

    if (primaryColor !== null && !isValidHexColor(primaryColor)) {
      return res.status(400).json({
        message: 'PrimaryColor invalide (format #RRGGBB attendu).'
      });
    }

    if (secondaryColor !== null && !isValidHexColor(secondaryColor)) {
      return res.status(400).json({
        message: 'SecondaryColor invalide (format #RRGGBB attendu).'
      });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input('SiteId', sql.Int, siteId)
      .query(`
        UPDATE dbo.CargoHubSites
        SET UpdatedAt = SYSUTCDATETIME()
        OUTPUT
          INSERTED.SiteId,
          INSERTED.Code,
          INSERTED.Name,
          INSERTED.ManagerUserId,
          INSERTED.IsActive,
          INSERTED.CreatedAt,
          INSERTED.UpdatedAt
        WHERE SiteId = @SiteId
      `);

    if (!result.recordset || result.recordset.length === 0) {
      return res.status(404).json({ message: 'Site introuvable.' });
    }

    return res.json({
      ...result.recordset[0],
      appTitle,
      freightSubtitle,
      LogoUrl: logoUrl,
      logoUrl,
      PrimaryColor: primaryColor,
      SecondaryColor: secondaryColor,
      persistedBranding: false
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});
module.exports = router;