import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Link } from 'react-router-dom';
import { gsap } from 'gsap';
import { Heart } from 'lucide-react';

import { cachedFetch } from '../../utils/cachedFetch';

const HERO_DESKTOP = '/hero_bg.webp';
const HERO_MOBILE = '/hero_bg-mobile.webp';

const getOptimalHeroWidth = () =>
  typeof window !== 'undefined' && window.innerWidth <= 768 ? 800 : 1440;

const HeroSection = ({ initialMedia = null }) => {
  const [currentHeroIdx, setCurrentHeroIdx] = useState(0);
  const [heroImages, setHeroImages] = useState([HERO_DESKTOP]);
  const [failedSlides, setFailedSlides] = useState({});

  useEffect(() => {
    const applyMedia = (data) => {
      const list = Array.isArray(data) ? data : data?.media;
      if (Array.isArray(list) && list.length > 0) {
        const extras = list
          .filter((m) => m.type === 'image')
          .map((m) => m.mainImage || m.url)
          .filter(Boolean);
        if (extras.length > 0) {
          setHeroImages([HERO_DESKTOP, ...extras]);
        }
      }
    };

    if (Array.isArray(initialMedia)) {
      applyMedia(initialMedia);
      return;
    }

    const width = getOptimalHeroWidth();
    cachedFetch(`${import.meta.env.VITE_API_BASE_URL || ''}/api/media?compact=1&w=${width}`, {
      onRevalidate: applyMedia,
    })
      .then((res) => res.json())
      .then(applyMedia)
      .catch((err) => {
        console.error('Failed to fetch carousel images:', err);
      });
  }, [initialMedia]);

  const validIndices = heroImages
    .map((_, idx) => idx)
    .filter((idx) => !failedSlides[idx]);

  useEffect(() => {
    if (validIndices.length <= 1) return undefined;
    const interval = setInterval(() => {
      setCurrentHeroIdx((prev) => {
        const currentPos = validIndices.indexOf(prev);
        const nextPos = currentPos === -1 ? 0 : (currentPos + 1) % validIndices.length;
        return validIndices[nextPos];
      });
    }, 5000);
    return () => clearInterval(interval);
  }, [validIndices.join(',')]);

  // Preload next slide in the background so transitions are seamless
  const nextHeroIdx =
    validIndices.length > 1
      ? validIndices[(Math.max(0, validIndices.indexOf(currentHeroIdx)) + 1) % validIndices.length]
      : -1;

  const heroRef = useRef(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.hero-element', {
        y: 16,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power2.out',
        clearProps: 'transform',
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  const { scrollY } = useScroll();
  const yParallax = useTransform(scrollY, [0, 1000], [0, 260]);

  return (
    <section
      ref={heroRef}
      className="relative min-h-[70vh] md:min-h-[90vh] flex flex-col items-center justify-center overflow-hidden pt-20 pb-10 bg-black"
    >
      {/* Parallax Background Container — immediately painted for optimal LCP */}
      <motion.div
        style={{ y: yParallax }}
        className="absolute inset-[-10%] w-[120%] h-[120%] z-0"
      >
        {heroImages.map((src, idx) => {
          if (failedSlides[idx]) return null;
          const isActive = idx === currentHeroIdx;
          const isDefault = idx === 0;
          const shouldEagerLoad = isDefault || isActive || idx === nextHeroIdx;
          return (
            <img
              key={`${idx}-${src.slice(-16)}`}
              src={src}
              srcSet={isDefault ? `${HERO_MOBILE} 768w, ${HERO_DESKTOP} 1440w` : undefined}
              sizes={isDefault ? '100vw' : undefined}
              width={isDefault ? 1440 : undefined}
              height={isDefault ? 810 : undefined}
              alt={isDefault ? 'Students attending a Samikaran workshop' : `Samikaran event highlight ${idx}`}
              fetchPriority={isDefault ? 'high' : shouldEagerLoad ? 'auto' : 'low'}
              loading={shouldEagerLoad ? 'eager' : 'lazy'}
              decoding={isDefault ? 'sync' : 'async'}
              onError={() => {
                if (!isDefault) {
                  setFailedSlides((prev) => ({ ...prev, [idx]: true }));
                }
              }}
              className={`w-full h-full object-cover absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                isActive ? 'opacity-100 z-[1]' : 'opacity-0 z-0 pointer-events-none'
              }`}
            />
          );
        })}
      </motion.div>

      {/* Strengthened gradient scrim to guarantee high text contrast across the entire photo */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/55 to-black/70 z-10" />

      {/* Decorative ambient glow */}
      <div className="absolute top-0 right-0 w-1/3 h-1/3 bg-orange-400/15 rounded-full blur-[100px] pointer-events-none z-10" />
      <div className="absolute bottom-0 left-0 w-1/2 h-1/2 bg-teal-400/15 rounded-full blur-[100px] pointer-events-none z-10" />

      <div className="container mx-auto px-4 z-20 flex flex-col items-center text-center w-full max-w-5xl">
        <h1 className="hero-element text-4xl sm:text-5xl md:text-6xl lg:text-8xl font-black leading-tight mb-6 md:mb-8 text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.65)] tracking-tighter">
          Welcome to{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#a8cb5c] via-[#e2e56f] to-[#fada78] drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)]">
            Samikaran
          </span>
        </h1>

        <p className="hero-element text-lg sm:text-xl md:text-2xl text-white/95 mb-12 max-w-2xl leading-relaxed font-medium text-balance drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]">
          Empowering every individual to live with purpose, dignity, and opportunity
        </p>

        <div className="hero-element flex gap-4 md:gap-6 flex-wrap justify-center">
          <Link
            to="/donate"
            className="flex items-center justify-center gap-2 bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-white px-7 sm:px-10 py-3.5 sm:py-4 rounded-full font-bold text-sm tracking-widest uppercase hover:scale-105 transition-all shadow-lg hover:shadow-xl"
          >
            <Heart size={18} fill="currentColor" aria-hidden="true" />
            <span>Donate</span>
          </Link>
          <Link
            to="/about"
            className="bg-black/35 backdrop-blur-md border border-white/60 text-white px-7 sm:px-10 py-3.5 sm:py-4 rounded-full font-bold text-sm tracking-widest uppercase hover:bg-black/50 transition-all shadow-lg"
          >
            Learn More
          </Link>
        </div>

        {/* Slide Indicators */}
        {validIndices.length > 1 && (
          <div className="mt-10 flex items-center justify-center gap-2" role="group" aria-label="Hero slide controls">
            {validIndices.map((slideIdx, dotNum) => {
              const active = slideIdx === currentHeroIdx;
              return (
                <button
                  key={slideIdx}
                  type="button"
                  aria-label={`Show slide ${dotNum + 1}`}
                  aria-pressed={active}
                  onClick={() => setCurrentHeroIdx(slideIdx)}
                  className={`h-2.5 rounded-full transition-all duration-300 ${
                    active ? 'w-8 bg-secondary' : 'w-2.5 bg-white/50 hover:bg-white/80'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default HeroSection;
