import { jsPDF } from 'jspdf';
import { AL_OMDA_LOGO_DATA_URI, JAZEERA_LOGO_DATA_URI } from '../data/logos';
import { t } from '../i18n/translations';
import {
  Language,
  MoodBoardDraft,
  PaintColor,
  PaintProduct,
  RoomScene,
  SiteSettings,
} from '../types/catalog';
import { buildWhatsappInquiryUrl, isLightColor } from './colorLogic';
import { renderQrDataUrl } from './moodBoardLogic';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function drawLogoBadge(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  boxW: number,
  boxH: number,
  radius = 14,
  pad = 10
) {
  if (!img || !img.width || !img.height) return;
  ctx.save();
  roundRect(ctx, x, y, boxW, boxH, radius);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(199, 166, 107, 0.55)';
  ctx.stroke();

  const availW = boxW - pad * 2;
  const availH = boxH - pad * 2;
  const scale = Math.min(availW / img.width, availH / img.height);
  const drawW = img.width * scale;
  const drawH = img.height * scale;
  const dx = x + (boxW - drawW) / 2;
  const dy = y + (boxH - drawH) / 2;
  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.restore();
}

/**
 * Renders a printable 900x1260 showroom QR color card PNG for in-store display & phone scanning.
 */
export async function renderQrCardPng(
  color: PaintColor,
  payload: string,
  settings: SiteSettings,
  lang: Language
): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts) {
    await document.fonts.ready;
  }

  const width = 900;
  const height = 1260;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');

  const isAr = lang === 'ar';
  const fontUi = "'Cairo', 'Plus Jakarta Sans', system-ui, sans-serif";
  const fontMono = "'IBM Plex Mono', monospace";

  // Background paper
  ctx.fillStyle = '#F7F3EB';
  ctx.fillRect(0, 0, width, height);

  // Top dark header strip
  ctx.fillStyle = '#0B1016';
  ctx.fillRect(0, 0, width, 150);
  ctx.fillStyle = '#C7A66B';
  ctx.fillRect(0, 146, width, 6);

  const [jazeeraImg, alOmdaImg, qrDataUrl] = await Promise.all([
    loadImage(JAZEERA_LOGO_DATA_URI),
    loadImage(AL_OMDA_LOGO_DATA_URI),
    renderQrDataUrl(payload, 360, '#0B1016', '#FFFFFF'),
  ]);
  const qrImg = await loadImage(qrDataUrl);

  // Logos in header with preserved aspect ratios
  drawLogoBadge(ctx, alOmdaImg, 44, 30, 178, 88, 14, 10);
  drawLogoBadge(ctx, jazeeraImg, width - 210, 30, 166, 88, 14, 10);

  ctx.textAlign = 'center';
  ctx.direction = isAr ? 'rtl' : 'ltr';
  ctx.fillStyle = '#E0C58F';
  ctx.font = `700 26px ${fontUi}`;
  ctx.fillText(isAr ? settings.brandAr : settings.brandEn, width / 2, 74);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = `500 18px ${fontUi}`;
  ctx.fillText(isAr ? settings.subtitleAr : settings.subtitleEn, width / 2, 110);

  // Color swatch showcase block
  const swatchY = 186;
  const swatchH = 380;
  ctx.save();
  roundRect(ctx, 56, swatchY, width - 112, swatchH, 28);
  ctx.fillStyle = color.hex;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(20, 30, 39, 0.14)';
  ctx.stroke();
  ctx.restore();

  const light = isLightColor(color.hex);
  ctx.fillStyle = light ? '#141E27' : '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.direction = 'ltr';
  ctx.font = `700 28px ${fontMono}`;
  ctx.fillText(`${color.code}  ·  ${color.hex}`, 92, swatchY + swatchH - 36);

  ctx.textAlign = 'right';
  ctx.direction = isAr ? 'rtl' : 'ltr';
  ctx.font = `700 22px ${fontUi}`;
  ctx.fillText(
    isAr ? `${color.groupAr} · ${color.groupEn}` : `${color.groupEn} · ${color.groupAr}`,
    width - 92,
    swatchY + swatchH - 36
  );

  // Color Title & Codes
  ctx.textAlign = 'center';
  ctx.direction = isAr ? 'rtl' : 'ltr';
  ctx.fillStyle = '#141E27';
  ctx.font = `800 54px ${fontUi}`;
  ctx.fillText(isAr ? color.ar : color.en, width / 2, 650);

  ctx.fillStyle = '#64748B';
  ctx.direction = isAr ? 'ltr' : 'rtl';
  ctx.font = `600 28px ${fontUi}`;
  ctx.fillText(isAr ? color.en : color.ar, width / 2, 696);

  // Spec Badges Row
  const specY = 735;
  const specs = [
    { label: 'JAZEERA CODE', val: color.code },
    { label: 'NCS REF', val: color.ncs },
    { label: 'HEX', val: color.hex },
  ];
  const boxW = (width - 112 - 32) / 3;
  specs.forEach((sp, i) => {
    const bx = 56 + i * (boxW + 16);
    roundRect(ctx, bx, specY, boxW, 92, 16);
    ctx.fillStyle = '#EAE3D5';
    ctx.fill();
    ctx.fillStyle = '#786239';
    ctx.textAlign = 'center';
    ctx.direction = 'ltr';
    ctx.font = `700 15px ${fontUi}`;
    ctx.fillText(sp.label, bx + boxW / 2, specY + 32);
    ctx.fillStyle = '#141E27';
    ctx.font = `700 24px ${fontMono}`;
    ctx.fillText(sp.val, bx + boxW / 2, specY + 68);
  });

  // QR Container Card
  const qrCardY = 860;
  roundRect(ctx, 56, qrCardY, width - 112, 290, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#DFD8CA';
  ctx.stroke();

  if (qrImg) {
    ctx.drawImage(qrImg, 90, qrCardY + 25, 240, 240);
  }

  ctx.textAlign = isAr ? 'right' : 'left';
  ctx.direction = isAr ? 'rtl' : 'ltr';
  const textAnchorX = isAr ? width - 92 : 364;
  const maxQrTextW = width - 112 - 280 - 40;

  ctx.fillStyle = '#94723C';
  ctx.font = `800 22px ${fontUi}`;
  ctx.fillText(
    isAr ? 'امسح الكود بكاميرا هاتفك' : 'SCAN WITH PHONE CAMERA',
    textAnchorX,
    qrCardY + 72
  );

  ctx.fillStyle = '#141E27';
  ctx.font = `700 26px ${fontUi}`;
  const hint = isAr
    ? 'لحفظ كود اللون الرسمي وتجربته في غرفتك أو الاستفسار عبر واتساب المعرض.'
    : 'Save this official 2027 color card on your phone, preview it on your room, or chat with us.';
  const lines = wrapLines(ctx, hint, maxQrTextW, 3);
  lines.forEach((line, idx) => {
    ctx.fillText(line, textAnchorX, qrCardY + 124 + idx * 38);
  });

  ctx.fillStyle = '#475569';
  ctx.font = `600 20px ${fontUi}`;
  ctx.fillText(
    `${settings.phone1}  ·  ${settings.phone2}`,
    textAnchorX,
    qrCardY + 250
  );

  // Footer address
  ctx.textAlign = 'center';
  ctx.direction = isAr ? 'rtl' : 'ltr';
  ctx.fillStyle = '#64748B';
  ctx.font = `600 18px ${fontUi}`;
  ctx.fillText(
    isAr ? settings.addressAr : settings.addressEn,
    width / 2,
    height - 44
  );

  return canvas.toDataURL('image/png');
}

