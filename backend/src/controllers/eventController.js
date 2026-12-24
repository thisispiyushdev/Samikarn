import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { supabase } from '../config/supabase.js';
import {
  DEFAULT_EVENT_DATA,
  EVENT_JSON_SCHEMA,
  EVENT_SQL_SCHEMA,
} from '../data/defaultEvent.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.join(__dirname, '../../data');
const eventsFilePath = path.join(dataDir, 'events.json');
const registrationsFilePath = path.join(dataDir, 'event_registrations.json');

const readJsonFile = (filePath, fallback) => {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
};

const writeJsonFile = (filePath, data) => {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
};

const slugify = (val) =>
  String(val || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'event';

const sanitizePhotos = (photos) =>
  Array.isArray(photos)
    ? photos
        .map((p) =>
          typeof p === 'string'
            ? { url: p.trim(), caption: '' }
            : { url: String(p?.url || '').trim(), caption: String(p?.caption || '').trim() }
        )
        .filter((p) => p.url && !p.url.startsWith('blob:'))
    : [];

const normalizeEvent = (incoming, fallbackSlug = 'udaan') => {
  const base = fallbackSlug === 'udaan' ? DEFAULT_EVENT_DATA : {
    ...DEFAULT_EVENT_DATA,
    slug: fallbackSlug,
    isFeatured: false,
    showInNavbar: false,
    aboutParagraphs: [],
    overview: [],
    objectives: [],
    categories: [],
    trainers: [],
    trainersNote: '',
    howItWorks: [],
    schedule: [],
    whoCanParticipate: [],
    whoCanParticipateNote: '',
    learningResources: [],
    mediaPresence: [],
    faqs: [],
    photos: [],
  };

  const slug = slugify(incoming.slug || fallbackSlug || incoming.title);
  const title = String(incoming.title || base.title || 'New Event').trim();
  return {
    ...base,
    ...incoming,
    slug,
    title,
    navLabel: String(incoming.navLabel || title).trim(),
    isActive: incoming.isActive !== false,
    isFeatured: Boolean(incoming.isFeatured),
    showInNavbar: incoming.showInNavbar !== undefined ? Boolean(incoming.showInNavbar) : Boolean(incoming.isFeatured),
    showInImpact: incoming.showInImpact !== false,
    showInMedia: incoming.showInMedia !== false,
    photos: sanitizePhotos(incoming.photos),
  };
};

const isMissingTableError = (error) => {
  if (!error) return false;
  const code = error.code || '';
  const msg = (error.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('schema cache')
  );
};

const loadAllEventsInternal = async () => {
  try {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('is_featured', { ascending: false })
      .order('updated_at', { ascending: false });

    if (!error && Array.isArray(data) && data.length > 0) {
      return {
        storage: 'supabase',
        events: data.map((row) =>
          normalizeEvent({ ...(row.content || {}), slug: row.slug, isFeatured: row.is_featured, isActive: row.is_active, showInNavbar: row.show_in_navbar, showInImpact: row.show_in_impact, showInMedia: row.show_in_media }, row.slug)
        ),
      };
    }

    if (error && !isMissingTableError(error)) {
      console.warn('events supabase read warning:', error.message);
    }
  } catch (err) {
    console.warn('events read fallback:', err.message);
  }

  const localEvents = readJsonFile(eventsFilePath, null);
  if (Array.isArray(localEvents) && localEvents.length > 0) {
    return {
      storage: 'local',
      events: localEvents.map((e) => normalizeEvent(e, e.slug)),
    };
  }

  return {
    storage: 'default',
    events: [normalizeEvent(DEFAULT_EVENT_DATA, 'udaan')],
  };
};

const saveEventsLocal = (events) => {
  writeJsonFile(eventsFilePath, events);
};

export const getEventSchema = (req, res) => {
  return res.status(200).json({
    success: true,
    schema: EVENT_JSON_SCHEMA,
    defaultTemplate: DEFAULT_EVENT_DATA,
    sql: EVENT_SQL_SCHEMA,
  });
};

export const listEvents = async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const { events, storage } = await loadAllEventsInternal();
    let result = events;

    if (req.query.activeOnly === '1') {
      result = result.filter((e) => e.isActive !== false);
    }
    if (req.query.placement === 'impact') {
      result = result.filter((e) => e.isActive !== false && e.showInImpact !== false);
    }
    if (req.query.placement === 'media') {
      result = result.filter((e) => e.isActive !== false && e.showInMedia !== false);
    }
    if (req.query.placement === 'navbar') {
      result = result.filter((e) => e.isActive !== false && e.showInNavbar !== false);
    }

    return res.status(200).json({ success: true, events: result, storage });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const pickNavbarEvent = (events = []) =>
  events.find((e) => e.isActive !== false && e.isFeatured && e.showInNavbar !== false) ||
  events.find((e) => e.isActive !== false && e.showInNavbar !== false) ||
  null;

export const getFeaturedEvent = async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const { events, storage } = await loadAllEventsInternal();
    const navbarEvent = pickNavbarEvent(events);
    const featured =
      navbarEvent ||
      events.find((e) => e.isFeatured && e.isActive !== false) ||
      events.find((e) => e.isActive !== false) ||
      events[0] ||
      DEFAULT_EVENT_DATA;

    return res.status(200).json({
      success: true,
      event: featured,
      navbarEvent,
      storage,
    });
  } catch (err) {
    return res.status(200).json({
      success: true,
      event: DEFAULT_EVENT_DATA,
      navbarEvent: DEFAULT_EVENT_DATA.showInNavbar !== false && DEFAULT_EVENT_DATA.isActive !== false ? DEFAULT_EVENT_DATA : null,
      storage: 'default',
    });
  }
};

