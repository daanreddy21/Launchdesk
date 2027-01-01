const express = require('express');
const multer = require('multer');
const { GetObjectCommand } = require('@aws-sdk/client-s3');
const { requireAuth } = require('../middleware/auth');
const {
  ALLOWED_IMAGE_MIMES,
  SAFE_OBJECT_KEY_RE,
  detectRasterImage,
  getS3Config,
  createS3Client,
  uploadBufferToStorage,
} = require('../lib/storage');

const router = express.Router();

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype && ALLOWED_IMAGE_MIMES.has(file.mimetype.toLowerCase())) {
      return cb(null, true);
    }
    const err = new Error('Only PNG, JPEG, WEBP, and GIF image files are allowed');
    err.status = 400;
    return cb(err);
  },
});

// POST /api/upload
router.post('/upload', requireAuth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided (field name: file)' });
    }

    if (!Buffer.isBuffer(req.file.buffer) || req.file.buffer.length > MAX_IMAGE_BYTES) {
      return res.status(400).json({ error: 'Image file exceeds the 5 MB maximum size limit' });
    }

    const detected = detectRasterImage(req.file.buffer);
    if (!detected) {
      return res.status(400).json({
        error: 'Uploaded file signature is not a valid PNG, JPEG, WEBP, or GIF image.',
      });
    }

    const uploaded = await uploadBufferToStorage({
      buffer: req.file.buffer,
      prefix: 'logos',
      nameSlug: req.file.originalname || 'logo',
      mime: detected.mime,
      ext: detected.ext,
    });

    return res.status(201).json(uploaded);
  } catch (err) {
    if (err.status === 503) {
      return res.status(503).json({ error: err.message });
    }
    console.error('Upload error:', err);
    return res.status(500).json({ error: 'Failed to upload image to storage' });
  }
});

// Safe proxy read route for stored logo and banner assets
router.get('/upload/object/*', async (req, res) => {
  try {
    const key = String(req.params[0] || '');
    if (!SAFE_OBJECT_KEY_RE.test(key) || key.includes('..')) {
      return res.status(400).json({ error: 'Invalid object key' });
    }
    const s3 = createS3Client();
    const { bucket } = getS3Config();
    if (!s3) return res.status(503).json({ error: 'Object storage not configured' });

    const out = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    const mime = ALLOWED_IMAGE_MIMES.has(String(out.ContentType || '').toLowerCase())
      ? out.ContentType
      : 'application/octet-stream';
    res.setHeader('Content-Type', mime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (out.CacheControl) res.setHeader('Cache-Control', out.CacheControl);
    return out.Body.pipe(res);
  } catch (err) {
    console.error('Object proxy error:', err);
    return res.status(404).json({ error: 'Image not found' });
  }
});

module.exports = router;
