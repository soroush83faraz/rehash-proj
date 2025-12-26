function middlewareErrorHandler(err, req, res, next) {
  console.error(err);

  const status = err.status || 500;

  //We throw this form in the whole code { status, code, message }
  const code = err.code || "INTERNAL_ERROR";
  const message = err.message || "Internal Server Error";

  return res.status(status).json({
    code,
    message,
    error: message,
  });
}

module.exports = middlewareErrorHandler;
