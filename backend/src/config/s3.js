const { S3Client } = require('@aws-sdk/client-s3');

// S3-compatible config (AWS S3, Cloudflare R2, MinIO, etc.)
function getS3Client() {
  const region = process.env.S3_REGION || 'auto';
  const endpoint = process.env.S3_ENDPOINT; // e.g. http://minio:9000
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;

  if (!accessKeyId || !secretAccessKey) {
    throw {
      status: 500,
      code: 'S3_MISSING_CREDENTIALS',
      message: 'تنظیمات ذخیره‌سازی (S3) ناقص است'
    };
  }

  return new S3Client({
    region,
    endpoint: endpoint || undefined,
    forcePathStyle: !!endpoint,
    credentials: {
      accessKeyId,
      secretAccessKey
    },
    // Bound connect/request time and cap retries so a slow/hung object store
    // can't stall the HTTP request indefinitely.
    maxAttempts: 3,
    requestHandler: {
      connectionTimeout: 5000, // ms to establish the TCP connection
      requestTimeout: 15000,   // ms for the full request/response
    },
  });
}

module.exports = { getS3Client };
