const { sql } = require('../config/db');
const { createCrudRouter } = require('./crudFactory');

module.exports = createCrudRouter({
  tableName: 'Warehouse',
  idColumn: 'WarehouseId',
  requiredFields: ['RECEIPTNUMBER', 'CUSTOMERNAME'],
  columns: [
    { name: 'RECEIPTNUMBER', sqlType: sql.NVarChar(100) },
    { name: 'DATERECEPTION', sqlType: sql.DateTime2 },
    { name: 'CUSTOMERNAME', sqlType: sql.NVarChar(255) },
    { name: 'CUSTOMERTEL', sqlType: sql.NVarChar(100) },
    { name: 'SUPPLIERTEL', sqlType: sql.NVarChar(100) },
    { name: 'DESCRIPTION', sqlType: sql.NVarChar(sql.MAX) },
    { name: 'QUANTITY', sqlType: sql.Decimal(18, 2) },
    { name: 'UNIT', sqlType: sql.NVarChar(50) },
    { name: 'LOCATION', sqlType: sql.NVarChar(255) },
    { name: 'TYPEPACKED', sqlType: sql.NVarChar(100) },
    { name: 'STATUS', sqlType: sql.NVarChar(50) },
    { name: 'DESTINATION', sqlType: sql.NVarChar(255) },
    { name: 'OBSERVATION', sqlType: sql.NVarChar(sql.MAX) }
  ]
});


// import express from 'express';
// // import sql from 'mssql';
// // import { getPool } from '../db/sqlPool.js'; // Adaptez le chemin vers votre helper mssql
// const { sql } = require('../config/db');
// const { createCrudRouter } = require('./crudFactory');

// const router = express.Router();

// const WAREHOUSE_FIELDS = [
//   'RECEIPTNUMBER',
//   'DATERECEPTION',
//   'CUSTOMERNAME',
//   'CUSTOMERTEL',
//   'SUPPLIERTEL',
//   'DESCRIPTION',
//   'QUANTITY',
//   'UNIT',
//   'LOCATION',
//   'TYPEPACKED',
//   'STATUS',
//   'OBSERVATION',
//   'Destination'
// ];

// const normalizeWarehousePayload = (body = {}) => {
//   const clean = {};
//   for (const field of WAREHOUSE_FIELDS) {
//     if (Object.prototype.hasOwnProperty.call(body, field)) {
//       const val = body[field];
//       if (val === undefined || val === null) {
//         clean[field] = null;
//       } else if (typeof val === 'string') {
//         const trimmed = val.trim();
//         clean[field] = trimmed === '' ? null : trimmed;
//       } else {
//         clean[field] = val;
//       }
//     }
//   }
//   return clean;
// };

// const parsePositiveInt = (value) => {
//   const parsed = Number(value);
//   return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
// };

// const parseOptionalDate = (value) => {
//   if (!value) return null;
//   const date = new Date(value);
//   return Number.isNaN(date.getTime()) ? null : date;
// };

// const parseOptionalDecimal = (value) => {
//   if (value === null || value === undefined || value === '') return null;
//   const num = Number(value);
//   return Number.isFinite(num) ? num : null;
// };

// // GET /api/warehouses
// router.get('/', async (req, res, next) => {
//   try {
//     const pool = await getPool();
//     const destinationFilter =
//       typeof req.query.destination === 'string' && req.query.destination.trim()
//         ? req.query.destination.trim()
//         : null;

//     const request = pool.request();
//     let whereSql = '';

//     if (destinationFilter) {
//       request.input('Destination', sql.NVarChar(150), `%${destinationFilter}%`);
//       whereSql = 'WHERE Destination LIKE @Destination';
//     }

