#!/usr/bin/env node
'use strict';
/* Baut eine einzelne Datei dist/wortketten.js für Browser, WebView-Apps (Capacitor, Android, iOS) und Node,
   ohne Abhängigkeiten und ohne Dateizugriff: Quellcode und alle Daten (Lexikon, Wortketten) sind eingebettet.
   node werkzeuge/buendel.js
   Im Browser:  <script src="wortketten.js"></script>  →  const eng = Wortketten.erstelle();  eng.brief(text)
   In Node:     const W = require('./dist/wortketten.js'); const eng = W.erstelle(); */
const fs = require('fs');
const path = require('path');
const wurzel = path.join(__dirname, '..');
const { ladeDaten } = require('../src/laden.js');

const module_ = ['merkmale', 'ocr', 'token', 'lexikon', 'ketten', 'satz', 'tabelle', 'brief', 'engine'];
const daten = ladeDaten(path.join(wurzel, 'daten'));
let out = `/* Wortketten-Engine – gebündelt am ${new Date().toISOString().slice(0, 10)}. Regelbasierte Analyse deutscher Behördensprache. */\n`;
out += '(function (global) {\n"use strict";\nconst quellen = {};\nconst cache = {};\n';
out += 'function require(n) { const k = n.replace(/^\\.\\//, "").replace(/\\.js$/, ""); if (cache[k]) return cache[k].exports; if (!quellen[k]) throw new Error("Cannot find module \'" + n + "\'"); const m = { exports: {} }; cache[k] = m; quellen[k](m, m.exports, require); return m.exports; }\n';
for (const m of module_) {
  const code = fs.readFileSync(path.join(wurzel, 'src', m + '.js'), 'utf8');
  out += `quellen[${JSON.stringify(m)}] = function (module, exports, require) {\n${code}\n};\n`;
}
out += `const DATEN = ${JSON.stringify(daten)};\n`;
out += 'const E = require("./engine.js");\n';
out += 'const api = { erstelle: (opt) => E.erstelle(Object.assign({ daten: DATEN }, opt || {})), version: "0.12.5" };\n';
out += 'if (typeof module === "object" && module.exports) module.exports = api; else global.Wortketten = api;\n';
out += '})(typeof globalThis !== "undefined" ? globalThis : this);\n';
fs.mkdirSync(path.join(wurzel, 'dist'), { recursive: true });
const ziel = path.join(wurzel, 'dist', 'wortketten.js');
fs.writeFileSync(ziel, out);
console.log(`${ziel}: ${(out.length / 1024).toFixed(0)} KB, ${daten.lexikon.length} Lexikon-Dateien, ${daten.ketten.length} Ketten-Dateien`);

/* Zweites, eigenes Bündel: Übersetzung (Einfaches Deutsch, Türkisch, Englisch). Wahlweise – die Engine läuft ohne.
   Im Browser nach wortketten.js laden:  <script src="wortketten-uebersetzung.js"></script>
   const ue = WortkettenUebersetzung.erstelle();  ue.uebersetze(eng.brief(text), 'tr')
   Entfernen: diese Datei weglassen (und src/uebersetzung.js, daten/uebersetzung) – sonst ändert sich nichts. */
if (fs.existsSync(path.join(wurzel, 'src', 'uebersetzung.js'))) {
  const ordner = path.join(wurzel, 'daten', 'uebersetzung');
  const udaten = { handlungen: JSON.parse(fs.readFileSync(path.join(ordner, 'handlungen.json'), 'utf8')),
    woerter: JSON.parse(fs.readFileSync(path.join(ordner, 'woerter.json'), 'utf8')) };
  const code = fs.readFileSync(path.join(wurzel, 'src', 'uebersetzung.js'), 'utf8');
  let u = `/* Wortketten-Übersetzung – gebündelt am ${new Date().toISOString().slice(0, 10)}. Eigenes Zusatzmodul zu wortketten.js. */\n`;
  u += '(function (global) {\n"use strict";\nconst modul = { exports: {} };\n(function (module, exports) {\n' + code + '\n})(modul, modul.exports);\n';
  u += `const DATEN = ${JSON.stringify(udaten)};\n`;
  u += 'const U = modul.exports;\nconst api = { erstelle: (opt) => U.erstelle(Object.assign({ daten: DATEN }, opt || {})), version: U.VERSION };\n';
  u += 'if (typeof module === "object" && module.exports) module.exports = api; else global.WortkettenUebersetzung = api;\n';
  u += '})(typeof globalThis !== "undefined" ? globalThis : this);\n';
  const uziel = path.join(wurzel, 'dist', 'wortketten-uebersetzung.js');
  fs.writeFileSync(uziel, u);
  console.log(`${uziel}: ${(u.length / 1024).toFixed(0)} KB, ${Object.keys(udaten.handlungen.handlungen).length} Handlungen`);
}
