import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminModal } from './components/AdminModal';
import { ColorCatalog } from './components/ColorCatalog';
import { ColorModal } from './components/ColorModal';
import { CollectionsSection } from './components/CollectionsSection';
import { CompareSection } from './components/CompareSection';
import { ConfirmDialog } from './components/ConfirmDialog';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { MoodBoardModal } from './components/MoodBoardModal';
import { PalettesSection } from './components/PalettesSection';
import { PortfolioSection } from './components/PortfolioSection';
import { ProductsSection } from './components/ProductsSection';
import { RoomScenesVisualizer } from './components/RoomScenesVisualizer';
import { SmartWallStudio, StudioExternalLoad } from './components/SmartWallStudio';
import { BASE_CATALOG } from './data/catalog';
import { PORTFOLIO_PROJECTS } from './data/portfolio';
import {
  CatalogSnapshot,
  CatalogState,
  InspirationPalette,
  Language,
  MoodBoardDraft,
  PaintColor,
  RoomScene,
  ShadeCategory,
} from './types/catalog';
import { filterColors, validateCatalogImport } from './utils/colorLogic';
import {
  createMoodBoardFromColors,
  createMoodBoardFromPalette,
  findColorByQueryParam,
} from './utils/moodBoardLogic';

const STORAGE_KEY_V5 = 'alOmdaCatalogV5';
const STORAGE_KEY_V3 = 'alOmdaCatalogV3';
const SNAPSHOTS_KEY = 'alOmdaSnapshotsV5';
const FAVS_KEY = 'alOmdaFavColorsV5';
const PAL_FAVS_KEY = 'alOmdaFavPalettesV5';
const CUSTOM_PALETTES_KEY = 'alOmdaCustomPalettesV5';

function loadInitialCatalog(): CatalogState {
  try {
    const rawV5 = localStorage.getItem(STORAGE_KEY_V5);
    if (rawV5) {
      const check = validateCatalogImport(JSON.parse(rawV5), BASE_CATALOG);
      if (check.valid && check.catalog) return check.catalog;
    }
    // Migrate browser edits from V3 if present
    const rawV3 = localStorage.getItem(STORAGE_KEY_V3);
    if (rawV3) {
      const checkV3 = validateCatalogImport(JSON.parse(rawV3), BASE_CATALOG);
      if (checkV3.valid && checkV3.catalog) return checkV3.catalog;
    }
  } catch {
    // Fallback to BASE_CATALOG
  }
  return BASE_CATALOG;
}

