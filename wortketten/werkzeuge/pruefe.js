#!/usr/bin/env node
'use strict';
/* Prüft alle Datendateien.
   node werkzeuge/pruefe.js                    – alles prüfen (Lexikon und Ketten)
   node werkzeuge/pruefe.js --datei X.json     – nur diese Datei streng prüfen (Lexikon oder Ketten)
   node werkzeuge/pruefe.js --formen Wort      – alle berechneten Formen eines Lexikon-Eintrags zeigen
   node werkzeuge/pruefe.js --lesarten Wort    – wie wird eine Wortform verstanden?
   node werkzeuge/pruefe.js --kette "Text"     – welche Wortketten erkennt die Engine in diesem Text? */
const path = require('path');
const { ladeDaten } = require('../src/laden.js');
const L = require('../src/lexikon.js');
const M = require('../src/merkmale.js');

const args = process.argv.slice(2);
const opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };

const daten = ladeDaten();
const lex = L.baueLexikon(daten.lexikon);
let fehler = 0, warnungen = 0;
const F = (datei, m) => { fehler++; console.log('✗ ' + datei + ': ' + m); };
const W = (datei, m) => { warnungen++; if (!args.includes('--leise')) console.log('⚠ ' + datei + ': ' + m); };

const FELDER = {
  alle: ['g', 'wa', 'bed', 'beschreibung', 'typ', 'uebersetzung', 'quelle', 'hinweis', 'beispiel'],
  N: ['genus', 'gen', 'pl', 'schwach', 'obl', 'adj', 'nur_pl', 'nur_sg', 'zu'],
  V: ['teil', 'stark', 'hilfs', 'rahmen', 'formen', 'vollstaendig', 'ge', 'modalverb', 'refl'],
  ADJ: ['stamm', 'zu', 'logik'],
  ADV: ['logik'], NEG: ['logik'], PTK: [], KONJ: ['logik'], SUBJ: ['logik'],
  PRAEP: ['kasus', 'praep', 'kng'],
  ART: ['formen', 'flexion', 'def', 'neg', 'besitz', 'gross'],
  PRON: ['formen', 'pn', 'ref', 'gross', 'rel', 'neg'],
  ZAHLWORT: ['zahl'],
  NAME: ['genus'],
  WENDUNG: ['verb', 'kern', 'rollen', 'typen', 'modal']
};
const MODALE = ['pflicht', 'keine_pflicht', 'aufforderung', 'empfehlung', 'erlaubnis', 'verbot', 'moeglichkeit', 'unmoeglich', 'ankuendigung',
  'tatsache', 'versuch', 'bereitschaft', 'bitte', 'frist'];
const SLOT = /^(nom|akk|dat|gen|zu|dass|ob|w|[a-zäöüß]+\+(akk|dat|gen))$/;

function pruefeRahmen(datei, wo, r, mitTeil) {
  if (!r.bed || !/^[a-z0-9_äöüß]+$/.test(r.bed)) F(datei, `${wo}: rahmen.bed fehlt oder ist nicht klein_mit_unterstrich`);
  if (!r.beschreibung) W(datei, `${wo}: rahmen.beschreibung fehlt`);
  for (const [slot, rolle] of Object.entries(r.rollen || {})) {
    if (!SLOT.test(slot)) F(datei, `${wo}: unbekannter Platz „${slot}“ (erlaubt: nom, akk, dat, gen, zu, dass, ob, präp+kasus wie an+akk)`);
    if (!L.ROLLEN.includes(rolle)) F(datei, `${wo}: unbekannte Rolle „${rolle}“ (erlaubt: ${L.ROLLEN.join(', ')})`);
  }
  for (const [slot, typen] of Object.entries(r.typen || {})) {
    if (!(r.rollen || {})[slot]) F(datei, `${wo}: typen.${slot} ohne passenden Platz in rollen`);
    for (const t of [].concat(typen)) if (!t.startsWith('=') && !L.TYPEN.includes(t)) F(datei, `${wo}: unbekannter Typ „${t}“`);
  }
  if (r.modal && !MODALE.includes(r.modal)) F(datei, `${wo}: unbekanntes modal „${r.modal}“`);
}

