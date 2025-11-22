function otpErrorMiddleware(err, req, res, next) {
  
  if (!err || !err.isOtpError) {
    return next(err);
  }

  // Log OTP error for debugging
  console.error(err);

  const status = err.status || 400;

  
  return res.status(status).json({
    error: err.message || "OTP error",
    code: err.code || null
  });
}

module.exports = otpErrorMiddleware;
