import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FileText, FolderHeart, Megaphone } from 'lucide-react';
import SEO from '../components/SEO';
import { cachedFetch } from '../utils/cachedFetch';

const apiBase = import.meta.env.VITE_API_BASE_URL || '';

const Projects = () => {
  const [projects, setProjects] = useState([]);
  const [reports, setReports] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      cachedFetch(`${apiBase}/api/projects?compact=1&w=800`, {
        onRevalidate: (d) => d?.success && setProjects(d.projects || []),
      })
        .then((res) => res.json())
        .catch(() => ({})),
      cachedFetch(`${apiBase}/api/reports`, {
        onRevalidate: (d) => d?.success && setReports(d.reports || []),
      })
        .then((res) => res.json())
        .catch(() => ({})),
      cachedFetch(`${apiBase}/api/announcements`, {
        onRevalidate: (d) => d?.success && setAnnouncements(d.announcements || []),
      })
        .then((res) => res.json())
        .catch(() => ({})),
    ])
      .then(([p, r, a]) => {
        if (p?.success && Array.isArray(p.projects)) setProjects(p.projects);
        if (r?.success && Array.isArray(r.reports)) setReports(r.reports);
        if (a?.success && Array.isArray(a.announcements)) setAnnouncements(a.announcements);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#faf9f5] py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-8 animate-pulse">
          <div className="h-10 w-64 bg-stone-200 rounded" />
          <div className="grid sm:grid-cols-2 gap-6">
            <div className="aspect-[16/10] bg-stone-200 rounded-2xl" />
            <div className="aspect-[16/10] bg-stone-200 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf9f5] text-[#1f2933] py-10 sm:py-16">
      <SEO
        title="Projects — Samikaran"
        description="Explore Samikaran's active projects, publications, and upcoming updates."
        path="/projects"
      />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="max-w-2xl mb-12 sm:mb-16">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-gray-900 mb-4">
            Our Projects
          </h1>
          <p className="text-base sm:text-lg text-stone-600 leading-relaxed">
            Initiatives we run with schools, colleges, ITIs, and community centres to build confidence, communication, and practical skills.
          </p>
        </header>

        {/* Projects Grid */}
        <section className="mb-16 sm:mb-20">
          {projects.length === 0 ? (
            <div className="p-10 text-center text-stone-500 text-sm font-medium bg-white rounded-2xl border border-stone-200">
              No projects published yet.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-6 sm:gap-8">
              {projects.map((project) => {
                const pid = project.id || project._id;
                const statusText = project.status || 'Active';
                return (
                  <Link
                    key={pid}
                    to={`/projects/${pid}`}
                    className="group bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
                  >
                    <div className="aspect-[16/10] bg-stone-200 relative overflow-hidden">
                      {project.image ? (
                        <img
                          src={project.image}
                          alt={project.title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-stone-400">
                          <FolderHeart size={36} aria-hidden="true" />
                        </div>
                      )}
                      <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 bg-white/95 backdrop-blur-sm text-stone-800 text-xs font-semibold px-3 py-1 rounded-full shadow-xs">
                        <span
                          aria-hidden="true"
                          className={`w-1.5 h-1.5 rounded-full ${
                            statusText.toLowerCase() === 'completed'
                              ? 'bg-stone-500'
                              : 'bg-emerald-600'
                          }`}
                        />
                        {statusText}
                      </span>
                    </div>
                    <div className="p-6 flex-1 flex flex-col">
                      <h2 className="text-xl sm:text-2xl font-bold text-gray-900 group-hover:text-primary transition-colors mb-2">
                        {project.title}
                      </h2>
                      <p className="text-sm sm:text-base text-stone-600 leading-relaxed line-clamp-3 flex-1">
                        {project.description}
                      </p>
                      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                        <span>Read more</span>
                        <ArrowRight size={15} className="group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Reports & Announcements (only show columns with items or clean empty state) */}
        {(reports.length > 0 || announcements.length > 0) && (
          <div className="grid lg:grid-cols-2 gap-10 sm:gap-12 pt-12 border-t border-stone-200">
            {reports.length > 0 && (
              <section>
                <div className="flex items-center gap-2.5 mb-6">
                  <FileText size={20} className="text-primary" aria-hidden="true" />
                  <h2 className="text-2xl font-bold text-gray-900">Publications &amp; Reports</h2>
                </div>
                <div className="space-y-4">
                  {reports.map((report) => (
                    <Link
                      key={report.id || report._id}
                      to={`/reports/${report.id || report._id}`}
                      className="p-5 bg-white rounded-xl border border-stone-200 hover:shadow-sm transition-all flex flex-col sm:flex-row gap-4 group"
                    >
                      {report.media && (
                        <div className="w-full sm:w-28 h-28 rounded-lg overflow-hidden shrink-0 bg-stone-100">
                          <img
                            src={report.media}
                            alt={report.title}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-stone-500 mb-1">
                          {report.date || (report.created_at ? new Date(report.created_at).toLocaleDateString() : '')}
                        </p>
                        <h3 className="text-lg font-bold text-gray-900 group-hover:text-primary transition-colors">
                          {report.title}
                        </h3>
                        <p className="text-sm text-stone-600 mt-1 line-clamp-2">
                          {report.description}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {announcements.length > 0 && (
              <section>
                <div className="flex items-center gap-2.5 mb-6">
                  <Megaphone size={20} className="text-primary" aria-hidden="true" />
                  <h2 className="text-2xl font-bold text-gray-900">Updates &amp; Announcements</h2>
                </div>
                <div className="space-y-4">
                  {announcements.map((ann) => (
                    <div
                      key={ann.id || ann._id}
                      className="p-5 bg-white rounded-xl border border-stone-200"
                    >
                      <h3 className="text-lg font-bold text-gray-900 mb-1.5">{ann.title}</h3>
                      <p className="text-sm text-stone-600 leading-relaxed">{ann.description}</p>
                      {ann.media && (
                        <div className="w-full aspect-[16/9] rounded-lg overflow-hidden mt-4 bg-stone-100">
                          <img
                            src={ann.media}
                            alt={ann.title}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Projects;
