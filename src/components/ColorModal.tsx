import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  GitCompareArrows,
  MessageCircle,
  Paintbrush,
  QrCode,
  Share2,
  X,
} from 'lucide-react';
import { t } from '../i18n/translations';
import {
  Language,
  PaintColor,
  PaintProduct,
  QrPayloadMode,
  SiteSettings,
} from '../types/catalog';
import {
  buildWhatsappInquiryUrl,
  classifyShade,
  isLightColor,
  suggestHarmoniousColors,
} from '../utils/colorLogic';
import { buildColorQrPayload, renderQrDataUrl } from '../utils/moodBoardLogic';
import { renderQrCardPng } from '../utils/moodBoardPdf';

interface ColorModalProps {
  lang: Language;
  color: PaintColor | null;
  allColors: PaintColor[];
  products: PaintProduct[];
  settings: SiteSettings;
  compareIds: number[];
  initialShowQr?: boolean;
  onClose: () => void;
  onSelectColor: (color: PaintColor) => void;
  onCopyCode: (text: string) => void;
  onAddCompare: (id: number) => void;
  onShareColor: (color: PaintColor) => void;
  onPreviewInRoom: (color: PaintColor) => void;
  onTryInStudio: (color: PaintColor) => void;
  onToast?: (msg: string) => void;
}

