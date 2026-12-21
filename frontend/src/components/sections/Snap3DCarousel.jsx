import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ImageOff, RefreshCcw } from 'lucide-react';

const Snap3DCarousel = ({
  items = [],
  onImageClick,
  isPaused = false,
  loading = false,
  error = '',
  onRetry,
}) => {
  const safeItems = Array.isArray(items) ? items : [];

  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [failedImages, setFailedImages] = useState({});
  const [windowWidth, setWindowWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1200
  );

  useEffect(() => {
    const handleResize = () => {
      setWindowWidth((prev) => (prev !== window.innerWidth ? window.innerWidth : prev));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (safeItems.length > 0 && activeIndex >= safeItems.length) {
      setActiveIndex(0);
    }
  }, [safeItems.length, activeIndex]);

  useEffect(() => {
    if (isHovered || isPaused || safeItems.length <= 1) return;

    const interval = setInterval(() => {
      setActiveIndex((current) => (current + 1) % safeItems.length);
    }, 4000);

    return () => clearInterval(interval);
  }, [safeItems.length, isHovered, isPaused]);

  const handleNext = () => {
    if (safeItems.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % safeItems.length);
  };

  const handlePrev = () => {
    if (safeItems.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + safeItems.length) % safeItems.length);
  };

  const isMobile = windowWidth < 768;
  const centerWidth = isMobile ? Math.round(windowWidth * 0.8) : 600;
  const centerHeight = isMobile ? Math.round(centerWidth * (4 / 6)) : 400;

  const getCardStyle = (index) => {
    let distance = index - activeIndex;
    if (distance > safeItems.length / 2) distance -= safeItems.length;
    if (distance < -safeItems.length / 2) distance += safeItems.length;

    const absDistance = Math.abs(distance);

    let scale = 1;
    let opacity = 1;
    let x = 0;
    let zIndex = 50;

    const offset1 = isMobile ? centerWidth * 0.6 : 320;
    const offset2 = isMobile ? centerWidth * 0.9 : 500;
    const offset3 = isMobile ? centerWidth * 1.1 : 620;
    const offsetHidden = isMobile ? centerWidth * 1.3 : 700;

    if (absDistance === 0) {
      scale = 1;
      opacity = 1;
      x = 0;
      zIndex = 50;
    } else if (absDistance === 1) {
      scale = 0.65;
      opacity = 0.8;
      x = distance > 0 ? offset1 : -offset1;
      zIndex = 40;
    } else if (absDistance === 2) {
      scale = 0.45;
      opacity = 0.5;
      x = distance > 0 ? offset2 : -offset2;
      zIndex = 30;
    } else if (absDistance === 3) {
      scale = 0.3;
      opacity = 0.3;
      x = distance > 0 ? offset3 : -offset3;
      zIndex = 20;
    } else {
      scale = 0;
      opacity = 0;
      x = distance > 0 ? offsetHidden : -offsetHidden;
      zIndex = 10;
    }

    return {
      scale,
      opacity,
      x,
      zIndex,
      width: centerWidth,
      height: centerHeight,
      absDistance,
    };
  };

  const activeItem = safeItems.length > 0 ? safeItems[activeIndex] : null;
  const hasMultiple = safeItems.length > 1;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Moments That Define Us"
      className="relative w-full overflow-hidden bg-primary py-14 md:py-24 min-h-[70vh] md:min-h-[90vh] flex flex-col justify-center items-center font-sans"
    >
      <div className="text-center px-4 z-10 mb-6 md:mb-8">
        <h2 className="text-3xl sm:text-4xl md:text-6xl font-extrabold text-white tracking-tight">
          Moments That Define Us
        </h2>
      </div>

      {loading && safeItems.length === 0 ? (
        <div
          className="relative w-full max-w-[1200px] flex items-center justify-center mt-8 px-4"
          aria-busy="true"
          aria-live="polite"
        >
          <div
            className="relative rounded-2xl bg-white/10 border border-white/20 animate-pulse flex flex-col items-center justify-center gap-3"
            style={{ width: centerWidth, height: centerHeight, maxWidth: '100%' }}
          >
            <div className="w-10 h-10 rounded-full border-2 border-white/30 border-t-white animate-spin" />
            <span className="text-white/80 text-sm font-medium tracking-wide">
              Loading moments...
            </span>
          </div>
        </div>
      ) : safeItems.length === 0 ? (
        <div className="relative z-10 mt-8 px-6 py-10 rounded-2xl bg-black/20 border border-white/15 text-center max-w-md mx-4">
          <ImageOff className="w-10 h-10 text-white/70 mx-auto mb-3" aria-hidden="true" />
          <p className="text-white font-semibold text-lg mb-2">
            {error ? 'Could not load gallery moments' : 'Moments gallery is being updated'}
          </p>
          <p className="text-white/80 text-sm mb-5">
            {error || 'Check back shortly for highlights from our workshops and programs.'}
          </p>
          {error && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-primary font-bold text-sm hover:bg-secondary hover:text-gray-900 transition-colors"
            >
              <RefreshCcw size={16} aria-hidden="true" />
              <span>Try Again</span>
            </button>
          )}
        </div>
      ) : (
        <>
          <div
            className="relative w-full max-w-[1200px] flex items-center justify-center mt-12"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            {hasMultiple && (
              <button
                type="button"
                aria-label="Previous moment"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrev();
                }}
                className="absolute left-2 sm:left-4 md:left-12 z-[70] p-2.5 sm:p-4 bg-black/55 hover:bg-yellow-400 text-white hover:text-black rounded-full backdrop-blur-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <ArrowRight size={24} className="rotate-180" aria-hidden="true" />
              </button>
            )}

            <div className="relative flex items-center justify-center w-full h-[320px] sm:h-[420px] md:h-[500px] perspective-1000">
              {safeItems.map((item, index) => {
                const { scale, opacity, x, zIndex, width, height, absDistance } = getCardStyle(index);
                const isActive = index === activeIndex;
                const itemKey = item._id || item.id || index;
                const src =
                  item.mainImage ||
                  item.url ||
                  item.image ||
                  item.image_url ||
                  '';
                const isBroken = !src || failedImages[itemKey];

                return (
                  <motion.div
                    key={itemKey}
                    role="button"
                    tabIndex={isActive ? 0 : -1}
                    aria-label={
                      item.title
                        ? `View moment: ${item.title}`
                        : `View moment ${index + 1} of ${safeItems.length}`
                    }
                    className="absolute cursor-pointer rounded-xl overflow-hidden shadow-2xl group bg-black/25 focus:outline-none focus-visible:ring-4 focus-visible:ring-secondary"
                    initial={false}
                    animate={{
                      scale,
                      opacity,
                      x,
                      zIndex,
                    }}
                    transition={{
                      type: 'spring',
                      stiffness: 200,
                      damping: 25,
                      mass: 1,
                    }}
                    style={{
                      width: `${width}px`,
                      height: `${height}px`,
                      originX: 0.5,
                      originY: 0.5,
                    }}
                    onClick={() => {
                      if (isActive) {
                        onImageClick && onImageClick(item, index);
                      } else {
                        setActiveIndex(index);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (isActive) {
                          onImageClick && onImageClick(item, index);
                        } else {
                          setActiveIndex(index);
                        }
                      }
                    }}
                  >
                    {isBroken ? (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-black/40 text-white/80 p-4 text-center">
                        <ImageOff className="w-8 h-8 mb-2 opacity-80" aria-hidden="true" />
                        <span className="text-sm font-medium">
                          {item.title || 'Image unavailable'}
                        </span>
                      </div>
                    ) : (
                      <motion.img
                        layoutId={`carousel-img-${itemKey}`}
                        src={src}
                        alt={item.title || `Samikaran workshop moment ${index + 1}`}
                        loading={absDistance <= 1 ? 'eager' : 'lazy'}
                        decoding="async"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [itemKey]: true }))
                        }
                        style={{ borderRadius: 16 }}
                        className="w-full h-full object-cover transition-transform duration-1000 ease-out group-hover:scale-105"
                      />
                    )}
                  </motion.div>
                );
              })}

              {/* Camera Brackets */}
              <div
                aria-hidden="true"
                className="absolute w-[90%] md:w-[640px] h-[300px] md:h-[440px] pointer-events-none z-[60] hidden md:flex flex-col justify-between"
              >
                <div className="flex justify-between w-full h-10">
                  <div className="w-8 h-full border-t-2 border-l-2 border-white/50" />
                  <div className="w-8 h-full border-t-2 border-r-2 border-white/50" />
                </div>
                <div className="flex justify-between w-full h-10">
                  <div className="w-8 h-full border-b-2 border-l-2 border-white/50" />
                  <div className="w-8 h-full border-b-2 border-r-2 border-white/50" />
                </div>
              </div>
            </div>

            {hasMultiple && (
              <button
                type="button"
                aria-label="Next moment"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNext();
                }}
                className="absolute right-2 sm:right-4 md:right-12 z-[70] p-2.5 sm:p-4 bg-black/55 hover:bg-yellow-400 text-white hover:text-black rounded-full backdrop-blur-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <ArrowRight size={24} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="mt-6 md:mt-0 md:absolute md:bottom-12 text-center z-10 w-full px-4">
            <motion.div
              key={`footer-${activeIndex}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              {activeItem?.date && (
                <div className="text-white/80 font-medium tracking-[0.2em] text-xs mb-2">
                  {new Date(activeItem.date).getFullYear() || new Date().getFullYear()}
                </div>
              )}
              <div className="text-white/95 font-bold uppercase tracking-[0.1em] text-xs max-w-lg mx-auto line-clamp-2">
                {activeItem?.title}
              </div>
            </motion.div>
          </div>
        </>
      )}
    </section>
  );
};

export default Snap3DCarousel;
