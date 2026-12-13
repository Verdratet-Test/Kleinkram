// Bereitet die Web-App vor: kopiert die Bibliotheken aus node_modules nach www/lib.
// Wird von GitHub Actions (APK) und von Cloudflare (Web-App, Build-Befehl) genutzt.
import { mkdirSync, copyFileSync, existsSync, cpSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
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
  // erweitertes Latein (ğ ş İ …) für Brief-Erklärungen auf Türkisch; der Browser lädt diese Dateien nur bei Bedarf (unicode-range in app.css)
  for (const w of weights) libs.push([`node_modules/@fontsource/${pkg}/files/${pkg}-latin-ext-${w}-normal.woff2`, `www/lib/fonts/${pkg}-${w}-ext.woff2`]);
}
const dirs = [
  ['node_modules/pdfjs-dist/cmaps', 'www/lib/pdfjs/cmaps'],
  ['node_modules/pdfjs-dist/standard_fonts', 'www/lib/pdfjs/standard_fonts'],
];
// Eigene Texterkennung (Tesseract, läuft im Gerät): für die Web-App und – seit v1.43 umschaltbar – auch für die Android-App (~9 MB).
mkdirSync('www/lib/tess', { recursive: true });
libs.push(
  ['node_modules/tesseract.js/dist/tesseract.min.js', 'www/lib/tess/tesseract.min.js'],
  ['node_modules/tesseract.js/dist/worker.min.js', 'www/lib/tess/worker.min.js'],
  ['node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'www/lib/tess/tesseract-core-simd-lstm.wasm.js'],
  ['node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js', 'www/lib/tess/tesseract-core-lstm.wasm.js'],
);
mkdirSync('www/lib/fonts', { recursive: true });
for (const [from, to] of libs) {
  if (!existsSync(from)) { console.error(`Fehlt: ${from} – erst „npm install“ ausführen.`); process.exit(1); }
  copyFileSync(from, to);
  console.log(`✓ ${to}`);
}
// Deutsches Wörterbuch der Texterkennung: entpackt ablegen. Der Android-Bau packt .gz-Dateien von selbst aus und
// nennt sie um (aus deu.traineddata.gz wird deu.traineddata) – die App fände die .gz-Datei dann nicht. Entpackt ist es überall gleich.
{
  const gz = 'node_modules/@tesseract.js-data/deu/4.0.0_best_int/deu.traineddata.gz';
  if (!existsSync(gz)) { console.error(`Fehlt: ${gz} – erst „npm install“ ausführen.`); process.exit(1); }
  rmSync('www/lib/tess/deu.traineddata.gz', { force: true });
  writeFileSync('www/lib/tess/deu.traineddata', gunzipSync(readFileSync(gz)));
  console.log('✓ www/lib/tess/deu.traineddata (entpackt)');
}
for (const [from, to] of dirs) {
  if (!existsSync(from)) { console.error(`Fehlt: ${from} – erst „npm install“ ausführen.`); process.exit(1); }
  cpSync(from, to, { recursive: true });
  console.log(`✓ ${to}/`);
}
