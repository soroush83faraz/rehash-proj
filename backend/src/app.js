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
const avatarRoute = require('./modules/avatar/avatar.routes.js');
const app = express();

// -------------------------------------------------------
// CORS CONFIGURATION
// -------------------------------------------------------

// Read allowed origins from environment variable (comma-separated)
// Falls back to default localhost and domain
const allowedOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(',').map(s => s.trim())
  : [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "http://rehash.hamidrezabayat.com",
      "https://rehash.hamidrezabayat.com",
    ];

console.log("[CORS] Allowed origins:", allowedOrigins);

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

app.use('/auth', authRoute);
app.use('/profile', profileRoute);
app.use('/user', userRoute);
app.use('/events', eventRoute);
app.use('/activities', activityRoute);
app.use('/chat', chatRoute)
app.use('/report', reportRoute);
app.use('/', avatarRoute); // Avatar proxy: GET /avatars/:key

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
