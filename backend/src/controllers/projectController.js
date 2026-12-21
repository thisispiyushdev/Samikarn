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

const formatProjectCompactFromRow = (project, req, includeGalleryUrls = false) => {
  const baseUrl = getBaseUrl(req);
  const v = getImageVersion('project', project.id, project.created_at);
  const width = Math.min(1440, Math.max(320, parseInt(req.query.w, 10) || 800));
  const compact = {
    ...project,
    image:
      typeof project.image === 'string' && /^https?:\/\//i.test(project.image)
        ? project.image
        : `${baseUrl}/api/projects/${project.id}/image?w=${width}&v=${v}`,
  };

  if (includeGalleryUrls) {
    const rawGallery = Array.isArray(project.gallery) ? project.gallery : [];
    compact.gallery = rawGallery.map((entry, idx) =>
      isDataUrl(entry)
        ? `${baseUrl}/api/projects/${project.id}/gallery/${idx}?w=1200&v=${versionTag(project, entry)}`
        : entry
    );
  } else {
    delete compact.gallery;
  }

  return compact;
};

export const listProjects = async (req, res) => {
  const isCompact = req.query.compact === '1' || req.query.format === 'urls';

  if (isCompact && req.query.includeGallery !== '1') {
    // NEVER select multi-MB `image` or `gallery` base64 columns in list queries!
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
  const { data: project, error } = await supabase.from('projects').select('*').eq('id', id).single();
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
  if (error || !project || !project.image) {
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
  const { data: project, error } = await supabase
    .from('projects')
    .select('id, gallery')
    .eq('id', id)
    .single();
  if (error || !project || !Array.isArray(project.gallery) || !project.gallery[idx]) {
    return res.status(404).json({ success: false, message: 'Image not found' });
  }
  return sendDataUrlImage(req, res, project.gallery[idx], `project_${id}_gal_${idx}`);
};

export const createProject = async (req, res) => {
  const { data: project, error } = await supabase.from('projects').insert([req.body]).select().single();
  if (error) return res.status(500).json({ success: false, message: error.message });
  if (project?.id) bumpImageVersion('project', project.id);
  return res.status(201).json({ success: true, project });
};

export const updateProject = async (req, res) => {
  const { id } = req.params;
  const { data: project, error } = await supabase.from('projects').update(req.body).eq('id', id).select().single();
  if (error) return res.status(500).json({ success: false, message: error.message });
  clearImageCacheByPrefix(`project_${id}_`);
  bumpImageVersion('project', id);
  return res.status(200).json({ success: true, project });
};

export const deleteProject = async (req, res) => {
  const { id } = req.params;
  const { error } = await supabase.from('projects').delete().eq('id', id);
  if (error) return res.status(500).json({ success: false, message: error.message });
  clearImageCacheByPrefix(`project_${id}_`);
  return res.status(200).json({ success: true });
};
