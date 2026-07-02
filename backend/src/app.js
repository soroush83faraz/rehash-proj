const express = require('express');
const cors = require('cors');
const errorMiddleware = require('./middleware/error.middleware');
const authRoute = require('./modules/auth/auth.routes.js');
const cookieParser = require('cookie-parser');
const profileRoute = require('./modules/profile/profile.routes.js');
const userRoute = require('./modules/user/user.routes.js');
const eventRoute = require('./modules/event/event.routes.js');
const activityRoute = require('./modules/activity/activity.routes.js')
const chatRoute = require('./modules/chat/chat.routes.js')
const reportRoute = require('./modules/report/report.routes.js');
const prisma = require('./config/prisma');
const redis = require('./config/redis');
const logger = require('./config/logger');
const pinoHttp = require('pino-http');
const crypto = require('crypto');
const app = express();

// -------------------------------------------------------
// REQUEST LOGGING (structured, per-request correlation id)
// -------------------------------------------------------
app.use(pinoHttp({
  logger,
  genReqId(req, res) {
    const id = req.headers['x-request-id'] || crypto.randomUUID();
    res.setHeader('x-request-id', id);
    return id;
  },
  autoLogging: {
    // Don't log the health/readiness probes (the container hits them often).
    ignore: (req) => req.url === '/health' || req.url === '/ready',
  },
  customLogLevel(req, res, err) {
    if (err || res.statusCode >= 500) return 'error';
    if (res.statusCode >= 400) return 'warn';
    return 'info';
  },
}));

// -------------------------------------------------------
// CORS CONFIGURATION
// -------------------------------------------------------

// Origins come from CORS_ORIGINS (comma-separated) so a new deployment can be
// configured without editing source. Falls back to localhost for dev.
const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:3000")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

// Exposed so the Socket.IO layer (server.js) can reuse the same allowlist.
app.locals.allowedOrigins = allowedOrigins;

const corsOptions = {
  origin: function (origin, cb) {
    // allow non-browser tools (curl/postman) with no Origin header
    if (!origin) return cb(null, true);
    return cb(null, allowedOrigins.includes(origin));
  },
  credentials: true,                    // allow cookies
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-internal-key'],
};

// Apply CORS globally (handles preflight automatically)
app.use(cors(corsOptions));

// For Express v5: DO NOT USE "*" — it breaks path-to-regexp
// If you *really* need explicit OPTIONS handling, use a valid pattern:
// app.options("/*", cors(corsOptions));    // optional, but safe

// -------------------------------------------------------
app.use(express.json());
app.use(cookieParser());

// -------------------------------------------------------
// ROUTES
// -------------------------------------------------------
app.get('/', (req, res) => {
  res.status(200).send('Hello World');
});

// Liveness: cheap, dependency-free (used by the container HEALTHCHECK).
app.get('/health', (req, res) => res.status(200).json({ status: 'ok' }));

// Readiness: verifies the backing services are reachable.
app.get('/ready', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    await redis.ping();
    res.status(200).json({ status: 'ready' });
  } catch (err) {
    res.status(503).json({ status: 'not-ready', error: err.message });
  }
});

app.use('/auth', authRoute);
app.use('/profile', profileRoute);
app.use('/user', userRoute);
app.use('/events', eventRoute);
app.use('/activities', activityRoute);
app.use('/chat', chatRoute)
app.use('/report', reportRoute);

// -------------------------------------------------------
app.use(errorMiddleware);


// -------------------------------------------------------
// SWAGGER
// -------------------------------------------------------

const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");

app.get("/openapi.json", (req, res) => res.json(swaggerSpec));
app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  swaggerOptions: {
    persistAuthorization: true, // keeps token between refreshes
  },
}));

module.exports = app;
