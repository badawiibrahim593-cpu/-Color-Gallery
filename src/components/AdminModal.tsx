import React, { useState } from 'react';
import {
  Download,
  History,
  Info,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { t } from '../i18n/translations';
import {
  CatalogSnapshot,
  CatalogState,
  ColorGroup,
  InspirationPalette,
  Language,
  PaintColor,
  PaintProduct,
  PaletteCategory,
  RoomScene,
  ShadeCategory,
} from '../types/catalog';
import { classifyShade, validateCatalogImport } from '../utils/colorLogic';

type AdminTab =
  | 'colors'
  | 'groups'
  | 'palettes'
  | 'scenes'
  | 'products'
  | 'settings'
  | 'backup';

interface AdminModalProps {
  lang: Language;
  open: boolean;
  catalog: CatalogState;
  baseCatalog: CatalogState;
  snapshots: CatalogSnapshot[];
  onClose: () => void;
  onUpdateCatalog: (next: CatalogState, message: string) => void;
  onSaveSnapshot: (label: string) => void;
  onRestoreSnapshot: (id: string) => void;
  onRequestReset: () => void;
  onToast: (msg: string) => void;
}

export const AdminModal: React.FC<AdminModalProps> = ({
  lang,
  open,
  catalog,
  baseCatalog,
  snapshots,
  onClose,
  onUpdateCatalog,
  onSaveSnapshot,
  onRestoreSnapshot,
  onRequestReset,
  onToast,
}) => {
  const [tab, setTab] = useState<AdminTab>('colors');
  const [selectedColorId, setSelectedColorId] = useState<number>(
    catalog.colors[0]?.id || 1
  );
  const [selectedGroupId, setSelectedGroupId] = useState<string>(
    catalog.groups[0]?.id || 'morning'
  );
  const [selectedPaletteId, setSelectedPaletteId] = useState<string>(
    catalog.palettes[0]?.id || 'sand-warmth'
  );
  const [selectedSceneId, setSelectedSceneId] = useState<string>(
    catalog.scenes[0]?.id || 'bedroom'
  );
  const [selectedProductId, setSelectedProductId] = useState<string>(
    catalog.products[0]?.id || 'jazeera-green-matte'
  );

  // Editable draft states
  const activeColor =
    catalog.colors.find((c) => c.id === selectedColorId) || catalog.colors[0];
  const activeGroup =
    catalog.groups.find((g) => g.id === selectedGroupId) || catalog.groups[0];
  const activePalette =
    catalog.palettes.find((p) => p.id === selectedPaletteId) || catalog.palettes[0];
  const activeScene =
    catalog.scenes.find((s) => s.id === selectedSceneId) || catalog.scenes[0];
  const activeProduct =
    catalog.products.find((p) => p.id === selectedProductId) || catalog.products[0];

  const [snapshotName, setSnapshotName] = useState('');
  const [settingsDraft, setSettingsDraft] = useState(catalog.settings);

  if (!open) return null;
  const copy = t(lang);

  const readImageAsDataUrl = (file: File, cb: (url: string) => void) => {
    if (file.size > 3 * 1024 * 1024) {
      onToast(
        lang === 'ar'
          ? 'يرجى استخدام صورة أقل من 3 ميجابايت للتخزين المحلي.'
          : 'Please use an image under 3 MB for local storage.'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') cb(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // Color handlers
  const updateColorField = (patch: Partial<PaintColor>) => {
    if (!activeColor) return;
    const nextColors = catalog.colors.map((c) => {
      if (c.id !== activeColor.id) return c;
      const merged = { ...c, ...patch };
      if (patch.group) {
        const grp = catalog.groups.find((g) => g.id === patch.group);
        if (grp) {
          merged.groupAr = grp.ar;
          merged.groupEn = grp.en;
        }
      }
      return merged;
    });
    onUpdateCatalog(
      { ...catalog, colors: nextColors },
      lang === 'ar' ? 'تم تحديث بيانات اللون.' : 'Color updated.'
    );
  };

  const addColor = () => {
    const nextId = Math.max(0, ...catalog.colors.map((c) => c.id)) + 1;
    const grp = catalog.groups[0];
    const newColor: PaintColor = {
      id: nextId,
      group: grp?.id || 'morning',
      groupAr: grp?.ar || 'إشراقة الصباح',
      groupEn: grp?.en || 'MORNING AURA',
      ar: 'لون جديد',
      en: 'New Shade',
      code: `AL-${nextId.toString().padStart(3, '0')}`,
      ncs: 'S 1005-Y20R',
      hex: '#D8D0C2',
      shade: 'light',
      isOfficialCode: false,
    };
    onUpdateCatalog(
      { ...catalog, colors: [...catalog.colors, newColor] },
      lang === 'ar' ? 'تمت إضافة لون جديد.' : 'New color added.'
    );
    setSelectedColorId(nextId);
  };

  const deleteSelectedColor = () => {
    if (!activeColor || catalog.colors.length <= 1) {
      onToast(
        lang === 'ar'
          ? 'يجب الاحتفاظ بلون واحد على الأقل.'
          : 'At least one color must remain.'
      );
      return;
    }
    const remaining = catalog.colors.filter((c) => c.id !== activeColor.id);
    onUpdateCatalog(
      { ...catalog, colors: remaining },
      lang === 'ar' ? 'تم حذف اللون.' : 'Color deleted.'
    );
    setSelectedColorId(remaining[0].id);
  };

  // Group handlers
  const updateGroupField = (patch: Partial<ColorGroup>) => {
    if (!activeGroup) return;
    const nextGroups = catalog.groups.map((g) =>
      g.id === activeGroup.id ? { ...g, ...patch } : g
    );
    const updatedGrp = nextGroups.find((g) => g.id === activeGroup.id)!;
    const nextColors = catalog.colors.map((c) =>
      c.group === activeGroup.id
        ? { ...c, groupAr: updatedGrp.ar, groupEn: updatedGrp.en }
        : c
    );
    onUpdateCatalog(
      { ...catalog, groups: nextGroups, colors: nextColors },
      lang === 'ar' ? 'تم تحديث المجموعة.' : 'Collection updated.'
    );
  };

  // Palette handlers
  const updatePaletteField = (patch: Partial<InspirationPalette>) => {
    if (!activePalette) return;
    const next = catalog.palettes.map((p) =>
      p.id === activePalette.id ? { ...p, ...patch } : p
    );
    onUpdateCatalog(
      { ...catalog, palettes: next },
      lang === 'ar' ? 'تم تحديث البلتة.' : 'Palette updated.'
    );
  };

  const addPalette = () => {
    const id = `palette-${Date.now()}`;
    const newPal: InspirationPalette = {
      id,
      name: 'بلتة مخصصة',
      nameEn: 'Custom Palette',
      desc: 'تركيبة ألوان مضافة من لوحة الإدارة',
      descEn: 'Custom curated room palette',
      category: 'modern',
      colors: ['#E8DDD5', '#C7A66B', '#4B6B82', '#555457'],
    };
    onUpdateCatalog(
      { ...catalog, palettes: [...catalog.palettes, newPal] },
      lang === 'ar' ? 'تمت إضافة بلتة جديدة.' : 'Palette added.'
    );
    setSelectedPaletteId(id);
  };

  const deletePalette = () => {
    if (!activePalette || catalog.palettes.length <= 1) return;
    const remaining = catalog.palettes.filter((p) => p.id !== activePalette.id);
    onUpdateCatalog(
      { ...catalog, palettes: remaining },
      lang === 'ar' ? 'تم حذف البلتة.' : 'Palette deleted.'
    );
    setSelectedPaletteId(remaining[0].id);
  };

  // Scene handlers
  const updateSceneField = (patch: Partial<RoomScene>) => {
    if (!activeScene) return;
    const next = catalog.scenes.map((s) =>
      s.id === activeScene.id ? { ...s, ...patch } : s
    );
    onUpdateCatalog(
      { ...catalog, scenes: next },
      lang === 'ar' ? 'تم تحديث المشهد.' : 'Scene updated.'
    );
  };

  // Product handlers
  const updateProductField = (patch: Partial<PaintProduct>) => {
    if (!activeProduct) return;
    const next = catalog.products.map((p) =>
      p.id === activeProduct.id ? { ...p, ...patch } : p
    );
    onUpdateCatalog(
      { ...catalog, products: next },
      lang === 'ar' ? 'تم تحديث المنتج.' : 'Product updated.'
    );
  };

  // Backup Export & Import
  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(catalog, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'al-omda-catalog-v5-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    onToast(lang === 'ar' ? 'تم تصدير النسخة الاحتياطية بنجاح.' : 'Backup JSON exported.');
  };

  const handleImportJson = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const res = validateCatalogImport(parsed, baseCatalog);
        if (!res.valid || !res.catalog) {
          throw new Error(res.error || 'Invalid');
        }
        onUpdateCatalog(
          res.catalog,
          lang === 'ar'
            ? 'تم استيراد الكتالوج بنجاح.'
            : 'Catalog imported successfully.'
        );
      } catch {
        onToast(
          lang === 'ar'
            ? 'ملف النسخة الاحتياطية غير صالح.'
            : 'Invalid backup JSON file.'
        );
      }
    };
    reader.readAsText(file);
  };

  const tabKeys: AdminTab[] = [
    'colors',
    'groups',
    'palettes',
    'scenes',
    'products',
    'settings',
    'backup',
  ];

  return (
    <div
      className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={copy.admin.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#F6F2E9] text-[#1D2730] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#DCD4C6] bg-[#EFE9DC] px-5 py-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#16212A] sm:text-xl">
              {copy.admin.title}
            </h2>
            <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-600">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#926F3B]" />
              <span>{copy.admin.localDisclaimer}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.actions.close}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-[#182532] hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 overflow-y-auto md:grid-cols-[210px_1fr]">
          {/* Sidebar Tabs */}
          <div className="flex flex-wrap gap-1.5 border-b border-[#DCD4C6] bg-[#FAF8F2] p-3 md:flex-col md:border-b-0 md:border-e">
            {tabKeys.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`rounded-xl px-3.5 py-2.5 text-start text-xs font-bold transition ${
                  tab === k
                    ? 'bg-[#172633] text-[#E9D5AD]'
                    : 'border border-[#E4DDD1] bg-white text-slate-700 hover:border-[#C7A66B]'
                }`}
              >
                {copy.admin.tabs[k]}
              </button>
            ))}
          </div>

          {/* Tab Panel */}
          <div className="p-4 sm:p-6">
            {tab === 'colors' && activeColor && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-extrabold">
                    {lang === 'ar' ? 'إدارة الألوان والأكواد' : 'Manage Colors & Codes'}
                  </h3>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={addColor}
                      className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#172633] px-3 text-xs font-bold text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{lang === 'ar' ? 'إضافة لون' : 'Add Color'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={deleteSelectedColor}
                      className="inline-flex h-9 items-center gap-1 rounded-xl border border-rose-300 bg-rose-50 px-3 text-xs font-bold text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{lang === 'ar' ? 'حذف' : 'Delete'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-bold">
                    <span className="mb-1 block">{lang === 'ar' ? 'اختر اللون' : 'Select Color'}</span>
                    <select
                      value={activeColor.id}
                      onChange={(e) => setSelectedColorId(Number(e.target.value))}
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    >
                      {catalog.colors.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.ar} — {c.code}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs font-bold">
                    <span className="mb-1 block">{lang === 'ar' ? 'المجموعة' : 'Collection'}</span>
                    <select
                      value={activeColor.group}
                      onChange={(e) => updateColorField({ group: e.target.value })}
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    >
                      {catalog.groups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.ar} ({g.en})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs font-bold">
                    <span className="mb-1 block">{lang === 'ar' ? 'الاسم بالعربية' : 'Arabic Name'}</span>
                    <input
                      value={activeColor.ar}
                      onChange={(e) => updateColorField({ ar: e.target.value })}
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    />
                  </label>

                  <label className="text-xs font-bold">
                    <span className="mb-1 block">{lang === 'ar' ? 'الاسم بالإنجليزية' : 'English Name'}</span>
                    <input
                      dir="ltr"
                      value={activeColor.en}
                      onChange={(e) => updateColorField({ en: e.target.value })}
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    />
                  </label>

                  <label className="text-xs font-bold">
                    <span className="mb-1 block">{lang === 'ar' ? 'كود الجزيرة' : 'Jazeera Code'}</span>
                    <input
                      dir="ltr"
                      value={activeColor.code}
                      onChange={(e) => updateColorField({ code: e.target.value })}
                      className="font-mono-code h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    />
                  </label>

                  <label className="text-xs font-bold">
                    <span className="mb-1 block">{lang === 'ar' ? 'مرجع NCS' : 'NCS Ref'}</span>
                    <input
                      dir="ltr"
                      value={activeColor.ncs}
                      onChange={(e) => updateColorField({ ncs: e.target.value })}
                      className="font-mono-code h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    />
                  </label>

                  <label className="text-xs font-bold">
                    <span className="mb-1 block">{lang === 'ar' ? 'لون الشاشة HEX' : 'Screen HEX'}</span>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={activeColor.hex}
                        onChange={(e) =>
                          updateColorField({
                            hex: e.target.value.toUpperCase(),
                            shade: classifyShade(e.target.value),
                          })
                        }
                        className="h-10 w-14 cursor-pointer rounded-xl border border-[#D4CCC0] bg-white p-1"
                      />
                      <input
                        dir="ltr"
                        value={activeColor.hex}
                        onChange={(e) => updateColorField({ hex: e.target.value.toUpperCase() })}
                        className="font-mono-code h-10 flex-1 rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                      />
                    </div>
                  </label>

                  <label className="text-xs font-bold">
                    <span className="mb-1 block">{lang === 'ar' ? 'تصنيف الدرجة' : 'Shade Category'}</span>
                    <select
                      value={activeColor.shade || classifyShade(activeColor.hex)}
                      onChange={(e) =>
                        updateColorField({ shade: e.target.value as ShadeCategory })
                      }
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    >
                      {(['light', 'mid', 'dark', 'warm', 'cool', 'neutral'] as ShadeCategory[]).map(
                        (s) => (
                          <option key={s} value={s}>
                            {copy.shades[s]}
                          </option>
                        )
                      )}
                    </select>
                  </label>
                </div>

                {/* Quick clickable color list */}
                <div className="max-h-52 overflow-y-auto rounded-xl border border-[#DFD8CA] bg-white">
                  {catalog.colors.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedColorId(c.id)}
                      className={`flex w-full items-center gap-3 border-b border-[#EFEAE0] px-3 py-2 text-start text-xs last:border-0 ${
                        c.id === activeColor.id ? 'bg-[#F4ECE0]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className="h-5 w-5 rounded border border-black/15"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span className="flex-1 font-bold">{c.ar}</span>
                      <span className="font-mono-code text-slate-500">{c.code}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === 'groups' && activeGroup && (
              <div className="space-y-4">
                <h3 className="text-base font-extrabold">
                  {lang === 'ar' ? 'إدارة المجموعات وصور الديكور' : 'Manage Collections & Covers'}
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-bold sm:col-span-2">
                    <span className="mb-1 block">{lang === 'ar' ? 'المجموعة' : 'Collection'}</span>
                    <select
                      value={activeGroup.id}
                      onChange={(e) => setSelectedGroupId(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    >
                      {catalog.groups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.ar} — {g.en}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs font-bold">
                    <span className="mb-1 block">{lang === 'ar' ? 'الاسم بالعربية' : 'Arabic Title'}</span>
                    <input
                      value={activeGroup.ar}
                      onChange={(e) => updateGroupField({ ar: e.target.value })}
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    />
                  </label>

                  <label className="text-xs font-bold">
                    <span className="mb-1 block">{lang === 'ar' ? 'الاسم بالإنجليزية' : 'English Title'}</span>
                    <input
                      dir="ltr"
                      value={activeGroup.en}
                      onChange={(e) => updateGroupField({ en: e.target.value })}
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    />
                  </label>

                  <label className="text-xs font-bold sm:col-span-2">
                    <span className="mb-1 block">{lang === 'ar' ? 'الوصف' : 'Description'}</span>
                    <input
                      value={activeGroup.desc}
                      onChange={(e) => updateGroupField({ desc: e.target.value })}
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    />
                  </label>

                  <label className="text-xs font-bold sm:col-span-2">
                    <span className="mb-1 block">{lang === 'ar' ? 'رابط صورة الديكور أو رفع صورة' : 'Decor Image URL or Upload'}</span>
                    <input
                      dir="ltr"
                      value={activeGroup.img}
                      onChange={(e) => updateGroupField({ img: e.target.value })}
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    />
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) readImageAsDataUrl(f, (url) => updateGroupField({ img: url }));
                      }}
                      className="mt-2 block text-xs"
                    />
                  </label>
                </div>
              </div>
            )}

            {tab === 'palettes' && activePalette && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-extrabold">
                    {lang === 'ar' ? 'إدارة البلتات الإلهامية' : 'Manage Inspiration Palettes'}
                  </h3>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={addPalette}
                      className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#172633] px-3 text-xs font-bold text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{lang === 'ar' ? 'إضافة بلتة' : 'Add Palette'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={deletePalette}
                      className="inline-flex h-9 items-center gap-1 rounded-xl border border-rose-300 bg-rose-50 px-3 text-xs font-bold text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{lang === 'ar' ? 'حذف' : 'Delete'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-bold">
                    <span className="mb-1 block">{lang === 'ar' ? 'اختر البلتة' : 'Select Palette'}</span>
                    <select
                      value={activePalette.id}
                      onChange={(e) => setSelectedPaletteId(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    >
                      {catalog.palettes.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs font-bold">
                    <span className="mb-1 block">{lang === 'ar' ? 'التصنيف' : 'Category'}</span>
                    <select
                      value={activePalette.category}
                      onChange={(e) =>
                        updatePaletteField({
                          category: e.target.value as PaletteCategory,
                        })
                      }
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    >
                      {(Object.keys(copy.palettes.categories) as PaletteCategory[]).map((cat) => (
                        <option key={cat} value={cat}>
                          {copy.palettes.categories[cat]}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs font-bold">
                    <span className="mb-1 block">{lang === 'ar' ? 'الاسم بالعربية' : 'Arabic Name'}</span>
                    <input
                      value={activePalette.name}
                      onChange={(e) => updatePaletteField({ name: e.target.value })}
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    />
                  </label>

                  <label className="text-xs font-bold">
                    <span className="mb-1 block">{lang === 'ar' ? 'الاسم بالإنجليزية' : 'English Name'}</span>
                    <input
                      dir="ltr"
                      value={activePalette.nameEn}
                      onChange={(e) => updatePaletteField({ nameEn: e.target.value })}
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    />
                  </label>

                  <label className="text-xs font-bold sm:col-span-2">
                    <span className="mb-1 block">
                      {lang === 'ar'
                        ? 'ألوان البلتة (أكواد HEX مفصولة بفاصلة ، 3-6 ألوان)'
                        : 'Palette HEX Colors (comma-separated, 3-6 colors)'}
                    </span>
                    <input
                      dir="ltr"
                      value={activePalette.colors.join(', ')}
                      onChange={(e) => {
                        const list = e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter((s) => /^#[0-9a-fA-F]{6}$/.test(s));
                        if (list.length >= 2) {
                          updatePaletteField({ colors: list.slice(0, 6) });
                        }
                      }}
                      className="font-mono-code h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    />
                  </label>
                </div>
              </div>
            )}

            {tab === 'scenes' && activeScene && (
              <div className="space-y-4">
                <h3 className="text-base font-extrabold">
                  {lang === 'ar' ? 'إدارة مشاهد الغرف والديكور' : 'Manage Room Decor Scenes'}
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-bold sm:col-span-2">
                    <span className="mb-1 block">{lang === 'ar' ? 'اختر المشهد' : 'Select Scene'}</span>
                    <select
                      value={activeScene.id}
                      onChange={(e) => setSelectedSceneId(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    >
                      {catalog.scenes.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.en})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs font-bold">
                    <span className="mb-1 block">{lang === 'ar' ? 'الاسم بالعربية' : 'Arabic Name'}</span>
                    <input
                      value={activeScene.name}
                      onChange={(e) => updateSceneField({ name: e.target.value })}
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    />
                  </label>

                  <label className="text-xs font-bold">
                    <span className="mb-1 block">{lang === 'ar' ? 'الاسم بالإنجليزية' : 'English Name'}</span>
                    <input
                      dir="ltr"
                      value={activeScene.en}
                      onChange={(e) => updateSceneField({ en: e.target.value })}
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    />
                  </label>

                  <label className="text-xs font-bold sm:col-span-2">
                    <span className="mb-1 block">{lang === 'ar' ? 'صورة المشهد (رابط أو رفع من جهازك)' : 'Scene Photo URL or Upload'}</span>
                    <input
                      dir="ltr"
                      value={activeScene.img}
                      onChange={(e) => updateSceneField({ img: e.target.value })}
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    />
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) readImageAsDataUrl(f, (url) => updateSceneField({ img: url }));
                      }}
                      className="mt-2 block text-xs"
                    />
                  </label>
                </div>
              </div>
            )}

            {tab === 'products' && activeProduct && (
              <div className="space-y-4">
                <h3 className="text-base font-extrabold">
                  {lang === 'ar' ? 'إدارة أنظمة دهانات الجزيرة' : 'Manage Jazeera Paint Systems'}
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-bold sm:col-span-2">
                    <span className="mb-1 block">{lang === 'ar' ? 'اختر المنتج' : 'Select Product'}</span>
                    <select
                      value={activeProduct.id}
                      onChange={(e) => setSelectedProductId(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    >
                      {catalog.products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nameAr}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs font-bold">
                    <span className="mb-1 block">{lang === 'ar' ? 'اسم المنتج (عربي)' : 'Product Name (AR)'}</span>
                    <input
                      value={activeProduct.nameAr}
                      onChange={(e) => updateProductField({ nameAr: e.target.value })}
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    />
                  </label>

                  <label className="text-xs font-bold">
                    <span className="mb-1 block">{lang === 'ar' ? 'اسم المنتج (إنجليزي)' : 'Product Name (EN)'}</span>
                    <input
                      dir="ltr"
                      value={activeProduct.nameEn}
                      onChange={(e) => updateProductField({ nameEn: e.target.value })}
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    />
                  </label>

                  <label className="text-xs font-bold sm:col-span-2">
                    <span className="mb-1 block">{lang === 'ar' ? 'المميزات والتشطيب' : 'Features & Finish'}</span>
                    <textarea
                      rows={3}
                      value={activeProduct.featuresAr}
                      onChange={(e) => updateProductField({ featuresAr: e.target.value })}
                      className="w-full rounded-xl border border-[#D4CCC0] bg-white p-3 text-xs"
                    />
                  </label>
                </div>
              </div>
            )}

            {tab === 'settings' && (
              <div className="space-y-4">
                <h3 className="text-base font-extrabold">
                  {lang === 'ar' ? 'تعديل نصوص وبيانات المعرض' : 'Edit Showroom Texts & Contact Info'}
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-bold">
                    <span className="mb-1 block">{lang === 'ar' ? 'عنوان البطل (عربي)' : 'Hero Title (AR)'}</span>
                    <input
                      value={settingsDraft.heroTitleAr}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, heroTitleAr: e.target.value })
                      }
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    />
                  </label>

                  <label className="text-xs font-bold">
                    <span className="mb-1 block">{lang === 'ar' ? 'الكلمة الذهبية (عربي)' : 'Hero Highlight (AR)'}</span>
                    <input
                      value={settingsDraft.heroHighlightAr}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, heroHighlightAr: e.target.value })
                      }
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    />
                  </label>

                  <label className="text-xs font-bold sm:col-span-2">
                    <span className="mb-1 block">{lang === 'ar' ? 'الوصف الترحيبي (عربي)' : 'Hero Subtitle (AR)'}</span>
                    <textarea
                      rows={2}
                      value={settingsDraft.heroDescAr}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, heroDescAr: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#D4CCC0] bg-white p-3 text-xs"
                    />
                  </label>

                  <label className="text-xs font-bold">
                    <span className="mb-1 block">{lang === 'ar' ? 'هاتف 1' : 'Phone 1'}</span>
                    <input
                      dir="ltr"
                      value={settingsDraft.phone1}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, phone1: e.target.value })
                      }
                      className="font-mono-code h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    />
                  </label>

                  <label className="text-xs font-bold">
                    <span className="mb-1 block">{lang === 'ar' ? 'رقم واتساب (مع كود الدولة)' : 'WhatsApp Number'}</span>
                    <input
                      dir="ltr"
                      value={settingsDraft.whatsapp}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, whatsapp: e.target.value })
                      }
                      className="font-mono-code h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    />
                  </label>

                  <label className="text-xs font-bold sm:col-span-2">
                    <span className="mb-1 block">{lang === 'ar' ? 'عنوان المعرض' : 'Showroom Address'}</span>
                    <input
                      value={settingsDraft.addressAr}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, addressAr: e.target.value })
                      }
                      className="h-10 w-full rounded-xl border border-[#D4CCC0] bg-white px-3 text-xs"
                    />
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateCatalog(
                      { ...catalog, settings: settingsDraft },
                      lang === 'ar'
                        ? 'تم حفظ نصوص وبيانات المعرض محلياً.'
                        : 'Showroom settings saved locally.'
                    )
                  }
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#B99358] px-4 text-xs font-bold text-[#151E26]"
                >
                  <Save className="h-4 w-4" />
                  <span>{lang === 'ar' ? 'حفظ التعديلات' : 'Save Texts'}</span>
                </button>
              </div>
            )}

            {tab === 'backup' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-extrabold">
                    {lang === 'ar' ? 'النسخ الاحتياطي ونقاط الاستعادة' : 'JSON Backup & Local Snapshots'}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {lang === 'ar'
                      ? 'صدّر كامل بيانات الكتالوج (الألوان، المجموعات، البلتات، المشاهد، المنتجات، والنصوص) كملف JSON أو احفظ نقطة استعادة محلية للرجوع إليها في أي وقت.'
                      : 'Export full catalog state to JSON or save/restore local snapshots anytime.'}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleExportJson}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#B99358] px-4 text-xs font-bold text-[#141E26]"
                    >
                      <Download className="h-4 w-4" />
                      <span>{lang === 'ar' ? 'تصدير JSON' : 'Export JSON'}</span>
                    </button>

                    <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-[#172633] px-4 text-xs font-bold text-white">
                      <Upload className="h-4 w-4" />
                      <span>{lang === 'ar' ? 'استيراد JSON' : 'Import JSON'}</span>
                      <input
                        type="file"
                        accept="application/json"
                        onChange={(e) => handleImportJson(e.target.files?.[0])}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={onRequestReset}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-4 text-xs font-bold text-rose-700"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>{lang === 'ar' ? 'استعادة البيانات الأصلية' : 'Reset Defaults'}</span>
                    </button>
                  </div>
                </div>

                {/* Local Snapshots Manager */}
                <div className="rounded-2xl border border-[#DFD8CA] bg-white p-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#172633]">
                    <History className="h-4 w-4 text-[#B99358]" />
                    <span>{lang === 'ar' ? 'نقاط الاستعادة المحفوظة' : 'Saved Snapshots'}</span>
                  </div>

                  <div className="mt-3 flex gap-2">
                    <input
                      value={snapshotName}
                      onChange={(e) => setSnapshotName(e.target.value)}
                      placeholder={lang === 'ar' ? 'اسم النسخة (مثال: قبل تعديل الأسعار)' : 'Snapshot label...'}
                      className="h-10 flex-1 rounded-xl border border-[#D4CCC0] px-3 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onSaveSnapshot(
                          snapshotName.trim() ||
                            (lang === 'ar'
                              ? `نسخة ${new Date().toLocaleTimeString('ar-EG')}`
                              : `Snapshot ${new Date().toLocaleTimeString()}`)
                        );
                        setSnapshotName('');
                      }}
                      className="h-10 rounded-xl bg-[#172633] px-4 text-xs font-bold text-white"
                    >
                      {lang === 'ar' ? 'حفظ نسخة' : 'Save Snapshot'}
                    </button>
                  </div>

                  {snapshots.length > 0 && (
                    <div className="mt-3 divide-y divide-[#EFEAE0]">
                      {snapshots.map((snap) => (
                        <div
                          key={snap.id}
                          className="flex items-center justify-between gap-2 py-2 text-xs"
                        >
                          <div>
                            <strong className="block">{snap.label}</strong>
                            <small className="text-slate-500">{snap.createdAt}</small>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRestoreSnapshot(snap.id)}
                            className="rounded-lg border border-[#D4CCC0] bg-[#FAF8F2] px-3 py-1.5 font-bold text-[#172633] hover:border-[#B99358]"
                          >
                            {lang === 'ar' ? 'استعادة' : 'Restore'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
