#!/usr/bin/env node
'use strict';
/* Stapellauf: viele Briefe auf einmal durch die Engine schicken und auswerten.
   node werkzeuge/stapel.js <ordner>                      alle .txt im Ordner (auch Unterordner)
   node werkzeuge/stapel.js <ordner> --soll soll.json     zusätzlich mit Soll-Werten vergleichen
   node werkzeuge/stapel.js <ordner> --aus bericht        schreibt bericht.json (alle Ergebnisse) und bericht.csv (eine Zeile je Brief)

   Soll-Datei: { "dateiname.txt": { "frist": "16.11.2026", "betrag": "482,40 EUR", "zahlung": "ja", "briefart": ["einladung", "bewilligung"],
                                    "weitere_fristen": ["18.11.2026"], "termin": "05.11.2026 10:15", "antrag": null, "briefdatum": "14.10.2026" } }
   Eine Liste bei einem Feld heißt: jeder dieser Werte zählt als richtig. Bei weitere_fristen müssen alle genannten Daten gefunden werden.
   Felder, die im Soll fehlen, werden nicht geprüft.

   Ausgewertet wird auch ohne Soll-Werte:
   – unbekannte Wörter (nach Häufigkeit): daraus wächst das Lexikon
   – offen-Marker (verb_unbekannt, bedeutung_mehrdeutig …) und unsichere Rahmen je Brief
   – Verteilung der Briefarten, Briefe ohne Briefdatum, Abstürze */
const fs = require('fs');
const path = require('path');
const E = require('../src/engine.js');

const args = process.argv.slice(2);
const opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const ordner = args.find((a, i) => !a.startsWith('--') && !['--soll', '--aus'].includes(args[i - 1]));
if (!ordner) { console.error('Aufruf: node werkzeuge/stapel.js <ordner> [--soll soll.json] [--aus bericht]'); process.exit(1); }
const soll = opt('--soll') ? JSON.parse(fs.readFileSync(opt('--soll'), 'utf8')) : null;

function dateien(d) {
  const out = [];
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) out.push(...dateien(p));
    else if (/\.txt$/i.test(e.name)) out.push(p);
  }
  return out.sort();
}

const eng = E.erstelle();
const liste = dateien(ordner);
const ergebnisse = [];
const unbekannt = new Map();
const offenZaehler = new Map();
const arten = new Map();
const felder = {};
let abstuerze = 0, ohneDatum = 0, msGesamt = 0;

function gleich(feld, s, ist) {
  if (feld === 'weitere_fristen') return [].concat(s || []).every(x => (ist || []).includes(x));
  if (Array.isArray(s)) return s.some(x => gleich(feld, x, ist));
  return s === ist;
}

for (const datei of liste) {
  const name = path.relative(ordner, datei);
  const text = fs.readFileSync(datei, 'utf8');
  const t0 = Date.now();
  let r;
  try { r = eng.brief(text); } catch (e) { abstuerze++; ergebnisse.push({ datei: name, fehler: e.message }); continue; }
  msGesamt += Date.now() - t0;
  /* unbekannte Wörter: weder im Lexikon noch als Kompositum zerlegbar */
  const gesehen = new Set();
  for (const a of eng.abschnitte(text)) for (const t of a.tokens) {
    if (t.art !== 'WORT' || t.t.length < 3 || gesehen.has(t.n)) continue;
    gesehen.add(t.n);
    if (!(eng.lex.lesarten(t.t) || []).length && !(eng.lex.lesarten(t.n) || []).length && t.art === 'WORT') unbekannt.set(t.t, (unbekannt.get(t.t) || 0) + 1);
  }
  /* unsichere Rahmen und offen-Marker */
  let rahmen = 0, unsicher = 0;
  const besuche = f => {
    if (!f || typeof f !== 'object' || f.handlung === undefined) return;
    rahmen++;
    if (f.sicherheit < 0.6) unsicher++;
    for (const o of f.offen || []) offenZaehler.set(o, (offenZaehler.get(o) || 0) + 1);
    for (const k of ['bedingung', 'bedingung_neg', 'folge_sonst', 'inhalt', 'grund', 'zweck']) besuche(f[k]);
    for (const x of f.alternative || []) besuche(x);
  };
  for (const a of r.analyse.abschnitte) for (const f of a.rahmen) besuche(f);
  arten.set(r.briefart, (arten.get(r.briefart) || 0) + 1);
  if (!r.briefdatum) ohneDatum++;
  const zeile = { datei: name, briefdatum: r.briefdatum, briefart: r.briefart, frist: r.frist, weitere_fristen: r.weitere_fristen, termin: r.termin,
    betrag: r.betrag, zahlung: r.zahlung, antrag: r.antrag, aufgaben: r.aufgaben.map(a => a.handlung + (a.frist ? '@' + a.frist : '') + (a.bedingt ? '?' : '')), rahmen, unsicher };
  if (soll && soll[name]) {
    zeile.falsch = [];
    for (const [k, v] of Object.entries(soll[name])) {
      felder[k] = felder[k] || { ok: 0, n: 0 };
      felder[k].n++;
      if (gleich(k, v, r[k])) felder[k].ok++; else zeile.falsch.push({ feld: k, soll: v, ist: r[k] });
    }
  }
  ergebnisse.push(zeile);
}

