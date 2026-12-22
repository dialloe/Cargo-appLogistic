const express = require('express');
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const router = express.Router();
const { sql, getPool } = require('../config/db');
const { attachAuthContext, requireRoles } = require('../middleware/authz');

const LOGOS_DIR = path.resolve(__dirname, '../uploads/logos');
const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const MIME_TO_EXT = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/svg+xml': '.svg'
};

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
      WITH LatestSiteBranding AS (
        SELECT
          SiteId,
          UserId,
          AppTitle,
          FreightSubtitle,
          LogoUrl,
          UpdatedAt,
          ROW_NUMBER() OVER (
            PARTITION BY SiteId
            ORDER BY UpdatedAt DESC
          ) AS rn
        FROM dbo.CargoHubAdminBrandings
        WHERE SiteId IS NOT NULL
      )
      SELECT
        s.SiteId,
        s.Code,
        s.Name,
        s.ManagerUserId,
        s.IsActive,
        s.CreatedAt,
        s.UpdatedAt,
        b.UserId AS BrandingUserId,
        b.AppTitle,
        b.FreightSubtitle,
        b.LogoUrl,
        b.UpdatedAt AS BrandingUpdatedAt
      FROM dbo.CargoHubSites s
      LEFT JOIN LatestSiteBranding b
        ON b.SiteId = s.SiteId AND b.rn = 1
      ORDER BY s.Name ASC, s.SiteId ASC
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

async function deleteManagedLogoIfNeeded(logoUrl, nextLogoUrl = '') {
  if (!logoUrl || typeof logoUrl !== 'string') return;
  const trimmed = logoUrl.trim();
  if (!trimmed.startsWith('/uploads/logos/')) return;
  if (nextLogoUrl && trimmed === nextLogoUrl.trim()) return;

  const fileName = path.basename(trimmed);
  const fullPath = path.resolve(LOGOS_DIR, fileName);
  if (!fullPath.startsWith(LOGOS_DIR + path.sep)) return;

  try {
    await fsp.unlink(fullPath);
  } catch {
    // Ignorer si le fichier est déjà absent
  }
}

