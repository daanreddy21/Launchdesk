const express = require('express');
const multer = require('multer');
const crypto = require('crypto');
const { S3Client, PutObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      return cb(null, true);
    }
    return cb(new Error('Only image files are allowed'));
  },
});

function getS3Config() {
  const endpoint = (process.env.AWS_ENDPOINT_URL_S3 || '').replace(/\/+$/, '');
  const region = process.env.AWS_REGION || 'us-east-2';
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  const bucket = process.env.NEON_BUCKET_NAME || 'uploads';

  return { endpoint, region, accessKeyId, secretAccessKey, bucket };
}

function createS3Client() {
  const { endpoint, region, accessKeyId, secretAccessKey } = getS3Config();
  if (!endpoint || !accessKeyId || !secretAccessKey) {
    return null;
  }
  return new S3Client({
    region,
    endpoint,
    forcePathStyle: true,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

// POST /api/upload
router.post('/upload', requireAuth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided (field name: file)' });
    }

    const s3 = createS3Client();
    const { endpoint, bucket } = getS3Config();
    if (!s3) {
      return res.status(503).json({
        error: 'Neon Object Storage credentials are not configured in server/.env',
      });
    }

    const extMatch = (req.file.originalname || '').match(/\.[a-zA-Z0-9]+$/);
    const ext = extMatch ? extMatch[0].toLowerCase() : '.png';
    const baseName = (req.file.originalname || 'logo')
      .replace(/\.[^.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'logo';

    const key = `logos/${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${baseName}${ext}`;

    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: req.file.buffer,
        ContentType: req.file.mimetype || 'application/octet-stream',
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );

    const publicUrl = `${endpoint}/${bucket}/${key}`;

    return res.status(201).json({
      url: publicUrl,
      key,
      bucket,
      size: req.file.size,
      contentType: req.file.mimetype,
    });
  } catch (err) {
    console.error('Upload error:', err);
    return res.status(500).json({ error: err.message || 'Failed to upload image to Neon Object Storage' });
  }
});

// Optional proxy read route if private bucket fallback is needed
router.get('/upload/object/*', async (req, res) => {
  try {
    const key = req.params[0];
    if (!key) return res.status(400).json({ error: 'Missing object key' });
    const s3 = createS3Client();
    const { bucket } = getS3Config();
    if (!s3) return res.status(503).json({ error: 'Object storage not configured' });

    const out = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    if (out.ContentType) res.setHeader('Content-Type', out.ContentType);
    if (out.CacheControl) res.setHeader('Cache-Control', out.CacheControl);
    const bytes = await out.Body.transformToByteArray();
    return res.send(Buffer.from(bytes));
  } catch (err) {
    console.error('Read object error:', err);
    return res.status(404).json({ error: 'Object not found' });
  }
});

module.exports = router;