/**
 * Renders a crisp 200 DPI A4 Portrait Mood Board Canvas (1654 x 2339) and wraps into a downloadable PDF.
 */
export async function exportMoodBoardPdf(options: {
  draft: MoodBoardDraft;
  lang: Language;
  settings: SiteSettings;
  scene?: RoomScene;
  product?: PaintProduct;
}): Promise<{ filename: string; sizeBytes: number }> {
  const { draft, lang, settings, scene, product } = options;
  if (typeof document !== 'undefined' && document.fonts) {
    await document.fonts.ready;
  }

  const W = 1654;
  const H = 2339;
  const PAD = 84;
  const isAr = lang === 'ar';
  const copy = t(lang);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');

  const fontUi = "'Cairo', 'Plus Jakarta Sans', system-ui, sans-serif";
  const fontMono = "'IBM Plex Mono', monospace";

  // 1. Luxury Warm Paper Background
  ctx.fillStyle = '#F8F5EE';
  ctx.fillRect(0, 0, W, H);

  // 2. Dark Architectural Header
  ctx.fillStyle = '#0B1016';
  ctx.fillRect(0, 0, W, 240);
  ctx.fillStyle = '#C7A66B';
  ctx.fillRect(0, 234, W, 8);

  // Build QR payload linking to WhatsApp quote with all mood board color codes (works both online & offline)
  const primaryColorCode = draft.swatches[0]?.code || '2027';
  const waSummaryMsg =
    lang === 'ar'
      ? `السلام عليكم معرض العمدة، أستفسر عن لوحة المزاج "${draft.title}":\n${draft.swatches
          .map((s) => `- ${s.nameAr} (${s.code}) ${s.ratioPercent}%`)
          .join('\n')}`
      : `Hello Al-Omda Showroom, Mood Board "${draft.title}":\n${draft.swatches
          .map((s) => `- ${s.nameEn} (${s.code}) ${s.ratioPercent}%`)
          .join('\n')}`;
  const qrUrl =
    typeof window !== 'undefined' &&
    (window.location.protocol === 'http:' || window.location.protocol === 'https:') &&
    primaryColorCode &&
    !primaryColorCode.startsWith('#')
      ? `${window.location.origin}/?color=${encodeURIComponent(primaryColorCode)}`
      : buildWhatsappInquiryUrl(settings.whatsapp, waSummaryMsg);

  const [jazeeraImg, alOmdaImg, sceneImg, qrDataUrl] = await Promise.all([
    loadImage(JAZEERA_LOGO_DATA_URI),
    loadImage(AL_OMDA_LOGO_DATA_URI),
    scene ? loadImage(scene.img) : Promise.resolve(null),
    renderQrDataUrl(qrUrl, 240, '#0B1016', '#FFFFFF'),
  ]);
  const qrImg = await loadImage(qrDataUrl);

  // Header Logos with preserved aspect ratios
  drawLogoBadge(ctx, alOmdaImg, PAD, 54, 240, 114, 18, 12);
  drawLogoBadge(ctx, jazeeraImg, W - PAD - 216, 54, 216, 114, 18, 12);

  ctx.textAlign = 'center';
  ctx.direction = isAr ? 'rtl' : 'ltr';
  ctx.fillStyle = '#E0C58F';
  ctx.font = `800 22px ${fontUi}`;
  ctx.fillText('AL-OMDA COLOR GALLERY 2027 · MOOD BOARD SUMMARY', W / 2, 84);

  ctx.fillStyle = '#F7F3EB';
  ctx.font = `800 38px ${fontUi}`;
  ctx.fillText(isAr ? settings.brandAr : settings.brandEn, W / 2, 136);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = `500 22px ${fontUi}`;
  ctx.fillText(isAr ? settings.subtitleAr : settings.subtitleEn, W / 2, 178);

  // 3. Project Title & Metadata Band
  let cursorY = 305;
  const anchorX = isAr ? W - PAD : PAD;
  ctx.textAlign = isAr ? 'right' : 'left';
  ctx.direction = isAr ? 'rtl' : 'ltr';

  // Category tag pill
  const catLabel = copy.palettes.categories[draft.spaceType];
  ctx.fillStyle = '#8F703F';
  ctx.font = `800 22px ${fontUi}`;
  ctx.fillText(
    isAr ? `لوحة مزاج معمارية · ${catLabel}` : `ARCHITECTURAL MOOD BOARD · ${catLabel.toUpperCase()}`,
    anchorX,
    cursorY
  );

  cursorY += 58;
  ctx.fillStyle = '#141E27';
  ctx.font = `800 50px ${fontUi}`;
  ctx.fillText(draft.title || (isAr ? 'لوحة مزاج مخصصة' : 'Custom Mood Board'), anchorX, cursorY);

  cursorY += 42;
  const dateStr = new Date().toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const metaText = [
    draft.clientName.trim()
      ? isAr
        ? `إعداد / العميل: ${draft.clientName.trim()}`
        : `Prepared for: ${draft.clientName.trim()}`
      : null,
    isAr ? `التاريخ: ${dateStr}` : `Date: ${dateStr}`,
  ]
    .filter(Boolean)
    .join('   ·   ');

  ctx.fillStyle = '#64748B';
  ctx.font = `600 24px ${fontUi}`;
  ctx.fillText(metaText, anchorX, cursorY);

  cursorY += 44;

  // 4. Architectural Vignette + 60-30-10 Proportion Bar
  const contentW = W - PAD * 2;
  const primaryHex = draft.swatches[0]?.hex || '#C7A66B';

  if (scene && sceneImg) {
    const heroH = 380;
    ctx.save();
    roundRect(ctx, PAD, cursorY, contentW, heroH, 26);
    ctx.clip();

    // Cover-draw scene image
    const imgRatio = sceneImg.width / sceneImg.height;
    const boxRatio = contentW / heroH;
    let drawW = contentW;
    let drawH = heroH;
    let dx = PAD;
    let dy = cursorY;
    if (imgRatio > boxRatio) {
      drawW = heroH * imgRatio;
      dx = PAD - (drawW - contentW) / 2;
    } else {
      drawH = contentW / imgRatio;
      dy = cursorY - (drawH - heroH) / 2;
    }
    ctx.drawImage(sceneImg, dx, dy, drawW, drawH);

    // Apply primary wall color polygon tint overlay
    if (scene.wallPolygon?.length >= 3) {
      ctx.save();
      ctx.beginPath();
      scene.wallPolygon.forEach(([px, py], idx) => {
        const vx = PAD + (px / 100) * contentW;
        const vy = cursorY + (py / 100) * heroH;
        if (idx === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      });
      ctx.closePath();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = primaryHex;
      ctx.fill();
      ctx.restore();
    }

    // Caption bar inside vignette bottom
    ctx.fillStyle = 'rgba(11, 16, 22, 0.78)';
    ctx.fillRect(PAD, cursorY + heroH - 64, contentW, 64);
    ctx.fillStyle = '#F7F3EB';
    ctx.textAlign = isAr ? 'right' : 'left';
    ctx.direction = isAr ? 'rtl' : 'ltr';
    ctx.font = `700 22px ${fontUi}`;
    ctx.fillText(
      isAr
        ? `معاينة تقريبية على مشهد: ${scene.name} (${draft.swatches[0]?.nameAr || primaryHex})`
        : `Conceptual Preview: ${scene.en} (${draft.swatches[0]?.nameEn || primaryHex})`,
      isAr ? W - PAD - 28 : PAD + 28,
      cursorY + heroH - 24
    );
    ctx.restore();

    cursorY += heroH + 34;
  }

  // 5. 60-30-10 Architectural Proportion Bar
  ctx.textAlign = isAr ? 'right' : 'left';
  ctx.direction = isAr ? 'rtl' : 'ltr';
  ctx.fillStyle = '#141E27';
  ctx.font = `800 24px ${fontUi}`;
  ctx.fillText(
    isAr
      ? 'توزيع النسب المعمارية المقترحة (60-30-10)'
      : 'ARCHITECTURAL COLOR PROPORTION (60-30-10)',
    anchorX,
    cursorY + 14
  );
  cursorY += 32;

  const totalRatio = draft.swatches.reduce((s, sw) => s + Math.max(1, sw.ratioPercent), 0);
  const barH = 74;
  ctx.save();
  roundRect(ctx, PAD, cursorY, contentW, barH, 18);
  ctx.clip();
  let barX = PAD;
  draft.swatches.forEach((sw, idx) => {
    const segW =
      idx === draft.swatches.length - 1
        ? PAD + contentW - barX
        : (Math.max(1, sw.ratioPercent) / totalRatio) * contentW;
    ctx.fillStyle = sw.hex;
    ctx.fillRect(barX, cursorY, segW + 1, barH);

    // Ratio label inside segment if wide enough
    if (segW >= 90) {
      ctx.fillStyle = isLightColor(sw.hex) ? '#141E27' : '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.direction = 'ltr';
      ctx.font = `700 20px ${fontMono}`;
      ctx.fillText(`${sw.ratioPercent}%`, barX + segW / 2, cursorY + 45);
    }
    barX += segW;
  });
  ctx.restore();
  roundRect(ctx, PAD, cursorY, contentW, barH, 18);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#D5CCBA';
  ctx.stroke();

  cursorY += barH + 40;

  // 6. Color Swatches Specification Grid (2 columns, up to 6 items)
  ctx.textAlign = isAr ? 'right' : 'left';
  ctx.direction = isAr ? 'rtl' : 'ltr';
  ctx.fillStyle = '#141E27';
  ctx.font = `800 24px ${fontUi}`;
  ctx.fillText(
    isAr ? 'مواصفات وأكواد الألوان المختارة' : 'SELECTED SHADE SPECIFICATIONS',
    anchorX,
    cursorY + 10
  );
  cursorY += 30;

  const gap = 26;
  const cardW = (contentW - gap) / 2;
  const cardH = scene && sceneImg ? 205 : 245;

  draft.swatches.slice(0, 6).forEach((sw, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = isAr ? W - PAD - cardW - col * (cardW + gap) : PAD + col * (cardW + gap);
    const cy = cursorY + row * (cardH + 22);

    // Card shell
    roundRect(ctx, cx, cy, cardW, cardH, 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#DFD8CA';
    ctx.stroke();

    // Swatch chip side
    const chipW = 195;
    const chipX = isAr ? cx + cardW - chipW - 18 : cx + 18;
    roundRect(ctx, chipX, cy + 18, chipW, cardH - 36, 16);
    ctx.fillStyle = sw.hex;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
    ctx.stroke();

    // Ratio pill on swatch
    ctx.fillStyle = isLightColor(sw.hex) ? 'rgba(20,30,39,0.85)' : 'rgba(255,255,255,0.9)';
    roundRect(ctx, chipX + 12, cy + 30, 82, 34, 10);
    ctx.fill();
    ctx.fillStyle = isLightColor(sw.hex) ? '#FFFFFF' : '#141E27';
    ctx.textAlign = 'center';
    ctx.direction = 'ltr';
    ctx.font = `700 18px ${fontMono}`;
    ctx.fillText(`${sw.ratioPercent}%`, chipX + 53, cy + 53);

    // Text spec column
    const tx = isAr ? chipX - 22 : chipX + chipW + 22;
    ctx.textAlign = isAr ? 'right' : 'left';
    ctx.direction = isAr ? 'rtl' : 'ltr';

    ctx.fillStyle = '#94723C';
    ctx.font = `700 18px ${fontUi}`;
    ctx.fillText(copy.moodBoard.roles[sw.role], tx, cy + 48);

    ctx.fillStyle = '#141E27';
    ctx.font = `800 29px ${fontUi}`;
    ctx.fillText(isAr ? sw.nameAr : sw.nameEn, tx, cy + 90);

    ctx.fillStyle = '#64748B';
    ctx.font = `600 20px ${fontUi}`;
    ctx.fillText(isAr ? sw.nameEn : sw.nameAr, tx, cy + 122);

    ctx.fillStyle = '#141E27';
    ctx.direction = 'ltr';
    ctx.font = `700 22px ${fontMono}`;
    ctx.fillText(
      sw.ncs ? `${sw.code} · ${sw.hex}` : `HEX: ${sw.hex}`,
      tx,
      cy + cardH - 44
    );

    if (sw.ncs) {
      ctx.fillStyle = '#786239';
      ctx.font = `600 18px ${fontMono}`;
      ctx.fillText(`NCS: ${sw.ncs}`, tx, cy + cardH - 18);
    }
  });

  const rowsCount = Math.ceil(Math.min(6, draft.swatches.length) / 2);
  cursorY += rowsCount * (cardH + 22) + 14;

  // 7. Recommended System & Lighting Notes Box
  const footerTop = H - 256;
  const notesAvailH = Math.max(150, footerTop - cursorY - 26);

  roundRect(ctx, PAD, cursorY, contentW, notesAvailH, 22);
  ctx.fillStyle = '#EFE9DC';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#DDD3BE';
  ctx.stroke();

  const noteAnchorX = isAr ? W - PAD - 32 : PAD + 32;
  ctx.textAlign = isAr ? 'right' : 'left';
  ctx.direction = isAr ? 'rtl' : 'ltr';

  let noteY = cursorY + 46;
  if (product) {
    ctx.fillStyle = '#8F703F';
    ctx.font = `800 20px ${fontUi}`;
    ctx.fillText(
      isAr
        ? `المنتج والتشطيب الموصى به: ${product.nameAr} (${product.finishAr})`
        : `Recommended Paint System: ${product.nameEn} (${product.finishEn})`,
      noteAnchorX,
      noteY
    );
    noteY += 42;
  }

  ctx.fillStyle = '#1E293B';
  ctx.font = `600 22px ${fontUi}`;
  const noteLines = wrapLines(
    ctx,
    draft.notes.trim() ||
      (isAr
        ? 'يُوصى بتجربة عينة فعلية من كل درجة داخل الغرفة تحت الإضاءة الصباحية والمسائية قبل الطلاء النهائي.'
        : 'We recommend testing physical paint samples in daylight and evening room lighting before final application.'),
    contentW - 64,
    3
  );
  noteLines.forEach((line, idx) => {
    ctx.fillText(line, noteAnchorX, noteY + idx * 34);
  });

  // 8. Dark Luxury Footer with Scannable QR Code & Nag Hammadi Showroom Contact
  ctx.fillStyle = '#0B1016';
  ctx.fillRect(0, footerTop, W, H - footerTop);
  ctx.fillStyle = '#C7A66B';
  ctx.fillRect(0, footerTop, W, 5);

  const qrSize = 180;
  const qrBoxX = isAr ? PAD : W - PAD - qrSize;
  const qrBoxY = footerTop + 36;
  roundRect(ctx, qrBoxX - 8, qrBoxY - 8, qrSize + 16, qrSize + 16, 16);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  if (qrImg) {
    ctx.drawImage(qrImg, qrBoxX, qrBoxY, qrSize, qrSize);
  }

  const footTextX = isAr ? W - PAD : PAD;
  ctx.textAlign = isAr ? 'right' : 'left';
  ctx.direction = isAr ? 'rtl' : 'ltr';

  ctx.fillStyle = '#E0C58F';
  ctx.font = `800 26px ${fontUi}`;
  ctx.fillText(
    isAr
      ? `${settings.brandAr} — ${settings.subtitleAr}`
      : `${settings.brandEn} — ${settings.subtitleEn}`,
    footTextX,
    footerTop + 62
  );

  ctx.fillStyle = '#E2E8F0';
  ctx.font = `600 22px ${fontUi}`;
  ctx.fillText(isAr ? settings.addressAr : settings.addressEn, footTextX, footerTop + 104);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = `700 22px ${fontMono}`;
  ctx.direction = 'ltr';
  ctx.fillText(
    `Tel: ${settings.phone1}  |  ${settings.phone2}  |  WhatsApp: ${settings.whatsapp}`,
    footTextX,
    footerTop + 144
  );

  ctx.direction = isAr ? 'rtl' : 'ltr';
  ctx.fillStyle = '#94A3B8';
  ctx.font = `500 17px ${fontUi}`;
  ctx.fillText(
    isAr
      ? 'امسح رمز QR لفتح تفاصيل اللون الأساسي بالهاتف أو إرسال طلب التوريد للمعرض · الألوان المعروضة تقريبية.'
      : 'Scan QR on mobile to view primary shade details or WhatsApp this board to the showroom · Screen colors approximate.',
    footTextX,
    footerTop + 198
  );

  // 9. Pack high-DPI JPEG into A4 Portrait PDF and trigger download
  const imgData = canvas.toDataURL('image/jpeg', 0.92);
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });
  pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');

  const safeSlug = (draft.title || 'mood-board')
    .replace(/[^\p{L}\p{N}_-]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 42);
  const filename = `al-omda-moodboard-${safeSlug || '2027'}.pdf`;

  const blob = pdf.output('blob');
  pdf.save(filename);

  return { filename, sizeBytes: blob.size };
}
