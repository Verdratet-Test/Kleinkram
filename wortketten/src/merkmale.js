'use strict';
/* Merkmale als Bitmasken.
   Jede Wortform trägt eine Maske ihrer möglichen Kasus×Klassen (16 Bit) bzw. Person×Numerus (6 Bit).
   Kongruenz ist dann eine Schnittmenge: maske(Artikel) & maske(Adjektiv) & maske(Nomen).
   Ist das Ergebnis 0, passen die Wörter nicht zusammen. Bleiben mehrere Bits, ist die Kette mehrdeutig.

   Beispiel: „der“ = nom.m | gen.f | dat.f | gen.pl,  „Kasse“ = *.f
             „der Kasse“ = gen.f | dat.f  → Genitiv oder Dativ, Einzahl, feminin. */

const KASUS = ['nom', 'gen', 'dat', 'akk'];
const KLASSE = ['m', 'f', 'n', 'pl'];          // Einzahl maskulin/feminin/neutrum, Mehrzahl
const PN = ['1sg', '2sg', '3sg', '1pl', '2pl', '3pl'];
const ALLE = 0xFFFF;
const ALLE_PN = 0x3F;

const bitKNG = (k, c) => 1 << (KASUS.indexOf(k) * 4 + KLASSE.indexOf(c));

function liste(x, alle) {
  if (x === '*' || x === undefined) return alle;
  return (Array.isArray(x) ? x : String(x).split(',')).map(s => s.trim()).filter(Boolean);
}

/** kng(['nom','akk'], ['f','pl']) → Maske */
function kng(kasus, klassen) {
  let m = 0;
  for (const k of liste(kasus, KASUS)) {
    if (!KASUS.includes(k)) throw new Error('Unbekannter Kasus: ' + k);
    for (const c of liste(klassen, KLASSE)) {
      if (!KLASSE.includes(c)) throw new Error('Unbekannte Klasse: ' + c);
      m |= bitKNG(k, c);
    }
  }
  return m;
}

/** Schreibweise in den Daten: "nom.m gen,dat.f *.pl"  (Leerzeichen = oder, Komma = Liste, * = alle) */
function leseKNG(s) {
  if (s == null || s === '' || s === '*') return ALLE;
  let m = 0;
  for (const teil of String(s).trim().split(/\s+/)) {
    const [a, b] = teil.split('.');
    m |= kng(a === '*' ? '*' : a, b === undefined || b === '*' ? '*' : b);
  }
  return m;
}

const KASUS_MASKE = Object.fromEntries(KASUS.map(k => [k, kng(k, '*')]));
const KLASSE_MASKE = Object.fromEntries(KLASSE.map(c => [c, kng('*', c)]));

function kasusMaske(kasus) { let m = 0; for (const k of liste(kasus, KASUS)) m |= KASUS_MASKE[k]; return m; }
function klassenMaske(kl) { let m = 0; for (const c of liste(kl, KLASSE)) m |= KLASSE_MASKE[c]; return m; }
const kasusVon = m => KASUS.filter(k => m & KASUS_MASKE[k]);
const klassenVon = m => KLASSE.filter(c => m & KLASSE_MASKE[c]);

function zeigeKNG(m) {
  if (m === ALLE) return '*';
  const r = [];
  for (const k of KASUS) for (const c of KLASSE) if (m & bitKNG(k, c)) r.push(k + '.' + c);
  return r.join(' ') || '–';
}

/** Person/Numerus */
function pn(x) {
  let m = 0;
  for (const p of liste(x, PN)) { const i = PN.indexOf(p); if (i < 0) throw new Error('Unbekannte Person: ' + p); m |= 1 << i; }
  return m;
}
const zeigePN = m => PN.filter((p, i) => m & (1 << i)).join(',') || '–';

/** Welche Verb-Person passt zu einer Nominalgruppe im Nominativ? Einzahl → 3sg, Mehrzahl → 3pl */
function pnVonKNG(m) {
  let r = 0;
  if (m & (bitKNG('nom', 'm') | bitKNG('nom', 'f') | bitKNG('nom', 'n'))) r |= pn('3sg');
  if (m & bitKNG('nom', 'pl')) r |= pn('3pl');
  return r;
}

/** Anzahl gesetzter Bits = Grad der Mehrdeutigkeit */
function bits(m) { let c = 0; while (m) { m &= m - 1; c++; } return c; }

module.exports = {
  KASUS, KLASSE, PN, ALLE, ALLE_PN, kng, leseKNG, kasusMaske, klassenMaske, kasusVon, klassenVon,
  zeigeKNG, pn, zeigePN, pnVonKNG, bits, KASUS_MASKE, KLASSE_MASKE
};
