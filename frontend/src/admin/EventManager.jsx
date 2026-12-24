import React, { useEffect, useState } from 'react';
import {
  Save,
  Plus,
  Trash2,
  RefreshCcw,
  Download,
  ExternalLink,
  RotateCcw,
  Users,
  Calendar,
  Image as ImageIcon,
  Copy,
  Check,
  Code2,
  ArrowUp,
  ArrowDown,
  Upload,
  Loader2,
  Link2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  DEFAULT_EVENT_DATA,
  EVENT_SQL_SCHEMA,
  createBlankEvent,
} from '../data/defaultEvent';
import {
  convertToWebP,
  convertToPassportWebP,
} from '../utils/imageCompression';
import { clearCachedFetch } from '../utils/cachedFetch';

const apiBase = import.meta.env.VITE_API_BASE_URL || '';

const TABS = [
  { id: 'hero', label: 'Hero & Visibility' },
  { id: 'photos', label: 'Photos (Min 2)' },
  { id: 'about', label: 'About & Overview' },
  { id: 'categories', label: 'Categories' },
  { id: 'trainers', label: 'Trainers' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'resources', label: 'Resources & Media' },
  { id: 'faqs', label: 'FAQs' },
  { id: 'registration', label: 'Registration' },
  { id: 'submissions', label: 'Registrations' },
  { id: 'schema', label: 'Full Schema & SQL' },
];

const inputCls =
  'w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium text-gray-900 outline-none focus:bg-white focus:border-gray-900 transition-colors';

