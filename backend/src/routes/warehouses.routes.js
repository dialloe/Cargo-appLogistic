const { sql } = require('../config/db');
const { createCrudRouter } = require('./crudFactory');

// module.exports = createCrudRouter({
//   tableName: 'Warehouse',
//   idColumn: 'WarehouseId',
//   requiredFields: ['Name'],
//   columns: [
//     { name: 'Name', sqlType: sql.NVarChar(255) },
//     { name: 'Code', sqlType: sql.NVarChar(100) },
//     { name: 'Location', sqlType: sql.NVarChar(255) },
//     { name: 'Status', sqlType: sql.NVarChar(50) }
//   ]
// });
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
    { name: 'OBSERVATION', sqlType: sql.NVarChar(sql.MAX) }
  ]
});