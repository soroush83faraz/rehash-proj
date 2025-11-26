const express = require('express');
const cors = require('cors');
const errorMiddleware = require('./middleware/error.middleware');
const authRoute = require('./modules/auth/auth.routes.js');
const cookieParser = require('cookie-parser');
const profileRoutes = require('./modules/profile/profile.routes.js');
const userRoute = require('./modules/user/user.routes.js');

const app = express();

// --- CORS ---
const corsOptions = {
  origin: 'http://localhost:3000',        // frontend origin
  credentials: true,                      // allow cookies
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

// apply CORS first
app.use(cors(corsOptions));

// explicitly handle all preflight OPTIONS
app.options('*', cors(corsOptions));

// --- Body & cookies ---
app.use(express.json());
app.use(cookieParser());

// --- Routes ---
app.use('/auth', authRoute);
app.use('/profile', profileRoutes);
app.use('/user', userRoute);

// --- Error middleware ---
app.use(errorMiddleware);

module.exports = app;
