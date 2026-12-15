import React from 'react';
import { Paintbrush, Sparkles } from 'lucide-react';
import { t } from '../i18n/translations';
import {
  ColorGroup,
  Language,
  PaintColor,
  RoomScene,
} from '../types/catalog';
import { isLightColor } from '../utils/colorLogic';

interface RoomScenesVisualizerProps {
  lang: Language;
  scenes: RoomScene[];
  groups: ColorGroup[];
  colors: PaintColor[];
  activeSceneId: string;
  selectedColor: PaintColor | null;
  customPreview: { hex: string; name: string; subtitle: string } | null;
  tintOpacity: number;
  onSelectScene: (id: string) => void;
  onSelectColor: (color: PaintColor) => void;
  onOpacityChange: (val: number) => void;
  onOpenColorDetails: (color: PaintColor) => void;
  onLaunchInStudio: (scene: RoomScene, hex: string, label: string, code: string) => void;
}

export const RoomScenesVisualizer: React.FC<RoomScenesVisualizerProps> = ({
  lang,
  scenes,
  groups,
  colors,
  activeSceneId,
  selectedColor,
  customPreview,
  tintOpacity,
  onSelectScene,
  onSelectColor,
  onOpacityChange,
  onOpenColorDetails,
  onLaunchInStudio,
}) => {
  const copy = t(lang);
  const scene = scenes.find((s) => s.id === activeSceneId) || scenes[0];
  const fallbackColor = colors[23] || colors[0];
  const activeColor = selectedColor || fallbackColor;

  const displayHex = customPreview ? customPreview.hex : activeColor?.hex || '#C5BBD6';
  const displayName = customPreview
    ? customPreview.name
    : lang === 'ar'
    ? activeColor?.ar || ''
    : activeColor?.en || '';
  const displaySub = customPreview
    ? customPreview.subtitle
    : activeColor
    ? `${activeColor.code} · ${activeColor.ncs}`
    : '';

  const clipPoly =
    scene?.wallPolygon && scene.wallPolygon.length >= 3
      ? `polygon(${scene.wallPolygon.map(([x, y]) => `${x}% ${y}%`).join(', ')})`
      : 'polygon(0% 0%, 100% 0%, 100% 58%, 0% 58%)';

  const activeGroupId = activeColor?.group || groups[0]?.id || 'morning';
  const groupColors = colors.filter((c) => c.group === activeGroupId);
  const lightChip = isLightColor(displayHex);

  return (
    <section id="roomStudio" className="py-16">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="font-en text-xs font-extrabold uppercase tracking-[0.16em] text-[#E0C58F]">
              {copy.rooms.eyebrow}
            </div>
            <h2 className="mt-1.5 text-2xl font-extrabold text-[#F7F3EB] sm:text-3xl">
              {copy.rooms.title}
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">{copy.rooms.subtitle}</p>
          </div>
        </div>

        {/* 6 Scene Switcher Thumbnails */}
        <div
          id="scenePicker"
          className="mb-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6"
          aria-label={copy.rooms.title}
        >
          {scenes.map((s) => {
            const isSelected = s.id === scene?.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectScene(s.id)}
                className={`group rounded-2xl border p-2 text-center transition ${
                  isSelected
                    ? 'border-[#C7A66B] bg-[#1C2A37] ring-2 ring-[#C7A66B]/25'
                    : 'border-white/10 bg-[#141F29] hover:border-white/25'
                }`}
              >
                <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#1E2B37]">
                  <img
                    src={s.img}
                    alt={lang === 'ar' ? s.name : s.en}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <span className="mt-2 block text-xs font-bold text-[#F7F3EB]">
                  {lang === 'ar' ? s.name : s.en}
                </span>
              </button>
            );
          })}
        </div>

        {/* Main Interactive Room Stage & Controls */}
        <div className="grid items-start gap-6 rounded-3xl border border-white/10 bg-gradient-to-br from-[#172531] to-[#0F1821] p-4 sm:p-6 lg:grid-cols-[1.35fr_0.65fr]">
          <div className="relative isolate aspect-[16/10] min-h-[260px] w-full overflow-hidden rounded-2xl bg-[#22323B]">
            {scene && (
              <img
                id="roomPhoto"
                src={scene.img}
                alt={lang === 'ar' ? `${scene.name} لمعاينة ألوان الحائط` : `${scene.en} wall color preview`}
                referrerPolicy="no-referrer"
                className="absolute inset-0 z-0 h-full w-full object-cover"
              />
            )}

            {/* Tailored Wall Overlay */}
            <div
              id="wallTint"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 transition-all duration-300"
              style={{
                backgroundColor: displayHex,
                opacity: tintOpacity / 100,
                mixBlendMode: 'multiply',
                clipPath: clipPoly,
              }}
            />
            <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-black/55 via-transparent to-transparent" />

            <div className="absolute bottom-3.5 start-3.5 z-30 rounded-xl border border-white/10 bg-[#0B1016]/85 px-4 py-2.5 backdrop-blur-md">
              <div className="flex items-center gap-2.5">
                <span
                  className="h-4 w-4 rounded border border-white/40"
                  style={{ backgroundColor: displayHex }}
                />
                <b id="previewName" className="text-sm text-white">
                  {displayName}
                </b>
              </div>
              <small id="previewCode" className="font-mono-code mt-0.5 block text-[11px] text-slate-300">
                {displaySub}
              </small>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4">
            <div className="space-y-3.5">
              <h3 className="text-lg font-bold text-[#F7F3EB]">
                {copy.rooms.controlsTitle}
              </h3>
              <p className="text-xs leading-relaxed text-slate-400">
                {copy.rooms.controlsNote}
              </p>

              <label className="block text-xs font-semibold text-slate-300">
                <span className="mb-1.5 block">{copy.rooms.groupLabel}</span>
                <select
                  id="previewGroup"
                  value={activeGroupId}
                  onChange={(e) => {
                    const firstInGroup = colors.find((c) => c.group === e.target.value);
                    if (firstInGroup) onSelectColor(firstInGroup);
                  }}
                  className="h-11 w-full rounded-xl border border-white/10 bg-[#1B2A37] px-3 text-sm text-white outline-none focus:border-[#C7A66B]"
                >
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {lang === 'ar' ? g.ar : g.en}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-semibold text-slate-300">
                <span className="mb-1.5 block">{copy.rooms.colorLabel}</span>
                <select
                  id="previewColor"
                  value={activeColor?.id || ''}
                  onChange={(e) => {
                    const found = colors.find((c) => c.id === Number(e.target.value));
                    if (found) onSelectColor(found);
                  }}
                  className="h-11 w-full rounded-xl border border-white/10 bg-[#1B2A37] px-3 text-sm text-white outline-none focus:border-[#C7A66B]"
                >
                  {groupColors.map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'ar' ? `${c.ar} — ${c.code}` : `${c.en} — ${c.code}`}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-semibold text-slate-300">
                <div className="mb-1 flex items-center justify-between">
                  <span>{copy.rooms.opacityLabel}</span>
                  <span className="font-mono-code text-[#E0C58F]">{tintOpacity}%</span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={95}
                  value={tintOpacity}
                  onChange={(e) => onOpacityChange(Number(e.target.value))}
                  className="w-full accent-[#C7A66B]"
                />
              </label>

              <div
                id="pickedColor"
                className={`flex h-16 items-center justify-between rounded-2xl border border-white/15 px-4 font-bold transition-colors ${
                  lightChip ? 'text-[#151F27]' : 'text-white'
                }`}
                style={{ backgroundColor: displayHex }}
              >
                <span id="pickedLabel" className="text-sm">
                  {displayName}
                </span>
                <span id="pickedHex" className="font-mono-code text-xs">
                  {displayHex}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {groupColors.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onSelectColor(c)}
                    title={lang === 'ar' ? c.ar : c.en}
                    aria-label={lang === 'ar' ? c.ar : c.en}
                    className={`h-8 w-8 rounded-full border-2 transition hover:scale-110 ${
                      !customPreview && activeColor?.id === c.id
                        ? 'scale-110 border-[#E0C58F] ring-2 ring-[#E0C58F]/35'
                        : 'border-white/60'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>

            <div className="grid gap-2 pt-2">
              {scene && (
                <button
                  type="button"
                  onClick={() =>
                    onLaunchInStudio(
                      scene,
                      displayHex,
                      displayName,
                      customPreview ? 'PALETTE' : activeColor?.code || ''
                    )
                  }
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#C7A66B] px-4 text-xs font-bold text-[#0F171F] transition hover:bg-[#E0C58F]"
                >
                  <Paintbrush className="h-4 w-4" />
                  <span>{copy.actions.openInStudio}</span>
                </button>
              )}

              {activeColor && (
                <button
                  type="button"
                  onClick={() => onOpenColorDetails(activeColor)}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-slate-200 transition hover:border-[#C7A66B]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#E0C58F]" />
                  <span>{copy.actions.details}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <p className="mt-3 text-xs text-slate-500">{copy.rooms.sceneCredit}</p>
      </div>
    </section>
  );
};
