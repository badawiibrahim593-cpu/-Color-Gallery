import React from 'react';
import { FileDown, MessageCircle, Trash2, X } from 'lucide-react';
import { t } from '../i18n/translations';
import { Language, PaintColor, SiteSettings } from '../types/catalog';
import { buildWhatsappInquiryUrl } from '../utils/colorLogic';

interface CompareSectionProps {
  lang: Language;
  colors: PaintColor[];
  compareIds: number[];
  settings: SiteSettings;
  onRemoveCompare: (id: number) => void;
  onClearCompare: () => void;
  onOpenColor: (color: PaintColor) => void;
  onExportCompareMoodBoard: (items: PaintColor[]) => void;
}

export const CompareSection: React.FC<CompareSectionProps> = ({
  lang,
  colors,
  compareIds,
  settings,
  onRemoveCompare,
  onClearCompare,
  onOpenColor,
  onExportCompareMoodBoard,
}) => {
  const copy = t(lang);
  const items = compareIds
    .map((id) => colors.find((c) => c.id === id))
    .filter((c): c is PaintColor => Boolean(c));

  const waUrl = buildWhatsappInquiryUrl(
    settings.whatsapp,
    lang === 'ar'
      ? `السلام عليكم معرض العمدة، قمت بمقارنة هذه الألوان وأرغب في الاستفسار عنها:\n${items
          .map((c) => `- ${c.ar} (${c.code})`)
          .join('\n')}`
      : `Hello Al-Omda Showroom, I am comparing these colors:\n${items
          .map((c) => `- ${c.en} (${c.code})`)
          .join('\n')}`
  );

  return (
    <section id="compare" className="bg-[#F4F0E8] py-16 text-[#1D2730]">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="font-en text-xs font-extrabold uppercase tracking-[0.16em] text-[#8F703F]">
              {copy.compare.eyebrow}
            </div>
            <h2 className="mt-1.5 text-2xl font-extrabold text-[#18242E] sm:text-3xl">
              {copy.compare.title}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">{copy.compare.subtitle}</p>
          </div>

          {items.length > 0 && (
            <button
              type="button"
              onClick={onClearCompare}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#192633] px-4 text-xs font-bold text-white transition hover:bg-[#253749]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{copy.actions.clearCompare}</span>
            </button>
          )}
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
          <div
            id="compareBox"
            className="min-h-[175px] rounded-2xl border border-[#DFD8CA] bg-white p-4 shadow-sm sm:p-5"
          >
            {items.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                {copy.compare.empty}
              </div>
            ) : (
              <div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {items.map((c) => (
                    <div
                      key={c.id}
                      className="overflow-hidden rounded-xl border border-[#E5DFD2] bg-[#FAF8F3]"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenColor(c)}
                        className="block h-24 w-full cursor-pointer"
                        style={{ backgroundColor: c.hex }}
                        aria-label={lang === 'ar' ? c.ar : c.en}
                      />
                      <div className="p-3">
                        <div className="flex items-start justify-between gap-1">
                          <strong className="text-xs font-bold text-[#18242E]">
                            {lang === 'ar' ? c.ar : c.en}
                          </strong>
                          <button
                            type="button"
                            onClick={() => onRemoveCompare(c.id)}
                            aria-label="Remove"
                            className="rounded p-0.5 text-rose-700 transition hover:bg-rose-100"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="font-mono-code mt-1 text-[11px] font-bold text-[#8B6B3B]">
                          {c.code}
                        </div>
                        <div className="font-mono-code text-[10px] text-slate-500">
                          {c.ncs}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => onExportCompareMoodBoard(items)}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#C7A66B] px-4 text-xs font-extrabold text-[#141E27] transition hover:bg-[#B89455]"
                  >
                    <FileDown className="h-4 w-4" />
                    <span>{copy.compare.exportMoodPdf}</span>
                  </button>

                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#14532D] px-4 text-xs font-bold text-white transition hover:bg-[#166534]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>{copy.compare.inquireSet}</span>
                  </a>
                </div>
              </div>
            )}
          </div>

          <aside className="rounded-2xl border border-[#DCD4C3] bg-[#EAE3D5] p-5 text-[#37424B]">
            <strong className="block text-sm font-extrabold text-[#18242E]">
              {copy.compare.tipTitle}
            </strong>
            <p className="mt-2 text-xs leading-relaxed">{copy.compare.tipBody}</p>
          </aside>
        </div>
      </div>
    </section>
  );
};
