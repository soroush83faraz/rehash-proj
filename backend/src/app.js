const express = require('express');
const cors = require('cors');
const errorMiddleware = require('./middleware/error.middleware');
const authRoute = require('./modules/auth/auth.routes.js')
const cookieParser = require('cookie-parser')
const profileRoutes = require('./modules/profile/profile.routes.js')

const userRoute = require('./modules/user/user.routes.js')

const app = express();

const corsOptions = {
  origin: 'http://localhost:3000', // آدرس فرانت
  credentials: true,               // اجازه ارسال کوکی و هدرهای auth
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(cookieParser());


app.get('/', (req, res) => {
  res.status(200).send('Hello World');
});

app.use('/auth',authRoute);
app.use('/profile',profileRoutes)

app.use("/user", userRoute);


app.use(errorMiddleware);

module.exports = app;