const FilePickButton = ({
  label = 'Choose File Location',
  accept = 'image/*',
  multiple = false,
  loading = false,
  onFiles,
  className = '',
}) => (
  <label
    className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer shrink-0 select-none ${
      loading ? 'opacity-70 pointer-events-none' : ''
    } ${className}`}
  >
    {loading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
    <span>{loading ? 'Converting to WebP...' : label}</span>
    <input
      type="file"
      accept={accept}
      multiple={multiple}
      className="sr-only"
      disabled={loading}
      onChange={async (e) => {
        const files = Array.from(e.target.files || []);
        e.target.value = '';
        if (files.length > 0 && onFiles) await onFiles(files);
      }}
    />
  </label>
);

const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'T';

const EventManager = ({ showToast }) => {
  const [activeTab, setActiveTab] = useState('hero');
  const [eventsList, setEventsList] = useState([DEFAULT_EVENT_DATA]);
  const [selectedSlug, setSelectedSlug] = useState('udaan');
  const [originalSlug, setOriginalSlug] = useState('udaan');
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [eventData, setEventData] = useState(DEFAULT_EVENT_DATA);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingKey, setTogglingKey] = useState('');
  const [uploadingHero, setUploadingHero] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [uploadingTrainerIdx, setUploadingTrainerIdx] = useState(-1);
  const [storageMode, setStorageMode] = useState('');
  const [registrations, setRegistrations] = useState([]);
  const [regSearch, setRegSearch] = useState('');
  const [regSlugFilter, setRegSlugFilter] = useState('all');
  const [jsonDraft, setJsonDraft] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [photoCaptionInput, setPhotoCaptionInput] = useState('');
  const token = localStorage.getItem('admin_token') || '';

  const broadcastEventUpdate = (navbarSnapshot = undefined) => {
    clearCachedFetch('/api/event');
    try {
      if (navbarSnapshot !== undefined) {
        localStorage.setItem('samikaran_navbar_event', JSON.stringify(navbarSnapshot));
      }
      localStorage.setItem('samikaran_event_version', String(Date.now()));
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new Event('samikaran:event-updated'));
  };

  const computeNavbarSnapshot = (list = []) => {
    const pick =
      list.find((e) => e.isActive !== false && e.isFeatured && e.showInNavbar !== false) ||
      list.find((e) => e.isActive !== false && e.showInNavbar !== false) ||
      null;
    return pick
      ? { show: true, label: pick.navLabel || pick.title || 'Event', slug: pick.slug || 'udaan' }
      : { show: false, label: '', slug: '' };
  };

  const loadAllEvents = async (keepSlug = '') => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/event/list?t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success && Array.isArray(data.events) && data.events.length > 0) {
        setEventsList(data.events);
        setStorageMode(data.storage || '');
        const pick =
          data.events.find((e) => e.slug === (keepSlug || selectedSlug)) ||
          data.events.find((e) => e.isFeatured) ||
          data.events[0];
        setSelectedSlug(pick.slug);
        setOriginalSlug(pick.slug);
        setEventData({ ...DEFAULT_EVENT_DATA, ...pick });
        setJsonDraft(JSON.stringify(pick, null, 2));
        setIsCreatingNew(false);
        broadcastEventUpdate(computeNavbarSnapshot(data.events));
      } else {
        setEventsList([DEFAULT_EVENT_DATA]);
        setEventData(DEFAULT_EVENT_DATA);
        setJsonDraft(JSON.stringify(DEFAULT_EVENT_DATA, null, 2));
      }
    } catch {
      showToast('Failed to load events (showing defaults)', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadRegistrations = async () => {
    try {
      const res = await fetch(`${apiBase}/api/event/registrations`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.registrations)) {
        setRegistrations(data.registrations);
      }
    } catch {
      showToast('Failed to load registrations', 'error');
    }
  };

  useEffect(() => {
    loadAllEvents();
    loadRegistrations();
  }, []);

  useEffect(() => {
    if (activeTab === 'schema') {
      setJsonDraft(JSON.stringify(eventData, null, 2));
    }
  }, [activeTab]);

  // Instant on-the-spot toggle for Active / Navbar / Impact / Media checkboxes
  const handleToggleVisibility = async (field, nextChecked, labelText) => {
    const patch =
      field === 'navbar'
        ? { isFeatured: nextChecked, showInNavbar: nextChecked }
        : { [field]: nextChecked };

    const prevEvent = eventData;
    const prevList = eventsList;
    const nextEvent = { ...eventData, ...patch };
    const nextList = eventsList.map((e) => {
      if (e.slug === originalSlug) return { ...e, ...patch };
      if (field === 'navbar' && nextChecked) return { ...e, isFeatured: false };
      return e;
    });

    setEventData(nextEvent);
    setEventsList(nextList);

    // Update Navbar & open pages immediately (0ms optimistic update)
    const optimisticNav = computeNavbarSnapshot(nextList);
    broadcastEventUpdate(optimisticNav);

    // Draft events not yet saved in backend stay local until Save Event
    if (isCreatingNew || !originalSlug) {
      showToast(`${labelText} ${nextChecked ? 'enabled' : 'hidden'} (click Create Event to save)`, 'info');
      return;
    }

    setTogglingKey(field);
    try {
      const res = await fetch(`${apiBase}/api/event/${originalSlug}/visibility`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (data.success) {
        const navSnap = Object.prototype.hasOwnProperty.call(data, 'navbarEvent')
          ? data.navbarEvent
            ? {
                show: true,
                label: data.navbarEvent.navLabel || data.navbarEvent.title || 'Event',
                slug: data.navbarEvent.slug || 'udaan',
              }
            : { show: false, label: '', slug: '' }
          : optimisticNav;
        broadcastEventUpdate(navSnap);
        showToast(
          `${labelText}: ${nextChecked ? 'Visible live' : 'Hidden live'}`,
          'success'
        );
      } else {
        setEventData(prevEvent);
        setEventsList(prevList);
        broadcastEventUpdate(computeNavbarSnapshot(prevList));
        showToast(data.message || 'Could not update visibility', 'error');
      }
    } catch {
      setEventData(prevEvent);
      setEventsList(prevList);
      broadcastEventUpdate(computeNavbarSnapshot(prevList));
      showToast('Connection error while updating visibility', 'error');
    } finally {
      setTogglingKey('');
    }
  };

  const handleSelectEvent = (slug) => {
    const found = eventsList.find((e) => e.slug === slug);
    if (!found) return;
    setSelectedSlug(found.slug);
    setOriginalSlug(found.slug);
    setIsCreatingNew(false);
    setEventData({ ...found });
    setJsonDraft(JSON.stringify(found, null, 2));
  };

  const handleStartNewEvent = () => {
    const blank = createBlankEvent('New Event', `event-${Date.now().toString().slice(-4)}`);
    setIsCreatingNew(true);
    setSelectedSlug('');
    setOriginalSlug('');
    setEventData(blank);
    setJsonDraft(JSON.stringify(blank, null, 2));
    setActiveTab('hero');
    showToast('Drafting a new event — fill details, add at least 2 photos, then click Create Event.', 'info');
  };

  const handleSave = async () => {
    if (!eventData.title?.trim()) {
      showToast('Event title is required.', 'error');
      return;
    }
    setSaving(true);
    try {
      const endpoint = isCreatingNew
        ? `${apiBase}/api/event`
        : `${apiBase}/api/event/${originalSlug || eventData.slug}`;
      const method = isCreatingNew ? 'POST' : 'PUT';

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ event: eventData }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(data.message || 'Event saved!', 'success');
        await loadAllEvents(data.event?.slug || eventData.slug);
      } else {
        showToast(data.message || 'Failed to save event', 'error');
      }
    } catch {
      showToast('Connection error while saving event', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (isCreatingNew || !originalSlug) return;
    if (!window.confirm(`Delete event "${eventData.title}"? This cannot be undone.`)) return;
    try {
      const res = await fetch(`${apiBase}/api/event/${originalSlug}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        showToast('Event deleted', 'success');
        await loadAllEvents();
      } else {
        showToast(data.message || 'Could not delete event', 'error');
      }
    } catch {
      showToast('Failed to delete event', 'error');
    }
  };

  const handleCopy = (key, text) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2000);
    });
  };

  const handleApplyJson = () => {
    try {
      const parsed = JSON.parse(jsonDraft);
      if (!parsed || typeof parsed !== 'object' || !parsed.title) {
        showToast('JSON must be an object with at least a "title" field.', 'error');
        return;
      }
      setEventData(parsed);
      showToast('JSON applied to editor! Click "Save Event" to persist.', 'success');
    } catch (err) {
      showToast(`Invalid JSON: ${err.message}`, 'error');
    }
  };

  const handleDeleteReg = async (id) => {
    try {
      const res = await fetch(`${apiBase}/api/event/registrations/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setRegistrations((prev) => prev.filter((r) => String(r.id) !== String(id)));
        showToast('Registration deleted', 'success');
      }
    } catch {
      showToast('Failed to delete registration', 'error');
    }
  };

  const exportCsv = () => {
    const headers = ['Event', 'Name', 'Email', 'Phone', 'Category', 'Institution', 'City', 'Interests', 'Message', 'Created At'];
    const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      headers.join(','),
      ...filteredRegs.map((r) =>
        [r.event_slug, r.name, r.email, r.phone, r.category, r.institution, r.city, r.interests, r.message, r.created_at]
          .map(escape)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${regSlugFilter === 'all' ? 'all-events' : regSlugFilter}-registrations.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const updateArrayItem = (key, idx, nextValue) => {
    setEventData((prev) => {
      const arr = [...(prev[key] || [])];
      arr[idx] = nextValue;
      return { ...prev, [key]: arr };
    });
  };

  const removeArrayItem = (key, idx) => {
    setEventData((prev) => ({
      ...prev,
      [key]: (prev[key] || []).filter((_, i) => i !== idx),
    }));
  };

  const addArrayItem = (key, emptyValue) => {
    setEventData((prev) => ({
      ...prev,
      [key]: [...(prev[key] || []), emptyValue],
    }));
  };

  const movePhoto = (idx, dir) => {
    setEventData((prev) => {
      const arr = [...(prev.photos || [])];
      const nextIdx = idx + dir;
      if (nextIdx < 0 || nextIdx >= arr.length) return prev;
      [arr[idx], arr[nextIdx]] = [arr[nextIdx], arr[idx]];
      return { ...prev, photos: arr };
    });
  };

  const photos = Array.isArray(eventData.photos) ? eventData.photos : [];
  const filteredRegs = registrations.filter((r) => {
    const matchesSlug = regSlugFilter === 'all' || r.event_slug === regSlugFilter;
    const q = regSearch.toLowerCase();
    const matchesQ =
      !q ||
      (r.name || '').toLowerCase().includes(q) ||
      (r.email || '').toLowerCase().includes(q) ||
      (r.institution || '').toLowerCase().includes(q) ||
      (r.city || '').toLowerCase().includes(q);
    return matchesSlug && matchesQ;
  });

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
        <RefreshCcw className="animate-spin mx-auto text-gray-400" size={28} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Event Switcher & Actions Bar */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Calendar size={20} className="text-gray-900" />
              <h2 className="text-lg font-bold text-gray-900">
                Events CMS — {isCreatingNew ? 'Creating New Event' : eventData.title}
              </h2>
              {storageMode === 'local' && (
                <span className="text-[11px] font-bold bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full">
                  Local Fallback
                </span>
              )}
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                  photos.length >= 2
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {photos.length}/2 min photos
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Manage Udaan and any future event pages — shown across Navbar, Impact, Media, and /events.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {!isCreatingNew && (
              <Link
                to={`/events/${eventData.slug || 'udaan'}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold"
              >
                <ExternalLink size={14} /> Preview
              </Link>
            )}
            <button
              type="button"
              onClick={handleStartNewEvent}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              <Plus size={14} /> New Event
            </button>
            <button
              type="button"
              onClick={() => {
                setEventData({ ...DEFAULT_EVENT_DATA, slug: eventData.slug || 'udaan' });
                showToast('Loaded Udaan defaults (click Save to apply)', 'info');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-bold"
            >
              <RotateCcw size={14} /> Udaan Defaults
            </button>
            {!isCreatingNew && eventsList.length > 1 && (
              <button
                type="button"
                onClick={handleDeleteEvent}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold"
              >
                <Trash2 size={14} /> Delete
              </button>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 disabled:opacity-60 text-white text-xs font-bold shadow-sm"
            >
              <Save size={14} /> {saving ? 'Saving...' : isCreatingNew ? 'Create Event' : 'Save Event'}
            </button>
          </div>
        </div>

        {/* Event Pills Switcher */}
        <div className="flex flex-wrap gap-2 pt-3 border-t border-gray-100 items-center">
          <span className="text-xs font-bold text-gray-500 mr-1">Events:</span>
          {eventsList.map((ev) => (
            <button
              key={ev.slug}
              type="button"
              onClick={() => handleSelectEvent(ev.slug)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors border ${
                !isCreatingNew && selectedSlug === ev.slug
                  ? 'bg-gray-900 text-white border-gray-900'
                  : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
              }`}
            >
              {ev.title}
              {ev.isFeatured && ev.showInNavbar !== false ? ' ★' : ''}
            </button>
          ))}
          {isCreatingNew && (
            <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              + New Draft
            </span>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            type="button"
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`shrink-0 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              activeTab === t.id
                ? 'bg-gray-900 text-white shadow-sm'
                : 'bg-white border border-gray-200 text-gray-600 hover:text-gray-900'
            }`}
          >
            {t.label}
            {t.id === 'photos' && ` (${photos.length})`}
            {t.id === 'submissions' && ` (${registrations.length})`}
          </button>
        ))}
      </div>

      {/* Tab Body */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-6">
        {activeTab === 'hero' && (
          <div className="space-y-5">
            {/* Instant Auto-Saving Visibility Checkboxes */}
            <div className="space-y-2">
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 rounded-xl bg-gray-50 border border-gray-200">
                <label className="flex items-center gap-2 text-sm font-semibold text-gray-800 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={togglingKey === 'isActive'}
                    checked={eventData.isActive !== false}
                    onChange={(e) => handleToggleVisibility('isActive', e.target.checked, 'Event Active')}
                    className="w-4 h-4 rounded accent-gray-900"
                  />
                  <span>Event Active</span>
                </label>
                <label className="flex items-center gap-2 text-sm font-semibold text-gray-800 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={togglingKey === 'navbar'}
                    checked={Boolean(eventData.isFeatured && eventData.showInNavbar !== false)}
                    onChange={(e) => handleToggleVisibility('navbar', e.target.checked, 'Navbar')}
                    className="w-4 h-4 rounded accent-gray-900"
                  />
                  <span>Show in Navbar ★</span>
                </label>
                <label className="flex items-center gap-2 text-sm font-semibold text-gray-800 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={togglingKey === 'showInImpact'}
                    checked={eventData.showInImpact !== false}
                    onChange={(e) => handleToggleVisibility('showInImpact', e.target.checked, 'Impact Page')}
                    className="w-4 h-4 rounded accent-gray-900"
                  />
                  <span>Show on Impact Page</span>
                </label>
                <label className="flex items-center gap-2 text-sm font-semibold text-gray-800 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={togglingKey === 'showInMedia'}
                    checked={eventData.showInMedia !== false}
                    onChange={(e) => handleToggleVisibility('showInMedia', e.target.checked, 'Media Page')}
                    className="w-4 h-4 rounded accent-gray-900"
                  />
                  <span>Show on Media Page</span>
                </label>
              </div>
              <p className="text-[11px] text-gray-500">
                These checkboxes apply <strong>on the spot</strong> — unchecking or checking immediately hides or restores the event across the Navbar, Impact, and Media pages.
              </p>
            </div>

            {/* Prominent Google Form Link Field */}
            <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
              <label htmlFor="ev-google-form" className="text-xs font-extrabold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                <Link2 size={14} /> Google Form Link (Register Button Redirect)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="ev-google-form"
                  type="url"
                  className={`${inputCls} bg-white border-amber-300 focus:border-amber-700`}
                  value={eventData.externalRegistrationUrl || ''}
                  onChange={(e) =>
                    setEventData({ ...eventData, externalRegistrationUrl: e.target.value })
                  }
                  placeholder="https://forms.gle/... or https://docs.google.com/forms/..."
                />
                {eventData.externalRegistrationUrl?.trim() && (
                  <a
                    href={
                      /^https?:\/\//i.test(eventData.externalRegistrationUrl.trim())
                        ? eventData.externalRegistrationUrl.trim()
                        : `https://${eventData.externalRegistrationUrl.trim()}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-900 hover:bg-amber-800 text-white text-xs font-bold shrink-0"
                  >
                    <ExternalLink size={14} /> Test Link
                  </a>
                )}
              </div>
              <p className="text-[11px] text-amber-900/80">
                Whenever this Google Form URL is set, <strong>every Register / Reserve button</strong> (Hero, Sticky Bar, Schedule &amp; Registration section) redirects directly to this Google Form. Leave blank to use the built-in form.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <span className="text-gray-500 font-semibold self-center">Quick links:</span>
              <Link to={`/events/${eventData.slug || 'udaan'}`} target="_blank" className="px-3 py-1 rounded-full bg-gray-100 hover:bg-gray-200 font-bold text-gray-800">/events/{eventData.slug || 'udaan'}</Link>
              <Link to="/events" target="_blank" className="px-3 py-1 rounded-full bg-gray-100 hover:bg-gray-200 font-bold text-gray-800">/events</Link>
              <Link to="/impact" target="_blank" className="px-3 py-1 rounded-full bg-gray-100 hover:bg-gray-200 font-bold text-gray-800">/impact</Link>
              <Link to="/media" target="_blank" className="px-3 py-1 rounded-full bg-gray-100 hover:bg-gray-200 font-bold text-gray-800">/media</Link>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-gray-600 block mb-1">Event / Programme Title</label>
                <input className={inputCls} value={eventData.title || ''} onChange={(e) => setEventData({ ...eventData, title: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 block mb-1">URL Slug (/events/slug)</label>
                <input className={inputCls} value={eventData.slug || ''} onChange={(e) => setEventData({ ...eventData, slug: e.target.value })} placeholder="e.g. udaan" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 block mb-1">Navbar Link Label</label>
                <input className={inputCls} value={eventData.navLabel || ''} onChange={(e) => setEventData({ ...eventData, navLabel: e.target.value })} placeholder="e.g. Udaan" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 block mb-1">Tagline</label>
                <input className={inputCls} value={eventData.tagline || ''} onChange={(e) => setEventData({ ...eventData, tagline: e.target.value })} />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-bold text-gray-600 block mb-1">Subtitle</label>
                <input className={inputCls} value={eventData.subtitle || ''} onChange={(e) => setEventData({ ...eventData, subtitle: e.target.value })} />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-bold text-gray-600 block mb-1">Hero Badge Text</label>
                <input className={inputCls} value={eventData.badgeText || ''} onChange={(e) => setEventData({ ...eventData, badgeText: e.target.value })} />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-bold text-gray-600 block mb-1">Hero Short Introduction</label>
                <textarea rows={3} className={inputCls} value={eventData.heroIntro || ''} onChange={(e) => setEventData({ ...eventData, heroIntro: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 block mb-1">Primary Button Text</label>
                <input className={inputCls} value={eventData.heroCtaText || ''} onChange={(e) => setEventData({ ...eventData, heroCtaText: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 block mb-1">Secondary Button Text</label>
                <input className={inputCls} value={eventData.heroSecondaryCtaText || ''} onChange={(e) => setEventData({ ...eventData, heroSecondaryCtaText: e.target.value })} />
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="text-xs font-bold text-gray-600 block">Optional Hero Photo (Auto-converts to WebP)</label>
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                  <input className={inputCls} value={eventData.heroImage || ''} onChange={(e) => setEventData({ ...eventData, heroImage: e.target.value })} placeholder="Paste image URL or choose a file from your PC" />
                  <FilePickButton
                    label="Choose File Location"
                    loading={uploadingHero}
                    onFiles={async ([file]) => {
                      setUploadingHero(true);
                      try {
                        const webp = await convertToWebP(file, { maxWidth: 1600, maxHeight: 1000, quality: 0.84 });
                        setEventData((prev) => ({ ...prev, heroImage: webp }));
                        showToast('Hero photo converted to WebP — click Save Event to publish!', 'success');
                      } finally {
                        setUploadingHero(false);
                      }
                    }}
                  />
                  {eventData.heroImage && (
                    <button
                      type="button"
                      onClick={() => setEventData((prev) => ({ ...prev, heroImage: '' }))}
                      className="px-3 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold shrink-0"
                    >
                      Clear
                    </button>
                  )}
                </div>
                {eventData.heroImage && (
                  <img
                    src={eventData.heroImage}
                    alt="Hero preview"
                    className="h-28 w-44 object-cover rounded-xl border border-gray-200 mt-1"
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'photos' && (
          <div className="space-y-6">
            <div className={`p-4 rounded-xl border text-sm font-medium flex items-center gap-3 ${
              photos.length >= 2
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}>
              <ImageIcon size={20} className="shrink-0" />
              <span>
                {photos.length >= 2
                  ? `${photos.length} photos attached — ready for the Event page, /events directory, Impact, and Media cards.`
                  : `Minimum 2 photos recommended per event (${photos.length}/2 added). Every uploaded photo is automatically converted to WebP.`}
              </span>
            </div>

            {/* Add by Upload (proper styled button, multi-file, auto WebP) */}
            <div className="p-5 rounded-xl bg-gray-50 border border-dashed border-gray-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-gray-900">
                  Upload Event Photos from Your PC
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Select 1 or multiple images (JPG, PNG, etc.) — automatically converted to fast WebP format.
                </p>
              </div>
              <FilePickButton
                label="Choose File Location"
                multiple
                loading={uploadingPhotos}
                onFiles={async (files) => {
                  setUploadingPhotos(true);
                  try {
                    const added = [];
                    for (const file of files) {
                      const webp = await convertToWebP(file, { maxWidth: 1400, maxHeight: 1050, quality: 0.84 });
                      added.push({ url: webp, caption: '' });
                    }
                    setEventData((prev) => ({
                      ...prev,
                      photos: [...(prev.photos || []), ...added],
                    }));
                    showToast(`Converted & added ${added.length} WebP photo(s) — click Save Event!`, 'success');
                  } finally {
                    setUploadingPhotos(false);
                  }
                }}
              />
            </div>

            {/* Add by URL */}
            <div className="grid sm:grid-cols-[2fr_1fr_auto] gap-3 items-center">
              <input
                className={inputCls}
                placeholder="Or paste an image URL (https://...)"
                value={photoUrlInput}
                onChange={(e) => setPhotoUrlInput(e.target.value)}
              />
              <input
                className={inputCls}
                placeholder="Caption (optional)"
                value={photoCaptionInput}
                onChange={(e) => setPhotoCaptionInput(e.target.value)}
              />
              <button
                type="button"
                onClick={() => {
                  if (!photoUrlInput.trim()) return;
                  setEventData((prev) => ({
                    ...prev,
                    photos: [...(prev.photos || []), { url: photoUrlInput.trim(), caption: photoCaptionInput.trim() }],
                  }));
                  setPhotoUrlInput('');
                  setPhotoCaptionInput('');
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white text-xs font-bold"
              >
                <Plus size={14} /> Add URL
              </button>
            </div>

            {/* Photo Grid */}
            {photos.length > 0 && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {photos.map((photo, i) => (
                  <div key={i} className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-xs flex flex-col">
                    <div className="aspect-[4/3] bg-gray-100 relative">
                      <img src={typeof photo === 'string' ? photo : photo.url} alt={photo.caption || `Photo ${i + 1}`} className="w-full h-full object-cover" />
                      <span className="absolute top-2 left-2 bg-black/65 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                        #{i + 1}
                      </span>
                    </div>
                    <div className="p-3 space-y-2">
                      <input
                        className={inputCls}
                        placeholder="Caption (optional)"
                        value={typeof photo === 'string' ? '' : photo.caption || ''}
                        onChange={(e) =>
                          updateArrayItem('photos', i, {
                            url: typeof photo === 'string' ? photo : photo.url,
                            caption: e.target.value,
                          })
                        }
                      />
                      <div className="flex justify-between items-center">
                        <div className="flex gap-1">
                          <button type="button" onClick={() => movePhoto(i, -1)} disabled={i === 0} className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-40" aria-label="Move up">
                            <ArrowUp size={14} />
                          </button>
                          <button type="button" onClick={() => movePhoto(i, 1)} disabled={i === photos.length - 1} className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-40" aria-label="Move down">
                            <ArrowDown size={14} />
                          </button>
                        </div>
                        <button type="button" onClick={() => removeArrayItem('photos', i)} className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600" aria-label="Remove photo">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'about' && (
          <div className="space-y-8">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900">About Paragraphs</h3>
                <button type="button" onClick={() => addArrayItem('aboutParagraphs', '')} className="inline-flex items-center gap-1 text-xs font-bold text-gray-900 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg">
                  <Plus size={14} /> Add Paragraph
                </button>
              </div>
              {(eventData.aboutParagraphs || []).map((p, i) => (
                <div key={i} className="flex gap-2 items-start">
                  <textarea rows={3} className={inputCls} value={p} onChange={(e) => updateArrayItem('aboutParagraphs', i, e.target.value)} />
                  <button type="button" onClick={() => removeArrayItem('aboutParagraphs', i)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 size={16} /></button>
                </div>
              ))}
            </div>

            <div>
              <label className="font-bold text-gray-900 block mb-2">Vision</label>
              <textarea rows={3} className={inputCls} value={eventData.vision || ''} onChange={(e) => setEventData({ ...eventData, vision: e.target.value })} />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900">Programme Overview Rows</h3>
                <button type="button" onClick={() => addArrayItem('overview', { label: '', value: '' })} className="inline-flex items-center gap-1 text-xs font-bold text-gray-900 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg">
                  <Plus size={14} /> Add Row
                </button>
              </div>
              {(eventData.overview || []).map((row, i) => (
                <div key={i} className="grid grid-cols-1 sm:grid-cols-[1fr_2fr_auto] gap-2 items-center">
                  <input className={inputCls} placeholder="Label" value={row.label} onChange={(e) => updateArrayItem('overview', i, { ...row, label: e.target.value })} />
                  <input className={inputCls} placeholder="Value" value={row.value} onChange={(e) => updateArrayItem('overview', i, { ...row, value: e.target.value })} />
                  <button type="button" onClick={() => removeArrayItem('overview', i)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 size={16} /></button>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900">Objectives</h3>
                <button type="button" onClick={() => addArrayItem('objectives', '')} className="inline-flex items-center gap-1 text-xs font-bold text-gray-900 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg">
                  <Plus size={14} /> Add Objective
                </button>
              </div>
              {(eventData.objectives || []).map((obj, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <input className={inputCls} value={obj} onChange={(e) => updateArrayItem('objectives', i, e.target.value)} />
                  <button type="button" onClick={() => removeArrayItem('objectives', i)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 size={16} /></button>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900">Who Can Participate</h3>
                <button type="button" onClick={() => addArrayItem('whoCanParticipate', '')} className="inline-flex items-center gap-1 text-xs font-bold text-gray-900 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg">
                  <Plus size={14} /> Add Bullet
                </button>
              </div>
              {(eventData.whoCanParticipate || []).map((item, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <input className={inputCls} value={item} onChange={(e) => updateArrayItem('whoCanParticipate', i, e.target.value)} />
                  <button type="button" onClick={() => removeArrayItem('whoCanParticipate', i)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 size={16} /></button>
                </div>
              ))}
              <input className={inputCls} placeholder="Note" value={eventData.whoCanParticipateNote || ''} onChange={(e) => setEventData({ ...eventData, whoCanParticipateNote: e.target.value })} />
            </div>
          </div>
        )}

        {activeTab === 'categories' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-900">Workshop Categories</h3>
              <button type="button" onClick={() => addArrayItem('categories', { title: '', accent: 'olive', topics: [''] })} className="inline-flex items-center gap-1 text-xs font-bold text-gray-900 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg">
                <Plus size={14} /> Add Category
              </button>
            </div>
            {(eventData.categories || []).map((cat, i) => (
              <div key={i} className="border border-gray-200 rounded-xl p-4 space-y-3 bg-gray-50/50">
                <div className="grid sm:grid-cols-[2fr_1fr_auto] gap-3 items-center">
                  <input className={inputCls} placeholder="Category Title" value={cat.title} onChange={(e) => updateArrayItem('categories', i, { ...cat, title: e.target.value })} />
                  <select className={inputCls} value={cat.accent || 'olive'} onChange={(e) => updateArrayItem('categories', i, { ...cat, accent: e.target.value })}>
                    <option value="olive">Olive</option>
                    <option value="amber">Amber</option>
                    <option value="coral">Coral</option>
                    <option value="teal">Teal</option>
                  </select>
                  <button type="button" onClick={() => removeArrayItem('categories', i)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 size={16} /></button>
                </div>
                <textarea
                  rows={3}
                  className={inputCls}
                  placeholder="One topic per line"
                  value={(cat.topics || []).join('\n')}
                  onChange={(e) => updateArrayItem('categories', i, { ...cat, topics: e.target.value.split('\n').filter((line) => line.trim() !== '') })}
                />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'trainers' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-gray-900">Trainers &amp; Speakers</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Photos uploaded via <strong>Choose File Location</strong> are automatically smart-cropped to <strong>passport-size (4:5 · 600×750)</strong> and converted to <strong>WebP</strong> so the grid stays clean and uniform.
                </p>
              </div>
              <button type="button" onClick={() => addArrayItem('trainers', { name: '', expertise: '', photo: '', bio: '' })} className="inline-flex items-center gap-1 text-xs font-bold text-gray-900 bg-gray-100 hover:bg-gray-200 px-3 py-2 rounded-lg">
                <Plus size={14} /> Add Trainer
              </button>
            </div>
            <input className={inputCls} placeholder="Trainers callout note" value={eventData.trainersNote || ''} onChange={(e) => setEventData({ ...eventData, trainersNote: e.target.value })} />
            {(eventData.trainers || []).map((t, i) => (
              <div key={i} className="border border-gray-200 rounded-xl p-4 bg-gray-50/50 flex flex-col sm:flex-row gap-4 items-start">
                {/* Passport-size (4:5) live preview */}
                <div className="shrink-0 flex flex-col items-center gap-1.5">
                  <div className="w-20 aspect-[4/5] rounded-lg overflow-hidden border-2 border-gray-900 bg-[#2a3818] flex items-center justify-center">
                    {t.photo ? (
                      <img
                        src={t.photo}
                        alt={t.name || `Trainer ${i + 1}`}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <span className="text-[#fada78] font-black text-xl tracking-tight">
                        {getInitials(t.name)}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                    4:5 Passport
                  </span>
                </div>

                <div className="flex-1 w-full space-y-3">
                  <div className="grid sm:grid-cols-[1fr_1fr_auto] gap-3 items-center">
                    <input className={inputCls} placeholder="Trainer Name" value={t.name} onChange={(e) => updateArrayItem('trainers', i, { ...t, name: e.target.value })} />
                    <input className={inputCls} placeholder="Area of Expertise" value={t.expertise} onChange={(e) => updateArrayItem('trainers', i, { ...t, expertise: e.target.value })} />
                    <button type="button" onClick={() => removeArrayItem('trainers', i)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg justify-self-end" aria-label="Remove trainer"><Trash2 size={16} /></button>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                    <input className={inputCls} placeholder="Photo URL (optional) or pick from PC" value={t.photo || ''} onChange={(e) => updateArrayItem('trainers', i, { ...t, photo: e.target.value })} />
                    <FilePickButton
                      label="Choose File Location"
                      loading={uploadingTrainerIdx === i}
                      onFiles={async ([file]) => {
                        setUploadingTrainerIdx(i);
                        try {
                          const webp = await convertToPassportWebP(file, { width: 600, height: 750, quality: 0.86 });
                          updateArrayItem('trainers', i, { ...t, photo: webp });
                          showToast(`${t.name || 'Trainer'} photo cropped to passport-size WebP — click Save Event!`, 'success');
                        } finally {
                          setUploadingTrainerIdx(-1);
                        }
                      }}
                    />
                    {t.photo && (
                      <button
                        type="button"
                        onClick={() => updateArrayItem('trainers', i, { ...t, photo: '' })}
                        className="px-3 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold shrink-0"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <textarea rows={2} className={inputCls} placeholder="Short biography (optional)" value={t.bio || ''} onChange={(e) => updateArrayItem('trainers', i, { ...t, bio: e.target.value })} />
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'schedule' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-gray-900">Workshop Schedule</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Leave the link blank or <code>#register</code> to use the event&apos;s main Google Form link automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => addArrayItem('schedule', { title: '', trainer: '', dateTime: 'Sunday afternoon · TBA', duration: '2 hours', registrationLink: '#register', status: 'Upcoming' })}
                className="inline-flex items-center gap-1 text-xs font-bold text-gray-900 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg"
              >
                <Plus size={14} /> Add Workshop
              </button>
            </div>
            {(eventData.schedule || []).map((row, i) => (
              <div key={i} className="border border-gray-200 rounded-xl p-4 space-y-3 bg-gray-50/50">
                <div className="grid sm:grid-cols-[2fr_1fr_auto] gap-3 items-center">
                  <input className={inputCls} placeholder="Workshop Title" value={row.title} onChange={(e) => updateArrayItem('schedule', i, { ...row, title: e.target.value })} />
                  <input className={inputCls} placeholder="Trainer" value={row.trainer} onChange={(e) => updateArrayItem('schedule', i, { ...row, trainer: e.target.value })} />
                  <button type="button" onClick={() => removeArrayItem('schedule', i)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 size={16} /></button>
                </div>
                <div className="grid sm:grid-cols-4 gap-3">
                  <input className={inputCls} placeholder="Date & Time" value={row.dateTime} onChange={(e) => updateArrayItem('schedule', i, { ...row, dateTime: e.target.value })} />
                  <input className={inputCls} placeholder="Duration" value={row.duration} onChange={(e) => updateArrayItem('schedule', i, { ...row, duration: e.target.value })} />
                  <select className={inputCls} value={row.status || 'Upcoming'} onChange={(e) => updateArrayItem('schedule', i, { ...row, status: e.target.value })}>
                    <option value="Upcoming">Upcoming</option>
                    <option value="Open">Open</option>
                    <option value="Live">Live</option>
                    <option value="Completed">Completed</option>
                  </select>
                  <input className={inputCls} placeholder="Google Form URL (or #register)" value={row.registrationLink || '#register'} onChange={(e) => updateArrayItem('schedule', i, { ...row, registrationLink: e.target.value })} />
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'resources' && (
          <div className="space-y-6">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-gray-600 block mb-1">YouTube Channel URL</label>
                <input className={inputCls} value={eventData.youtubeChannelUrl || ''} onChange={(e) => setEventData({ ...eventData, youtubeChannelUrl: e.target.value })} placeholder="https://youtube.com/@..." />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 block mb-1">Event YouTube Playlist URL</label>
                <input className={inputCls} value={eventData.youtubePlaylistUrl || ''} onChange={(e) => setEventData({ ...eventData, youtubePlaylistUrl: e.target.value })} placeholder="https://youtube.com/playlist?list=..." />
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900">Learning Resource Cards</h3>
                <button type="button" onClick={() => addArrayItem('learningResources', { title: '', description: '', url: '' })} className="inline-flex items-center gap-1 text-xs font-bold text-gray-900 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg">
                  <Plus size={14} /> Add Resource
                </button>
              </div>
              {(eventData.learningResources || []).map((res, i) => (
                <div key={i} className="border border-gray-200 rounded-xl p-4 space-y-2 bg-gray-50/50">
                  <div className="flex gap-2 items-center">
                    <input className={inputCls} placeholder="Resource Title" value={res.title} onChange={(e) => updateArrayItem('learningResources', i, { ...res, title: e.target.value })} />
                    <button type="button" onClick={() => removeArrayItem('learningResources', i)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 size={16} /></button>
                  </div>
                  <input className={inputCls} placeholder="Short Description" value={res.description || ''} onChange={(e) => updateArrayItem('learningResources', i, { ...res, description: e.target.value })} />
                  <input className={inputCls} placeholder="Optional Link URL" value={res.url || ''} onChange={(e) => updateArrayItem('learningResources', i, { ...res, url: e.target.value })} />
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'faqs' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-900">Frequently Asked Questions</h3>
              <button type="button" onClick={() => addArrayItem('faqs', { q: '', a: '' })} className="inline-flex items-center gap-1 text-xs font-bold text-gray-900 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg">
                <Plus size={14} /> Add FAQ
              </button>
            </div>
            {(eventData.faqs || []).map((f, i) => (
              <div key={i} className="border border-gray-200 rounded-xl p-4 space-y-2 bg-gray-50/50">
                <div className="flex gap-2 items-center">
                  <input className={inputCls} placeholder="Question" value={f.q} onChange={(e) => updateArrayItem('faqs', i, { ...f, q: e.target.value })} />
                  <button type="button" onClick={() => removeArrayItem('faqs', i)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 size={16} /></button>
                </div>
                <textarea rows={2} className={inputCls} placeholder="Answer" value={f.a} onChange={(e) => updateArrayItem('faqs', i, { ...f, a: e.target.value })} />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'registration' && (
          <div className="space-y-4">
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-800 cursor-pointer">
              <input type="checkbox" checked={eventData.registrationEnabled !== false} onChange={(e) => setEventData({ ...eventData, registrationEnabled: e.target.checked })} className="w-4 h-4 rounded accent-gray-900" />
              Enable Registration on Event Page
            </label>
            <div>
              <label className="text-xs font-bold text-gray-600 block mb-1">Google Form Link (Redirects All Register Buttons)</label>
              <input className={inputCls} value={eventData.externalRegistrationUrl || ''} onChange={(e) => setEventData({ ...eventData, externalRegistrationUrl: e.target.value })} placeholder="https://forms.gle/..." />
              <p className="text-[11px] text-gray-500 mt-1">
                Same field as the Google Form Link on the Hero &amp; Visibility tab — leave blank to collect registrations with the built-in form.
              </p>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-600 block mb-1">Contact Email</label>
              <input type="email" className={inputCls} value={eventData.contactEmail || ''} onChange={(e) => setEventData({ ...eventData, contactEmail: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-600 block mb-1">Registration Intro Copy</label>
              <textarea rows={3} className={inputCls} value={eventData.registrationIntro || ''} onChange={(e) => setEventData({ ...eventData, registrationIntro: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-600 block mb-1">Confirmation Message After Submit (built-in form)</label>
              <textarea rows={3} className={inputCls} value={eventData.registrationConfirmation || ''} onChange={(e) => setEventData({ ...eventData, registrationConfirmation: e.target.value })} />
            </div>
          </div>
        )}

        {activeTab === 'submissions' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 justify-between sm:items-center">
              <div className="flex flex-wrap gap-2 flex-1">
                <input className={`${inputCls} sm:max-w-xs`} placeholder="Search registrations..." value={regSearch} onChange={(e) => setRegSearch(e.target.value)} />
                <select className={`${inputCls} sm:max-w-[180px]`} value={regSlugFilter} onChange={(e) => setRegSlugFilter(e.target.value)}>
                  <option value="all">All events</option>
                  {eventsList.map((ev) => (
                    <option key={ev.slug} value={ev.slug}>{ev.title}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={loadRegistrations} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-800">
                  <RefreshCcw size={14} /> Refresh
                </button>
                <button type="button" onClick={exportCsv} disabled={filteredRegs.length === 0} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 disabled:opacity-50 text-xs font-bold text-white">
                  <Download size={14} /> Export CSV
                </button>
              </div>
            </div>

            {filteredRegs.length === 0 ? (
              <div className="py-12 text-center text-gray-400">
                <Users size={36} className="mx-auto mb-2 opacity-60" />
                <p className="text-sm font-medium">No registrations yet.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-600 whitespace-nowrap">
                  <thead className="text-xs uppercase bg-gray-50 text-gray-700">
                    <tr>
                      <th className="px-4 py-3 font-bold">Event</th>
                      <th className="px-4 py-3 font-bold">Student</th>
                      <th className="px-4 py-3 font-bold">Phone</th>
                      <th className="px-4 py-3 font-bold">Category</th>
                      <th className="px-4 py-3 font-bold">Institution</th>
                      <th className="px-4 py-3 font-bold">City</th>
                      <th className="px-4 py-3 font-bold">Date</th>
                      <th className="px-4 py-3 font-bold text-right">Delete</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredRegs.map((r) => (
                      <tr key={r.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-bold text-xs uppercase">{r.event_slug || 'udaan'}</td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-gray-900">{r.name}</div>
                          <div className="text-xs">{r.email}</div>
                        </td>
                        <td className="px-4 py-3">{r.phone}</td>
                        <td className="px-4 py-3">{r.category || '—'}</td>
                        <td className="px-4 py-3">{r.institution || '—'}</td>
                        <td className="px-4 py-3">{r.city || '—'}</td>
                        <td className="px-4 py-3 text-xs text-gray-400">{r.created_at ? new Date(r.created_at).toLocaleDateString() : '—'}</td>
                        <td className="px-4 py-3 text-right">
                          <button type="button" onClick={() => handleDeleteReg(r.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg" aria-label="Delete registration">
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'schema' && (
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-gray-900 flex items-center gap-2">
                  <Code2 size={18} /> Full Event JSON Schema (Direct Edit)
                </h3>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy('json', jsonDraft)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-800"
                  >
                    {copiedKey === 'json' ? <Check size={14} /> : <Copy size={14} />}
                    {copiedKey === 'json' ? 'Copied' : 'Copy JSON'}
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyJson}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-xs font-bold text-white"
                  >
                    Apply JSON to Form
                  </button>
                </div>
              </div>
              <textarea
                rows={18}
                spellCheck={false}
                value={jsonDraft}
                onChange={(e) => setJsonDraft(e.target.value)}
                className="w-full font-mono text-xs bg-gray-950 text-emerald-300 rounded-xl p-4 outline-none border border-gray-800"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-gray-900">Supabase SQL Schema (Multi-Event Table)</h3>
                <button
                  type="button"
                  onClick={() => handleCopy('sql', EVENT_SQL_SCHEMA)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-800"
                >
                  {copiedKey === 'sql' ? <Check size={14} /> : <Copy size={14} />}
                  {copiedKey === 'sql' ? 'Copied' : 'Copy SQL'}
                </button>
              </div>
              <pre className="w-full overflow-x-auto font-mono text-xs bg-gray-900 text-amber-200 rounded-xl p-4 border border-gray-800">
                {EVENT_SQL_SCHEMA}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EventManager;
