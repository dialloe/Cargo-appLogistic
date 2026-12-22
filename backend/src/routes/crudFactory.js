// const express = require('express');
// const { getPool } = require('../config/db');

// function createCrudRouter({
//   tableName,
//   idColumn = 'Id',
//   columns = [],
//   requiredFields = []
// }) {
//   const router = express.Router();
//   const quotedTable = `dbo.[${tableName}]`;
//   const quotedId = `[${idColumn}]`;

//   const sanitizePayload = (body = {}) => {
//     const clean = {};
//     for (const col of columns) {
//       if (Object.prototype.hasOwnProperty.call(body, col.name)) {
//         const val = body[col.name];
//         clean[col.name] = val === '' || val === undefined ? null : val;
//       }
//     }
//     return clean;
//   };

//   router.get('/', async (req, res) => {
//     try {
//       const pool = await getPool();
//       const result = await pool
//         .request()
//         .query(`SELECT * FROM ${quotedTable} ORDER BY ${quotedId} DESC`);
//       res.json(result.recordset);
//     } catch (err) {
//       res.status(500).json({ error: err.message });
//     }
//   });

//   router.get('/:id', async (req, res) => {
//     try {
//       const id = Number(req.params.id);
//       if (!Number.isInteger(id) || id <= 0) {
//         return res.status(400).json({ message: 'Identifiant invalide' });
//       }

//       const pool = await getPool();
//       const result = await pool
//         .request()
//         .input('id', id)
//         .query(`SELECT * FROM ${quotedTable} WHERE ${quotedId} = @id`);

//       if (result.recordset.length === 0) {
//         return res.status(404).json({ message: 'Enregistrement introuvable' });
//       }
//       res.json(result.recordset[0]);
//     } catch (err) {
//       res.status(500).json({ error: err.message });
//     }
//   });

//   router.post('/', async (req, res) => {
//     try {
//       const payload = sanitizePayload(req.body);

//       for (const field of requiredFields) {
//         const val = payload[field];
//         if (val === null || val === undefined || String(val).trim() === '') {
//           return res
//             .status(400)
//             .json({ message: `Le champ ${field} est obligatoire` });
//         }
//       }

//       const activeCols = columns.filter(
//         (c) => payload[c.name] !== null && payload[c.name] !== undefined
//       );

//       if (activeCols.length === 0) {
//         return res.status(400).json({ message: 'Aucune donnée fournie' });
//       }

//       const colList = activeCols.map((c) => `[${c.name}]`).join(', ');
//       const paramList = activeCols.map((c) => `@${c.name}`).join(', ');

//       const pool = await getPool();
//       const reqSql = pool.request();
//       for (const c of activeCols) {
//         reqSql.input(c.name, c.sqlType, payload[c.name]);
//       }

//       const result = await reqSql.query(`
//         INSERT INTO ${quotedTable} (${colList})
//         OUTPUT INSERTED.*
//         VALUES (${paramList})
//       `);

//       res.status(201).json(result.recordset[0]);
//     } catch (err) {
//       res.status(500).json({ error: err.message });
//     }
//   });

//   router.put('/:id', async (req, res) => {
//     try {
//       const id = Number(req.params.id);
//       if (!Number.isInteger(id) || id <= 0) {
//         return res.status(400).json({ message: 'Identifiant invalide' });
//       }

//       const payload = sanitizePayload(req.body);

//       for (const field of requiredFields) {
//         const val = payload[field];
//         if (val === null || val === undefined || String(val).trim() === '') {
//           return res
//             .status(400)
//             .json({ message: `Le champ ${field} est obligatoire` });
//         }
//       }

//       const updatableCols = columns.filter((c) =>
//         Object.prototype.hasOwnProperty.call(req.body, c.name)
//       );

//       if (updatableCols.length === 0) {
//         return res
//           .status(400)
//           .json({ message: 'Aucun champ à mettre à jour' });
//       }

//       const setClause = updatableCols
//         .map((c) => `[${c.name}] = @${c.name}`)
//         .join(', ');