export default function App() {
  const [lang, setLang] = useState<Language>('ar');
  const [catalog, setCatalog] = useState<CatalogState>(loadInitialCatalog);
  const [snapshots, setSnapshots] = useState<CatalogSnapshot[]>(() => {
    try {
      const raw = localStorage.getItem(SNAPSHOTS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [selectedShade, setSelectedShade] = useState<ShadeCategory | 'all'>('all');
  const [search, setSearch] = useState<string>('');
  const [onlyFav, setOnlyFav] = useState<boolean>(false);

  const [favorites, setFavorites] = useState<Set<number>>(() => {
    try {
      const raw = localStorage.getItem(FAVS_KEY);
      return raw ? new Set(JSON.parse(raw)) : new Set<number>();
    } catch {
      return new Set<number>();
    }
  });

  const [favoritePalettes, setFavoritePalettes] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(PAL_FAVS_KEY);
      return raw ? new Set(JSON.parse(raw)) : new Set<string>();
    } catch {
      return new Set<string>();
    }
  });

  const [customPalettes, setCustomPalettes] = useState<InspirationPalette[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_PALETTES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [modalColor, setModalColor] = useState<PaintColor | null>(() => {
    try {
      const param = new URLSearchParams(window.location.search).get('color');
      const initialCat = loadInitialCatalog();
      return findColorByQueryParam(initialCat.colors, param);
    } catch {
      return null;
    }
  });
  const [moodBoardOpen, setMoodBoardOpen] = useState(false);
  const [moodBoardDraft, setMoodBoardDraft] = useState<MoodBoardDraft | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const [activeSceneId, setActiveSceneId] = useState<string>('living');
  const [previewColor, setPreviewColor] = useState<PaintColor | null>(
    () => catalog.colors[23] || catalog.colors[0] || null
  );
  const [customPreview, setCustomPreview] = useState<{
    hex: string;
    name: string;
    subtitle: string;
  } | null>(null);
  const [roomTintOpacity, setRoomTintOpacity] = useState<number>(74);
  const [studioExternal, setStudioExternal] = useState<StudioExternalLoad | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Sync HTML lang & RTL/LTR dir
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  // Escape closes modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModalColor(null);
        setMoodBoardOpen(false);
        setAdminOpen(false);
        setResetConfirmOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const timer = window.setTimeout(() => setToastMsg(null), 2400);
    return () => window.clearTimeout(timer);
  }, [toastMsg]);

  const filteredColors = useMemo(
    () =>
      filterColors(catalog.colors, {
        query: search,
        group: selectedGroup,
        shade: selectedShade,
        onlyFav,
        favorites,
      }),
    [catalog.colors, favorites, onlyFav, search, selectedGroup, selectedShade]
  );

  const persistCatalog = (next: CatalogState, message: string) => {
    setCatalog(next);
    try {
      localStorage.setItem(STORAGE_KEY_V5, JSON.stringify(next));
    } catch {
      // ignore storage quota errors gracefully
    }
    showToast(message);
  };

  const toggleFav = (id: number) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      const added = !next.has(id);
      if (added) next.add(id);
      else next.delete(id);
      try {
        localStorage.setItem(FAVS_KEY, JSON.stringify([...next]));
      } catch {
        // ignore
      }
      showToast(
        added
          ? lang === 'ar'
            ? 'أُضيف اللون إلى المفضلة'
            : 'Added to favorites'
          : lang === 'ar'
          ? 'أُزيل اللون من المفضلة'
          : 'Removed from favorites'
      );
      return next;
    });
  };

  const toggleFavoritePalette = (id: string) => {
    setFavoritePalettes((prev) => {
      const next = new Set(prev);
      const added = !next.has(id);
      if (added) next.add(id);
      else next.delete(id);
      try {
        localStorage.setItem(PAL_FAVS_KEY, JSON.stringify([...next]));
      } catch {
        // ignore
      }
      showToast(
        added
          ? lang === 'ar'
            ? 'تم حفظ البلتة في المفضلة'
            : 'Palette saved to favorites'
          : lang === 'ar'
          ? 'تمت إزالة البلتة من المفضلة'
          : 'Palette removed from favorites'
      );
      return next;
    });
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast(lang === 'ar' ? `تم نسخ ${code}` : `Copied ${code}`);
    } catch {
      showToast(`${code}`);
    }
  };

  const handleAddCompare = (id: number) => {
    if (compareIds.includes(id)) {
      showToast(
        lang === 'ar' ? 'هذا اللون موجود بالفعل في المقارنة' : 'Already in comparison'
      );
      return;
    }
    if (compareIds.length >= 4) {
      showToast(
        lang === 'ar'
          ? 'يمكن مقارنة أربعة ألوان كحد أقصى'
          : 'Up to 4 colors can be compared'
      );
      return;
    }
    setCompareIds((prev) => [...prev, id]);
    showToast(
      lang === 'ar' ? 'تمت إضافة اللون للمقارنة' : 'Added color to comparison'
    );
  };

  const handleShareColor = async (color: PaintColor) => {
    const txt = `${color.ar} – ${color.en}\nكود دهانات الجزيرة: ${color.code}\nمرجع NCS: ${color.ncs}\nمعرض العمدة – وكيل دهانات الجزيرة بنجع حمادي`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${color.ar} (${color.code})`, text: txt });
        return;
      } catch {
        // user canceled or unsupported, fall back to copy
      }
    }
    handleCopyCode(txt);
  };

  const scrollToElement = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const launchInStudio = (
    scene: RoomScene | undefined,
    hex: string,
    name: string,
    code: string
  ) => {
    setStudioExternal({
      key: Date.now(),
      scene,
      hex,
      name,
      code,
    });
    setModalColor(null);
    scrollToElement('smartWallStudio');
  };

  const handleSaveSnapshot = (label: string) => {
    const snap: CatalogSnapshot = {
      id: `snap-${Date.now()}`,
      label,
      createdAt: new Date().toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US'),
      data: JSON.parse(JSON.stringify(catalog)),
    };
    const next = [snap, ...snapshots].slice(0, 8);
    setSnapshots(next);
    try {
      localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    showToast(lang === 'ar' ? 'تم حفظ نقطة الاستعادة.' : 'Snapshot saved.');
  };

  const handleRestoreSnapshot = (id: string) => {
    const found = snapshots.find((s) => s.id === id);
    if (!found) return;
    persistCatalog(
      found.data,
      lang === 'ar' ? `تمت استعادة "${found.label}"` : `Restored "${found.label}"`
    );
  };

  const handleResetDefaults = () => {
    setResetConfirmOpen(false);
    localStorage.removeItem(STORAGE_KEY_V5);
    localStorage.removeItem(STORAGE_KEY_V3);
    setCatalog(BASE_CATALOG);
    showToast(
      lang === 'ar' ? 'تمت استعادة البيانات الأصلية.' : 'Factory defaults restored.'
    );
  };

  const handleSaveCustomPalette = (palette: InspirationPalette) => {
    setCustomPalettes((prev) => {
      const existsIdx = prev.findIndex((p) => p.id === palette.id);
      const next =
        existsIdx >= 0
          ? prev.map((p, idx) => (idx === existsIdx ? palette : p))
          : [palette, ...prev];
      try {
        localStorage.setItem(CUSTOM_PALETTES_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
    showToast(
      lang === 'ar'
        ? `تم حفظ البلتة المخصصة "${palette.name}"`
        : `Saved custom palette "${palette.nameEn}"`
    );
  };

  const handleDeleteCustomPalette = (id: string) => {
    setCustomPalettes((prev) => {
      const next = prev.filter((p) => p.id !== id);
      try {
        localStorage.setItem(CUSTOM_PALETTES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    showToast(lang === 'ar' ? 'تم حذف البلتة المخصصة' : 'Custom palette deleted');
  };

  const heroScene =
    catalog.scenes.find((s) => s.id === 'living') || catalog.scenes[0];

  return (
    <div className="min-h-screen bg-[#0B1016] text-[#F7F3EB]">
      <Header
        lang={lang}
        settings={catalog.settings}
        onToggleLang={() => {
          const next = lang === 'ar' ? 'en' : 'ar';
          setLang(next);
          showToast(
            next === 'en'
              ? 'English interface enabled (LTR)'
              : 'تم تفعيل الواجهة العربية (RTL)'
          );
        }}
        onOpenAdmin={() => setAdminOpen(true)}
      />

      <main>
        <Hero
          lang={lang}
          settings={catalog.settings}
          groupsCount={catalog.groups.length}
          colorsCount={catalog.colors.length}
          scenesCount={catalog.scenes.length}
          heroSceneImg={heroScene?.img || ''}
          featuredColors={[
            catalog.colors[23],
            catalog.colors[12],
            catalog.colors[13],
            catalog.colors[7],
            catalog.colors[10],
            catalog.colors[3],
          ].filter((c): c is PaintColor => Boolean(c))}
          onTryStudioWithColor={(c) =>
            launchInStudio(
              heroScene,
              c.hex,
              lang === 'ar' ? c.ar : c.en,
              c.code
            )
          }
        />

        <CollectionsSection
          lang={lang}
          groups={catalog.groups}
          colors={catalog.colors}
          selectedGroup={selectedGroup}
          onSelectGroup={(groupId) => {
            setSelectedGroup(groupId);
            scrollToElement('allColors');
          }}
        />

        <ColorCatalog
          lang={lang}
          colors={filteredColors}
          groups={catalog.groups}
          search={search}
          selectedGroup={selectedGroup}
          selectedShade={selectedShade}
          onlyFav={onlyFav}
          favorites={favorites}
          onSearchChange={setSearch}
          onGroupChange={setSelectedGroup}
          onShadeChange={setSelectedShade}
          onToggleOnlyFav={() => setOnlyFav((v) => !v)}
          onToggleFav={toggleFav}
          onOpenColor={(c) => setModalColor(c)}
          onCopyCode={handleCopyCode}
          onTryInStudio={(c) => {
            const activeScene =
              catalog.scenes.find((s) => s.id === activeSceneId) ||
              catalog.scenes[0];
            launchInStudio(
              activeScene,
              c.hex,
              lang === 'ar' ? c.ar : c.en,
              c.code
            );
          }}
        />

        <RoomScenesVisualizer
          lang={lang}
          scenes={catalog.scenes}
          groups={catalog.groups}
          colors={catalog.colors}
          activeSceneId={activeSceneId}
          selectedColor={previewColor}
          customPreview={customPreview}
          tintOpacity={roomTintOpacity}
          onSelectScene={(id) => {
            setActiveSceneId(id);
            const found = catalog.scenes.find((s) => s.id === id);
            if (found) {
              showToast(
                lang === 'ar'
                  ? `تم اختيار ${found.name}`
                  : `Selected ${found.en}`
              );
            }
          }}
          onSelectColor={(c) => {
            setCustomPreview(null);
            setPreviewColor(c);
          }}
          onOpacityChange={setRoomTintOpacity}
          onOpenColorDetails={(c) => setModalColor(c)}
          onLaunchInStudio={(scene, hex, name, code) =>
            launchInStudio(scene, hex, name, code)
          }
        />

        <PalettesSection
          lang={lang}
          palettes={catalog.palettes}
          customPalettes={customPalettes}
          favoritePalettes={favoritePalettes}
          onToggleFavoritePalette={toggleFavoritePalette}
          onApplyPaletteColor={(hex, paletteName) => {
            setCustomPreview({
              hex,
              name: paletteName,
              subtitle: `${lang === 'ar' ? 'تركيبة بلتة' : 'Palette Accent'} · ${hex}`,
            });
            scrollToElement('roomStudio');
            showToast(
              lang === 'ar'
                ? `تم تطبيق لون من بلتة ${paletteName}`
                : `Applied shade from ${paletteName}`
            );
          }}
          onOpenPaletteInStudio={(hex, paletteName) => {
            const activeScene =
              catalog.scenes.find((s) => s.id === activeSceneId) ||
              catalog.scenes[0];
            launchInStudio(activeScene, hex, paletteName, hex);
          }}
          onCreateCustomMoodBoard={() => {
            const seedColors = [
              catalog.colors[23],
              catalog.colors[7],
              catalog.colors[12],
            ].filter((c): c is PaintColor => Boolean(c));
            setMoodBoardDraft(
              createMoodBoardFromColors(seedColors, catalog.colors, lang)
            );
            setMoodBoardOpen(true);
          }}
          onExportPaletteMoodBoard={(palette) => {
            setMoodBoardDraft(
              createMoodBoardFromPalette(palette, catalog.colors, lang)
            );
            setMoodBoardOpen(true);
          }}
          onDeleteCustomPalette={handleDeleteCustomPalette}
        />

        <SmartWallStudio
          lang={lang}
          groups={catalog.groups}
          colors={catalog.colors}
          scenes={catalog.scenes}
          settings={catalog.settings}
          externalLoad={studioExternal}
          onToast={showToast}
        />

        <ProductsSection
          lang={lang}
          products={catalog.products}
          settings={catalog.settings}
        />

        <PortfolioSection
          lang={lang}
          projects={PORTFOLIO_PROJECTS}
          settings={catalog.settings}
          onTryShadeInStudio={(hex, projectTitle) => {
            const activeScene =
              catalog.scenes.find((s) => s.id === activeSceneId) ||
              catalog.scenes[0];
            launchInStudio(activeScene, hex, projectTitle, hex);
          }}
        />

        <CompareSection
          lang={lang}
          colors={catalog.colors}
          compareIds={compareIds}
          settings={catalog.settings}
          onRemoveCompare={(id) =>
            setCompareIds((prev) => prev.filter((x) => x !== id))
          }
          onClearCompare={() => setCompareIds([])}
          onOpenColor={(c) => setModalColor(c)}
          onExportCompareMoodBoard={(items) => {
            setMoodBoardDraft(
              createMoodBoardFromColors(items, catalog.colors, lang)
            );
            setMoodBoardOpen(true);
          }}
        />
      </main>

      <Footer lang={lang} settings={catalog.settings} />

      <ColorModal
        lang={lang}
        color={modalColor}
        allColors={catalog.colors}
        products={catalog.products}
        settings={catalog.settings}
        compareIds={compareIds}
        onClose={() => setModalColor(null)}
        onSelectColor={(c) => setModalColor(c)}
        onCopyCode={handleCopyCode}
        onAddCompare={handleAddCompare}
        onShareColor={handleShareColor}
        onToast={showToast}
        onPreviewInRoom={(c) => {
          setCustomPreview(null);
          setPreviewColor(c);
          setModalColor(null);
          scrollToElement('roomStudio');
        }}
        onTryInStudio={(c) => {
          const activeScene =
            catalog.scenes.find((s) => s.id === activeSceneId) ||
            catalog.scenes[0];
          launchInStudio(
            activeScene,
            c.hex,
            lang === 'ar' ? c.ar : c.en,
            c.code
          );
        }}
      />

      <MoodBoardModal
        lang={lang}
        open={moodBoardOpen}
        initialDraft={moodBoardDraft}
        allColors={catalog.colors}
        scenes={catalog.scenes}
        products={catalog.products}
        settings={catalog.settings}
        onClose={() => setMoodBoardOpen(false)}
        onSaveCustomPalette={handleSaveCustomPalette}
        onToast={showToast}
      />

      <AdminModal
        lang={lang}
        open={adminOpen}
        catalog={catalog}
        baseCatalog={BASE_CATALOG}
        snapshots={snapshots}
        onClose={() => setAdminOpen(false)}
        onUpdateCatalog={persistCatalog}
        onSaveSnapshot={handleSaveSnapshot}
        onRestoreSnapshot={handleRestoreSnapshot}
        onRequestReset={() => setResetConfirmOpen(true)}
        onToast={showToast}
      />

      <ConfirmDialog
        lang={lang}
        open={resetConfirmOpen}
        title={
          lang === 'ar' ? 'استعادة البيانات الأصلية' : 'Restore Factory Defaults'
        }
        message={
          lang === 'ar'
            ? 'هل أنت متأكد من حذف جميع التعديلات المحلية على هذا المتصفح واستعادة كتالوج 2027 الأصلي؟'
            : 'Are you sure you want to clear browser edits and restore the default 2027 catalog?'
        }
        onConfirm={handleResetDefaults}
        onCancel={() => setResetConfirmOpen(false)}
      />

      {/* Live Toast */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed bottom-5 left-1/2 z-[95] -translate-x-1/2 rounded-full bg-[#F2E6D0] px-5 py-2.5 text-xs font-bold text-[#142029] shadow-xl transition-all duration-300 ${
          toastMsg
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-10 opacity-0'
        }`}
      >
        {toastMsg}
      </div>
    </div>
  );
}
