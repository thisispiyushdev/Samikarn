import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  Globe,
  Heart,
  Mail,
  Maximize2,
  Play,
  Plus,
  Send,
  Users,
  X,
} from 'lucide-react';
import SEO from '../components/SEO';
import { DEFAULT_EVENT_DATA } from '../data/defaultEvent';
import fallbackWorkshopImg from '../assets/media/about-home.webp';
import './EventPage.css';

const apiBase = import.meta.env.VITE_API_BASE_URL || '';

const normalizeExternalUrl = (raw) => {
  const trimmed = String(raw || '').trim();
  if (!trimmed || trimmed.startsWith('#')) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

const TrainerPortrait = ({ trainer, idx, poster }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [trainer?.photo]);

  if (trainer?.photo && !trainer.photo.startsWith('blob:') && !imgFailed) {
    return (
      <img
        src={trainer.photo}
        alt={trainer.name}
        loading="lazy"
        decoding="async"
        onError={() => setImgFailed(true)}
        className="w-full h-full object-cover object-top group-hover:scale-[1.04] transition-transform duration-500"
      />
    );
  }

  return (
    <div className={`w-full h-full relative flex flex-col justify-between p-4 sm:p-5 ${poster.bg}`}>
      <div className="flex items-center justify-between">
        <span className={`font-mono-meta text-[11px] font-semibold tracking-[0.16em] ${poster.meta}`}>
          SPK · {pad2(idx + 1)}
        </span>
        <span aria-hidden="true" className={`w-3.5 h-3.5 ${poster.accent}`} />
      </div>

      <span
        aria-hidden="true"
        className={`font-serif-display text-[7rem] sm:text-[8.5rem] md:text-[7.2rem] lg:text-[9.5rem] xl:text-[11.5rem] leading-[0.72] select-none -ml-2 ${poster.ink}`}
      >
        {getInitial(trainer?.name)}
      </span>

      <div className="flex items-center justify-between border-t border-current/20 pt-2.5">
        <span className={`font-mono-meta text-[10px] uppercase tracking-[0.16em] font-semibold ${poster.meta}`}>
          {getMonogram(trainer?.name)}
        </span>
      </div>
    </div>
  );
};

const TRACK_PALETTE = {
  olive: {
    bar: 'bg-[#556b2f]',
    accentText: 'text-[#445724]',
    tintHover: 'hover:bg-[#eef2e5]',
    tag: 'bg-[#e8eedb] text-[#2f3d17]',
  },
  amber: {
    bar: 'bg-[#d49600]',
    accentText: 'text-[#8c6100]',
    tintHover: 'hover:bg-[#fdf5de]',
    tag: 'bg-[#faebbd] text-[#5e4100]',
  },
  coral: {
    bar: 'bg-[#ec5936]',
    accentText: 'text-[#b83719]',
    tintHover: 'hover:bg-[#fceee9]',
    tag: 'bg-[#fadbd2] text-[#7a2410]',
  },
  teal: {
    bar: 'bg-[#145c55]',
    accentText: 'text-[#11504a]',
    tintHover: 'hover:bg-[#e6f2f0]',
    tag: 'bg-[#d1e9e5] text-[#0d3f3a]',
  },
};

const TRAINER_POSTERS = [
  { bg: 'bg-[#2a3818]', ink: 'text-[#fada78]', accent: 'bg-[#ec5936]', meta: 'text-white/70' },
  { bg: 'bg-[#ec5936]', ink: 'text-[#fff7ea]', accent: 'bg-[#1b2413]', meta: 'text-[#fff7ea]/80' },
  { bg: 'bg-[#fada78]', ink: 'text-[#1b2413]', accent: 'bg-[#556b2f]', meta: 'text-[#1b2413]/70' },
  { bg: 'bg-[#145c55]', ink: 'text-[#f7f3ea]', accent: 'bg-[#fada78]', meta: 'text-white/75' },
  { bg: 'bg-[#efe6d2]', ink: 'text-[#2a3818]', accent: 'bg-[#ec5936]', meta: 'text-[#2a3818]/70' },
  { bg: 'bg-[#1f201d]', ink: 'text-[#f7f3ea]', accent: 'bg-[#fada78]', meta: 'text-white/70' },
  { bg: 'bg-[#556b2f]', ink: 'text-[#fff9e8]', accent: 'bg-[#fada78]', meta: 'text-white/80' },
  { bg: 'bg-[#d99d00]', ink: 'text-[#1b2413]', accent: 'bg-[#1b2413]', meta: 'text-[#1b2413]/75' },
];

const STATUS_STAMP = {
  Open: 'border-[#145c55] text-[#0f4c46] bg-[#e2f2f0]',
  Upcoming: 'border-[#8c6100] text-[#6e4c00] bg-[#fdf2cf]',
  Completed: 'border-stone-500 text-stone-700 bg-stone-200/70',
  Live: 'border-[#b83719] text-[#9b2c13] bg-[#fde5de]',
};

const pad2 = (n) => String(n).padStart(2, '0');

const getInitial = (name = '') => {
  const clean = name.trim();
  return clean ? clean[0].toUpperCase() : 'T';
};

const getMonogram = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'T';

const splitTagline = (tagline = '') => {
  const parts = tagline.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return { lead: '', tail: tagline };
  return { lead: parts.slice(0, -1).join(' '), tail: parts[parts.length - 1] };
};

