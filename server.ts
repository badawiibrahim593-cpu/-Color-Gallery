import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Server-side AI Wall Segmentation Endpoint via Gemini API
  app.post('/api/segment-wall', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error:
          'خدمة تحديد الحائط بالذكاء الاصطناعي غير مفعّلة حالياً (مفتاح الخادم غير مضبوط). استخدم الفرشاة أو العصا السحرية محلياً.',
      });
      return;
    }

    const { imageDataUrl } = req.body as { imageDataUrl?: string };
    if (
      !imageDataUrl ||
      typeof imageDataUrl !== 'string' ||
      !imageDataUrl.startsWith('data:image/')
    ) {
      res.status(400).json({ error: 'بيانات الصورة غير صالحة.' });
      return;
    }

    const match = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
      res.status(400).json({ error: 'صيغة الصورة غير مدعومة.' });
      return;
    }

    const [, mimeType, base64Data] = match;

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: base64Data,
              },
            },
            {
              text: 'Identify the main paintable interior or exterior wall surface(s) in this photograph. Return normalized polygon vertices in 0..1000 coordinates [x, y] where [0,0] is top-left and [1000,1000] is bottom-right. Exclude furniture, beds, sofas, windows, doors, artwork, cabinets, ceilings, and floors. Return up to 3 clean polygons covering the main paintable wall surfaces.',
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              polygons: {
                type: Type.ARRAY,
                items: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.ARRAY,
                    items: { type: Type.NUMBER },
                  },
                },
              },
            },
            required: ['polygons'],
          },
        },
      });

      const rawText = response.text || '{}';
      const parsed = JSON.parse(rawText) as {
        polygons?: Array<Array<[number, number]>>;
      };

      const sanitized = (parsed.polygons || [])
        .filter((poly) => Array.isArray(poly) && poly.length >= 3)
        .map((poly) =>
          poly.map(
            ([x, y]) =>
              [
                Math.max(0, Math.min(1000, Number(x) || 0)),
                Math.max(0, Math.min(1000, Number(y) || 0)),
              ] as [number, number]
          )
        );

      res.json({ polygons: sanitized });
    } catch (err) {
      console.error('Wall segmentation error:', err);
      res.status(500).json({
        error:
          'تعذر تحليل الصورة عبر الذكاء الاصطناعي حالياً. يمكنك المتابعة بسهولة باستخدام الفرشاة أو العصا السحرية محلياً.',
      });
    }
  });

  // Serve public assets (including downloadable standalone al_omda_color_gallery_2027_v5.html)
  app.use(express.static(path.resolve(__dirname, 'public')));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Al-Omda Color Gallery 2027 V5 running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
