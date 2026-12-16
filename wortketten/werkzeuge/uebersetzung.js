#!/usr/bin/env node
'use strict';
/* Abdeckung der Übersetzung über viele Briefe messen und Sätze ansehen.
   node werkzeuge/uebersetzung.js ordner [ordner …] [--sprache tr] [--zeige 20] [--grund handlung_unbekannt]
   Zählt Aufgaben, sicher übersetzte, teilweise übersetzte und die Gründe für nicht übersetzte. */
const fs = require('fs'), path = require('path');
const W = require('../src/engine.js'), U = require('../src/uebersetzung.js');
const arg = process.argv.slice(2);
const opt = (n, d) => { const i = arg.indexOf(n); return i >= 0 ? arg[i + 1] : d; };
const ordner = arg.filter((a, i) => !a.startsWith('--') && !(i > 0 && arg[i - 1].startsWith('--')));
const sprache = opt('--sprache', 'de'), zeige = Number(opt('--zeige', 0)), nurGrund = opt('--grund', null);
const eng = W.erstelle(), ue = U.erstelle();
let briefe = 0, auf = 0, ok = 0, teil = 0; const gruende = {}, unbekannt = {}, beispiele = [];
for (const o of ordner) for (const f of fs.readdirSync(o).filter(x => x.endsWith('.txt')).sort()) {
  briefe++;
  const r = ue.uebersetze(eng.brief(fs.readFileSync(path.join(o, f), 'utf8')), sprache);
  auf += r.abdeckung.aufgaben; ok += r.abdeckung.uebersetzt; teil += r.abdeckung.teilweise;
  for (const s of r.saetze) {
    if (s.handlung === 'lastschrift') continue;
    if (!s.sicher) { gruende[s.grund] = (gruende[s.grund] || 0) + 1; if (s.grund === 'handlung_unbekannt') unbekannt[s.handlung] = (unbekannt[s.handlung] || 0) + 1; }
    if (nurGrund ? s.grund === nurGrund : true) beispiele.push({ f, s });
  }
}
const p = (a, b) => (100 * a / Math.max(1, b)).toFixed(1).replace('.', ',') + ' %';
console.log(`Briefe: ${briefe}, Aufgaben: ${auf}, übersetzt: ${ok} (${p(ok, auf)}), davon mit deutscher Bedingung/Liste: ${teil}`);
console.log('Nicht übersetzt:', Object.entries(gruende).map(([k, v]) => `${k} ${v}`).join(', ') || '–');
console.log('Unbekannte Handlungen:', Object.entries(unbekannt).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ') || '–');
if (zeige) {
  const st = beispiele.filter((x, i, l) => l.findIndex(y => (y.s.text || y.s.original) === (x.s.text || x.s.original)) === i);
  for (const { f, s } of st.slice(0, zeige)) console.log(`\n[${f}] ${s.handlung}${s.sicher ? '' : ' – NICHT: ' + s.grund}\n  DE: ${s.original}\n  →  ${s.text || '–'}${s.zeilen.length ? '\n     ' + s.zeilen.join(' | ') : ''}`);
}