//     const result = await request.query(`
//       SELECT
//         WarehouseId,
//         RECEIPTNUMBER,
//         DATERECEPTION,
//         CUSTOMERNAME,
//         CUSTOMERTEL,
//         SUPPLIERTEL,
//         DESCRIPTION,
//         QUANTITY,
//         UNIT,
//         LOCATION,
//         TYPEPACKED,
//         STATUS,
//         OBSERVATION,
//         Destination
//       FROM dbo.Warehouse
//       ${whereSql}
//       ORDER BY DATERECEPTION DESC, WarehouseId DESC
//     `);

//     res.json(result.recordset);
//   } catch (err) {
//     next(err);
//   }
// });

// // GET /api/warehouses/:id
// router.get('/:id', async (req, res, next) => {
//   try {
//     const id = parsePositiveInt(req.params.id);
//     if (!id) {
//       return res.status(400).json({ message: 'Invalid WarehouseId' });
//     }

//     const pool = await getPool();
//     const result = await pool
//       .request()
//       .input('WarehouseId', sql.Int, id)
//       .query(`
//         SELECT
//           WarehouseId,
//           RECEIPTNUMBER,
//           DATERECEPTION,
//           CUSTOMERNAME,
//           CUSTOMERTEL,
//           SUPPLIERTEL,
//           DESCRIPTION,
//           QUANTITY,
//           UNIT,
//           LOCATION,
//           TYPEPACKED,
//           STATUS,
//           OBSERVATION,
//           Destination
//         FROM dbo.Warehouse
//         WHERE WarehouseId = @WarehouseId
//       `);

//     if (!result.recordset.length) {
//       return res.status(404).json({ message: 'Record not found' });
//     }

//     res.json(result.recordset[0]);
//   } catch (err) {
//     next(err);
//   }
// });

// // POST /api/warehouses
// router.post('/', async (req, res, next) => {
//   try {
//     const data = normalizeWarehousePayload(req.body);
//     const pool = await getPool();

//     const result = await pool
//       .request()
//       .input('RECEIPTNUMBER', sql.NVarChar(150), data.RECEIPTNUMBER ?? null)
//       .input('DATERECEPTION', sql.DateTime2, parseOptionalDate(data.DATERECEPTION))
//       .input('CUSTOMERNAME', sql.NVarChar(255), data.CUSTOMERNAME ?? null)
//       .input('CUSTOMERTEL', sql.NVarChar(100), data.CUSTOMERTEL ?? null)
//       .input('SUPPLIERTEL', sql.NVarChar(100), data.SUPPLIERTEL ?? null)
//       .input('DESCRIPTION', sql.NVarChar(sql.MAX), data.DESCRIPTION ?? null)
//       .input('QUANTITY', sql.Decimal(18, 2), parseOptionalDecimal(data.QUANTITY))
//       .input('UNIT', sql.NVarChar(50), data.UNIT ?? null)
//       .input('LOCATION', sql.NVarChar(150), data.LOCATION ?? null)
//       .input('TYPEPACKED', sql.NVarChar(100), data.TYPEPACKED ?? null)
//       .input('STATUS', sql.NVarChar(100), data.STATUS ?? null)
//       .input('OBSERVATION', sql.NVarChar(sql.MAX), data.OBSERVATION ?? null)
//       .input('Destination', sql.NVarChar(150), data.Destination ?? null)
//       .query(`
//         INSERT INTO dbo.Warehouse (
//           RECEIPTNUMBER,
//           DATERECEPTION,
//           CUSTOMERNAME,
//           CUSTOMERTEL,
//           SUPPLIERTEL,
//           DESCRIPTION,
//           QUANTITY,
//           UNIT,
//           LOCATION,
//           TYPEPACKED,
//           STATUS,
//           OBSERVATION,
//           Destination
//         )
//         OUTPUT INSERTED.*
//         VALUES (
//           @RECEIPTNUMBER,
//           @DATERECEPTION,
//           @CUSTOMERNAME,
//           @CUSTOMERTEL,
//           @SUPPLIERTEL,
//           @DESCRIPTION,
//           @QUANTITY,
//           @UNIT,
//           @LOCATION,
//           @TYPEPACKED,
//           @STATUS,
//           @OBSERVATION,
//           @Destination
//         )
//       `);

