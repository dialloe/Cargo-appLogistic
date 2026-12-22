const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const { getPool } = require('./config/db');
const authRoutes = require('./routes/auth.routes');
const adminRoutes = require('./routes/admin.routes');
const assignesRoutes = require('./routes/assignes.routes');
const warehousesRoutes = require('./routes/warehouses.routes');
const warehouseArchivesRoutes = require('./routes/warehouseArchives.routes');
const shippsRoutes = require('./routes/shipps.routes');
const dyfCashregistersRoutes = require('./routes/dyfCashregisters.routes');
const managerRoutes = require('./routes/manager.routes');

const app = express();
const port = Number(process.env.PORT || 3000);

// 1. CORS & parseurs de corps (limite relevée pour éviter les refus sur payloads/logos)
app.use(cors());
app.use(
  express.json({
    limit: '5mb',
    verify: (req, res, buf) => {
      req.rawBody = buf.toString('utf8');
    }
  })
);
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// Gestion propre des erreurs JSON (évite la page HTML SyntaxError de body-parser)
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      status: 'error',
      message: 'Corps JSON invalide reçu par le serveur.',
      receivedPreview: String(req.rawBody || '').slice(0, 120)
    });
  }
  return next(err);
});

// 2. Dossier statique pour les logos uploadés (création garantie + anti-cache)
const uploadsDir = path.resolve(__dirname, 'uploads');
const logosDir = path.join(uploadsDir, 'logos');
fs.mkdirSync(logosDir, { recursive: true });

app.use(
  '/uploads/logos',
  (req, res, next) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  },
  express.static(logosDir, {
    etag: true,
    lastModified: true,
    maxAge: 0,
    setHeaders: (res) => {
      res.setHeader('Cache-Control', 'no-cache, must-revalidate');
    }
  })
);

app.use(
  '/uploads',
  (req, res, next) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  },
  express.static(uploadsDir, {
    etag: true,
    lastModified: true,
    maxAge: 0,
    setHeaders: (res) => {
      res.setHeader('Cache-Control', 'no-cache, must-revalidate');
    }
  })
);

// 3. Santé API + SQL Server
app.get('/api/health', async (req, res) => {
  try {
    await getPool();
    res.json({ status: 'ok', database: 'WebApplicationTrade' });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// 4. Routes métier & administration
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api/assignes', assignesRoutes);
app.use('/api/warehouses', warehousesRoutes);
app.use('/api/warehouse-archives', warehouseArchivesRoutes);
app.use('/api/shipps', shippsRoutes);
app.use('/api/dyf-cashregisters', dyfCashregistersRoutes);
app.use('/api/manager', managerRoutes);

// 5. Fallback 404 JSON
app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    message: `Route introuvable : ${req.method} ${req.originalUrl}`
  });
});

// 6. Gestionnaire d'erreurs global JSON
app.use((err, req, res, next) => {
  console.error('Erreur serveur Express :', err);
  res.status(err.status || 500).json({
    status: 'error',
    message: err.message || 'Erreur interne du serveur.'
  });
});

app.listen(port, '0.0.0.0', () => {
  console.log(`API Express cargo-appLogistic démarrée sur http://0.0.0.0:${port}`);
});