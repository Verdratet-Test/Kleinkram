#!/usr/bin/env node
'use strict';
/* Satz-Schnappschüsse: die Rahmen jedes Satzes aller Briefe festhalten und nach einer Änderung vergleichen.
   Jeder Satz ist ein kostenloser Regressionstest ohne Soll-Werte: Was sich ändert, muss gewollt sein.
   node werkzeuge/robust/schnappschuss.js <ordner…> --schreibe stand.json
   node werkzeuge/robust/schnappschuss.js <ordner…> --vergleiche stand.json [--zeige 20] */
const fs = require('fs'), path = require('path');
const eng = require('../../src/engine.js').erstelle();
const args = process.argv.slice(2); const opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const ordner = args.filter((a, i) => !a.startsWith('--') && !['--schreibe', '--vergleiche', '--zeige'].includes(args[i - 1]));
function kurz(f) {
  if (!f) return '';
  const r = f.rollen || {}; const t = [f.handlung, f.modal]; if (f.negiert) t.push('NEG'); if (f.passiv) t.push('passiv');
  for (const [k, v] of Object.entries(r)) t.push(`${k}=${v && (v.glieder ? v.glieder.join('+') : v.kurz)}`);
  if (f.frist) t.push('frist=' + (f.frist.bis || (f.frist.dauer ? f.frist.dauer.zahl + ' ' + f.frist.dauer.einheit : '') || (f.frist.sofort ? 'sofort' : '?')));
  if (f.betrag != null) t.push('betrag=' + f.betrag); if (f.termin) t.push('termin=' + [f.termin.datum, f.termin.uhrzeit].filter(Boolean).join(' '));
  let s = t.join(' ');
  for (const k of ['bedingung', 'bedingung_neg', 'folge_sonst', 'inhalt', 'zweck', 'grund']) if (f[k]) s += ` {${k}: ${kurz(f[k])}}`;
  return s;
}
const stand = {};
for (const o of ordner) for (const f of fs.readdirSync(o).filter(f => f.endsWith('.txt')).sort()) {
  const text = fs.readFileSync(path.join(o, f), 'utf8'); const a = eng.analysiere(text);
  for (const ab of a.abschnitte) if (ab.rahmen && ab.rahmen.length) stand[path.basename(o) + '/' + f + ' » ' + String(ab.text).slice(0, 300)] = ab.rahmen.map(kurz).join(' ‖ ');
}
if (opt('--schreibe')) { fs.writeFileSync(opt('--schreibe'), JSON.stringify(stand, null, 0)); console.log(`${Object.keys(stand).length} Sätze geschrieben`); }
if (opt('--vergleiche')) {
  const alt = JSON.parse(fs.readFileSync(opt('--vergleiche'), 'utf8'));
  const geaendert = [], neu = [], weg = [];
  for (const [k, v] of Object.entries(stand)) { if (!(k in alt)) neu.push(k); else if (alt[k] !== v) geaendert.push(k); }
  for (const k of Object.keys(alt)) if (!(k in stand)) weg.push(k);
  console.log(`Sätze: ${Object.keys(stand).length}, geändert ${geaendert.length}, neu ${neu.length}, weggefallen ${weg.length}`);
  for (const k of geaendert.slice(0, +(opt('--zeige') || 10))) console.log(`\n${k}\n  vorher: ${alt[k]}\n  jetzt:  ${stand[k]}`);
}