function pruefeEintrag(datei, e, i) {
  const wo = `#${i} ${e.g || e.verb || '?'}`;
  if (!L.WORTARTEN.includes(e.wa)) return F(datei, `${wo}: unbekannte Wortart „${e.wa}“`);
  const erlaubt = new Set([...FELDER.alle, ...(FELDER[e.wa] || [])]);
  for (const k of Object.keys(e)) if (!erlaubt.has(k)) F(datei, `${wo}: unbekanntes Feld „${k}“ für ${e.wa}`);
  if (e.wa !== 'WENDUNG' && !e.g) F(datei, `${wo}: g (Grundform) fehlt`);
  if (!e.beschreibung) W(datei, `${wo}: beschreibung fehlt`);
  for (const t of L.liste(e.typ)) if (!L.TYPEN.includes(t)) F(datei, `${wo}: unbekannter Typ „${t}“ (erlaubt: ${L.TYPEN.join(', ')})`);
  if (e.logik && !L.LOGIK.includes(e.logik)) F(datei, `${wo}: unbekannte logik „${e.logik}“`);
  if (e.bed && !/^[a-z0-9_äöüß]+$/.test(e.bed)) F(datei, `${wo}: bed muss klein_mit_unterstrich sein`);
  switch (e.wa) {
    case 'N':
      if (!e.adj && !['m', 'f', 'n'].includes(e.genus) && !e.nur_pl) F(datei, `${wo}: genus muss m, f oder n sein`);
      if (!e.adj && !e.nur_pl && !e.nur_sg && !e.pl && !e.schwach) F(datei, `${wo}: pl fehlt (Plural angeben, "-" oder nur_sg:true wenn es keinen gibt)`);
      if (e.g && !/^\p{Lu}/u.test(e.g)) F(datei, `${wo}: Nomen groß schreiben`);
      if (!e.typ) W(datei, `${wo}: typ fehlt`);
      break;
    case 'V':
      if (!/(en|ern|eln|n)$/.test(e.g)) F(datei, `${wo}: Verb im Infinitiv angeben`);
      if (e.teil && !e.g.startsWith(e.teil)) F(datei, `${wo}: teil „${e.teil}“ steht nicht am Anfang`);
      if (e.stark) {
        for (const k of Object.keys(e.stark)) if (!['praes2', 'praes3', 'praet', 'part2', 'konj2'].includes(k)) F(datei, `${wo}: stark.${k} unbekannt`);
        if (e.teil && e.stark.part2 && e.stark.part2.startsWith(e.teil)) W(datei, `${wo}: stark.part2 ohne Partikel angeben (für ${e.g}: „${e.stark.part2.slice(e.teil.length)}“)`);
      }
      if (!e.rahmen && !e.modalverb && !e.formen) W(datei, `${wo}: rahmen fehlt (wer tut was?)`);
      (e.rahmen || []).forEach((r, j) => pruefeRahmen(datei, `${wo} rahmen[${j}]`, r));
      break;
    case 'WENDUNG':
      if (!e.verb) F(datei, `${wo}: verb fehlt`);
      if (!e.kern || !e.kern.lemma || !e.kern.slot) F(datei, `${wo}: kern {lemma, slot} fehlt`);
      else if (!SLOT.test(e.kern.slot)) F(datei, `${wo}: kern.slot „${e.kern.slot}“ unbekannt`);
      if (!e.bed) F(datei, `${wo}: bed fehlt`);
      if (e.verb && !(lex.nachLemma.get(e.verb.toLowerCase()) || []).some(x => x.wa === 'V')) W(datei, `${wo}: Verb „${e.verb}“ steht (noch) nicht im Lexikon`);
      pruefeRahmen(datei, wo, { bed: e.bed, beschreibung: e.beschreibung, rollen: e.rollen, typen: e.typen, modal: e.modal });
      break;
    case 'PRAEP':
      try { M.kasusMaske(e.kasus); } catch (x) { F(datei, `${wo}: kasus ${x.message}`); }
      break;
    case 'ART': case 'PRON':
      for (const [f, v] of Object.entries(e.formen || {})) {
        try { M.leseKNG(typeof v === 'string' ? v : v.kng); } catch (x) { F(datei, `${wo}: Form ${f}: ${x.message}`); }
      }
      break;
  }
}