export const ColorModal: React.FC<ColorModalProps> = ({
  lang,
  color,
  allColors,
  products,
  settings,
  compareIds,
  initialShowQr = true,
  onClose,
  onSelectColor,
  onCopyCode,
  onAddCompare,
  onShareColor,
  onPreviewInRoom,
  onTryInStudio,
  onToast,
}) => {
  const [showQrPanel, setShowQrPanel] = useState(initialShowQr);
  const [qrMode, setQrMode] = useState<QrPayloadMode>('url');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [downloadingQr, setDownloadingQr] = useState(false);

  useEffect(() => {
    setShowQrPanel(initialShowQr);
  }, [color?.id, initialShowQr]);

  const qrPayload = color
    ? buildColorQrPayload(color, settings, qrMode, lang)
    : '';

  useEffect(() => {
    let cancelled = false;
    if (!color || !qrPayload) {
      setQrDataUrl('');
      return;
    }
    renderQrDataUrl(qrPayload, 260, '#0B1016', '#FFFFFF')
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [color, qrPayload]);

  if (!color) return null;

  const copy = t(lang);
  const shade = color.shade || classifyShade(color.hex);
  const harmonious = suggestHarmoniousColors(color, allColors, 4);
  const matchedProducts = products
    .filter((p) =>
      color.recommendedProductIds?.length
        ? color.recommendedProductIds.includes(p.id)
        : true
    )
    .slice(0, 2);

  const isInCompare = compareIds.includes(color.id);
  const lightSample = isLightColor(color.hex);

  const whatsappUrl = buildWhatsappInquiryUrl(
    settings.whatsapp,
    lang === 'ar'
      ? `السلام عليكم معرض العمدة، أرغب في الاستفسار عن اللون "${color.ar}" (${color.en}) — كود: ${color.code} / NCS: ${color.ncs}.`
      : `Hello Al-Omda Showroom, I'd like a quote/availability check for "${color.en}" (${color.ar}) — Code: ${color.code} / NCS: ${color.ncs}.`
  );

  const handleDownloadQrCard = async () => {
    try {
      setDownloadingQr(true);
      const pngUrl = await renderQrCardPng(color, qrPayload, settings, lang);
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = `al-omda-qr-${color.code.toLowerCase()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      onToast?.(
        lang === 'ar'
          ? `تم تحميل بطاقة QR للون ${color.code}`
          : `Downloaded QR card for ${color.code}`
      );
    } finally {
      setDownloadingQr(false);
    }
  };

  return (
    <div
      className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modalColorTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-white/15 bg-[#F8F5EE] text-[#1D2730] shadow-2xl">
        <div className="grid md:grid-cols-[0.85fr_1.15fr]">
          {/* Large Swatch Display + Instant Showroom QR Frame */}
          <div
            className="relative flex min-h-[240px] flex-col justify-between gap-4 p-6 md:min-h-[420px]"
            style={{ backgroundColor: color.hex }}
          >
            <div className="flex items-center justify-between">
              <span
                className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                  lightSample
                    ? 'bg-black/15 text-[#17212A]'
                    : 'bg-white/20 text-white'
                }`}
              >
                {color.isOfficialCode !== false
                  ? copy.catalog.officialTag
                  : copy.catalog.customTag}
              </span>

              <button
                type="button"
                onClick={onClose}
                aria-label={copy.actions.close}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#17212A] shadow transition hover:bg-white md:hidden"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {showQrPanel && (
              <div
                data-testid="color-qr-panel"
                className="rounded-2xl border border-black/10 bg-white/95 p-4 text-[#16212A] shadow-xl backdrop-blur-md"
              >
                <div className="flex items-start gap-3.5">
                  <div className="shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5">
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt={`QR ${color.code}`}
                        className="h-24 w-24 sm:h-28 sm:w-28"
                      />
                    ) : (
                      <div className="flex h-24 w-24 items-center justify-center bg-slate-100 text-xs text-slate-400">
                        QR
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#94723C]">
                      <QrCode className="h-3.5 w-3.5" />
                      <span>{copy.modal.qrTitle}</span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                      {copy.modal.qrSubtitle}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-1">
                      {(
                        [
                          { id: 'url', label: copy.modal.qrModeLink },
                          { id: 'whatsapp', label: copy.modal.qrModeWhatsapp },
                          { id: 'card', label: copy.modal.qrModeCard },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setQrMode(opt.id)}
                          className={`rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                            qrMode === opt.id
                              ? 'bg-[#141E27] text-[#E0C58F]'
                              : 'bg-[#EFE9DC] text-slate-700 hover:bg-[#E2D8C3]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={downloadingQr}
                  onClick={handleDownloadQrCard}
                  className="mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-[#141E27] px-3 text-xs font-bold text-[#F7F3EB] transition hover:bg-[#223241] disabled:opacity-60"
                >
                  <Download className="h-3.5 w-3.5 text-[#C7A66B]" />
                  <span>{copy.modal.qrSaveCard}</span>
                </button>
              </div>
            )}

            <div
              className={`font-mono-code text-sm font-bold ${
                lightSample ? 'text-[#17212A]' : 'text-white'
              }`}
            >
              {color.code} · {color.hex}
            </div>
          </div>

          {/* Specification Content */}
          <div className="p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="font-en text-xs font-extrabold uppercase tracking-wider text-[#94723C]">
                  {lang === 'ar'
                    ? `${color.groupAr} · ${color.groupEn}`
                    : `${color.groupEn} · ${color.groupAr}`}
                </div>
                <h2 id="modalColorTitle" className="mt-1 text-2xl font-extrabold text-[#16212A] sm:text-3xl">
                  {lang === 'ar' ? color.ar : color.en}
                </h2>
                <div className="font-en text-sm font-medium text-slate-500">
                  {lang === 'ar' ? color.en : color.ar}
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label={copy.actions.close}
                className="hidden h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white text-[#17212A] transition hover:bg-slate-100 md:flex"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {lang === 'ar'
                ? color.notesAr || copy.modal.description
                : color.notesEn || copy.modal.description}
            </p>

            {/* Technical Specs Grid */}
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-xl bg-[#ECE7DC] p-2.5">
                <small className="block text-[11px] text-slate-500">
                  {copy.modal.jazeeraCode}
                </small>
                <b className="font-mono-code text-sm text-[#16212A]">{color.code}</b>
              </div>
              <div className="rounded-xl bg-[#ECE7DC] p-2.5">
                <small className="block text-[11px] text-slate-500">
                  {copy.modal.ncsRef}
                </small>
                <b className="font-mono-code text-xs text-[#16212A]">{color.ncs}</b>
              </div>
              <div className="rounded-xl bg-[#ECE7DC] p-2.5">
                <small className="block text-[11px] text-slate-500">
                  {copy.modal.screenHex}
                </small>
                <b className="font-mono-code text-sm text-[#16212A]">{color.hex}</b>
              </div>
              <div className="rounded-xl bg-[#ECE7DC] p-2.5">
                <small className="block text-[11px] text-slate-500">
                  {copy.modal.shadeTone}
                </small>
                <b className="text-xs text-[#16212A]">{copy.shades[shade]}</b>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onCopyCode(color.code)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#C7A66B] px-3.5 text-xs font-bold text-[#141E27] transition hover:bg-[#B89455]"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>{copy.actions.copyCode}</span>
              </button>

              <button
                type="button"
                onClick={() => onAddCompare(color.id)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#182532] px-3.5 text-xs font-semibold text-white transition hover:bg-[#223344]"
              >
                {isInCompare ? <Check className="h-3.5 w-3.5 text-[#E0C58F]" /> : <GitCompareArrows className="h-3.5 w-3.5" />}
                <span>{copy.actions.addToCompare}</span>
              </button>

              <button
                type="button"
                onClick={() => onPreviewInRoom(color)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-[#182532] transition hover:border-[#94723C]"
              >
                <span>{copy.modal.tryOnRoom}</span>
              </button>

              <button
                type="button"
                onClick={() => onTryInStudio(color)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#94723C] bg-[#F2E9D8] px-3.5 text-xs font-bold text-[#6E5123] transition hover:bg-[#E8D8BC]"
              >
                <Paintbrush className="h-3.5 w-3.5" />
                <span>{copy.modal.tryInStudio}</span>
              </button>

              <button
                type="button"
                onClick={() => onShareColor(color)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-[#182532] transition hover:bg-slate-100"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>{copy.actions.shareColor}</span>
              </button>

              <button
                type="button"
                aria-pressed={showQrPanel}
                onClick={() => setShowQrPanel((v) => !v)}
                className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition ${
                  showQrPanel
                    ? 'border-[#182532] bg-[#182532] text-[#E0C58F]'
                    : 'border-slate-300 bg-white text-[#182532] hover:border-[#94723C]'
                }`}
              >
                <QrCode className="h-3.5 w-3.5" />
                <span>{copy.actions.qrCard}</span>
              </button>
            </div>

            {/* Direct Showroom WhatsApp Quote */}
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#14532D] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#166534]"
            >
              <MessageCircle className="h-4 w-4" />
              <span>{copy.actions.inquireWhatsapp}</span>
            </a>

            {/* Harmonious Suggestions */}
            {harmonious.length > 0 && (
              <div className="mt-5 border-t border-slate-200 pt-4">
                <h3 className="text-xs font-bold text-slate-600">
                  {copy.modal.harmoniousTitle}
                </h3>
                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  {harmonious.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => onSelectColor(h)}
                      className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-2.5 text-start transition hover:border-[#94723C]"
                    >
                      <span
                        className="h-8 w-8 shrink-0 rounded-lg border border-black/10"
                        style={{ backgroundColor: h.hex }}
                      />
                      <span className="min-w-0">
                        <strong className="block text-xs text-[#182532]">
                          {lang === 'ar' ? h.ar : h.en}
                        </strong>
                        <small className="font-mono-code block text-[10px] text-slate-500">
                          {h.code}
                        </small>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Recommended Jazeera Products */}
            {matchedProducts.length > 0 && (
              <div className="mt-4 border-t border-slate-200 pt-4">
                <h3 className="text-xs font-bold text-slate-600">
                  {copy.modal.recommendedProductsTitle}
                </h3>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {matchedProducts.map((prod) => (
                    <div
                      key={prod.id}
                      className="rounded-xl border border-slate-200 bg-white p-2.5 text-xs"
                    >
                      <strong className="block text-[#182532]">
                        {lang === 'ar' ? prod.nameAr : prod.nameEn}
                      </strong>
                      <span className="text-[11px] text-slate-500">
                        {lang === 'ar' ? prod.finishAr : prod.finishEn}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
