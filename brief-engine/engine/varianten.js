// Robustheit: jede Variante eines Briefs muss dasselbe Ergebnis liefern wie das Original.
const D = require('./data.js'); Object.assign(global, D);
const M = require('./muster.js'); Object.assign(global, M);
const E = require('./engine.js');
const heute = new Date(2026, 11, 13);
const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
let zufall = 7; const rnd = () => (zufall = (zufall * 16807) % 2147483647) / 2147483647;
// Absätze im Brieftext auf Breite w neu umbrechen, manchmal mit Silbentrennung
function umbrechen(text, w) {
  return text.split('\n').map(z => {
    if (z.length <= w || /^\s*[-•–*]/.test(z)) return z;
    const out = []; let zeile = '';
    for (const wort of z.split(' ')) {
      if ((zeile + ' ' + wort).trim().length > w) {
        if (wort.length > 8 && /^[a-zäöüß]+$/i.test(wort) && rnd() < 0.5) { const k = 4 + Math.floor(rnd() * (wort.length - 7)); out.push((zeile + ' ' + wort.slice(0, k)).trim() + '-'); zeile = wort.slice(k).toLowerCase() === wort.slice(k) ? wort.slice(k) : wort.slice(k); }
        else { out.push(zeile.trim()); zeile = wort; }
      } else zeile += ' ' + wort;
    }
    out.push(zeile.trim()); return out.join('\n');
  }).join('\n');
}
const monatSchreiben = t => t.replace(/\bbis (?:spätestens )?(?:zum )?(\d{2})\.(\d{2})\.(\d{4})\b/g, (m, d, mo, y) => 'bis zum ' + (+d) + '. ' + MON[+mo - 1] + ' ' + y);
const euroVorne = t => t.replace(/(\d{1,3}(?:\.\d{3})*,\d{2}) EUR/g, '$1 €');
const spaetestens = t => t.replace(/bis zum (\d)/g, 'spätestens bis zum $1');
const kurzesJahr = t => t.replace(/bis zum (\d{2})\.(\d{2})\.20(\d{2})/g, 'bis zum $1.$2.$3');
const VAR = [['Umbruch 60', t => umbrechen(t, 60)], ['Umbruch 42', t => umbrechen(t, 42)], ['Monat ausgeschrieben', monatSchreiben], ['Euro-Zeichen', euroVorne], ['spätestens bis zum', spaetestens], ['zweistelliges Jahr', kurzesJahr]];
const FELDER = ['briefart', 'frist', 'termin', 'betrag', 'zahlung', 'antrag', 'briefdatum'];
const briefe = D.beispielBriefe(heute).map(b => ({ id: b.id, text: b.text })).concat(require('./zusatzbriefe.js').map(b => ({ id: b.id, text: b.text })));
let ok = 0, fehl = 0;
for (const b of briefe) {
  const basis = E.ergebnis(E.analysieren(b.text, heute));
  for (const [name, fn] of VAR) {
    const t = fn(b.text); if (t === b.text) continue;
    const e = E.ergebnis(E.analysieren(t, heute));
    const anders = FELDER.filter(k => JSON.stringify(e[k]) !== JSON.stringify(basis[k]));
    if (anders.length) { fehl++; console.log('ABWEICHUNG', b.id, name, anders.map(k => `${k}: ${JSON.stringify(basis[k])} → ${JSON.stringify(e[k])}`).join(' | ')); } else ok++;
  }
}
console.log(`Varianten: ${ok} gleich, ${fehl} abweichend`);
process.exitCode = fehl ? 1 : 0;
