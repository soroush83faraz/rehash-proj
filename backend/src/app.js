const express = require('express');
const cors = require('cors');
const errorMiddleware = require('./middleware/error.middleware');
const authRoute = require('./modules/auth/auth.routes')
const cookieParser = require('cookie-parser')
const otpErrorMiddleware = require('./middleware/otpError.middleware');

const app = express();

app.use(cors());
app.use(express.json());
app.use(cookieParser());


app.get('/', (req, res) => {
  res.status(200).send('Hello World');
});

app.use('/auth',authRoute);

app.use(otpErrorMiddleware);
app.use(errorMiddleware);

module.exports = app;
