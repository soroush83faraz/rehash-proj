const logger = require("../config/logger");

function middlewareErrorHandler(err, req, res, next) {
  // Always log the full error server-side (carries the request correlation id).
  (req.log || logger).error({ err }, "request error");

  // Multer (file upload) errors — safe, user-facing 400s.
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

  // Only errors our own code raised intentionally carry a numeric `status`.
  // Unexpected errors (Prisma, TypeErrors, DB/connection failures, …) do NOT,
  // and must never have their raw message/stack leaked to the client — return a
  // generic 500 (full details are already logged above).
  const hasExplicitStatus = err && typeof err.status === "number";

  if (!hasExplicitStatus) {
    return res.status(500).json({
      code: "INTERNAL_ERROR",
      message: "Internal Server Error",
    });
  }

  const status = err.status;
  const payload = {
    code: err.code || "ERROR",
    message: err.message || "Error",
  };

  // Preserve structured details for intentional errors (e.g., provider hints).
  if (err.details) {
    payload.details = err.details;
    payload.error = err.details;
  } else {
    // Keep the legacy "error" field for backward compatibility.
    payload.error = payload.message;
  }

  return res.status(status).json(payload);
}

module.exports = middlewareErrorHandler;