//     res.status(201).json(result.recordset[0]);
//   } catch (err) {
//     next(err);
//   }
// });

// // PUT /api/warehouses/:id
// router.put('/:id', async (req, res, next) => {
//   try {
//     const id = parsePositiveInt(req.params.id);
//     if (!id) {
//       return res.status(400).json({ message: 'Invalid WarehouseId' });
//     }

//     const data = normalizeWarehousePayload(req.body);
//     const pool = await getPool();

//     const result = await pool
//       .request()
//       .input('WarehouseId', sql.Int, id)
//       .input('RECEIPTNUMBER', sql.NVarChar(150), data.RECEIPTNUMBER ?? null)
//       .input('DATERECEPTION', sql.DateTime2, parseOptionalDate(data.DATERECEPTION))
//       .input('CUSTOMERNAME', sql.NVarChar(255), data.CUSTOMERNAME ?? null)
//       .input('CUSTOMERTEL', sql.NVarChar(100), data.CUSTOMERTEL ?? null)
//       .input('SUPPLIERTEL', sql.NVarChar(100), data.SUPPLIERTEL ?? null)
//       .input('DESCRIPTION', sql.NVarChar(sql.MAX), data.DESCRIPTION ?? null)
//       .input('QUANTITY', sql.Decimal(18, 2), parseOptionalDecimal(data.QUANTITY))
//       .input('UNIT', sql.NVarChar(50), data.UNIT ?? null)
//       .input('LOCATION', sql.NVarChar(150), data.LOCATION ?? null)
//       .input('TYPEPACKED', sql.NVarChar(100), data.TYPEPACKED ?? null)
//       .input('STATUS', sql.NVarChar(100), data.STATUS ?? null)
//       .input('OBSERVATION', sql.NVarChar(sql.MAX), data.OBSERVATION ?? null)
//       .input('Destination', sql.NVarChar(150), data.Destination ?? null)
//       .query(`
//         UPDATE dbo.Warehouse
//         SET
//           RECEIPTNUMBER = @RECEIPTNUMBER,
//           DATERECEPTION = @DATERECEPTION,
//           CUSTOMERNAME = @CUSTOMERNAME,
//           CUSTOMERTEL = @CUSTOMERTEL,
//           SUPPLIERTEL = @SUPPLIERTEL,
//           DESCRIPTION = @DESCRIPTION,
//           QUANTITY = @QUANTITY,
//           UNIT = @UNIT,
//           LOCATION = @LOCATION,
//           TYPEPACKED = @TYPEPACKED,
//           STATUS = @STATUS,
//           OBSERVATION = @OBSERVATION,
//           Destination = @Destination
//         OUTPUT INSERTED.*
//         WHERE WarehouseId = @WarehouseId
//       `);

//     if (!result.recordset.length) {
//       return res.status(404).json({ message: 'Record not found' });
//     }

//     res.json(result.recordset[0]);
//   } catch (err) {
//     next(err);
//   }
// });

// // DELETE /api/warehouses/:id
// router.delete('/:id', async (req, res, next) => {
//   try {
//     const id = parsePositiveInt(req.params.id);
//     if (!id) {
//       return res.status(400).json({ message: 'Invalid WarehouseId' });
//     }

//     const pool = await getPool();
//     const result = await pool
//       .request()
//       .input('WarehouseId', sql.Int, id)
//       .query(`
//         DELETE FROM dbo.Warehouse
//         OUTPUT DELETED.WarehouseId
//         WHERE WarehouseId = @WarehouseId
//       `);

//     if (!result.recordset.length) {
//       return res.status(404).json({ message: 'Record not found' });
//     }

//     res.json({ deleted: true, WarehouseId: result.recordset[0].WarehouseId });
//   } catch (err) {
//     next(err);
//   }
// });

// export default router;