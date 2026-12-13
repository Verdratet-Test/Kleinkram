// Vergleich: Engine-Ergebnisse gegen die Lösungen der Testbriefe.
// node vergleich.js briefe.json [--andere ergebnisse-gpt.json] [--heute 13.12.2026]
// briefe.json: Liste (oder {briefe:[…]}) mit {id, text, loesung}. ergebnisse-gpt.json: {id: ergebnis} oder [{id, ergebnis}].
const fs = require('fs');
const D = require('./data.js'); Object.assign(global, D);
const M = require('./muster.js'); Object.assign(global, M);
const E = require('./engine.js');

const norm = {
  datum: v => { if (!v) return null; const m = /(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{2,4})/.exec(String(v)); return m ? [m[1].padStart(2, '0'), m[2].padStart(2, '0'), m[3].length === 2 ? '20' + m[3] : m[3]].join('.') : String(v); },
  termin: v => { if (!v) return null; const d = norm.datum(v); const u = /(\d{1,2})[:.](\d{2})|(\d{1,2})\s?Uhr/.exec(String(v).replace(/^\S+/, '')); return d + (u ? ' ' + (u[1] || u[3]).padStart(2, '0') + ':' + (u[2] || '00') : ''); },
  betrag: v => { if (v == null) return null; const t = String(v).replace(/[^\d,.]/g, ''); return t ? Math.round(+t.replace(/\./g, '').replace(',', '.') * 100) : null; },
  wort: v => v == null ? null : String(v).toLowerCase().trim()
};
const erlaubt = (soll, ist, n) => { const liste = Array.isArray(soll) ? soll : [soll]; return liste.some(x => n(x) === n(ist)); };
const absenderPasst = (soll, ist) => {
  if (soll == null) return true; if (!ist) return false;
  if (soll instanceof RegExp) return soll.test(ist);
  const w = s => String(s).toLowerCase().match(/[a-zäöüß]{5,}/g) || [];
  return w(soll).some(x => w(ist).includes(x));
};

// Ein Ergebnis bewerten: richtig / Lücke (nichts gefunden) / Fehler / K.o. (gefährlich falsch)
function bewerten(l, e) {
  const p = [];
  const feld = (name, soll, ist, n, gefaehrlich) => {
    if (soll === '*') return;
    const leer = x => x == null || (Array.isArray(x) && x.every(y => y == null));
    if (erlaubt(soll, ist, n)) return p.push({ name, s: 'richtig' });
    if (ist == null) return p.push({ name, s: 'lücke', soll });
    if (leer(soll)) return p.push({ name, s: gefaehrlich ? 'ko' : 'fehler', soll: null, ist, grund: 'erfunden' });
    p.push({ name, s: gefaehrlich ? 'ko' : 'fehler', soll, ist });
  };
  p.push({ name: 'absender', s: absenderPasst(l.absender, e.absender) ? 'richtig' : (e.absender ? 'fehler' : 'lücke'), soll: String(l.absender), ist: e.absender });
  feld('briefdatum', l.briefdatum, e.briefdatum, norm.datum, false);
  feld('briefart', l.briefart, e.briefart, norm.wort, false);
  feld('frist', l.frist, e.frist, norm.datum, true);
  feld('termin', l.termin, e.termin, norm.termin, true);
  feld('betrag', l.betrag, e.betrag, norm.betrag, true);
  feld('zahlung', l.zahlung, e.zahlung, norm.wort, true);
  feld('antrag', l.antrag, e.antrag, norm.wort, true);
  if (l.weitere_fristen !== '*' && l.weitere_fristen) {
    const soll = new Set((l.weitere_fristen || []).map(norm.datum)), ist = new Set((e.weitere_fristen || []).map(norm.datum));
    const gleich = soll.size === ist.size && [...soll].every(x => ist.has(x));
    p.push({ name: 'weitere_fristen', s: gleich ? 'richtig' : 'fehler', soll: [...soll], ist: [...ist] });
  }
  // Eine Zahlung, die nicht verlangt wird, oder eine umgedrehte Antwort ist immer K.o.
  for (const x of p) if (x.s === 'fehler' && ['frist', 'termin', 'betrag', 'zahlung', 'antrag'].includes(x.name)) x.s = 'ko';
  return p;
}

function auswerten(briefe, holeErgebnis, name) {
  const sum = { richtig: 0, 'lücke': 0, fehler: 0, ko: 0 }, details = [];
  for (const b of briefe) {
    const e = holeErgebnis(b);
    if (!e) { details.push({ id: b.id, fehlt: true }); continue; }
    const p = bewerten(b.loesung, e);
    p.forEach(x => sum[x.s]++);
    details.push({ id: b.id, punkte: p, ergebnis: e });
  }
  return { name, sum, details };
}

if (require.main === module) {
  const arg = process.argv.slice(2);
  const opt = k => { const i = arg.indexOf(k); return i >= 0 ? arg[i + 1] : null; };
  let briefe = JSON.parse(fs.readFileSync(arg[0], 'utf8')); if (briefe.briefe) briefe = briefe.briefe;
  const [t, m, j] = (opt('--heute') || '13.12.2026').split('.').map(Number); const heute = new Date(j, m - 1, t);
  const res = [auswerten(briefe, b => E.ergebnis(E.analysieren(b.text, heute)), 'Claude-Engine')];
  if (opt('--andere')) {
    let o = JSON.parse(fs.readFileSync(opt('--andere'), 'utf8'));
    if (Array.isArray(o)) o = Object.fromEntries(o.map(x => [x.id, x.ergebnis || x]));
    res.push(auswerten(briefe, b => o[b.id], 'GPT-Engine'));
  }
  for (const r of res) {
    console.log(`\n=== ${r.name}: ${r.sum.richtig} richtig, ${r.sum['lücke']} Lücken, ${r.sum.fehler} Fehler, ${r.sum.ko} K.o.`);
    for (const d of r.details) {
      if (d.fehlt) { console.log(d.id, 'kein Ergebnis'); continue; }
      const schlecht = d.punkte.filter(x => x.s !== 'richtig');
      if (schlecht.length) console.log(d.id, schlecht.map(x => `${x.s.toUpperCase()} ${x.name}: soll ${JSON.stringify(x.soll)} ist ${JSON.stringify(x.ist)}`).join(' | '));
    }
  }
  if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(res, null, 2));
}
module.exports = { bewerten, auswerten, norm };
