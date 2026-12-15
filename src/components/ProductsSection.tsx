import React from 'react';
import { Layers, MessageCircle, ShieldCheck } from 'lucide-react';
import { t } from '../i18n/translations';
import { Language, PaintProduct, SiteSettings } from '../types/catalog';
import { buildWhatsappInquiryUrl } from '../utils/colorLogic';

interface ProductsSectionProps {
  lang: Language;
  products: PaintProduct[];
  settings: SiteSettings;
}

export const ProductsSection: React.FC<ProductsSectionProps> = ({
  lang,
  products,
  settings,
}) => {
  const copy = t(lang);

  return (
    <section id="products" className="border-t border-white/10 bg-[#0E151D] py-16">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6">
        <div className="mb-7 max-w-2xl">
          <div className="font-en text-xs font-extrabold uppercase tracking-[0.16em] text-[#E0C58F]">
            {copy.products.eyebrow}
          </div>
          <h2 className="mt-1.5 text-2xl font-extrabold text-[#F7F3EB] sm:text-3xl">
            {copy.products.title}
          </h2>
          <p className="mt-1.5 text-sm text-slate-400">{copy.products.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {products.map((prod) => {
            const name = lang === 'ar' ? prod.nameAr : prod.nameEn;
            const finish = lang === 'ar' ? prod.finishAr : prod.finishEn;
            const ideal = lang === 'ar' ? prod.idealForAr : prod.idealForEn;
            const features = lang === 'ar' ? prod.featuresAr : prod.featuresEn;
            const note = lang === 'ar' ? prod.coverageNoteAr : prod.coverageNoteEn;

            const waHref = buildWhatsappInquiryUrl(
              settings.whatsapp,
              lang === 'ar'
                ? `السلام عليكم معرض العمدة، أرغب في معرفة أسعار وتوافر منتج "${prod.nameAr}".`
                : `Hello Al-Omda Showroom, I'd like pricing and availability for "${prod.nameEn}".`
            );

            return (
              <article
                key={prod.id}
                className="flex flex-col rounded-2xl border border-white/10 bg-[#141F29] p-5 transition hover:border-[#C7A66B]/55"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-[#E0C58F]">
                  <Layers className="h-4 w-4" />
                  <span>{finish}</span>
                </div>

                <h3 className="mt-2 text-lg font-bold text-[#F7F3EB]">{name}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">{features}</p>

                <div className="mt-4 rounded-xl border border-white/5 bg-white/[0.03] p-3 text-xs">
                  <strong className="block text-[#E0C58F]">{copy.products.idealLabel}</strong>
                  <span className="mt-0.5 block text-slate-300">{ideal}</span>
                </div>

                <div className="mt-3 flex items-start gap-2 text-[11px] text-slate-400">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C7A66B]" />
                  <span>{note}</span>
                </div>

                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-auto inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#C7A66B]/40 bg-[#C7A66B]/10 px-3 pt-0.5 text-xs font-bold text-[#E0C58F] transition hover:bg-[#C7A66B] hover:text-[#0F171F]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>{copy.actions.inquireWhatsapp}</span>
                </a>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
