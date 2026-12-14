// Baut brief-engine.js: data.js + muster.js + engine.js in einer Datei, nach außen nur window.BRIEF
const fs = require('fs');
const ohneExport = s => s.split('\n').filter(l => !/^if \(typeof module !== 'undefined'\) module\.exports/.test(l)).join('\n');
const teile = ['data.js', 'muster.js', 'engine.js'].map(f => `// ===== ${f} =====\n` + ohneExport(fs.readFileSync(f, 'utf8')));
const out = `/* Kleinkram – Brief verstehen: Engine (regelbasiert, ohne KI, alles im Gerät)
   Gebaut aus data.js, muster.js, engine.js am ${new Date().toLocaleDateString('de-DE')}. Nicht von Hand ändern – Quellen ändern und neu bauen (node bauen.js).
   Nach außen nur ein Name: BRIEF (im Browser window.BRIEF, in Node module.exports). */
(function () {
'use strict';
${teile.join('\n\n')}

const BRIEF = { version: '0.10.0', analysieren: ENGINE.analysieren, kombi: ENGINE.kombi, ergebnis: ENGINE.ergebnis, vereinfachen: ENGINE.vereinfachen, musterFinden: ENGINE.musterFinden, tageBis: ENGINE.tageBis, dmy: ENGINE.dmy, plusTage: ENGINE.plusTage,
  LANGS, UI, TYPES, GLOSSAR, REPLIES, MUSTER, LISTE, beispielBriefe };
if (typeof window !== 'undefined') window.BRIEF = BRIEF;
if (typeof module !== 'undefined') module.exports = BRIEF;
})();
`;
fs.writeFileSync('brief-engine.js', out);
console.log('brief-engine.js', (out.length / 1024).toFixed(0), 'KB');
