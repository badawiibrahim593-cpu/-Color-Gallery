import React, { useState } from 'react';
import { FileDown, Heart, Paintbrush, Plus, Trash2 } from 'lucide-react';
import { t } from '../i18n/translations';
import { InspirationPalette, Language, PaletteCategory } from '../types/catalog';

interface PalettesSectionProps {
  lang: Language;
  palettes: InspirationPalette[];
  customPalettes: InspirationPalette[];
  favoritePalettes: Set<string>;
  onToggleFavoritePalette: (id: string) => void;
  onApplyPaletteColor: (hex: string, paletteName: string) => void;
  onOpenPaletteInStudio: (hex: string, paletteName: string) => void;
  onCreateCustomMoodBoard: () => void;
  onExportPaletteMoodBoard: (palette: InspirationPalette) => void;
  onDeleteCustomPalette: (id: string) => void;
}

const CATEGORIES: PaletteCategory[] = [
  'modern',
  'calm',
  'luxury',
  'bedroom',
  'living',
  'kitchen',
  'exterior',
  'nature',
];

export const PalettesSection: React.FC<PalettesSectionProps> = ({
  lang,
  palettes,
  customPalettes,
  favoritePalettes,
  onToggleFavoritePalette,
  onApplyPaletteColor,
  onOpenPaletteInStudio,
  onCreateCustomMoodBoard,
  onExportPaletteMoodBoard,
  onDeleteCustomPalette,
}) => {
  const copy = t(lang);
  const [selectedCat, setSelectedCat] = useState<PaletteCategory | 'all'>('all');

  const combinedPalettes = [...customPalettes, ...palettes];
  const visiblePalettes =
    selectedCat === 'all'
      ? combinedPalettes
      : combinedPalettes.filter((p) => p.category === selectedCat);

  return (
    <section id="inspirationPalettes" className="border-t border-white/10 py-16">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="font-en text-xs font-extrabold uppercase tracking-[0.16em] text-[#E0C58F]">
              {copy.palettes.eyebrow}
            </div>
            <h2 className="mt-1.5 text-2xl font-extrabold text-[#F7F3EB] sm:text-3xl">
              {copy.palettes.title}
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">{copy.palettes.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={onCreateCustomMoodBoard}
            data-testid="open-moodboard-builder-btn"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#C7A66B] px-4 text-xs font-extrabold text-[#0F171F] shadow-lg transition hover:bg-[#E0C58F]"
          >
            <Plus className="h-4 w-4" />
            <span>{copy.palettes.createCustom}</span>
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="mb-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCat('all')}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              selectedCat === 'all'
                ? 'border-[#C7A66B] bg-[#C7A66B] text-[#0F171F]'
                : 'border-white/10 bg-[#15202B] text-slate-300 hover:border-[#C7A66B]/60'
            }`}
          >
            {copy.palettes.allCategories}
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                selectedCat === cat
                  ? 'border-[#C7A66B] bg-[#C7A66B] text-[#0F171F]'
                  : 'border-white/10 bg-[#15202B] text-slate-300 hover:border-[#C7A66B]/60'
              }`}
            >
              {copy.palettes.categories[cat]}
            </button>
          ))}
        </div>

        {/* Palette Cards Grid */}
        <div
          id="paletteGrid"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {visiblePalettes.map((palette) => {
            const name = lang === 'ar' ? palette.name : palette.nameEn;
            const desc = lang === 'ar' ? palette.desc : palette.descEn;
            const isFaved = favoritePalettes.has(palette.id);

            return (
              <article
                key={palette.id}
                className="flex flex-col rounded-2xl border border-white/10 bg-gradient-to-b from-[#17232F] to-[#111922] p-4 transition hover:border-[#C7A66B]/55"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#C7A66B]">
                        {copy.palettes.categories[palette.category]}
                      </span>
                      {palette.isCustom && (
                        <span className="rounded bg-[#C7A66B]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#E0C58F]">
                          {copy.palettes.customBadge}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-0.5 text-base font-bold text-[#F7F3EB]">{name}</h3>
                  </div>

                  <div className="flex items-center gap-1">
                    {palette.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomPalette(palette.id)}
                        aria-label={`${copy.palettes.deleteCustom} ${name}`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-rose-400 transition hover:bg-rose-950/60"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleFavoritePalette(palette.id)}
                      aria-label={copy.palettes.favPalette}
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 transition ${
                        isFaved ? 'text-rose-400' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${isFaved ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>

                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{desc}</p>

                {/* Architectural Room Proportion Preview Bar */}
                <div className="my-3.5 flex h-12 overflow-hidden rounded-xl border border-white/15">
                  {palette.colors.map((hex, i) => (
                    <button
                      key={`${palette.id}-${hex}-${i}`}
                      type="button"
                      title={hex}
                      aria-label={`${name} ${hex}`}
                      onClick={() => onApplyPaletteColor(hex, name)}
                      className="group relative flex-1 transition-all hover:flex-[1.45]"
                      style={{ backgroundColor: hex }}
                    >
                      <span className="font-mono-code pointer-events-none absolute inset-x-0 bottom-1 text-center text-[9px] font-bold text-black/70 opacity-0 transition-opacity group-hover:opacity-100">
                        {hex}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="mt-auto grid grid-cols-[1fr_auto_auto] gap-1.5">
                  <button
                    type="button"
                    onClick={() => onApplyPaletteColor(palette.colors[0], name)}
                    className="h-9 rounded-xl border border-white/10 bg-[#1D2B38] px-3 text-xs font-semibold text-[#F7F3EB] transition hover:border-[#C7A66B]"
                  >
                    {copy.palettes.applyPrimary}
                  </button>
                  <button
                    type="button"
                    onClick={() => onExportPaletteMoodBoard(palette)}
                    title={`${copy.palettes.customizeMoodBoard} (${name})`}
                    aria-label={`${copy.palettes.customizeMoodBoard} ${name}`}
                    className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#C7A66B]/40 bg-[#C7A66B]/15 px-2.5 text-[11px] font-bold text-[#E0C58F] transition hover:bg-[#C7A66B] hover:text-[#0F171F]"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    <span>PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenPaletteInStudio(palette.colors[0], name)}
                    title={copy.actions.openInStudio}
                    aria-label={copy.actions.openInStudio}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:border-[#C7A66B] hover:text-[#E0C58F]"
                  >
                    <Paintbrush className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <p className="mt-5 text-xs text-slate-400">{copy.palettes.disclaimer}</p>
      </div>
    </section>
  );
};
