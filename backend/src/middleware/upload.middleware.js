const multer = require('multer');

// In-memory upload to allow server-side validation/transforms (sharp) before pushing to object storage.
const MAX_AVATAR_BYTES = Number(process.env.MAX_AVATAR_BYTES || 5 * 1024 * 1024); // 5MB

function imageFileFilter(req, file, cb) {
  const allowed = new Set([
    'image/jpeg',
    'image/png',
    'image/webp'
  ]);

  if (!allowed.has(file.mimetype)) {
    return cb(
      {
        status: 400,
        code: 'INVALID_IMAGE_TYPE',
        message: 'فرمت تصویر معتبر نیست (jpg, png, webp)'
      },
      false
    );
  }

  cb(null, true);
}

const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_AVATAR_BYTES },
  fileFilter: imageFileFilter
});

module.exports = { avatarUpload };