export const getEventBySlug = async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const targetSlug = slugify(req.params.slug);
    const { events, storage } = await loadAllEventsInternal();
    const match = events.find((e) => slugify(e.slug) === targetSlug);
    if (!match) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }
    return res.status(200).json({ success: true, event: match, storage });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const upsertEventRecord = async (eventObj) => {
  const now = new Date().toISOString();
  try {
    if (eventObj.isFeatured) {
      await supabase.from('events').update({ is_featured: false }).neq('slug', eventObj.slug);
    }

    const row = {
      slug: eventObj.slug,
      title: eventObj.title,
      is_active: eventObj.isActive,
      is_featured: eventObj.isFeatured,
      show_in_navbar: eventObj.showInNavbar,
      show_in_impact: eventObj.showInImpact,
      show_in_media: eventObj.showInMedia,
      content: eventObj,
      updated_at: now,
    };

    const { data, error } = await supabase
      .from('events')
      .upsert([row], { onConflict: 'slug' })
      .select()
      .single();

    if (!error && data) {
      return { storage: 'supabase', updatedAt: data.updated_at };
    }
    if (error && !isMissingTableError(error)) {
      console.warn('events upsert warning:', error.message);
    }
  } catch (err) {
    console.warn('events upsert fallback:', err.message);
  }

  const { events } = await loadAllEventsInternal();
  const next = events
    .filter((e) => e.slug !== eventObj.slug)
    .map((e) => (eventObj.isFeatured ? { ...e, isFeatured: false } : e));
  next.unshift(eventObj);
  saveEventsLocal(next);
  return { storage: 'local', updatedAt: now };
};

