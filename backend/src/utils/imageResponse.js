import crypto from 'crypto';

let sharpLoaderPromise = null;
const loadSharp = async () => {
  if (!sharpLoaderPromise) {
    sharpLoaderPromise = import('sharp')
      .then((mod) => mod.default || mod)
      .catch(() => null);
  }
  return sharpLoaderPromise;
};

// Bounded LRU-style cache to keep Render free-tier memory safe
const MAX_CACHE_ENTRIES = 60;
const imageCache = new Map();

const getFromCache = (key) => {
  if (!imageCache.has(key)) return null;
  const val = imageCache.get(key);
  imageCache.delete(key);
  imageCache.set(key, val);
  return val;
};

const setInCache = (key, val) => {
  if (imageCache.has(key)) imageCache.delete(key);
  imageCache.set(key, val);
  if (imageCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = imageCache.keys().next().value;
    imageCache.delete(oldestKey);
  }
};

export const isDataUrl = (val) =>
  typeof val === 'string' && val.startsWith('data:image/');

export const getBaseUrl = (req) => {
  const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
  const host = req.get('x-forwarded-host') || req.get('host');
  return `${proto}://${host}`;
};

export const versionTag = (item) => {
  const raw = item?.updated_at || item?.created_at || item?.createdAt || '';
  if (!raw) return '1';
  const ts = new Date(raw).getTime();
  return Number.isFinite(ts) ? String(ts) : '1';
};

export const sendDataUrlImage = async (req, res, dataUrl, cacheKeyPrefix) => {
  if (!dataUrl || typeof dataUrl !== 'string') {
    return res.status(404).json({ success: false, message: 'Image not found' });
  }

  // If stored as an external URL, redirect directly
  if (/^https?:\/\//i.test(dataUrl)) {
    return res.redirect(302, dataUrl);
  }

  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/s);
  if (!match) {
    return res.status(404).json({ success: false, message: 'Invalid image data' });
  }

  const requestedWidth = Math.min(
    1920,
    Math.max(0, parseInt(req.query.w, 10) || 0)
  );
  const requestedQuality = Math.min(
    90,
    Math.max(40, parseInt(req.query.q, 10) || 78)
  );
  const cacheKey = `${cacheKeyPrefix}_w${requestedWidth}_q${requestedQuality}`;

  let entry = getFromCache(cacheKey);
  if (!entry) {
    const origMime = match[1];
    const rawBuffer = Buffer.from(match[2], 'base64');
    let outBuffer = rawBuffer;
    let outMime = origMime;

    const sharp = await loadSharp();
    if (sharp && origMime !== 'image/svg+xml' && origMime !== 'image/gif') {
      try {
        let pipeline = sharp(rawBuffer).rotate();
        if (requestedWidth > 0) {
          pipeline = pipeline.resize({
            width: requestedWidth,
            withoutEnlargement: true,
          });
        }
        outBuffer = await pipeline
          .webp({ quality: requestedQuality, effort: 4 })
          .toBuffer();
        outMime = 'image/webp';
      } catch {
        // Fall back to original decoded buffer if sharp fails
        outBuffer = rawBuffer;
        outMime = origMime;
      }
    }

    const etag = `"${crypto.createHash('sha1').update(outBuffer).digest('hex').slice(0, 16)}"`;
    entry = { buffer: outBuffer, mime: outMime, etag };
    setInCache(cacheKey, entry);
  }

  if (req.headers['if-none-match'] === entry.etag) {
    return res.status(304).end();
  }

  res.set({
    'Content-Type': entry.mime,
    'Content-Length': entry.buffer.length,
    'Cache-Control': 'public, max-age=604800, stale-while-revalidate=86400',
    'Cross-Origin-Resource-Policy': 'cross-origin',
    ETag: entry.etag,
  });
  return res.status(200).send(entry.buffer);
};

export const clearImageCacheByPrefix = (prefix) => {
  for (const key of imageCache.keys()) {
    if (key.startsWith(prefix)) {
      imageCache.delete(key);
    }
  }
};
