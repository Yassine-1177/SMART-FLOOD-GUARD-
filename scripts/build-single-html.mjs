import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const publicDir = path.join(rootDir, 'public');
const indexPath = path.join(distDir, 'index.html');

if (!fs.existsSync(indexPath)) {
  throw new Error('dist/index.html not found. Run `npm run build` first.');
}

let html = fs.readFileSync(indexPath, 'utf8');

// Helper: safely escape closing script tags inside inline JavaScript
const safeInlineJs = (code) => code.replace(/<\/script/gi, '<\\/script');

// Read all 4 reference photos (2 worksheets + 2 Arduino captures) and embed as base64 data URIs
const sheetFiles = [
  { url: '/assets/aistudio/Image_ChatGPT_22_d_c._2026__15_16_27_2bffa43c.jpg', mime: 'image/jpeg' },
  { url: '/assets/aistudio/Image_ChatGPT_22_d_c._2026__15_16_32_a2fc740a.jpg', mime: 'image/jpeg' },
  { url: '/assets/aistudio/Image_ChatGPT_22_d_c._2026__18_11_25_4c1e69ae.png', mime: 'image/png' },
  { url: '/assets/aistudio/Image_ChatGPT_22_d_c._2026__18_11_27_410a6b2c.png', mime: 'image/png' },
];

const sheetDataUris = new Map();
for (const entry of sheetFiles) {
  const fullPath = path.join(publicDir, entry.url.replace(/^\//, ''));
  if (fs.existsSync(fullPath)) {
    const b64 = fs.readFileSync(fullPath).toString('base64');
    sheetDataUris.set(entry.url, `data:${entry.mime};base64,${b64}`);
  }
}

// Remove external Google Fonts links so the standalone file makes zero network requests offline
html = html.replace(/<link\s+[^>]*fonts\.google[^>]*\/?>\s*/gi, '');
html = html.replace(/<link\s+[^>]*fonts\.gstatic[^>]*\/?>\s*/gi, '');

// Inline local CSS <link rel="stylesheet" href="/assets/...">
html = html.replace(
  /<link\s+[^>]*rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*\/?>/gi,
  (_match, href) => {
    const cssPath = path.join(distDir, href.replace(/^\//, ''));
    if (!fs.existsSync(cssPath)) return _match;
    const css = fs.readFileSync(cssPath, 'utf8');
    return `<style>\n${css}\n</style>`;
  }
);

// Extract & inline local JS as a classic IIFE <script> right before </body>
// so it runs reliably via file:// on every browser without module CORS blocks
let inlineScriptTag = '';
html = html.replace(
  /<script\s+[^>]*type="module"[^>]*src="(\/assets\/[^"]+\.js)"[^>]*><\/script>\s*/gi,
  (_match, src) => {
    const jsPath = path.join(distDir, src.replace(/^\//, ''));
    if (!fs.existsSync(jsPath)) return _match;
    let js = fs.readFileSync(jsPath, 'utf8');
    for (const [relUrl, dataUri] of sheetDataUris.entries()) {
      js = js.split(relUrl).join(dataUri);
    }
    inlineScriptTag = `<script>\n(function(){\n${safeInlineJs(js)}\n})();\n</script>\n`;
    return '';
  }
);

// Remove any modulepreload links referencing external /assets/ bundles
html = html.replace(/<link\s+[^>]*rel="modulepreload"[^>]*href="\/assets\/[^"]+"[^>]*\/?>\s*/gi, '');

if (inlineScriptTag) {
  html = html.replace('</body>', () => `${inlineScriptTag}</body>`);
}

const htmlPublic = path.join(publicDir, 'SMART-FLOOD-GUARD.html');
const htmlDist = path.join(distDir, 'SMART-FLOOD-GUARD.html');
const htmlRoot = path.join(rootDir, 'SMART-FLOOD-GUARD.html');

fs.writeFileSync(htmlPublic, html, 'utf8');
fs.writeFileSync(htmlDist, html, 'utf8');
fs.writeFileSync(htmlRoot, html, 'utf8');

// Build a standards-compliant .zip archive containing the standalone HTML + French readme
const readmeText = [
  'SMART FLOOD GUARD — Présentation Interactive 3D',
  '==============================================',
  'Présenté par : HANCHA YASSINE — 1S9 — LPA',
  '',
  'COMMENT OUVRIR LA PRÉSENTATION :',
  '1. Extrayez (décompressez) ce fichier ZIP sur votre ordinateur.',
  '2. Double-cliquez sur « SMART-FLOOD-GUARD.html ».',
  '3. La présentation 3D s’ouvre directement dans votre navigateur (Chrome, Edge, Firefox ou Safari), même sans connexion Internet.',
  '',
  'RACCOURCIS UTILES :',
  '- Boutons PRÉCÉDENT / SUIVANT ou flèches gauche / droite : parcourir les 11 scènes (dont Câblage et Programmation Arduino).',
  '- Échap : fermer la fiche d’un composant.',
  '- Touche H : masquer/afficher la barre de contrôles 3D.',
  '- Souris : faire pivoter et zoomer librement autour du modèle 3D.',
  '',
  'Note : le son du buzzer est désactivé par défaut et peut être activé dans la scène 10 (Simulation).',
].join('\r\n');

const zipPublic = path.join(publicDir, 'SMART-FLOOD-GUARD.zip');
const zipDist = path.join(distDir, 'SMART-FLOOD-GUARD.zip');
const zipRoot = path.join(rootDir, 'SMART-FLOOD-GUARD.zip');

execFileSync('python3', [
  '-c',
  `
import zipfile, sys
zip_path, html_path, readme_text = sys.argv[1], sys.argv[2], sys.argv[3]
with zipfile.ZipFile(zip_path, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
    zf.write(html_path, arcname='SMART-FLOOD-GUARD.html')
    zf.writestr('LISEZ-MOI.txt', readme_text.encode('utf-8'))
`,
  zipPublic,
  htmlPublic,
  readmeText,
]);

fs.copyFileSync(zipPublic, zipDist);
fs.copyFileSync(zipPublic, zipRoot);

const htmlMb = (Buffer.byteLength(html, 'utf8') / (1024 * 1024)).toFixed(2);
const zipKb = (fs.statSync(zipPublic).size / 1024).toFixed(0);
console.log(`Built SMART-FLOOD-GUARD.html (${htmlMb} MB) and SMART-FLOOD-GUARD.zip (${zipKb} KB)`);