async function saveLogoToDisk(logoInput, siteId, previousLogoUrl = '') {
  if (!logoInput) {
    await deleteManagedLogoIfNeeded(previousLogoUrl, '');
    return null;
  }

  const trimmed = String(logoInput).trim();
  if (!trimmed) {
    await deleteManagedLogoIfNeeded(previousLogoUrl, '');
    return null;
  }

  if (!/^data:image\//i.test(trimmed)) {
    await deleteManagedLogoIfNeeded(previousLogoUrl, trimmed);
    return trimmed;
  }

  const match = trimmed.match(
    /^data:(image\/(?:png|jpeg|jpg|webp|svg\+xml));base64,(.+)$/i
  );
  if (!match) {
    const err = new Error('Format de logo base64 invalide (PNG, JPG, WebP ou SVG).');
    err.status = 400;
    throw err;
  }

  const mime = match[1].toLowerCase();
  const ext = MIME_TO_EXT[mime];
  if (!ext) {
    const err = new Error('Type MIME de logo non autorisé.');
    err.status = 400;
    throw err;
  }

  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length || buffer.length > MAX_LOGO_BYTES) {
    const err = new Error('Le logo dépasse la taille maximale autorisée (2 Mo).');
    err.status = 400;
    throw err;
  }

  fs.mkdirSync(LOGOS_DIR, { recursive: true });
  const fileName = `site-${siteId}-${Date.now()}${ext}`;
  const fullPath = path.join(LOGOS_DIR, fileName);
  await fsp.writeFile(fullPath, buffer);

  const nextUrl = `/uploads/logos/${fileName}`;
  await deleteManagedLogoIfNeeded(previousLogoUrl, nextUrl);

  return nextUrl;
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
    return res.status(err.status || 500).json({ message: err.message });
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
        SELECT TOP 1
          s.SiteId,
          s.Code,
          s.Name,
          s.ManagerUserId,
          s.IsActive,
          s.CreatedAt,
          s.UpdatedAt,
          b.AppTitle,
          b.FreightSubtitle,
          b.LogoUrl,
          CAST(NULL AS NVARCHAR(20)) AS PrimaryColor,
          CAST(NULL AS NVARCHAR(20)) AS SecondaryColor
        FROM dbo.CargoHubSites s
        LEFT JOIN dbo.CargoHubAdminBrandings b
          ON b.SiteId = s.SiteId
        WHERE s.SiteId = @SiteId
        ORDER BY b.UpdatedAt DESC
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
    const appTitle =
      String(body.appTitle ?? body.AppTitle ?? 'Cargo Hub').trim() || 'Cargo Hub';
    const freightSubtitle = String(
      body.freightSubtitle ?? body.FreightSubtitle ?? ''
    ).trim();

    const logoInput =
      rawLogo === null || rawLogo === '' ? null : String(rawLogo).trim();
    if (logoInput !== null && !isValidLogoUrl(logoInput)) {
      return res.status(400).json({
        message:
          'LogoUrl invalide (URL http/https, chemin relatif / ou image base64 attendu).'
      });
    }

    const actorUserId = String(
      req.user?.id ?? req.user?.Id ?? req.auth?.userId ?? ''
    );

    const pool = await getPool();

    const siteCheck = await pool
      .request()
      .input('SiteId', sql.Int, siteId)
      .query(
        'SELECT SiteId, Code, Name FROM dbo.CargoHubSites WHERE SiteId = @SiteId'
      );

    if (!siteCheck.recordset || siteCheck.recordset.length === 0) {
      return res.status(404).json({ message: 'Site introuvable.' });
    }

    const existing = await pool
      .request()
      .input('SiteId', sql.Int, siteId)
      .query(`
        SELECT TOP 1 UserId, LogoUrl
        FROM dbo.CargoHubAdminBrandings
        WHERE SiteId = @SiteId
        ORDER BY UpdatedAt DESC
      `);

    const previousLogoUrl = existing.recordset?.[0]?.LogoUrl || '';
    const savedLogoUrl = await saveLogoToDisk(logoInput, siteId, previousLogoUrl);

    if (existing.recordset && existing.recordset.length > 0) {
      await pool
        .request()
        .input('SiteId', sql.Int, siteId)
        .input('UserId', sql.NVarChar(450), actorUserId || existing.recordset[0].UserId)
        .input('AppTitle', sql.NVarChar(150), appTitle)
        .input('FreightSubtitle', sql.NVarChar(250), freightSubtitle)
        .input('LogoUrl', sql.NVarChar(500), savedLogoUrl)
        .query(`
          UPDATE dbo.CargoHubAdminBrandings
          SET
            UserId = @UserId,
            AppTitle = @AppTitle,
            FreightSubtitle = @FreightSubtitle,
            LogoUrl = @LogoUrl,
            UpdatedAt = SYSUTCDATETIME()
          WHERE SiteId = @SiteId
        `);
    } else {
      await pool
        .request()
        .input('SiteId', sql.Int, siteId)
        .input('UserId', sql.NVarChar(450), actorUserId)
        .input('AppTitle', sql.NVarChar(150), appTitle)
        .input('FreightSubtitle', sql.NVarChar(250), freightSubtitle)
        .input('LogoUrl', sql.NVarChar(500), savedLogoUrl)
        .query(`
          INSERT INTO dbo.CargoHubAdminBrandings
            (UserId, SiteId, AppTitle, FreightSubtitle, LogoUrl, UpdatedAt)
          VALUES
            (@UserId, @SiteId, @AppTitle, @FreightSubtitle, @LogoUrl, SYSUTCDATETIME())
        `);
    }

    await pool
      .request()
      .input('SiteId', sql.Int, siteId)
      .query(
        'UPDATE dbo.CargoHubSites SET UpdatedAt = SYSUTCDATETIME() WHERE SiteId = @SiteId'
      );

    return res.json({
      SiteId: siteId,
      siteId,
      Code: siteCheck.recordset[0].Code,
      Name: siteCheck.recordset[0].Name,
      AppTitle: appTitle,
      appTitle,
      FreightSubtitle: freightSubtitle,
      freightSubtitle,
      LogoUrl: savedLogoUrl,
      logoUrl: savedLogoUrl,
      persistedBranding: true
    });
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }
});

module.exports = router;