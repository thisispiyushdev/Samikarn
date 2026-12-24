import { supabase } from '../config/supabase.js';
import {
  getBaseUrl,
  getImageVersion,
  isDataUrl,
  prewarmDataUrlImage,
  versionTag,
} from './imageResponse.js';
import {
  formatTestimonialsCompact,
  loadMergedTestimonials,
} from '../controllers/testimonialController.js';

let snapshot = null;
let snapshotTimestamp = 0;
let warmInProgress = null;
let lastWarmAt = 0;

const SNAPSHOT_TTL_MS = 10 * 60 * 1000; // 10 minutes fresh
const WARM_COOLDOWN_MS = 60 * 1000; // Avoid re-warming more than once/min

const formatSnapshotForHost = (raw, baseUrl, mw = 1440, gw = 800) => {
  const media = (raw.media || []).map((item) => {
    const imageUrl = `${baseUrl}/api/media/${item.id}/image?w=${mw}&v=${getImageVersion('media', item.id, item.created_at)}`;
    return { ...item, mainImage: imageUrl, url: imageUrl, gallery: [] };
  });

  const gallery = (raw.gallery || []).map((item) => ({
    ...item,
    image: `${baseUrl}/api/gallery/${item.id}/image?w=${gw}&v=${getImageVersion('gallery', item.id, item.created_at)}`,
  }));

  const projects = (raw.projects || []).map((p) => ({
    ...p,
    image: `${baseUrl}/api/projects/${p.id}/image?w=800&v=${getImageVersion('project', p.id, p.created_at)}`,
  }));

  const testimonials = formatTestimonialsCompact(raw.testimonials || [], baseUrl);

  return {
    settings: raw.settings,
    causes: raw.causes || [],
    media,
    gallery,
    projects,
    testimonials,
  };
};

export const invalidateBootstrapSnapshot = () => {
  snapshotTimestamp = 0;
};

export const getBootstrapPayload = async (req) => {
  const baseUrl = getBaseUrl(req);
  const mw = Math.min(1600, Math.max(400, parseInt(req.query.mw, 10) || 1440));
  const gw = Math.min(1200, Math.max(320, parseInt(req.query.gw, 10) || 800));

  const isFresh = snapshot && Date.now() - snapshotTimestamp < SNAPSHOT_TTL_MS;
  if (isFresh) {
    return formatSnapshotForHost(snapshot, baseUrl, mw, gw);
  }

  // Trigger a fast metadata-only refresh (ZERO base64 blobs!)
  await refreshMetadataSnapshot();
  // Kick off background image pre-warm if stale
  if (Date.now() - lastWarmAt > WARM_COOLDOWN_MS) {
    warmImageCaches().catch(() => {});
  }
  return formatSnapshotForHost(snapshot || {}, baseUrl, mw, gw);
};

export const refreshMetadataSnapshot = async () => {
  const [settingsRes, mediaRes, galleryRes, projectsRes, causesRes, testimonials] =
    await Promise.all([
      supabase.from('settings').select('*').maybeSingle(),
      supabase
        .from('media')
        .select('id, title, type, category, description, link, created_at')
        .order('created_at', { ascending: false }),
      supabase
        .from('moments_gallery')
        .select('id, title, description, is_active, sort_order, created_at')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false }),
      supabase
        .from('projects')
        .select('id, title, description, status, date, location, stats, created_at')
        .order('created_at', { ascending: false }),
      supabase
        .from('causes')
        .select('*')
        .eq('is_active', true),
      loadMergedTestimonials(),
    ]);

  const sDoc = settingsRes?.data || {};
  const settings = {
    ...sDoc,
    impactStats: sDoc.impact_stats || {
      studentsReached: '1650+',
      institutions: '14+',
      workshops: '20+',
    },
  };
  delete settings.impact_stats;

  snapshot = {
    settings,
    media: mediaRes?.data || [],
    gallery: galleryRes?.data || [],
    projects: projectsRes?.data || [],
    causes: causesRes?.data || [],
    testimonials: testimonials || [],
  };
  snapshotTimestamp = Date.now();
  return snapshot;
};

// Sequentially pre-encode DB images into RAM/disk cache so real users NEVER wait for cold sharp runs
export const warmImageCaches = async () => {
  if (warmInProgress) return warmInProgress;
  warmInProgress = (async () => {
    const t0 = Date.now();
    try {
      const meta = await refreshMetadataSnapshot();
      lastWarmAt = Date.now();

      // 1. Warm media hero images (desktop + mobile) sequentially
      for (const m of meta.media || []) {
        const v = getImageVersion('media', m.id, m.created_at);
        const { data } = await supabase
          .from('media')
          .select('id, mainImage, url')
          .eq('id', m.id)
          .maybeSingle();
        const raw = data?.mainImage || data?.url;
        if (isDataUrl(raw)) {
          await prewarmDataUrlImage(raw, `media_${m.id}`, 1440, v, 74);
          await prewarmDataUrlImage(raw, `media_${m.id}`, 800, v, 72);
        }
      }

      // 2. Warm gallery images (w=800) sequentially
      for (const g of meta.gallery || []) {
        const v = getImageVersion('gallery', g.id, g.created_at);
        const { data } = await supabase
          .from('moments_gallery')
          .select('id, image')
          .eq('id', g.id)
          .maybeSingle();
        if (isDataUrl(data?.image)) {
          await prewarmDataUrlImage(data.image, `gallery_${g.id}`, 800, v, 74);
        }
      }

      // 3. Warm project covers (w=800, w=960) & valid gallery thumbs (w=720)
      for (const p of meta.projects || []) {
        const v = getImageVersion('project', p.id, p.created_at);
        const { data } = await supabase
          .from('projects')
          .select('id, image, gallery')
          .eq('id', p.id)
          .maybeSingle();
        if (isDataUrl(data?.image)) {
          await prewarmDataUrlImage(data.image, `project_${p.id}_cover`, 800, v, 74);
          await prewarmDataUrlImage(data.image, `project_${p.id}_cover`, 960, v, 74);
        }
        const gal = Array.isArray(data?.gallery) ? data.gallery : [];
        for (let idx = 0; idx < gal.length; idx += 1) {
          if (isDataUrl(gal[idx])) {
            const ev = versionTag(p, gal[idx]);
            await prewarmDataUrlImage(gal[idx], `project_${p.id}_gal_${idx}`, 720, ev, 74);
          }
        }
      }

      // 4. Warm testimonial avatars (w=120)
      for (const t of meta.testimonials || []) {
        if (isDataUrl(t.avatar)) {
          const v = getImageVersion('testimonial', t.id, t.created_at);
          await prewarmDataUrlImage(t.avatar, `testimonial_${t.id}`, 120, v, 76);
        }
      }

      console.log(`[cacheWarmer] warmed all media/gallery/projects/avatars in ${Date.now() - t0}ms`);
    } catch (err) {
      console.warn('[cacheWarmer] warning:', err.message);
    } finally {
      warmInProgress = null;
    }
  })();
  return warmInProgress;
};
