#!/usr/bin/env node
'use strict';
/* Metamorphe Tests: Briefe ohne Soll-Werte prüfen.
   Jeder Brief wird verändert (umbrochen, Tabellen ohne „|“, Unicode-Varianten, Daten verschoben, Beträge verdoppelt …).
   Die Ausgabe der Engine muss sich dabei vorhersagbar verhalten: gleich bleiben oder genauso mitwandern.
   node werkzeuge/robust/metamorph.js <ordner> [<ordner> …] [--nur name,name] [--zeige name] [--json datei]
   Gezählt wird je Umformung: Briefe mit mindestens einem abweichenden Feld, und je Feld. */
const fs = require('fs'), path = require('path');
const E = require('../../src/engine.js');
const args = process.argv.slice(2);
const opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const ordner = args.filter((a, i) => !a.startsWith('--') && !['--nur', '--zeige', '--json'].includes(args[i - 1]));
const eng = E.erstelle();
const FELDER = ['briefdatum', 'briefart', 'frist', 'weitere_fristen', 'termin', 'betrag', 'zahlung', 'antrag'];

/* ---------- Hilfen: Datum und Betrag ---------- */
const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const p2 = n => String(n).padStart(2, '0');
function schiebeDatum(d, m, y, tage) { const t = new Date(Date.UTC(+y, +m - 1, +d) + tage * 864e5); return [t.getUTCDate(), t.getUTCMonth() + 1, t.getUTCFullYear()]; }
function schiebeText(text, tage) {
  text = text.replace(/\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b/g, (m0, d, m, y) => { if (+m > 12 || +d > 31) return m0; const [a, b, c] = schiebeDatum(d, m, y, tage); return p2(a) + '.' + p2(b) + '.' + c; });
  text = text.replace(new RegExp('\\b(\\d{1,2})\\.\\s?(' + MON.join('|') + ')\\s(\\d{4})\\b', 'g'), (m0, d, mn, y) => { const [a, b, c] = schiebeDatum(d, MON.indexOf(mn) + 1, y, tage); return a + '. ' + MON[b - 1] + ' ' + c; });
  return text;
}
const schiebeWert = (v, tage) => v == null ? v : Array.isArray(v) ? v.map(x => schiebeWert(x, tage)) : String(v).replace(/\b(\d{2})\.(\d{2})\.(\d{4})\b/g, (m0, d, m, y) => { const [a, b, c] = schiebeDatum(d, m, y, tage); return p2(a) + '.' + p2(b) + '.' + c; });
const zuZahl = s => +s.replace(/\./g, '').replace(',', '.');
const zuBetrag = x => { const [g, c] = x.toFixed(2).split('.'); return g.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + c; };
function skaliereText(text, f) { return text.replace(/(?<![\d.,])(\d{1,3}(?:\.\d{3})+|\d+),(\d{2})(?![\d])/g, (m0, a, b) => zuBetrag(zuZahl(a + ',' + b) * f)); }
const skaliereWert = (v, f) => v == null ? v : String(v).replace(/(\d{1,3}(?:\.\d{3})+|\d+),(\d{2})/, (m0) => zuBetrag(zuZahl(m0) * f));

