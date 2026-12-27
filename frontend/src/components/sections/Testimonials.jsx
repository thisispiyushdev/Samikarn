import React, { useState, useEffect } from 'react';

import { cachedFetch } from '../../utils/cachedFetch';

const apiBase = import.meta.env.VITE_API_BASE_URL || '';

const TestimonialCard = ({ name, role, text, avatar, className = '' }) => (
  <div className={`bg-white p-6 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow duration-300 w-full break-inside-avoid ${className}`}>
    <div className="flex items-center gap-4 mb-4">
      {avatar ? (
        <img
          src={avatar}
          alt={name}
          loading="lazy"
          decoding="async"
          width="48"
          height="48"
          className="w-12 h-12 rounded-full object-cover bg-gray-100 border border-gray-200 shrink-0"
        />
      ) : (
        <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-500 font-bold text-xl shrink-0">
          {name?.charAt(0)}
        </div>
      )}
      <div className="min-w-0">
        <h3 className="font-bold text-gray-900 leading-tight truncate">{name}</h3>
        <p className="text-xs font-medium text-gray-600 uppercase tracking-widest mt-0.5 truncate">{role}</p>
      </div>
    </div>
    <p className="text-gray-600 leading-relaxed text-sm">
      "{text}"
    </p>
  </div>
);

const Testimonials = ({ initialTestimonials = null }) => {
  const [testimonials, setTestimonials] = useState(() =>
    Array.isArray(initialTestimonials)
      ? initialTestimonials.filter((t) => t.is_active !== false)
      : []
  );
  const [loading, setLoading] = useState(!Array.isArray(initialTestimonials));

  useEffect(() => {
    const applyTestimonials = (data) => {
      if (data?.success && Array.isArray(data.testimonials)) {
        setTestimonials(data.testimonials.filter((t) => t.is_active !== false));
      }
    };

    const fetchFresh = () => {
      fetch(`${apiBase}/api/testimonials?compact=1&t=${Date.now()}`, { cache: 'no-store' })
        .then((res) => res.json())
        .then(applyTestimonials)
        .catch(() => {})
        .finally(() => setLoading(false));
    };

    if (Array.isArray(initialTestimonials)) {
      setTestimonials(initialTestimonials.filter((t) => t.is_active !== false));
      setLoading(false);
    } else {
      cachedFetch(`${apiBase}/api/testimonials?compact=1`, {
        onRevalidate: applyTestimonials,
      }, 30000)
        .then((res) => res.json())
        .then(applyTestimonials)
        .catch((err) => {
          console.error('Failed to load testimonials:', err);
        })
        .finally(() => setLoading(false));
    }

    const onUpdated = () => fetchFresh();
    const onStorage = (e) => {
      if (e.key === 'samikaran_testimonials_version') fetchFresh();
    };
    window.addEventListener('samikaran:testimonials-updated', onUpdated);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('samikaran:testimonials-updated', onUpdated);
      window.removeEventListener('storage', onStorage);
    };
  }, [initialTestimonials]);

  if (loading) {
    return (
      <section className="py-12 md:py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="h-10 w-64 bg-gray-200 rounded-lg mx-auto mb-10 animate-pulse" />
          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {[0, 1, 2].map((i) => (
              <div key={i} className="bg-white rounded-xl p-6 border border-gray-100 h-44 animate-pulse space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gray-200" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-28 bg-gray-200 rounded" />
                    <div className="h-3 w-20 bg-gray-100 rounded" />
                  </div>
                </div>
                <div className="h-3 w-full bg-gray-100 rounded" />
                <div className="h-3 w-4/5 bg-gray-100 rounded" />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (testimonials.length === 0) {
    return null;
  }

  // Fewer than 6 testimonials: render EACH item strictly ONCE in a clean centered grid (never duplicate!).
  if (testimonials.length < 6) {
    const gridClass =
      testimonials.length === 1
        ? 'grid-cols-1 max-w-md mx-auto'
        : testimonials.length === 2
          ? 'grid-cols-1 sm:grid-cols-2 max-w-3xl mx-auto'
          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 max-w-5xl mx-auto';

    return (
      <section className="py-12 md:py-24 bg-gray-50 overflow-hidden relative">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/5 rounded-full blur-3xl z-0 pointer-events-none" />
        <div className="container mx-auto px-4 relative z-10 text-center mb-10 md:mb-14">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 mb-4 md:mb-6">Voices of Impact</h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Read the stories of transformation and growth from the individuals we have worked with.
          </p>
        </div>

        <div className={`relative z-10 px-4 grid gap-6 ${gridClass}`}>
          {testimonials.map((t, i) => (
            <TestimonialCard key={t.id || i} {...t} />
          ))}
        </div>
      </section>
    );
  }

  // 6+ testimonials: split across 3 marquee columns (seamless loop duplicates once per column).
  const third = Math.ceil(testimonials.length / 3);
  const col1 = testimonials.slice(0, third);
  const col2 = testimonials.slice(third, third * 2);
  const col3 = testimonials.slice(third * 2);

  return (
    <section className="py-10 md:py-24 bg-gray-50 overflow-hidden relative">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/5 rounded-full blur-3xl z-0 pointer-events-none" />
      <div className="container mx-auto px-4 relative z-10 text-center mb-10 md:mb-16">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 mb-4 md:mb-6">Voices of Impact</h2>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Read the stories of transformation and growth from the individuals we have worked with.
        </p>
      </div>

      <div className="relative max-w-7xl mx-auto px-4">
        <div className="flex gap-6 justify-center h-[520px] md:h-[700px] overflow-hidden group [mask-image:linear-gradient(to_bottom,transparent,black_10%,black_90%,transparent)]">
          {col1.length > 0 && (
            <div className="flex-1 max-w-[350px] relative">
              <div className="w-full absolute top-0 animate-marquee-vertical-down flex flex-col">
                {[...col1, ...col1].map((t, i) => (
                  <TestimonialCard key={`c1-${t.id || i}-${i}`} {...t} className="mb-6" />
                ))}
              </div>
            </div>
          )}

          {col2.length > 0 && (
            <div className="flex-1 max-w-[350px] relative hidden md:block">
              <div className="w-full absolute top-0 animate-marquee-vertical-up flex flex-col">
                {[...col2, ...col2].map((t, i) => (
                  <TestimonialCard key={`c2-${t.id || i}-${i}`} {...t} className="mb-6" />
                ))}
              </div>
            </div>
          )}

          {col3.length > 0 && (
            <div className="flex-1 max-w-[350px] relative hidden lg:block">
              <div className="w-full absolute top-0 animate-marquee-vertical-down flex flex-col">
                {[...col3, ...col3].map((t, i) => (
                  <TestimonialCard key={`c3-${t.id || i}-${i}`} {...t} className="mb-6" />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
