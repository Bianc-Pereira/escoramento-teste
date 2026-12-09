const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const requestRoutes = require('./routes/requestRoutes');

const adminAuth = require('./middlewares/adminAuth');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:3000' }));
app.use('/api/admin', adminAuth, express.json(), adminRoutes);
app.use(express.json());

app.get('/health', async (_req, res) => {
  try {
    await mongoose.connection.db.admin().ping();
    res.json({ status: 'ok', database: 'connected' });
  } catch {
    res.status(503).json({ status: 'unavailable', database: 'unavailable' });
  }
});

app.use('/api/requests', requestRoutes);

app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'O corpo da requisição contém JSON inválido.' });
  }
  if (error.status === 413) {
    return res.status(413).json({ error: 'O corpo da requisição excede o limite permitido.' });
  }
  console.error('Falha ao processar requisição:', error.message);
  return res.status(500).json({ error: 'Não foi possível concluir a operação.' });
});

module.exports = app;
