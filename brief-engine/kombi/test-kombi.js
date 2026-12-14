// Prüfstand für das Kombi-Paket: lädt die Dateien so, wie Kleinkram sie lädt (Bündel, Wortketten, Zwischenschicht, Kombi),
// und lässt alle Testbriefe durch. Prüft: Felder = Wortketten unverändert, alle Texte in 5 Sprachen ohne Fehler,
// Gegenprobe (wie viele Fehler der Wortketten-Engine fängt der zweite Leser, wie viele Fehlalarme), Sperren.
// Aufruf im Kleinkram-Repo:  node brief-engine/kombi/test-kombi.js     (Kleinkrams www/js wird unter ../../www/js gesucht, sonst KK=…)
// Die 30 Testbriefe aus engine/regression laufen immer; die Blindtest-Sätze 1–150 nur dort, wo sie liegen (Engine-Chat).
const fs = require('fs'), vm = require('vm'), path = require('path');
const HIER = __dirname, da = p => fs.existsSync(p);
const KK = process.env.KK || [path.join(HIER, '../../www/js/'), '/home/claude/Kleinkram/www/js/'].find(p => da(p + '36-brief-schicht.js'));
const BUENDEL = [path.join(HIER, '../brief-engine.js')].find(da), WORTKETTEN = [path.join(HIER, '../wortketten/wortketten.js'), '/tmp/wk/zip/wortketten.js'].find(da);
const REGRESSION = [path.join(HIER, '../engine/regression'), path.join(HIER, '../regression')].find(da);
const ctx = { console, Intl, S: { set: {} } }; ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
const lade = f => vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
vm.runInContext(fs.readFileSync(KK + '01-grundlagen.js', 'utf8').split('\n').filter(l => /^const (esc|pad|iso|P)=/.test(l)).join('\n') + ';Object.assign(globalThis,{esc,pad,iso,P});', ctx);
lade(BUENDEL);
lade(WORTKETTEN);
lade(KK + '36-brief-schicht.js');
lade(path.join(__dirname, '36k-brief-kombi.js'));
const R = vm.runInContext('({liste: bvEngineListe().map(e => e.id), vorne: bvEngine().id, lesen: (t, o) => bvLesen(t, o), wk: Wortketten.erstelle()})', ctx);
console.log('Engines:', R.liste.join(', '), '· Vorgabe:', R.vorne);

const F8 = ['briefdatum', 'briefart', 'frist', 'weitere_fristen', 'termin', 'betrag', 'zahlung', 'antrag'];
const SPR = ['de', 'tr', 'ar', 'uk', 'en'];
const gl = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const tag = s => { const [t, m, j] = s.split('.'); return new Date(+j, m - 1, +t + 3); };
const meta = {}, briefe = [];
const BLIND = ['/tmp/bt/v2', '/tmp/bt/t3', '/tmp/bt4/set'].filter(d => da(d + '/metadata.json'));
for (const d of BLIND) { for (const m of JSON.parse(fs.readFileSync(d + '/metadata.json', 'utf8'))) meta[m.text_file.split('/').pop()] = m.date;
  for (const f of fs.readdirSync(d + '/texte').sort()) briefe.push({ name: f, quelle: 'text', text: fs.readFileSync(d + '/texte/' + f, 'utf8'), heute: tag(meta[f]) }); }
if (da('/tmp/bt4/set/texte')) for (const f of fs.readdirSync('/tmp/bt4/set/texte').sort()) { const o = '/tmp/bt4/ocr_' + f.replace('.txt', '') + '.txt'; if (da(o)) briefe.push({ name: f, quelle: 'bild', text: fs.readFileSync(o, 'utf8'), heute: tag(meta[f]) }); }
for (const d of fs.readdirSync(REGRESSION).filter(x => /^runde\d+$/.test(x)).sort()) for (const f of fs.readdirSync(REGRESSION + '/' + d).filter(x => x.endsWith('.txt')).sort()) briefe.push({ name: d + '/' + f, quelle: 'text', text: fs.readFileSync(REGRESSION + '/' + d + '/' + f, 'utf8'), heute: new Date(2026, 11, 13) });

// dazu Kleinkrams eigene Prüf-Lesungen (Briefe, Rechnungen, Speisekarte …) – auch Texte, die gar keine Amtsbriefe sind
const IMG = path.join(KK, '../../pruefstand/img');
if (da(IMG)) for (const f of fs.readdirSync(IMG).filter(x => x.endsWith('.json')).sort()) { try { const o = JSON.parse(fs.readFileSync(IMG + '/' + f, 'utf8')); if (o && typeof o.text === 'string' && o.text.trim().length >= 40) briefe.push({ name: 'kleinkram/' + f, quelle: 'text', text: o.text, heute: new Date(2026, 11, 13) }); } catch (e) {} }

