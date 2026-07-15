// ==========================================
// POS SaaS - Server Utama (Rate Limiter + Favicon + Fallback Fix)
// ==========================================
require('dotenv').config();
const express = require('express');
const path = require('path');
const helmet = require('helmet');
const { apiLimiter, loginLimiter } = require('./src/config/rateLimiter');

const tenantResolver = require('./src/middleware/tenantResolver');
const errorHandler = require('./src/middleware/errorHandler');
const requestLogger = require('./src/middleware/logger');

const productsRouter = require('./src/routes/products');
const authRouter = require('./src/routes/auth');
const transactionsRouter = require('./src/routes/transactions');
const usersRouter = require('./src/routes/users');
const reportsRouter = require('./src/routes/reports');

const app = express();

// Middleware global (tanpa rate limiter)
app.use(helmet());
app.use(express.json());
app.use(requestLogger);

// Handler favicon - mengirim ikon jika ada, kalau tidak ada kirim 204 (no content)
app.get('/favicon.ico', (req, res) => {
  const iconPath = path.join(__dirname, 'public', 'icons', 'icon-192.png');
  res.sendFile(iconPath, (err) => {
    if (err) {
      // Jika file tidak ditemukan, kirim 204 No Content agar browser tidak terus-menerus request
      res.status(204).end();
    }
  });
});

// Static files TIDAK dibatasi rate limiter
app.use(express.static('public'));

// Rate limiter khusus API
app.use('/api/', apiLimiter);
app.use('/api/auth', loginLimiter, authRouter);

// Rute utama
app.get('/', (req, res) => {
  res.send('Selamat datang di Server POS SaaS!');
});

// Rute yang memerlukan token
app.use('/api/products', tenantResolver, productsRouter);
app.use('/api/transactions', tenantResolver, transactionsRouter);
app.use('/api/users', tenantResolver, usersRouter);
app.use('/api/reports', tenantResolver, reportsRouter);

// Fallback untuk request non-API yang tidak ditemukan (misal file statis yang hilang)
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  // Untuk file statis yang tidak ada, kirim 404 biasa (bukan JSON)
  res.status(404).send('Not found');
});

// 404 handler khusus API
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'Endpoint API tidak ditemukan' });
});

// Error handler global
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});