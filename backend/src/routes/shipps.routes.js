// const { sql } = require('../config/db');
// const { createCrudRouter } = require('./crudFactory');

// module.exports = createCrudRouter({
//   tableName: 'Shipp',
//   idColumn: 'ShippId',
//   requiredFields: ['RECEIPTNUMBER', 'CUSTOMERNAME'],
//   columns: [
//     { name: 'RECEIPTNUMBER', sqlType: sql.NVarChar(100) },
//     { name: 'CTNNUMBER', sqlType: sql.NVarChar(100) },
//     { name: 'QTE', sqlType: sql.Decimal(18, 2) },
//     { name: 'UNIT', sqlType: sql.NVarChar(50) },
//     { name: 'STATUS', sqlType: sql.NVarChar(50) },
//     { name: 'VALUE', sqlType: sql.Decimal(18, 2) },
//     { name: 'TYPEPACKED', sqlType: sql.NVarChar(100) },
//     { name: 'COMMENT', sqlType: sql.NVarChar(sql.MAX) },
//     { name: 'CUSTOMERNAME', sqlType: sql.NVarChar(255) },
//     { name: 'CUSTOMERTEL', sqlType: sql.NVarChar(100) },
//     { name: 'DESCRIPTION', sqlType: sql.NVarChar(sql.MAX) }
//   ]
// });


const { sql } = require('../config/db');
const { createCrudRouter } = require('./crudFactory');
const { attachAuthContext, requireRoles } = require('../middleware/authz');

const router = createCrudRouter({
  tableName: 'Shipp',
  idColumn: 'ShippId',
  siteColumn: 'SiteId',
  siteScoped: true,
  requiredFields: ['RECEIPTNUMBER', 'CUSTOMERNAME'],
  columns: [
    { name: 'RECEIPTNUMBER', sqlType: sql.NVarChar(100) },
    { name: 'CTNNUMBER', sqlType: sql.NVarChar(100) },
    { name: 'QTE', sqlType: sql.Decimal(18, 2) },
    { name: 'UNIT', sqlType: sql.NVarChar(50) },
    { name: 'STATUS', sqlType: sql.NVarChar(50) },
    { name: 'VALUE', sqlType: sql.Decimal(18, 2) },
    { name: 'TYPEPACKED', sqlType: sql.NVarChar(100) },
    { name: 'COMMENT', sqlType: sql.NVarChar(sql.MAX) },
    { name: 'CUSTOMERNAME', sqlType: sql.NVarChar(255) },
    { name: 'CUSTOMERTEL', sqlType: sql.NVarChar(100) },
    { name: 'DESCRIPTION', sqlType: sql.NVarChar(sql.MAX) }
  ]
});

// Garde défensive : si createCrudRouter n'applique pas déjà attachAuthContext / blocage DELETE Warehouse
if (typeof router?.use === 'function') {
  router.use(attachAuthContext);
}

module.exports = router;