const EventPage = ({ forcedSlug = '' }) => {
  const params = useParams();
  const activeSlug = forcedSlug || params.slug || '';
  const [eventData, setEventData] = useState(DEFAULT_EVENT_DATA);
  const [notFound, setNotFound] = useState(false);
  const [activePhoto, setActivePhoto] = useState(null);
  const [activeTrainer, setActiveTrainer] = useState(null);
  const [activeSection, setActiveSection] = useState('about');
  const [statusFilter, setStatusFilter] = useState('All');
  const [openFaq, setOpenFaq] = useState(0);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    institution: '',
    category: 'ITI Student',
    city: '',
    interests: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState({ type: '', message: '' });

  useEffect(() => {
    setNotFound(false);
    const loadEvent = (forceFresh = false) => {
      const base = activeSlug
        ? `${apiBase}/api/event/by-slug/${activeSlug}`
        : `${apiBase}/api/event`;
      const endpoint = forceFresh ? `${base}?t=${Date.now()}` : base;
      fetch(endpoint, { cache: 'no-store' })
        .then((r) => {
          if (r.status === 404 && activeSlug && activeSlug !== 'udaan') {
            setNotFound(true);
            return null;
          }
          return r.json();
        })
        .then((d) => {
          if (d?.success && d.event) {
            setEventData({ ...DEFAULT_EVENT_DATA, ...d.event });
          }
        })
        .catch(() => {
          // Keep default Udaan content if backend is unavailable
        });
    };
    loadEvent(false);
    const onUpdated = () => loadEvent(true);
    const onStorage = (e) => {
      if (e.key === 'samikaran_event_version') loadEvent(true);
    };
    window.addEventListener('samikaran:event-updated', onUpdated);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('samikaran:event-updated', onUpdated);
      window.removeEventListener('storage', onStorage);
    };
  }, [activeSlug]);

  // Close lightbox / trainer modal on Escape key
  useEffect(() => {
    if (!activePhoto && !activeTrainer) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setActivePhoto(null);
        setActiveTrainer(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePhoto, activeTrainer]);

  const overviewItems = Array.isArray(eventData.overview) ? eventData.overview : [];
  const categories = Array.isArray(eventData.categories) ? eventData.categories : [];
  const trainers = Array.isArray(eventData.trainers) ? eventData.trainers : [];
  const schedule = Array.isArray(eventData.schedule) ? eventData.schedule : [];
  const resources = Array.isArray(eventData.learningResources) ? eventData.learningResources : [];
  const mediaPresence = Array.isArray(eventData.mediaPresence) ? eventData.mediaPresence : [];
  const faqs = Array.isArray(eventData.faqs) ? eventData.faqs : [];
  const eventPhotos = useMemo(
    () =>
      Array.isArray(eventData.photos)
        ? eventData.photos
            .map((p) => (typeof p === 'string' ? { url: p, caption: '' } : p))
            .filter((p) => p?.url && !p.url.startsWith('blob:'))
        : [],
    [eventData.photos]
  );

  // Build dynamic anchor items
  const navItems = useMemo(
    () => [
      { id: 'about', num: '01', label: 'About' },
      ...(eventPhotos.length > 0 ? [{ id: 'photos', num: '02', label: 'Photos' }] : []),
      { id: 'learn', num: eventPhotos.length > 0 ? '03' : '02', label: 'Curriculum' },
      { id: 'trainers', num: eventPhotos.length > 0 ? '04' : '03', label: 'Trainers' },
      { id: 'schedule', num: eventPhotos.length > 0 ? '05' : '04', label: 'Schedule' },
      { id: 'resources', num: eventPhotos.length > 0 ? '06' : '05', label: 'Resources' },
      ...(faqs.length > 0
        ? [{ id: 'faq', num: eventPhotos.length > 0 ? '07' : '06', label: 'FAQs' }]
        : []),
    ],
    [eventPhotos.length, faqs.length]
  );

  // Track active section on scroll
  useEffect(() => {
    const ids = [...navItems.map((i) => i.id), 'register'];
    const elements = ids.map((id) => document.getElementById(id)).filter(Boolean);
    if (!elements.length || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) setActiveSection(visible[0].target.id);
      },
      { rootMargin: '-28% 0px -60% 0px', threshold: [0, 0.25] }
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [navItems]);

  // Helper to pull quick pass facts dynamically from overview
  const getOverviewValue = (match, fallback) => {
    const found = overviewItems.find((row) =>
      String(row.label || '').toLowerCase().includes(match)
    );
    return found?.value || fallback;
  };

  const passWorkshops = getOverviewValue('total', '12');
  const passDuration = getOverviewValue('duration', '2 hours');
  const passFormat = getOverviewValue('format', 'Online');
  const passLaunch = getOverviewValue('launch', 'Jan 2027');
  const passLanguages = getOverviewValue('language', 'Hindi & English');

  // Hero visual photo (uploaded hero image > first uploaded event photo > Udaan authentic Samikaran photo)
  const heroVisual =
    eventData.heroImage ||
    eventPhotos[0]?.url ||
    (eventData.slug === 'udaan' || !activeSlug ? fallbackWorkshopImg : '');

  // Marquee topics drawn straight from categories
  const tickerItems = useMemo(() => {
    const topics = categories.flatMap((c) => c.topics || []).filter(Boolean);
    if (topics.length === 0) {
      return [
        eventData.title,
        passFormat,
        passLaunch,
        eventData.tagline || 'Free Community Learning',
        'Samikaran India',
      ];
    }
    return topics;
  }, [categories, eventData.title, eventData.tagline, passFormat, passLaunch]);

  // Unique statuses for schedule filter
  const scheduleStatuses = useMemo(() => {
    const unique = Array.from(new Set(schedule.map((s) => s.status || 'Upcoming')));
    return unique.length > 1 ? ['All', ...unique] : [];
  }, [schedule]);

  const filteredSchedule = useMemo(() => {
    if (statusFilter === 'All') return schedule;
    return schedule.filter((s) => (s.status || 'Upcoming') === statusFilter);
  }, [schedule, statusFilter]);

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitStatus({ type: '', message: '' });
    try {
      const res = await fetch(`${apiBase}/api/event/registrations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          eventSlug: eventData.slug || 'event',
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSubmitStatus({
          type: 'success',
          message:
            eventData.registrationConfirmation ||
            'Thank you for registering! We will share joining details soon.',
        });
        setForm({
          name: '',
          email: '',
          phone: '',
          institution: '',
          category: 'ITI Student',
          city: '',
          interests: '',
          message: '',
        });
      } else {
        setSubmitStatus({
          type: 'error',
          message: data.message || 'Could not submit registration. Please try again.',
        });
      }
    } catch {
      setSubmitStatus({
        type: 'error',
        message: 'Could not reach the server. Please try again in a moment.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const { lead: tagLead, tail: tagTail } = splitTagline(eventData.tagline || '');
  const googleFormUrl = normalizeExternalUrl(eventData.externalRegistrationUrl);

  // Shared wide editorial container to eliminate huge blank side gutters
  const shell = 'w-full max-w-[1580px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-14';

  if (notFound) {
    return (
      <div className="event-editorial min-h-[65vh] flex flex-col items-center justify-center px-6 text-center">
        <p className="font-mono-meta text-xs uppercase tracking-[0.25em] text-[#556b2f] mb-3">
          404 · Event Missing
        </p>
        <h1 className="text-4xl font-extrabold tracking-tight mb-3">Event not found</h1>
        <p className="text-stone-600 mb-7 max-w-md">
          This event page may have been moved or unpublished.
        </p>
        <Link
          to="/events"
          className="event-btn-primary inline-flex items-center gap-2 bg-[#1c2414] text-[#fada78] px-6 py-3 text-sm font-bold uppercase tracking-wider"
        >
          <span>Browse all events</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <div className="event-editorial min-h-screen overflow-x-clip">
      <SEO
        title={`${eventData.title} - ${eventData.tagline || 'Free Learning Initiative'} | Samikaran`}
        description={eventData.heroIntro || eventData.subtitle}
        path={eventData.slug ? `/events/${eventData.slug}` : '/event'}
      />

      {/* Top thin editorial pigment rule */}
      <div aria-hidden="true" className="w-full h-1.5 flex">
        <span className="flex-1 bg-[#fada78]" />
        <span className="w-24 sm:w-40 bg-[#ec5936]" />
        <span className="w-28 sm:w-56 bg-[#556b2f]" />
      </div>

      {/* 1. HERO — Full-bleed editorial poster + layered photo & perforated pass */}
      <section className="event-hero-canvas text-[#f7f3ea] relative">
        <div className={`${shell} pt-10 pb-12 sm:pt-14 sm:pb-16 lg:pt-16 lg:pb-20`}>
          {/* Dateline masthead */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 sm:mb-10 border-b border-white/15">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-meta text-[11px] sm:text-xs uppercase tracking-[0.18em] text-[#fada78]">
              <span>{eventData.organisedBy || 'Samikaran India'}</span>
              <span aria-hidden="true" className="text-white/35">/</span>
              <span className="text-white/85">{eventData.badgeText || 'Free Learning Series'}</span>
            </div>
            <div className="font-mono-meta text-[11px] sm:text-xs uppercase tracking-[0.18em] text-white/70">
              {passFormat} · {passLanguages.split(',')[0]}
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-10 lg:gap-8 xl:gap-12 items-center">
            {/* Left — Editorial headline stack */}
            <div className="lg:col-span-7">
              <motion.h1
                initial={{ opacity: 0.96, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="text-[clamp(3.6rem,9.5vw,8.4rem)] font-extrabold leading-[0.88] tracking-[-0.045em] text-[#fffdf7]"
              >
                {eventData.title}
                <span className="text-[#ec5936]">.</span>
              </motion.h1>

              {eventData.subtitle && (
                <p className="mt-5 text-lg sm:text-xl lg:text-2xl font-medium text-white/90 max-w-2xl leading-snug">
                  {eventData.subtitle}
                </p>
              )}

              {eventData.tagline && (
                <p className="mt-4 text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#fada78] flex flex-wrap items-baseline gap-x-2">
                  {tagLead && <span>{tagLead}</span>}
                  <span className="relative inline-block font-serif-display italic font-normal text-[1.22em] tracking-normal text-[#fff6d6]">
                    {tagTail}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 180 18"
                      fill="none"
                      className="w-full h-3.5 -mt-1 text-[#ec5936]"
                    >
                      <path
                        d="M3 12C45 4 118 3 177 10"
                        stroke="currentColor"
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </p>
              )}

              <p className="mt-6 text-base sm:text-lg text-white/80 max-w-2xl leading-relaxed">
                {eventData.heroIntro}
              </p>

              {/* Sharp tactile actions */}
              <div className="mt-8 sm:mt-10 flex flex-wrap items-center gap-5">
                {googleFormUrl ? (
                  <a
                    href={googleFormUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="event-btn-primary inline-flex items-center gap-3 bg-[#fada78] text-[#1c2414] px-7 sm:px-8 py-4 text-sm sm:text-base font-extrabold uppercase tracking-[0.08em]"
                  >
                    <span>{eventData.heroCtaText || 'Register Now'}</span>
                    <ArrowUpRight size={18} strokeWidth={2.5} aria-hidden="true" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => scrollToSection('register')}
                    className="event-btn-primary inline-flex items-center gap-3 bg-[#fada78] text-[#1c2414] px-7 sm:px-8 py-4 text-sm sm:text-base font-extrabold uppercase tracking-[0.08em] cursor-pointer"
                  >
                    <span>{eventData.heroCtaText || 'Register Now'}</span>
                    <ArrowRight size={18} strokeWidth={2.5} aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => scrollToSection('schedule')}
                  className="group inline-flex items-center gap-2 border-b-2 border-white/50 hover:border-[#fada78] pb-1.5 text-sm sm:text-base font-bold text-white hover:text-[#fada78] transition-colors cursor-pointer"
                >
                  <span>{eventData.heroSecondaryCtaText || 'Explore Schedule'}</span>
                  <ArrowDown
                    size={16}
                    className="group-hover:translate-y-0.5 transition-transform"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>

            {/* Right — Layered editorial print + perforated Free Entry Pass */}
            <div className="lg:col-span-5 relative pt-2 lg:pt-0 px-1.5 sm:px-0">
              <div className="relative mx-auto max-w-[490px] lg:max-w-none">
                {/* Real workshop photograph framed like a printed contact proof */}
                {heroVisual && (
                  <motion.div
                    initial={{ opacity: 0, rotate: -1.5, y: 16 }}
                    animate={{ opacity: 1, rotate: -1.5, y: 0 }}
                    transition={{ duration: 0.55, delay: 0.1 }}
                    className="relative bg-[#fffdf7] p-2.5 sm:p-3 pb-7 sm:pb-8 event-stamp-shadow z-10"
                  >
                    {/* Tiny tape corner detail */}
                    <span
                      aria-hidden="true"
                      className="absolute -top-3 left-1/2 -translate-x-1/2 w-20 h-6 bg-[#fada78]/90 rotate-[2deg] border border-[#1c2414]/15"
                    />
                    <div className="aspect-[16/10] overflow-hidden bg-[#27351a]">
                      <img
                        src={heroVisual}
                        alt={`${eventData.title} — Samikaran India skill workshop`}
                        fetchPriority="high"
                        decoding="sync"
                        className="w-full h-full object-cover object-center contrast-[1.03]"
                      />
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-[#1c2414] font-mono-meta text-[10px] sm:text-[11px] uppercase tracking-[0.12em]">
                      <span className="font-semibold">Samikaran Workshop · Field Proof</span>
                      <span className="text-[#556b2f] font-semibold">01 / {eventData.title}</span>
                    </div>
                  </motion.div>
                )}

                {/* Perforated Workshop Pass overlapping neatly below */}
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                  className={`event-ticket bg-[#f7f3ea] text-[#1c2414] p-6 border-2 border-[#1c2414] event-stamp-shadow-yellow ${
                    heroVisual ? '-mt-4 sm:-mt-6 ml-auto w-[94%] sm:w-[92%] relative z-20 rotate-[1deg]' : 'w-full'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div>
                      <p className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-[#556b2f] font-semibold">
                        Free Learner Pass
                      </p>
                      <p className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight mt-0.5">
                        {passLaunch} Edition
                      </p>
                    </div>
                    <span className="bg-[#ec5936] text-[#fffdf7] font-mono-meta text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 -rotate-2 shrink-0">
                      ₹0 Free
                    </span>
                  </div>

                  <div className="event-ticket-divider pt-4 grid grid-cols-3 gap-3 text-left">
                    <div>
                      <p className="font-serif-display text-3xl sm:text-4xl leading-none text-[#1c2414]">
                        {String(passWorkshops).split(' ')[0]}
                      </p>
                      <p className="font-mono-meta text-[10px] uppercase tracking-wider text-stone-600 mt-1">
                        Workshops
                      </p>
                    </div>
                    <div className="border-l border-stone-900/15 pl-3">
                      <p className="font-serif-display text-3xl sm:text-4xl leading-none text-[#1c2414]">
                        {String(passDuration).replace(/per workshop/i, '').replace(/hours/i, 'h').replace(/hour/i, 'h').trim()}
                      </p>
                      <p className="font-mono-meta text-[10px] uppercase tracking-wider text-stone-600 mt-1">
                        Per Sunday
                      </p>
                    </div>
                    <div className="border-l border-stone-900/15 pl-3">
                      <p className="font-serif-display text-2xl sm:text-3xl leading-none text-[#556b2f] pt-0.5">
                        {passFormat.split('/')[0].trim()}
                      </p>
                      <p className="font-mono-meta text-[10px] uppercase tracking-wider text-stone-600 mt-1">
                        {passLanguages.toLowerCase().includes('hindi') ? 'HI & EN' : 'Open'}
                      </p>
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Kinetic Marigold Ticker */}
        <div
          aria-label="Workshop topics ticker"
          className="event-ticker bg-[#fada78] text-[#1c2414] border-y-2 border-[#1c2414] py-3 overflow-hidden"
        >
          <div className="event-ticker-track">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center shrink-0">
                {tickerItems.map((topic, idx) => (
                  <span
                    key={`${dup}-${idx}`}
                    className="inline-flex items-center text-xs sm:text-sm font-extrabold uppercase tracking-[0.12em] whitespace-nowrap"
                  >
                    <span className="px-5">{topic}</span>
                    <span
                      aria-hidden="true"
                      className="w-2 h-2 rotate-45 bg-[#ec5936] inline-block"
                    />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sticky Editorial Section Index */}
      <nav
        aria-label="Event page sections"
        className="sticky top-16 md:top-20 z-30 bg-[#f7f3ea]/95 backdrop-blur-sm border-b border-[#1c2414]/15"
      >
        <div className={`${shell} h-14 flex items-center justify-between gap-4`}>
          <div className="flex-1 min-w-0 flex items-center gap-5 lg:gap-7 overflow-x-auto no-scrollbar h-full pr-2">
            {navItems.map((item) => {
              const isCurrent = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className={`relative shrink-0 h-full inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    isCurrent ? 'text-[#1c2414]' : 'text-stone-600 hover:text-[#1c2414]'
                  }`}
                >
                  <span className="font-mono-meta text-[11px] text-[#556b2f]">{item.num}</span>
                  <span>{item.label}</span>
                  {isCurrent && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 inset-x-0 h-[3px] bg-[#ec5936]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {googleFormUrl ? (
            <a
              href={googleFormUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 bg-[#1c2414] hover:bg-[#556b2f] text-[#fada78] px-4 sm:px-5 py-2 text-xs font-extrabold uppercase tracking-[0.12em] transition-colors inline-flex items-center gap-1.5"
            >
              <span>Register Free</span>
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          ) : (
            <button
              type="button"
              onClick={() => scrollToSection('register')}
              className="shrink-0 bg-[#1c2414] hover:bg-[#556b2f] text-[#fada78] px-4 sm:px-5 py-2 text-xs font-extrabold uppercase tracking-[0.12em] transition-colors cursor-pointer"
            >
              Register Free
            </button>
          )}
        </div>
      </nav>

      {/* 2. ABOUT & PROGRAMME LEDGER — Open Newspaper Broadsheet */}
      <section id="about" className="scroll-mt-36 event-paper-canvas py-14 sm:py-20 lg:py-24">
        <div className={shell}>
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-0 items-start">
            {/* Left Broadsheet Column */}
            <div className="lg:col-span-7 lg:pr-12 xl:pr-16 lg:border-r lg:border-[#1c2414]/15">
              <p className="font-mono-meta text-xs uppercase tracking-[0.22em] text-[#556b2f] font-semibold mb-3">
                01 / The Story Behind {eventData.title}
              </p>
              <h2 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-[-0.03em] leading-[1.03] text-[#1c2414] mb-7">
                Learning that goes{' '}
                <span className="font-serif-display italic font-normal text-[#556b2f]">
                  beyond
                </span>{' '}
                the regular classroom.
              </h2>

              <div className="space-y-5 text-[1.04rem] sm:text-[1.1rem] text-[#2b3323] leading-[1.72] max-w-[72ch]">
                {(eventData.aboutParagraphs || []).map((para, i) => (
                  <p key={i} className={i === 0 ? 'event-dropcap' : ''}>
                    {para}
                  </p>
                ))}
              </div>

              {/* Open Magazine Pull-Quote for Vision (NO rounded box!) */}
              {eventData.vision && (
                <blockquote className="mt-10 pl-6 sm:pl-8 border-l-4 border-[#ec5936] max-w-[68ch]">
                  <p className="font-mono-meta text-[11px] uppercase tracking-[0.2em] text-[#b83719] font-semibold mb-2">
                    Our Vision
                  </p>
                  <p className="font-serif-display italic text-2xl sm:text-[1.95rem] leading-[1.3] text-[#1c2414]">
                    “{eventData.vision}”
                  </p>
                </blockquote>
              )}
            </div>

            {/* Right Spec Ledger */}
            <div className="lg:col-span-5 lg:pl-12 xl:pl-16">
              <div className="border-t-[3px] border-[#1c2414] pt-5">
                <div className="flex items-baseline justify-between gap-4 mb-5">
                  <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                    Programme Sheet
                  </h3>
                  <span className="font-mono-meta text-[11px] uppercase tracking-[0.18em] text-[#556b2f]">
                    REF · {eventData.slug?.toUpperCase() || 'EVENT'}
                  </span>
                </div>

                <dl className="divide-y divide-[#1c2414]/15 border-b border-[#1c2414]/15">
                  {overviewItems.map((row, idx) => (
                    <div
                      key={idx}
                      className="py-3.5 grid grid-cols-12 gap-3 items-baseline text-sm sm:text-[0.95rem]"
                    >
                      <dt className="col-span-5 font-mono-meta text-[11px] uppercase tracking-[0.08em] text-stone-600">
                        {row.label}
                      </dt>
                      <dd className="col-span-7 font-bold text-[#1c2414] text-right">
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                {/* Hand-stamped callout note */}
                <div className="mt-6 bg-[#fada78] border-2 border-[#1c2414] p-4 sm:p-5 event-stamp-shadow-sm flex items-start justify-between gap-4">
                  <p className="text-sm font-bold leading-snug text-[#1c2414]">
                    Not a paid course — a free community learning space created primarily for ITI &amp; college students.
                  </p>
                  <span className="font-serif-display text-3xl leading-none text-[#1c2414] shrink-0">
                    ₹0
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Objectives — Ruled Editorial Manifesto Index (NO 8 identical boxes!) */}
          {Array.isArray(eventData.objectives) && eventData.objectives.length > 0 && (
            <div className="mt-16 sm:mt-20 pt-10 border-t-2 border-[#1c2414]">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
                <div>
                  <p className="font-mono-meta text-xs uppercase tracking-[0.22em] text-[#556b2f] font-semibold">
                    What Drives This Series
                  </p>
                  <h3 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">
                    Our {pad2(eventData.objectives.length)} Objectives
                  </h3>
                </div>
                <p className="font-mono-meta text-xs uppercase tracking-[0.14em] text-stone-600">
                  Practical · Accessible · Free
                </p>
              </div>

              <ol className="grid md:grid-cols-2 gap-x-12 lg:gap-x-16">
                {eventData.objectives.map((obj, idx) => (
                  <li
                    key={idx}
                    className="group border-t border-[#1c2414]/20 py-5 flex items-baseline gap-5 sm:gap-6 hover:pl-2 transition-all duration-200"
                  >
                    <span className="font-serif-display italic text-3xl sm:text-4xl text-[#556b2f] group-hover:text-[#ec5936] transition-colors tabular-nums shrink-0 leading-none">
                      {pad2(idx + 1)}
                    </span>
                    <p className="text-base sm:text-[1.05rem] font-semibold text-[#1c2414] leading-snug">
                      {obj}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </section>

      {/* Split Color-Block Spread: How It Works × Who Can Participate */}
      <section className="grid lg:grid-cols-2 border-y-2 border-[#1c2414]">
        {/* Left Dark Olive Band — Sunday 2-Hour Rundown */}
        <div className="bg-[#232f17] text-[#f7f3ea] px-5 sm:px-8 lg:px-12 xl:px-16 py-14 sm:py-16 lg:py-20">
          <div className="max-w-[700px] lg:ml-auto">
            <p className="font-mono-meta text-xs uppercase tracking-[0.22em] text-[#fada78] mb-2">
              Sunday Format · ~2 Hours
            </p>
            <h3 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight mb-4">
              How every session unfolds
            </h3>
            {eventData.howItWorksIntro && (
              <p className="text-white/80 text-sm sm:text-base leading-relaxed mb-8">
                {eventData.howItWorksIntro}
              </p>
            )}
            <ol className="relative space-y-5 border-l border-[#fada78]/40 pl-6">
              {(eventData.howItWorks || []).map((item, idx) => (
                <li key={idx} className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[29px] top-1.5 w-2.5 h-2.5 bg-[#fada78] rotate-45"
                  />
                  <span className="font-mono-meta text-[11px] uppercase tracking-[0.16em] text-[#fada78]/90 block mb-0.5">
                    Part {pad2(idx + 1)}
                  </span>
                  <p className="text-base sm:text-lg font-medium text-[#fffdf7] leading-snug">
                    {item}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Right Warm Terracotta-Sand Band — Who Can Join */}
        <div className="bg-[#efe4cf] text-[#1c2414] px-5 sm:px-8 lg:px-12 xl:px-16 py-14 sm:py-16 lg:py-20 lg:border-l-2 lg:border-[#1c2414]">
          <div className="max-w-[700px] lg:mr-auto flex flex-col h-full justify-between">
            <div>
              <p className="font-mono-meta text-xs uppercase tracking-[0.22em] text-[#b83719] font-semibold mb-2">
                Open Door Learning
              </p>
              <h3 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight mb-6">
                Who can participate?
              </h3>
              <ul className="divide-y divide-[#1c2414]/15 border-y border-[#1c2414]/15">
                {(eventData.whoCanParticipate || []).map((item, idx) => (
                  <li
                    key={idx}
                    className="py-3.5 flex items-center justify-between gap-4 text-base sm:text-lg font-bold"
                  >
                    <span>{item}</span>
                    <span className="font-mono-meta text-xs text-[#556b2f] shrink-0">
                      0{idx + 1}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {eventData.whoCanParticipateNote && (
              <p className="mt-8 pt-5 border-t-2 border-[#ec5936] text-sm sm:text-base font-bold text-[#7a2410] flex items-start gap-3">
                <span className="font-serif-display italic text-2xl leading-none text-[#ec5936]">
                  *
                </span>
                <span>{eventData.whoCanParticipateNote}</span>
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Optional Event Photos — Contact Sheet Layout */}
      {eventPhotos.length > 0 && (
        <section id="photos" className="scroll-mt-36 bg-[#fffdf7] py-14 sm:py-20 border-b border-[#1c2414]/15">
          <div className={shell}>
            <div className="flex flex-wrap items-end justify-between gap-4 pb-5 mb-8 border-b-2 border-[#1c2414]">
              <div>
                <p className="font-mono-meta text-xs uppercase tracking-[0.22em] text-[#556b2f] font-semibold">
                  Field Contact Sheet
                </p>
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight mt-1">
                  Photos &amp; Highlights
                </h2>
              </div>
              <span className="font-mono-meta text-xs uppercase tracking-[0.16em] text-stone-600">
                {pad2(eventPhotos.length)} Frames
              </span>
            </div>

            <div
              className={`grid gap-6 ${
                eventPhotos.length === 1
                  ? 'grid-cols-1 max-w-4xl'
                  : eventPhotos.length === 2
                    ? 'grid-cols-1 md:grid-cols-2'
                    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {eventPhotos.map((photo, idx) => (
                <figure
                  key={`${photo.url.slice(-24)}-${idx}`}
                  className={
                    eventPhotos.length >= 3 && idx === 0 ? 'sm:col-span-2 lg:col-span-2' : ''
                  }
                >
                  <button
                    type="button"
                    onClick={() => setActivePhoto(photo)}
                    className="group relative block w-full overflow-hidden border-2 border-[#1c2414] bg-stone-200 aspect-[16/10] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#556b2f]"
                  >
                    <img
                      src={photo.url}
                      alt={photo.caption || `${eventData.title} photo ${idx + 1}`}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    />
                    <span className="absolute top-3 right-3 bg-[#1c2414]/85 text-[#fada78] p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Maximize2 size={14} aria-hidden="true" />
                    </span>
                  </button>
                  <figcaption className="mt-2.5 flex items-baseline justify-between gap-4 border-b border-[#1c2414]/15 pb-2">
                    <span className="font-mono-meta text-[11px] uppercase tracking-[0.14em] text-[#556b2f] font-semibold shrink-0">
                      FIG. {pad2(idx + 1)}
                    </span>
                    <span className="text-sm text-stone-700 truncate">
                      {photo.caption || `${eventData.title} session highlight`}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. WHAT YOU WILL LEARN — Crisp Architectural 2×2 Syllabus Grid (NO rounded SaaS cards!) */}
      <section id="learn" className="scroll-mt-36 bg-[#fffdf7] py-16 sm:py-20 lg:py-24">
        <div className={shell}>
          <div className="grid lg:grid-cols-12 gap-6 items-end mb-10 sm:mb-12">
            <div className="lg:col-span-7">
              <p className="font-mono-meta text-xs uppercase tracking-[0.22em] text-[#556b2f] font-semibold mb-2">
                {eventPhotos.length > 0 ? '03' : '02'} / The Curriculum
              </p>
              <h2 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-[-0.03em] leading-[1.0]">
                Four tracks,{' '}
                <span className="font-serif-display italic font-normal text-[#556b2f]">
                  zero
                </span>{' '}
                jargon.
              </h2>
            </div>
            <p className="lg:col-span-5 text-stone-700 text-base sm:text-lg leading-relaxed">
              Practical, beginner-friendly workshops spanning career readiness, digital media, mental well-being, and environmental action.
            </p>
          </div>

          <div className="grid md:grid-cols-2 border-t-2 border-l border-r border-b-2 border-[#1c2414]">
            {categories.map((cat, idx) => {
              const style =
                TRACK_PALETTE[cat.accent] ||
                Object.values(TRACK_PALETTE)[idx % 4];
              return (
                <article
                  key={idx}
                  className={`relative p-6 sm:p-8 lg:p-10 transition-colors duration-200 border-b border-[#1c2414]/25 ${
                    idx % 2 === 0 ? 'md:border-r md:border-r-[#1c2414]/25' : ''
                  } ${style.tintHover}`}
                >
                  <div className={`w-16 h-1.5 ${style.bar} mb-6`} aria-hidden="true" />
                  <div className="flex items-start justify-between gap-4 mb-6">
                    <h3 className="text-2xl sm:text-[1.75rem] font-extrabold tracking-tight leading-tight max-w-md">
                      {cat.title}
                    </h3>
                    <span className="font-serif-display italic text-5xl sm:text-6xl leading-none text-[#1c2414]/15 select-none shrink-0">
                      {pad2(idx + 1)}
                    </span>
                  </div>
                  <ul className="divide-y divide-[#1c2414]/12 border-t border-[#1c2414]/12">
                    {(cat.topics || []).map((topic, tIdx) => (
                      <li
                        key={tIdx}
                        className="py-3 flex items-center justify-between gap-3 text-sm sm:text-base font-semibold text-[#1c2414]"
                      >
                        <span>{topic}</span>
                        <span className={`font-mono-meta text-[11px] font-semibold px-2 py-0.5 shrink-0 ${style.tag}`}>
                          {pad2(tIdx + 1)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. MEET OUR TRAINERS — Symmetrical Editorial Portrait Grid */}
      <section id="trainers" className="scroll-mt-36 event-paper-canvas py-14 sm:py-20 lg:py-24 border-t border-[#1c2414]/15">
        <div className={shell}>
          <div className="grid lg:grid-cols-12 gap-6 items-end mb-10 sm:mb-12">
            <div className="lg:col-span-7">
              <p className="font-mono-meta text-xs uppercase tracking-[0.22em] text-[#556b2f] font-semibold mb-2">
                {eventPhotos.length > 0 ? '04' : '03'} / The Lineup
              </p>
              <h2 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-[-0.03em] leading-[1.0]">
                Meet the people{' '}
                <span className="font-serif-display italic font-normal text-[#ec5936]">
                  leading
                </span>{' '}
                the room.
              </h2>
            </div>
            <p className="lg:col-span-5 text-stone-700 text-base sm:text-lg leading-relaxed">
              Practitioners, educators, and creators sharing hands-on experience from their own fields.
            </p>
          </div>

          {(() => {
            const useFourCols = trainers.length % 4 === 0 || trainers.length >= 7;
            const cardWidthCls = useFourCols
              ? 'w-full sm:w-[calc(50%-0.625rem)] lg:w-[calc(33.333%-1rem)] xl:w-[calc(25%-1.125rem)]'
              : 'w-full sm:w-[calc(50%-0.625rem)] lg:w-[calc(33.333%-1rem)]';
            return (
              <div className="flex flex-wrap justify-center items-stretch gap-4 sm:gap-5 lg:gap-6">
                {trainers.map((trainer, idx) => {
                  const poster = TRAINER_POSTERS[idx % TRAINER_POSTERS.length];
                  const hasProfileDetails = Boolean(
                    (trainer.bio && trainer.bio.trim().length > 0) ||
                    (trainer.expertise && trainer.expertise.trim().length > 52)
                  );
                  return (
                    <article
                      key={`${trainer.name}-${idx}`}
                      className={`group flex flex-row sm:flex-col bg-[#fffdf7] border-2 border-[#1c2414] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_0_#1c2414] ${cardWidthCls}`}
                    >
                      {/* Uniform 4:5 Passport Portrait (full-height side thumb on mobile, stacked 4:5 on tablet/desktop) */}
                      <div className="relative w-[112px] shrink-0 self-stretch min-h-[152px] sm:w-full sm:self-auto sm:min-h-0 sm:aspect-[4/5] overflow-hidden border-r-2 sm:border-r-0 sm:border-b-2 border-[#1c2414] bg-[#2a3818]">
                        <TrainerPortrait trainer={trainer} idx={idx} poster={poster} />
                      </div>

                      {/* Locked symmetrical content stack — every row shares identical baselines */}
                        <div className="p-3.5 sm:p-5 flex-1 flex flex-col min-w-0">
                        <div className="hidden sm:flex items-center justify-between gap-2 mb-2">
                          <span className="font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[#556b2f] font-semibold">
                            SPK · {pad2(idx + 1)}
                          </span>
                          <span aria-hidden="true" className={`w-6 h-1 ${poster.accent}`} />
                        </div>

                        <h3 className="text-[1.02rem] sm:text-xl font-extrabold tracking-tight text-[#1c2414] leading-[1.25] line-clamp-1">
                          {trainer.name}
                        </h3>

                        <p className="font-mono-meta text-[10px] sm:text-[11px] uppercase tracking-[0.06em] text-[#556b2f] font-semibold mt-1 sm:mt-1.5 leading-[1.45] line-clamp-2 min-h-[2.9em]">
                          {trainer.expertise}
                        </p>

                        <div className="mt-2.5 sm:mt-3 pt-2.5 sm:pt-3 border-t border-[#1c2414]/15 flex-1 flex flex-col">
                          <p className="text-[12.5px] sm:text-sm text-stone-700 leading-[1.55] line-clamp-3 sm:line-clamp-4 sm:min-h-[6.2em]">
                            {trainer.bio || 'Workshop facilitator bringing practical guidance and hands-on learning to participants.'}
                          </p>

                          <div className="mt-auto pt-2.5 sm:pt-4 flex items-center justify-between gap-2">
                            <span className="sm:hidden font-mono-meta text-[10px] uppercase tracking-[0.14em] text-stone-500 font-semibold">
                              SPK · {pad2(idx + 1)}
                            </span>
                            <span className="hidden sm:inline font-mono-meta text-[10px] uppercase tracking-[0.14em] text-stone-500">
                              Facilitator
                            </span>
                            {hasProfileDetails && (
                              <button
                                type="button"
                                onClick={() => setActiveTrainer({ trainer, idx, poster })}
                                className="inline-flex items-center gap-1 font-mono-meta text-[10px] sm:text-[11px] uppercase tracking-[0.08em] font-semibold text-[#1c2414] border-b border-[#1c2414] hover:text-[#ec5936] hover:border-[#ec5936] transition-colors cursor-pointer shrink-0"
                              >
                                <span>Full bio</span>
                                <ArrowUpRight size={12} aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            );
          })()}

          {eventData.trainersNote && (
            <div className="mt-10 sm:mt-12 border-y-2 border-[#1c2414] bg-[#fceae5] px-5 sm:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <Heart size={20} className="text-[#c94122] shrink-0" aria-hidden="true" />
                <p className="text-base sm:text-lg font-extrabold text-[#1c2414]">
                  {eventData.trainersNote}
                </p>
              </div>
              <span className="font-mono-meta text-[11px] uppercase tracking-[0.18em] text-[#9b2c13] font-semibold shrink-0">
                Special Session · Free
              </span>
            </div>
          )}
        </div>
      </section>

      {/* 5. WORKSHOP SCHEDULE — Open Printed Timetable */}
      <section id="schedule" className="scroll-mt-36 bg-[#fffdf7] py-16 sm:py-20 lg:py-24 border-y-2 border-[#1c2414]">
        <div className={shell}>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div>
              <p className="font-mono-meta text-xs uppercase tracking-[0.22em] text-[#556b2f] font-semibold mb-2">
                {eventPhotos.length > 0 ? '05' : '04'} / Sunday Calendar
              </p>
              <h2 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-[-0.03em] leading-[1.0]">
                Workshop Schedule
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {scheduleStatuses.length > 0 ? (
                scheduleStatuses.map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`px-3.5 py-1.5 font-mono-meta text-xs uppercase tracking-wider font-semibold border transition-colors cursor-pointer ${
                      statusFilter === status
                        ? 'bg-[#1c2414] text-[#fada78] border-[#1c2414]'
                        : 'border-[#1c2414]/25 text-stone-700 hover:border-[#1c2414]'
                    }`}
                  >
                    {status}
                  </button>
                ))
              ) : (
                <p className="font-mono-meta text-xs uppercase tracking-[0.14em] text-stone-600">
                  {pad2(schedule.length)} announced · {passWorkshops} total sessions
                </p>
              )}
            </div>
          </div>

          <div className="border-t-2 border-[#1c2414] divide-y divide-[#1c2414]/15">
            {filteredSchedule.map((row, idx) => {
              const statusClass =
                STATUS_STAMP[row.status] ||
                'border-stone-500 text-stone-700 bg-stone-100';
              const targetRegUrl = normalizeExternalUrl(row.registrationLink) || googleFormUrl;
              return (
                <div
                  key={`${row.title}-${idx}`}
                  className="group py-5 sm:py-6 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-6 items-start lg:items-center hover:bg-[#f7f3ea]/80 px-2 sm:px-3 -mx-2 sm:-mx-3 transition-colors"
                >
                  <div className="lg:col-span-5 flex items-baseline gap-4">
                    <span className="font-mono-meta text-xs font-semibold text-[#556b2f] shrink-0">
                      S{pad2(idx + 1)}
                    </span>
                    <div>
                      <h3 className="text-lg sm:text-xl font-extrabold text-[#1c2414] leading-snug">
                        {row.title}
                      </h3>
                      <p className="text-sm font-medium text-stone-600 mt-0.5 lg:hidden">
                        with <span className="text-[#1c2414] font-bold">{row.trainer}</span>
                      </p>
                    </div>
                  </div>

                  <div className="hidden lg:block lg:col-span-2 text-sm font-bold text-[#1c2414]">
                    {row.trainer}
                  </div>

                  <div className="lg:col-span-3 pl-8 lg:pl-0 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-meta text-xs text-stone-700">
                    <span>{row.dateTime}</span>
                    <span aria-hidden="true" className="text-stone-400">·</span>
                    <span className="font-semibold text-[#1c2414]">{row.duration}</span>
                  </div>

                  <div className="lg:col-span-2 pl-8 lg:pl-0 flex items-center justify-between lg:justify-end gap-4">
                    <span
                      className={`inline-block border px-2.5 py-0.5 font-mono-meta text-[10px] font-bold uppercase tracking-wider ${statusClass}`}
                    >
                      {row.status || 'Upcoming'}
                    </span>
                    {targetRegUrl ? (
                      <a
                        href={targetRegUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-extrabold text-[#1c2414] border-b border-[#1c2414] hover:text-[#ec5936] hover:border-[#ec5936] transition-colors shrink-0"
                      >
                        <span>Register</span>
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => scrollToSection('register')}
                        className="inline-flex items-center gap-1 text-sm font-extrabold text-[#1c2414] border-b border-[#1c2414] hover:text-[#ec5936] hover:border-[#ec5936] transition-colors cursor-pointer shrink-0"
                      >
                        <span>Reserve</span>
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-5 font-mono-meta text-xs text-stone-600">
            Exact Sunday dates &amp; joining links will be published here and sent directly to registered learners.
          </p>
        </div>
      </section>

      {/* 6. LEARNING RESOURCES & YOUTUBE SCREENING ROOM */}
      <section id="resources" className="scroll-mt-36 event-paper-canvas py-16 sm:py-20 lg:py-24">
        <div className={shell}>
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Toolkit Index */}
            <div className="lg:col-span-7 flex flex-col justify-between">
              <div>
                <p className="font-mono-meta text-xs uppercase tracking-[0.22em] text-[#556b2f] font-semibold mb-2">
                  {eventPhotos.length > 0 ? '06' : '05'} / After The Live Call
                </p>
                <h2 className="text-4xl sm:text-5xl font-extrabold tracking-[-0.03em] leading-[1.03] mb-4">
                  What you take home
                </h2>
                <p className="text-stone-700 text-base sm:text-lg leading-relaxed max-w-2xl mb-8">
                  {eventData.learningResourcesIntro}
                </p>
              </div>

              <div className="border-t-2 border-[#1c2414] divide-y divide-[#1c2414]/15">
                {resources.map((res, idx) => (
                  <div
                    key={idx}
                    className="py-5 grid grid-cols-12 gap-4 items-start hover:bg-[#efe7d6]/60 px-2 -mx-2 transition-colors"
                  >
                    <span className="col-span-2 sm:col-span-1 font-mono-meta text-xs font-semibold text-[#556b2f] pt-1">
                      R{pad2(idx + 1)}
                    </span>
                    <div className="col-span-10 sm:col-span-11 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-extrabold text-[#1c2414]">{res.title}</h3>
                        {res.description && (
                          <p className="text-sm sm:text-[0.95rem] text-stone-700 mt-1 leading-relaxed">
                            {res.description}
                          </p>
                        )}
                      </div>
                      {res.url && (
                        <a
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono-meta text-xs font-semibold uppercase tracking-wider text-[#556b2f] border-b border-[#556b2f] shrink-0 self-start"
                        >
                          <span>Open</span>
                          <ExternalLink size={12} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Screening Room */}
            <div className="lg:col-span-5">
              <div className="relative h-full bg-[#1b2413] text-[#f7f3ea] border-2 border-[#1c2414] event-stamp-shadow overflow-hidden flex">
                {/* Decorative film sprocket rail */}
                <div aria-hidden="true" className="w-5 sm:w-6 shrink-0 border-r border-white/10 event-film-strip" />
                <div className="p-6 sm:p-8 lg:p-9 flex flex-col justify-between flex-1">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-5">
                      <span className="font-mono-meta text-[11px] uppercase tracking-[0.2em] text-[#fada78]">
                        Screening Room · Archive
                      </span>
                      <Play size={18} className="text-[#fada78]" aria-hidden="true" />
                    </div>
                    <h3 className="font-serif-display text-3xl sm:text-4xl leading-[1.08] text-[#fffdf7] mb-5">
                      Missed a Sunday?{' '}
                      <span className="italic text-[#fada78]">Rewatch</span> the highlights.
                    </h3>
                    <ul className="space-y-3 border-t border-white/15 pt-5 text-sm sm:text-[0.95rem] text-white/85">
                      {mediaPresence.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-3">
                          <span className="font-mono-meta text-[11px] text-[#fada78] pt-0.5 shrink-0">
                            {pad2(idx + 1)}
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-8 pt-6 border-t border-white/15 flex flex-col gap-3">
                    {eventData.youtubePlaylistUrl ? (
                      <a
                        href={eventData.youtubePlaylistUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 bg-[#fada78] text-[#1c2414] font-extrabold py-3.5 px-5 text-xs sm:text-sm uppercase tracking-wider hover:bg-[#ffe594] transition-colors"
                      >
                        <Play size={16} aria-hidden="true" />
                        <span>Open {eventData.title} YouTube Playlist</span>
                      </a>
                    ) : (
                      <p className="font-mono-meta text-xs text-[#fada78]/90 leading-relaxed">
                        Dedicated {eventData.title} YouTube playlist goes live once workshops begin.
                      </p>
                    )}
                    {eventData.youtubeChannelUrl && (
                      <a
                        href={eventData.youtubeChannelUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 border border-white/35 text-white hover:border-[#fada78] hover:text-[#fada78] font-bold py-3 px-5 text-xs sm:text-sm uppercase tracking-wider transition-colors"
                      >
                        <Globe size={15} aria-hidden="true" />
                        <span>Samikaran India YouTube</span>
                      </a>
                    )}
                  </div>
                </div>
                <div aria-hidden="true" className="w-5 sm:w-6 shrink-0 border-l border-white/10 event-film-strip" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FAQ — Asymmetric 2-Column Editorial Accordion */}
      {faqs.length > 0 && (
        <section id="faq" className="scroll-mt-36 bg-[#fffdf7] py-16 sm:py-20 lg:py-24 border-t border-[#1c2414]/15">
          <div className={shell}>
            <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-start">
              <div className="lg:col-span-4 lg:sticky lg:top-36">
                <p className="font-mono-meta text-xs uppercase tracking-[0.22em] text-[#556b2f] font-semibold mb-2">
                  {eventPhotos.length > 0 ? '07' : '06'} / Good To Know
                </p>
                <h2 className="text-4xl sm:text-5xl font-extrabold tracking-[-0.03em] leading-[1.03] mb-4">
                  Common questions.
                </h2>
                <p className="text-stone-700 text-sm sm:text-base leading-relaxed mb-5">
                  Still unsure about joining a Sunday workshop? Write to our team directly.
                </p>
                <a
                  href={`mailto:${eventData.contactEmail || 'info@samikaran.org'}`}
                  className="inline-flex items-center gap-2 font-mono-meta text-xs font-semibold uppercase tracking-wider text-[#1c2414] border-b-2 border-[#ec5936] pb-1 hover:text-[#ec5936] transition-colors"
                >
                  <Mail size={14} aria-hidden="true" />
                  <span>{eventData.contactEmail || 'info@samikaran.org'}</span>
                </a>
              </div>

              <div className="lg:col-span-8 border-t-2 border-[#1c2414] divide-y divide-[#1c2414]/15">
                {faqs.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={idx}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full py-5 sm:py-6 flex items-start justify-between gap-6 text-left cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#556b2f]"
                      >
                        <div className="flex items-baseline gap-4 sm:gap-5">
                          <span className="font-mono-meta text-xs text-[#556b2f] font-semibold shrink-0">
                            Q{pad2(idx + 1)}
                          </span>
                          <span className="text-lg sm:text-xl font-extrabold text-[#1c2414] group-hover:text-[#556b2f] transition-colors">
                            {faq.q}
                          </span>
                        </div>
                        <Plus
                          size={22}
                          aria-hidden="true"
                          className={`shrink-0 mt-0.5 text-[#1c2414] transition-transform duration-200 ${
                            isOpen ? 'rotate-45 text-[#ec5936]' : ''
                          }`}
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.22 }}
                            className="overflow-hidden"
                          >
                            <div className="pl-9 sm:pl-11 pr-6 pb-6 text-stone-700 text-base leading-relaxed max-w-[70ch]">
                              {faq.a}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 8. REGISTRATION — Full-Bleed Forest Invitation + Offset Paper Form */}
      <section id="register" className="scroll-mt-36 event-hero-canvas text-[#f7f3ea] py-16 sm:py-20 lg:py-24 border-t-2 border-[#1c2414]">
        <div className={shell}>
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-5 space-y-6">
              <p className="font-mono-meta text-xs uppercase tracking-[0.22em] text-[#fada78]">
                Free Seat Reservation
              </p>
              <h2 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-[-0.035em] leading-[0.98] text-[#fffdf7]">
                Save your{' '}
                <span className="font-serif-display italic font-normal text-[#fada78]">
                  Sunday
                </span>{' '}
                seat.
              </h2>
              <p className="text-white/85 text-base sm:text-lg leading-relaxed max-w-lg">
                {eventData.registrationIntro}
              </p>

              <ul className="border-t border-white/15 divide-y divide-white/15 text-sm sm:text-base max-w-md">
                <li className="py-3 flex items-center justify-between">
                  <span className="text-white/80">Participation fee</span>
                  <span className="font-mono-meta font-semibold text-[#fada78]">₹0 · Free</span>
                </li>
                <li className="py-3 flex items-center justify-between">
                  <span className="text-white/80">Format &amp; schedule</span>
                  <span className="font-mono-meta font-semibold text-white">{passFormat}</span>
                </li>
                <li className="py-3 flex items-center justify-between">
                  <span className="text-white/80">Confirmation email</span>
                  <a
                    href={`mailto:${eventData.contactEmail || 'info@samikaran.org'}`}
                    className="font-mono-meta font-semibold text-[#fada78] hover:underline"
                  >
                    {eventData.contactEmail || 'info@samikaran.org'}
                  </a>
                </li>
              </ul>

              {googleFormUrl && (
                <a
                  href={googleFormUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border-2 border-[#fada78] text-[#fada78] hover:bg-[#fada78] hover:text-[#1c2414] px-6 py-3 text-xs sm:text-sm font-extrabold uppercase tracking-wider transition-colors"
                >
                  <span>Open Google Form</span>
                  <ExternalLink size={15} aria-hidden="true" />
                </a>
              )}
            </div>

            {/* Tactile Tear-Off Form Sheet */}
            <div className="lg:col-span-7">
              <div className="bg-[#f7f3ea] text-[#1c2414] border-2 border-[#1c2414] event-stamp-shadow-yellow p-6 sm:p-8 lg:p-10">
                <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#1c2414]/20">
                  <span className="font-mono-meta text-xs uppercase tracking-[0.18em] text-[#556b2f] font-semibold">
                    {googleFormUrl ? 'Official Registration · Google Form' : 'Learner Registration Form'}
                  </span>
                  <span className="font-mono-meta text-xs text-stone-600">
                    {eventData.title}
                  </span>
                </div>

                {eventData.registrationEnabled === false ? (
                  <div className="text-center py-12 space-y-3">
                    <Users size={36} className="text-[#556b2f] mx-auto" aria-hidden="true" />
                    <h3 className="text-2xl font-extrabold">Registrations Currently Closed</h3>
                    <p className="text-sm text-stone-700">
                      Check back soon or email{' '}
                      <a
                        href={`mailto:${eventData.contactEmail || 'info@samikaran.org'}`}
                        className="text-[#556b2f] font-bold underline"
                      >
                        {eventData.contactEmail || 'info@samikaran.org'}
                      </a>
                      .
                    </p>
                  </div>
                ) : googleFormUrl ? (
                  <div className="py-6 sm:py-8 space-y-6">
                    <p className="font-serif-display text-3xl sm:text-4xl leading-[1.12] text-[#1c2414]">
                      Complete your free seat registration in under a minute.
                    </p>
                    <p className="text-sm sm:text-base text-stone-700 leading-relaxed max-w-xl">
                      Click below to open our official Google Form directly. After submitting, our team will share Sunday workshop dates, joining links, and learning resources on your email or WhatsApp.
                    </p>
                    <a
                      href={googleFormUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="event-btn-primary inline-flex items-center justify-center gap-3 bg-[#1c2414] hover:bg-[#556b2f] text-[#fada78] font-extrabold px-8 py-4 text-sm sm:text-base uppercase tracking-[0.1em] w-full sm:w-auto"
                    >
                      <span>Register via Google Form</span>
                      <ArrowUpRight size={18} strokeWidth={2.5} aria-hidden="true" />
                    </a>
                    <p className="font-mono-meta text-[11px] text-stone-600 break-all pt-2 border-t border-[#1c2414]/15">
                      Link: {googleFormUrl}
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleRegisterSubmit} className="space-y-6">
                    {submitStatus.message && (
                      <div
                        role="status"
                        className={`p-4 flex items-start gap-3 text-sm font-semibold border-2 ${
                          submitStatus.type === 'success'
                            ? 'bg-[#e6f2e8] text-[#134625] border-[#134625]'
                            : 'bg-[#fceae5] text-[#8a230e] border-[#8a230e]'
                        }`}
                      >
                        {submitStatus.type === 'success' ? (
                          <CheckCircle2 size={20} className="shrink-0 mt-0.5" aria-hidden="true" />
                        ) : (
                          <AlertCircle size={20} className="shrink-0 mt-0.5" aria-hidden="true" />
                        )}
                        <span>{submitStatus.message}</span>
                      </div>
                    )}

                    <div className="grid sm:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="ev-name" className="block font-mono-meta text-[11px] uppercase tracking-[0.14em] font-semibold text-stone-700 mb-1">
                          Full Name <span className="text-[#b83719]">*</span>
                        </label>
                        <input
                          id="ev-name"
                          type="text"
                          required
                          value={form.name}
                          onChange={(e) => setForm({ ...form, name: e.target.value })}
                          placeholder="Your full name"
                          className="event-field-input"
                        />
                      </div>
                      <div>
                        <label htmlFor="ev-phone" className="block font-mono-meta text-[11px] uppercase tracking-[0.14em] font-semibold text-stone-700 mb-1">
                          Phone / WhatsApp <span className="text-[#b83719]">*</span>
                        </label>
                        <input
                          id="ev-phone"
                          type="tel"
                          required
                          value={form.phone}
                          onChange={(e) => setForm({ ...form, phone: e.target.value })}
                          placeholder="+91 98765 43210"
                          className="event-field-input"
                        />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="ev-email" className="block font-mono-meta text-[11px] uppercase tracking-[0.14em] font-semibold text-stone-700 mb-1">
                          Email Address <span className="text-[#b83719]">*</span>
                        </label>
                        <input
                          id="ev-email"
                          type="email"
                          required
                          value={form.email}
                          onChange={(e) => setForm({ ...form, email: e.target.value })}
                          placeholder="you@example.com"
                          className="event-field-input"
                        />
                      </div>
                      <div>
                        <label htmlFor="ev-category" className="block font-mono-meta text-[11px] uppercase tracking-[0.14em] font-semibold text-stone-700 mb-1">
                          I am a
                        </label>
                        <select
                          id="ev-category"
                          value={form.category}
                          onChange={(e) => setForm({ ...form, category: e.target.value })}
                          className="event-field-input cursor-pointer"
                        >
                          <option value="ITI Student">ITI Student</option>
                          <option value="College / University Student">College / University Student</option>
                          <option value="Young Learner / Beginner">Young Learner / Beginner</option>
                          <option value="Educator / Partner">Educator / Partner</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="ev-institution" className="block font-mono-meta text-[11px] uppercase tracking-[0.14em] font-semibold text-stone-700 mb-1">
                          ITI / College / Institution
                        </label>
                        <input
                          id="ev-institution"
                          type="text"
                          value={form.institution}
                          onChange={(e) => setForm({ ...form, institution: e.target.value })}
                          placeholder="Institute name"
                          className="event-field-input"
                        />
                      </div>
                      <div>
                        <label htmlFor="ev-city" className="block font-mono-meta text-[11px] uppercase tracking-[0.14em] font-semibold text-stone-700 mb-1">
                          City / State
                        </label>
                        <input
                          id="ev-city"
                          type="text"
                          value={form.city}
                          onChange={(e) => setForm({ ...form, city: e.target.value })}
                          placeholder="e.g. Rohtak, Haryana"
                          className="event-field-input"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="ev-interests" className="block font-mono-meta text-[11px] uppercase tracking-[0.14em] font-semibold text-stone-700 mb-1">
                        Workshops of Interest (Optional)
                      </label>
                      <input
                        id="ev-interests"
                        type="text"
                        value={form.interests}
                        onChange={(e) => setForm({ ...form, interests: e.target.value })}
                        placeholder="e.g. Mobile Video Editing, Career Guidance, Climate Literacy"
                        className="event-field-input"
                      />
                    </div>

                    <div>
                      <label htmlFor="ev-message" className="block font-mono-meta text-[11px] uppercase tracking-[0.14em] font-semibold text-stone-700 mb-1">
                        Anything else to share? (Optional)
                      </label>
                      <textarea
                        id="ev-message"
                        rows={2}
                        value={form.message}
                        onChange={(e) => setForm({ ...form, message: e.target.value })}
                        placeholder="Questions or topics you'd love covered"
                        className="event-field-input resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="event-btn-primary w-full inline-flex items-center justify-center gap-2.5 bg-[#1c2414] hover:bg-[#556b2f] disabled:opacity-60 text-[#fada78] font-extrabold py-4 text-sm uppercase tracking-[0.12em] cursor-pointer"
                    >
                      <Send size={16} aria-hidden="true" />
                      <span>{submitting ? 'Submitting...' : 'Complete Free Registration'}</span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Cross-Links Row */}
      <div className="bg-[#f7f3ea] border-b border-[#1c2414]/15">
        <div className={`${shell} py-7 flex flex-wrap items-center justify-between gap-4`}>
          <p className="font-mono-meta text-xs uppercase tracking-[0.18em] text-stone-600">
            Continue exploring Samikaran India
          </p>
          <div className="flex flex-wrap items-center gap-6 text-sm font-extrabold">
            <Link
              to="/events"
              className="inline-flex items-center gap-1 text-[#1c2414] hover:text-[#ec5936] transition-colors"
            >
              <span>All Events</span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
            <Link
              to="/impact"
              className="inline-flex items-center gap-1 text-[#1c2414] hover:text-[#ec5936] transition-colors"
            >
              <span>Impact &amp; Programs</span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
            <Link
              to="/media"
              className="inline-flex items-center gap-1 text-[#1c2414] hover:text-[#ec5936] transition-colors"
            >
              <span>Media &amp; Updates</span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {/* Trainer Full Bio Modal */}
      <AnimatePresence>
        {activeTrainer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveTrainer(null)}
            className="fixed inset-0 z-[9999] bg-[#12180d]/90 flex items-center justify-center p-4 sm:p-6"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="trainer-modal-name"
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-3xl max-h-[88vh] overflow-y-auto bg-[#f7f3ea] text-[#1c2414] border-2 border-[#1c2414] event-stamp-shadow-yellow grid sm:grid-cols-12"
            >
              <button
                type="button"
                aria-label="Close trainer profile"
                onClick={() => setActiveTrainer(null)}
                className="absolute top-3 right-3 z-10 w-9 h-9 bg-[#1c2414] text-[#fada78] hover:bg-[#ec5936] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={18} aria-hidden="true" />
              </button>

              <div className="sm:col-span-5 bg-[#2a3818] border-b-2 sm:border-b-0 sm:border-r-2 border-[#1c2414]">
                <div className="aspect-[4/5] w-full max-w-[260px] sm:max-w-none mx-auto overflow-hidden">
                  <TrainerPortrait
                    trainer={activeTrainer.trainer}
                    idx={activeTrainer.idx}
                    poster={activeTrainer.poster}
                  />
                </div>
              </div>

              <div className="sm:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
                <p className="font-mono-meta text-[11px] uppercase tracking-[0.2em] text-[#556b2f] font-semibold mb-2">
                  SPK · {pad2(activeTrainer.idx + 1)} / {eventData.title}
                </p>
                <h3
                  id="trainer-modal-name"
                  className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1c2414] leading-tight pr-8"
                >
                  {activeTrainer.trainer.name}
                </h3>
                <p className="font-mono-meta text-xs uppercase tracking-[0.06em] text-[#556b2f] font-semibold mt-2 leading-relaxed border-b border-[#1c2414]/15 pb-4">
                  {activeTrainer.trainer.expertise}
                </p>
                {activeTrainer.trainer.bio && (
                  <p className="text-sm sm:text-base text-stone-800 leading-[1.7] mt-4">
                    {activeTrainer.trainer.bio}
                  </p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Photo Lightbox */}
      <AnimatePresence>
        {activePhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActivePhoto(null)}
            className="fixed inset-0 z-[9999] bg-[#12180d]/95 flex flex-col items-center justify-center p-4"
          >
            <button
              type="button"
              aria-label="Close photo"
              onClick={() => setActivePhoto(null)}
              className="absolute top-4 right-4 w-11 h-11 bg-[#fada78] text-[#1c2414] hover:bg-[#ec5936] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X size={20} aria-hidden="true" />
            </button>
            <img
              src={activePhoto.url}
              alt={activePhoto.caption || eventData.title}
              onClick={(e) => e.stopPropagation()}
              className="max-w-[92vw] max-h-[82vh] object-contain border-2 border-[#f7f3ea]"
            />
            {activePhoto.caption && (
              <p className="font-mono-meta text-xs uppercase tracking-wider text-[#fada78] mt-4 max-w-2xl text-center">
                {activePhoto.caption}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default EventPage;
