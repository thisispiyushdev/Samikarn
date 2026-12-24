import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Image as ImageIcon } from 'lucide-react';
import { DEFAULT_EVENT_DATA } from '../../data/defaultEvent';

const apiBase = import.meta.env.VITE_API_BASE_URL || '';

const EventCardMedia = ({ ev }) => {
  const photos = Array.isArray(ev.photos)
    ? ev.photos.map((p) => (typeof p === 'string' ? p : p?.url)).filter(Boolean)
    : [];

  if (photos.length >= 2) {
    return (
      <div className="grid grid-cols-2 gap-1 aspect-[16/9] bg-stone-200 overflow-hidden">
        <img
          src={photos[0]}
          alt={`${ev.title} highlight 1`}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
        />
        <img
          src={photos[1]}
          alt={`${ev.title} highlight 2`}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
        />
      </div>
    );
  }

  const single = photos[0] || ev.heroImage;
  if (single) {
    return (
      <div className="aspect-[16/9] bg-stone-200 overflow-hidden">
        <img
          src={single}
          alt={ev.title}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
        />
      </div>
    );
  }

  return (
    <div className="aspect-[16/9] bg-gradient-to-br from-[#2d3b18] via-[#3e5221] to-[#232f12] p-6 flex flex-col justify-between text-white">
      <span className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-white/15 text-secondary text-xs font-bold">
        <Calendar size={13} aria-hidden="true" />
        <span>{ev.badgeText || 'Samikaran Event'}</span>
      </span>
      <div>
        <p className="text-3xl font-black tracking-tight">{ev.title}</p>
        {ev.tagline && <p className="text-sm font-bold text-secondary mt-1">{ev.tagline}</p>}
      </div>
    </div>
  );
};

const EventsStrip = ({
  placement = 'impact',
  heading = 'Events & Initiatives',
  subheading = 'Explore our upcoming and ongoing workshops — click any event to open its full page.',
}) => {
  const [events, setEvents] = useState(() =>
    DEFAULT_EVENT_DATA.isActive ? [DEFAULT_EVENT_DATA] : []
  );

  useEffect(() => {
    const loadEvents = (forceFresh = false) => {
      const qs = `activeOnly=1&placement=${placement}${forceFresh ? `&t=${Date.now()}` : ''}`;
      fetch(`${apiBase}/api/event/list?${qs}`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => {
          if (d?.success && Array.isArray(d.events)) {
            setEvents(d.events);
          }
        })
        .catch(() => {
          // Keep current state if backend isn't reachable
        });
    };
    loadEvents(false);
    const onUpdated = () => loadEvents(true);
    const onStorage = (e) => {
      if (e.key === 'samikaran_event_version') loadEvents(true);
    };
    window.addEventListener('samikaran:event-updated', onUpdated);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('samikaran:event-updated', onUpdated);
      window.removeEventListener('storage', onStorage);
    };
  }, [placement]);

  if (events.length === 0) return null;

  return (
    <section className="py-12 md:py-20 bg-[#faf9f5] border-t border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary mb-2">
              Events
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 tracking-tight">
              {heading}
            </h2>
            {subheading && (
              <p className="text-stone-600 mt-2 text-sm sm:text-base max-w-2xl">
                {subheading}
              </p>
            )}
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline shrink-0"
          >
            <span>All events</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((ev) => {
            const photoCount = Array.isArray(ev.photos) ? ev.photos.length : 0;
            return (
              <Link
                key={ev.slug}
                to={`/events/${ev.slug}`}
                className="group bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
              >
                <div className="relative">
                  <EventCardMedia ev={ev} />
                  {photoCount > 0 && (
                    <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/65 text-white text-xs font-medium backdrop-blur-sm">
                      <ImageIcon size={12} aria-hidden="true" />
                      {photoCount}
                    </span>
                  )}
                </div>
                <div className="p-5 sm:p-6 flex-1 flex flex-col">
                  <div className="flex items-center gap-2 text-xs font-semibold text-primary mb-2">
                    <span>{ev.tagline || ev.subtitle || 'Event'}</span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 group-hover:text-primary transition-colors mb-2">
                    {ev.title}
                  </h3>
                  <p className="text-sm text-stone-600 leading-relaxed line-clamp-3 flex-1">
                    {ev.heroIntro || ev.subtitle}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-primary">
                    <span>Open event page</span>
                    <ArrowRight size={15} className="group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default EventsStrip;
