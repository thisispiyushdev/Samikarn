const IMG_CACHE = 'samikaran-media-v1';
const MAX_CACHE_ITEMS = 100;

const isCacheableImageRequest = (request) => {
  if (request.method !== 'GET') return false;
  let url;
  try {
    url = new URL(request.url);
  } catch {
    return false;
  }

  // Streamed DB image endpoints (versioned with ?v=<hash> for safe cache-first)
  if (/\/api\/(gallery|projects|media|testimonials)\/[^/]+\/(image|avatar|gallery\/\d+)/.test(url.pathname)) {
    return true;
  }

  // Same-origin static images
  if (
    url.origin === self.location.origin &&
    /\.(webp|png|jpe?g|svg)$/i.test(url.pathname) &&
    !url.pathname.startsWith('/admin')
  ) {
    return true;
  }

  return false;
};

const pruneCache = async (cache) => {
  const keys = await cache.keys();
  if (keys.length <= MAX_CACHE_ITEMS) return;
  const excess = keys.length - MAX_CACHE_ITEMS;
  await Promise.all(keys.slice(0, excess).map((key) => cache.delete(key)));
};

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('samikaran-media-') && key !== IMG_CACHE)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (!isCacheableImageRequest(event.request)) return;

  event.respondWith(
    caches.open(IMG_CACHE).then(async (cache) => {
      const cached = await cache.match(event.request);
      if (cached) {
        return cached;
      }

      try {
        const response = await fetch(event.request);
        if (response && (response.ok || response.type === 'opaque')) {
          cache.put(event.request, response.clone()).then(() => pruneCache(cache)).catch(() => {});
        }
        return response;
      } catch (err) {
        if (cached) return cached;
        throw err;
      }
    })
  );
});
