// Paar-App – Schnittstelle (Cloudflare Worker + D1)
//
// Alles unter /api/* landet hier, alle anderen Pfade liefern die Dateien aus public/.
// Anmeldung ohne Passwort: Jedes Handy hat einen langen Geräte-Schlüssel (Bearer-Token).
// In der Datenbank liegen von Geräte-Schlüsseln und Wiederherstellungs-Codes nur SHA-256-Werte.

const TAG = 24 * 60 * 60 * 1000;
const KOPPLUNG_GUELTIG = 7 * TAG;   // so lange gilt der 6-stellige Code, bis der Partner da ist
const VERLAUF_TAGE = 70;            // laufender und letzter Monat, mit Puffer
const STORNO_TAGE = 31;             // eigene Einträge lassen sich so lange zurücknehmen
const MAX_AUFGABEN = 100;
const MAX_KOERPER = 8 * 1024;

// Ohne I, L, O, 0, 1: nichts, was man beim Abtippen verwechselt
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

const VORLAGEN = [
  { art: 'verdienen', symbol: '🧹', titel: 'Staubsaugen', punkte: 5 },
  { art: 'verdienen', symbol: '🍽️', titel: 'Küche machen', punkte: 5, punkte_bis: 10 },
  { art: 'verdienen', symbol: '🐈', titel: 'Katzenklo säubern', punkte: 15 },
  { art: 'ausgeben', symbol: '🍝', titel: 'Partner kocht für mich', punkte: 15 },
];

class Fehler extends Error {
  constructor(status, code, text, extra) {
    super(text);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try {
      return await route(request, env, url);
    } catch (e) {
      if (e instanceof Fehler) return json({ fehler: e.code, text: e.message, ...e.extra }, e.status);
      console.error(e);
      return json({ fehler: 'server', text: 'Da ist auf dem Server etwas schiefgelaufen.' }, 500);
    }
  },
};

async function route(request, env, url) {
  const db = env.DB;
  const pfad = url.pathname.replace(/\/+$/, '');
  const m = request.method;

  // Ohne Anmeldung
  if (m === 'POST' && pfad === '/api/paar') return paarAnlegen(db, await koerper(request));
  if (m === 'POST' && pfad === '/api/beitreten') return beitreten(db, await koerper(request));
  if (m === 'POST' && pfad === '/api/wiederherstellen') return wiederherstellen(db, await koerper(request));

  const ich = await anmelden(db, request);

  if (m === 'GET' && pfad === '/api/stand') return stand(db, ich, url.searchParams.get('v'));
  if (m === 'POST' && pfad === '/api/buchungen') return buchen(db, ich, await koerper(request));

  let t = pfad.match(/^\/api\/buchungen\/([\w-]{8,64})\/(storno|erledigt)$/);
  if (m === 'POST' && t) return t[2] === 'storno' ? stornieren(db, ich, t[1]) : erledigen(db, ich, t[1]);

  t = pfad.match(/^\/api\/aufgaben\/([\w-]{8,64})$/);
  if (m === 'PUT' && t) return aufgabeSpeichern(db, ich, t[1], await koerper(request));
  if (m === 'DELETE' && t) return aufgabeEntfernen(db, ich, t[1]);

  if (m === 'PUT' && pfad === '/api/ich') return umbenennen(db, ich, await koerper(request));
  if (m === 'POST' && pfad === '/api/rettung') return neueRettung(db, ich);
  if (m === 'POST' && pfad === '/api/kopplung') return neueKopplung(db, ich);
  if (m === 'POST' && pfad === '/api/abmelden') return abmelden(db, ich);

  throw new Fehler(404, 'unbekannt', 'Diese Adresse gibt es nicht.');
}

// ---------- Paar anlegen, beitreten, wiederherstellen ----------