/* ---------- Umformungen: [name, text→text, erwartet(baseline)→baseline] ---------- */
const gleich = r => r;
function umbrechen(text, w) {
  return text.split(/\n\s*\n/).map(a => { const z = a.split('\n'); if (z.some(l => l.includes('|'))) return a;
    const r = []; for (const l of z) { if (l.length <= w) { r.push(l); continue; } let cur = ''; for (const wd of l.split(/\s+/)) { if (cur && (cur + ' ' + wd).length > w) { r.push(cur); cur = wd; } else cur = cur ? cur + ' ' + wd : wd; } if (cur) r.push(cur); } return r.join('\n'); }).join('\n\n');
}
const UMFORMUNGEN = [
  /* Layout */
  ['umbruch_40', t => umbrechen(t, 40), gleich],
  ['umbruch_70', t => umbrechen(t, 70), gleich],
  ['ohne_leerzeilen', t => t.replace(/\n\s*\n/g, '\n'), gleich],
  ['doppelte_leerzeilen', t => t.replace(/\n\s*\n/g, '\n\n\n'), gleich],
  ['crlf', t => t.replace(/\r?\n/g, '\r\n'), gleich],
  ['einzug_tab', t => t.split('\n').map(l => l.trim() ? '\t' + l : l).join('\n'), gleich],
  ['tabelle_ohne_striche', t => t.split('\n').filter(l => !/^\s*[-=|+]{5,}\s*$/.test(l)).map(l => l.includes('|') ? l.replace(/\s*\|\s*/g, '   ').trim() : l).join('\n'), gleich],
  ['tabelle_einfach_leer', t => t.split('\n').filter(l => !/^\s*[-=|+]{5,}\s*$/.test(l)).map(l => l.includes('|') ? l.replace(/\s*\|\s*/g, ' ').trim() : l).join('\n'), gleich],
  /* Zeichen */
  ['nfd_umlaute', t => t.normalize('NFD'), gleich],
  ['nbsp', t => t.replace(/ (?=\d|EUR|€|Uhr)/g, ' '), gleich],
  ['typo_zeichen', t => t.replace(/"([^"\n]*)"/g, '„$1“').replace(/ - /g, ' – ').replace(/'/g, '’'), gleich],
  ['euro_zeichen', t => t.replace(/(\d,\d{2}) EUR\b/g, '$1 €'), gleich],
  ['paragraf_dollar', t => t.replace(/§/g, '$'), gleich],
  ['datum_semikolon', t => t.replace(/\bDatum:/g, 'Datum;'), gleich],
  ['datum_ohne_doppelpunkt', t => t.replace(/\bDatum:\s*/g, 'Datum '), gleich],
  ['kopf_zweispaltig', t => { const z = t.split('\n'); const i = z.findIndex(l => /^\s*Datum:/.test(l)); if (i < 1) return t; let j = i - 1; while (j >= 0 && !z[j].trim()) j--; if (j < 0) return t; z[j] = z[j] + '      ' + z[i].trim(); z.splice(i, 1); return z.join('\n'); }, gleich],
  /* Silbentrennung am Zeilenende: jedes 5. lange Wort im Fließtext wird getrennt umbrochen */
  ['trennstrich_zeilenende', t => { let i = 0; return t.split('\n').map(l => l.includes('|') ? l : l.replace(/\b([a-zäöüß]{4,})([a-zäöüß]{4,})\b/g, (m0, a, b) => (++i % 5 === 0 ? a + '-\n' + b : m0))).join('\n'); }, gleich],
  /* Inhalt */
  /* +28 Jahre: gleicher Kalender (Wochentage, Schaltjahre), nur bewegliche Feiertage weichen ab. Auch Jahreszahlen im Text wandern mit.
     Seit 0.12.6 zählen Feiertage bei berechneten Fristen: Abweichungen um Ostern, Himmelfahrt und Pfingsten sind hier erwartet. */
  ['jahre_plus_28', t => t.replace(/(?<![\d,])(20[0-4]\d)(?!\d|,\d)/g, (m0, y) => String(+y + 28)), (r) => mapJahre(r, 28)],
  /* daten_plus_7 ist absichtlich nicht dabei: Monatsenden, Feiertage und Jahrestermine („15.02.“) verschieben sich nicht gleichmäßig → viele Scheinbefunde */
  ['betraege_mal_2', t => skaliereText(t, 2), (r) => Object.assign({}, r, { betrag: skaliereWert(r.betrag, 2) })],
  ['betreff_versalien', t => t.replace(/^(Betreff:\s*)(.+)$/m, (m0, a, b) => a + b.toUpperCase()), gleich],
  ['betreff_ohne_etikett', t => t.replace(/^Betreff:\s*/m, ''), gleich],
  ['betreff_zweizeilig', t => t.replace(/^(Betreff:\s*)(.{25,}?)\s+(\S.{10,})$/m, '$1$2\n$3'), gleich],
  ['namen_tauschen', t => t.replace(/\b(Herrn?|Frau)\s+((?:Dr\.\s+)?)([A-ZÄÖÜ][a-zäöüß]+(?:[- ][A-ZÄÖÜ][a-zäöüß]+)?)\b/g, '$1 $2Erika Beispielfrau'), gleich],
];
function mapJahre(r, n) { const o = Object.assign({}, r); const f = v => v == null ? v : Array.isArray(v) ? v.map(f) : String(v).replace(/\b(\d{2}\.\d{2}\.)(\d{4})\b/g, (m0, a, y) => a + (+y + n)); for (const k of ['briefdatum', 'frist', 'weitere_fristen', 'termin']) o[k] = f(r[k]); return o; }
function mapDaten(r, tage) { const o = Object.assign({}, r); for (const k of ['briefdatum', 'frist', 'weitere_fristen', 'termin']) o[k] = schiebeWert(r[k], tage); return o; }

/* ---------- Lauf ---------- */
function dateien(d) { const out = []; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) out.push(...dateien(p)); else if (/\.txt$/.test(e.name)) out.push(p); } return out.sort(); }
const kurz = r => { const o = {}; for (const k of FELDER) o[k] = Array.isArray(r[k]) ? [...r[k]].sort() : r[k]; return o; };
const nur = opt('--nur') ? opt('--nur').split(',') : null;
const zeige = opt('--zeige');
const liste = ordner.flatMap(dateien);
const stat = {}; const faelle = [];
for (const datei of liste) {
  const text = fs.readFileSync(datei, 'utf8');
  let basis; try { basis = kurz(eng.brief(text)); } catch (e) { continue; }
  for (const [name, form, erwarte] of UMFORMUNGEN) {
    if (nur && !nur.includes(name)) continue;
    const t2 = form(text); if (t2 === text) { (stat[name] = stat[name] || { n: 0, verletzt: 0, felder: {}, unveraendert: 0 }).unveraendert++; continue; }
    const s = stat[name] = stat[name] || { n: 0, verletzt: 0, felder: {}, unveraendert: 0 };
    s.n++;
    let ist; try { ist = kurz(eng.brief(t2)); } catch (e) { ist = { absturz: e.message }; }
    const soll = kurz(erwarte(basis));
    const ab = FELDER.filter(k => JSON.stringify(soll[k]) !== JSON.stringify(ist[k]));
    if (ist.absturz) ab.push('absturz');
    if (ab.length) {
      s.verletzt++; for (const k of ab) s.felder[k] = (s.felder[k] || 0) + 1;
      faelle.push({ umformung: name, datei: path.relative(path.dirname(path.dirname(datei)), datei), felder: ab.map(k => ({ feld: k, erwartet: soll[k], ist: ist[k] })) });
      if (zeige === name) console.log(`${name} ${path.basename(datei)}: ` + ab.map(k => `${k} ${JSON.stringify(soll[k])}→${JSON.stringify(ist[k])}`).join('; '));
    }
  }
}
console.log(`Briefe: ${liste.length}`);
console.log('Umformung                 geprüft  verletzt  Felder');
for (const [k, s] of Object.entries(stat)) console.log(`${k.padEnd(26)}${String(s.n).padStart(6)}  ${String(s.verletzt).padStart(7)}   ${Object.entries(s.felder).sort((a, b) => b[1] - a[1]).map(([f, n]) => f + ' ' + n).join(', ')}`);
if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify({ stat, faelle }, null, 1));
