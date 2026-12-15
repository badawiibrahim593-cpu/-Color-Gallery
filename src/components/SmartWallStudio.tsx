import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Crop,
  Download,
  Eraser,
  Eye,
  EyeOff,
  Hand,
  Hexagon,
  MessageCircle,
  Paintbrush,
  RotateCcw,
  RotateCw,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
  Wand2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { t } from '../i18n/translations';
import {
  ColorGroup,
  Language,
  PaintColor,
  RoomScene,
  SiteSettings,
} from '../types/catalog';
import {
  BlendMode,
  blendWallPixel,
  buildWhatsappInquiryUrl,
  computeMagicWandMask,
  hexToRgb,
} from '../utils/colorLogic';

type StudioTool = 'brush' | 'poly' | 'wand' | 'pan';

export interface StudioExternalLoad {
  key: number;
  scene?: RoomScene;
  hex?: string;
  name?: string;
  code?: string;
}

interface SmartWallStudioProps {
  lang: Language;
  groups: ColorGroup[];
  colors: PaintColor[];
  scenes: RoomScene[];
  settings: SiteSettings;
  externalLoad: StudioExternalLoad | null;
  onToast: (msg: string) => void;
}

export const SmartWallStudio: React.FC<SmartWallStudioProps> = ({
  lang,
  groups,
  colors,
  scenes,
  settings,
  externalLoad,
  onToast,
}) => {
  const copy = t(lang);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const originalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rawImageRef = useRef<HTMLImageElement | null>(null);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const panStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const isDrawingRef = useRef(false);

  const [hasImage, setHasImage] = useState(false);
  const [tool, setTool] = useState<StudioTool>('brush');
  const [erasing, setErasing] = useState(false);
  const [showMask, setShowMask] = useState(true);
  const [brushSize, setBrushSize] = useState(34);
  const [wandTolerance, setWandTolerance] = useState(28);
  const [opacity, setOpacity] = useState(74);
  const [blendMode, setBlendMode] = useState<BlendMode>('natural');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [compareSplit, setCompareSplit] = useState<number>(100); // 100 = full painted, <100 = split reveal
  const [compareActive, setCompareActive] = useState(false);

  const [polygon, setPolygon] = useState<Array<{ x: number; y: number }>>([]);
  const [undoCount, setUndoCount] = useState(0);
  const [aiLoading, setAiLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState(
    lang === 'ar'
      ? 'ارفع صورة من غرفتك أو اختر مشهداً جاهزاً للبدء.'
      : 'Upload a photo of your room or load a studio scene to begin.'
  );

  const [selectedGroup, setSelectedGroup] = useState<string>(groups[0]?.id || 'morning');
  const [activeColor, setActiveColor] = useState<{
    hex: string;
    name: string;
    code: string;
  }>(() => {
    const first = colors[0];
    return first
      ? { hex: first.hex, name: first.ar, code: first.code }
      : { hex: '#C8D7DC', name: 'سيروس', code: 'BL-0388' };
  });

  const ensureAuxCanvases = useCallback((w: number, h: number) => {
    if (!maskCanvasRef.current) {
      maskCanvasRef.current = document.createElement('canvas');
    }
    if (!originalCanvasRef.current) {
      originalCanvasRef.current = document.createElement('canvas');
    }
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = w;
      canvas.height = h;
    }
    maskCanvasRef.current.width = w;
    maskCanvasRef.current.height = h;
    originalCanvasRef.current.width = w;
    originalCanvasRef.current.height = h;
  }, []);

  const renderComposite = useCallback(() => {
    const canvas = canvasRef.current;
    const mask = maskCanvasRef.current;
    const orig = originalCanvasRef.current;
    if (!canvas || !mask || !orig || !hasImage) return;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const mctx = mask.getContext('2d', { willReadFrequently: true });
    const octx = orig.getContext('2d', { willReadFrequently: true });
    if (!ctx || !mctx || !octx) return;

    const w = canvas.width;
    const h = canvas.height;
    const baseData = octx.getImageData(0, 0, w, h);
    const origCopy = new Uint8ClampedArray(baseData.data);
    // Fixed V4 bug: read alpha from MASK canvas (mctx), NOT original canvas (octx)!
    const maskPixels = mctx.getImageData(0, 0, w, h).data;
    const targetRgb = hexToRgb(activeColor.hex);
    const alphaScale = opacity / 100;

    const splitX = compareActive ? Math.round((w * compareSplit) / 100) : w;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        if (compareActive && x > splitX) {
          baseData.data[idx] = origCopy[idx];
          baseData.data[idx + 1] = origCopy[idx + 1];
          baseData.data[idx + 2] = origCopy[idx + 2];
          continue;
        }
        const maskAlpha = maskPixels[idx + 3] / 255;
        if (maskAlpha <= 0) continue;

        const out = blendWallPixel(
          origCopy[idx],
          origCopy[idx + 1],
          origCopy[idx + 2],
          targetRgb,
          maskAlpha * alphaScale,
          blendMode
        );
        baseData.data[idx] = out.r;
        baseData.data[idx + 1] = out.g;
        baseData.data[idx + 2] = out.b;
      }
    }

    ctx.putImageData(baseData, 0, 0);

    // Optional soft selection indicator tint (only visual while editing, hidden if showMask=false)
    if (showMask) {
      ctx.save();
      ctx.globalAlpha = 0.14;
      ctx.drawImage(mask, 0, 0);
      ctx.restore();
    }

    // Active polygon draft path
    if (polygon.length > 0) {
      ctx.save();
      ctx.strokeStyle = '#E0C58F';
      ctx.lineWidth = Math.max(2, w / 420);
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(polygon[0].x, polygon[0].y);
      for (let i = 1; i < polygon.length; i++) {
        ctx.lineTo(polygon[i].x, polygon[i].y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      polygon.forEach((pt) => {
        ctx.fillStyle = '#E0C58F';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, Math.max(4, w / 220), 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    // Split comparison divider line
    if (compareActive) {
      ctx.save();
      ctx.strokeStyle = '#E0C58F';
      ctx.lineWidth = Math.max(2, w / 450);
      ctx.beginPath();
      ctx.moveTo(splitX, 0);
      ctx.lineTo(splitX, h);
      ctx.stroke();
      ctx.restore();
    }
  }, [activeColor.hex, blendMode, compareActive, compareSplit, hasImage, opacity, polygon, showMask]);

  useEffect(() => {
    renderComposite();
  }, [renderComposite]);

  const pushUndoSnapshot = useCallback(() => {
    const mask = maskCanvasRef.current;
    if (!mask) return;
    const mctx = mask.getContext('2d', { willReadFrequently: true });
    if (!mctx) return;
    const snap = mctx.getImageData(0, 0, mask.width, mask.height);
    historyRef.current.push(snap);
    if (historyRef.current.length > 15) {
      historyRef.current.shift();
    }
    setUndoCount(historyRef.current.length);
  }, []);

  const loadDecodedImage = useCallback(
    (
      image: HTMLImageElement,
      presetPolygonPct?: Array<[number, number]>,
      customStatus?: string
    ) => {
      const maxDim = 1500;
      const scale = Math.min(1, maxDim / Math.max(image.width, image.height));
      const w = Math.max(100, Math.round(image.width * scale));
      const h = Math.max(100, Math.round(image.height * scale));

      rawImageRef.current = image;
      ensureAuxCanvases(w, h);

      const octx = originalCanvasRef.current?.getContext('2d', { willReadFrequently: true });
      const mctx = maskCanvasRef.current?.getContext('2d', { willReadFrequently: true });
      if (!octx || !mctx) return;

      octx.clearRect(0, 0, w, h);
      octx.drawImage(image, 0, 0, w, h);
      mctx.clearRect(0, 0, w, h);

      if (presetPolygonPct && presetPolygonPct.length >= 3) {
        mctx.save();
        mctx.fillStyle = '#ffffff';
        mctx.beginPath();
        mctx.moveTo((presetPolygonPct[0][0] / 100) * w, (presetPolygonPct[0][1] / 100) * h);
        presetPolygonPct.slice(1).forEach(([px, py]) => {
          mctx.lineTo((px / 100) * w, (py / 100) * h);
        });
        mctx.closePath();
        mctx.fill();
        mctx.restore();
      }

      historyRef.current = [];
      setUndoCount(0);
      setPolygon([]);
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setHasImage(true);
      setStatusMsg(
        customStatus ||
          (lang === 'ar'
            ? 'تم تحميل الصورة بنجاح. حدد مساحة الحائط بالفرشاة أو العصا السحرية أو المضلع.'
            : 'Image loaded. Select the wall area using Brush, Smart Wand, or Polygon.')
      );
    },
    [ensureAuxCanvases, lang]
  );

  const loadSceneIntoStudio = useCallback(
    (scene: RoomScene) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        loadDecodedImage(
          img,
          scene.wallPolygon,
          lang === 'ar'
            ? `تم تحميل مشهد "${scene.name}" مع تحديد مبدئي للحائط — يمكنك التعديل بالفرشاة أو تغيير اللون.`
            : `Loaded "${scene.en}" scene with initial wall mask — refine freely or test any color.`
        );
      };
      img.onerror = () => {
        setStatusMsg(
          lang === 'ar' ? 'تعذر تحميل صورة المشهد.' : 'Could not load scene image.'
        );
      };
      img.src = scene.img;
    },
    [lang, loadDecodedImage]
  );

  // Handle external launch from Color Catalog, Palettes, Hero, or Room Scenes
  useEffect(() => {
    if (!externalLoad) return;
    if (externalLoad.hex) {
      setActiveColor({
        hex: externalLoad.hex,
        name: externalLoad.name || externalLoad.hex,
        code: externalLoad.code || '',
      });
    }
    if (externalLoad.scene) {
      loadSceneIntoStudio(externalLoad.scene);
    }
  }, [externalLoad, loadSceneIntoStudio]);

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      setStatusMsg(
        lang === 'ar'
          ? 'نوع الملف غير مدعوم. يرجى اختيار صورة بصيغة JPG أو PNG أو WebP.'
          : 'Unsupported file type. Please choose JPG, PNG, or WebP.'
      );
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setStatusMsg(
        lang === 'ar'
          ? 'حجم الصورة يتجاوز 15 ميجابايت. اختر صورة أصغر.'
          : 'Image exceeds 15 MB limit. Please select a smaller image.'
      );
      return;
    }

    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      loadDecodedImage(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setStatusMsg(
        lang === 'ar'
          ? 'تعذر قراءة الصورة. جرّب صورة أخرى.'
          : 'Failed to decode image. Please try another photo.'
      );
    };
    img.src = url;
  };

  const rotateImage = (deg: 90 | -90) => {
    const orig = originalCanvasRef.current;
    const mask = maskCanvasRef.current;
    if (!orig || !mask || !hasImage) return;

    const w = orig.width;
    const h = orig.height;
    const tempOrig = document.createElement('canvas');
    tempOrig.width = h;
    tempOrig.height = w;
    const toctx = tempOrig.getContext('2d');
    if (!toctx) return;
    toctx.translate(h / 2, w / 2);
    toctx.rotate((deg * Math.PI) / 180);
    toctx.drawImage(orig, -w / 2, -h / 2);

    const tempMask = document.createElement('canvas');
    tempMask.width = h;
    tempMask.height = w;
    const tmctx = tempMask.getContext('2d');
    if (tmctx) {
      tmctx.translate(h / 2, w / 2);
      tmctx.rotate((deg * Math.PI) / 180);
      tmctx.drawImage(mask, -w / 2, -h / 2);
    }

    ensureAuxCanvases(h, w);
    originalCanvasRef.current?.getContext('2d')?.drawImage(tempOrig, 0, 0);
    maskCanvasRef.current?.getContext('2d')?.drawImage(tempMask, 0, 0);
    historyRef.current = [];
    setUndoCount(0);
    setPolygon([]);
    renderComposite();
  };

  const cropCenter43 = () => {
    const orig = originalCanvasRef.current;
    const mask = maskCanvasRef.current;
    if (!orig || !mask || !hasImage) return;

    const w = orig.width;
    const h = orig.height;
    const targetRatio = 4 / 3;
    let cw = w;
    let ch = Math.round(w / targetRatio);
    if (ch > h) {
      ch = h;
      cw = Math.round(h * targetRatio);
    }
    const sx = Math.round((w - cw) / 2);
    const sy = Math.round((h - ch) / 2);

    const tempOrig = document.createElement('canvas');
    tempOrig.width = cw;
    tempOrig.height = ch;
    tempOrig.getContext('2d')?.drawImage(orig, sx, sy, cw, ch, 0, 0, cw, ch);

    const tempMask = document.createElement('canvas');
    tempMask.width = cw;
    tempMask.height = ch;
    tempMask.getContext('2d')?.drawImage(mask, sx, sy, cw, ch, 0, 0, cw, ch);

    ensureAuxCanvases(cw, ch);
    originalCanvasRef.current?.getContext('2d')?.drawImage(tempOrig, 0, 0);
    maskCanvasRef.current?.getContext('2d')?.drawImage(tempMask, 0, 0);
    historyRef.current = [];
    setUndoCount(0);
    setPolygon([]);
    renderComposite();
    setStatusMsg(lang === 'ar' ? 'تم قص الصورة بنسبة 4:3.' : 'Cropped image to 4:3 frame.');
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const paintBrushSegment = (
    a: { x: number; y: number },
    b: { x: number; y: number }
  ) => {
    const canvas = canvasRef.current;
    const mask = maskCanvasRef.current;
    if (!canvas || !mask) return;
    const mctx = mask.getContext('2d', { willReadFrequently: true });
    if (!mctx) return;

    const rect = canvas.getBoundingClientRect();
    const scaleFactor = canvas.width / Math.max(1, rect.width);

    mctx.save();
    mctx.globalCompositeOperation = erasing ? 'destination-out' : 'source-over';
    mctx.strokeStyle = 'rgba(255,255,255,1)';
    mctx.lineWidth = brushSize * scaleFactor;
    mctx.lineCap = 'round';
    mctx.lineJoin = 'round';
    mctx.beginPath();
    mctx.moveTo(a.x, a.y);
    mctx.lineTo(b.x, b.y);
    mctx.stroke();
    mctx.restore();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!hasImage) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);

    if (tool === 'pan') {
      panStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        ox: pan.x,
        oy: pan.y,
      };
      return;
    }

    const pt = getCanvasPoint(e);

    if (tool === 'poly') {
      setPolygon((prev) => [...prev, pt]);
      return;
    }

    if (tool === 'wand') {
      const orig = originalCanvasRef.current;
      const mask = maskCanvasRef.current;
      if (!orig || !mask) return;
      const octx = orig.getContext('2d', { willReadFrequently: true });
      const mctx = mask.getContext('2d', { willReadFrequently: true });
      if (!octx || !mctx) return;

      pushUndoSnapshot();
      const origImg = octx.getImageData(0, 0, orig.width, orig.height);
      const wandMask = computeMagicWandMask(
        origImg.data,
        orig.width,
        orig.height,
        pt.x,
        pt.y,
        wandTolerance
      );
      const currMask = mctx.getImageData(0, 0, mask.width, mask.height);
      for (let i = 0; i < wandMask.length; i++) {
        if (wandMask[i] > 0) {
          const px = i * 4;
          if (erasing) {
            currMask.data[px + 3] = 0;
          } else {
            currMask.data[px] = 255;
            currMask.data[px + 1] = 255;
            currMask.data[px + 2] = 255;
            currMask.data[px + 3] = 255;
          }
        }
      }
      mctx.putImageData(currMask, 0, 0);
      renderComposite();
      setStatusMsg(
        lang === 'ar'
          ? 'تم التحديد الذكي للمساحة المتصلة. يمكنك التعديل بالفرشاة أو المسح.'
          : 'Smart Wand applied. Refine edges with Brush or Erase if needed.'
      );
      return;
    }

    // Brush mode
    pushUndoSnapshot();
    isDrawingRef.current = true;
    lastPointRef.current = pt;
    paintBrushSegment(pt, { x: pt.x + 0.01, y: pt.y + 0.01 });
    renderComposite();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tool === 'pan' && panStartRef.current) {
      const dx = e.clientX - panStartRef.current.x;
      const dy = e.clientY - panStartRef.current.y;
      setPan({
        x: panStartRef.current.ox + dx,
        y: panStartRef.current.oy + dy,
      });
      return;
    }
    if (!isDrawingRef.current || tool !== 'brush') return;
    const pt = getCanvasPoint(e);
    const prev = lastPointRef.current || pt;
    paintBrushSegment(prev, pt);
    lastPointRef.current = pt;
    renderComposite();
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
    lastPointRef.current = null;
    panStartRef.current = null;
  };

  const finishPolygon = () => {
    if (polygon.length < 3 || !maskCanvasRef.current) return;
    const mctx = maskCanvasRef.current.getContext('2d', { willReadFrequently: true });
    if (!mctx) return;

    pushUndoSnapshot();
    mctx.save();
    mctx.globalCompositeOperation = erasing ? 'destination-out' : 'source-over';
    mctx.fillStyle = '#ffffff';
    mctx.beginPath();
    mctx.moveTo(polygon[0].x, polygon[0].y);
    polygon.slice(1).forEach((p) => mctx.lineTo(p.x, p.y));
    mctx.closePath();
    mctx.fill();
    mctx.restore();

    setPolygon([]);
    renderComposite();
    setStatusMsg(
      lang === 'ar'
        ? 'تم إغلاق المضلع وإضافته لتحديد الحائط.'
        : 'Polygon area applied to wall mask.'
    );
  };

  const handleUndo = () => {
    const mask = maskCanvasRef.current;
    if (!mask || historyRef.current.length === 0) return;
    const mctx = mask.getContext('2d', { willReadFrequently: true });
    const prev = historyRef.current.pop();
    if (mctx && prev) {
      mctx.putImageData(prev, 0, 0);
      setUndoCount(historyRef.current.length);
      renderComposite();
    }
  };

  const handleClearMask = () => {
    const mask = maskCanvasRef.current;
    if (!mask || !hasImage) return;
    pushUndoSnapshot();
    mask.getContext('2d')?.clearRect(0, 0, mask.width, mask.height);
    setPolygon([]);
    renderComposite();
    setStatusMsg(
      lang === 'ar' ? 'تم مسح تحديد الحائط.' : 'Wall mask cleared.'
    );
  };

  const handleResetOriginal = () => {
    if (!rawImageRef.current) return;
    loadDecodedImage(rawImageRef.current);
    setCompareActive(false);
    setCompareSplit(100);
  };

  const handleAiWallDetect = async () => {
    const orig = originalCanvasRef.current;
    const mask = maskCanvasRef.current;
    if (!orig || !mask || !hasImage) return;

    setAiLoading(true);
    setStatusMsg(copy.studio.tools.aiDetecting);

    try {
      // Send downscaled JPEG preview (max 800px) to server proxy
      const maxAi = 800;
      const scale = Math.min(1, maxAi / Math.max(orig.width, orig.height));
      const tmp = document.createElement('canvas');
      tmp.width = Math.max(64, Math.round(orig.width * scale));
      tmp.height = Math.max(64, Math.round(orig.height * scale));
      tmp.getContext('2d')?.drawImage(orig, 0, 0, tmp.width, tmp.height);
      const dataUrl = tmp.toDataURL('image/jpeg', 0.85);

      const res = await fetch('/api/segment-wall', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl: dataUrl }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Server error');
      }

      const polygons: Array<Array<[number, number]>> = payload.polygons || [];
      if (!Array.isArray(polygons) || polygons.length === 0) {
        throw new Error(
          lang === 'ar'
            ? 'لم يتم العثور على مساحات حائط واضحة تلقائياً. استخدم الفرشاة أو العصا السحرية.'
            : 'No clear wall surface detected automatically. Please use Brush or Smart Wand.'
        );
      }

      const mctx = mask.getContext('2d', { willReadFrequently: true });
      if (!mctx) return;

      pushUndoSnapshot();
      mctx.save();
      mctx.globalCompositeOperation = 'source-over';
      mctx.fillStyle = '#ffffff';
      for (const poly of polygons) {
        if (!Array.isArray(poly) || poly.length < 3) continue;
        mctx.beginPath();
        mctx.moveTo((poly[0][0] / 1000) * mask.width, (poly[0][1] / 1000) * mask.height);
        for (let i = 1; i < poly.length; i++) {
          mctx.lineTo((poly[i][0] / 1000) * mask.width, (poly[i][1] / 1000) * mask.height);
        }
        mctx.closePath();
        mctx.fill();
      }
      mctx.restore();
      renderComposite();

      const msg =
        lang === 'ar'
          ? 'تم تحديد الحائط ذكياً! يمكنك تحسين الحواف بالفرشاة أو أداة المسح.'
          : 'AI wall boundaries applied! Refine edges with Brush or Erase if needed.';
      setStatusMsg(msg);
      onToast(msg);
    } catch (err) {
      const errMsg =
        err instanceof Error
          ? err.message
          : lang === 'ar'
          ? 'تعذر الاتصال بخدمة الذكاء الاصطناعي. يمكنك التحديد يدوياً بالفرشاة أو العصا السحرية.'
          : 'AI service unavailable. Manual Brush, Polygon, and Smart Wand remain fully available.';
      setStatusMsg(errMsg);
      onToast(errMsg);
    } finally {
      setAiLoading(false);
    }
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasImage) return;
    // Render crisp final without temporary mask overlay or split bar
    const prevShow = showMask;
    const prevCompare = compareActive;
    setShowMask(false);
    setCompareActive(false);

    requestAnimationFrame(() => {
      const link = document.createElement('a');
      link.download = `Al-Omda-Preview-${activeColor.code || 'color'}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      setShowMask(prevShow);
      setCompareActive(prevCompare);
      onToast(
        lang === 'ar'
          ? 'تم حفظ صورة المعاينة على جهازك.'
          : 'Preview PNG downloaded.'
      );
    });
  };

  const groupColors = colors.filter((c) => c.group === selectedGroup);
  const studioWhatsappUrl = buildWhatsappInquiryUrl(
    settings.whatsapp,
    lang === 'ar'
      ? `السلام عليكم معرض العمدة، جربت لون "${activeColor.name}" (${activeColor.code || activeColor.hex}) في استوديو الحائط وأرغب في الاستفسار عنه.`
      : `Hello Al-Omda Showroom, I tested "${activeColor.name}" (${activeColor.code || activeColor.hex}) in Smart Wall Studio and would like to inquire.`
  );

  return (
    <section id="smartWallStudio" className="py-16">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6">
        <div className="rounded-3xl border border-[#C7A66B]/25 bg-gradient-to-br from-[#131A22] to-[#0B0F14] p-4 shadow-2xl shadow-black/50 sm:p-8">
          {/* Header */}
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="font-en text-xs font-extrabold uppercase tracking-[0.18em] text-[#E0C58F]">
                {copy.studio.kicker}
              </div>
              <h2 className="mt-1.5 text-2xl font-extrabold text-[#F7F3EB] sm:text-3xl">
                {copy.studio.title}
              </h2>
              <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-300">
                {copy.studio.subtitle}
              </p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.55fr_0.9fr]">
            {/* Left/Main Stage */}
            <div className="min-w-0">
              <div
                ref={stageRef}
                className="relative flex min-h-[340px] items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-[#070A0E] sm:min-h-[460px]"
              >
                {!hasImage && (
                  <div id="v4Empty" className="max-w-md px-6 py-12 text-center">
                    <strong className="block text-lg font-bold text-[#E0C58F]">
                      {copy.studio.emptyTitle}
                    </strong>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">
                      {copy.studio.emptySubtitle}
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                      <label
                        htmlFor="v4Upload"
                        className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-[#C7A66B] px-4 text-xs font-bold text-[#0F171F] transition hover:bg-[#E0C58F]"
                      >
                        <Upload className="h-4 w-4" />
                        <span>{copy.studio.uploadBtn}</span>
                      </label>
                      {scenes[2] && (
                        <button
                          type="button"
                          onClick={() => loadSceneIntoStudio(scenes[2])}
                          className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-slate-200 transition hover:border-[#C7A66B]"
                        >
                          <span>{copy.studio.loadSceneBtn}</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div
                  className={hasImage ? 'relative flex items-center justify-center' : 'hidden'}
                  style={{
                    transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                    transformOrigin: 'center center',
                  }}
                >
                  <canvas
                    ref={canvasRef}
                    id="v4Canvas"
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    className={`max-h-[65vh] max-w-full touch-none select-none ${
                      tool === 'pan' ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
                    }`}
                  />
                </div>
              </div>

              {/* Before / After Compare Slider Bar */}
              {hasImage && compareActive && (
                <div className="mt-3 flex items-center gap-3 rounded-xl border border-[#C7A66B]/30 bg-[#151D26] px-4 py-2.5">
                  <span className="text-xs font-bold text-[#E0C58F]">
                    {copy.studio.imageTools.compareSlider}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={compareSplit}
                    onChange={(e) => setCompareSplit(Number(e.target.value))}
                    className="flex-1 accent-[#C7A66B]"
                  />
                  <span className="font-mono-code text-xs text-slate-300">
                    {compareSplit}%
                  </span>
                </div>
              )}

              {/* Primary Selection Toolbar */}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setTool('brush')}
                  disabled={!hasImage}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition disabled:opacity-40 ${
                    tool === 'brush'
                      ? 'border-[#C7A66B] bg-[#C7A66B] text-[#0F171F]'
                      : 'border-white/10 bg-[#1B232C] text-slate-200 hover:border-[#C7A66B]/50'
                  }`}
                >
                  <Paintbrush className="h-3.5 w-3.5" />
                  <span>{copy.studio.tools.brush}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTool('poly');
                    setPolygon([]);
                  }}
                  disabled={!hasImage}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition disabled:opacity-40 ${
                    tool === 'poly'
                      ? 'border-[#C7A66B] bg-[#C7A66B] text-[#0F171F]'
                      : 'border-white/10 bg-[#1B232C] text-slate-200 hover:border-[#C7A66B]/50'
                  }`}
                >
                  <Hexagon className="h-3.5 w-3.5" />
                  <span>{copy.studio.tools.poly}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTool('wand')}
                  disabled={!hasImage}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition disabled:opacity-40 ${
                    tool === 'wand'
                      ? 'border-[#C7A66B] bg-[#C7A66B] text-[#0F171F]'
                      : 'border-white/10 bg-[#1B232C] text-slate-200 hover:border-[#C7A66B]/50'
                  }`}
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  <span>{copy.studio.tools.wand}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTool('pan')}
                  disabled={!hasImage}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition disabled:opacity-40 ${
                    tool === 'pan'
                      ? 'border-[#C7A66B] bg-[#C7A66B] text-[#0F171F]'
                      : 'border-white/10 bg-[#1B232C] text-slate-200 hover:border-[#C7A66B]/50'
                  }`}
                >
                  <Hand className="h-3.5 w-3.5" />
                  <span>{copy.studio.tools.pan}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setErasing((e) => !e)}
                  disabled={!hasImage}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition disabled:opacity-40 ${
                    erasing
                      ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                      : 'border-white/10 bg-[#1B232C] text-slate-200 hover:border-white/30'
                  }`}
                >
                  <Eraser className="h-3.5 w-3.5" />
                  <span>{copy.studio.tools.erase}</span>
                </button>

                {tool === 'poly' && polygon.length >= 3 && (
                  <button
                    type="button"
                    onClick={finishPolygon}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-500 px-3 text-xs font-bold text-slate-950"
                  >
                    <span>{copy.studio.tools.finishPoly}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleAiWallDetect}
                  disabled={!hasImage || aiLoading}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E0C58F]/50 bg-[#2D2417] px-3 text-xs font-bold text-[#E0C58F] transition hover:bg-[#C7A66B] hover:text-[#0F171F] disabled:opacity-40"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    {aiLoading ? copy.studio.tools.aiDetecting : copy.studio.tools.aiDetect}
                  </span>
                </button>
              </div>

              {/* Secondary Image & Canvas Controls */}
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={undoCount === 0}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/10 bg-[#151D26] px-3 text-xs text-slate-200 disabled:opacity-35"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  <span>{copy.studio.tools.undo}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowMask((s) => !s)}
                  disabled={!hasImage}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/10 bg-[#151D26] px-3 text-xs text-slate-200 disabled:opacity-35"
                >
                  {showMask ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span>{copy.studio.tools.toggleMask}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCompareActive((c) => !c)}
                  disabled={!hasImage}
                  className={`inline-flex h-9 items-center gap-1 rounded-xl border px-3 text-xs transition disabled:opacity-35 ${
                    compareActive
                      ? 'border-[#C7A66B] bg-[#C7A66B]/20 text-[#E0C58F]'
                      : 'border-white/10 bg-[#151D26] text-slate-200'
                  }`}
                >
                  <span>{copy.studio.imageTools.compareSlider}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                  disabled={!hasImage}
                  title={copy.studio.imageTools.zoomIn}
                  aria-label={copy.studio.imageTools.zoomIn}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#151D26] text-slate-200 disabled:opacity-35"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
                  disabled={!hasImage}
                  title={copy.studio.imageTools.zoomOut}
                  aria-label={copy.studio.imageTools.zoomOut}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#151D26] text-slate-200 disabled:opacity-35"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setPan({ x: 0, y: 0 });
                  }}
                  disabled={!hasImage}
                  className="inline-flex h-9 items-center rounded-xl border border-white/10 bg-[#151D26] px-2.5 text-xs text-slate-300 disabled:opacity-35"
                >
                  {Math.round(zoom * 100)}%
                </button>

                <button
                  type="button"
                  onClick={() => rotateImage(-90)}
                  disabled={!hasImage}
                  title={copy.studio.imageTools.rotateLeft}
                  aria-label={copy.studio.imageTools.rotateLeft}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#151D26] text-slate-200 disabled:opacity-35"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => rotateImage(90)}
                  disabled={!hasImage}
                  title={copy.studio.imageTools.rotateRight}
                  aria-label={copy.studio.imageTools.rotateRight}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#151D26] text-slate-200 disabled:opacity-35"
                >
                  <RotateCw className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={cropCenter43}
                  disabled={!hasImage}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/10 bg-[#151D26] px-3 text-xs text-slate-200 disabled:opacity-35"
                >
                  <Crop className="h-3.5 w-3.5" />
                  <span>{copy.studio.imageTools.cropSquare}</span>
                </button>

                <button
                  type="button"
                  onClick={handleClearMask}
                  disabled={!hasImage}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/10 bg-[#151D26] px-3 text-xs text-slate-200 disabled:opacity-35"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{copy.studio.tools.clearMask}</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetOriginal}
                  disabled={!hasImage}
                  className="inline-flex h-9 items-center rounded-xl border border-white/10 bg-[#151D26] px-3 text-xs text-slate-200 disabled:opacity-35"
                >
                  {copy.studio.imageTools.resetImage}
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={!hasImage}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#C7A66B] px-4 text-xs font-bold text-[#0F171F] transition hover:bg-[#E0C58F] disabled:opacity-40"
                >
                  <Download className="h-4 w-4" />
                  <span>{copy.studio.savePng}</span>
                </button>

                <a
                  href={studioWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#14532D] px-4 text-xs font-bold text-white transition hover:bg-[#166534]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>{copy.studio.shareResult}</span>
                </a>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                {copy.studio.hint}
              </p>
            </div>

            {/* Right Controls Panel */}
            <aside className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#18212B] p-4 sm:p-5">
              <div>
                <h3 className="text-sm font-bold text-[#E0C58F]">
                  1. {lang === 'ar' ? 'صورة الغرفة أو مشهد جاهز' : 'Room Photo or Studio Scene'}
                </h3>
                <input
                  id="v4Upload"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => handleFileUpload(e.target.files?.[0])}
                  className="mt-2.5 block w-full rounded-xl border border-white/15 bg-[#0E141B] p-2 text-xs text-slate-200 file:me-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-[#C7A66B] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-[#0F171F]"
                />
                <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                  {scenes.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => loadSceneIntoStudio(s)}
                      className="truncate rounded-lg border border-white/10 bg-[#111922] px-2 py-1.5 text-[11px] font-medium text-slate-300 transition hover:border-[#C7A66B] hover:text-[#E0C58F]"
                    >
                      {lang === 'ar' ? s.name : s.en}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-white/10 pt-3">
                <h3 className="text-sm font-bold text-[#E0C58F]">
                  2. {lang === 'ar' ? 'ضبط التحديد' : 'Selection Precision'}
                </h3>

                <label className="mt-2.5 block text-xs text-slate-300">
                  <div className="mb-1 flex justify-between">
                    <span>{copy.studio.settings.brushSize}</span>
                    <span className="font-mono-code text-[#E0C58F]">{brushSize}px</span>
                  </div>
                  <input
                    type="range"
                    min={6}
                    max={140}
                    value={brushSize}
                    onChange={(e) => setBrushSize(Number(e.target.value))}
                    className="w-full accent-[#C7A66B]"
                  />
                </label>

                <label className="mt-2.5 block text-xs text-slate-300">
                  <div className="mb-1 flex justify-between">
                    <span>{copy.studio.settings.wandTolerance}</span>
                    <span className="font-mono-code text-[#E0C58F]">{wandTolerance}</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={65}
                    value={wandTolerance}
                    onChange={(e) => setWandTolerance(Number(e.target.value))}
                    className="w-full accent-[#C7A66B]"
                  />
                </label>
              </div>

              <div className="border-t border-white/10 pt-3">
                <h3 className="text-sm font-bold text-[#E0C58F]">
                  3. {lang === 'ar' ? 'اختيار لون الدهان' : 'Choose Paint Shade'}
                </h3>

                <label className="mt-2 block text-xs text-slate-300">
                  <span className="mb-1 block">{copy.studio.settings.group}</span>
                  <select
                    value={selectedGroup}
                    onChange={(e) => setSelectedGroup(e.target.value)}
                    className="h-10 w-full rounded-xl border border-white/10 bg-[#0E141B] px-3 text-xs text-white outline-none focus:border-[#C7A66B]"
                  >
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {lang === 'ar' ? g.ar : g.en}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="mt-2.5 grid grid-cols-5 gap-2">
                  {groupColors.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      title={`${c.ar} (${c.code})`}
                      aria-label={lang === 'ar' ? c.ar : c.en}
                      onClick={() =>
                        setActiveColor({
                          hex: c.hex,
                          name: lang === 'ar' ? c.ar : c.en,
                          code: c.code,
                        })
                      }
                      className={`h-10 rounded-lg border transition ${
                        activeColor.hex.toUpperCase() === c.hex.toUpperCase()
                          ? 'scale-105 border-[#E0C58F] ring-2 ring-[#E0C58F]/40'
                          : 'border-white/20'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>

                <div className="mt-3 flex items-center gap-3 rounded-xl border border-white/10 bg-[#10171F] p-2.5">
                  <span
                    className="h-8 w-8 shrink-0 rounded-lg border border-white/30"
                    style={{ backgroundColor: activeColor.hex }}
                  />
                  <div className="min-w-0">
                    <strong className="block truncate text-xs text-white">
                      {activeColor.name}
                    </strong>
                    <small className="font-mono-code text-[11px] text-slate-400">
                      {activeColor.hex} {activeColor.code ? `· ${activeColor.code}` : ''}
                    </small>
                  </div>
                </div>

                <label className="mt-3 block text-xs text-slate-300">
                  <div className="mb-1 flex justify-between">
                    <span>{copy.studio.settings.opacity}</span>
                    <span className="font-mono-code text-[#E0C58F]">{opacity}%</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={100}
                    value={opacity}
                    onChange={(e) => setOpacity(Number(e.target.value))}
                    className="w-full accent-[#C7A66B]"
                  />
                </label>

                <label className="mt-2.5 block text-xs text-slate-300">
                  <span className="mb-1 block">{copy.studio.settings.blend}</span>
                  <select
                    value={blendMode}
                    onChange={(e) => setBlendMode(e.target.value as BlendMode)}
                    className="h-10 w-full rounded-xl border border-white/10 bg-[#0E141B] px-2.5 text-xs text-white outline-none focus:border-[#C7A66B]"
                  >
                    <option value="natural">{copy.studio.settings.blendNatural}</option>
                    <option value="soft">{copy.studio.settings.blendSoft}</option>
                    <option value="matte">{copy.studio.settings.blendMatte}</option>
                    <option value="vivid">{copy.studio.settings.blendVivid}</option>
                  </select>
                </label>
              </div>

              <div
                aria-live="polite"
                className="rounded-xl border border-[#C7A66B]/25 bg-[#121922] px-3 py-2 text-xs text-[#E0C58F]"
              >
                {statusMsg}
              </div>

              <p className="border-t border-white/10 pt-3 text-[11px] leading-relaxed text-slate-400">
                {copy.studio.privacyNote}
              </p>
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
};
