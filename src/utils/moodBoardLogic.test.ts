import assert from 'node:assert/strict';
import test from 'node:test';
import { BASE_CATALOG, BASE_COLORS } from '../data/catalog';
import {
  assignBalancedRatios,
  buildColorQrPayload,
  createMoodBoardFromColors,
  createMoodBoardFromPalette,
  draftToInspirationPalette,
  findColorByQueryParam,
  normalizeHex,
  renderQrDataUrl,
  validateCustomPaletteDraft,
} from './moodBoardLogic';

test('findColorByQueryParam resolves Jazeera code case-insensitively and falls back to id', () => {
  const cirrus = findColorByQueryParam(BASE_COLORS, 'bl-0388');
  assert.equal(cirrus?.ar, 'سيروس');
  const byId = findColorByQueryParam(BASE_COLORS, '24');
  assert.equal(byId?.id, 24);
  assert.equal(findColorByQueryParam(BASE_COLORS, 'NOPE-9999'), null);
});

test('buildColorQrPayload generates deep links, WhatsApp links on file://, and offline cards', () => {
  const cirrus = BASE_COLORS[0];
  const urlPayload = buildColorQrPayload(
    cirrus,
    BASE_CATALOG.settings,
    'url',
    'ar',
    { origin: 'https://showroom.example.com', protocol: 'https:' }
  );
  assert.equal(urlPayload, 'https://showroom.example.com/?color=BL-0388');

  const offlinePayload = buildColorQrPayload(
    cirrus,
    BASE_CATALOG.settings,
    'url',
    'ar',
    { origin: 'file://', protocol: 'file:' }
  );
  assert.ok(offlinePayload.startsWith('https://wa.me/'));
  assert.ok(offlinePayload.includes('BL-0388'));

  const cardPayload = buildColorQrPayload(
    cirrus,
    BASE_CATALOG.settings,
    'card',
    'en'
  );
  assert.ok(cardPayload.includes('BL-0388'));
  assert.ok(cardPayload.includes(cirrus.ncs));
});

test('renderQrDataUrl outputs valid PNG data URI', async () => {
  const pngUrl = await renderQrDataUrl('https://showroom.example.com/?color=BL-0388', 200);
  assert.ok(pngUrl.startsWith('data:image/png;base64,'));
  assert.ok(pngUrl.length > 300);
});

test('assignBalancedRatios computes 60-30-10 architectural proportions summing to 100%', () => {
  const draft3 = createMoodBoardFromColors(BASE_COLORS.slice(0, 3), BASE_COLORS, 'ar');
  assert.deepEqual(
    draft3.swatches.map((s) => s.ratioPercent),
    [60, 30, 10]
  );

  const fourSwatches = assignBalancedRatios(
    createMoodBoardFromColors(BASE_COLORS.slice(0, 4), BASE_COLORS, 'en').swatches
  );
  const sum = fourSwatches.reduce((acc, s) => acc + s.ratioPercent, 0);
  assert.equal(sum, 100);
});

test('createMoodBoardFromPalette maps curated hexes to catalog codes and validates custom drafts', () => {
  const palette = BASE_CATALOG.palettes[0];
  const draft = createMoodBoardFromPalette(palette, BASE_COLORS, 'ar');
  assert.ok(draft.swatches.length >= 3);
  assert.equal(normalizeHex('#abc'), '#AABBCC');

  assert.equal(
    validateCustomPaletteDraft({ ...draft, title: '   ' }).reason,
    'missing_title'
  );
  assert.equal(
    validateCustomPaletteDraft({ ...draft, swatches: draft.swatches.slice(0, 1) }).reason,
    'too_few_swatches'
  );
  assert.equal(validateCustomPaletteDraft(draft).valid, true);

  const customPalette = draftToInspirationPalette(draft);
  assert.equal(customPalette.isCustom, true);
  assert.ok(customPalette.id.startsWith('custom-'));
  assert.equal(customPalette.colors.length, draft.swatches.length);
});
