import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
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

const readLocal = () => {
  try {
    if (!fs.existsSync(dataFilePath)) return [];
    const data = fs.readFileSync(dataFilePath, 'utf8');
    const parsed = JSON.parse(data);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeLocal = (data) => {
  try {
    const dir = path.dirname(dataFilePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(dataFilePath, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('Error writing testimonials.json', err);
  }
};

const dedupeKey = (t) =>
  `${String(t?.name || '').trim().toLowerCase()}::${String(t?.text || '').trim().slice(0, 40).toLowerCase()}`;

// Merge Supabase rows (authoritative DB reviews) with local seed/fallback rows so NO review is ever lost
export const loadMergedTestimonials = async () => {
  const localRows = readLocal();
  let dbRows = [];
  try {
    const { data, error } = await supabase
      .from('testimonials')
      .select('id, name, role, text, avatar, is_active, created_at')
      .order('created_at', { ascending: false });
    if (!error && Array.isArray(data)) {
      dbRows = data;
    }
  } catch {
    dbRows = [];
  }

  const seen = new Set();
  const merged = [];
  // Keep local custom entries first (e.g. Piyush/Vivek Verma added while Supabase was commented out),
  // then Supabase rows without duplicates
  for (const row of [...dbRows, ...localRows]) {
    const key = dedupeKey(row);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push(row);
  }
  return merged;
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
  try {
    const testimonials = await loadMergedTestimonials();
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

    // Check Supabase first (only 1 row!)
    let item = null;
    try {
      const { data } = await supabase
        .from('testimonials')
        .select('id, avatar')
        .eq('id', id)
        .maybeSingle();
      if (data?.avatar) item = data;
    } catch {
      // ignore and fall back to local
    }

    if (!item) {
      const local = readLocal().find((t) => String(t.id) === String(id));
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

    if (!name || !text) {
      return res.status(400).json({ success: false, message: 'Name and text are required' });
    }

    const activeFlag = is_active !== undefined ? is_active : true;
    const { data, error } = await supabase
      .from('testimonials')
      .insert([{ name, role: role || '', text, avatar: avatar || '', is_active: activeFlag }])
      .select()
      .single();

    if (!error && data) {
      bumpImageVersion('testimonial', data.id);
      invalidateBootstrapSnapshot();
      return res.status(201).json({ success: true, testimonial: data, message: 'Testimonial created successfully' });
    }

    const testimonials = readLocal();
    const newTestimonial = {
      id: crypto.randomUUID(),
      name,
      role: role || '',
      text,
      avatar: avatar || '',
      is_active: activeFlag,
      created_at: new Date().toISOString(),
    };
    testimonials.unshift(newTestimonial);
    writeLocal(testimonials);
    bumpImageVersion('testimonial', newTestimonial.id);

    return res.status(201).json({ success: true, testimonial: newTestimonial, message: 'Testimonial created successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateTestimonial = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, role, text, avatar, is_active } = req.body;

    const { data, error } = await supabase
      .from('testimonials')
      .update({ name, role, text, avatar, is_active })
      .eq('id', id)
      .select()
      .maybeSingle();

    clearImageCacheByPrefix(`testimonial_${id}_`);
    bumpImageVersion('testimonial', id);
    invalidateBootstrapSnapshot();

    if (!error && data) {
      return res.json({ success: true, testimonial: data, message: 'Testimonial updated successfully' });
    }

    const testimonials = readLocal();
    const index = testimonials.findIndex((t) => String(t.id) === String(id));
    if (index === -1) return res.status(404).json({ success: false, message: 'Not found' });

    testimonials[index] = { ...testimonials[index], name, role, text, avatar, is_active };
    writeLocal(testimonials);

    return res.json({ success: true, testimonial: testimonials[index], message: 'Testimonial updated successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteTestimonial = async (req, res) => {
  try {
    const { id } = req.params;
    await supabase.from('testimonials').delete().eq('id', id);
    const testimonials = readLocal();
    const filtered = testimonials.filter((t) => String(t.id) !== String(id));
    if (filtered.length !== testimonials.length) {
      writeLocal(filtered);
    }
    clearImageCacheByPrefix(`testimonial_${id}_`);
    invalidateBootstrapSnapshot();
    return res.json({ success: true, message: 'Testimonial deleted successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
