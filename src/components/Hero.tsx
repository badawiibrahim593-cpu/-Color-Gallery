import React, { useState } from 'react';
import { ArrowDownLeft, ArrowDownRight, Download, Paintbrush, Printer } from 'lucide-react';
import { t } from '../i18n/translations';
import { Language, PaintColor, SiteSettings } from '../types/catalog';

interface HeroProps {
  lang: Language;
  settings: SiteSettings;
  groupsCount: number;
  colorsCount: number;
  scenesCount: number;
  heroSceneImg: string;
  featuredColors: PaintColor[];
  onTryStudioWithColor: (color: PaintColor) => void;
}

export const Hero: React.FC<HeroProps> = ({
  lang,
  settings,
  groupsCount,
  colorsCount,
  scenesCount,
  heroSceneImg,
  featuredColors,
  onTryStudioWithColor,
}) => {
  const copy = t(lang);
  const [heroIdx, setHeroIdx] = useState(0);
  const activeHeroColor = featuredColors[heroIdx] || featuredColors[0];
  const ArrowIcon = lang === 'ar' ? ArrowDownLeft : ArrowDownRight;

  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-white/10 bg-[radial-gradient(ellipse_at_12%_25%,rgba(54,96,112,0.34),transparent_40%),radial-gradient(ellipse_at_88%_12%,rgba(199,166,107,0.18),transparent_35%),linear-gradient(135deg,#0B1016_0%,#15222E_60%,#0D141C_100%)] py-14 sm:py-20"
    >
      <div className="mx-auto grid max-w-[1320px] items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <div>
          <div className="font-en text-xs font-extrabold uppercase tracking-[0.18em] text-[#E0C58F]">
            {settings.heroEyebrow}
          </div>

          <h1
            id="heroTitle"
            className="mt-4 text-4xl font-extrabold leading-[1.18] tracking-tight text-[#F7F3EB] sm:text-5xl lg:text-[3.75rem]"
          >
            {lang === 'ar' ? settings.heroTitleAr : settings.heroTitleEn}{' '}
            <span className="text-[#E0C58F]">
              {lang === 'ar' ? settings.heroHighlightAr : settings.heroHighlightEn}
            </span>
          </h1>

          <p
            id="heroDesc"
            className="mt-4 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg"
          >
            {lang === 'ar' ? settings.heroDescAr : settings.heroDescEn}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href="#collections"
              className="inline-flex h-12 items-center gap-2 whitespace-nowrap rounded-xl bg-[#C7A66B] px-5 text-sm font-bold text-[#0F171F] shadow-lg shadow-black/25 transition hover:-translate-y-0.5 hover:bg-[#E0C58F]"
            >
              <span>{copy.actions.exploreGroups}</span>
              <ArrowIcon className="h-4 w-4" />
            </a>

            <a
              href="#smartWallStudio"
              className="inline-flex h-12 items-center gap-2 whitespace-nowrap rounded-xl border border-[#C7A66B]/45 bg-[#192531] px-5 text-sm font-semibold text-[#F7F3EB] transition hover:border-[#E0C58F] hover:bg-[#202F3E]"
            >
              <Paintbrush className="h-4 w-4 text-[#E0C58F]" />
              <span>{copy.actions.tryStudio}</span>
            </a>

            <a
              href="/al_omda_color_gallery_2027_v5.html"
              download="al_omda_color_gallery_2027_v5.html"
              className="no-print inline-flex h-12 items-center gap-2 whitespace-nowrap rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-slate-200 transition hover:border-[#C7A66B] hover:text-[#E0C58F]"
            >
              <Download className="h-4 w-4 text-[#C7A66B]" />
              <span>{copy.actions.downloadHtml}</span>
            </a>

            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex h-12 items-center gap-2 whitespace-nowrap rounded-xl border border-white/10 bg-transparent px-4 text-xs font-semibold text-slate-300 transition hover:border-white/30 hover:text-white"
            >
              <Printer className="h-4 w-4" />
              <span>{copy.actions.printCatalog}</span>
            </button>
          </div>

          {/* Clean architectural stats strip */}
          <div className="mt-9 grid max-w-lg grid-cols-2 gap-6 border-t border-white/10 pt-6 sm:grid-cols-4">
            <div>
              <strong className="font-en block text-2xl font-extrabold text-[#E0C58F]">
                {String(groupsCount).padStart(2, '0')}
              </strong>
              <span className="text-xs text-slate-400">{copy.hero.statGroups}</span>
            </div>
            <div>
              <strong className="font-en block text-2xl font-extrabold text-[#E0C58F]">
                {colorsCount}
              </strong>
              <span className="text-xs text-slate-400">{copy.hero.statColors}</span>
            </div>
            <div>
              <strong className="font-en block text-2xl font-extrabold text-[#E0C58F]">
                {String(scenesCount).padStart(2, '0')}
              </strong>
              <span className="text-xs text-slate-400">{copy.hero.statScenes}</span>
            </div>
            <div>
              <strong className="font-en block text-2xl font-extrabold text-[#E0C58F]">
                2027
              </strong>
              <span className="text-xs text-slate-400">{copy.hero.statEdition}</span>
            </div>
          </div>
        </div>

        {/* Hero Visual Architectural Room Card with Interactive Accent Preview */}
        <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#141E28] shadow-2xl shadow-black/50">
          <div className="relative aspect-[16/10] w-full overflow-hidden">
            <img
              src={heroSceneImg}
              alt={lang === 'ar' ? 'معاينة غرفة معيشة فاخرة لمعرض دهانات العمدة' : 'Luxury architectural living room showcase'}
              className="h-full w-full object-cover"
              referrerPolicy="no-referrer"
            />
            {activeHeroColor && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-colors duration-300"
                style={{
                  backgroundColor: activeHeroColor.hex,
                  opacity: 0.72,
                  mixBlendMode: 'multiply',
                  clipPath: 'polygon(19% 7%, 54% 7%, 54% 63%, 19% 63%)',
                }}
              />
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1016]/90 via-transparent to-black/15" />

            <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-3 sm:inset-x-6 sm:bottom-5">
              <div>
                <div className="font-en text-[11px] font-bold tracking-[0.16em] text-[#E0C58F]">
                  {copy.hero.artTag}
                </div>
                <div className="mt-0.5 text-lg font-bold text-white sm:text-xl">
                  {copy.hero.artHeadline}
                </div>
                {activeHeroColor && (
                  <div className="mt-1 flex items-center gap-2 text-xs text-slate-200">
                    <span
                      className="inline-block h-3.5 w-3.5 rounded border border-white/40"
                      style={{ backgroundColor: activeHeroColor.hex }}
                    />
                    <span>{lang === 'ar' ? activeHeroColor.ar : activeHeroColor.en}</span>
                    <span className="font-mono-code text-[#E0C58F]">
                      {activeHeroColor.code}
                    </span>
                  </div>
                )}
              </div>

              {activeHeroColor && (
                <button
                  type="button"
                  onClick={() => onTryStudioWithColor(activeHeroColor)}
                  className="rounded-xl border border-[#E0C58F]/50 bg-[#0B1016]/80 px-3.5 py-2 text-xs font-semibold text-[#F7F3EB] backdrop-blur-md transition hover:bg-[#C7A66B] hover:text-[#0F171F]"
                >
                  {copy.actions.openInStudio}
                </button>
              )}
            </div>
          </div>

          {/* Interactive Featured Swatches Strip */}
          {featuredColors.length > 0 && (
            <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-[#101821] px-4 py-3 sm:px-6">
              <span className="text-xs font-medium text-slate-400">
                {lang === 'ar' ? 'جرّب لمسة سريعة:' : 'Quick accent preview:'}
              </span>
              <div className="flex items-center gap-2">
                {featuredColors.slice(0, 6).map((c, idx) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setHeroIdx(idx)}
                    title={`${c.ar} (${c.code})`}
                    aria-label={c.ar}
                    className={`h-7 w-7 rounded-lg border transition-transform hover:scale-105 ${
                      idx === heroIdx
                        ? 'scale-110 border-[#E0C58F] ring-2 ring-[#E0C58F]/40'
                        : 'border-white/25'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
