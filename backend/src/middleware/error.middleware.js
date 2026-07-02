const logger = require("../config/logger");

function middlewareErrorHandler(err, req, res, next) {
  // Prefer the per-request child logger (carries the correlation id).
  (req.log || logger).error({ err }, "request error");

  // Multer (file upload) errors
  if (err && err.name === "MulterError") {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        code: "FILE_TOO_LARGE",
        message: "حجم فایل بیشتر از حد مجاز است",
      });
    }

    return res.status(400).json({
      code: err.code || "UPLOAD_ERROR",
      message: "خطا در آپلود فایل",
    });
  }

  const status = err?.status || 500;
  const code = err?.code || "INTERNAL_ERROR";
  const message = err?.message || "Internal Server Error";

  const payload = {
    code,
    message,
  };

  // If upstream code provided structured details (e.g., Kavenegar)
  if (err?.details) {
    payload.details = err.details;
  }

  // Keep a simple "error" field for backward compatibility (if frontend expects it)
  payload.error = payload.details ? payload.details : message;

  return res.status(status).json(payload);
}

module.exports = middlewareErrorHandler;
