// Spielt zwei Handys gegen einen lokalen Worker durch (wrangler dev, frische lokale D1).
// Aufruf: npm test
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const ordner = join(dirname(fileURLToPath(import.meta.url)), '..');
const daten = mkdtempSync(join(tmpdir(), 'paar-test-'));
const port = 8790 + Math.floor(Math.random() * 100);
const basis = `http://127.0.0.1:${port}`;
const wrangler = join(ordner, 'node_modules', '.bin', 'wrangler');

execFileSync(wrangler, ['d1', 'migrations', 'apply', 'paar-app', '--local', '--persist-to', daten], { cwd: ordner, stdio: 'ignore', env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' } });
const dev = spawn(wrangler, ['dev', '--port', String(port), '--ip', '127.0.0.1', '--persist-to', daten], { cwd: ordner, stdio: 'ignore', env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' } });

async function warten() {
  for (let i = 0; i < 120; i++) {
    try { if ((await fetch(basis + '/')).ok) return; } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('wrangler dev startet nicht');
}

async function api(token, methode, pfad, koerper) {
  const r = await fetch(basis + pfad, {
    method: methode,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: koerper ? JSON.stringify(koerper) : undefined,
  });
  return { status: r.status, d: await r.json() };
}

let geprueft = 0;
function ok(bed, text) { assert.ok(bed, text); geprueft++; }

try {
  await warten();

  // Anlegen
  const a = await api(null, 'POST', '/api/paar', { name: 'Anna' });
  ok(a.status === 201 && a.d.token && /^[A-Z2-9]{6}$/.test(a.d.kopplung.code), 'Paar anlegen');
  ok(/^([A-Z2-9]{4}-){3}[A-Z2-9]{4}$/.test(a.d.rettung), 'Rettungs-Code-Format');
  const A = a.d.token;

  let s = await api(A, 'GET', '/api/stand');
  ok(s.d.mitglieder.length === 1 && s.d.aufgaben.length === 4 && s.d.kopplung.code === a.d.kopplung.code, 'Stand allein');
  const staub = s.d.aufgaben.find((x) => x.titel === 'Staubsaugen');
  const kueche = s.d.aufgaben.find((x) => x.titel === 'Küche machen');
  const kochen = s.d.aufgaben.find((x) => x.art === 'ausgeben');

  // Ohne Partner kein Einlösen
  let r = await api(A, 'POST', '/api/buchungen', { id: crypto.randomUUID(), aufgabe_id: kochen.id });
  ok(r.status === 409 && r.d.fehler === 'kein_partner', 'Einlösen allein gesperrt');

  // Beitreten: falscher Code, richtiger Code (klein und mit Leerzeichen), zweimal derselbe Code
  r = await api(null, 'POST', '/api/beitreten', { code: 'ZZZZZZ', name: 'Ben' });
  ok(r.status === 404, 'falscher Code');
  const code = a.d.kopplung.code;
  const b = await api(null, 'POST', '/api/beitreten', { code: ' ' + code.slice(0, 3).toLowerCase() + ' ' + code.slice(3), name: 'Ben' });
  ok(b.status === 201 && b.d.token && b.d.rettung, 'Ben tritt bei');
  const B = b.d.token;
  r = await api(null, 'POST', '/api/beitreten', { code, name: 'Dritter' });
  ok(r.status === 404, 'Code nur einmal gültig');

  // Version: unverändert → gleich
  s = await api(A, 'GET', '/api/stand');
  ok(s.d.mitglieder.length === 2 && s.d.kopplung === null, 'zu zweit');
  const v = s.d.v;
  r = await api(B, 'GET', '/api/stand?v=' + v);
  ok(r.d.gleich === true, 'Version gleich');

  // Verdienen (doppelt gesendet zählt einmal), Bereich bei Küche
  const id1 = crypto.randomUUID();
  ok((await api(A, 'POST', '/api/buchungen', { id: id1, aufgabe_id: staub.id })).status === 201, 'Anna saugt');
  ok((await api(A, 'POST', '/api/buchungen', { id: id1, aufgabe_id: staub.id })).status === 200, 'doppelt gesendet');
  r = await api(A, 'POST', '/api/buchungen', { id: crypto.randomUUID(), aufgabe_id: kueche.id, punkte: 11 });
  ok(r.status === 400, 'Küche außerhalb des Bereichs');
  ok((await api(A, 'POST', '/api/buchungen', { id: crypto.randomUUID(), aufgabe_id: kueche.id, punkte: 10 })).status === 201, 'Küche 10');
  r = await api(B, 'GET', '/api/stand?v=' + v);
  ok(!r.d.gleich && r.d.mitglieder.find((m) => m.name === 'Anna').guthaben === 15, 'Ben sieht Annas 15 Punkte');

  // Einlösen: zu wenig (Ben hat 0), dann Anna löst ein
  r = await api(B, 'POST', '/api/buchungen', { id: crypto.randomUUID(), aufgabe_id: kochen.id });
  ok(r.status === 409 && r.d.fehlt === 15, 'Ben hat zu wenig');
  const idK = crypto.randomUUID();
  ok((await api(A, 'POST', '/api/buchungen', { id: idK, aufgabe_id: kochen.id })).status === 201, 'Anna löst ein');
  r = await api(A, 'POST', '/api/buchungen', { id: crypto.randomUUID(), aufgabe_id: kochen.id });
  ok(r.status === 409 && r.d.fehler === 'zu_wenig', 'kein zweites Mal ohne Guthaben');
  s = await api(A, 'GET', '/api/stand');
  ok(s.d.mitglieder.find((m) => m.name === 'Anna').guthaben === 0, 'Guthaben 0');

  // Niemand nimmt dem anderen etwas weg
  r = await api(B, 'POST', `/api/buchungen/${id1}/storno`);
  ok(r.status === 403, 'Ben kann Annas Eintrag nicht zurücknehmen');
  // Anna kann ihren Gefallen nicht selbst als erledigt markieren, Ben schon
  ok((await api(A, 'POST', `/api/buchungen/${idK}/erledigt`)).status === 409, 'eigener Gefallen nicht erledigbar');
  ok((await api(B, 'POST', `/api/buchungen/${idK}/erledigt`)).status === 200, 'Ben kocht');
  ok((await api(A, 'POST', `/api/buchungen/${idK}/storno`)).status === 409, 'Erfüllter Gefallen bleibt');
  ok((await api(A, 'POST', `/api/buchungen/${id1}/storno`)).status === 200, 'Anna nimmt Staubsaugen zurück');
  s = await api(A, 'GET', '/api/stand');
  ok(s.d.mitglieder.find((m) => m.name === 'Anna').guthaben === -5, 'Guthaben nach Zurücknehmen −5 (Gefallen war schon eingelöst)');

  // Aufgaben verwalten
  const neu = crypto.randomUUID();
  ok((await api(B, 'PUT', '/api/aufgaben/' + neu, { art: 'verdienen', titel: '  Wäsche   waschen ', symbol: '🧺', punkte: 4, punkte_bis: 6 })).status === 200, 'neue Aufgabe');
  ok((await api(A, 'PUT', '/api/aufgaben/' + neu, { titel: 'Wäsche', punkte: 5, punkte_bis: '' })).status === 200, 'Aufgabe ändern');
  ok((await api(A, 'PUT', '/api/aufgaben/' + neu, { titel: 'x', punkte: 0 })).status === 400, 'Punkte 0 abgelehnt');
  s = await api(B, 'GET', '/api/stand');
  const w = s.d.aufgaben.find((x) => x.id === neu);
  ok(w.titel === 'Wäsche' && w.punkte === 5 && w.punkte_bis === null && w.art === 'verdienen', 'Änderung gespeichert');
  ok((await api(A, 'DELETE', '/api/aufgaben/' + staub.id)).status === 200, 'Aufgabe entfernen');
  s = await api(B, 'GET', '/api/stand');
  ok(!s.d.aufgaben.some((x) => x.id === staub.id) && s.d.buchungen.some((x) => x.titel === 'Staubsaugen'), 'Verlauf bleibt');

  // Fremdes Paar kommt nicht an die Daten
  const c = await api(null, 'POST', '/api/paar', { name: 'Clara' });
  r = await api(c.d.token, 'PUT', '/api/aufgaben/' + neu, { titel: 'gekapert', punkte: 1 });
  ok(r.status === 404, 'fremde Aufgabe nicht änderbar');
  r = await api(c.d.token, 'POST', '/api/buchungen', { id: crypto.randomUUID(), aufgabe_id: neu });
  ok(r.status === 404, 'fremde Aufgabe nicht buchbar');
  ok((await api(c.d.token, 'POST', `/api/buchungen/${idK}/erledigt`)).status === 409, 'fremder Gefallen nicht erledigbar');

  // Wiederherstellen: neues Handy, altes abgemeldet
  r = await api(null, 'POST', '/api/wiederherstellen', { rettung: a.d.rettung.toLowerCase() });
  ok(r.status === 200 && r.d.token, 'Wiederherstellen');
  ok((await api(A, 'GET', '/api/stand')).status === 401, 'altes Handy abgemeldet');
  const A2 = r.d.token;
  ok((await api(A2, 'GET', '/api/stand')).d.ich === s.d.mitglieder[0].id, 'wieder Anna');

  // Name ändern, neuer Rettungs-Code ersetzt den alten, Abmelden
  ok((await api(A2, 'PUT', '/api/ich', { name: 'Anni' })).status === 200, 'umbenennen');
  const neueR = (await api(A2, 'POST', '/api/rettung')).d.rettung;
  ok((await api(null, 'POST', '/api/wiederherstellen', { rettung: a.d.rettung })).status === 404, 'alter Rettungs-Code ungültig');
  const A3 = (await api(null, 'POST', '/api/wiederherstellen', { rettung: neueR })).d.token;
  ok((await api(A3, 'POST', '/api/abmelden')).status === 200, 'abmelden');
  ok((await api(A3, 'GET', '/api/stand')).status === 401, 'nach Abmelden gesperrt');

  // Neuer Kopplungs-Code nur allein
  ok((await api(c.d.token, 'POST', '/api/kopplung')).status === 200, 'neuer Code allein');
  ok((await api(B, 'POST', '/api/kopplung')).status === 409, 'kein Code zu zweit');

  // Kaputte Eingaben
  ok((await api(null, 'POST', '/api/paar', { name: '' })).status === 400, 'leerer Name');
  ok((await api('x'.repeat(40), 'GET', '/api/stand')).status === 401, 'falscher Token');
  ok((await api(null, 'GET', '/api/gibtsnicht')).status === 401, 'unbekannt ohne Anmeldung');

  console.log(`Alles gut: ${geprueft} Prüfungen bestanden.`);
} catch (e) {
  console.error(`Fehler nach ${geprueft} Prüfungen:`, e.message);
  process.exitCode = 1;
} finally {
  dev.kill();
  rmSync(daten, { recursive: true, force: true });
}
