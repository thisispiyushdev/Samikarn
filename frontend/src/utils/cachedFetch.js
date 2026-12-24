const CACHE_PREFIX = 'samikaran_cache_';
const DEFAULT_TTL = 300000; // 5 minutes fresh
const DEFAULT_MAX_STALE = 86400000; // 24 hours stale-while-revalidate

const getStorage = () => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // ignore storage access restrictions
  }
  return null;
};

const pruneOldCacheEntries = (storage) => {
  try {
    const now = Date.now();
    const keysToRemove = [];
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i);
      if (!k || !k.startsWith(CACHE_PREFIX)) continue;
      try {
        const parsed = JSON.parse(storage.getItem(k) || '{}');
        if (!parsed.timestamp || now - parsed.timestamp > DEFAULT_MAX_STALE) {
          keysToRemove.push(k);
        }
      } catch {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => storage.removeItem(k));
  } catch {
    // ignore prune errors
  }
};

const saveEntry = (storage, key, dataText) => {
  if (!storage || dataText.length > 500000) return; // Never blow up localStorage with multi-MB blobs
  try {
    storage.setItem(key, JSON.stringify({ timestamp: Date.now(), data: dataText }));
  } catch {
    pruneOldCacheEntries(storage);
    try {
      storage.setItem(key, JSON.stringify({ timestamp: Date.now(), data: dataText }));
    } catch {
      // ignore quota exceeded
    }
  }
};

const mockResponse = (dataText) => ({
  ok: true,
  status: 200,
  json: async () => JSON.parse(dataText),
  text: async () => dataText,
});

/**
 * Persistent localStorage-backed drop-in fetch with Stale-While-Revalidate.
 * Optionally accepts `options.onRevalidate(parsedJson)` to push fresh background updates.
 */
export const cachedFetch = async (url, options = {}, ttl = DEFAULT_TTL) => {
  const { onRevalidate, maxStale = DEFAULT_MAX_STALE, ...fetchOptions } = options;

  if (fetchOptions.method && fetchOptions.method.toUpperCase() !== 'GET') {
    return fetch(url, fetchOptions);
  }

  const storage = getStorage();
  const cacheKey = `${CACHE_PREFIX}${url}`;

  if (storage) {
    const raw = storage.getItem(cacheKey);
    if (raw) {
      try {
        const { timestamp, data } = JSON.parse(raw);
        const age = Date.now() - timestamp;

        if (age < ttl) {
          return mockResponse(data);
        }

        // Serve stale data immediately and revalidate in background for instant rendering
        if (age < maxStale && typeof data === 'string') {
          fetch(url, fetchOptions)
            .then(async (res) => {
              if (!res.ok) return;
              const freshText = await res.text();
              saveEntry(storage, cacheKey, freshText);
              if (typeof onRevalidate === 'function' && freshText !== data) {
                try {
                  onRevalidate(JSON.parse(freshText));
                } catch {
                  // ignore callback parsing error
                }
              }
            })
            .catch(() => {});
          return mockResponse(data);
        }
      } catch {
        storage.removeItem(cacheKey);
      }
    }
  }

  const res = await fetch(url, fetchOptions);
  if (res.ok && storage) {
    const clonedRes = res.clone();
    try {
      const dataText = await clonedRes.text();
      saveEntry(storage, cacheKey, dataText);
    } catch {
      // ignore storage errors
    }
  }

  return res;
};

export const seedCachedFetch = (url, parsedData) => {
  const storage = getStorage();
  if (!storage) return;
  try {
    saveEntry(storage, `${CACHE_PREFIX}${url}`, JSON.stringify(parsedData));
  } catch {
    // ignore seed errors
  }
};

export const clearCachedFetch = (substring = '') => {
  const storage = getStorage();
  if (!storage) return;
  const keys = [];
  for (let i = 0; i < storage.length; i += 1) {
    const k = storage.key(i);
    if (k && k.startsWith(CACHE_PREFIX) && (!substring || k.includes(substring))) {
      keys.push(k);
    }
  }
  keys.forEach((k) => storage.removeItem(k));
};
