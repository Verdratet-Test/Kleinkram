#!/usr/bin/env node
'use strict';
/* Zeigt die Bedeutungsrahmen eines Textes kurz und lesbar.
   node werkzeuge/zeige.js "Bitte reichen Sie die Unterlagen bis zum 15.01.2027 ein."
   node werkzeuge/zeige.js --datei brief.txt   [--ketten]  [--json] */
const fs = require('fs');
const E = require('../src/engine.js');
const args = process.argv.slice(2);
const i = args.indexOf('--datei');
const text = i >= 0 ? fs.readFileSync(args[i + 1], 'utf8') : args.filter(a => !a.startsWith('--')).join(' ');
const eng = E.erstelle(global.__WK_OPT || {});

function kurz(f, tiefe = 0) {
  if (!f) return '';
  const r = f.rollen || {};
  const teile = [f.handlung + (f.verb && f.verb.toLowerCase() !== f.handlung ? `(${f.verb})` : ''), f.modal];
  if (f.negiert) teile.push('NEG');
  if (f.passiv) teile.push('passiv');
  if (f.zeit && f.zeit !== 'gegenwart') teile.push(f.zeit);
  for (const [k, v] of Object.entries(r)) teile.push(`${k}=${v && (v.glieder ? v.glieder.join('+') : v.kurz)}`);
  if (f.frist) teile.push('frist=' + (f.frist.bis || (f.frist.dauer ? f.frist.dauer.zahl + ' ' + f.frist.dauer.einheit : '') || (f.frist.sofort ? 'sofort' : '?')) + (f.frist.ab ? ' ab ' + f.frist.ab : ''));
  if (f.zeitangabe) teile.push('zeit=' + ['datum', 'ab', 'von', 'bis', 'zeitraum', 'monat'].filter(k => f.zeitangabe[k] != null).map(k => k + ':' + f.zeitangabe[k]).join(','));
  if (f.betrag != null) teile.push('betrag=' + (f.betrag / 100).toFixed(2));
  if (f.termin) teile.push('termin=' + [f.termin.datum, f.termin.uhrzeit].filter(Boolean).join(' '));
  if (f.zusatz) teile.push('[' + f.zusatz.join(',') + ']');
  if (f.wendung) teile.push('wendung:' + f.wendung);
  if (f.liste) teile.push('liste=' + f.liste.join(' | '));
  if (f.offen) teile.push('offen:' + f.offen.join(','));
  teile.push('s=' + f.sicherheit);
  let s = teile.join(' ');
  const ein = '\n' + '   '.repeat(tiefe + 1);
  for (const k of ['bedingung', 'bedingung_neg', 'folge_sonst', 'inhalt', 'zweck', 'grund', 'zeitbezug', 'folge', 'einraeumung']) if (f[k]) s += ein + k.toUpperCase() + ': ' + kurz(f[k], tiefe + 1);
  for (const a of f.alternative || []) s += ein + 'ODER: ' + kurz(a, tiefe + 1);
  for (const w of f.weitere || []) s += ein + w.feld.toUpperCase() + '+: ' + kurz(w.rahmen, tiefe + 1);
  return s;
}

if (args.includes('--ketten')) for (const z of eng.ketten(text)) console.log('  ' + z);
const erg = eng.analysiere(text);
if (args.includes('--json')) { console.log(JSON.stringify(erg, null, 1)); process.exit(0); }
for (const a of erg.abschnitte) {
  if (!a.rahmen.length && !args.includes('--alle')) continue;
  console.log('» ' + a.text);
  for (const f of a.rahmen) console.log('   ' + kurz(f));
}
module.exports = { kurz };
