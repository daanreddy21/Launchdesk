const crypto = require('crypto');
const { S3Client, PutObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');

const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const SAFE_OBJECT_KEY_RE = /^(?:logos|banners)\/[a-zA-Z0-9._-]+$/;

// Inspect binary magic bytes to enforce real raster image formats (blocks SVG/HTML XSS polyglots)
function detectRasterImage(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: '.png' };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }

  // GIF87a / GIF89a
  const header6 = buffer.subarray(0, 6).toString('ascii');
  if (header6 === 'GIF87a' || header6 === 'GIF89a') {
    return { mime: 'image/gif', ext: '.gif' };
  }

  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mime: 'image/webp', ext: '.webp' };
  }

  return null;
}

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

function sanitizeSlug(raw, fallback = 'asset') {
  return (
    String(raw || fallback)
      .replace(/\.[^.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48) || fallback
  );
}

/**
 * Uploads an image buffer directly to the configured Neon Object Storage S3 bucket.
 */
async function uploadBufferToStorage({
  buffer,
  prefix = 'logos',
  nameSlug = 'asset',
  mime = 'image/png',
  ext = '.png',
}) {
  const s3 = createS3Client();
  const { endpoint, bucket } = getS3Config();
  if (!s3) {
    const err = new Error('Object storage is not configured on the server.');
    err.status = 503;
    throw err;
  }

  const folder = prefix === 'banners' ? 'banners' : 'logos';
  const cleanName = sanitizeSlug(nameSlug, folder === 'banners' ? 'job-banner' : 'logo');
  const key = `${folder}/${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${cleanName}${ext}`;

  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buffer,
      ContentType: mime,
      CacheControl: 'public, max-age=31536000, immutable',
    })
  );

  return {
    url: `${endpoint}/${bucket}/${key}`,
    key,
    bucket,
    size: buffer.length,
    contentType: mime,
  };
}

/**
 * Fetches an object from Neon Object Storage by its object key (`logos/...` or `banners/...`).
 */
async function getObjectBufferFromStorage(key) {
  if (!SAFE_OBJECT_KEY_RE.test(key) || key.includes('..')) {
    return null;
  }
  const s3 = createS3Client();
  const { bucket } = getS3Config();
  if (!s3) return null;

  const out = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  const chunks = [];
  for await (const chunk of out.Body) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return {
    buffer: Buffer.concat(chunks),
    contentType: out.ContentType || 'application/octet-stream',
  };
}

module.exports = {
  ALLOWED_IMAGE_MIMES,
  SAFE_OBJECT_KEY_RE,
  detectRasterImage,
  getS3Config,
  createS3Client,
  uploadBufferToStorage,
  getObjectBufferFromStorage,
};
