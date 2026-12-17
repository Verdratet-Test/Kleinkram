// Oberflächen-Test mit zwei Handys im Browser (Playwright mit Chromium nötig).
// Aufruf: node test/ui-test.mjs [Ordner für Bildschirmfotos]
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ordner = join(dirname(fileURLToPath(import.meta.url)), '..');
const fotos = process.argv[2];
if (fotos) mkdirSync(fotos, { recursive: true });
const daten = mkdtempSync(join(tmpdir(), 'paar-ui-'));
const port = 8890 + Math.floor(Math.random() * 100);
const basis = `http://localhost:${port}`;
const wrangler = join(ordner, 'node_modules', '.bin', 'wrangler');
const env = { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' };

execFileSync(wrangler, ['d1', 'migrations', 'apply', 'paar-app', '--local', '--persist-to', daten], { cwd: ordner, stdio: 'ignore', env });
const dev = spawn(wrangler, ['dev', '--port', String(port), '--ip', '127.0.0.1', '--persist-to', daten], { cwd: ordner, stdio: 'ignore', env });
for (let i = 0; i < 120; i++) {
  try { if ((await fetch(basis + '/')).ok) break; } catch {}
  await new Promise((r) => setTimeout(r, 500));
}

const browser = await chromium.launch();
const fehler = [];
async function handy(name) {
  const ctx = await browser.newContext({ ...devices['Pixel 7'], locale: 'de-DE', timezoneId: 'Europe/Berlin', colorScheme: process.env.DUNKEL ? 'dark' : 'light' });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') fehler.push(`${name}: ${m.text()}`); });
  page.on('pageerror', (e) => fehler.push(`${name}: ${e.message}`));
  return page;
}
const foto = async (page, name) => { if (fotos) await page.screenshot({ path: join(fotos, name + '.png'), fullPage: true }); };
const text = (page) => page.locator('body').innerText();

let schritt = 'Start';
try {
  const anna = await handy('Anna');
  const ben = await handy('Ben');

  schritt = 'Anna legt an';
  await anna.goto(basis);
  await foto(anna, '01-willkommen');
  await anna.getByRole('button', { name: 'Wir fangen an' }).click();
  await anna.getByLabel('Wie heißt du?').fill('Anna');
  await anna.getByRole('button', { name: 'Paar anlegen' }).click();
  await anna.locator('.rettungscode').waitFor();
  const rettung = await anna.locator('.rettungscode').innerText();
  assert.match(rettung, /^([A-Z2-9]{4}-){3}[A-Z2-9]{4}$/);
  await foto(anna, '02-rettung');
  await anna.getByRole('button', { name: 'Hab ich aufgeschrieben' }).click();
  await anna.locator('.kopplung .gross').waitFor();
  const code = (await anna.locator('.kopplung .gross').innerText()).trim();
  await foto(anna, '03-allein');

  schritt = 'QR-Code unter Wir';
  await anna.locator('#leiste').getByRole('button', { name: 'Wir' }).click();
  await anna.locator('svg.qr').waitFor();
  await foto(anna, '04-wir-qr');
  await anna.locator('#leiste').getByRole('button', { name: 'Punkte' }).click();

  schritt = 'Ben tritt über den Link bei';
  await ben.goto(`${basis}/#code=${code}`);
  assert.equal(await ben.getByLabel('Code').inputValue(), code);
  await ben.getByLabel('Wie heißt du?').fill('Ben');
  await ben.getByRole('button', { name: 'Beitreten' }).click();
  await ben.getByRole('button', { name: 'Hab ich aufgeschrieben' }).click();
  await ben.locator('.battle').waitFor();
  await anna.getByText('Ben ist jetzt dabei!').waitFor({ timeout: 10000 });

  schritt = 'Anna saugt, Ben sieht es';
  await anna.locator('.kachel', { hasText: 'Staubsaugen' }).click();
  await anna.locator('#hinweis', { hasText: 'Staubsaugen +5' }).waitFor();
  await ben.getByText('Anna: 🧹 Staubsaugen +5').waitFor({ timeout: 10000 });
  assert.equal(await ben.locator('.spieler .a .zahl').innerText(), '5');

  schritt = 'Küche mit Spanne';
  await anna.locator('.kachel', { hasText: 'Küche machen' }).click();
  await foto(anna, '05-spanne');
  await anna.getByRole('button', { name: '+10' }).click();
  await anna.waitForFunction(() => document.querySelector('.spieler .a .zahl')?.textContent === '15');

  schritt = 'Ben saugt und nimmt es zurück';
  await ben.locator('.kachel', { hasText: 'Staubsaugen' }).click();
  await ben.getByRole('button', { name: 'Rückgängig' }).click();
  await ben.getByText('Zurückgenommen.').waitFor();
  await ben.locator('.kachel', { hasText: 'Katzenklo' }).click();
  await ben.waitForFunction(() => document.querySelector('.spieler .b .zahl')?.textContent === '15');
  await anna.waitForFunction(() => document.querySelector('.spieler .b .zahl')?.textContent === '15', null, { timeout: 10000 });
  await foto(anna, '06-battle');

  schritt = 'Anna löst ein, Ben erfüllt';
  await anna.locator('#leiste').getByRole('button', { name: 'Einlösen' }).click();
  await anna.locator('.kachel', { hasText: 'Partner kocht für mich' }).click();
  await anna.locator('#blatt').getByRole('button', { name: 'Einlösen' }).click();
  await anna.getByText('Eingelöst! Ben ist dran.').waitFor();
  await anna.waitForFunction(() => document.querySelector('.guthaben .zahl')?.textContent === '0');
  await ben.locator('#leiste .marke').waitFor({ timeout: 10000 });
  await ben.locator('#leiste').getByRole('button', { name: /Einlösen/ }).click();
  await foto(ben, '07-offen-fuer-dich');
  await ben.getByRole('button', { name: 'Erledigt ✓' }).click();
  await anna.getByText('Ben hat „Partner kocht für mich“ erfüllt ✓').waitFor({ timeout: 10000 });

  schritt = 'Zu wenig Guthaben';
  await anna.locator('.kachel', { hasText: 'Partner kocht für mich' }).click();
  await anna.getByText(/Dir fehlen noch/).waitFor();

  schritt = 'Neue Aufgabe';
  await ben.locator('#leiste').getByRole('button', { name: 'Punkte' }).click();
  await ben.getByRole('button', { name: /Neue Aufgabe/ }).click();
  await ben.getByRole('button', { name: /Wäsche waschen/ }).click();
  await foto(ben, '08-editor');
  await ben.getByRole('button', { name: 'Speichern' }).click();
  await anna.locator('#leiste').getByRole('button', { name: 'Punkte' }).click();
  await anna.locator('.kachel', { hasText: 'Wäsche waschen' }).waitFor({ timeout: 10000 });

  schritt = 'Verlauf';
  await ben.locator('#leiste').getByRole('button', { name: 'Verlauf' }).click();
  const t = await text(ben);
  assert.ok(t.includes('zurückgenommen') && t.includes('Wer macht was'), 'Verlauf zeigt Zurückgenommenes und die Übersicht');
  await foto(ben, '09-verlauf');

  schritt = 'Offline erledigen, danach gesendet';
  await anna.context().setOffline(true);
  await anna.locator('.kachel', { hasText: 'Staubsaugen' }).click();
  await anna.getByText(/Kein Netz/).waitFor();
  await anna.locator('.offline').waitFor();
  await anna.context().setOffline(false);
  await anna.evaluate(() => window.dispatchEvent(new Event('online')));
  await ben.locator('#leiste').getByRole('button', { name: 'Punkte' }).click();
  await ben.waitForFunction(() => document.querySelector('.spieler .a .zahl')?.textContent === '20', null, { timeout: 15000 });

  schritt = 'Neu laden behält die Anmeldung';
  await anna.reload();
  await anna.locator('.battle').waitFor();

  schritt = 'Wiederherstellen auf neuem Handy';
  const neu = await handy('Anna neu');
  await neu.goto(basis);
  await neu.getByRole('button', { name: /Wiederherstellen/ }).click();
  await neu.getByLabel('Wiederherstellungs-Code').fill(rettung.toLowerCase());
  await neu.getByRole('button', { name: 'Wiederherstellen' }).click();
  await neu.locator('.battle').waitFor();
  await anna.getByText('Dieses Handy ist abgemeldet', { exact: false }).waitFor({ timeout: 10000 });

  const csp = fehler.filter((f) => /Content Security Policy|Refused/.test(f));
  assert.equal(csp.length, 0, 'CSP-Verstöße: ' + csp.join(' | '));
  const echteFehler = fehler.filter((f) => !/Failed to load resource|ERR_INTERNET_DISCONNECTED/.test(f));
  assert.equal(echteFehler.length, 0, 'Fehler in der Konsole: ' + echteFehler.join(' | '));
  console.log('Oberflächen-Test bestanden.');
} catch (e) {
  console.error(`Fehlgeschlagen bei „${schritt}“:`, e.message);
  console.error(fehler.join('\n'));
  process.exitCode = 1;
} finally {
  await browser.close();
  dev.kill();
  rmSync(daten, { recursive: true, force: true });
}
