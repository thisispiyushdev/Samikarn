import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';

let sharpLoaderPromise = null;
const loadSharp = async () => {
  if (!sharpLoaderPromise) {
    sharpLoaderPromise = import('sharp')
      .then((mod) => mod.default || mod)
      .catch(() => null);
  }
  return sharpLoaderPromise;
};

// Bounded LRU memory cache + tmp disk cache so repeated image hits skip Supabase completely
const MAX_CACHE_ENTRIES = 120;
const imageCache = new Map();
const versionMap = new Map();
const DISK_CACHE_DIR = path.join(os.tmpdir(), 'samikaran-img-cache');

export const bumpImageVersion = (resource, id) => {
  versionMap.set(`${resource}_${id}`, String(Date.now()));
};

export const getImageVersion = (resource, id, fallbackDate) => {
  const key = `${resource}_${id}`;
  if (versionMap.has(key)) return versionMap.get(key);
  if (fallbackDate) {
    const ts = new Date(fallbackDate).getTime();
    if (Number.isFinite(ts)) return String(ts);
  }
  return '1';
};

const ensureDiskDir = () => {
  try {
    if (!fs.existsSync(DISK_CACHE_DIR)) {
      fs.mkdirSync(DISK_CACHE_DIR, { recursive: true });
    }
  } catch {
    // ignore disk cache setup failure
  }
};

const safeDiskBase = (key) => path.join(DISK_CACHE_DIR, key.replace(/[^a-zA-Z0-9_-]/g, '_'));

const getFromMemory = (key) => {
  if (!imageCache.has(key)) return null;
  const val = imageCache.get(key);
  imageCache.delete(key);
  imageCache.set(key, val);
  return val;
};

const setInMemory = (key, val) => {
  if (imageCache.has(key)) imageCache.delete(key);
  imageCache.set(key, val);
  if (imageCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = imageCache.keys().next().value;
    imageCache.delete(oldestKey);
  }
};

const getFromDisk = (key) => {
  try {
    const base = safeDiskBase(key);
    const metaPath = `${base}.json`;
    const binPath = `${base}.bin`;
    if (!fs.existsSync(metaPath) || !fs.existsSync(binPath)) return null;
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    const buffer = fs.readFileSync(binPath);
    const entry = { buffer, mime: meta.mime, etag: meta.etag };
    setInMemory(key, entry);
    return entry;
  } catch {
    return null;
  }
};

const setOnDisk = (key, entry) => {
  try {
    ensureDiskDir();
    const base = safeDiskBase(key);
    fs.writeFileSync(`${base}.bin`, entry.buffer);
    fs.writeFileSync(
      `${base}.json`,
      JSON.stringify({ mime: entry.mime, etag: entry.etag })
    );
  } catch {
    // ignore disk write failures on constrained hosts
  }
};

const getCacheKey = (req, cacheKeyPrefix) => {
  const requestedWidth = Math.min(1920, Math.max(0, parseInt(req.query.w, 10) || 0));
  const requestedQuality = Math.min(90, Math.max(40, parseInt(req.query.q, 10) || 76));
  const v = typeof req.query.v === 'string' ? req.query.v.replace(/[^a-zA-Z0-9_-]/g, '') : '';
  return {
    requestedWidth,
    requestedQuality,
    cacheKey: `${cacheKeyPrefix}_w${requestedWidth}_q${requestedQuality}${v ? `_v${v}` : ''}`,
    hasVersion: Boolean(v),
  };
};

const writeImageResponse = (req, res, entry, isImmutable) => {
  if (req.headers['if-none-match'] === entry.etag) {
    return res.status(304).end();
  }
  const cacheControl = isImmutable
    ? 'public, max-age=31536000, immutable'
    : 'public, max-age=604800, stale-while-revalidate=86400';
  res.set({
    'Content-Type': entry.mime,
    'Content-Length': entry.buffer.length,
    'Cache-Control': cacheControl,
    'Cross-Origin-Resource-Policy': 'cross-origin',
    ETag: entry.etag,
  });
  return res.status(200).send(entry.buffer);
};

// Check RAM + disk cache BEFORE hitting Supabase (saves 1-2s DB round-trip per image!)
export const trySendCachedImage = (req, res, cacheKeyPrefix) => {
  const { cacheKey, hasVersion } = getCacheKey(req, cacheKeyPrefix);
  const entry = getFromMemory(cacheKey) || getFromDisk(cacheKey);
  if (!entry) return false;
  writeImageResponse(req, res, entry, hasVersion);
  return true;
};

export const isDataUrl = (val) =>
  typeof val === 'string' && val.startsWith('data:image/');

export const getBaseUrl = (req) => {
  const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
  const host = req.get('x-forwarded-host') || req.get('host');
  return `${proto}://${host}`;
};

export const versionTag = (item, rawImage = '') => {
  if (typeof rawImage === 'string' && rawImage.length > 0) {
    const fingerprint = `${rawImage.length}:${rawImage.slice(0, 64)}:${rawImage.slice(-64)}`;
    return crypto.createHash('sha1').update(fingerprint).digest('hex').slice(0, 8);
  }
  const raw = item?.updated_at || item?.created_at || item?.createdAt || '';
  if (!raw) return '1';
  const ts = new Date(raw).getTime();
  return Number.isFinite(ts) ? String(ts) : '1';
};

export const sendDataUrlImage = async (req, res, dataUrl, cacheKeyPrefix) => {
  if (!dataUrl || typeof dataUrl !== 'string') {
    return res.status(404).json({ success: false, message: 'Image not found' });
  }

  if (/^https?:\/\//i.test(dataUrl)) {
    return res.redirect(302, dataUrl);
  }

  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/s);
  if (!match) {
    return res.status(404).json({ success: false, message: 'Invalid image data' });
  }

  const { requestedWidth, requestedQuality, cacheKey, hasVersion } = getCacheKey(
    req,
    cacheKeyPrefix
  );

  let entry = getFromMemory(cacheKey) || getFromDisk(cacheKey);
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
        outBuffer = rawBuffer;
        outMime = origMime;
      }
    }

    const etag = `"${crypto.createHash('sha1').update(outBuffer).digest('hex').slice(0, 16)}"`;
    entry = { buffer: outBuffer, mime: outMime, etag };
    setInMemory(cacheKey, entry);
    setOnDisk(cacheKey, entry);
  }

  return writeImageResponse(req, res, entry, hasVersion);
};

export const clearImageCacheByPrefix = (prefix) => {
  for (const key of imageCache.keys()) {
    if (key.startsWith(prefix)) {
      imageCache.delete(key);
    }
  }
  try {
    if (fs.existsSync(DISK_CACHE_DIR)) {
      const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '_');
      for (const file of fs.readdirSync(DISK_CACHE_DIR)) {
        if (file.startsWith(safePrefix)) {
          fs.unlinkSync(path.join(DISK_CACHE_DIR, file));
        }
      }
    }
  } catch {
    // ignore cleanup failures
  }
};
