import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { supabase } from '../config/supabase.js';
import {
  bumpImageVersion,
  clearImageCacheByPrefix,
  getBaseUrl,
  getImageVersion,
  isDataUrl,
  sendDataUrlImage,
  trySendCachedImage,
} from '../utils/imageResponse.js';
import { invalidateBootstrapSnapshot } from '../utils/cacheWarmer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataFilePath = path.join(__dirname, '../../data/testimonials.json');

const isSelfAvatarProxyUrl = (val, id) =>
  typeof val === 'string' && val.includes(`/api/testimonials/${id}/avatar`);

const isBlobUrl = (val) => typeof val === 'string' && val.startsWith('blob:');

const readLocalFallback = () => {
  try {
    if (!fs.existsSync(dataFilePath)) return [];
    const data = fs.readFileSync(dataFilePath, 'utf8');
    const parsed = JSON.parse(data);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

// Supabase `public.testimonials` is the single source of truth so edits and deletes
// NEVER resurrect stale seed rows from backend/data/testimonials.json.
export const loadMergedTestimonials = async () => {
  const { data, error } = await supabase
    .from('testimonials')
    .select('id, name, role, text, avatar, is_active, created_at')
    .order('created_at', { ascending: false });

  if (!error && Array.isArray(data)) {
    return data;
  }

  console.error('Supabase testimonials fetch failed:', error?.message || error);
  return [];
};

export const formatTestimonialsCompact = (rows, baseUrl) =>
  (rows || []).map((t) => {
    if (t.avatar && isDataUrl(t.avatar)) {
      return {
        ...t,
        avatar: `${baseUrl}/api/testimonials/${t.id}/avatar?w=120&v=${getImageVersion('testimonial', t.id, t.created_at)}`,
      };
    }
    return t;
  });

export const listTestimonials = async (req, res) => {
  // Always serve fresh DB rows so edits/deletes show immediately on localhost & live site.
  res.set('Cache-Control', 'no-store');
  try {
    const { data, error } = await supabase
      .from('testimonials')
      .select('id, name, role, text, avatar, is_active, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(500).json({ success: false, message: error.message });
    }

    const testimonials = data || [];
    const isCompact = req.query.compact === '1' || req.query.format === 'urls';
    if (isCompact) {
      return res.json({
        success: true,
        testimonials: formatTestimonialsCompact(testimonials, getBaseUrl(req)),
      });
    }
    return res.json({ success: true, testimonials });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getTestimonialAvatar = async (req, res) => {
  try {
    const { id } = req.params;
    if (trySendCachedImage(req, res, `testimonial_${id}`)) {
      return;
    }

    let item = null;
    try {
      const { data } = await supabase
        .from('testimonials')
        .select('id, avatar')
        .eq('id', id)
        .maybeSingle();
      if (data?.avatar) item = data;
    } catch {
      // fall through to local lookup only for legacy cached URLs
    }

    if (!item) {
      const local = readLocalFallback().find((t) => String(t.id) === String(id));
      if (local?.avatar) item = local;
    }

    if (!item || !item.avatar) {
      return res.status(404).json({ success: false, message: 'Avatar not found' });
    }
    return sendDataUrlImage(req, res, item.avatar, `testimonial_${id}`);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createTestimonial = async (req, res) => {
  try {
    const { name, role, text, avatar, is_active } = req.body;

    if (!name?.trim() || !text?.trim()) {
      return res.status(400).json({ success: false, message: 'Name and text are required' });
    }
    if (isBlobUrl(avatar)) {
      return res.status(400).json({
        success: false,
        message: 'Avatar image is still processing. Please wait a second and try again.',
      });
    }

    const activeFlag = is_active !== undefined ? Boolean(is_active) : true;
    const { data, error } = await supabase
      .from('testimonials')
      .insert([
        {
          name: name.trim(),
          role: (role || '').trim(),
          text: text.trim(),
          avatar: avatar || '',
          is_active: activeFlag,
        },
      ])
      .select()
      .single();

    if (error) {
      return res.status(500).json({ success: false, message: error.message });
    }

    bumpImageVersion('testimonial', data.id);
    invalidateBootstrapSnapshot();
    return res.status(201).json({
      success: true,
      testimonial: data,
      message: 'Testimonial created successfully',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateTestimonial = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, role, text, avatar, is_active } = req.body;

    const updates = {};
    if (name !== undefined) updates.name = String(name).trim();
    if (role !== undefined) updates.role = String(role).trim();
    if (text !== undefined) updates.text = String(text).trim();
    if (is_active !== undefined) updates.is_active = Boolean(is_active);

    if (avatar !== undefined) {
      if (isBlobUrl(avatar)) {
        return res.status(400).json({
          success: false,
          message: 'Avatar image is still processing. Please wait a second and try again.',
        });
      }
      // Never overwrite stored base64 avatar with the compact proxy URL itself
      if (!isSelfAvatarProxyUrl(avatar, id)) {
        updates.avatar = avatar || '';
      }
    }

    const { data, error } = await supabase
      .from('testimonials')
      .update(updates)
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
    if (!data) {
      return res.status(404).json({ success: false, message: 'Testimonial not found in database' });
    }

    if (updates.avatar !== undefined) {
      clearImageCacheByPrefix(`testimonial_${id}_`);
      bumpImageVersion('testimonial', id);
    }
    invalidateBootstrapSnapshot();

    return res.json({
      success: true,
      testimonial: data,
      message: 'Testimonial updated successfully',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteTestimonial = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from('testimonials').delete().eq('id', id);

    if (error) {
      return res.status(500).json({ success: false, message: error.message });
    }

    clearImageCacheByPrefix(`testimonial_${id}_`);
    invalidateBootstrapSnapshot();
    return res.json({ success: true, message: 'Testimonial deleted from database' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
