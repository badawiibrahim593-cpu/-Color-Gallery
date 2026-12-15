import React, { useEffect, useState } from 'react';
import {
  BookmarkPlus,
  FileDown,
  Palette,
  Plus,
  QrCode,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AL_OMDA_LOGO_DATA_URI, JAZEERA_LOGO_DATA_URI } from '../data/logos';
import { t } from '../i18n/translations';
import {
  InspirationPalette,
  Language,
  MoodBoardDraft,
  MoodBoardRole,
  MoodBoardSwatch,
  PaintColor,
  PaintProduct,
  PaletteCategory,
  RoomScene,
  SiteSettings,
} from '../types/catalog';
import { isLightColor } from '../utils/colorLogic';
import {
  assignBalancedRatios,
  draftToInspirationPalette,
  normalizeHex,
  renderQrDataUrl,
  validateCustomPaletteDraft,
} from '../utils/moodBoardLogic';
import { exportMoodBoardPdf } from '../utils/moodBoardPdf';

interface MoodBoardModalProps {
  lang: Language;
  open: boolean;
  initialDraft: MoodBoardDraft | null;
  allColors: PaintColor[];
  scenes: RoomScene[];
  products: PaintProduct[];
  settings: SiteSettings;
  onClose: () => void;
  onSaveCustomPalette: (palette: InspirationPalette) => void;
  onToast: (msg: string) => void;
}

const SPACE_CATEGORIES: PaletteCategory[] = [
  'living',
  'bedroom',
  'modern',
  'calm',
  'luxury',
  'kitchen',
  'exterior',
  'nature',
];

const ROLES: MoodBoardRole[] = ['primary', 'secondary', 'accent', 'trim'];

