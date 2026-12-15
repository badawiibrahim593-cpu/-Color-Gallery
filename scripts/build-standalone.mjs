import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const root = process.cwd();
const distAssetsDir = path.join(root, 'dist', 'assets');
const publicDir = path.join(root, 'public');
const outFile = path.join(publicDir, 'al_omda_color_gallery_2027_v5.html');

if (!fs.existsSync(distAssetsDir)) {
  throw new Error('dist/assets not found. Run npm run build first.');
}

// 1. Find built Tailwind CSS
const cssFile = fs.readdirSync(distAssetsDir).find((f) => f.endsWith('.css'));
if (!cssFile) {
  throw new Error('Built CSS bundle not found in dist/assets');
}
const cssContent = fs.readFileSync(path.join(distAssetsDir, cssFile), 'utf8');

// 2. Bundle React app as a classic IIFE so standalone file:// execution works cleanly
const tmpJs = path.join(root, '.standalone-bundle.tmp.js');
execSync(
  `npx esbuild src/main.tsx --bundle --minify --format=iife --jsx=automatic --loader:.css=empty --define:process.env.NODE_ENV=\\"production\\" --outfile="${tmpJs}"`,
  { stdio: 'inherit' }
);

let jsContent = fs.readFileSync(tmpJs, 'utf8');
fs.unlinkSync(tmpJs);

// 3. Inline the 6 generated architectural scenes & brand logos as base64 data URIs for 100% offline standalone operation
const assetDirs = [
  { dir: path.join(root, 'src', 'assets', 'images'), prefix: '/src/assets/images/' },
  { dir: path.join(root, 'public', 'assets', 'aistudio'), prefix: '/assets/aistudio/' },
];
for (const { dir, prefix } of assetDirs) {
  if (!fs.existsSync(dir)) continue;
  const images = fs.readdirSync(dir).filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f));
  for (const imgName of images) {
    const ext = path.extname(imgName).slice(1).toLowerCase();
    const mime = ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
    const b64 = fs.readFileSync(path.join(dir, imgName)).toString('base64');
    const dataUri = `data:${mime};base64,${b64}`;
    const urlPath = `${prefix}${imgName}`;
    jsContent = jsContent.split(urlPath).join(dataUri);
  }
}

// Safely escape </script> inside bundled JS string literals
jsContent = jsContent.replace(/<\/script>/gi, '<\\/script>');

// 4. Write standalone HTML5 document with inline CSS + IIFE JS + embedded assets

const standaloneHtml = `<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#0B1016" />
    <title>Al-Omda Color Gallery 2027 — V5 | معرض دهانات العمدة</title>
    <meta
      name="description"
      content="معرض دهانات العمدة – وكيل دهانات الجزيرة بنجع حمادي. النسخة المستقلة V5."
    />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
      rel="stylesheet"
    />
    <style>${cssContent}</style>
  </head>
  <body class="bg-[#0B1016] text-[#F7F3EB] antialiased selection:bg-[#C7A66B]/30 selection:text-[#F7F3EB]">
    <div id="root"></div>
    <script>${jsContent}</script>
  </body>
</html>
`;

fs.mkdirSync(publicDir, { recursive: true });
fs.writeFileSync(outFile, standaloneHtml, 'utf8');
const stats = fs.statSync(outFile);
console.log(
  `Generated standalone HTML5 file: ${outFile} (${(stats.size / (1024 * 1024)).toFixed(2)} MB)`
);
