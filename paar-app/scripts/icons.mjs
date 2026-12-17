// Erzeugt die PNG-Symbole aus public/icon.svg (braucht Playwright mit Chromium).
// Aufruf: node scripts/icons.mjs
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const pub = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const svg = readFileSync(join(pub, 'icon.svg'), 'utf8');
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
for (const [datei, groesse, rand] of [['icon-192.png', 192, false], ['icon-512.png', 512, false], ['apple-touch-icon.png', 180, true]]) {
  const page = await browser.newPage({ viewport: { width: groesse, height: groesse } });
  // Apple rundet selbst ab: dort ohne eigene runde Ecken
  const bild = rand ? svg.replace('rx="112"', 'rx="0"') : svg;
  await page.setContent(`<html><body style="margin:0;background:transparent">${bild.replace('<svg ', `<svg width="${groesse}" height="${groesse}" `)}</body></html>`);
  await page.screenshot({ path: join(pub, datei), omitBackground: true });
  await page.close();
}
await browser.close();
console.log('Symbole erzeugt.');