function zeigeLesart(l) {
  return [l.wa + ':' + l.lemma, l.kng && l.kng !== M.ALLE ? '[' + M.zeigeKNG(l.kng) + ']' : '', l.vf || '', l.tempus || '', l.modus && l.modus !== 'ind' ? l.modus : '',
    l.pn ? M.zeigePN(l.pn) : '', l.teil ? '+' + l.teil : '', l.flex ? '(Adjektivendung)' : '', l.komp ? '= ' + l.komp.join('|') : '', l.typ ? '{' + l.typ.join(',') + '}' : '']
    .filter(Boolean).join(' ');
}

if (opt('--lesarten')) {
  const w = opt('--lesarten');
  const ls = lex.lesarten(w);
  console.log(ls.length ? ls.map(zeigeLesart).join('\n') : 'unbekannt');
  process.exit(0);
}
if (opt('--formen')) {
  const w = opt('--formen').toLowerCase();
  const formen = [];
  for (const [f, ls] of lex.index) for (const l of ls) if ((l.lemma || '').toLowerCase() === w || (l.vonVerb || '').toLowerCase() === w && l.wa !== 'ADJ') formen.push(f.padEnd(24) + zeigeLesart(l));
  console.log(formen.length ? formen.sort().join('\n') : 'Kein Eintrag „' + w + '“');
  process.exit(0);
}
if (opt('--kette')) {
  const E = require('../src/engine.js');
  const eng = E.erstelle();
  const r = eng.ketten(opt('--kette'));
  for (const k of r) console.log(k);
  process.exit(0);
}

/* ---------- Gesamtprüfung ---------- */
const nurDatei = opt('--datei') ? path.basename(opt('--datei')) : null;
const gesehen = new Map();
/* bei --datei die geprüfte Datei zuletzt, damit Doppelungen gegen alle anderen Dateien gefunden werden */
const reihenfolge = nurDatei ? daten.lexikon.filter(d => !d.datei.endsWith(nurDatei)).concat(daten.lexikon.filter(d => d.datei.endsWith(nurDatei))) : daten.lexikon;
for (const { datei, inhalt } of reihenfolge) {
  if (nurDatei && !datei.endsWith(nurDatei)) { for (const e of inhalt.eintraege || []) gesehen.set(`${e.wa}|${e.g || e.verb + '/' + (e.kern && e.kern.lemma)}|${e.genus || ''}|${e.rel ? 'rel' : ''}|${e.ref || ''}`, datei); continue; }
  if (!inhalt.bereich) F(datei, 'Feld „bereich“ fehlt');
  if (!Array.isArray(inhalt.eintraege)) { F(datei, 'Feld „eintraege“ muss eine Liste sein'); continue; }
  inhalt.eintraege.forEach((e, i) => {
    pruefeEintrag(datei, e, i);
    const k = `${e.wa}|${e.g || e.verb + '/' + (e.kern && e.kern.lemma)}|${e.genus || ''}|${e.rel ? 'rel' : ''}|${e.ref || ''}`;
    if (gesehen.has(k)) W(datei, `doppelt: ${e.wa} ${e.g || e.verb} (schon in ${gesehen.get(k)})`);
    gesehen.set(k, datei);
  });
}
for (const f of lex.fehler) F('lexikon', f);

/* Ketten prüfen, sobald der Ketten-Rechner da ist */
if (daten.ketten.length && (!nurDatei || daten.ketten.some(d => d.datei.endsWith(nurDatei)))) {
  try {
    const ketten = require('../src/ketten.js');
    const E = require('../src/engine.js');
    const eng = E.erstelle();
    for (const { datei, inhalt } of daten.ketten) {
      if (nurDatei && !datei.endsWith(nurDatei)) continue;
      for (const p of ketten.pruefeKettenDatei(inhalt, eng)) (p.art === 'fehler' ? F : W)(datei, p.text);
    }
  } catch (e) {
    if (/Cannot find module/.test(e.message)) W('ketten', 'Ketten-Rechner noch nicht da – Ketten werden nicht geprüft');
    else throw e;
  }
}

const n = daten.lexikon.reduce((a, d) => a + (d.inhalt.eintraege || []).length, 0);
console.log(`\n${n} Lexikon-Einträge, ${lex.index.size} berechnete Wortformen, ${daten.ketten.reduce((a, d) => a + (d.inhalt.ketten || []).length, 0)} Wortketten`);
console.log(fehler ? `✗ ${fehler} Fehler, ${warnungen} Warnungen` : `✓ keine Fehler, ${warnungen} Warnungen`);
process.exit(fehler ? 1 : 0);
