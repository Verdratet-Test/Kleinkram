'use strict';
/* Lädt alle Datendateien aus daten/ (nur Node). Im Browser übernimmt das Bündel diese Aufgabe. */
const fs = require('fs');
const path = require('path');

function ladeOrdner(ordner) {
  if (!fs.existsSync(ordner)) return [];
  return fs.readdirSync(ordner).filter(f => f.endsWith('.json')).sort().map(f => {
    const datei = path.join(ordner, f);
    let inhalt;
    try { inhalt = JSON.parse(fs.readFileSync(datei, 'utf8')); }
    catch (e) { throw new Error(`${f}: kein gültiges JSON – ${e.message}`); }
    return { datei: path.basename(ordner) + '/' + f, inhalt };
  });
}

function ladeDaten(wurzel = path.join(__dirname, '..', 'daten')) {
  return { lexikon: ladeOrdner(path.join(wurzel, 'lexikon')), ketten: ladeOrdner(path.join(wurzel, 'ketten')) };
}

module.exports = { ladeDaten, ladeOrdner };