//       const pool = await getPool();
//       const reqSql = pool.request().input('id', id);
//       for (const c of updatableCols) {
//         reqSql.input(c.name, c.sqlType, payload[c.name]);
//       }

//       const result = await reqSql.query(`
//         UPDATE ${quotedTable}
//         SET ${setClause}
//         OUTPUT INSERTED.*
//         WHERE ${quotedId} = @id
//       `);

//       if (result.recordset.length === 0) {
//         return res.status(404).json({ message: 'Enregistrement introuvable' });
//       }
//       res.json(result.recordset[0]);
//     } catch (err) {
//       res.status(500).json({ error: err.message });
//     }
//   });

//   router.delete('/:id', async (req, res) => {
//     try {
//       const id = Number(req.params.id);
//       if (!Number.isInteger(id) || id <= 0) {
//         return res.status(400).json({ message: 'Identifiant invalide' });
//       }

//       const pool = await getPool();
//       const result = await pool
//         .request()
//         .input('id', id)
//         .query(
//           `DELETE FROM ${quotedTable} OUTPUT DELETED.* WHERE ${quotedId} = @id`
//         );

//       if (result.recordset.length === 0) {
//         return res.status(404).json({ message: 'Enregistrement introuvable' });
//       }
//       res.json({ deleted: true, item: result.recordset[0] });
//     } catch (err) {
//       res.status(500).json({ error: err.message });
//     }
//   });

//   return router;
// }

// module.exports = { createCrudRouter };

const express = require('express');
const { getPool, sql } = require('../config/db');

let authz = null;
try {
  authz = require('../middleware/authz');
} catch {
  authz = null;
}

const siteColumnCache = new Map();

async function tableHasSiteColumn(pool, tableName, siteColumn) {
  const cacheKey = `${String(tableName).toLowerCase()}::${String(siteColumn).toLowerCase()}`;
  if (siteColumnCache.has(cacheKey)) {
    return siteColumnCache.get(cacheKey);
  }

  try {
    const res = await pool
      .request()
      .input('TableName', sql.NVarChar(128), tableName)
      .input('ColumnName', sql.NVarChar(128), siteColumn)
      .query(`
        SELECT TOP 1 1 AS FoundCol
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = 'dbo'
          AND TABLE_NAME = @TableName
          AND COLUMN_NAME = @ColumnName
      `);
    const exists = Boolean(res.recordset && res.recordset.length > 0);
    siteColumnCache.set(cacheKey, exists);
    return exists;
  } catch {
    return false;
  }
}

function normalizeRoles(auth) {
  const raw = auth?.roles ?? auth?.Roles ?? auth?.role ?? auth?.Role ?? [];
  if (Array.isArray(raw)) {
    return raw.map((r) => String(r).trim().toLowerCase()).filter(Boolean);
  }
  return raw ? [String(raw).trim().toLowerCase()].filter(Boolean) : [];
}

function resolveAuthContext(req) {
  const auth = req.auth || req.user || {};
  const roles = normalizeRoles(auth);
  const isAdmin = Boolean(auth.isAdmin) || roles.includes('admin');
  const siteIdRaw = auth.siteId ?? auth.SiteId ?? null;
  const siteId =
    siteIdRaw === null || siteIdRaw === undefined || siteIdRaw === ''
      ? null
      : Number(siteIdRaw);

  return {
    userId: auth.userId ?? auth.sub ?? null,
    roles,
    isAdmin,
    siteId: Number.isInteger(siteId) && siteId > 0 ? siteId : null
  };
}

function isWarehouseOnly(roles, isAdmin) {
  return !isAdmin && roles.includes('warehouse');
}

