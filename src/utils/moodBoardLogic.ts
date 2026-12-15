import QRCode from 'qrcode';
import {
  InspirationPalette,
  Language,
  MoodBoardDraft,
  MoodBoardRole,
  MoodBoardSwatch,
  PaintColor,
  QrPayloadMode,
  SiteSettings,
} from '../types/catalog';
import { buildWhatsappInquiryUrl } from './colorLogic';

export function normalizeHex(hex: string): string {
  const clean = hex.trim().replace(/^#/, '').toUpperCase();
  if (/^[0-9A-F]{6}$/.test(clean)) return `#${clean}`;
  if (/^[0-9A-F]{3}$/.test(clean)) {
    return `#${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`;
  }
  return '#C7A66B';
}

export function isValidHex(hex: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(hex.trim());
}

/**
 * Matches ?color=CODE or ?color=ID against catalog colors (case-insensitive).
 */
export function findColorByQueryParam(
  colors: PaintColor[],
  param: string | null | undefined
): PaintColor | null {
  if (!param) return null;
  const cleaned = param.trim().toUpperCase();
  if (!cleaned) return null;

  const byCode = colors.find((c) => c.code.trim().toUpperCase() === cleaned);
  if (byCode) return byCode;

  const byId = colors.find((c) => String(c.id) === cleaned);
  return byId || null;
}

/**
 * Builds the scannable QR payload for showroom visitors.
 * - 'url': Deep link to open this exact color card on the visitor's phone (falls back to WhatsApp inquiry if opened from file://)
 * - 'whatsapp': Pre-filled WhatsApp inquiry directly to Al-Omda Showroom
 * - 'card': Offline plain-text technical specification summary
 */
export function buildColorQrPayload(
  color: PaintColor,
  settings: SiteSettings,
  mode: QrPayloadMode,
  lang: Language,
  originInfo?: { origin: string; protocol: string }
): string {
  const protocol =
    originInfo?.protocol ??
    (typeof window !== 'undefined' ? window.location.protocol : 'https:');
  const origin =
    originInfo?.origin ??
    (typeof window !== 'undefined' ? window.location.origin : 'https://alomda-paints.local');

  if (mode === 'url' && (protocol === 'http:' || protocol === 'https:')) {
    const cleanOrigin = origin.replace(/\/+$/, '');
    return `${cleanOrigin}/?color=${encodeURIComponent(color.code)}`;
  }

  if (mode === 'whatsapp' || (mode === 'url' && protocol === 'file:')) {
    const msg =
      lang === 'ar'
        ? `السلام عليكم معرض العمدة، مسحت كود اللون من المعرض:\nاللون: ${color.ar} (${color.en})\nكود الجزيرة: ${color.code}\nمرجع NCS: ${color.ncs}`
        : `Hello Al-Omda Showroom, I scanned this color in-store:\nShade: ${color.en} (${color.ar})\nJazeera Code: ${color.code}\nNCS: ${color.ncs}`;
    return buildWhatsappInquiryUrl(settings.whatsapp, msg);
  }

  return [
    `${settings.brandEn} | ${settings.brandAr}`,
    `${color.ar} — ${color.en}`,
    `Code: ${color.code}`,
    `NCS: ${color.ncs}`,
    `HEX: ${color.hex}`,
    `Tel: ${settings.phone1}`,
  ].join('\n');
}

export async function renderQrDataUrl(
  payload: string,
  width = 320,
  darkColor = '#0B1016',
  lightColor = '#FFFFFF'
): Promise<string> {
  return QRCode.toDataURL(payload, {
    width,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: darkColor,
      light: lightColor,
    },
  });
}

const DEFAULT_ROLES: MoodBoardRole[] = [
  'primary',
  'secondary',
  'accent',
  'trim',
  'accent',
  'trim',
];

const RATIO_PRESETS: Record<number, number[]> = {
  1: [100],
  2: [65, 35],
  3: [60, 30, 10],
  4: [50, 25, 15, 10],
  5: [45, 25, 15, 10, 5],
  6: [40, 25, 15, 8, 7, 5],
};

export function assignBalancedRatios(swatches: MoodBoardSwatch[]): MoodBoardSwatch[] {
  const count = swatches.length;
  if (count === 0) return [];
  const preset = RATIO_PRESETS[Math.min(6, count)] || RATIO_PRESETS[6];
  return swatches.map((s, idx) => ({
    ...s,
    role: s.role || DEFAULT_ROLES[idx] || 'accent',
    ratioPercent: preset[idx] ?? Math.max(5, Math.floor(100 / count)),
  }));
}

