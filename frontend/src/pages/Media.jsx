import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, ExternalLink, Newspaper, Award, PlayCircle, Search, Filter, X } from 'lucide-react';
import { cachedFetch } from '../utils/cachedFetch';
import SEO from '../components/SEO';
import EventsStrip from '../components/sections/EventsStrip';

const Media = () => {
  const [mediaItems, setMediaItems] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);

  useEffect(() => {
    const apiBase = import.meta.env.VITE_API_BASE_URL || '';
    const loadMedia = (forceFresh = false) => {
      const mediaUrl = `${apiBase}/api/media?compact=1&w=960${forceFresh ? `&t=${Date.now()}` : ''}`;
      Promise.all([
        fetch(mediaUrl, { cache: 'no-store' }).then(r => r.json()),
        cachedFetch(`${apiBase}/api/announcements`).then(r => r.json())
      ]).then(([mediaRes, annRes]) => {
        if (mediaRes.success && Array.isArray(mediaRes.media)) {
          const sorted = mediaRes.media
            .filter(m => (m.type || '').toLowerCase() !== 'image')
            .map(m => ({ ...m, date: m.date || m.created_at }))
            .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
          setMediaItems(sorted);
        }
        if (annRes.success && annRes.announcements) {
          const ann = annRes.announcements.map(a => ({
            ...a,
            type: a.type || 'Announcement',
            mainImage: a.image || a.media || a.mainImage || 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?q=80&w=800&auto=format&fit=crop',
            date: a.date || a.created_at || a.createdAt
          }));
          setAnnouncements(ann.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)));
        }
      }).catch(err => console.error("Failed to fetch media/announcements:", err));
    };

    loadMedia(false);
    const onUpdated = () => loadMedia(true);
    const onStorage = (e) => {
      if (e.key === 'samikaran_media_version') loadMedia(true);
    };
    window.addEventListener('samikaran:media-updated', onUpdated);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('samikaran:media-updated', onUpdated);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const uniqueCategories = ['All', 'News', 'Event', 'Award', 'Press Release'];

  const filteredMedia = mediaItems.filter(item => {
    const matchesFilter = filter === 'All' || (item.type && item.type.toLowerCase() === filter.toLowerCase());
    const matchesSearch = item.title?.toLowerCase().includes(search.toLowerCase()) || 
                          (item.description && item.description.toLowerCase().includes(search.toLowerCase()));
    return matchesFilter && matchesSearch;
  });

  const filteredAnnouncements = announcements.filter(item => {
    const matchesFilter = filter === 'All' || (item.type && item.type.toLowerCase() === filter.toLowerCase());
    const matchesSearch = item.title?.toLowerCase().includes(search.toLowerCase()) || 
                          (item.description && item.description.toLowerCase().includes(search.toLowerCase()));
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-[#fbfbfd]">
      <SEO
        title="Media & Announcements - Samikaran"
        description="Explore Samikaran's latest news coverage, events, announcements, and recognitions."
        path="/media"
      />
      {/* Hero Section */}
      <section className="pt-16 sm:pt-24 md:pt-32 pb-12 md:pb-20 bg-gray-900 relative overflow-hidden">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-primary to-transparent" />
        <div className="container mx-auto px-4 relative z-10 text-center">
          <motion.span 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-[#b6d96a] font-black uppercase tracking-[0.3em] sm:tracking-[0.4em] text-xs mb-4 md:mb-6 block"
          >
            Media & News
          </motion.span>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl sm:text-5xl md:text-7xl lg:text-8xl font-black text-white tracking-tighter mb-6 md:mb-8"
          >
            SAMIKARAN IN <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#a8cb5c] to-secondary">THE SPOTLIGHT</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-gray-300 max-w-2xl mx-auto text-lg font-medium"
          >
            Explore our latest news coverage, internal events, and recognitions as we continue our mission of social transformation.
          </motion.p>
        </div>
      </section>

      {/* Dynamic Marquee Component */}
      {mediaItems.length > 0 && (
        <div className="bg-primary text-white py-4 overflow-hidden flex border-y border-primary/20 shadow-inner">
          <motion.div
            className="flex whitespace-nowrap gap-12 items-center"
            animate={{ x: ["0%", "-50%"] }}
            transition={{
              repeat: Infinity,
              ease: "linear",
              duration: Math.max(mediaItems.length * 3, 10),
            }}
          >
            {/* Duplicated list for seamless infinite scroll */}
            {[...mediaItems, ...mediaItems].map((item, idx) => (
              <div key={idx} className="flex items-center gap-12">
                <span className="text-sm font-black uppercase tracking-[0.2em]">
                  {item.title}
                </span>
                <span className="text-secondary/50 font-black">/</span>
              </div>
            ))}
          </motion.div>
        </div>
      )}

      {/* Filter & Search Bar */}
      <section className="py-6 md:py-10 border-b border-gray-100 bg-white sticky top-16 md:top-20 z-30 shadow-sm">
        <div className="container mx-auto px-4 flex flex-col md:flex-row gap-4 md:gap-8 items-stretch md:items-center justify-between">
          <div className="flex gap-2 sm:gap-3 overflow-x-auto overflow-y-hidden pb-2 md:pb-0 w-full md:w-auto custom-scrollbar">
            {uniqueCategories.map(t => (
              <button 
                type="button"
                key={t}
                onClick={() => setFilter(t)}
                className={`shrink-0 whitespace-nowrap px-4 sm:px-6 md:px-8 py-2.5 sm:py-3 rounded-xl font-black text-xs tracking-widest transition-all ${filter === t ? 'bg-gray-900 text-white shadow-xl scale-105' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
              >
                {t.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-96">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input 
              type="text" 
              placeholder="Search news & events..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-14 pr-6 py-4 rounded-xl bg-gray-50 border border-transparent focus:bg-white focus:border-gray-200 focus:ring-8 focus:ring-gray-100 outline-none transition-all font-bold text-gray-900"
            />
          </div>
        </div>
      </section>

      {/* Announcements Grid */}
      {(filter === 'All' || filter === 'Event') && (
        <EventsStrip
          placement="media"
          heading="Events & Initiatives"
          subheading="Click any event card below to visit its dedicated page, schedule, photos, and registration."
        />
      )}

      {filteredAnnouncements.length > 0 && (
        <section className="py-16 bg-gray-50 border-b border-gray-100">
          <div className="container mx-auto px-4">
            <div className="mb-12">
              <h2 className="text-sm font-bold text-secondary uppercase tracking-widest mb-2">Updates</h2>
              <h3 className="text-4xl font-bold text-gray-900">Latest Announcements</h3>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-12">
              <AnimatePresence mode="popLayout">
                {filteredAnnouncements.map((item, idx) => (
                  <motion.div 
                    key={item._id || item.id || idx}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.5, delay: idx * 0.05 }}
                    className="flex flex-col gap-4 group cursor-pointer"
                    onClick={() => { 
                      if(item.link) window.open(item.link, '_blank'); 
                      else setSelectedItem(item);
                    }}
                  >
                    <div className="w-full aspect-[4/3] rounded-2xl overflow-hidden bg-gray-100 relative">
                      <img loading="lazy" 
                        src={item.mainImage} 
                        alt={item.title} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                      <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold text-gray-900 uppercase shadow-sm">
                        {item.type || 'ANNOUNCEMENT'}
                      </div>
                    </div>

                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="text-xl md:text-2xl font-bold text-gray-900 group-hover:text-primary transition-colors">{item.title}</h4>
                        <p className="text-gray-500 mt-1 line-clamp-2">{item.description}</p>
                      </div>
                      <div className="shrink-0 ml-4 border border-gray-200 px-4 py-1 rounded-full text-sm font-bold text-gray-900">
                        {item.date && !isNaN(new Date(item.date).getFullYear()) ? new Date(item.date).getFullYear() : new Date().getFullYear()}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </section>
      )}

      {/* Media Grid */}
      <section className="py-10 md:py-24">
        <div className="container mx-auto px-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-12">
            <AnimatePresence mode="popLayout">
              {filteredMedia.map((item, idx) => (
                <motion.div 
                  key={item._id || item.id || idx}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.5, delay: idx * 0.05 }}
                  className="flex flex-col gap-4 group cursor-pointer"
                  onClick={() => { 
                    if(item.link) window.open(item.link, '_blank'); 
                    else setSelectedItem(item);
                  }}
                >
                  <div className="w-full aspect-[4/3] rounded-2xl overflow-hidden bg-gray-100 relative">
                    <img loading="lazy" 
                      src={item.mainImage} 
                      alt={item.title} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                    <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold text-gray-900 uppercase shadow-sm">
                      {item.type}
                    </div>
                  </div>

                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-xl md:text-2xl font-bold text-gray-900 group-hover:text-primary transition-colors">{item.title}</h4>
                      <p className="text-gray-500 mt-1 line-clamp-2">{item.description}</p>
                    </div>
                    <div className="shrink-0 ml-4 flex flex-col items-end gap-1">
                          <span className="text-[10px] font-black text-primary uppercase tracking-widest">{item.type}</span>
                          <div className="border border-gray-200 px-4 py-1 rounded-full text-sm font-bold text-gray-900">
                            {(() => {
                              const d = new Date(item.date || item.created_at);
                              return isNaN(d.getFullYear()) ? new Date().getFullYear() : d.getFullYear();
                            })()}
                          </div>
                        </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {filteredMedia.length === 0 && filteredAnnouncements.length === 0 && filter !== 'All' && filter !== 'Event' && (
            <div className="py-40 text-center">
              <div className="w-24 h-24 rounded-full bg-gray-50 flex items-center justify-center text-gray-200 mx-auto mb-8">
                <Newspaper size={48} />
              </div>
              <h4 className="text-2xl font-black text-gray-400 tracking-tight uppercase">No records found</h4>
              <p className="text-sm text-gray-300 font-bold uppercase tracking-widest mt-2">Adjust your filters or search terms</p>
            </div>
          )}
        </div>
      </section>

      {/* Media Modal */}
      <AnimatePresence>
        {selectedItem && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 md:p-10 pointer-events-none">
            {/* Background Blur Overlay */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="absolute inset-0 bg-black/95 backdrop-blur-xl pointer-events-auto"
              onClick={() => setSelectedItem(null)}
            />

            <div className="container mx-auto h-full flex flex-col items-center justify-center p-4 z-10 pointer-events-auto relative">
              <button 
                onClick={() => setSelectedItem(null)}
                aria-label="Close modal"
                className="absolute top-4 right-4 md:top-10 md:right-10 w-11 h-11 md:w-12 md:h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all z-[110] backdrop-blur-md border border-white/20"
              >
                <X size={24} />
              </button>

              <motion.div 
                className="w-full max-w-5xl relative group flex flex-col items-center"
              >
                <div className="w-full relative flex items-center justify-center">
                  <motion.img 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ type: "tween", ease: "easeOut", duration: 0.3 }}
                    style={{ borderRadius: 16 }}
                    src={selectedItem.mainImage} 
                    className="w-full h-auto max-h-[50vh] md:max-h-[70vh] object-contain shadow-2xl"
                    alt={selectedItem.title || "Media item"}
                  />
                </div>

                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-6 text-center w-full max-w-3xl"
                >
                  <h2 className="text-2xl md:text-4xl font-black text-white tracking-tight leading-tight drop-shadow-lg">
                    {selectedItem.title}
                  </h2>
                  <p className="text-white/70 mt-4 text-lg">
                    {selectedItem.description}
                  </p>
                  {selectedItem.date && (
                    <p className="text-white/50 font-bold mt-4 drop-shadow-md uppercase tracking-widest text-sm">
                      {new Date(selectedItem.date).toLocaleDateString(undefined, { dateStyle: 'long' })}
                    </p>
                  )}
                </motion.div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default Media;
