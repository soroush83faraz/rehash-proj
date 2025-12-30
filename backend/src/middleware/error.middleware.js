function middlewareErrorHandler(err, req, res, next) {
  console.error(err);

  // Multer (file upload) errors
  if (err && err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        code: 'FILE_TOO_LARGE',
        message: 'حجم فایل بیشتر از حد مجاز است'
      });
    }

    return res.status(400).json({
      code: err.code || 'UPLOAD_ERROR',
      message: 'خطا در آپلود فایل'
    });
  }

  const status = err.status || 500;
  const code = err.code || "INTERNAL_ERROR";
  const message = err.message || "Internal Server Error";

  return res.status(status).json({
    code,
    message,
    error: message
  });
}

module.exports = middlewareErrorHandler;
