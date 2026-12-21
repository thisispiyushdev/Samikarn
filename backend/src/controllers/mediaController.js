import { supabase } from '../config/supabase.js';
import {
  clearImageCacheByPrefix,
  getBaseUrl,
  isDataUrl,
  sendDataUrlImage,
  trySendCachedImage,
  versionTag,
} from '../utils/imageResponse.js';

export const listMedia = async (req, res) => {
  try {
    const isCompact = req.query.compact === '1' || req.query.format === 'urls';
    const { data: media, error } = await supabase
      .from('media')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(500).json({ success: false, message: error.message });
    }

    if (isCompact) {
      const baseUrl = getBaseUrl(req);
      const width = Math.min(1600, Math.max(320, parseInt(req.query.w, 10) || 1440));
      const compactMedia = (media || []).map((item) => {
        const rawImg = item.mainImage || item.url || '';
        const imageUrl = !rawImg
          ? ''
          : isDataUrl(rawImg)
            ? `${baseUrl}/api/media/${item.id}/image?w=${width}&v=${versionTag(item, rawImg)}`
            : rawImg;
        return {
          ...item,
          mainImage: imageUrl,
          url: imageUrl,
          gallery: Array.isArray(item.gallery) ? [] : item.gallery,
        };
      });
      return res.status(200).json({ success: true, media: compactMedia });
    }

    return res.status(200).json({ success: true, media: media || [] });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getMediaImage = async (req, res) => {
  const { id } = req.params;
  if (trySendCachedImage(req, res, `media_${id}`)) {
    return;
  }

  const { data: item, error } = await supabase
    .from('media')
    .select('id, mainImage, url')
    .eq('id', id)
    .single();

  const rawImg = item?.mainImage || item?.url;
  if (error || !rawImg) {
    return res.status(404).json({ success: false, message: 'Image not found' });
  }

  return sendDataUrlImage(req, res, rawImg, `media_${id}`);
};

export const createMedia = async (req, res) => {
  try {
    const { title, type, category, description, mainImage, url, gallery, link } = req.body;
    const img = mainImage || url || '';
    const payload = {
      title: title || '',
      type: type || 'image',
      category: category || 'general',
      description: description || '',
      mainImage: img,
      url: url || img,
      gallery: Array.isArray(gallery) ? gallery : [],
      link: link || '',
    };
    const { data: media, error } = await supabase
      .from('media')
      .insert([payload])
      .select()
      .single();

    if (error) return res.status(500).json({ success: false, message: error.message });
    return res.status(201).json({ success: true, media, message: 'Media created' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateMedia = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, type, category, description, mainImage, url, gallery, link } = req.body;
    const updates = {};
    if (title !== undefined) updates.title = title;
    if (type !== undefined) updates.type = type;
    if (category !== undefined) updates.category = category;
    if (description !== undefined) updates.description = description;
    if (link !== undefined) updates.link = link;
    if (gallery !== undefined) updates.gallery = gallery;
    if (mainImage !== undefined || url !== undefined) {
      const img = mainImage || url || '';
      updates.mainImage = img;
      updates.url = url || img;
    }

    const { data: media, error } = await supabase
      .from('media')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) return res.status(500).json({ success: false, message: error.message });
    clearImageCacheByPrefix(`media_${id}_`);
    return res.status(200).json({ success: true, media, message: 'Media updated' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteMedia = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from('media').delete().eq('id', id);
    if (error) return res.status(500).json({ success: false, message: error.message });
    clearImageCacheByPrefix(`media_${id}_`);
    return res.status(200).json({ success: true, message: 'Media deleted' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
