import React from 'react';
import { t } from '../i18n/translations';
import { ColorGroup, Language, PaintColor } from '../types/catalog';

interface CollectionsSectionProps {
  lang: Language;
  groups: ColorGroup[];
  colors: PaintColor[];
  selectedGroup: string;
  onSelectGroup: (groupId: string) => void;
}

export const CollectionsSection: React.FC<CollectionsSectionProps> = ({
  lang,
  groups,
  colors,
  selectedGroup,
  onSelectGroup,
}) => {
  const copy = t(lang);

  return (
    <section id="collections" className="py-16">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="font-en text-xs font-extrabold uppercase tracking-[0.16em] text-[#E0C58F]">
              {copy.collections.eyebrow}
            </div>
            <h2 className="mt-1.5 text-2xl font-extrabold text-[#F7F3EB] sm:text-3xl">
              {copy.collections.title}
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">{copy.collections.subtitle}</p>
          </div>
          <div className="text-sm font-medium text-slate-400">
            {groups.length} {copy.collections.summarySuffix} {colors.length}{' '}
            {copy.collections.colorsUnit}
          </div>
        </div>

        <div
          id="collectionGrid"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
        >
          {groups.map((group, idx) => {
            const groupColors = colors.filter((c) => c.group === group.id);
            const active = selectedGroup === group.id;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => onSelectGroup(active ? 'all' : group.id)}
                className={`group flex flex-col rounded-2xl border p-4 text-start transition-all duration-200 ${
                  active
                    ? 'border-[#C7A66B] bg-gradient-to-b from-[#1D2B38] to-[#131E28] shadow-xl shadow-black/30 -translate-y-0.5'
                    : 'border-white/10 bg-gradient-to-b from-[#16222E] to-[#101922] hover:-translate-y-0.5 hover:border-[#C7A66B]/60'
                }`}
              >
                <div className="font-en text-[11px] font-bold tracking-wider text-[#C7A66B]">
                  {copy.collections.collectionPrefix}
                  {idx + 1}
                </div>
                <h3 className="mt-1.5 text-lg font-bold text-[#F7F3EB]">
                  {lang === 'ar' ? group.ar : group.en}
                </h3>
                <small className="font-en text-[11px] font-medium tracking-wide text-slate-400">
                  {lang === 'ar' ? group.en : group.ar}
                </small>

                <div className="mt-3 aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#1E2D3B]">
                  <img
                    src={group.img}
                    alt={lang === 'ar' ? `ديكور مجموعة ${group.ar}` : `${group.en} collection decor`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>

                <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
                  {lang === 'ar' ? group.desc : group.descEn || group.desc}
                </p>

                <div className="mt-auto flex gap-1.5 pt-3" dir="ltr">
                  {groupColors.slice(0, 5).map((c) => (
                    <span
                      key={c.id}
                      title={`${c.ar} (${c.code})`}
                      className="h-8 flex-1 rounded-md border border-white/10"
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
