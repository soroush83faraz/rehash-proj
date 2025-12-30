const crypto = require('crypto');
const sharp = require('sharp');
const { PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { getS3Client } = require('../../config/s3');

const AVATAR_SIZE = Number(process.env.AVATAR_SIZE || 512);
const AVATAR_QUALITY = Number(process.env.AVATAR_WEBP_QUALITY || 80);

function buildPublicUrl({ baseUrl, bucket, key }) {
  if (baseUrl) {
    return `${baseUrl.replace(/\/$/, '')}/${key}`;
  }
  // Fallback (works if AWS bucket is public)
  return `https://${bucket}.s3.amazonaws.com/${key}`;
}

async function transformAvatar(buffer) {
  return sharp(buffer)
    .rotate()
    .resize(AVATAR_SIZE, AVATAR_SIZE, { fit: 'cover' })
    .webp({ quality: AVATAR_QUALITY })
    .toBuffer();
}

function makeAvatarKey(userId) {
  const ts = Date.now();
  const rand = crypto.randomBytes(8).toString('hex');
  return `users/${userId}/avatar_${ts}_${rand}.webp`;
}

async function uploadAvatarToStorage({ userId, file }) {
  const bucket = process.env.S3_BUCKET;
  if (!bucket) {
    throw {
      status: 500,
      code: 'S3_BUCKET_MISSING',
      message: 'نام باکت ذخیره‌سازی (S3_BUCKET) تنظیم نشده است'
    };
  }

  const client = getS3Client();
  const key = makeAvatarKey(userId);
  const body = await transformAvatar(file.buffer);

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: 'image/webp',
      CacheControl: 'public, max-age=31536000, immutable'
    })
  );

  const publicUrl = buildPublicUrl({
    baseUrl: process.env.S3_PUBLIC_BASE_URL,
    bucket,
    key
  });

  return { key, publicUrl };
}

async function deleteFromStorage(key) {
  if (!key) return;
  const bucket = process.env.S3_BUCKET;
  if (!bucket) return;
  const client = getS3Client();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

module.exports = { uploadAvatarToStorage, deleteFromStorage };
