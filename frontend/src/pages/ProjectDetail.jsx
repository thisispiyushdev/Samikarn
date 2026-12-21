import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Heart,
  Image as ImageIcon,
  MapPin,
  Maximize2,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import SEO from '../components/SEO';
import { cachedFetch } from '../utils/cachedFetch';

const apiBase = import.meta.env.VITE_API_BASE_URL || '';

const normalizeGalleryItem = (entry) => {
  if (!entry) return null;
  if (typeof entry === 'string') {
    if (entry.startsWith('blob:') || !entry.trim()) return null;
    return { thumb: entry, full: entry };
  }
  const thumb = entry.url || entry.fullUrl || '';
  const full = entry.fullUrl || entry.url || '';
  if (!thumb || thumb.startsWith('blob:')) return null;
  return { thumb, full };
};

const normalizeCover = (project) => {
  const raw = project?.image || project?.url || '';
  if (!raw || raw.startsWith('blob:')) return '';
  return raw;
};

const SmartImage = ({
  src,
  alt,
  className = '',
  eager = false,
  onErrorHide,
}) => {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [src]);

  if (!src || failed) return null;

  return (
    <>
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-stone-200 animate-pulse"
        />
      )}
      <img
        src={src}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding={eager ? 'sync' : 'async'}
        fetchPriority={eager ? 'high' : 'auto'}
        onLoad={() => setLoaded(true)}
        onError={() => {
          setFailed(true);
          if (onErrorHide) onErrorHide();
        }}
        className={`${className} transition-opacity duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </>
  );
};

const ProjectDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [otherProjects, setOtherProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failedThumbs, setFailedThumbs] = useState({});
  const [coverFailed, setCoverFailed] = useState(false);
  const [lightbox, setLightbox] = useState({ open: false, index: 0 });

  useEffect(() => {
    window.scrollTo(0, 0);
    setLoading(true);
    setFailedThumbs({});
    setCoverFailed(false);
    setLightbox({ open: false, index: 0 });

    const applyProject = (data) => {
      if (data?.success && data.project) {
        setProject(data.project);
      } else {
        navigate('/impact');
      }
    };

    cachedFetch(`${apiBase}/api/projects/${id}?compact=1&w=960&gw=720`, {
      onRevalidate: (fresh) => {
        if (fresh?.success && fresh.project) setProject(fresh.project);
      },
    })
      .then((res) => res.json())
      .then(applyProject)
      .catch(() => navigate('/impact'))
      .finally(() => setLoading(false));

    const applyList = (data) => {
      if (data?.success && Array.isArray(data.projects)) {
        setOtherProjects(
          data.projects.filter((p) => String(p.id || p._id) !== String(id)).slice(0, 3)
        );
      }
    };

    cachedFetch(`${apiBase}/api/projects?compact=1&w=640`, {
      onRevalidate: applyList,
    })
      .then((res) => res.json())
      .then(applyList)
      .catch(() => {});
  }, [id, navigate]);

  const coverSrc = useMemo(() => (project ? normalizeCover(project) : ''), [project]);

  const galleryItems = useMemo(() => {
    if (!project || !Array.isArray(project.gallery)) return [];
    return project.gallery
      .map(normalizeGalleryItem)
      .filter((item) => item && !failedThumbs[item.thumb]);
  }, [project, failedThumbs]);

  const lightboxSlides = useMemo(() => {
    const slides = [];
    if (coverSrc && !coverFailed) {
      const highResCover = coverSrc.includes('?')
        ? coverSrc.replace(/w=\d+/, 'w=1400')
        : coverSrc;
      slides.push({ thumb: coverSrc, full: highResCover, label: project?.title || 'Cover photo' });
    }
    galleryItems.forEach((g, idx) => {
      slides.push({
        thumb: g.thumb,
        full: g.full,
        label: `${project?.title || 'Project'} — Photo ${idx + 1}`,
      });
    });
    return slides;
  }, [coverSrc, coverFailed, galleryItems, project?.title]);

  const openLightbox = (index) => {
    if (lightboxSlides.length === 0) return;
    setLightbox({ open: true, index });
  };
  const closeLightbox = () => setLightbox({ open: false, index: 0 });

  const goNext = useCallback(() => {
    setLightbox((prev) => ({
      ...prev,
      index: (prev.index + 1) % Math.max(1, lightboxSlides.length),
    }));
  }, [lightboxSlides.length]);

  const goPrev = useCallback(() => {
    setLightbox((prev) => ({
      ...prev,
      index: (prev.index - 1 + Math.max(1, lightboxSlides.length)) % Math.max(1, lightboxSlides.length),
    }));
  }, [lightboxSlides.length]);

  useEffect(() => {
    if (!lightbox.open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handler = (e) => {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
    };
    window.addEventListener('keydown', handler);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handler);
    };
  }, [lightbox.open, goNext, goPrev]);

  const hasDistinctFullContent = useMemo(() => {
    const raw = (project?.full_content || '').trim();
    if (!raw) return false;
    const stripped = raw.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
    const desc = (project?.description || '').replace(/\s+/g, ' ').trim();
    return stripped.length > 0 && stripped !== desc;
  }, [project?.full_content, project?.description]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#faf9f5] py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-8 animate-pulse">
          <div className="h-4 w-32 bg-stone-200 rounded" />
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-4">
              <div className="h-6 w-20 bg-stone-200 rounded-full" />
              <div className="h-12 w-3/4 bg-stone-200 rounded-lg" />
              <div className="h-4 w-full bg-stone-200 rounded" />
              <div className="h-4 w-5/6 bg-stone-200 rounded" />
              <div className="h-4 w-2/3 bg-stone-200 rounded" />
            </div>
            <div className="lg:col-span-6 aspect-[4/3] bg-stone-200 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!project) return null;

  const coverIndexOffset = coverSrc && !coverFailed ? 1 : 0;
  const statusText = project.status || 'Active';
  const isCompleted = statusText.toLowerCase() === 'completed';

  return (
    <article className="min-h-screen bg-[#faf9f5] text-[#1f2933]">
      <SEO
        title={`${project.title} — Samikaran`}
        description={project.description || `Learn more about ${project.title} by Samikaran.`}
        path={`/projects/${project.id || id}`}
      />

      {/* Top Breadcrumb + Split Hero */}
      <section className="bg-white border-b border-stone-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 sm:pt-8 sm:pb-16 lg:pb-20">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-sm text-stone-600 mb-8 sm:mb-10"
          >
            <Link
              to="/impact"
              className="inline-flex items-center gap-1.5 font-medium hover:text-primary transition-colors"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Impact</span>
            </Link>
            <span className="text-stone-300" aria-hidden="true">/</span>
            <span className="text-stone-900 font-medium truncate">{project.title}</span>
          </nav>

          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Text Column */}
            <div className="lg:col-span-5 xl:col-span-5 order-2 lg:order-1">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-stone-100 border border-stone-200 text-xs font-semibold text-stone-700 mb-5">
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full ${isCompleted ? 'bg-stone-500' : 'bg-emerald-600'}`}
                />
                <span>{statusText}</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-gray-900 leading-[1.12] mb-5">
                {project.title}
              </h1>

              {project.description && (
                <p className="text-base sm:text-[1.0625rem] text-stone-700 leading-[1.7] mb-7">
                  {project.description}
                </p>
              )}

              {/* Compact Metadata Strip */}
              {(project.location || project.date || galleryItems.length > 0) && (
                <dl className="flex flex-wrap gap-x-6 gap-y-3 py-4 mb-7 border-y border-stone-200 text-sm">
                  {project.location && (
                    <div className="flex items-center gap-2 text-stone-700">
                      <MapPin size={15} className="text-primary shrink-0" aria-hidden="true" />
                      <dt className="sr-only">Location</dt>
                      <dd className="font-medium">{project.location}</dd>
                    </div>
                  )}
                  {project.date && (
                    <div className="flex items-center gap-2 text-stone-700">
                      <Calendar size={15} className="text-primary shrink-0" aria-hidden="true" />
                      <dt className="sr-only">Date</dt>
                      <dd className="font-medium">{project.date}</dd>
                    </div>
                  )}
                  {galleryItems.length > 0 && (
                    <div className="flex items-center gap-2 text-stone-700">
                      <ImageIcon size={15} className="text-primary shrink-0" aria-hidden="true" />
                      <dt className="sr-only">Photos</dt>
                      <dd className="font-medium">
                        {galleryItems.length} {galleryItems.length === 1 ? 'photo' : 'photos'}
                      </dd>
                    </div>
                  )}
                </dl>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/donate"
                  className="inline-flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-6 py-3 rounded-full text-sm font-semibold transition-colors shadow-sm"
                >
                  <Heart size={16} aria-hidden="true" />
                  <span>Support this work</span>
                </Link>
                {galleryItems.length > 0 && (
                  <a
                    href="#gallery"
                    className="inline-flex items-center gap-1.5 px-5 py-3 rounded-full border border-stone-300 text-stone-800 hover:border-stone-500 text-sm font-semibold transition-colors"
                  >
                    <span>View photos</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>

            {/* Cover Photo Column */}
            <div className="lg:col-span-7 xl:col-span-7 order-1 lg:order-2">
              {coverSrc && !coverFailed ? (
                <button
                  type="button"
                  onClick={() => openLightbox(0)}
                  aria-label={`View full-size photo of ${project.title}`}
                  className="group relative block w-full aspect-[4/3] sm:aspect-[16/11] rounded-2xl overflow-hidden bg-stone-200 border border-stone-200 shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <SmartImage
                    src={coverSrc}
                    alt={project.title}
                    eager
                    onErrorHide={() => setCoverFailed(true)}
                    className="w-full h-full object-cover object-center group-hover:scale-[1.02] transition-transform duration-500"
                  />
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-sm text-white text-xs font-medium opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    <Maximize2 size={13} aria-hidden="true" />
                    <span>Expand</span>
                  </span>
                </button>
              ) : (
                <div className="w-full aspect-[4/3] rounded-2xl bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-400">
                  <ImageIcon size={40} aria-hidden="true" />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Project Stats Strip (only shown when stats exist) */}
      {Array.isArray(project.stats) && project.stats.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-14">
          <div
            className={`grid gap-4 ${
              project.stats.length === 1
                ? 'grid-cols-1 max-w-sm'
                : project.stats.length === 2
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {project.stats.map((stat, i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-stone-200 px-6 py-6 shadow-xs"
              >
                <div className="text-3xl sm:text-4xl font-bold text-primary tracking-tight">
                  {stat.value}
                </div>
                <div className="text-sm font-medium text-stone-600 mt-1">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Extended Story (only shown if distinct from overview paragraph!) */}
      {hasDistinctFullContent && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-16">
          <div className="max-w-3xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight mb-5">
              About the initiative
            </h2>
            <div
              className="prose prose-stone prose-base sm:prose-lg max-w-none leading-relaxed text-stone-700"
              dangerouslySetInnerHTML={{ __html: project.full_content }}
            />
          </div>
        </section>
      )}

      {/* Field Gallery */}
      {galleryItems.length > 0 && (
        <section
          id="gallery"
          className="scroll-mt-24 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20"
        >
          <div className="flex items-end justify-between gap-4 pb-5 mb-6 border-b border-stone-200">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                Gallery
              </h2>
              <p className="text-sm text-stone-600 mt-1">
                Moments captured during {project.title.trim()} sessions
              </p>
            </div>
            <span className="text-sm font-medium text-stone-500 shrink-0">
              {galleryItems.length} {galleryItems.length === 1 ? 'photo' : 'photos'}
            </span>
          </div>

          <div
            className={`grid gap-4 sm:gap-5 ${
              galleryItems.length === 1
                ? 'grid-cols-1 max-w-3xl'
                : galleryItems.length === 2
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : galleryItems.length === 3
                    ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {galleryItems.map((item, idx) => (
              <button
                key={`${item.thumb}-${idx}`}
                type="button"
                onClick={() => openLightbox(idx + coverIndexOffset)}
                aria-label={`Open photo ${idx + 1} of ${project.title}`}
                className={`group relative overflow-hidden rounded-xl bg-stone-200 border border-stone-200/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  galleryItems.length === 3 && idx === 0
                    ? 'sm:col-span-2 lg:col-span-2 lg:row-span-2 aspect-[4/3] lg:aspect-auto lg:min-h-[380px]'
                    : 'aspect-[4/3]'
                }`}
              >
                <SmartImage
                  src={item.thumb}
                  alt={`${project.title} — Photo ${idx + 1}`}
                  onErrorHide={() =>
                    setFailedThumbs((prev) => ({ ...prev, [item.thumb]: true }))
                  }
                  className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-500"
                />
                <span className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors flex items-center justify-center">
                  <span className="w-10 h-10 rounded-full bg-black/55 backdrop-blur-sm text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Maximize2 size={16} aria-hidden="true" />
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* More Projects */}
      {otherProjects.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-14 sm:pb-16">
          <div className="border-t border-stone-200 pt-12">
            <div className="flex items-center justify-between gap-4 mb-6">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                More initiatives
              </h2>
              <Link
                to="/impact"
                className="text-sm font-semibold text-primary hover:underline inline-flex items-center gap-1"
              >
                <span>See all</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {otherProjects.map((other) => (
                <Link
                  key={other.id || other._id}
                  to={`/projects/${other.id || other._id}`}
                  className="group bg-white rounded-xl border border-stone-200 overflow-hidden hover:shadow-md transition-all flex flex-col"
                >
                  <div className="relative aspect-[16/10] bg-stone-200 overflow-hidden">
                    <SmartImage
                      src={normalizeCover(other)}
                      alt={other.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <h3 className="text-lg font-bold text-gray-900 group-hover:text-primary transition-colors">
                      {other.title}
                    </h3>
                    {other.description && (
                      <p className="text-sm text-stone-600 mt-1.5 line-clamp-2 leading-relaxed">
                        {other.description}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Calm Support Band */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-24">
        <div className="rounded-2xl bg-[#f2f5ea] border border-[#dce4cb] p-7 sm:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
              Want to support work like {project.title.trim()}?
            </h2>
            <p className="text-stone-700 mt-2 text-sm sm:text-base leading-relaxed">
              Partner with Samikaran to run workshops at your school, college, or ITI — or contribute directly to our ongoing programs.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/donate"
              className="inline-flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-6 py-3 rounded-full text-sm font-semibold transition-colors shadow-sm"
            >
              <Heart size={16} aria-hidden="true" />
              <span>Donate</span>
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 bg-white hover:bg-stone-50 border border-stone-300 text-stone-900 px-6 py-3 rounded-full text-sm font-semibold transition-colors"
            >
              <span>Partner with us</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Lightbox */}
      <AnimatePresence>
        {lightbox.open && lightboxSlides[lightbox.index] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            role="dialog"
            aria-modal="true"
            aria-label="Project photo viewer"
            className="fixed inset-0 z-[9999] bg-black/95 flex items-center justify-center p-3 sm:p-6"
            onClick={closeLightbox}
          >
            <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-50 text-white/80 text-sm font-medium">
              {lightbox.index + 1} / {lightboxSlides.length}
            </div>

            <button
              type="button"
              aria-label="Close lightbox"
              onClick={closeLightbox}
              className="absolute top-4 right-4 sm:top-6 sm:right-6 z-50 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
            >
              <X size={20} aria-hidden="true" />
            </button>

            {lightboxSlides.length > 1 && (
              <button
                type="button"
                aria-label="Previous image"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrev();
                }}
                className="absolute left-3 sm:left-6 z-50 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
              >
                <ChevronLeft size={24} aria-hidden="true" />
              </button>
            )}

            {lightboxSlides.length > 1 && (
              <button
                type="button"
                aria-label="Next image"
                onClick={(e) => {
                  e.stopPropagation();
                  goNext();
                }}
                className="absolute right-3 sm:right-6 z-50 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
              >
                <ChevronRight size={24} aria-hidden="true" />
              </button>
            )}

            <img
              src={lightboxSlides[lightbox.index].full}
              alt={lightboxSlides[lightbox.index].label}
              onClick={(e) => e.stopPropagation()}
              className="max-w-[92vw] max-h-[78vh] object-contain rounded-xl shadow-2xl select-none"
              draggable={false}
            />

            {lightboxSlides.length > 1 && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 flex gap-2 bg-white/10 backdrop-blur-md rounded-xl p-2 max-w-[92vw] overflow-x-auto"
              >
                {lightboxSlides.map((slide, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`View image ${i + 1}`}
                    onClick={() => setLightbox((prev) => ({ ...prev, index: i }))}
                    className={`shrink-0 w-12 h-10 sm:w-14 sm:h-11 rounded-lg overflow-hidden border-2 transition-all ${
                      i === lightbox.index
                        ? 'border-white opacity-100'
                        : 'border-transparent opacity-50 hover:opacity-80'
                    }`}
                  >
                    <img
                      src={slide.thumb}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
};

export default ProjectDetail;
