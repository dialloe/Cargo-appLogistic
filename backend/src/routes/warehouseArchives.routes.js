const { sql } = require('../config/db');
const { createCrudRouter } = require('./crudFactory');

module.exports = createCrudRouter({
  tableName: 'WarehouseArchive',
  idColumn: 'WarehouseArchiveId',
  requiredFields: ['Name'],
  columns: [
    { name: 'Name', sqlType: sql.NVarChar(255) },
    { name: 'Code', sqlType: sql.NVarChar(100) },
    { name: 'ArchiveDate', sqlType: sql.DateTime2 },
    { name: 'Notes', sqlType: sql.NVarChar(sql.MAX) }
  ]
});