export const MoodBoardModal: React.FC<MoodBoardModalProps> = ({
  lang,
  open,
  initialDraft,
  allColors,
  scenes,
  products,
  settings,
  onClose,
  onSaveCustomPalette,
  onToast,
}) => {
  const copy = t(lang);
  const [draft, setDraft] = useState<MoodBoardDraft | null>(initialDraft);
  const [selectedColorId, setSelectedColorId] = useState<string>(
    () => String(allColors[0]?.id || '')
  );
  const [customHex, setCustomHex] = useState<string>('#C7A66B');
  const [customName, setCustomName] = useState<string>('');
  const [exporting, setExporting] = useState(false);
  const [previewQrUrl, setPreviewQrUrl] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (open && initialDraft) {
      setDraft(JSON.parse(JSON.stringify(initialDraft)));
      setFormError(null);
    }
  }, [open, initialDraft]);

  useEffect(() => {
    if (!open || !draft) return;
    const primaryCode = draft.swatches[0]?.code || '2027';
    const target =
      typeof window !== 'undefined' &&
      (window.location.protocol === 'http:' || window.location.protocol === 'https:')
        ? `${window.location.origin}/?color=${encodeURIComponent(primaryCode)}`
        : `https://wa.me/${settings.whatsapp.replace(/[^\d]/g, '') || '201013984594'}`;
    renderQrDataUrl(target, 140, '#0B1016', '#FFFFFF')
      .then(setPreviewQrUrl)
      .catch(() => setPreviewQrUrl(''));
  }, [open, draft, settings.whatsapp]);

  if (!open || !draft) return null;

  const activeScene = scenes.find((s) => s.id === draft.sceneId);
  const activeProduct = products.find((p) => p.id === draft.recommendedProductId);
  const totalRatio = draft.swatches.reduce((s, item) => s + Math.max(1, item.ratioPercent), 0);

  const handleAddCatalogColor = () => {
    if (draft.swatches.length >= 6) {
      onToast(
        lang === 'ar'
          ? 'الحد الأقصى 6 ألوان في اللوحة الواحدة'
          : 'Maximum 6 colors per mood board'
      );
      return;
    }
    const found = allColors.find((c) => String(c.id) === selectedColorId);
    if (!found) return;
    const newSwatch: MoodBoardSwatch = {
      hex: normalizeHex(found.hex),
      nameAr: found.ar,
      nameEn: found.en,
      code: found.code,
      ncs: found.ncs,
      role: draft.swatches.length === 0 ? 'primary' : draft.swatches.length === 1 ? 'secondary' : 'accent',
      ratioPercent: 15,
    };
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            swatches: assignBalancedRatios([...prev.swatches, newSwatch]),
          }
        : prev
    );
  };

  const handleAddCustomHex = () => {
    if (draft.swatches.length >= 6) {
      onToast(
        lang === 'ar'
          ? 'الحد الأقصى 6 ألوان في اللوحة الواحدة'
          : 'Maximum 6 colors per mood board'
      );
      return;
    }
    const hex = normalizeHex(customHex);
    const label =
      customName.trim() ||
      (lang === 'ar' ? copy.moodBoard.customColorLabel : copy.moodBoard.customColorLabel);
    const newSwatch: MoodBoardSwatch = {
      hex,
      nameAr: label,
      nameEn: label,
      code: hex,
      role: draft.swatches.length === 0 ? 'primary' : 'accent',
      ratioPercent: 15,
    };
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            swatches: assignBalancedRatios([...prev.swatches, newSwatch]),
          }
        : prev
    );
    setCustomName('');
  };

  const handleRemoveSwatch = (index: number) => {
    if (draft.swatches.length <= 2) {
      onToast(
        lang === 'ar'
          ? 'تحتاج اللوحة إلى لونين على الأقل'
          : 'A mood board requires at least 2 shades'
      );
      return;
    }
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            swatches: prev.swatches.filter((_, idx) => idx !== index),
          }
        : prev
    );
  };

  const handleSavePalette = () => {
    const check = validateCustomPaletteDraft(draft);
    if (!check.valid) {
      setFormError(
        check.reason === 'missing_title'
          ? lang === 'ar'
            ? 'يرجى إدخال اسم المشروع أو البلتة أولاً.'
            : 'Please enter a project or palette title first.'
          : lang === 'ar'
          ? 'يرجى اختيار لونين صحيحين على الأقل.'
          : 'Please include at least 2 valid shades.'
      );
      return;
    }
    setFormError(null);
    const saved = draftToInspirationPalette(draft, draft.id);
    onSaveCustomPalette(saved);
    setDraft((prev) => (prev ? { ...prev, id: saved.id } : prev));
  };

  const handleExportPdf = async () => {
    const check = validateCustomPaletteDraft(draft);
    if (!check.valid) {
      setFormError(
        check.reason === 'missing_title'
          ? lang === 'ar'
            ? 'يرجى إدخال اسم المشروع أو البلتة قبل التصدير.'
            : 'Please enter a project title before exporting.'
          : lang === 'ar'
          ? 'يرجى إضافة لونين على الأقل.'
          : 'Please include at least 2 shades.'
      );
      return;
    }
    setFormError(null);
    try {
      setExporting(true);
      const result = await exportMoodBoardPdf({
        draft,
        lang,
        settings,
        scene: activeScene,
        product: activeProduct,
      });
      onToast(
        lang === 'ar'
          ? `تم تنزيل ملف PDF: ${result.filename}`
          : `Downloaded PDF: ${result.filename}`
      );
    } catch {
      onToast(
        lang === 'ar'
          ? 'تعذر إنشاء ملف PDF على هذا المتصفح.'
          : 'Could not generate PDF in this browser.'
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="moodBoardModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[94vh] w-full max-w-6xl overflow-y-auto rounded-3xl border border-white/15 bg-[#0F171F] text-[#F7F3EB] shadow-2xl">
        {/* Top Modal Bar */}
        <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0B1016]/95 px-5 py-4 backdrop-blur-md sm:px-7">
          <div>
            <div className="font-en text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#E0C58F]">
              {copy.moodBoard.eyebrow}
            </div>
            <h2 id="moodBoardModalTitle" className="mt-0.5 text-lg font-extrabold text-white sm:text-xl">
              {copy.moodBoard.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.actions.close}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/15"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[1.05fr_0.95fr]">
          {/* LEFT: Custom Palette Composer Form */}
          <div className="space-y-5">
            <p className="text-xs leading-relaxed text-slate-300">
              {copy.moodBoard.subtitle}
            </p>

            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/40 bg-rose-950/50 px-3.5 py-2.5 text-xs font-semibold text-rose-200"
              >
                {formError}
              </div>
            )}

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="mbProjectTitle"
                  className="mb-1.5 block text-xs font-bold text-[#E0C58F]"
                >
                  {copy.moodBoard.projectTitleLabel}
                </label>
                <input
                  id="mbProjectTitle"
                  type="text"
                  value={draft.title}
                  onChange={(e) =>
                    setDraft((prev) => (prev ? { ...prev, title: e.target.value } : prev))
                  }
                  placeholder={copy.moodBoard.projectTitlePlaceholder}
                  className="h-10 w-full rounded-xl border border-white/15 bg-[#16222E] px-3.5 text-sm text-white placeholder-slate-400 outline-none focus:border-[#C7A66B]"
                />
              </div>

              <div>
                <label
                  htmlFor="mbClientName"
                  className="mb-1.5 block text-xs font-bold text-slate-300"
                >
                  {copy.moodBoard.clientNameLabel}
                </label>
                <input
                  id="mbClientName"
                  type="text"
                  value={draft.clientName}
                  onChange={(e) =>
                    setDraft((prev) =>
                      prev ? { ...prev, clientName: e.target.value } : prev
                    )
                  }
                  placeholder={copy.moodBoard.clientNamePlaceholder}
                  className="h-10 w-full rounded-xl border border-white/15 bg-[#16222E] px-3.5 text-sm text-white placeholder-slate-400 outline-none focus:border-[#C7A66B]"
                />
              </div>

              <div>
                <label
                  htmlFor="mbSpaceType"
                  className="mb-1.5 block text-xs font-bold text-slate-300"
                >
                  {copy.moodBoard.spaceTypeLabel}
                </label>
                <select
                  id="mbSpaceType"
                  value={draft.spaceType}
                  onChange={(e) =>
                    setDraft((prev) =>
                      prev
                        ? { ...prev, spaceType: e.target.value as PaletteCategory }
                        : prev
                    )
                  }
                  className="h-10 w-full rounded-xl border border-white/15 bg-[#16222E] px-3 text-sm text-white outline-none focus:border-[#C7A66B]"
                >
                  {SPACE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {copy.palettes.categories[cat]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Swatches Editor */}
            <div className="rounded-2xl border border-white/10 bg-[#141F2B] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#E0C58F]">
                  <Palette className="h-4 w-4" />
                  <span>
                    {copy.moodBoard.swatchesHeader} ({draft.swatches.length}/6)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) =>
                      prev
                        ? { ...prev, swatches: assignBalancedRatios(prev.swatches) }
                        : prev
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#C7A66B]/40 bg-[#C7A66B]/10 px-2.5 py-1 text-[11px] font-bold text-[#E0C58F] transition hover:bg-[#C7A66B] hover:text-[#0F171F]"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>{copy.moodBoard.rebalance}</span>
                </button>
              </div>

              <div className="space-y-2">
                {draft.swatches.map((sw, idx) => (
                  <div
                    key={`${sw.code}-${idx}`}
                    className="flex flex-wrap items-center gap-2.5 rounded-xl border border-white/10 bg-[#0F171F] p-2.5"
                  >
                    <input
                      type="color"
                      aria-label={`${sw.nameAr} HEX`}
                      value={sw.hex}
                      onChange={(e) => {
                        const nextHex = normalizeHex(e.target.value);
                        setDraft((prev) => {
                          if (!prev) return prev;
                          const copySw = [...prev.swatches];
                          copySw[idx] = { ...copySw[idx], hex: nextHex };
                          return { ...prev, swatches: copySw };
                        });
                      }}
                      className="h-9 w-9 shrink-0 cursor-pointer rounded-lg border border-white/20 bg-transparent p-0.5"
                    />

                    <div className="min-w-[120px] flex-1">
                      <div className="text-xs font-bold text-white">
                        {lang === 'ar' ? sw.nameAr : sw.nameEn}
                      </div>
                      <div className="font-mono-code text-[10px] text-[#E0C58F]">
                        {sw.code} {sw.ncs ? `· ${sw.ncs}` : ''}
                      </div>
                    </div>

                    <select
                      aria-label="Swatch role"
                      value={sw.role}
                      onChange={(e) => {
                        const nextRole = e.target.value as MoodBoardRole;
                        setDraft((prev) => {
                          if (!prev) return prev;
                          const copySw = [...prev.swatches];
                          copySw[idx] = { ...copySw[idx], role: nextRole };
                          return { ...prev, swatches: copySw };
                        });
                      }}
                      className="h-8 rounded-lg border border-white/10 bg-[#182430] px-2 text-[11px] text-slate-200 outline-none"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {copy.moodBoard.roles[r]}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={5}
                        max={85}
                        aria-label="Ratio percentage"
                        value={sw.ratioPercent}
                        onChange={(e) => {
                          const val = Math.max(5, Math.min(85, Number(e.target.value) || 5));
                          setDraft((prev) => {
                            if (!prev) return prev;
                            const copySw = [...prev.swatches];
                            copySw[idx] = { ...copySw[idx], ratioPercent: val };
                            return { ...prev, swatches: copySw };
                          });
                        }}
                        className="font-mono-code h-8 w-14 rounded-lg border border-white/10 bg-[#182430] px-2 text-center text-xs text-white outline-none"
                      />
                      <span className="text-xs text-slate-400">%</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveSwatch(idx)}
                      aria-label={`Remove ${sw.code}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-rose-400 transition hover:bg-rose-950/60"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Add Catalog Color or Custom HEX */}
              <div className="mt-3 grid gap-2 border-t border-white/10 pt-3 sm:grid-cols-2">
                <div className="flex gap-1.5">
                  <select
                    aria-label={copy.moodBoard.addFromCatalog}
                    value={selectedColorId}
                    onChange={(e) => setSelectedColorId(e.target.value)}
                    className="h-9 min-w-0 flex-1 rounded-xl border border-white/15 bg-[#182430] px-2.5 text-xs text-white outline-none"
                  >
                    {allColors.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} — {lang === 'ar' ? c.ar : c.en}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddCatalogColor}
                    className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl bg-[#C7A66B] px-3 text-xs font-bold text-[#0F171F] transition hover:bg-[#E0C58F]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{lang === 'ar' ? 'إضافة' : 'Add'}</span>
                  </button>
                </div>

                <div className="flex gap-1.5">
                  <input
                    type="color"
                    aria-label={copy.moodBoard.addCustomHex}
                    value={customHex}
                    onChange={(e) => setCustomHex(e.target.value)}
                    className="h-9 w-10 shrink-0 cursor-pointer rounded-xl border border-white/15 bg-[#182430] p-1"
                  />
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder={
                      lang === 'ar' ? 'اسم اللون الحر (اختياري)' : 'Custom name (optional)'
                    }
                    className="h-9 min-w-0 flex-1 rounded-xl border border-white/15 bg-[#182430] px-2.5 text-xs text-white placeholder-slate-400 outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomHex}
                    className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-2.5 text-xs font-semibold text-white transition hover:border-[#C7A66B]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>HEX</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Scene & Finish Options */}
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="mbSceneSelect"
                  className="mb-1.5 block text-xs font-bold text-slate-300"
                >
                  {copy.moodBoard.scenePreviewLabel}
                </label>
                <select
                  id="mbSceneSelect"
                  value={draft.sceneId || ''}
                  onChange={(e) =>
                    setDraft((prev) =>
                      prev
                        ? { ...prev, sceneId: e.target.value || undefined }
                        : prev
                    )
                  }
                  className="h-10 w-full rounded-xl border border-white/15 bg-[#16222E] px-3 text-xs text-white outline-none focus:border-[#C7A66B]"
                >
                  <option value="">{copy.moodBoard.noScene}</option>
                  {scenes.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {lang === 'ar' ? sc.name : sc.en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="mbFinishSelect"
                  className="mb-1.5 block text-xs font-bold text-slate-300"
                >
                  {copy.moodBoard.finishLabel}
                </label>
                <select
                  id="mbFinishSelect"
                  value={draft.recommendedProductId || ''}
                  onChange={(e) =>
                    setDraft((prev) =>
                      prev
                        ? { ...prev, recommendedProductId: e.target.value || undefined }
                        : prev
                    )
                  }
                  className="h-10 w-full rounded-xl border border-white/15 bg-[#16222E] px-3 text-xs text-white outline-none focus:border-[#C7A66B]"
                >
                  {products.map((prod) => (
                    <option key={prod.id} value={prod.id}>
                      {lang === 'ar' ? prod.nameAr : prod.nameEn}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="mbNotesInput"
                  className="mb-1.5 block text-xs font-bold text-slate-300"
                >
                  {copy.moodBoard.notesLabel}
                </label>
                <textarea
                  id="mbNotesInput"
                  rows={2}
                  value={draft.notes}
                  onChange={(e) =>
                    setDraft((prev) => (prev ? { ...prev, notes: e.target.value } : prev))
                  }
                  placeholder={copy.moodBoard.notesPlaceholder}
                  className="w-full rounded-xl border border-white/15 bg-[#16222E] p-3 text-xs leading-relaxed text-white placeholder-slate-400 outline-none focus:border-[#C7A66B]"
                />
              </div>
            </div>
          </div>

          {/* RIGHT: Live A4 Mood Board Sheet Preview + PDF/Save Actions */}
          <div className="flex flex-col">
            <div className="mb-2.5 flex items-center justify-between text-xs font-bold text-[#E0C58F]">
              <span>{copy.moodBoard.previewHeader}</span>
              <span className="font-mono-code text-[11px] text-slate-400">
                A4 · 210 × 297 mm
              </span>
            </div>

            {/* Live Visual Mockup of PDF Sheet */}
            <div
              data-testid="moodboard-live-preview"
              className="overflow-hidden rounded-2xl border border-[#DFD8CA] bg-[#F8F5EE] text-[#141E27] shadow-xl"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-2 border-b-2 border-[#C7A66B] bg-[#0B1016] px-4 py-3 text-white">
                <img
                  src={AL_OMDA_LOGO_DATA_URI}
                  alt="Al-Omda"
                  className="h-10 w-auto max-w-[118px] rounded-lg bg-white px-2 py-1 object-contain shadow-sm ring-1 ring-[#C7A66B]/35"
                />
                <div className="min-w-0 text-center">
                  <div className="font-en text-[9px] font-bold tracking-widest text-[#E0C58F]">
                    AL-OMDA MOOD BOARD 2027
                  </div>
                  <div className="truncate text-xs font-bold">
                    {lang === 'ar' ? settings.brandAr : settings.brandEn}
                  </div>
                </div>
                <img
                  src={JAZEERA_LOGO_DATA_URI}
                  alt="Jazeera Paints"
                  className="h-10 w-auto max-w-[98px] rounded-lg bg-white px-2 py-1 object-contain shadow-sm ring-1 ring-[#C7A66B]/35"
                />
              </div>

              <div className="space-y-3.5 p-4">
                {/* Title */}
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#94723C]">
                    {copy.palettes.categories[draft.spaceType]}
                  </span>
                  <h3 className="text-lg font-extrabold text-[#141E27]">
                    {draft.title || (lang === 'ar' ? 'لوحة مزاج مخصصة' : 'Custom Mood Board')}
                  </h3>
                  {draft.clientName && (
                    <div className="text-[11px] text-slate-600">{draft.clientName}</div>
                  )}
                </div>

                {/* Optional Room Scene Vignette */}
                {activeScene && (
                  <div className="relative aspect-[16/7] w-full overflow-hidden rounded-xl border border-black/10">
                    <img
                      src={activeScene.img}
                      alt={activeScene.en}
                      className="h-full w-full object-cover"
                    />
                    {draft.swatches[0] && (
                      <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                          backgroundColor: draft.swatches[0].hex,
                          mixBlendMode: 'multiply',
                          opacity: 0.72,
                          clipPath: `polygon(${activeScene.wallPolygon
                            .map(([x, y]) => `${x}% ${y}%`)
                            .join(', ')})`,
                        }}
                      />
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-[#0B1016]/75 px-3 py-1 text-[10px] font-semibold text-white">
                      {lang === 'ar' ? activeScene.name : activeScene.en}
                    </div>
                  </div>
                )}

                {/* 60-30-10 Proportion Strip */}
                <div className="flex h-7 overflow-hidden rounded-lg border border-black/15">
                  {draft.swatches.map((sw, idx) => (
                    <div
                      key={`${sw.hex}-${idx}`}
                      className="flex items-center justify-center text-[9px] font-bold"
                      style={{
                        width: `${(Math.max(1, sw.ratioPercent) / totalRatio) * 100}%`,
                        backgroundColor: sw.hex,
                        color: isLightColor(sw.hex) ? '#141E27' : '#FFFFFF',
                      }}
                    >
                      {sw.ratioPercent}%
                    </div>
                  ))}
                </div>

                {/* Mini Swatch Cards */}
                <div className="grid grid-cols-2 gap-2">
                  {draft.swatches.map((sw, idx) => (
                    <div
                      key={`${sw.code}-prev-${idx}`}
                      className="flex items-center gap-2 rounded-xl border border-[#DFD8CA] bg-white p-2"
                    >
                      <span
                        className="h-10 w-10 shrink-0 rounded-lg border border-black/10"
                        style={{ backgroundColor: sw.hex }}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-[11px] font-bold text-[#141E27]">
                          {lang === 'ar' ? sw.nameAr : sw.nameEn}
                        </div>
                        <div className="font-mono-code text-[10px] font-bold text-[#8F703F]">
                          {sw.code}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Mini Footer + QR badge */}
                <div className="flex items-center justify-between gap-3 rounded-xl bg-[#0B1016] px-3 py-2 text-white">
                  <div className="min-w-0 text-[10px] text-slate-300">
                    <div className="font-bold text-[#E0C58F]">
                      {activeProduct
                        ? lang === 'ar'
                          ? activeProduct.nameAr
                          : activeProduct.nameEn
                        : settings.brandAr}
                    </div>
                    <div className="font-mono-code text-[9px] text-slate-400">
                      {settings.phone1} · {settings.phone2}
                    </div>
                  </div>
                  {previewQrUrl ? (
                    <img
                      src={previewQrUrl}
                      alt="Mood Board QR"
                      className="h-10 w-10 shrink-0 rounded bg-white p-0.5"
                    />
                  ) : (
                    <QrCode className="h-8 w-8 shrink-0 text-[#C7A66B]" />
                  )}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={exporting}
                onClick={handleExportPdf}
                data-testid="export-moodboard-pdf-btn"
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#C7A66B] px-5 text-sm font-extrabold text-[#0F171F] shadow-lg transition hover:bg-[#E0C58F] disabled:opacity-60"
              >
                <FileDown className="h-4 w-4" />
                <span>
                  {exporting
                    ? copy.moodBoard.generatingPdf
                    : copy.moodBoard.exportPdfBtn}
                </span>
              </button>

              <button
                type="button"
                onClick={handleSavePalette}
                data-testid="save-custom-palette-btn"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#C7A66B]/50 bg-[#182532] px-4 text-xs font-bold text-[#F7F3EB] transition hover:border-[#E0C58F] hover:bg-[#223344]"
              >
                <BookmarkPlus className="h-4 w-4 text-[#E0C58F]" />
                <span>{copy.moodBoard.savePaletteBtn}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
