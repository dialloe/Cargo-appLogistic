const express = require('express');
const router = express.Router();
const { sql, getPool } = require('../config/db');
const { attachAuthContext, requireRoles } = require('../middleware/authz');

router.use(attachAuthContext);
router.use(requireRoles('Admin', 'Manager', 'Warehouse'));

function parsePositiveInt(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

router.get('/users', async (req, res) => {
  try {
    const auth = req.auth || {};
    const requestedSiteId =
      parsePositiveInt(req.query?.siteId) ?? parsePositiveInt(req.headers['x-site-id']);

    const targetSiteId = auth.isAdmin
      ? (requestedSiteId ?? auth.siteId)
      : auth.siteId;

    if (!targetSiteId && !auth.isAdmin) {
      return res.status(403).json({
        message: 'Aucun site actif rattaché à votre compte.'
      });
    }

    const pool = await getPool();
    const request = pool.request();

    let whereSql = '';
    if (targetSiteId) {
      request.input('SiteId', sql.Int, targetSiteId);
      whereSql = `WHERE us.SiteId = @SiteId`;
    }

    const result = await request.query(`
      SELECT
        u.Id,
        u.UserName,
        u.Email,
        u.PhoneNumber,
        us.SiteId,
        s.Code AS SiteCode,
        s.Name AS SiteName,
        STRING_AGG(r.Name, ', ') AS Roles
      FROM dbo.CargoHubUserSites us
      INNER JOIN dbo.CargoHubSites s ON s.SiteId = us.SiteId
      INNER JOIN dbo.AspNetUsers u ON u.Id = us.UserId
      LEFT JOIN dbo.AspNetUserRoles ur ON ur.UserId = u.Id
      LEFT JOIN dbo.AspNetRoles r ON r.Id = ur.RoleId
      ${whereSql}
      GROUP BY
        u.Id,
        u.UserName,
        u.Email,
        u.PhoneNumber,
        us.SiteId,
        s.Code,
        s.Name
      ORDER BY u.UserName ASC, u.Email ASC
    `);

    res.json(result.recordset || []);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;