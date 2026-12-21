import { supabase } from '../config/supabase.js';
import {
  clearImageCacheByPrefix,
  getBaseUrl,
  isDataUrl,
  sendDataUrlImage,
  trySendCachedImage,
  versionTag,
} from '../utils/imageResponse.js';

export const listGallery = async (req, res) => {
  const isCompact = req.query.compact === '1' || req.query.format === 'urls';
  const selectCols = isCompact
    ? 'id, title, description, is_active, sort_order, created_at, image'
    : '*';

  let query = supabase
    .from('moments_gallery')
    .select(selectCols)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (isCompact && req.query.includeInactive !== '1') {
    query = query.eq('is_active', true);
  }

  const { data: gallery, error } = await query;
  if (error) return res.status(500).json({ success: false, message: error.message });

  if (isCompact) {
    const baseUrl = getBaseUrl(req);
    const width = Math.min(1440, Math.max(320, parseInt(req.query.w, 10) || 960));
    const compactGallery = (gallery || []).map((item) => {
      const hasImage = Boolean(item.image);
      const imageUrl = !hasImage
        ? ''
        : isDataUrl(item.image)
          ? `${baseUrl}/api/gallery/${item.id}/image?w=${width}&v=${versionTag(item, item.image)}`
          : item.image;
      const { image: _raw, ...rest } = item;
      return { ...rest, image: imageUrl };
    });
    return res.status(200).json({ success: true, gallery: compactGallery });
  }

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
  return res.status(201).json({ success: true, gallery });
};

export const updateGallery = async (req, res) => {
  const { id } = req.params;
  const { data: gallery, error } = await supabase.from('moments_gallery').update(req.body).eq('id', id).select().single();
  if (error) return res.status(500).json({ success: false, message: error.message });
  clearImageCacheByPrefix(`gallery_${id}_`);
  return res.status(200).json({ success: true, gallery });
};

export const deleteGallery = async (req, res) => {
  const { id } = req.params;
  const { error } = await supabase.from('moments_gallery').delete().eq('id', id);
  if (error) return res.status(500).json({ success: false, message: error.message });
  clearImageCacheByPrefix(`gallery_${id}_`);
  return res.status(200).json({ success: true });
};
