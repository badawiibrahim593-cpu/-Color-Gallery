import React, { useState } from 'react';
import { Globe, Menu, MessageCircle, Settings, X } from 'lucide-react';
import { AL_OMDA_LOGO_DATA_URI, JAZEERA_LOGO_DATA_URI } from '../data/logos';
import { t } from '../i18n/translations';
import { Language, SiteSettings } from '../types/catalog';
import { buildWhatsappInquiryUrl } from '../utils/colorLogic';

interface HeaderProps {
  lang: Language;
  settings: SiteSettings;
  onToggleLang: () => void;
  onOpenAdmin: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  lang,
  settings,
  onToggleLang,
  onOpenAdmin,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const copy = t(lang);

  const navItems = [
    { href: '#collections', label: copy.nav.collections },
    { href: '#allColors', label: copy.nav.catalog },
    { href: '#roomStudio', label: copy.nav.rooms },
    { href: '#inspirationPalettes', label: copy.nav.palettes },
    { href: '#smartWallStudio', label: copy.nav.studio },
    { href: '#portfolio', label: copy.nav.portfolio },
  ];

  const whatsappHref = buildWhatsappInquiryUrl(
    settings.whatsapp,
    lang === 'ar'
      ? 'السلام عليكم معرض دهانات العمدة، أرغب في الاستفسار عن ألوان دهانات الجزيرة 2027.'
      : 'Hello Al-Omda Showroom, I would like to inquire about Jazeera Paints 2027 colors.'
  );

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B1016]/95 backdrop-blur-xl">
      <div className="mx-auto flex min-h-[80px] max-w-[1380px] items-center justify-between gap-3 px-4 sm:px-6">
        {/* Zone 1: Official Logos & Showroom Wordmark */}
        <a
          href="#top"
          className="group flex shrink-0 items-center gap-2.5 focus:outline-none sm:gap-3"
          aria-label={lang === 'ar' ? settings.brandAr : settings.brandEn}
        >
          <div className="flex shrink-0 items-center gap-2">
            <img
              src={AL_OMDA_LOGO_DATA_URI}
              alt="شعار معرض دهانات العمدة"
              className="h-10 w-auto max-w-[100px] rounded-xl bg-white px-2 py-1 object-contain shadow-md shadow-black/30 ring-1 ring-[#C7A66B]/40 transition-transform duration-200 group-hover:scale-[1.02] sm:h-11 sm:max-w-[116px] sm:px-2"
            />
            <img
              src={JAZEERA_LOGO_DATA_URI}
              alt="شعار دهانات الجزيرة"
              className="h-10 w-auto max-w-[82px] rounded-xl bg-white px-2 py-1 object-contain shadow-md shadow-black/30 ring-1 ring-[#C7A66B]/40 transition-transform duration-200 group-hover:scale-[1.02] sm:h-11 sm:max-w-[96px] sm:px-2"
            />
          </div>
          <div className="hidden shrink-0 border-s border-white/10 ps-2.5 xl:block">
            <strong className="block whitespace-nowrap text-[13px] font-bold text-[#E0C58F]">
              {lang === 'ar' ? settings.subtitleAr : settings.subtitleEn}
            </strong>
            <small className="font-en block whitespace-nowrap text-[10px] tracking-wider text-slate-400">
              {copy.brandSubHeader}
            </small>
          </div>
        </a>

        {/* Zone 2: Clean Single-Line Navigation */}
        <nav
          aria-label={lang === 'ar' ? 'التنقل الرئيسي' : 'Primary navigation'}
          className="hidden items-center gap-3.5 xl:gap-4 lg:flex"
        >
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="whitespace-nowrap text-[12.5px] font-semibold text-slate-300 transition-colors hover:text-[#E0C58F]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Language, Admin & Primary Showroom CTA */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            id="langBtn"
            onClick={onToggleLang}
            className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/10 bg-white/5 px-2.5 text-xs font-semibold text-slate-200 transition hover:border-[#C7A66B]/60 hover:text-white"
            aria-label="Toggle language"
          >
            <Globe className="h-3.5 w-3.5 text-[#E0C58F]" />
            <span>{copy.actions.langSwitch}</span>
          </button>

          <button
            type="button"
            id="openAdminBtn"
            onClick={onOpenAdmin}
            className="hidden h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/10 bg-[#18232F] px-2.5 text-xs font-semibold text-slate-200 transition hover:border-[#C7A66B]/60 sm:inline-flex"
          >
            <Settings className="h-3.5 w-3.5 text-[#C7A66B]" />
            <span>{copy.actions.admin}</span>
          </button>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden h-10 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#C7A66B] px-3 text-xs font-bold text-[#0F171F] transition hover:bg-[#E0C58F] md:inline-flex"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>{copy.actions.contactShowroom}</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#18232F] text-slate-200 lg:hidden"
            aria-label={mobileOpen ? copy.actions.close : 'Menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#0E1620] px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-2">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-white/5 bg-white/[0.03] px-4 py-2.5 text-sm font-semibold text-slate-200 hover:border-[#C7A66B]/40 hover:text-[#E0C58F]"
              >
                {item.label}
              </a>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAdmin();
                }}
                className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#18232F] px-3 text-xs font-semibold text-slate-100"
              >
                <Settings className="h-4 w-4 text-[#C7A66B]" />
                <span>{copy.actions.admin}</span>
              </button>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#C7A66B] px-3 text-xs font-bold text-[#0F171F]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>{copy.actions.contactShowroom}</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
