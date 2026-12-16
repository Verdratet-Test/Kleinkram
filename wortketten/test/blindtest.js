#!/usr/bin/env node
'use strict';
/* Blindtest: die Engine liest fremde Testbriefe, die beim Bauen der Regeln nicht angesehen wurden,
   und vergleicht ihre Zusammenfassung mit der Lösung.
   node test/blindtest.js [--zeige] [--ordner <pfad zu brief-engine/engine>]
   Vergleichsfelder: frist, termin, betrag, zahlung, antrag, briefdatum, briefart, weitere_fristen.
   Lösungen dürfen Listen sein (jede Antwort zählt), „*“ = beliebig. */
const path = require('path');
const E = require('../src/engine.js');
const args = process.argv.slice(2);
const oi = args.indexOf('--ordner');
const ordner = oi >= 0 ? args[oi + 1] : path.join(__dirname, '..', '..', 'brief-engine', 'engine');
const eng = E.erstelle(global.__WK_OPT || {});

const faelle = [];
try {
  const tf = require(path.join(ordner, 'paket', 'kleinkram-testfaelle.json'));
  for (const b of tf.briefe) {
    const e = b.erwartet;
    faelle.push({ id: 'T-' + b.id, text: b.text, soll: { frist: e.frist !== undefined ? e.frist : undefined, termin: e.termin, betrag: e.betrag, zahlung: e.zahlung, briefart: e.briefart === 'rueck' ? ['rueck'] : e.briefart } });
  }
} catch (x) { console.error('Testfälle nicht lesbar:', x.message); }
try {
  for (const b of require(path.join(ordner, 'zusatzbriefe.js'))) {
    const l = b.loesung;
    faelle.push({ id: 'Z-' + b.id, text: b.text, soll: { briefdatum: l.briefdatum, frist: l.frist, weitere_fristen: l.weitere_fristen, termin: l.termin, betrag: l.betrag, zahlung: l.zahlung, antrag: l.antrag, briefart: l.briefart } });
  }
} catch (x) { console.error('Zusatzbriefe nicht lesbar:', x.message); }

/* Diese Testfälle stammen aus einem älteren Schema. Umrechnung auf die heutige Ausgabe der Engine:
   – briefart: mitwirkung/erinnerung → aufforderung, rueck → zahlungsaufforderung, zahlung → zahlungsaufforderung
   – frist (alt) = Frist einer Handlung des Lesers → heute handlungsfrist (frist fällt heute auf die Widerspruchsfrist zurück)
   – weitere_fristen (alt) → heute frist + weitere_fristen
   – zahlung null (alt) = nichts zu zahlen → heute „nein“;  antrag ja/nein → bewilligt/abgelehnt;
     antrag null (alt) umfasst die neuen Werte unterlagen_erforderlich und in_bearbeitung (keine Entscheidung) */
const ARTEN = { zahlung: 'zahlungsaufforderung', rueck: 'zahlungsaufforderung', mitwirkung: 'aufforderung', einladung: 'einladung', anhoerung: 'anhoerung', mahnung: 'mahnung', erinnerung: 'aufforderung', bussgeld: 'bussgeldbescheid' };
const ALT = { antrag: { ja: 'bewilligt', nein: 'abgelehnt' } };
function istWert(feld, r) {
  if (feld === 'frist') return r.handlungsfrist;
  if (feld === 'weitere_fristen') return [r.frist, ...(r.weitere_fristen || [])].filter(Boolean);
  return r[feld];
}
function gleich(feld, soll, ist) {
  if (soll === '*') return true;
  if (Array.isArray(soll) && feld !== 'weitere_fristen') return soll.some(s => gleich(feld, s, ist));
  if (feld === 'weitere_fristen') { const s = [].concat(soll || []); return s.every(x => (ist || []).includes(x)); }
  if (feld === 'briefart') return soll === ist || ARTEN[soll] === ist || (soll === 'mahnung' && ist === 'zahlungsaufforderung');
  if (feld === 'zahlung' && soll == null) return ist == null || ist === 'nein';
  if (ALT[feld] && ALT[feld][soll]) return ALT[feld][soll] === ist;
  /* das alte Schema kannte bei antrag nur ja/nein/null: „unterlagen_erforderlich“ und „in_bearbeitung“ sind dort keine Entscheidung (null) */
  if (feld === 'antrag' && soll == null) return ist == null || ist === 'unterlagen_erforderlich' || ist === 'in_bearbeitung';
  if (soll == null) return ist == null;
  return String(soll) === String(ist);
}

const stat = {};
let ok = 0, n = 0;
for (const fa of faelle) {
  let r;
  try { r = eng.brief(fa.text); } catch (x) { r = { fehler: x.message }; }
  const zeilen = [];
  for (const [feld, soll] of Object.entries(fa.soll)) {
    if (soll === undefined) continue;
    const ist = istWert(feld, r);
    const g = gleich(feld, soll, ist);
    stat[feld] = stat[feld] || { ok: 0, n: 0 };
    stat[feld].n++; if (g) stat[feld].ok++;
    n++; if (g) ok++;
    if (!g) zeilen.push(`   ${feld}: soll ${JSON.stringify(soll)}  ist ${JSON.stringify(ist)}`);
  }
  if (args.includes('--zeige')) {
    console.log(`${zeilen.length ? '✗' : '✓'} ${fa.id}${r.fehler ? '  FEHLER ' + r.fehler : ''}`);
    if (zeilen.length) console.log(zeilen.join('\n'));
    if (args.includes('--aufgaben')) for (const a of r.aufgaben || []) console.log(`     · ${a.handlung} ${a.modal}${a.frist ? ' bis ' + a.frist : ''}`);
  }
}
console.log('\nFelder:');
for (const [k, v] of Object.entries(stat)) console.log(`  ${k.padEnd(16)} ${String(v.ok).padStart(3)}/${String(v.n).padEnd(3)} ${(100 * v.ok / v.n).toFixed(1)} %`);
console.log(`\nBriefe: ${faelle.length}, Felder richtig: ${ok}/${n} (${(100 * ok / n).toFixed(1)} %)`);
