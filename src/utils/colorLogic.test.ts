import assert from 'node:assert/strict';
import test from 'node:test';
import { BASE_CATALOG, BASE_COLORS } from '../data/catalog';
import {
  blendWallPixel,
  buildWhatsappInquiryUrl,
  classifyShade,
  computeMagicWandMask,
  filterColors,
  hexToRgb,
  rgbToHex,
  suggestHarmoniousColors,
  validateCatalogImport,
} from './colorLogic';

test('Preserves all 25 reference colors and 5 collections', () => {
  assert.equal(BASE_COLORS.length, 25);
  assert.equal(BASE_CATALOG.groups.length, 5);
  assert.equal(BASE_CATALOG.scenes.length, 6);
  assert.ok(BASE_COLORS.some((c) => c.code === 'BL-0388' && c.ar === 'سيروس'));
  assert.ok(BASE_COLORS.some((c) => c.code === 'VT-0140' && c.en === 'Indigo'));
});

test('hexToRgb and rgbToHex round-trip accurately', () => {
  const rgb = hexToRgb('#C8D7DC');
  assert.deepEqual(rgb, { r: 200, g: 215, b: 220 });
  assert.equal(rgbToHex(rgb), '#C8D7DC');
});

test('filterColors filters by Arabic, English, code, group, shade, and favorites', () => {
  const favs = new Set([1, 24]);
  assert.equal(filterColors(BASE_COLORS, { query: 'سيروس' }).length, 1);
  assert.equal(filterColors(BASE_COLORS, { query: 'VT-0124' }).length, 1);
  assert.equal(filterColors(BASE_COLORS, { group: 'morning' }).length, 5);
  assert.equal(filterColors(BASE_COLORS, { onlyFav: true, favorites: favs }).length, 2);

  const darkColors = filterColors(BASE_COLORS, { shade: 'dark' });
  assert.ok(darkColors.some((c) => c.code === 'VT-0140'));
  assert.equal(classifyShade('#EAE5B1'), 'warm');
  assert.equal(classifyShade('#555457'), 'dark');
});

test('suggestHarmoniousColors returns distinct companion shades', () => {
  const target = BASE_COLORS[0]; // Cirrus
  const suggestions = suggestHarmoniousColors(target, BASE_COLORS, 4);
  assert.equal(suggestions.length, 4);
  assert.ok(suggestions.every((s) => s.id !== target.id));
});

test('blendWallPixel preserves darkness/shadow gradient across light and shadow pixels', () => {
  const pigment = hexToRgb('#B87963');
  const lit = blendWallPixel(230, 230, 230, pigment, 0.85, 'natural');
  const shadow = blendWallPixel(95, 95, 95, pigment, 0.85, 'natural');
  assert.ok(lit.r > shadow.r, 'Lit wall area should remain brighter than shadow area');
  assert.ok(lit.g > shadow.g);
  const unchanged = blendWallPixel(120, 130, 140, pigment, 0, 'natural');
  assert.deepEqual(unchanged, { r: 120, g: 130, b: 140 });
});

test('computeMagicWandMask selects connected uniform wall region and excludes dark boundary', () => {
  // 4x4 RGBA image: top 2 rows white wall, bottom 2 rows dark sofa
  const data = new Uint8ClampedArray(4 * 4 * 4);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const idx = (y * 4 + x) * 4;
      const val = y < 2 ? 220 : 40;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }
  const mask = computeMagicWandMask(data, 4, 4, 1, 0, 25);
  assert.equal(mask[0], 255); // wall pixel selected
  assert.equal(mask[7], 255); // row 1 col 3 wall pixel selected
  assert.equal(mask[8], 0); // row 2 col 0 sofa pixel excluded
  assert.equal(mask[15], 0); // row 3 col 3 sofa pixel excluded
});

test('validateCatalogImport rejects malformed data and merges valid partial V3/V5 exports', () => {
  const bad = validateCatalogImport({ foo: 'bar' }, BASE_CATALOG);
  assert.equal(bad.valid, false);

  const validLegacy = validateCatalogImport(
    { colors: BASE_COLORS, groups: BASE_CATALOG.groups },
    BASE_CATALOG
  );
  assert.equal(validLegacy.valid, true);
  assert.equal(validLegacy.catalog?.scenes.length, 6);
  assert.equal(validLegacy.catalog?.palettes.length, BASE_CATALOG.palettes.length);
});

test('buildWhatsappInquiryUrl properly encodes showroom WhatsApp message', () => {
  const url = buildWhatsappInquiryUrl('01013984594', 'أيريس VT-0124');
  assert.ok(url.startsWith('https://wa.me/01013984594?text='));
  assert.ok(url.includes('VT-0124'));
});
