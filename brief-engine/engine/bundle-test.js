// Prüft, dass brief-engine.js genau dasselbe liefert wie die Quelldateien (alle Briefe + Varianten)
const B = require('../brief-engine.js');
const D = require('./data.js'); Object.assign(global, D);
const M = require('./muster.js'); Object.assign(global, M);
const E = require('./engine.js');
const heute = new Date(2026, 11, 13);
const briefe = D.beispielBriefe(heute).map(b => b.text).concat(require('./zusatzbriefe.js').map(b => b.text));
let ok = 0, fehl = 0;
for (const t of briefe) for (const v of [t, t.replace(/\n(?=\S)/g, ' \n'), t.toUpperCase().slice(0, 0) + t]) {
  const a = JSON.stringify(B.ergebnis(B.analysieren(v, heute))), b = JSON.stringify(E.ergebnis(E.analysieren(v, heute)));
  if (a === b) ok++; else { fehl++; console.log('ABWEICHUNG', a, b); }
}
console.log(`Bündel = Quellen: ${ok} gleich, ${fehl} abweichend`);
process.exitCode = fehl ? 1 : 0;