export const createEvent = async (req, res) => {
  try {
    const incoming = req.body?.event || req.body;
    if (!incoming?.title?.trim()) {
      return res.status(400).json({ success: false, message: 'Event title is required.' });
    }
    const eventObj = normalizeEvent(incoming, slugify(incoming.slug || incoming.title));
    const { events } = await loadAllEventsInternal();
    if (events.some((e) => e.slug === eventObj.slug)) {
      return res.status(409).json({
        success: false,
        message: `An event with slug "${eventObj.slug}" already exists.`,
      });
    }

    const saved = await upsertEventRecord(eventObj);
    const photoWarning =
      eventObj.photos.length < 2
        ? ' Note: add at least 2 photos in the Photos tab for best display on Event, Impact, and Media pages.'
        : '';

    return res.status(201).json({
      success: true,
      event: eventObj,
      ...saved,
      message:
        saved.storage === 'local'
          ? `Event created locally. Run the events SQL in Supabase to persist across deployments.${photoWarning}`
          : `Event created successfully.${photoWarning}`,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const updateFeaturedEvent = async (req, res) => {
  try {
    const incoming = req.body?.event || req.body;
    if (!incoming || typeof incoming !== 'object' || !incoming.title) {
      return res.status(400).json({
        success: false,
        message: 'Valid event content with a title is required.',
      });
    }

    const routeSlug = req.params.slug ? slugify(req.params.slug) : '';
    const nextSlug = slugify(incoming.slug || routeSlug || 'udaan');
    const eventObj = normalizeEvent({ ...incoming, slug: nextSlug }, nextSlug);

    // Handle slug rename cleanly in local/Supabase store
    if (routeSlug && routeSlug !== nextSlug) {
      await supabase.from('events').delete().eq('slug', routeSlug);
      const local = readJsonFile(eventsFilePath, []);
      if (Array.isArray(local) && local.length > 0) {
        saveEventsLocal(local.filter((e) => e.slug !== routeSlug));
      }
    }

    const saved = await upsertEventRecord(eventObj);
    const photoWarning =
      eventObj.photos.length < 2
        ? ' (Tip: add at least 2 photos in the Photos tab.)'
        : '';

    return res.status(200).json({
      success: true,
      event: eventObj,
      ...saved,
      message:
        saved.storage === 'local'
          ? `Event saved locally. Run the events SQL in Supabase to persist across deployments.${photoWarning}`
          : `Event saved successfully.${photoWarning}`,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const updateEventVisibility = async (req, res) => {
  try {
    const targetSlug = slugify(req.params.slug);
    const patch = req.body || {};
    const { events } = await loadAllEventsInternal();
    const current = events.find((e) => slugify(e.slug) === targetSlug);
    if (!current) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    const nextFlags = {};
    if (typeof patch.isActive === 'boolean') nextFlags.isActive = patch.isActive;
    if (typeof patch.isFeatured === 'boolean') nextFlags.isFeatured = patch.isFeatured;
    if (typeof patch.showInNavbar === 'boolean') nextFlags.showInNavbar = patch.showInNavbar;
    if (typeof patch.showInImpact === 'boolean') nextFlags.showInImpact = patch.showInImpact;
    if (typeof patch.showInMedia === 'boolean') nextFlags.showInMedia = patch.showInMedia;

    const updated = normalizeEvent({ ...current, ...nextFlags, slug: targetSlug }, targetSlug);
    const saved = await upsertEventRecord(updated);
    const refreshed = await loadAllEventsInternal();
    const navbarEvent = pickNavbarEvent(refreshed.events);

    return res.status(200).json({
      success: true,
      event: updated,
      navbarEvent,
      ...saved,
      message:
        saved.storage === 'local'
          ? 'Visibility updated locally.'
          : 'Visibility updated live!',
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const deleteEvent = async (req, res) => {
  try {
    const targetSlug = slugify(req.params.slug);
    await supabase.from('events').delete().eq('slug', targetSlug);
    const { events } = await loadAllEventsInternal();
    const remaining = events.filter((e) => e.slug !== targetSlug);
    if (remaining.length > 0 && !remaining.some((e) => e.isFeatured)) {
      remaining[0].isFeatured = true;
      remaining[0].showInNavbar = true;
    }
    saveEventsLocal(remaining);
    return res.status(200).json({ success: true, events: remaining });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const submitRegistration = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      institution = '',
      category = '',
      city = '',
      interests = '',
      message = '',
      eventSlug = '',
    } = req.body || {};

    if (!name?.trim() || !email?.trim() || !phone?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Full name, email address, and phone number are required.',
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      });
    }

    const record = {
      event_slug: slugify(eventSlug || 'udaan'),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      institution: institution.trim(),
      category: category.trim(),
      city: city.trim(),
      interests: interests.trim(),
      message: message.trim(),
    };

    const { data, error } = await supabase
      .from('event_registrations')
      .insert([record])
      .select()
      .single();

    if (!error && data) {
      return res.status(201).json({
        success: true,
        registration: data,
        storage: 'supabase',
        message: 'Registration received successfully!',
      });
    }

    const existing = readJsonFile(registrationsFilePath, []);
    const localRecord = {
      id: crypto.randomUUID(),
      ...record,
      created_at: new Date().toISOString(),
    };
    existing.unshift(localRecord);
    writeJsonFile(registrationsFilePath, existing);

    return res.status(201).json({
      success: true,
      registration: localRecord,
      storage: 'local',
      message: 'Registration received successfully!',
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const listRegistrations = async (req, res) => {
  try {
    const slugFilter = req.query.slug ? slugify(req.query.slug) : '';
    const { data, error } = await supabase
      .from('event_registrations')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      const rows = slugFilter ? data.filter((r) => r.event_slug === slugFilter) : data;
      return res.status(200).json({ success: true, registrations: rows, storage: 'supabase' });
    }

    const localRows = readJsonFile(registrationsFilePath, []);
    const rows = slugFilter ? localRows.filter((r) => r.event_slug === slugFilter) : localRows;
    return res.status(200).json({ success: true, registrations: rows, storage: 'local' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const deleteRegistration = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase
      .from('event_registrations')
      .delete()
      .eq('id', id);

    if (!error) {
      return res.status(200).json({ success: true });
    }

    const existing = readJsonFile(registrationsFilePath, []);
    writeJsonFile(
      registrationsFilePath,
      existing.filter((row) => String(row.id) !== String(id))
    );
    return res.status(200).json({ success: true, storage: 'local' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
