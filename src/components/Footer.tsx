import React from 'react';
import { Download, MapPin, MessageCircle, Phone } from 'lucide-react';
import { AL_OMDA_LOGO_DATA_URI, JAZEERA_LOGO_DATA_URI } from '../data/logos';
import { t } from '../i18n/translations';
import { Language, SiteSettings } from '../types/catalog';
import { buildWhatsappInquiryUrl } from '../utils/colorLogic';

interface FooterProps {
  lang: Language;
  settings: SiteSettings;
}

export const Footer: React.FC<FooterProps> = ({ lang, settings }) => {
  const copy = t(lang);

  const waUrl = buildWhatsappInquiryUrl(
    settings.whatsapp,
    lang === 'ar'
      ? 'السلام عليكم معرض دهانات العمدة، أود الاستفسار عن ألوان دهانات الجزيرة 2027.'
      : 'Hello Al-Omda Showroom, I would like to inquire about Jazeera Paints 2027.'
  );

  return (
    <footer className="border-t border-white/10 bg-[#080C11] py-12">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <img
                src={AL_OMDA_LOGO_DATA_URI}
                alt="شعار معرض دهانات العمدة"
                className="h-12 w-auto max-w-[160px] rounded-xl bg-white px-2.5 py-1.5 object-contain shadow-lg shadow-black/30 ring-1 ring-[#C7A66B]/35 sm:h-14 sm:max-w-[180px]"
              />
              <img
                src={JAZEERA_LOGO_DATA_URI}
                alt="شعار دهانات الجزيرة"
                className="h-12 w-auto max-w-[130px] rounded-xl bg-white px-2.5 py-1.5 object-contain shadow-lg shadow-black/30 ring-1 ring-[#C7A66B]/35 sm:h-14 sm:max-w-[150px]"
              />
            </div>

            <strong className="block pt-1 text-base font-extrabold text-[#E0C58F]">
              {lang === 'ar' ? settings.brandAr : settings.brandEn}
            </strong>
            <p className="text-xs text-slate-300">
              {lang === 'ar' ? settings.subtitleAr : settings.subtitleEn}
            </p>
            <p className="flex items-center gap-1.5 text-xs text-slate-400">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C7A66B]" />
              <span>{lang === 'ar' ? settings.addressAr : settings.addressEn}</span>
            </p>
          </div>

          <div className="flex flex-col items-start gap-3 sm:items-end">
            <span className="text-xs font-semibold text-slate-300">
              {copy.footer.visitCta}
            </span>
            <div className="flex flex-wrap gap-2.5">
              <a
                href={`tel:${settings.phone1}`}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-[#E0C58F] transition hover:border-[#C7A66B]"
              >
                <Phone className="h-3.5 w-3.5" />
                <span className="font-mono-code">{settings.phone1}</span>
              </a>

              <a
                href={`tel:${settings.phone2}`}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-[#E0C58F] transition hover:border-[#C7A66B]"
              >
                <Phone className="h-3.5 w-3.5" />
                <span className="font-mono-code">{settings.phone2}</span>
              </a>

              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#14532D] px-4 text-xs font-bold text-white transition hover:bg-[#166534]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>{copy.footer.whatsapp}</span>
              </a>

              <a
                href="/al_omda_color_gallery_2027_v5.html"
                download="al_omda_color_gallery_2027_v5.html"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#C7A66B]/45 bg-[#C7A66B]/10 px-3.5 text-xs font-bold text-[#E0C58F] transition hover:bg-[#C7A66B] hover:text-[#0F171F]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{copy.actions.downloadHtml}</span>
              </a>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-white/10 pt-5 text-xs leading-relaxed text-slate-400">
          {copy.footer.disclaimer}
        </div>
      </div>
    </footer>
  );
};
