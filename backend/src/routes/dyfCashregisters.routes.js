const { sql } = require('../config/db');
const { createCrudRouter } = require('./crudFactory');

module.exports = createCrudRouter({
  tableName: 'dyfCashregister',
  idColumn: 'DyfCashregisterId',
  requiredFields: ['Label'],
  columns: [
    { name: 'Label', sqlType: sql.NVarChar(255) },
    { name: 'Balance', sqlType: sql.Decimal(18, 2) },
    { name: 'Currency', sqlType: sql.NVarChar(20) },
    { name: 'Status', sqlType: sql.NVarChar(50) }
  ]
});
