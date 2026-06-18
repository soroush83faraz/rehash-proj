const express = require('express');
const router = express.Router();
const { GetObjectCommand } = require('@aws-sdk/client-s3');
const { getS3Client } = require('../../config/s3');

// Avatar proxy endpoint
// GET /avatars/:key - serves avatar images from S3/MinIO
router.get('/avatars/:key(*)', async (req, res) => {
  try {
    const { key } = req.params;
    const bucket = process.env.S3_BUCKET;

    if (!bucket) {
      return res.status(500).json({ error: 'S3 bucket not configured' });
    }

    const client = getS3Client();
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    });

    const response = await client.send(command);

    // Set cache headers (1 day)
    res.set('Cache-Control', 'public, max-age=86400');
    res.set('Content-Type', response.ContentType || 'image/webp');

    // Set CORS headers for cross-origin requests
    res.set('Access-Control-Allow-Origin', '*');

    // Stream the response body
    response.Body.pipe(res);
  } catch (error) {
    console.error('Avatar proxy error:', error);

    if (error.name === 'NoSuchKey' || error.$metadata?.httpStatusCode === 404) {
      return res.status(404).json({ error: 'Avatar not found' });
    }

    res.status(500).json({ error: 'Failed to load avatar' });
  }
});

module.exports = router;
