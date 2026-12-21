const express = require('express');
const { getPool } = require('../config/db');

function createCrudRouter({
  tableName,
  idColumn = 'Id',
  columns = [],
  requiredFields = []
}) {
  const router = express.Router();
  const quotedTable = `dbo.[${tableName}]`;
  const quotedId = `[${idColumn}]`;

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

  router.get('/', async (req, res) => {
    try {
      const pool = await getPool();
      const result = await pool
        .request()
        .query(`SELECT * FROM ${quotedTable} ORDER BY ${quotedId} DESC`);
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
      const result = await pool
        .request()
        .input('id', id)
        .query(`SELECT * FROM ${quotedTable} WHERE ${quotedId} = @id`);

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

      if (activeCols.length === 0) {
        return res.status(400).json({ message: 'Aucune donnée fournie' });
      }

      const colList = activeCols.map((c) => `[${c.name}]`).join(', ');
      const paramList = activeCols.map((c) => `@${c.name}`).join(', ');

      const pool = await getPool();
      const reqSql = pool.request();
      for (const c of activeCols) {
        reqSql.input(c.name, c.sqlType, payload[c.name]);
      }

      const result = await reqSql.query(`
        INSERT INTO ${quotedTable} (${colList})
        OUTPUT INSERTED.*
        VALUES (${paramList})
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
      const reqSql = pool.request().input('id', id);
      for (const c of updatableCols) {
        reqSql.input(c.name, c.sqlType, payload[c.name]);
      }

      const result = await reqSql.query(`
        UPDATE ${quotedTable}
        SET ${setClause}
        OUTPUT INSERTED.*
        WHERE ${quotedId} = @id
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
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'Identifiant invalide' });
      }

      const pool = await getPool();
      const result = await pool
        .request()
        .input('id', id)
        .query(
          `DELETE FROM ${quotedTable} OUTPUT DELETED.* WHERE ${quotedId} = @id`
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
