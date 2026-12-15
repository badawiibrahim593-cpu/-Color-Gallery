export type Language = 'ar' | 'en';

export type ShadeCategory = 'light' | 'mid' | 'dark' | 'warm' | 'cool' | 'neutral';

export interface PaintColor {
  id: number;
  group: string;
  groupAr: string;
  groupEn: string;
  ar: string;
  en: string;
  code: string;
  ncs: string;
  hex: string;
  shade?: ShadeCategory;
  lrv?: number;
  notesAr?: string;
  notesEn?: string;
  recommendedProductIds?: string[];
  isOfficialCode?: boolean;
}

export interface ColorGroup {
  id: string;
  ar: string;
  en: string;
  desc: string;
  descEn?: string;
  img: string;
  credit?: string;
  source?: string;
}

export interface RoomScene {
  id: string;
  name: string;
  en: string;
  img: string;
  credit?: string;
  /** Normalized wall polygon vertices [x%, y%] (0-100) for accurate live wall preview & quick studio pre-mask */
  wallPolygon: Array<[number, number]>;
}

export type PaletteCategory =
  | 'modern'
  | 'calm'
  | 'luxury'
  | 'bedroom'
  | 'living'
  | 'kitchen'
  | 'exterior'
  | 'nature';

export interface InspirationPalette {
  id: string;
  name: string;
  nameEn: string;
  desc: string;
  descEn: string;
  category: PaletteCategory;
  colors: string[];
  isCustom?: boolean;
}

export type MoodBoardRole = 'primary' | 'secondary' | 'accent' | 'trim';

export interface MoodBoardSwatch {
  hex: string;
  nameAr: string;
  nameEn: string;
  code: string;
  ncs?: string;
  role: MoodBoardRole;
  ratioPercent: number;
}

export interface MoodBoardDraft {
  id?: string;
  title: string;
  clientName: string;
  spaceType: PaletteCategory;
  notes: string;
  swatches: MoodBoardSwatch[];
  sceneId?: string;
  recommendedProductId?: string;
}

export type QrPayloadMode = 'url' | 'whatsapp' | 'card';

export interface PaintProduct {
  id: string;
  nameAr: string;
  nameEn: string;
  finishAr: string;
  finishEn: string;
  idealForAr: string;
  idealForEn: string;
  featuresAr: string;
  featuresEn: string;
  coverageNoteAr: string;
  coverageNoteEn: string;
}

export interface SiteSettings {
  brandAr: string;
  brandEn: string;
  subtitleAr: string;
  subtitleEn: string;
  heroEyebrow: string;
  heroTitleAr: string;
  heroHighlightAr: string;
  heroTitleEn: string;
  heroHighlightEn: string;
  heroDescAr: string;
  heroDescEn: string;
  phone1: string;
  phone2: string;
  whatsapp: string;
  addressAr: string;
  addressEn: string;
}

export interface CatalogState {
  colors: PaintColor[];
  groups: ColorGroup[];
  scenes: RoomScene[];
  palettes: InspirationPalette[];
  products: PaintProduct[];
  settings: SiteSettings;
}

export interface CatalogSnapshot {
  id: string;
  label: string;
  createdAt: string;
  data: CatalogState;
}

export type PortfolioCategory = 'interior' | 'exterior';

export interface PortfolioProject {
  id: string;
  image: string;
  category: PortfolioCategory;
  titleAr: string;
  titleEn: string;
  locationAr: string;
  locationEn: string;
  finishAr: string;
  finishEn: string;
  summaryAr: string;
  summaryEn: string;
  paletteHexes: string[];
}
