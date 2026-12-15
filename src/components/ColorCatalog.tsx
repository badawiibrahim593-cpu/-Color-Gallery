import React from 'react';
import { Copy, Heart, Paintbrush, QrCode, Search } from 'lucide-react';
import { t } from '../i18n/translations';
import { ColorGroup, Language, PaintColor, ShadeCategory } from '../types/catalog';
import { classifyShade } from '../utils/colorLogic';

interface ColorCatalogProps {
  lang: Language;
  colors: PaintColor[];
  groups: ColorGroup[];
  search: string;
  selectedGroup: string;
  selectedShade: ShadeCategory | 'all';
  onlyFav: boolean;
  favorites: Set<number>;
  onSearchChange: (value: string) => void;
  onGroupChange: (groupId: string) => void;
  onShadeChange: (shade: ShadeCategory | 'all') => void;
  onToggleOnlyFav: () => void;
  onToggleFav: (id: number) => void;
  onOpenColor: (color: PaintColor) => void;
  onCopyCode: (code: string) => void;
  onTryInStudio: (color: PaintColor) => void;
}

const SHADE_KEYS: ShadeCategory[] = ['light', 'mid', 'dark', 'warm', 'cool', 'neutral'];

export const ColorCatalog: React.FC<ColorCatalogProps> = ({
  lang,
  colors,
  groups,
  search,
  selectedGroup,
  selectedShade,
  onlyFav,
  favorites,
  onSearchChange,
  onGroupChange,
  onShadeChange,
  onToggleOnlyFav,
  onToggleFav,
  onOpenColor,
  onCopyCode,
  onTryInStudio,
}) => {
  const copy = t(lang);

  return (
    <section id="allColors" className="pb-16 pt-4">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="font-en text-xs font-extrabold uppercase tracking-[0.16em] text-[#E0C58F]">
              {copy.catalog.eyebrow}
            </div>
            <h2 className="mt-1.5 text-2xl font-extrabold text-[#F7F3EB] sm:text-3xl">
              {copy.catalog.title}
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">{copy.catalog.subtitle}</p>
          </div>
          <span id="resultCount" className="text-sm font-semibold text-[#E0C58F]">
            {colors.length} {copy.collections.colorsUnit}
          </span>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-[#121B24] p-3.5">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="search"
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={copy.catalog.searchPlaceholder}
              className="h-11 w-full rounded-xl border border-white/10 bg-[#18232F] pe-4 ps-10 text-sm text-white placeholder-slate-400 outline-none transition focus:border-[#C7A66B]"
            />
          </div>

          <select
            id="filter"
            aria-label={copy.catalog.allGroups}
            value={selectedGroup}
            onChange={(e) => onGroupChange(e.target.value)}
            className="h-11 rounded-xl border border-white/10 bg-[#18232F] px-3.5 text-sm text-white outline-none transition focus:border-[#C7A66B]"
          >
            <option value="all">{copy.catalog.allGroups}</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {lang === 'ar' ? g.ar : g.en}
              </option>
            ))}
          </select>

          <select
            id="shadeFilter"
            aria-label={copy.catalog.allShades}
            value={selectedShade}
            onChange={(e) => onShadeChange(e.target.value as ShadeCategory | 'all')}
            className="h-11 rounded-xl border border-white/10 bg-[#18232F] px-3.5 text-sm text-white outline-none transition focus:border-[#C7A66B]"
          >
            <option value="all">{copy.catalog.allShades}</option>
            {SHADE_KEYS.map((s) => (
              <option key={s} value={s}>
                {copy.shades[s]}
              </option>
            ))}
          </select>

          <button
            type="button"
            id="favoritesOnly"
            onClick={onToggleOnlyFav}
            className={`inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl border px-4 text-sm font-semibold transition ${
              onlyFav
                ? 'border-[#C7A66B] bg-[#C7A66B] text-[#0F171F]'
                : 'border-white/10 bg-[#18232F] text-slate-200 hover:border-[#C7A66B]/60'
            }`}
          >
            <Heart className={`h-4 w-4 ${onlyFav ? 'fill-current' : ''}`} />
            <span>{onlyFav ? copy.actions.showAll : copy.actions.favoriteOnly}</span>
          </button>
        </div>

        {/* Color Cards Grid */}
        {colors.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#121B24] py-14 text-center text-slate-400">
            {copy.catalog.empty}
          </div>
        ) : (
          <div
            id="colorsGrid"
            className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
          >
            {colors.map((c) => {
              const isFav = favorites.has(c.id);
              const shade = c.shade || classifyShade(c.hex);
              return (
                <article
                  key={c.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#15202B] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C7A66B]/70 hover:shadow-xl hover:shadow-black/30"
                >
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onOpenColor(c)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenColor(c);
                      }
                    }}
                    className="relative h-32 w-full cursor-pointer overflow-hidden sm:h-36"
                    style={{ backgroundColor: c.hex }}
                  >
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-black/15" />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFav(c.id);
                      }}
                      aria-label={
                        lang === 'ar' ? `تبديل مفضلة ${c.ar}` : `Toggle favorite ${c.en}`
                      }
                      className={`absolute start-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-[#0B1016]/75 backdrop-blur-sm transition hover:scale-105 ${
                        isFav ? 'text-rose-400' : 'text-white/85'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
                    </button>

                    <span className="font-mono-code absolute bottom-2 end-2.5 rounded-md bg-[#0B1016]/70 px-2 py-0.5 text-[10px] font-medium text-slate-200 backdrop-blur-sm">
                      {c.hex}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-3.5">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => onOpenColor(c)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') onOpenColor(c);
                      }}
                      className="cursor-pointer"
                    >
                      <div className="text-[11px] font-medium text-slate-400">
                        {lang === 'ar' ? c.groupAr : c.groupEn} · {copy.shades[shade]}
                      </div>
                      <h3 className="mt-0.5 text-base font-bold text-[#F7F3EB]">
                        {lang === 'ar' ? c.ar : c.en}
                      </h3>
                      <div className="font-en text-xs text-slate-400">
                        {lang === 'ar' ? c.en : c.ar}
                      </div>
                    </div>

                    <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                      <span className="font-mono-code text-xs font-bold text-[#E0C58F]">
                        {c.code}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenColor(c)}
                          title={`${copy.actions.qrCard} (${c.code})`}
                          aria-label={`${copy.actions.qrCard} ${lang === 'ar' ? c.ar : c.en}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition hover:border-[#C7A66B] hover:text-[#E0C58F]"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onTryInStudio(c)}
                          title={copy.actions.openInStudio}
                          aria-label={copy.actions.openInStudio}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition hover:border-[#C7A66B] hover:text-[#E0C58F]"
                        >
                          <Paintbrush className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onCopyCode(c.code)}
                          className="inline-flex h-7 items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 text-[11px] font-semibold text-slate-200 transition hover:border-[#C7A66B] hover:text-[#E0C58F]"
                        >
                          <Copy className="h-3 w-3" />
                          <span>{copy.actions.copyCode}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <p className="mt-5 text-xs leading-relaxed text-slate-400">
          {copy.catalog.screenNote}
        </p>
      </div>
    </section>
  );
};
