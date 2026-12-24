import { supabase } from '../config/supabase.js';
import {
  bumpImageVersion,
  clearImageCacheByPrefix,
  getBaseUrl,
  getImageVersion,
  isDataUrl,
  sendDataUrlImage,
  trySendCachedImage,
  versionTag,
} from '../utils/imageResponse.js';
import { invalidateBootstrapSnapshot } from '../utils/cacheWarmer.js';

export const listGallery = async (req, res) => {
  const isCompact = req.query.compact === '1' || req.query.format === 'urls';

  if (isCompact) {
    // NEVER select the multi-MB base64 `image` column in compact list queries!
    let query = supabase
      .from('moments_gallery')
      .select('id, title, description, is_active, sort_order, created_at')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (req.query.includeInactive !== '1') {
      query = query.eq('is_active', true);
    }

    const { data: gallery, error } = await query;
    if (error) return res.status(500).json({ success: false, message: error.message });

    const baseUrl = getBaseUrl(req);
    const width = Math.min(1440, Math.max(320, parseInt(req.query.w, 10) || 800));
    const compactGallery = (gallery || []).map((item) => ({
      ...item,
      image: `${baseUrl}/api/gallery/${item.id}/image?w=${width}&v=${getImageVersion('gallery', item.id, item.created_at)}`,
    }));
    return res.status(200).json({ success: true, gallery: compactGallery });
  }

  const { data: gallery, error } = await supabase
    .from('moments_gallery')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });
  if (error) return res.status(500).json({ success: false, message: error.message });
  return res.status(200).json({ success: true, gallery });
};

export const getGalleryImage = async (req, res) => {
  const { id } = req.params;
  if (trySendCachedImage(req, res, `gallery_${id}`)) {
    return;
  }
  const { data: item, error } = await supabase
    .from('moments_gallery')
    .select('id, image, created_at')
    .eq('id', id)
    .single();
  if (error || !item || !item.image) {
    return res.status(404).json({ success: false, message: 'Image not found' });
  }
  return sendDataUrlImage(req, res, item.image, `gallery_${id}`);
};

export const createGallery = async (req, res) => {
  const { data: gallery, error } = await supabase.from('moments_gallery').insert([req.body]).select().single();
  if (error) return res.status(500).json({ success: false, message: error.message });
  if (gallery?.id) bumpImageVersion('gallery', gallery.id);
  invalidateBootstrapSnapshot();
  return res.status(201).json({ success: true, gallery });
};

export const updateGallery = async (req, res) => {
  const { id } = req.params;
  const { data: gallery, error } = await supabase.from('moments_gallery').update(req.body).eq('id', id).select().single();
  if (error) return res.status(500).json({ success: false, message: error.message });
  clearImageCacheByPrefix(`gallery_${id}_`);
  bumpImageVersion('gallery', id);
  invalidateBootstrapSnapshot();
  return res.status(200).json({ success: true, gallery });
};

export const deleteGallery = async (req, res) => {
  const { id } = req.params;
  const { error } = await supabase.from('moments_gallery').delete().eq('id', id);
  if (error) return res.status(500).json({ success: false, message: error.message });
  clearImageCacheByPrefix(`gallery_${id}_`);
  invalidateBootstrapSnapshot();
  return res.status(200).json({ success: true });
};