export function hexToSwatch(
  hex: string,
  allColors: PaintColor[],
  index: number
): MoodBoardSwatch {
  const norm = normalizeHex(hex);
  const matched = allColors.find((c) => normalizeHex(c.hex) === norm);
  return {
    hex: norm,
    nameAr: matched ? matched.ar : `درجة مخصصة ${index + 1}`,
    nameEn: matched ? matched.en : `Custom Shade ${index + 1}`,
    code: matched ? matched.code : norm,
    ncs: matched?.ncs,
    role: DEFAULT_ROLES[index] || 'accent',
    ratioPercent: 20,
  };
}

export function createMoodBoardFromPalette(
  palette: InspirationPalette,
  allColors: PaintColor[],
  lang: Language
): MoodBoardDraft {
  const rawSwatches = palette.colors
    .slice(0, 6)
    .map((hex, i) => hexToSwatch(hex, allColors, i));

  return {
    id: palette.id,
    title: lang === 'ar' ? palette.name : palette.nameEn,
    clientName: '',
    spaceType: palette.category,
    notes: lang === 'ar' ? palette.desc : palette.descEn,
    swatches: assignBalancedRatios(rawSwatches),
    sceneId:
      palette.category === 'bedroom'
        ? 'bedroom'
        : palette.category === 'kitchen'
        ? 'kitchen'
        : palette.category === 'exterior'
        ? 'exterior'
        : 'living',
    recommendedProductId:
      palette.category === 'exterior'
        ? 'jazeera-ext'
        : palette.category === 'luxury'
        ? 'jazeera-velvet'
        : 'jazeera-silk',
  };
}

export function createMoodBoardFromColors(
  colors: PaintColor[],
  allColors: PaintColor[],
  lang: Language
): MoodBoardDraft {
  const chosen = colors.length > 0 ? colors.slice(0, 6) : allColors.slice(0, 3);
  const swatches: MoodBoardSwatch[] = chosen.map((c, idx) => ({
    hex: normalizeHex(c.hex),
    nameAr: c.ar,
    nameEn: c.en,
    code: c.code,
    ncs: c.ncs,
    role: DEFAULT_ROLES[idx] || 'accent',
    ratioPercent: 25,
  }));

  return {
    title:
      lang === 'ar' ? 'لوحة مزاج مخصصة — معرض العمدة' : 'Custom Mood Board — Al-Omda',
    clientName: '',
    spaceType: 'living',
    notes:
      lang === 'ar'
        ? 'تنسيق مختار من مكتبة ألوان 2027 لإضاءة طبيعية متوازنة مع خامات ديكورية دافئة.'
        : 'Curated 2027 palette pairing balanced for natural daylight and architectural textures.',
    swatches: assignBalancedRatios(swatches),
    sceneId: 'living',
    recommendedProductId: 'jazeera-silk',
  };
}

export function validateCustomPaletteDraft(
  draft: MoodBoardDraft
): { valid: boolean; reason?: 'missing_title' | 'too_few_swatches' | 'invalid_hex' } {
  if (!draft.title.trim()) {
    return { valid: false, reason: 'missing_title' };
  }
  if (!Array.isArray(draft.swatches) || draft.swatches.length < 2) {
    return { valid: false, reason: 'too_few_swatches' };
  }
  if (!draft.swatches.every((s) => isValidHex(s.hex))) {
    return { valid: false, reason: 'invalid_hex' };
  }
  return { valid: true };
}

export function draftToInspirationPalette(
  draft: MoodBoardDraft,
  existingId?: string
): InspirationPalette {
  const id = existingId && existingId.startsWith('custom-')
    ? existingId
    : `custom-${Date.now()}`;
  return {
    id,
    name: draft.title.trim(),
    nameEn: draft.title.trim(),
    desc:
      draft.notes.trim() ||
      `تركيبة مخصصة من ${draft.swatches.length} ألوان (${draft.swatches
        .map((s) => s.code)
        .join(' · ')})`,
    descEn:
      draft.notes.trim() ||
      `Custom ${draft.swatches.length}-shade palette (${draft.swatches
        .map((s) => s.code)
        .join(' · ')})`,
    category: draft.spaceType,
    colors: draft.swatches.slice(0, 6).map((s) => normalizeHex(s.hex)),
    isCustom: true,
  };
}
