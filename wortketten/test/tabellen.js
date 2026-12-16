#!/usr/bin/env node
'use strict';
/* Tabellen-Test: node test/tabellen.js  – erfundene Briefe mit Tabellen, Soll-Werte in tabellen.json */
const E = require('../src/engine.js');
const eng = E.erstelle();
const { faelle } = require('./tabellen.json');
let ok = 0, alle = 0;
for (const f of faelle) {
  const r = eng.brief(f.text);
  const fehler = Object.entries(f.soll).filter(([k, v]) => { alle++; const gut = Array.isArray(v) ? v.every(x => (r[k] || []).includes(x)) : r[k] === v; if (gut) ok++; return !gut; });
  console.log((fehler.length ? '✗ ' : '✓ ') + f.name + (fehler.length ? '  ' + fehler.map(([k, v]) => `${k}: soll ${v}, ist ${r[k]}`).join('; ') : ''));
}
console.log(`\nFelder richtig: ${ok}/${alle}`);
process.exitCode = ok === alle ? 0 : 1;
