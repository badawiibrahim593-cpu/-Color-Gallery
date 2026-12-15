import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Layers,
  MapPin,
  Maximize2,
  MessageCircle,
  Sparkles,
  X,
} from 'lucide-react';
import { t } from '../i18n/translations';
import { Language, PortfolioProject, SiteSettings } from '../types/catalog';
import { buildWhatsappInquiryUrl } from '../utils/colorLogic';
import {
  filterPortfolioProjects,
  getAdjacentPortfolioProject,
  PortfolioFilter,
} from '../utils/portfolioLogic';

interface PortfolioSectionProps {
  lang: Language;
  projects: PortfolioProject[];
  settings: SiteSettings;
  onTryShadeInStudio?: (hex: string, projectTitle: string) => void;
}

export const PortfolioSection: React.FC<PortfolioSectionProps> = ({
  lang,
  projects,
  settings,
  onTryShadeInStudio,
}) => {
  const copy = t(lang);
  const [filter, setFilter] = useState<PortfolioFilter>('all');
  const [activeId, setActiveId] = useState<string | null>(null);

  const filteredProjects = useMemo(
    () => filterPortfolioProjects(projects, filter),
    [projects, filter]
  );

  const activeProject = useMemo(
    () =>
      activeId ? projects.find((project) => project.id === activeId) ?? null : null,
    [projects, activeId]
  );

  useEffect(() => {
    if (!activeProject) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveId(null);
      } else if (e.key === 'ArrowRight') {
        const next = getAdjacentPortfolioProject(
          filteredProjects.length > 0 ? filteredProjects : projects,
          activeProject.id,
          lang === 'ar' ? -1 : 1
        );
        if (next) setActiveId(next.id);
      } else if (e.key === 'ArrowLeft') {
        const next = getAdjacentPortfolioProject(
          filteredProjects.length > 0 ? filteredProjects : projects,
          activeProject.id,
          lang === 'ar' ? 1 : -1
        );
        if (next) setActiveId(next.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeProject, filteredProjects, lang, projects]);

  const interiorCount = useMemo(
    () => projects.filter((p) => p.category === 'interior').length,
    [projects]
  );
  const exteriorCount = useMemo(
    () => projects.filter((p) => p.category === 'exterior').length,
    [projects]
  );

  const gridClass =
    filteredProjects.length === 1
      ? 'grid-cols-1 max-w-sm mx-auto'
      : filteredProjects.length === 4
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
      : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5';

  const navigateLightbox = (direction: 1 | -1) => {
    if (!activeProject) return;
    const pool = filteredProjects.length > 0 ? filteredProjects : projects;
    const next = getAdjacentPortfolioProject(pool, activeProject.id, direction);
    if (next) setActiveId(next.id);
  };

  return (
    <section
      id="portfolio"
      className="border-t border-white/10 bg-[#0B1016] py-16"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <div className="font-en text-xs font-extrabold uppercase tracking-[0.16em] text-[#E0C58F]">
              {copy.portfolio.eyebrow}
            </div>
            <h2 className="mt-1.5 text-2xl font-extrabold text-[#F7F3EB] sm:text-3xl">
              {copy.portfolio.title}
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">
              {copy.portfolio.subtitle}
            </p>
          </div>

          <div
            role="tablist"
            aria-label={copy.portfolio.title}
            className="flex flex-wrap items-center gap-2"
          >
            {(
              [
                {
                  id: 'all' as PortfolioFilter,
                  label: `${copy.portfolio.filterAll} (${projects.length})`,
                },
                {
                  id: 'interior' as PortfolioFilter,
                  label: `${copy.portfolio.filterInterior} (${interiorCount})`,
                },
                {
                  id: 'exterior' as PortfolioFilter,
                  label: `${copy.portfolio.filterExterior} (${exteriorCount})`,
                },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={`h-10 rounded-xl border px-3.5 text-xs font-bold transition ${
                    active
                      ? 'border-[#C7A66B] bg-[#C7A66B] text-[#0F171F]'
                      : 'border-white/10 bg-[#141F29] text-slate-300 hover:border-[#C7A66B]/50 hover:text-[#F7F3EB]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className={`grid gap-4 ${gridClass}`} data-testid="portfolio-grid">
          {filteredProjects.map((project) => {
            const title = lang === 'ar' ? project.titleAr : project.titleEn;
            const location =
              lang === 'ar' ? project.locationAr : project.locationEn;
            const categoryLabel =
              project.category === 'exterior'
                ? copy.portfolio.exteriorTag
                : copy.portfolio.interiorTag;

            return (
              <button
                key={project.id}
                type="button"
                onClick={() => setActiveId(project.id)}
                className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#15202B] to-[#0F1821] text-start transition-all duration-300 hover:-translate-y-1 hover:border-[#C7A66B]/70 hover:shadow-2xl hover:shadow-black/50"
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#0E161E]">
                  <img
                    src={project.image}
                    alt={title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1016]/85 via-transparent to-black/25" />

                  <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                    <span className="rounded-lg border border-white/15 bg-[#0B1016]/75 px-2.5 py-1 text-[11px] font-bold text-[#E0C58F] backdrop-blur-md">
                      {categoryLabel}
                    </span>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#0B1016]/75 text-slate-200 backdrop-blur-md transition group-hover:border-[#C7A66B]/60 group-hover:text-[#E0C58F]">
                      <Maximize2 className="h-3.5 w-3.5" />
                    </span>
                  </div>

                  <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-200">
                      {copy.portfolio.inspectWork}
                    </span>
                    <div className="flex gap-1" dir="ltr">
                      {project.paletteHexes.map((hex) => (
                        <span
                          key={hex}
                          className="h-3.5 w-3.5 rounded-sm border border-white/30 shadow-sm"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <h3 className="line-clamp-2 text-sm font-bold leading-snug text-[#F7F3EB]">
                    {title}
                  </h3>
                  <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-400">
                    <MapPin className="h-3 w-3 shrink-0 text-[#C7A66B]" />
                    <span className="truncate">{location}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Full-Resolution Lightbox Modal */}
      {activeProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            lang === 'ar' ? activeProject.titleAr : activeProject.titleEn
          }
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          onClick={() => setActiveId(null)}
        >
          <div
            className="relative grid max-h-[92vh] w-full max-w-5xl grid-cols-1 overflow-y-auto rounded-3xl border border-white/15 bg-[#101822] shadow-2xl md:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveId(null)}
              aria-label={copy.actions.close}
              className="absolute end-4 top-4 z-20 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#0B1016]/85 text-slate-200 backdrop-blur-md transition hover:border-[#C7A66B] hover:text-[#E0C58F]"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="relative flex items-center justify-center bg-[#080C11] p-4 md:col-span-7 md:p-6">
              <img
                src={activeProject.image}
                alt={
                  lang === 'ar' ? activeProject.titleAr : activeProject.titleEn
                }
                className="max-h-[72vh] w-auto rounded-2xl object-contain shadow-2xl"
              />

              <div className="absolute inset-x-4 top-1/2 flex -translate-y-1/2 justify-between pointer-events-none">
                <button
                  type="button"
                  onClick={() => navigateLightbox(lang === 'ar' ? -1 : 1)}
                  aria-label={
                    lang === 'ar'
                      ? copy.portfolio.prevWork
                      : copy.portfolio.nextWork
                  }
                  className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#0B1016]/80 text-white backdrop-blur-md transition hover:border-[#C7A66B] hover:text-[#E0C58F]"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => navigateLightbox(lang === 'ar' ? 1 : -1)}
                  aria-label={
                    lang === 'ar'
                      ? copy.portfolio.nextWork
                      : copy.portfolio.prevWork
                  }
                  className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#0B1016]/80 text-white backdrop-blur-md transition hover:border-[#C7A66B] hover:text-[#E0C58F]"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex flex-col justify-between p-6 md:col-span-5 md:p-7">
              <div>
                <span className="inline-block rounded-lg border border-[#C7A66B]/40 bg-[#C7A66B]/10 px-3 py-1 text-xs font-bold text-[#E0C58F]">
                  {activeProject.category === 'exterior'
                    ? copy.portfolio.exteriorTag
                    : copy.portfolio.interiorTag}
                </span>

                <h3 className="mt-3 text-xl font-extrabold leading-snug text-[#F7F3EB] sm:text-2xl">
                  {lang === 'ar'
                    ? activeProject.titleAr
                    : activeProject.titleEn}
                </h3>

                <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-[#C7A66B]">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? activeProject.locationAr
                      : activeProject.locationEn}
                  </span>
                </p>

                <p className="mt-4 text-sm leading-relaxed text-slate-300">
                  {lang === 'ar'
                    ? activeProject.summaryAr
                    : activeProject.summaryEn}
                </p>

                <div className="mt-5 rounded-2xl border border-white/10 bg-[#15202B] p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#E0C58F]">
                    <Layers className="h-4 w-4" />
                    <span>{copy.portfolio.finishUsed}</span>
                  </div>
                  <div className="mt-1.5 text-sm font-semibold text-[#F7F3EB]">
                    {lang === 'ar'
                      ? activeProject.finishAr
                      : activeProject.finishEn}
                  </div>
                </div>

                <div className="mt-5">
                  <div className="text-xs font-bold text-slate-300">
                    {copy.portfolio.paletteLabel}
                  </div>
                  <div className="mt-2.5 grid grid-cols-4 gap-2" dir="ltr">
                    {activeProject.paletteHexes.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => {
                          if (onTryShadeInStudio) {
                            setActiveId(null);
                            onTryShadeInStudio(
                              hex,
                              lang === 'ar'
                                ? activeProject.titleAr
                                : activeProject.titleEn
                            );
                          }
                        }}
                        title={
                          onTryShadeInStudio
                            ? `${hex} — ${copy.actions.openInStudio}`
                            : hex
                        }
                        className="group/chip flex flex-col overflow-hidden rounded-xl border border-white/15 bg-[#15202B] text-center transition hover:border-[#C7A66B]"
                      >
                        <span
                          className="h-10 w-full"
                          style={{ backgroundColor: hex }}
                        />
                        <span className="font-mono-code py-1 text-[10px] font-semibold text-slate-300 group-hover/chip:text-[#E0C58F]">
                          {hex}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-2.5 border-t border-white/10 pt-5">
                {onTryShadeInStudio && (
                  <button
                    type="button"
                    onClick={() => {
                      const title =
                        lang === 'ar'
                          ? activeProject.titleAr
                          : activeProject.titleEn;
                      const primaryHex = activeProject.paletteHexes[0];
                      setActiveId(null);
                      onTryShadeInStudio(primaryHex, title);
                    }}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#C7A66B]/50 bg-[#C7A66B]/15 px-4 text-xs font-bold text-[#E0C58F] transition hover:bg-[#C7A66B] hover:text-[#0F171F]"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>{copy.actions.openInStudio}</span>
                  </button>
                )}

                <a
                  href={buildWhatsappInquiryUrl(
                    settings.whatsapp,
                    lang === 'ar'
                      ? `السلام عليكم معرض العمدة، أعجبني تصميم "${activeProject.titleAr}" في معرض الأعمال وأرغب في الاستفسار عن تنفيذ درجاته.`
                      : `Hello Al-Omda Showroom, I saw "${activeProject.titleEn}" in your portfolio and would like to inquire about matching paint finishes.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#14532D] px-4 text-xs font-bold text-white transition hover:bg-[#166534]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>{copy.portfolio.inquireSimilar}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
