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

const module_ = ['merkmale', 'token', 'lexikon', 'ketten', 'satz', 'tabelle', 'brief', 'engine'];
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
out += 'const api = { erstelle: (opt) => E.erstelle(Object.assign({ daten: DATEN }, opt || {})), version: "0.12.1" };\n';
out += 'if (typeof module === "object" && module.exports) module.exports = api; else global.Wortketten = api;\n';
out += '})(typeof globalThis !== "undefined" ? globalThis : this);\n';
fs.mkdirSync(path.join(wurzel, 'dist'), { recursive: true });
const ziel = path.join(wurzel, 'dist', 'wortketten.js');
fs.writeFileSync(ziel, out);
console.log(`${ziel}: ${(out.length / 1024).toFixed(0)} KB, ${daten.lexikon.length} Lexikon-Dateien, ${daten.ketten.length} Ketten-Dateien`);
