'use strict';
/* OCR-Reparatur vor der Analyse: typische Lesefehler der Texterkennung in Daten, Beträgen und Uhrzeiten.
   Grundsatz: Es wird nur repariert, wenn am Ende eine gültige Form steht (Tag 1–31, Monat 1–12, Jahr 1900–2099),
   und nur dort, wo die Form eindeutig ist. Was nicht sicher zu reparieren ist, bleibt, wie es ist.

   Daten:   „26.112027“ → 26.11.2027 · „13,10.2027“ / „31..05:2027“ → … · „19.03. ‚2029“ → 19.03.2029
            „O1.1O.2O27“ / „l3.l0.2027“ → 01.10.2027 / 13.10.2027 (O/o → 0, l/I/| → 1 nur innerhalb einer Datumsform)
            „31.05.2827“ → 31.05.2027, wenn das Jahr unmöglich ist und eine OCR-typische Verwechslung (0↔8 …)
            ein Jahr ergibt, das im Brief sonst vorkommt
   Beträge: „86, 40 EUR“ → 86,40 EUR · „86.40 EUR“ / „1,234.56 EUR“ → 86,40 / 1.234,56 EUR · „FUR“/„EUB“ → EUR
   Uhrzeit: „10.15 Uhr“ bleibt (die Engine liest das schon) */

const ZIFFERN = { O: '0', o: '0', D: '0', I: '1', l: '1', '|': '1', i: '1' };
const Z = '[0-9OoDIl|i]';
/* OCR-typische Ziffernverwechslungen (Formähnlichkeit) */
const VERWECHSLUNG = { 0: '869', 8: '0369', 6: '058', 9: '084', 1: '74', 7: '12', 3: '85', 5: '683', 2: '7', 4: '19' };

const gueltig = (d, m, y) => d >= 1 && d <= 31 && m >= 1 && m <= 12 && y >= 1900 && y <= 2099;
const zahl = s => s.replace(/[OoDIl|i]/g, c => ZIFFERN[c]);
const zwei = s => String(s).padStart(2, '0');

function repariereDaten(text) {
  /* 1. Datumsform mit gestörten Trennzeichen, Leerzeichen, Anführungszeichen oder Buchstaben statt Ziffern */
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(${Z}{2})\\s?([.,:;]{1,2})\\s?[‚'’\`]?\\s?(${Z}{2})\\s?([.,:;]{1,2})\\s?[‚'’\`]?\\s?(${Z}{4})(?![\\p{L}\\p{N}])`, 'gu');
  text = text.replace(re, (m0, d, s1, m, s2, y) => {
    if ((m0.match(/\d/g) || []).length < 3 || (y.match(/\d/g) || []).length < 2) return m0;   // zu wenig echte Ziffern: kein Datum
    if (/^\d{2}\.\d{2}\.\d{4}$/.test(m0)) return m0;                    // schon in Ordnung
    if (s1 === ',' && s2 === ',') return m0;                            // „12,10,2027“ eher Aufzählung
    const D = zahl(d), M = zahl(m), Y = zahl(y);
    if (!/^\d+$/.test(D + M + Y)) return m0;
    if (!(+D >= 1 && +D <= 31 && +M >= 1 && +M <= 12)) return m0;
    return `${D}.${M}.${Y}`;
  });
  /* 2. fehlender Punkt: „26.112027“, „2611.2027“ */
  text = text.replace(/(?<![\d.,])(\d{2})\.(\d{2})(\d{4})(?!\d|[.,]\d)/g, (m0, d, m, y) => gueltig(+d, +m, +y) ? `${d}.${m}.${y}` : m0);
  /* „2611.2027“ nur nach einem Datumswort – sonst könnte es eine Nummer sein („Az. 2611.2027“) */
  text = text.replace(/(\b(?:zum|bis|am|vom|den|ab|seit|bis zum|Datum:?)\s+)(\d{2})(\d{2})\.(\d{4})(?!\d|[.,]\d)/g, (m0, w, d, m, y) => gueltig(+d, +m, +y) && /^(19|20)/.test(y) ? `${w}${d}.${m}.${y}` : m0);
  /* 3. unmögliches oder weit abliegendes Jahr: OCR-Verwechslung einer Ziffer, wenn das Ergebnis im Brief sonst vorkommt */
  const jahre = {};
  for (const m of text.matchAll(/\b\d{2}\.\d{2}\.(\d{4})\b/g)) jahre[m[1]] = (jahre[m[1]] || 0) + 1;
  const gute = Object.keys(jahre).filter(y => +y >= 1900 && +y <= 2099);
  const maxGut = gute.length ? Math.max(...gute.map(Number)) : null;
  text = text.replace(/\b(\d{2})\.(\d{2})\.(\d{4})\b/g, (m0, d, m, y) => {
    const unmoeglich = +y < 1900 || +y > 2099;
    const weit = maxGut != null && +y > maxGut + 20 && jahre[y] === 1;
    if (!unmoeglich && !weit) return m0;
    const kand = [];
    for (let i = 0; i < 4; i++) for (const c of VERWECHSLUNG[y[i]] || '') {
      const neu = y.slice(0, i) + c + y.slice(i + 1);
      if (neu !== y && jahre[neu] && +neu >= 1900 && +neu <= 2099) kand.push(neu);
    }
    if (!kand.length && unmoeglich) {
      /* kein Vergleichsjahr im Brief: nur wenn genau eine Verwechslung ein mögliches Jahr ergibt („2827“ → 2027) */
      const moeglich = new Set();
      for (let i = 0; i < 4; i++) for (const c of VERWECHSLUNG[y[i]] || '') {
        const neu = y.slice(0, i) + c + y.slice(i + 1);
        if (+neu >= 1900 && +neu <= 2099) moeglich.add(neu);
      }
      if (moeglich.size === 1) return `${d}.${m}.${[...moeglich][0]}`;
    }
    if (!kand.length) return m0;
    kand.sort((a, b) => jahre[b] - jahre[a]);
    return `${d}.${m}.${kand[0]}`;
  });
  return text;
}

function repariereBetraege(text) {
  const WAEHRUNG_OCR = 'FUR|EUB|EIR|EUP|EOR|FUP|EUH';
  /* Leerzeichen nach dem Komma: „86, 40 EUR“ (auch mit verlesener Währung) */
  text = text.replace(new RegExp(`(\\d), (\\d{2}) ?(EUR|€|Euro|${WAEHRUNG_OCR})\\b`, 'g'), '$1,$2 $3');
  /* Währung verlesen, nur direkt nach einem Betrag */
  text = text.replace(new RegExp(`(\\d,\\d{2})\\s?(${WAEHRUNG_OCR})\\b`, 'g'), '$1 EUR');
  /* englische Schreibweise durch Verlesen von Komma und Punkt: „86.40 EUR“, „1,234.56 EUR“ */
  text = text.replace(/(?<![\d.,])(\d{1,3}(?:,\d{3})*)\.(\d{2}) ?(EUR|€|Euro)\b/g, (m0, a, b, w) => `${a.replace(/,/g, '.')},${b} ${w}`);
  return text;
}

function repariere(text) {
  if (typeof text !== 'string') return text;
  return repariereBetraege(repariereDaten(text));
}

module.exports = { repariere, repariereDaten, repariereBetraege };
