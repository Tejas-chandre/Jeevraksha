require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const requestContext = require('./middleware/requestContext');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const authRoutes = require('./routes/authRoutes');
const dataRoutes = require('./routes/dataRoutes');
const aiRoutes = require('./routes/aiRoutes');
const mlRoutes = require('./routes/mlRoutes');
const ivrRoutes = require('./routes/ivrRoutes');
const farmRoutes = require('./routes/farmRoutes');
const animalRoutes = require('./routes/animalRoutes');
const evidenceRoutes = require('./routes/evidenceRoutes');
const mortalityRoutes = require('./routes/mortalityRoutes');
const healthRoutes = require('./routes/healthRoutes');
const vaccinationRoutes = require('./routes/vaccinationRoutes');
const veterinaryAssistanceRoutes = require('./routes/veterinaryAssistanceRoutes');
const veterinarianRoutes = require('./routes/veterinarianRoutes');
const paraveterinaryRoutes = require('./routes/paraveterinaryRoutes');
const laboratoryRoutes = require('./routes/laboratoryRoutes');
const governmentRoutes = require('./routes/governmentRoutes');
const systemRoutes = require('./routes/systemRoutes');
const dealerRoutes = require('./routes/dealerRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const v2Routes = require('./routes/v2Routes');

const app = express();

const allowedOrigins = (
  process.env.CLIENT_URL ||
  'http://localhost:5173,http://localhost:5174'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const isLocalOrigin = (origin) =>
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

// ============================================================
// APP CONFIG
// ============================================================

app.disable('x-powered-by');
app.set('trust proxy', 1);

// ============================================================
// CORS
// ============================================================

app.use(
  cors({
    origin(origin, callback) {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        isLocalOrigin(origin)
      ) {
        return callback(null, true);
      }

      return callback(null, false);
    },

    credentials: true,
  })
);

// ============================================================
// BODY PARSERS
// ============================================================

app.use(
  express.json({
    limit: '1mb',
  })
);

app.use(
  express.urlencoded({
    extended: true,
    limit: '1mb',
  })
);

app.use(cookieParser());
app.use(requestContext);
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
  next();
});

// ============================================================
// IVR
// ============================================================

app.use(
  '/api/ivr',
  ivrRoutes
);

// ============================================================
// FARM ROUTES
// IMPORTANT: DO NOT REMOVE
// ============================================================

app.use(
  '/api/farms',
  farmRoutes
);

// ============================================================
// ANIMAL ROUTES
// IMPORTANT: DO NOT REMOVE
// ============================================================

app.use(
  '/api/animals',
  animalRoutes
);

// ============================================================
// HEALTH CHECK
// ============================================================

app.get(
  '/api/health',
  (req, res) => {
    const { getDbConnectionInfo, getSafeDbInfo } = require('./config/db');
    const configuredInfo = getSafeDbInfo(process.env.MONGODB_URI);
    const connInfo = getDbConnectionInfo();
    const isConnected = mongoose.connection.readyState === 1;

    return res.status(200).json({
      success: true,
      message: 'JeevRaksha backend is running.',
      service: 'jeevraksha-backend',
      database: {
        connected: isConnected,
        host: connInfo.host !== 'unknown' ? connInfo.host : configuredInfo.host,
        name: connInfo.database !== 'unknown' ? connInfo.database : configuredInfo.database,
      },
      timestamp: new Date().toISOString(),
    });
  }
);


// ============================================================
// JEEVRAKSHA 2.0 CONNECTED DOMAIN API
// ============================================================

app.use(
  '/api/v2',
  v2Routes
);

// ============================================================
// AUTH
// ============================================================

app.use(
  '/api/auth',
  authRoutes
);

// ============================================================
// GENERIC OTP ALIASES
// ============================================================

const authController =
  require('./controllers/authController');

app.post(
  '/api/otp/generate',
  (req, res, next) => {
    const role =
      String(
        req.body?.role || ''
      ).toLowerCase();

    if (
      role.includes('dealer')
    ) {
      return authController
        .requestDealerLoginOtp(
          req,
          res,
          next
        );
    }

    return authController
      .requestFarmerLoginOtp(
        req,
        res,
        next
      );
  }
);

app.post(
  '/api/otp/verify',
  (req, res, next) => {
    const role =
      String(
        req.body?.role || ''
      ).toLowerCase();

    if (
      role.includes('dealer')
    ) {
      return authController
        .verifyDealerLoginOtp(
          req,
          res,
          next
        );
    }

    return authController
      .verifyFarmerLoginOtp(
        req,
        res,
        next
      );
  }
);

// ============================================================
// GENERIC ROLE DATA
// ============================================================

app.use(
  '/api/data',
  dataRoutes
);

// ============================================================
// AI
// ============================================================

app.use(
  '/api/ai',
  aiRoutes
);

// ============================================================
// ML
// ============================================================

app.use(
  '/api/ml',
  mlRoutes
);

// ============================================================
// EVIDENCE
// IMPORTANT: IMAGE / VIDEO UPLOAD
// ============================================================

app.use(
  '/api/evidence',
  evidenceRoutes
);

// ============================================================
// MORTALITY REPORTS
// Farmer submission + veterinary/paraveterinary review access
// ============================================================

app.use(
  '/api/mortality',
  mortalityRoutes
);

// ============================================================
// HEALTH REPORTS / HEALTH RECORDS
// Farmer health-case submission + database-backed records
// ============================================================

app.use(
  '/api/health',
  healthRoutes
);

// ============================================================
// FARMER VACCINATION
// Dedicated MongoDB-backed vaccination records and summaries.
// ============================================================
app.use(
  '/api/vaccinations',
  vaccinationRoutes
);

// ============================================================
// FARMER VETERINARY ASSISTANCE
// Dedicated requests, assignment, professionals and emergency API.
// ============================================================
app.use(
  '/api/veterinary-assistance',
  veterinaryAssistanceRoutes
);

// ============================================================
// VETERINARIAN WORKSPACE
// Dedicated MongoDB-backed veterinarian workspace and assignments.
// ============================================================
app.use(
  '/api/veterinarian',
  veterinarianRoutes
);

// ============================================================
// PARA-VETERINARY WORKSPACE
// Dedicated MongoDB-backed field worker workspace and farmer integration.
// ============================================================
app.use(
  '/api/paraveterinary',
  paraveterinaryRoutes
);

// ============================================================
// LABORATORY WORKSPACE
// Incoming para-veterinary/veterinarian samples + verified results.
// ============================================================
app.use(
  '/api/laboratory',
  laboratoryRoutes
);

// ============================================================
// GOVERNMENT COMMAND CENTRE
// Aggregated surveillance and decision-support analytics.
// ============================================================
app.use(
  '/api/government',
  governmentRoutes
);

// ============================================================
// SYSTEM AUTHORITY
// Users, RBAC visibility, health, audit and settings.
// ============================================================
app.use(
  '/api/system',
  systemRoutes
);

// ============================================================
// ROLE NOTIFICATIONS
// Backend-authoritative read state for all authenticated roles.
// ============================================================
app.use('/api/notifications', notificationRoutes);

// ============================================================
// DEALER DIRECTORY
// Live farmer/farm verification and veterinary withdrawal status.
// ============================================================
app.use(
  '/api/dealer',
  dealerRoutes
);

// ============================================================
// 404
// ============================================================

app.use(notFound);

// ============================================================
// GLOBAL ERROR HANDLER
// ============================================================

app.use(errorHandler);

module.exports = app;
