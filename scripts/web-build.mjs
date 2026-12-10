// Bereitet die Web-App vor: kopiert die Bibliotheken aus node_modules nach www/lib.
// Wird von GitHub Actions (APK + GitHub Pages) und von Cloudflare (Build-Befehl) genutzt.
import { mkdirSync, copyFileSync, existsSync, cpSync } from 'node:fs';
const libs = [
  ['node_modules/jsqr/dist/jsQR.js', 'www/lib/jsQR.js'],
  ['node_modules/qrcode-generator/qrcode.js', 'www/lib/qrcode.js'],
  ['node_modules/@capacitor/core/dist/capacitor.js', 'www/lib/capacitor.js'],
  // PDF: Anzeigen (pdf.js, als .js damit jeder Server den richtigen Typ meldet) und Bearbeiten (pdf-lib)
  ['node_modules/pdfjs-dist/legacy/build/pdf.min.mjs', 'www/lib/pdf.min.js'],
  ['node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs', 'www/lib/pdf.worker.min.js'],
  ['node_modules/pdf-lib/dist/pdf-lib.min.js', 'www/lib/pdf-lib.min.js'],
];
// Schriften liegen bei der App selbst (früher von Google Fonts geladen) – so sieht sie auch offline gleich aus und fragt keinen fremden Server
for (const [pkg, weights] of [['atkinson-hyperlegible', [400, 700]], ['familjen-grotesk', [500, 600, 700]], ['manrope', [600, 700, 800]], ['jetbrains-mono', [400, 600]]]) {
  for (const w of weights) libs.push([`node_modules/@fontsource/${pkg}/files/${pkg}-latin-${w}-normal.woff2`, `www/lib/fonts/${pkg}-${w}.woff2`]);
}
const dirs = [
  ['node_modules/pdfjs-dist/cmaps', 'www/lib/pdfjs/cmaps'],
  ['node_modules/pdfjs-dist/standard_fonts', 'www/lib/pdfjs/standard_fonts'],
];
// Eigene Texterkennung für die Web-App (Tesseract, läuft im Browser). Die Android-App nutzt die eingebaute
// Texterkennung im Gerät und braucht diese ~9 MB nicht: dort wird der Schritt mit KLEINKRAM_APK=1 übersprungen.
if (!process.env.KLEINKRAM_APK) {
  mkdirSync('www/lib/tess', { recursive: true });
  libs.push(
    ['node_modules/tesseract.js/dist/tesseract.min.js', 'www/lib/tess/tesseract.min.js'],
    ['node_modules/tesseract.js/dist/worker.min.js', 'www/lib/tess/worker.min.js'],
    ['node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'www/lib/tess/tesseract-core-simd-lstm.wasm.js'],
    ['node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js', 'www/lib/tess/tesseract-core-lstm.wasm.js'],
    ['node_modules/@tesseract.js-data/deu/4.0.0_best_int/deu.traineddata.gz', 'www/lib/tess/deu.traineddata.gz'],
  );
}
mkdirSync('www/lib/fonts', { recursive: true });
for (const [from, to] of libs) {
  if (!existsSync(from)) { console.error(`Fehlt: ${from} – erst „npm install“ ausführen.`); process.exit(1); }
  copyFileSync(from, to);
  console.log(`✓ ${to}`);
}
for (const [from, to] of dirs) {
  if (!existsSync(from)) { console.error(`Fehlt: ${from} – erst „npm install“ ausführen.`); process.exit(1); }
  cpSync(from, to, { recursive: true });
  console.log(`✓ ${to}/`);
}
