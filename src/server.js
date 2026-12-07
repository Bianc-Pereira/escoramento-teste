require('dotenv').config({ quiet: true });

const mongoose = require('mongoose');
const app = require('./app');
const { connectDatabase } = require('./config/database');
const Request = require('./models/Request');

async function start() {
  try {
    await connectDatabase();
    await Request.init();

    const port = process.env.PORT || 3001;
    const server = app.listen(port, () => {
      console.log(`Backend disponível em http://localhost:${port}`);
    });

    server.on('error', async (error) => {
      console.error('Erro no servidor:', error.message);
      process.exitCode = 1;
      await mongoose.disconnect();
    });
  } catch (error) {
    console.error('Falha ao iniciar o backend:', error.message);
    process.exitCode = 1;
    await mongoose.disconnect();
  }
}

start();
