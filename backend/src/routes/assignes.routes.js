const { sql } = require('../config/db');
const { createCrudRouter } = require('./crudFactory');

module.exports = createCrudRouter({
  tableName: 'Assigne',
  idColumn: 'AssigneId',
  requiredFields: ['CodeNif', 'Identifier'],
  columns: [
    { name: 'Surname', sqlType: sql.NVarChar(sql.MAX) },
    { name: 'Firstname', sqlType: sql.NVarChar(sql.MAX) },
    { name: 'CodeNif', sqlType: sql.NVarChar(sql.MAX) },
    { name: 'Identifier', sqlType: sql.NVarChar(sql.MAX) },
    { name: 'Address', sqlType: sql.NVarChar(sql.MAX) },
    { name: 'Tel', sqlType: sql.NVarChar(sql.MAX) },
    { name: 'SecondaryTel', sqlType: sql.NVarChar(sql.MAX) }
  ]
});