const soll = da('/tmp/bt4/soll.json') ? JSON.parse(fs.readFileSync('/tmp/bt4/soll.json', 'utf8')) : {};
const fehler = [], arten = {}, pr = { text: { gefangen: 0, verpasst: 0, fehlalarm: 0, briefeMitHinweis: 0, n: 0 }, bild: { gefangen: 0, verpasst: 0, fehlalarm: 0, briefeMitHinweis: 0, n: 0 } };
let sperre = 0, lastschrift = 0, felderAnders = 0, n = 0, ohneZuTun = 0, ohneAntwort = 0;
const verpasst = { text: [], bild: [] };
for (const b of briefe) {
  let r;
  try { r = R.lesen(b.text, { heute: b.heute }); } catch (e) { fehler.push(b.name + ': ' + e.message); continue; }
  if (!r) { fehler.push(b.name + ': kein Ergebnis'); continue; }
  n++;
  for (const k of ['briefdatum', 'frist', 'widerspruch', 'termin']) { const v = k === 'briefdatum' ? r[k] : r[k] && r[k].d; if (v != null && !/^\d{4}-\d{2}-\d{2}$/.test(v)) fehler.push(b.name + ': ' + k + ' ungültig ' + v); }
  if (r.termin && r.termin.zeit != null && !/^\d{2}:\d{2}$/.test(r.termin.zeit)) fehler.push(b.name + ': Uhrzeit ungültig ' + r.termin.zeit);
  // Felder müssen genau die der Wortketten-Engine sein
  const g = R.wk.brief(b.text);
  if (!F8.every(k => gl(r.felder[k], g[k]))) { felderAnders++; fehler.push(b.name + ': Felder weichen von Wortketten ab'); }
  arten[g.briefart + ' → ' + r.art] = (arten[g.briefart + ' → ' + r.art] || 0) + 1;
  if (process.argv.includes("-a")) console.log("ART", g.briefart, "→", r.art, r.erkannt ? "erkannt" : "-", b.name);
  if (r.keinUeberweisen) sperre++;
  if (r.lastschrift) lastschrift++;
  if (!r.zuTun) ohneZuTun++;
  // alle Texte in allen Sprachen erzeugen
  for (const l of SPR) {
    try {
      const teile = [r.artName(r.art, l), JSON.stringify(r.texte(l), (k, v) => typeof v === 'function' ? undefined : v), JSON.stringify(r.erklaert(l, {})), JSON.stringify(r.fragen(l)), JSON.stringify(r.woerter(l)), JSON.stringify(r.saetze(l)), JSON.stringify(r.antworten(l, {}))].join(' ');
      if (/undefined|NaN|Invalid Date|\{(?:frist|wfrist|betrag|termin|ort|jahr|absender)\}/.test(teile)) fehler.push(b.name + ' [' + l + ']: ' + (teile.match(/.{0,40}(?:undefined|NaN|Invalid Date|\{(?:frist|wfrist|betrag|termin|ort|jahr|absender)\}).{0,40}/) || [''])[0]);
    } catch (e) { fehler.push(b.name + ' [' + l + ']: ' + e.message); }
  }
  if (!r.antworten('de', {}).length && !['information', 'bestaetigung', 'abholung', 'sonstiges', 'nachlass'].includes(r.art)) ohneAntwort++;
  // Gegenprobe gegen die Sollwerte (nur 91–150)
  if (soll[b.name]) {
    const s = soll[b.name], P = pr[b.quelle], feld = new Set(r.pruefen.map(p => p.feld));
    P.n++; if (feld.size) P.briefeMitHinweis++;
    const grob = z => z === 'ja' || z === 'lastschrift' ? 'ja' : 'nein';
    for (const k of ['frist', 'termin', 'betrag', 'zahlung']) {
      const falsch = k === 'zahlung' ? grob(s[k]) !== grob(g[k]) : !gl(s[k], g[k]);
      if (falsch && feld.has(k)) P.gefangen++; else if (falsch) { P.verpasst++; verpasst[b.quelle].push(`${b.name.split('_')[0]} ${k}: soll ${JSON.stringify(s[k])}, WK ${JSON.stringify(g[k])}`); } else if (feld.has(k)) P.fehlalarm++;
    }
  }
}
console.log(`Briefe: ${n}/${briefe.length} ausgewertet · Felder ≠ Wortketten: ${felderAnders} · ohne „Was tun?“: ${ohneZuTun} · Sperre Überweisen: ${sperre} (davon Lastschrift ${lastschrift}) · ohne Antwortbrief (wo einer passen würde): ${ohneAntwort}`);
console.log('Briefart Wortketten → Erklärtext:'); Object.entries(arten).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => console.log('  ' + String(v).padStart(3) + '  ' + k));
for (const q of ['text', 'bild']) { const P = pr[q]; if (P.n) console.log(`Gegenprobe 91–150 (${q}): Fehler der Wortketten-Engine gefangen ${P.gefangen}, verpasst ${P.verpasst}, Fehlalarme ${P.fehlalarm} · Briefe mit Prüf-Hinweis ${P.briefeMitHinweis}/${P.n}`); }
if (process.argv.includes('-v')) for (const q of ['text', 'bild']) console.log(q + ' verpasst:\n  ' + verpasst[q].join('\n  '));
console.log(fehler.length ? 'FEHLER (' + fehler.length + '):\n  ' + fehler.slice(0, 40).join('\n  ') : 'Keine Fehler.');
process.exitCode = fehler.length ? 1 : 0;
