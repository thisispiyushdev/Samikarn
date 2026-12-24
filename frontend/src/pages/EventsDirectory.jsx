import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Image as ImageIcon } from 'lucide-react';
import SEO from '../components/SEO';
import { DEFAULT_EVENT_DATA } from '../data/defaultEvent';

const apiBase = import.meta.env.VITE_API_BASE_URL || '';

const EventsDirectory = () => {
  const [events, setEvents] = useState([DEFAULT_EVENT_DATA]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadEvents = (forceFresh = false) => {
      const qs = `activeOnly=1${forceFresh ? `&t=${Date.now()}` : ''}`;
      fetch(`${apiBase}/api/event/list?${qs}`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => {
          if (d?.success && Array.isArray(d.events)) {
            setEvents(d.events);
          }
        })
        .catch(() => {})
        .finally(() => setLoading(false));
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
  }, []);

  return (
    <div className="min-h-screen bg-[#faf9f5] py-10 sm:py-16">
      <SEO
        title="Events — Samikaran"
        description="Explore all ongoing and upcoming events, workshops, and learning initiatives by Samikaran India."
        path="/events"
      />
      <div className="w-full max-w-[1580px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-14">
        <header className="max-w-2xl mb-12">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary mb-2">
            Samikaran India
          </p>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 tracking-tight mb-4">
            Events &amp; Workshops
          </h1>
          <p className="text-stone-600 text-base sm:text-lg leading-relaxed">
            Discover our free skill-building series, community workshops, and upcoming initiatives. Click any event to view schedules, photos, resources, and registration.
          </p>
        </header>

        {loading && events.length === 0 ? (
          <div className="grid sm:grid-cols-2 gap-6 animate-pulse">
            <div className="h-72 bg-stone-200 rounded-2xl" />
            <div className="h-72 bg-stone-200 rounded-2xl" />
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-6 sm:gap-8">
            {events.map((ev) => {
              const photos = Array.isArray(ev.photos)
                ? ev.photos.map((p) => (typeof p === 'string' ? p : p?.url)).filter(Boolean)
                : [];
              return (
                <Link
                  key={ev.slug}
                  to={`/events/${ev.slug}`}
                  className="group bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
                >
                  {photos.length >= 2 ? (
                    <div className="grid grid-cols-2 gap-1 aspect-[16/9] bg-stone-200 overflow-hidden">
                      <img src={photos[0]} alt={`${ev.title} 1`} loading="lazy" className="w-full h-full object-cover" />
                      <img src={photos[1]} alt={`${ev.title} 2`} loading="lazy" className="w-full h-full object-cover" />
                    </div>
                  ) : photos[0] || ev.heroImage ? (
                    <div className="aspect-[16/9] bg-stone-200 overflow-hidden">
                      <img src={photos[0] || ev.heroImage} alt={ev.title} loading="lazy" className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <div className="aspect-[16/9] bg-gradient-to-br from-[#2d3b18] via-[#3e5221] to-[#232f12] p-7 flex flex-col justify-between text-white">
                      <span className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-white/15 text-secondary text-xs font-bold">
                        <Calendar size={13} aria-hidden="true" />
                        <span>{ev.badgeText || 'Event'}</span>
                      </span>
                      <div>
                        <p className="text-3xl font-black tracking-tight">{ev.title}</p>
                        {ev.tagline && <p className="text-sm font-bold text-secondary mt-1">{ev.tagline}</p>}
                      </div>
                    </div>
                  )}

                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-bold text-primary uppercase tracking-wider">
                        {ev.tagline || 'Samikaran Event'}
                      </span>
                      {photos.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-xs text-stone-500">
                          <ImageIcon size={13} aria-hidden="true" /> {photos.length} photos
                        </span>
                      )}
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 group-hover:text-primary transition-colors mb-2">
                      {ev.title}
                    </h2>
                    <p className="text-sm sm:text-base text-stone-600 leading-relaxed flex-1">
                      {ev.heroIntro || ev.subtitle}
                    </p>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-primary">
                      <span>View full event page</span>
                      <ArrowRight size={15} className="group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default EventsDirectory;