/* Bericht */
const pz = (a, b) => b ? (100 * a / b).toFixed(1).replace('.', ',') + ' %' : '–';
console.log(`Briefe: ${liste.length}, Abstürze: ${abstuerze}, ohne Briefdatum: ${ohneDatum}, Zeit je Brief: ${liste.length ? Math.round(msGesamt / liste.length) : 0} ms`);
console.log('\nBriefarten: ' + [...arten].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
const rs = ergebnisse.filter(e => e.rahmen);
const sumR = rs.reduce((s, e) => s + e.rahmen, 0), sumU = rs.reduce((s, e) => s + e.unsicher, 0);
console.log(`Rahmen: ${sumR}, davon unsicher: ${sumU} (${pz(sumU, sumR)})`);
console.log('offen-Marker: ' + [...offenZaehler].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
console.log('\nHäufigste unbekannte Wörter (Wort: Anzahl Briefe):');
console.log('  ' + [...unbekannt].sort((a, b) => b[1] - a[1]).slice(0, 60).map(([k, v]) => `${k}: ${v}`).join(', '));
if (soll) {
  let ok = 0, n = 0;
  console.log('\nVergleich mit Soll-Werten:');
  for (const [k, v] of Object.entries(felder)) { ok += v.ok; n += v.n; console.log(`  ${k.padEnd(16)} ${v.ok}/${v.n}  ${pz(v.ok, v.n)}`); }
  console.log(`  ${'gesamt'.padEnd(16)} ${ok}/${n}  ${pz(ok, n)}`);
  const ohneSoll = liste.filter(d => !soll[path.relative(ordner, d)]).length;
  if (ohneSoll) console.log(`  (${ohneSoll} Briefe ohne Soll-Werte)`);
  const falsch = ergebnisse.filter(e => e.falsch && e.falsch.length);
  if (falsch.length) {
    console.log('\nFalsche Felder:');
    for (const e of falsch) console.log(`  ${e.datei}: ` + e.falsch.map(f => `${f.feld} soll ${JSON.stringify(f.soll)} ist ${JSON.stringify(f.ist)}`).join('; '));
  }
}
const aus = opt('--aus');
if (aus) {
  fs.writeFileSync(aus + '.json', JSON.stringify({ ergebnisse, unbekannt: Object.fromEntries([...unbekannt].sort((a, b) => b[1] - a[1])) }, null, 1));
  const spalten = ['datei', 'briefdatum', 'briefart', 'frist', 'weitere_fristen', 'termin', 'betrag', 'zahlung', 'antrag', 'aufgaben', 'rahmen', 'unsicher', 'falsch'];
  const zelle = v => { const s = v == null ? '' : Array.isArray(v) ? v.map(x => typeof x === 'object' ? x.feld : x).join(' ') : String(v); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  fs.writeFileSync(aus + '.csv', [spalten.join(';'), ...ergebnisse.map(e => spalten.map(k => zelle(e[k])).join(';'))].join('\n'));
  console.log(`\nGeschrieben: ${aus}.json, ${aus}.csv`);
}
