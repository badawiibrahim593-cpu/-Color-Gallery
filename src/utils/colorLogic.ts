import {
  CatalogState,
  PaintColor,
  ShadeCategory,
} from '../types/catalog';

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface HslColor {
  h: number; // 0..360
  s: number; // 0..100
  l: number; // 0..100
}

export type BlendMode = 'natural' | 'soft' | 'matte' | 'vivid';

export function hexToRgb(hex: string): RgbColor {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return { r: 200, g: 200, b: 200 };
  }
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function rgbToHsl({ r, g, b }: RgbColor): HslColor {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  const l = (max + min) / 2;
  let s = 0;

  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }

  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToRgb({ h, s, l }: HslColor): RgbColor {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;

  if (sn === 0) {
    const v = Math.round(ln * 255);
    return { r: v, g: v, b: v };
  }

  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  const r = hue2rgb(p, q, hn / 360 + 1 / 3);
  const g = hue2rgb(p, q, hn / 360);
  const b = hue2rgb(p, q, hn / 360 - 1 / 3);

  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255),
  };
}

export function relativeLuminance({ r, g, b }: RgbColor): number {
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function isLightColor(hex: string): boolean {
  return relativeLuminance(hexToRgb(hex)) > 0.36;
}

export function classifyShade(hex: string): ShadeCategory {
  const { h, s, l } = rgbToHsl(hexToRgb(hex));
  if (l <= 40) return 'dark';
  if (l >= 76 && s <= 22) return 'light';
  if (s <= 14) return 'neutral';
  if (h >= 120 && h <= 275) return 'cool';
  if (h < 90 || h >= 300) return 'warm';
  return 'mid';
}

export interface ColorFilterOptions {
  query?: string;
  group?: string;
  shade?: ShadeCategory | 'all';
  onlyFav?: boolean;
  favorites?: Set<number>;
}

export function filterColors(
  colors: PaintColor[],
  options: ColorFilterOptions
): PaintColor[] {
  const q = (options.query || '').trim().toLowerCase();
  const group = options.group || 'all';
  const shade = options.shade || 'all';
  const onlyFav = Boolean(options.onlyFav);
  const favorites = options.favorites || new Set<number>();

  return colors.filter((c) => {
    if (group !== 'all' && c.group !== group) return false;
    if (onlyFav && !favorites.has(c.id)) return false;
    const resolvedShade = c.shade || classifyShade(c.hex);
    if (shade !== 'all' && resolvedShade !== shade) return false;
    if (!q) return true;
    const haystack = [c.ar, c.en, c.code, c.ncs, c.groupAr, c.groupEn, c.hex]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function suggestHarmoniousColors(
  target: PaintColor,
  allColors: PaintColor[],
  limit = 4
): PaintColor[] {
  const targetHsl = rgbToHsl(hexToRgb(target.hex));
  const candidates = allColors.filter((c) => c.id !== target.id);

  const scored = candidates.map((c) => {
    const hsl = rgbToHsl(hexToRgb(c.hex));
    const rawDiff = Math.abs(hsl.h - targetHsl.h);
    const hueDiff = Math.min(rawDiff, 360 - rawDiff);
    const lightDiff = Math.abs(hsl.l - targetHsl.l);

    // Reward complementary (~180deg), analogous (~25-45deg), or airy neutral partners
    const compScore = Math.max(0, 100 - Math.abs(hueDiff - 180) * 1.4);
    const analogScore = Math.max(0, 100 - Math.abs(hueDiff - 32) * 2.2);
    const neutralBonus = hsl.s <= 16 && lightDiff >= 15 ? 88 : 0;
    const contrastBonus = lightDiff >= 18 && lightDiff <= 55 ? 25 : 0;

    const score = Math.max(compScore, analogScore, neutralBonus) + contrastBonus;
    return { color: c, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((x) => x.color);
}

/**
 * Realistic lighting- and shadow-preserving paint blend math.
 * Preserves surface texture & architectural lighting gradients while transferring pigment hue/saturation/value.
 */
export function blendWallPixel(
  origR: number,
  origG: number,
  origB: number,
  targetRgb: RgbColor,
  alpha: number,
  mode: BlendMode
): RgbColor {
  if (alpha <= 0) {
    return { r: origR, g: origG, b: origB };
  }

  // Perceptual brightness (Rec.601 luminance normalized 0..1)
  const origLum = (0.299 * origR + 0.587 * origG + 0.114 * origB) / 255;
  const targetLum =
    (0.299 * targetRgb.r + 0.587 * targetRgb.g + 0.114 * targetRgb.b) / 255;

  let outR = origR;
  let outG = origG;
  let outB = origB;

  if (mode === 'natural') {
    // Shift wall albedo toward target pigment while retaining original room shadow/highlight ratio
    const shadowFactor = Math.max(0.28, Math.min(1.42, origLum / 0.72));
    const highlightLift = origLum > 0.88 ? (origLum - 0.88) * 180 : 0;
    outR = Math.min(255, targetRgb.r * shadowFactor + highlightLift);
    outG = Math.min(255, targetRgb.g * shadowFactor + highlightLift);
    outB = Math.min(255, targetRgb.b * shadowFactor + highlightLift);
  } else if (mode === 'soft') {
    const blendChannel = (o: number, t: number) => {
      const on = o / 255;
      const tn = t / 255;
      return (tn < 0.5 ? 2 * on * tn + on * on * (1 - 2 * tn) : 2 * on * (1 - tn) + Math.sqrt(on) * (2 * tn - 1)) * 255;
    };
    outR = blendChannel(origR, targetRgb.r);
    outG = blendChannel(origG, targetRgb.g);
    outB = blendChannel(origB, targetRgb.b);
  } else if (mode === 'matte') {
    const lumRatio = targetLum > 0.05 ? Math.max(0.45, Math.min(1.35, origLum / 0.75)) : 1;
    outR = Math.min(255, targetRgb.r * (0.72 + 0.28 * lumRatio));
    outG = Math.min(255, targetRgb.g * (0.72 + 0.28 * lumRatio));
    outB = Math.min(255, targetRgb.b * (0.72 + 0.28 * lumRatio));
  } else {
    // vivid
    const mulR = (origR * targetRgb.r) / 255;
    const mulG = (origG * targetRgb.g) / 255;
    const mulB = (origB * targetRgb.b) / 255;
    outR = mulR * 0.45 + targetRgb.r * 0.55;
    outG = mulG * 0.45 + targetRgb.g * 0.55;
    outB = mulB * 0.45 + targetRgb.b * 0.55;
  }

  const a = Math.max(0, Math.min(1, alpha));
  return {
    r: Math.round(origR * (1 - a) + outR * a),
    g: Math.round(origG * (1 - a) + outG * a),
    b: Math.round(origB * (1 - a) + outB * a),
  };
}

/**
 * Local Magic-Wand flood fill on RGBA ImageData returning mask alpha array (0 or 255 per pixel).
 */
export function computeMagicWandMask(
  imageData: Uint8ClampedArray,
  width: number,
  height: number,
  startX: number,
  startY: number,
  tolerance = 28
): Uint8Array {
  const result = new Uint8Array(width * height);
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  if (sx < 0 || sy < 0 || sx >= width || sy >= height) return result;

  const startIdx = (sy * width + sx) * 4;
  const sr = imageData[startIdx];
  const sg = imageData[startIdx + 1];
  const sb = imageData[startIdx + 2];
  const maxDistSq = tolerance * tolerance * 3;

  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;

  const startPos = sy * width + sx;
  queue[tail++] = startPos;
  visited[startPos] = 1;

  while (head < tail) {
    const pos = queue[head++];
    const pxIdx = pos * 4;
    const dr = imageData[pxIdx] - sr;
    const dg = imageData[pxIdx + 1] - sg;
    const db = imageData[pxIdx + 2] - sb;

    if (dr * dr + dg * dg + db * db <= maxDistSq) {
      result[pos] = 255;
      const x = pos % width;
      const y = (pos - x) / width;

      if (x > 0) {
        const left = pos - 1;
        if (!visited[left]) {
          visited[left] = 1;
          queue[tail++] = left;
        }
      }
      if (x < width - 1) {
        const right = pos + 1;
        if (!visited[right]) {
          visited[right] = 1;
          queue[tail++] = right;
        }
      }
      if (y > 0) {
        const up = pos - width;
        if (!visited[up]) {
          visited[up] = 1;
          queue[tail++] = up;
        }
      }
      if (y < height - 1) {
        const down = pos + width;
        if (!visited[down]) {
          visited[down] = 1;
          queue[tail++] = down;
        }
      }
    }
  }

  return result;
}

export function validateCatalogImport(
  raw: unknown,
  fallback: CatalogState
): { valid: boolean; catalog?: CatalogState; error?: string } {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Invalid JSON object' };
  }
  const obj = raw as Partial<CatalogState>;
  if (!Array.isArray(obj.colors) || obj.colors.length === 0) {
    return { valid: false, error: 'Missing or empty colors array' };
  }
  if (!Array.isArray(obj.groups) || obj.groups.length === 0) {
    return { valid: false, error: 'Missing or empty groups array' };
  }

  const validColors = obj.colors.every(
    (c) =>
      c &&
      typeof c.id === 'number' &&
      typeof c.ar === 'string' &&
      typeof c.code === 'string' &&
      typeof c.hex === 'string'
  );
  if (!validColors) {
    return { valid: false, error: 'Invalid color entry format' };
  }

  const merged: CatalogState = {
    colors: obj.colors,
    groups: obj.groups,
    scenes: Array.isArray(obj.scenes) && obj.scenes.length > 0 ? obj.scenes : fallback.scenes,
    palettes:
      Array.isArray(obj.palettes) && obj.palettes.length > 0 ? obj.palettes : fallback.palettes,
    products:
      Array.isArray(obj.products) && obj.products.length > 0 ? obj.products : fallback.products,
    settings:
      obj.settings && typeof obj.settings === 'object'
        ? { ...fallback.settings, ...obj.settings }
        : fallback.settings,
  };

  return { valid: true, catalog: merged };
}

export function buildWhatsappInquiryUrl(whatsappNumber: string, message: string): string {
  const cleanPhone = whatsappNumber.replace(/[^\d]/g, '') || '201013984594';
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}