function createCrudRouter({
  tableName,
  idColumn = 'Id',
  columns = [],
  requiredFields = [],
  siteColumn = 'SiteId',
  siteScoped = true,
  allowAdminAllSites = true,
  blockWarehouseDelete = true
}) {
  const router = express.Router();
  const quotedTable = `dbo.[${tableName}]`;
  const quotedId = `[${idColumn}]`;
  const quotedSiteCol = `[${siteColumn}]`;

  // Attache req.auth si le middleware authz est présent
  if (typeof authz?.attachAuthContext === 'function') {
    router.use(async (req, res, next) => {
      if (req.auth) return next();
      return authz.attachAuthContext(req, res, next);
    });
  }

  const sanitizePayload = (body = {}) => {
    const clean = {};
    for (const col of columns) {
      if (Object.prototype.hasOwnProperty.call(body, col.name)) {
        const val = body[col.name];
        clean[col.name] = val === '' || val === undefined ? null : val;
      }
    }
    return clean;
  };

  const buildSiteFilter = async (pool, req, requestSql, aliasPrefix = '') => {
    if (!siteScoped) return '';
    const hasSiteCol = await tableHasSiteColumn(pool, tableName, siteColumn);
    if (!hasSiteCol) return '';

    const ctx = resolveAuthContext(req);
    const colRef = aliasPrefix ? `${aliasPrefix}.${quotedSiteCol}` : quotedSiteCol;

    if (ctx.isAdmin && allowAdminAllSites) {
      const requestedSiteId = req.query?.siteId;
      if (
        requestedSiteId !== undefined &&
        requestedSiteId !== null &&
        String(requestedSiteId).trim() !== ''
      ) {
        const parsed = Number(requestedSiteId);
        if (!Number.isInteger(parsed) || parsed <= 0) {
          return { invalid: true };
        }
        requestSql.input('filterSiteId', sql.Int, parsed);
        return { clause: `${colRef} = @filterSiteId` };
      }
      return { clause: '' };
    }

    if (!ctx.siteId) {
      return { clause: '1 = 0' };
    }

    requestSql.input('authSiteId', sql.Int, ctx.siteId);
    return { clause: `${colRef} = @authSiteId` };
  };

  router.get('/', async (req, res) => {
    try {
      const pool = await getPool();
      const reqSql = pool.request();
      const siteFilter = await buildSiteFilter(pool, req, reqSql);

      if (siteFilter?.invalid) {
        return res.status(400).json({ message: 'Paramètre siteId invalide' });
      }

      const whereSql = siteFilter?.clause ? `WHERE ${siteFilter.clause}` : '';
      const result = await reqSql.query(
        `SELECT * FROM ${quotedTable} ${whereSql} ORDER BY ${quotedId} DESC`
      );
      res.json(result.recordset);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.get('/:id', async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'Identifiant invalide' });
      }

      const pool = await getPool();
      const reqSql = pool.request().input('id', sql.Int, id);
      const siteFilter = await buildSiteFilter(pool, req, reqSql);

      if (siteFilter?.invalid) {
        return res.status(400).json({ message: 'Paramètre siteId invalide' });
      }

      const whereParts = [`${quotedId} = @id`];
      if (siteFilter?.clause) whereParts.push(siteFilter.clause);

      const result = await reqSql.query(
        `SELECT * FROM ${quotedTable} WHERE ${whereParts.join(' AND ')}`
      );

      if (result.recordset.length === 0) {
        return res.status(404).json({ message: 'Enregistrement introuvable' });
      }
      res.json(result.recordset[0]);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/', async (req, res) => {
    try {
      const payload = sanitizePayload(req.body);

      for (const field of requiredFields) {
        const val = payload[field];
        if (val === null || val === undefined || String(val).trim() === '') {
          return res
            .status(400)
            .json({ message: `Le champ ${field} est obligatoire` });
        }
      }

      const activeCols = columns.filter(
        (c) => payload[c.name] !== null && payload[c.name] !== undefined
      );

      const pool = await getPool();
      const ctx = resolveAuthContext(req);
      const hasSiteCol =
        siteScoped && (await tableHasSiteColumn(pool, tableName, siteColumn));

      let assignedSiteId = null;
      if (hasSiteCol) {
        const bodySiteRaw = req.body?.[siteColumn] ?? req.body?.siteId ?? null;
        if (ctx.isAdmin && allowAdminAllSites) {
          if (
            bodySiteRaw !== null &&
            bodySiteRaw !== undefined &&
            String(bodySiteRaw).trim() !== ''
          ) {
            const parsed = Number(bodySiteRaw);
            if (!Number.isInteger(parsed) || parsed <= 0) {
              return res.status(400).json({ message: 'SiteId invalide' });
            }
            assignedSiteId = parsed;
          } else if (ctx.siteId) {
            assignedSiteId = ctx.siteId;
          }
        } else {
          if (!ctx.siteId) {
            return res.status(403).json({
              message: 'Aucun site rattaché à cet utilisateur'
            });
          }
          assignedSiteId = ctx.siteId;
        }
      }

      if (activeCols.length === 0 && assignedSiteId === null) {
        return res.status(400).json({ message: 'Aucune donnée fournie' });
      }

      const colNames = activeCols.map((c) => `[${c.name}]`);
      const paramNames = activeCols.map((c) => `@${c.name}`);

      const reqSql = pool.request();
      for (const c of activeCols) {
        reqSql.input(c.name, c.sqlType, payload[c.name]);
      }

      if (hasSiteCol && assignedSiteId !== null) {
        colNames.push(quotedSiteCol);
        paramNames.push('@assignedSiteId');
        reqSql.input('assignedSiteId', sql.Int, assignedSiteId);
      }

      const result = await reqSql.query(`
        INSERT INTO ${quotedTable} (${colNames.join(', ')})
        OUTPUT INSERTED.*
        VALUES (${paramNames.join(', ')})
      `);

      res.status(201).json(result.recordset[0]);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.put('/:id', async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'Identifiant invalide' });
      }

      const payload = sanitizePayload(req.body);

      for (const field of requiredFields) {
        const val = payload[field];
        if (val === null || val === undefined || String(val).trim() === '') {
          return res
            .status(400)
            .json({ message: `Le champ ${field} est obligatoire` });
        }
      }

      const updatableCols = columns.filter((c) =>
        Object.prototype.hasOwnProperty.call(req.body, c.name)
      );

      if (updatableCols.length === 0) {
        return res
          .status(400)
          .json({ message: 'Aucun champ à mettre à jour' });
      }

      const setClause = updatableCols
        .map((c) => `[${c.name}] = @${c.name}`)
        .join(', ');

      const pool = await getPool();
      const reqSql = pool.request().input('id', sql.Int, id);
      for (const c of updatableCols) {
        reqSql.input(c.name, c.sqlType, payload[c.name]);
      }

      const siteFilter = await buildSiteFilter(pool, req, reqSql);
      if (siteFilter?.invalid) {
        return res.status(400).json({ message: 'Paramètre siteId invalide' });
      }

      const whereParts = [`${quotedId} = @id`];
      if (siteFilter?.clause) whereParts.push(siteFilter.clause);

      const result = await reqSql.query(`
        UPDATE ${quotedTable}
        SET ${setClause}
        OUTPUT INSERTED.*
        WHERE ${whereParts.join(' AND ')}
      `);

      if (result.recordset.length === 0) {
        return res.status(404).json({ message: 'Enregistrement introuvable' });
      }
      res.json(result.recordset[0]);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.delete('/:id', async (req, res) => {
    try {
      const ctx = resolveAuthContext(req);
      if (blockWarehouseDelete && isWarehouseOnly(ctx.roles, ctx.isAdmin)) {
        return res.status(403).json({
          message:
            'Suppression interdite pour le rôle Warehouse.'
        });
      }

      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'Identifiant invalide' });
      }

      const pool = await getPool();
      const reqSql = pool.request().input('id', sql.Int, id);
      const siteFilter = await buildSiteFilter(pool, req, reqSql);

      if (siteFilter?.invalid) {
        return res.status(400).json({ message: 'Paramètre siteId invalide' });
      }

      const whereParts = [`${quotedId} = @id`];
      if (siteFilter?.clause) whereParts.push(siteFilter.clause);

      const result = await reqSql.query(
        `DELETE FROM ${quotedTable} OUTPUT DELETED.* WHERE ${whereParts.join(' AND ')}`
      );

      if (result.recordset.length === 0) {
        return res.status(404).json({ message: 'Enregistrement introuvable' });
      }
      res.json({ deleted: true, item: result.recordset[0] });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
}

module.exports = { createCrudRouter };