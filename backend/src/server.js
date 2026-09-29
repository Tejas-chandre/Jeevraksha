const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const path = require('path');

require('dotenv').config({
  path: path.resolve(__dirname, '../.env'),
});

const app = require('./app');
const connectDB = require('./config/db');

const PORT = Number(process.env.PORT || 5001);

const startServer = async () => {
  try {
    await connectDB();
  } catch (error) {
    if (String(process.env.ALLOW_DB_DEGRADED || '').toLowerCase() !== 'true') {
      console.error(JSON.stringify({
        level: 'error',
        event: 'startup_failed',
        reason: 'database_connection_failed',
        message: error.message,
      }));
      process.exitCode = 1;
      return;
    }
    console.warn(JSON.stringify({
      level: 'warn',
      event: 'startup_degraded',
      reason: 'database_connection_failed',
      message: error.message,
    }));
  }

  app.listen(PORT, () => {
    console.log(JSON.stringify({ level: 'info', event: 'server_started', port: PORT }));
  });
};

startServer();