async function paarAnlegen(db, k) {
  const name = pruefeName(k.name);
  const jetzt = Date.now();
  const paarId = crypto.randomUUID();
  const mitgliedId = crypto.randomUUID();
  const token = neuerToken();
  const rettung = neueRettungsCode();

  for (let versuch = 0; ; versuch++) {
    const code = zufallsCode(6);
    const bis = jetzt + KOPPLUNG_GUELTIG;
    const befehle = [
      db.prepare('INSERT INTO paare (id, kopplung_code, kopplung_bis, erstellt) VALUES (?, ?, ?, ?)')
        .bind(paarId, code, bis, jetzt),
      db.prepare('INSERT INTO mitglieder (id, paar_id, name, rettung_hash, erstellt) VALUES (?, ?, ?, ?, ?)')
        .bind(mitgliedId, paarId, name, await sha256(normCode(rettung)), jetzt),
      db.prepare('INSERT INTO geraete (token_hash, mitglied_id, erstellt) VALUES (?, ?, ?)')
        .bind(await sha256(token), mitgliedId, jetzt),
      ...VORLAGEN.map((v, i) =>
        db.prepare(`INSERT INTO aufgaben (id, paar_id, art, titel, symbol, punkte, punkte_bis, reihenfolge, erstellt)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
          .bind(crypto.randomUUID(), paarId, v.art, v.titel, v.symbol, v.punkte, v.punkte_bis ?? null, i, jetzt)),
    ];
    try {
      await db.batch(befehle);
      return json({ token, rettung, kopplung: { code, bis } }, 201);
    } catch (e) {
      // Sehr selten: derselbe Kopplungs-Code ist gerade schon vergeben → neuer Code
      if (versuch < 3 && /UNIQUE/i.test(String(e))) continue;
      throw e;
    }
  }
}

async function beitreten(db, k) {
  const name = pruefeName(k.name);
  const code = normCode(k.code);
  if (code.length !== 6) throw new Fehler(400, 'code_falsch', 'Der Code hat sechs Zeichen.');
  const jetzt = Date.now();

  const paar = await db.prepare('SELECT id, kopplung_bis FROM paare WHERE kopplung_code = ?').bind(code).first();
  if (!paar) throw new Fehler(404, 'code_falsch', 'Diesen Code kennen wir nicht. Bitte noch einmal genau abtippen.');
  if (paar.kopplung_bis < jetzt) throw new Fehler(410, 'code_abgelaufen', 'Der Code ist abgelaufen. Lass dir einen neuen zeigen.');

  // Code genau einmal einlösen – auch wenn zwei Handys gleichzeitig beitreten wollen
  const r = await db.prepare(`UPDATE paare SET kopplung_code = NULL, kopplung_bis = NULL, version = version + 1
                              WHERE id = ? AND kopplung_code = ?
                                AND (SELECT COUNT(*) FROM mitglieder WHERE paar_id = paare.id) = 1`)
    .bind(paar.id, code).run();
  if (!r.meta.changes) throw new Fehler(409, 'schon_gekoppelt', 'Zu diesem Code gehören schon zwei Handys.');

  const mitgliedId = crypto.randomUUID();
  const token = neuerToken();
  const rettung = neueRettungsCode();
  await db.batch([
    db.prepare('INSERT INTO mitglieder (id, paar_id, name, rettung_hash, erstellt) VALUES (?, ?, ?, ?, ?)')
      .bind(mitgliedId, paar.id, name, await sha256(normCode(rettung)), jetzt),
    db.prepare('INSERT INTO geraete (token_hash, mitglied_id, erstellt) VALUES (?, ?, ?)')
      .bind(await sha256(token), mitgliedId, jetzt),
  ]);
  return json({ token, rettung }, 201);
}

async function wiederherstellen(db, k) {
  const code = normCode(k.rettung);
  if (code.length !== 16) throw new Fehler(400, 'rettung_falsch', 'Der Wiederherstellungs-Code hat 16 Zeichen.');
  const mitglied = await db.prepare('SELECT id, paar_id FROM mitglieder WHERE rettung_hash = ?')
    .bind(await sha256(code)).first();
  if (!mitglied) throw new Fehler(404, 'rettung_falsch', 'Diesen Wiederherstellungs-Code kennen wir nicht.');

  // Das alte (kaputte oder verlorene) Handy wird dabei abgemeldet
  const token = neuerToken();
  await db.batch([
    db.prepare('DELETE FROM geraete WHERE mitglied_id = ?').bind(mitglied.id),
    db.prepare('INSERT INTO geraete (token_hash, mitglied_id, erstellt) VALUES (?, ?, ?)')
      .bind(await sha256(token), mitglied.id, Date.now()),
  ]);
  return json({ token });
}

// ---------- Angemeldet ----------

async function anmelden(db, request) {
  const kopf = request.headers.get('Authorization') || '';
  const token = kopf.startsWith('Bearer ') ? kopf.slice(7).trim() : '';
  if (token.length < 20) throw new Fehler(401, 'abgemeldet', 'Dieses Handy ist nicht angemeldet.');
  const tokenHash = await sha256(token);
  const ich = await db.prepare(`SELECT m.id, m.name, m.paar_id, p.version
                                FROM geraete g JOIN mitglieder m ON m.id = g.mitglied_id JOIN paare p ON p.id = m.paar_id
                                WHERE g.token_hash = ?`).bind(tokenHash).first();
  if (!ich) throw new Fehler(401, 'abgemeldet', 'Dieses Handy ist abgemeldet.');
  ich.tokenHash = tokenHash;
  return ich;
}

async function stand(db, ich, v) {
  // Nichts geändert seit dem letzten Abruf: nur die Versionsnummer zurück
  if (v && Number(v) === ich.version) return json({ v: ich.version, gleich: true });

  const ab = Date.now() - VERLAUF_TAGE * TAG;
  const [paar, mitglieder, aufgaben, buchungen, guthaben] = await db.batch([
    db.prepare('SELECT version, kopplung_code, kopplung_bis FROM paare WHERE id = ?').bind(ich.paar_id),
    db.prepare('SELECT id, name FROM mitglieder WHERE paar_id = ? ORDER BY erstellt').bind(ich.paar_id),
    db.prepare(`SELECT id, art, titel, symbol, punkte, punkte_bis FROM aufgaben
                WHERE paar_id = ? AND archiviert = 0 ORDER BY reihenfolge, erstellt`).bind(ich.paar_id),
    db.prepare(`SELECT id, mitglied_id, aufgabe_id, art, titel, symbol, punkte, zeit, storniert, erledigt FROM buchungen
                WHERE paar_id = ? AND (zeit >= ? OR (art = 'ausgeben' AND erledigt IS NULL AND storniert = 0))
                ORDER BY zeit DESC LIMIT 2000`).bind(ich.paar_id, ab),
    db.prepare(`SELECT mitglied_id, SUM(punkte) AS summe FROM buchungen
                WHERE paar_id = ? AND storniert = 0 GROUP BY mitglied_id`).bind(ich.paar_id),
  ]);
  const p = paar.results[0];
  const summen = Object.fromEntries(guthaben.results.map((g) => [g.mitglied_id, g.summe]));
  const offen = p.kopplung_code && p.kopplung_bis > Date.now();
  return json({
    v: p.version,
    ich: ich.id,
    mitglieder: mitglieder.results.map((x) => ({ ...x, guthaben: summen[x.id] || 0 })),
    aufgaben: aufgaben.results,
    buchungen: buchungen.results,
    kopplung: offen ? { code: p.kopplung_code, bis: p.kopplung_bis } : null,
    jetzt: Date.now(),
  });
}

async function buchen(db, ich, k) {
  const id = String(k.id || '');
  if (!/^[\w-]{8,64}$/.test(id)) throw new Fehler(400, 'eingabe', 'Ungültige Buchungs-ID.');
  const a = await db.prepare('SELECT * FROM aufgaben WHERE id = ? AND paar_id = ? AND archiviert = 0')
    .bind(String(k.aufgabe_id || ''), ich.paar_id).first();
  if (!a) {
    if (await schonGebucht(db, id, ich)) return json({ ok: true });
    throw new Fehler(404, 'aufgabe_weg', 'Diese Aufgabe gibt es nicht mehr.');
  }
  const jetzt = Date.now();

  if (a.art === 'verdienen') {
    let punkte = a.punkte;
    if (a.punkte_bis && k.punkte != null) {
      punkte = Number(k.punkte);
      if (!Number.isInteger(punkte) || punkte < a.punkte || punkte > a.punkte_bis)
        throw new Fehler(400, 'eingabe', `Punkte müssen zwischen ${a.punkte} und ${a.punkte_bis} liegen.`);
    }
    // INSERT OR IGNORE: schickt das Handy denselben Eintrag nach einem Funkloch noch einmal, zählt er nur einmal
    const r = await db.prepare(`INSERT OR IGNORE INTO buchungen (id, paar_id, mitglied_id, aufgabe_id, art, titel, symbol, punkte, zeit)
                                VALUES (?, ?, ?, ?, 'verdienen', ?, ?, ?, ?)`)
      .bind(id, ich.paar_id, ich.id, a.id, a.titel, a.symbol, punkte, jetzt).run();
    if (r.meta.changes) await hochzaehlen(db, ich);
    return json({ ok: true }, r.meta.changes ? 201 : 200);
  }

  // Ausgeben: nur mit Partner und nur mit genug Guthaben (in einem Schritt geprüft und gebucht)
  const anzahl = await db.prepare('SELECT COUNT(*) AS n FROM mitglieder WHERE paar_id = ?').bind(ich.paar_id).first('n');
  if (anzahl < 2) throw new Fehler(409, 'kein_partner', 'Einlösen geht erst, wenn dein Partner dabei ist.');
  const r = await db.prepare(`INSERT INTO buchungen (id, paar_id, mitglied_id, aufgabe_id, art, titel, symbol, punkte, zeit)
                              SELECT ?, ?, ?, ?, 'ausgeben', ?, ?, ?, ?
                              WHERE NOT EXISTS (SELECT 1 FROM buchungen WHERE id = ?)
                                AND (SELECT COALESCE(SUM(punkte), 0) FROM buchungen WHERE mitglied_id = ? AND storniert = 0) >= ?`)
    .bind(id, ich.paar_id, ich.id, a.id, a.titel, a.symbol, -a.punkte, jetzt, id, ich.id, a.punkte).run();
  if (r.meta.changes) {
    await hochzaehlen(db, ich);
    return json({ ok: true }, 201);
  }
  if (await schonGebucht(db, id, ich)) return json({ ok: true });
  const hab = await db.prepare('SELECT COALESCE(SUM(punkte), 0) AS s FROM buchungen WHERE mitglied_id = ? AND storniert = 0')
    .bind(ich.id).first('s');
  throw new Fehler(409, 'zu_wenig', `Dir fehlen noch ${a.punkte - hab} Punkte.`, { fehlt: a.punkte - hab });
}

async function schonGebucht(db, id, ich) {
  return !!(await db.prepare('SELECT 1 AS x FROM buchungen WHERE id = ? AND mitglied_id = ?').bind(id, ich.id).first());
}

async function stornieren(db, ich, id) {
  const b = await db.prepare('SELECT mitglied_id, zeit, storniert, erledigt FROM buchungen WHERE id = ? AND paar_id = ?')
    .bind(id, ich.paar_id).first();
  if (!b) throw new Fehler(404, 'nicht_gefunden', 'Diesen Eintrag gibt es nicht.');
  // Zurücknehmen geht nur bei eigenen Einträgen – niemand zieht dem anderen Punkte ab
  if (b.mitglied_id !== ich.id) throw new Fehler(403, 'nicht_deins', 'Nur eigene Einträge lassen sich zurücknehmen.');
  if (b.storniert) return json({ ok: true });
  if (b.erledigt) throw new Fehler(409, 'schon_erledigt', 'Der Gefallen ist schon erfüllt und lässt sich nicht mehr zurücknehmen.');
  if (b.zeit < Date.now() - STORNO_TAGE * TAG) throw new Fehler(409, 'zu_alt', 'Einträge lassen sich nur einen Monat lang zurücknehmen.');
  await db.prepare('UPDATE buchungen SET storniert = 1 WHERE id = ?').bind(id).run();
  await hochzaehlen(db, ich);
  return json({ ok: true });
}

async function erledigen(db, ich, id) {
  const r = await db.prepare(`UPDATE buchungen SET erledigt = ?
                              WHERE id = ? AND paar_id = ? AND mitglied_id <> ? AND art = 'ausgeben'
                                AND storniert = 0 AND erledigt IS NULL`)
    .bind(Date.now(), id, ich.paar_id, ich.id).run();
  if (!r.meta.changes) throw new Fehler(409, 'nicht_offen', 'Dieser Gefallen ist nicht (mehr) offen.');
  await hochzaehlen(db, ich);
  return json({ ok: true });
}

async function aufgabeSpeichern(db, ich, id, k) {
  const art = k.art === 'ausgeben' ? 'ausgeben' : 'verdienen';
  const titel = String(k.titel || '').trim().replace(/\s+/g, ' ');
  if (!titel || titel.length > 60) throw new Fehler(400, 'eingabe', 'Der Name braucht 1 bis 60 Zeichen.');
  const symbol = [...String(k.symbol || '')].slice(0, 4).join('');
  const punkte = Number(k.punkte);
  if (!Number.isInteger(punkte) || punkte < 1 || punkte > 999) throw new Fehler(400, 'eingabe', 'Punkte: eine ganze Zahl von 1 bis 999.');
  let bis = k.punkte_bis == null || k.punkte_bis === '' ? null : Number(k.punkte_bis);
  if (art === 'ausgeben' || bis === punkte) bis = null;
  if (bis !== null && (!Number.isInteger(bis) || bis < punkte || bis > 999))
    throw new Fehler(400, 'eingabe', '„Bis“ muss größer sein als die Punkte und höchstens 999.');

  const anzahl = await db.prepare('SELECT COUNT(*) AS n FROM aufgaben WHERE paar_id = ? AND archiviert = 0').bind(ich.paar_id).first('n');
  const r = await db.prepare(`INSERT INTO aufgaben (id, paar_id, art, titel, symbol, punkte, punkte_bis, reihenfolge, erstellt)
                              SELECT ?, ?, ?, ?, ?, ?, ?, (SELECT COALESCE(MAX(reihenfolge), 0) + 1 FROM aufgaben WHERE paar_id = ?), ?
                              WHERE ? < ? OR EXISTS (SELECT 1 FROM aufgaben WHERE id = ?)
                              ON CONFLICT(id) DO UPDATE SET titel = excluded.titel, symbol = excluded.symbol,
                                punkte = excluded.punkte, punkte_bis = excluded.punkte_bis
                              WHERE aufgaben.paar_id = excluded.paar_id AND aufgaben.archiviert = 0`)
    .bind(id, ich.paar_id, art, titel, symbol, punkte, bis, ich.paar_id, Date.now(), anzahl, MAX_AUFGABEN, id).run();
  if (!r.meta.changes) {
    if (anzahl >= MAX_AUFGABEN) throw new Fehler(409, 'zu_viele', `Mehr als ${MAX_AUFGABEN} Einträge gehen nicht.`);
    throw new Fehler(404, 'nicht_gefunden', 'Diesen Eintrag gibt es nicht.');
  }
  await hochzaehlen(db, ich);
  return json({ ok: true });
}

async function aufgabeEntfernen(db, ich, id) {
  // Nur ausblenden: Der Verlauf behält seine Einträge mit Namen und Punkten
  const r = await db.prepare('UPDATE aufgaben SET archiviert = 1 WHERE id = ? AND paar_id = ? AND archiviert = 0')
    .bind(id, ich.paar_id).run();
  if (r.meta.changes) await hochzaehlen(db, ich);
  return json({ ok: true });
}

async function umbenennen(db, ich, k) {
  const name = pruefeName(k.name);
  await db.prepare('UPDATE mitglieder SET name = ? WHERE id = ?').bind(name, ich.id).run();
  await hochzaehlen(db, ich);
  return json({ ok: true });
}

async function neueRettung(db, ich) {
  const rettung = neueRettungsCode();
  await db.prepare('UPDATE mitglieder SET rettung_hash = ? WHERE id = ?').bind(await sha256(normCode(rettung)), ich.id).run();
  return json({ rettung });
}

async function neueKopplung(db, ich) {
  const bis = Date.now() + KOPPLUNG_GUELTIG;
  for (let versuch = 0; ; versuch++) {
    const code = zufallsCode(6);
    try {
      const r = await db.prepare(`UPDATE paare SET kopplung_code = ?, kopplung_bis = ?, version = version + 1
                                  WHERE id = ? AND (SELECT COUNT(*) FROM mitglieder WHERE paar_id = paare.id) = 1`)
        .bind(code, bis, ich.paar_id).run();
      if (!r.meta.changes) throw new Fehler(409, 'schon_gekoppelt', 'Ihr seid schon zu zweit.');
      return json({ kopplung: { code, bis } });
    } catch (e) {
      if (versuch < 3 && /UNIQUE/i.test(String(e))) continue;
      throw e;
    }
  }
}

async function abmelden(db, ich) {
  await db.prepare('DELETE FROM geraete WHERE token_hash = ?').bind(ich.tokenHash).run();
  return json({ ok: true });
}

// ---------- Hilfen ----------

function hochzaehlen(db, ich) {
  return db.prepare('UPDATE paare SET version = version + 1 WHERE id = ?').bind(ich.paar_id).run();
}

async function koerper(request) {
  const text = await request.text();
  if (text.length > MAX_KOERPER) throw new Fehler(413, 'zu_gross', 'Anfrage zu groß.');
  try {
    const k = JSON.parse(text || '{}');
    if (k && typeof k === 'object') return k;
  } catch {}
  throw new Fehler(400, 'eingabe', 'Anfrage nicht lesbar.');
}

function pruefeName(n) {
  const name = String(n || '').trim().replace(/\s+/g, ' ');
  if (!name || [...name].length > 30) throw new Fehler(400, 'eingabe', 'Der Name braucht 1 bis 30 Zeichen.');
  return name;
}

function normCode(c) {
  return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function zufallsCode(laenge) {
  // Gleichverteilt: Bytes ab 248 verwerfen (248 = 8 × 31)
  let code = '';
  while (code.length < laenge) {
    for (const b of crypto.getRandomValues(new Uint8Array(laenge * 2))) {
      if (b < 248 && code.length < laenge) code += ALPHABET[b % 31];
    }
  }
  return code;
}

function neueRettungsCode() {
  return zufallsCode(16).match(/.{4}/g).join('-');
}

function neuerToken() {
  const b = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function sha256(text) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function json(daten, status = 200) {
  return new Response(JSON.stringify(daten), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
