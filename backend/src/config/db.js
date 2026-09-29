const mongoose = require('mongoose');

const getSafeDbInfo = (uri) => {
  try {
    if (!uri) {
      return {
        host: 'unknown',
        database: 'unknown',
      };
    }

    const cleanUri = uri
      .replace(/^mongodb\+srv:\/\//, 'http://')
      .replace(/^mongodb:\/\//, 'http://');

    const parsed = new URL(cleanUri);
    const host = parsed.hostname || 'unknown';
    const database = parsed.pathname
      ? parsed.pathname.replace(/^\/+/, '').split('?')[0]
      : 'jeevraksha';

    return {
      host,
      database: database || 'jeevraksha',
    };
  } catch {
    return {
      host: 'unknown',
      database: 'jeevraksha',
    };
  }
};

let dbConnectionInfo = {
  connected: false,
  host: 'unknown',
  database: 'unknown',
};

const getDbConnectionInfo = () => ({ ...dbConnectionInfo });

const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error('MONGODB_URI is not configured in environment variables.');
  }

  const { host, database } = getSafeDbInfo(mongoUri);
  dbConnectionInfo.host = host;
  dbConnectionInfo.database = database;

  console.log('============================================================');
  console.log('MongoDB Source:');
  console.log(`  Host:     ${host}`);
  console.log(`  Database: ${database}`);

  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 8000,
    });

    dbConnectionInfo.connected = true;
    console.log('  Status:   CONNECTED');
    console.log('============================================================');
  } catch (error) {
    dbConnectionInfo.connected = false;
    console.error('  Status:   FAILED');
    console.error(`MongoDB primary connection failed: ${error.message}`);
    console.log('============================================================');

    const allowFallback = process.env.ALLOW_LOCAL_DB_FALLBACK === 'true';

    if (allowFallback) {
      const localFallbackUri =
        process.env.LOCAL_MONGODB_URI || 'mongodb://127.0.0.1:27017/jeevraksha';
      console.warn(
        `[WARNING] ALLOW_LOCAL_DB_FALLBACK=true. Attempting fallback to local MongoDB (${localFallbackUri})...`
      );
      try {
        await mongoose.connect(localFallbackUri, {
          serverSelectionTimeoutMS: 3000,
          connectTimeoutMS: 3000,
        });
        const localInfo = getSafeDbInfo(localFallbackUri);
        dbConnectionInfo.connected = true;
        dbConnectionInfo.host = localInfo.host;
        dbConnectionInfo.database = localInfo.database;
        console.log(`Connected to fallback local MongoDB at ${localInfo.host}/${localInfo.database}`);
        return;
      } catch (localErr) {
        console.error('Local MongoDB fallback also failed:', localErr.message);
      }
    }

    if (process.env.ALLOW_DB_DEGRADED === 'true') {
      console.warn('[WARNING] ALLOW_DB_DEGRADED=true. Backend continuing in degraded mode without database.');
      return;
    }

    throw error;
  }
};

module.exports = connectDB;
module.exports.getSafeDbInfo = getSafeDbInfo;
module.exports.getDbConnectionInfo = getDbConnectionInfo;