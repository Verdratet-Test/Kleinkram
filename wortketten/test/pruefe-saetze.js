#!/usr/bin/env node
'use strict';
/* Misst die Engine gegen den Goldstandard test/pruefsaetze.json.
   node test/pruefe-saetze.js            – Übersicht je Feld und Phänomen
   node test/pruefe-saetze.js --fehler   – zusätzlich jeden fehlerhaften Satz mit Erwartung und Ergebnis
   node test/pruefe-saetze.js --phaenomen modal --fehler
   Geprüft wird nur, was unter „erwartet“ steht. Jeder erwartete Rahmen wird dem am besten passenden Rahmen der Engine zugeordnet. */
const fs = require('fs');
const path = require('path');
const E = require('../src/engine.js');

const args = process.argv.slice(2);
const opt = n => { const i = args.indexOf(n); return i >= 0 ? (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true) : null; };
const datei = opt('--datei') || path.join(__dirname, 'pruefsaetze.json');
const gold = JSON.parse(fs.readFileSync(datei, 'utf8')).saetze;
const eng = E.erstelle(global.__WK_OPT || {});
const kurz = (() => { try { return require('../werkzeuge/zeige.js').kurz; } catch (e) { return f => JSON.stringify(f); } })();

const norm = s => String(s == null ? '' : s).toLowerCase().trim();

function rolleWerte(v) {
  if (!v) return [];
  const w = [v.kurz, v.ref, v.lemma, v.text].concat(v.glieder || []).filter(Boolean).map(norm);
  return w;
}

/** Vergleicht ein Feld; gibt true/false zurück */
function feldPasst(feld, soll, f) {
  if (!f) return false;
  switch (feld) {
    case 'handlung': return [f.handlung, f.verb].some(x => norm(x) === norm(soll));
    case 'modal': return norm(f.modal) === norm(soll);
    case 'negiert': return !!f.negiert === !!soll;
    case 'passiv': return !!f.passiv === !!soll;
    case 'agens': case 'thema': case 'empfaenger': case 'quelle':
      return rolleWerte((f.rollen || {})[feld]).includes(norm(soll));
    case 'frist_bis': return !!f.frist && norm(f.frist.bis) === norm(soll);
    case 'frist_dauer': return !!f.frist && !!f.frist.dauer && norm(`${f.frist.dauer.zahl} ${f.frist.dauer.einheit}`) === norm(soll);
    case 'betrag': return f.betrag === soll;
    case 'bedingung': case 'bedingung_neg': case 'folge_sonst': {
      const sub = f[feld];
      return !!sub && Object.entries(soll).every(([k, v]) => feldPasst(k, v, sub));
    }
    default: return false;
  }
}

/** alle Rahmen eines Textes (oberste Ebene + Alternativen + weitere) */
function rahmenListe(erg) {
  const out = [];
  const add = f => { if (!f) return; out.push(f); for (const a of f.alternative || []) add(a); for (const w of f.weitere || []) add(w.rahmen); };
  for (const a of erg.abschnitte) for (const f of a.rahmen) add(f);
  return out;
}

const stat = {}, phStat = {};
const zaehle = (obj, k, ok) => { obj[k] = obj[k] || { ok: 0, n: 0 }; obj[k].n++; if (ok) obj[k].ok++; };
const nurPh = opt('--phaenomen');
let ganzOk = 0, n = 0, absturz = 0;
const fehlerAusgabe = [];

for (const s of gold) {
  if (nurPh && s.phaenomen !== nurPh) continue;
  n++;
  let erg;
  try { erg = eng.analysiere(s.satz); } catch (e) { erg = { abschnitte: [] }; absturz++; fehlerAusgabe.push(`✗ ABSTURZ ${s.satz}\n   ${e.message}`); }
  const ist = rahmenListe(erg);
  const frei = new Set(ist);
  let satzOk = true;
  const meldungen = [];
  for (const soll of s.erwartet) {
    /* Zuordnung: der freie Rahmen mit den meisten passenden Feldern (Handlung zählt dreifach) */
    let best = null, bestP = -1;
    for (const f of frei) {
      let p = 0;
      for (const [k, v] of Object.entries(soll)) if (feldPasst(k, v, f)) p += k === 'handlung' ? 3 : 1;
      if (p > bestP) { bestP = p; best = f; }
    }
    if (best) frei.delete(best);
    for (const [k, v] of Object.entries(soll)) {
      const ok = feldPasst(k, v, best);
      zaehle(stat, k, ok);
      if (!ok) { satzOk = false; meldungen.push(`${k}: soll ${JSON.stringify(v)}`); }
    }
  }
  zaehle(phStat, s.phaenomen, satzOk);
  if (satzOk) ganzOk++;
  else if (opt('--fehler')) fehlerAusgabe.push(`✗ [${s.phaenomen}] ${s.satz}\n   fehlt: ${meldungen.join('; ')}\n` + (ist.length ? ist.map(f => '   ist: ' + kurz(f).replace(/\n/g, '\n        ')).join('\n') : '   ist: (kein Rahmen)'));
}

if (opt('--fehler') || absturz) console.log(fehlerAusgabe.join('\n') + '\n');
const pz = (a, b) => (b ? (100 * a / b).toFixed(1) : '0.0') + ' %';
console.log('Felder:');
for (const [k, v] of Object.entries(stat).sort((a, b) => b[1].n - a[1].n)) console.log(`  ${k.padEnd(14)} ${String(v.ok).padStart(4)}/${String(v.n).padEnd(4)} ${pz(v.ok, v.n)}`);
console.log('Phänomene (Satz ganz richtig):');
for (const [k, v] of Object.entries(phStat)) console.log(`  ${k.padEnd(18)} ${String(v.ok).padStart(4)}/${String(v.n).padEnd(4)} ${pz(v.ok, v.n)}`);
const felderOk = Object.values(stat).reduce((a, v) => a + v.ok, 0), felderN = Object.values(stat).reduce((a, v) => a + v.n, 0);
console.log(`\nSätze ganz richtig: ${ganzOk}/${n} (${pz(ganzOk, n)}), Felder richtig: ${felderOk}/${felderN} (${pz(felderOk, felderN)})${absturz ? `, Abstürze: ${absturz}` : ''}`);
