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

const isDeadBlobUrl = (val) => typeof val === 'string' && val.startsWith('blob:');
const isValidImageValue = (val) =>
  typeof val === 'string' && val.trim().length > 0 && !isDeadBlobUrl(val);

// Coalesce concurrent gallery image requests for the same project into 1 Supabase query
const inFlightGalleryLoads = new Map();
const fetchProjectGalleryOnce = (id) => {
  if (inFlightGalleryLoads.has(id)) return inFlightGalleryLoads.get(id);
  const promise = (async () => {
    try {
      return await supabase
        .from('projects')
        .select('id, gallery')
        .eq('id', id)
        .single();
    } finally {
      inFlightGalleryLoads.delete(id);
    }
  })();
  inFlightGalleryLoads.set(id, promise);
  return promise;
};

const formatProjectCompactFromRow = (project, req, includeGalleryUrls = false) => {
  const baseUrl = getBaseUrl(req);
  const v = getImageVersion('project', project.id, project.created_at);
  const coverWidth = Math.min(1440, Math.max(320, parseInt(req.query.w, 10) || 960));
  const thumbWidth = Math.min(1200, Math.max(320, parseInt(req.query.gw, 10) || 720));

  const compact = {
    ...project,
    image: isDeadBlobUrl(project.image)
      ? ''
      : typeof project.image === 'string' && /^https?:\/\//i.test(project.image)
        ? project.image
        : `${baseUrl}/api/projects/${project.id}/image?w=${coverWidth}&v=${v}`,
  };

  if (includeGalleryUrls) {
    const rawGallery = Array.isArray(project.gallery) ? project.gallery : [];
    compact.gallery = rawGallery
      .map((entry, idx) => {
        if (!isValidImageValue(entry)) return null;
        if (isDataUrl(entry)) {
          const ev = versionTag(project, entry);
          return {
            index: idx,
            url: `${baseUrl}/api/projects/${project.id}/gallery/${idx}?w=${thumbWidth}&v=${ev}`,
            fullUrl: `${baseUrl}/api/projects/${project.id}/gallery/${idx}?w=1400&v=${ev}`,
          };
        }
        return { index: idx, url: entry, fullUrl: entry };
      })
      .filter(Boolean);
    // Keep string list too for any older consumer expecting URL strings
    compact.galleryUrls = compact.gallery.map((g) => g.url);
    compact.skippedInvalidImages = rawGallery.length - compact.gallery.length;
  } else {
    delete compact.gallery;
  }

  return compact;
};

const sanitizeProjectBody = (body = {}) => {
  const cleaned = { ...body };
  if (isDeadBlobUrl(cleaned.image)) {
    delete cleaned.image;
  }
  if (Array.isArray(cleaned.gallery)) {
    cleaned.gallery = cleaned.gallery.filter(isValidImageValue);
  }
  return cleaned;
};

export const listProjects = async (req, res) => {
  const isCompact = req.query.compact === '1' || req.query.format === 'urls';

  if (isCompact && req.query.includeGallery !== '1') {
    const { data: projects, error } = await supabase
      .from('projects')
      .select('id, title, description, status, date, location, stats, created_at')
      .order('created_at', { ascending: false });
    if (error) return res.status(500).json({ success: false, message: error.message });

    const compactProjects = (projects || []).map((p) =>
      formatProjectCompactFromRow(p, req, false)
    );
    return res.status(200).json({ success: true, projects: compactProjects });
  }

  const { data: projects, error } = await supabase
    .from('projects')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) return res.status(500).json({ success: false, message: error.message });

  if (isCompact) {
    return res.status(200).json({
      success: true,
      projects: (projects || []).map((p) => formatProjectCompactFromRow(p, req, true)),
    });
  }

  return res.status(200).json({ success: true, projects });
};

export const getProject = async (req, res) => {
  const { id } = req.params;
  const isCompact = req.query.compact === '1' || req.query.format === 'urls';
  const { data: project, error } = await supabase
    .from('projects')
    .select('*')
    .eq('id', id)
    .single();
  if (error || !project) return res.status(404).json({ success: false, message: 'Not found' });
  return res.status(200).json({
    success: true,
    project: isCompact ? formatProjectCompactFromRow(project, req, true) : project,
  });
};

export const getProjectImage = async (req, res) => {
  const { id } = req.params;
  if (trySendCachedImage(req, res, `project_${id}_cover`)) {
    return;
  }
  const { data: project, error } = await supabase
    .from('projects')
    .select('id, image')
    .eq('id', id)
    .single();
  if (error || !project || !isValidImageValue(project.image)) {
    return res.status(404).json({ success: false, message: 'Image not found' });
  }
  return sendDataUrlImage(req, res, project.image, `project_${id}_cover`);
};

export const getProjectGalleryImage = async (req, res) => {
  const { id, index } = req.params;
  const idx = parseInt(index, 10);
  if (!Number.isInteger(idx) || idx < 0) {
    return res.status(400).json({ success: false, message: 'Invalid image index' });
  }
  if (trySendCachedImage(req, res, `project_${id}_gal_${idx}`)) {
    return;
  }
  const { data: project, error } = await fetchProjectGalleryOnce(id);
  const raw = Array.isArray(project?.gallery) ? project.gallery[idx] : null;
  if (error || !project || !isValidImageValue(raw)) {
    return res.status(404).json({ success: false, message: 'Image not found' });
  }
  return sendDataUrlImage(req, res, raw, `project_${id}_gal_${idx}`);
};

export const createProject = async (req, res) => {
  const payload = sanitizeProjectBody(req.body);
  const { data: project, error } = await supabase.from('projects').insert([payload]).select().single();
  if (error) return res.status(500).json({ success: false, message: error.message });
  if (project?.id) bumpImageVersion('project', project.id);
  invalidateBootstrapSnapshot();
  return res.status(201).json({ success: true, project });
};

export const updateProject = async (req, res) => {
  const { id } = req.params;
  const payload = sanitizeProjectBody(req.body);
  const { data: project, error } = await supabase.from('projects').update(payload).eq('id', id).select().single();
  if (error) return res.status(500).json({ success: false, message: error.message });
  clearImageCacheByPrefix(`project_${id}_`);
  bumpImageVersion('project', id);
  invalidateBootstrapSnapshot();
  return res.status(200).json({ success: true, project });
};

export const deleteProject = async (req, res) => {
  const { id } = req.params;
  const { error } = await supabase.from('projects').delete().eq('id', id);
  if (error) return res.status(500).json({ success: false, message: error.message });
  clearImageCacheByPrefix(`project_${id}_`);
  invalidateBootstrapSnapshot();
  return res.status(200).json({ success: true });
};
