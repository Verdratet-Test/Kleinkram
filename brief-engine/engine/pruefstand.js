// Prüfstand für „Brief verstehen“ – läuft mit: node pruefstand.js
const D = require('./data.js'); Object.assign(global, D);
const M = require('./muster.js'); Object.assign(global, M);
const E = require('./engine.js');
const heute = new Date(2026, 11, 13);
let ok = 0, fehl = 0;
const pruef = (name, bed, info) => { if (bed) ok++; else { fehl++; console.log('FEHLER:', name, info === undefined ? '' : JSON.stringify(info)); } };
const dmy = d => d ? E.dmy(d.d || d) : null;
const plus = n => E.dmy(E.plusTage(heute, n));

// 1. Beispielbriefe
const erwartet = {
  mitwirkung: { frist: plus(15), betrag: null, unterlagen: 3 },
  einladung: { termin: true, ort: /Zimmer 214/, unterlagen: 3 },
  anhoerung: { frist: plus(12), betrag: '412,80 EUR' },
  rueck: { frist: plus(30), wfrist: true, betrag: '412,80 EUR' },
  mahnung: { frist: true, betrag: '1.252,00 EUR', zahlung: 'ja' },
  zahlung: { frist: plus(15), betrag: '348,50 EUR', zahlung: 'ja' },
  erinnerung: { frist: plus(28), jahr: '2025' }
};
let saetze = 0, mitMuster = 0;
for (const b of D.beispielBriefe(heute)) {
  const r = E.analysieren(b.text, heute), x = erwartet[b.id];
  pruef(b.id + ' Briefart', r.typ === b.id, r.art.punkte);
  if (x.frist === true) pruef(b.id + ' Frist', !!r.f.frist); else if (x.frist) pruef(b.id + ' Frist', dmy(r.f.frist) === x.frist, dmy(r.f.frist));
  if (x.wfrist) pruef(b.id + ' Widerspruchsfrist', !!r.f.wfrist);
  if (x.termin) pruef(b.id + ' Termin', !!r.f.termin);
  if (x.ort) pruef(b.id + ' Ort', r.f.ort && x.ort.test(r.f.ort.text));
  if ('betrag' in x) pruef(b.id + ' Betrag', (r.f.betrag ? r.f.betrag.roh : null) === x.betrag, r.f.betrag && r.f.betrag.roh);
  if (x.unterlagen) pruef(b.id + ' Unterlagen', (r.f.unterlagen || []).length === x.unterlagen);
  if (x.jahr) pruef(b.id + ' Jahr', r.f.jahr === x.jahr);
  if (x.zahlung) pruef(b.id + ' Zahlung', r.f.zahlung && r.f.zahlung.z === x.zahlung, r.f.zahlung);
  pruef(b.id + ' eine Frist', !r.f.fristKandidaten, r.f.fristKandidaten && r.f.fristKandidaten.map(dmy));
  for (const s of r.einfach) if (!s.punkt) { saetze++; if (s.muster) mitMuster++; else console.log('   ohne Muster (' + b.id + '):', s.x.replace(/[⟪⟫]/g, '')); }
}

// 2. Verneinungen: vier Testsätze in einem Mahnungsbrief
const kopf = 'Stadtwerke Musterstadt\nKundennummer: SW-2026-1254\nMusterstadt, 10.12.2026\n\nMahnung\n\nSehr geehrte Frau Demir,\n';
const vier = [['Sie müssen den Betrag bezahlen.', 'ja', 'P-JA'], ['Sie müssen den Betrag nicht bezahlen.', 'nein', 'P-NEIN'], ['Sie müssen den Betrag noch nicht bezahlen.', 'nochnicht', 'P-NOCHNICHT'], ['Sie müssen den Betrag nicht erneut bezahlen.', 'nichterneut', 'P-NICHTERNEUT']];
for (const [satz, z, id] of vier) {
  const r = E.analysieren(kopf + 'die Rechnung über 348,50 EUR ist offen. ' + satz + '\nMit freundlichen Grüßen', heute);
  pruef('Verneinung „' + satz + '“', r.f.zahlung && r.f.zahlung.z === z, r.f.zahlung);
  const s = r.einfach.find(e => e.muster && e.muster.id.startsWith('P-'));
  pruef('Muster „' + satz + '“', s && s.muster.id === id, s && s.muster.id);
}
// widersprüchlich: zahlen und nicht zahlen
{ const r = E.analysieren(kopf + 'Bitte zahlen Sie 20,00 EUR bis zum 30.12.2026. Sie müssen den Betrag nicht bezahlen.\nMit freundlichen Grüßen', heute);
  pruef('Konflikt zahlen/nicht zahlen', r.f.zahlung && r.f.zahlung.z === 'konflikt', r.f.zahlung); }
// Bedingung zählt nicht als Aufforderung
{ const r = E.analysieren(kopf + 'Haben Sie den Betrag bereits gezahlt, betrachten Sie dieses Schreiben bitte als gegenstandslos.\nMit freundlichen Grüßen', heute);
  pruef('Bedingungssatz ist keine Zahlungsaufforderung', !r.f.zahlung, r.f.zahlung); }
// Antrag
for (const [satz, z, id] of [['Dem Antrag wird stattgegeben.', 'ja', 'T-JA'], ['Dem Antrag wird nicht stattgegeben.', 'nein', 'T-NEIN'], ['Ihrem Antrag vom 01.11.2026 wird nicht stattgegeben.', 'nein', 'T-NEIN']]) {
  const r = E.analysieren('Jobcenter Musterstadt\nMusterstadt, 10.12.2026\n\nSehr geehrte Frau Demir,\n' + satz + '\nMit freundlichen Grüßen', heute);
  pruef('Antrag „' + satz + '“', r.f.antrag && r.f.antrag.z === z, r.f.antrag);
  pruef('Muster „' + satz + '“', r.einfach[0] && r.einfach[0].muster && r.einfach[0].muster.id === id, r.einfach[0] && r.einfach[0].muster);
}
// Regel darf eine Verneinung im Platzhalter nicht verschlucken
{ const v = E.vereinfachen('Der Betrag ist nicht ⟦1⟧ unter Angabe der BG-Nummer auf folgendes Konto zu überweisen.');
  pruef('Verneinung im Platzhalter bleibt', /nicht/.test(v.x) && !/Überweisen Sie den Betrag/.test(v.x), v.x); }
// Jede vereinfachte Fassung behält die Verneinung
for (const b of D.beispielBriefe(heute)) for (const s of E.analysieren(b.text, heute).einfach) {
  const orig = b.text.length && E.analysieren(b.text, heute).text.slice(s.s, s.e);
  if (/\b(nicht|kein\w*)\b/i.test(orig)) {
    pruef('Verneinung bleibt (Regeln) ' + b.id, /\b(nicht|kein\w*|nichts|ohne)\b/i.test(s.x), s.x);
    if (s.muster) pruef('Verneinung bleibt (Muster ' + s.muster.id + ')', /\b(nicht|kein\w*|nichts|ohne)\b/i.test(s.muster.vorlagen.de), s.muster.vorlagen.de);
  }
}

// 3. Mehrere Fristen, zwei Briefarten
{ const r = E.analysieren('Jobcenter Musterstadt\nMusterstadt, 10.12.2026\n\nSehr geehrte Frau Demir,\nBitte reichen Sie die Kontoauszüge bis zum 20.12.2026 ein. Den Arbeitsvertrag senden Sie bitte bis zum 05.01.2027.\nMit freundlichen Grüßen', heute);
  pruef('mehrere Fristen erkannt', r.f.fristKandidaten && r.f.fristKandidaten.length === 2, r.f.fristKandidaten); }
{ const r = E.analysieren('Aufhebungs- und Erstattungsbescheid\nSehr geehrte Frau Demir,\nDie Leistungen sind zu erstatten. Gegen diesen Bescheid ist ein Widerspruch möglich (Rechtsbehelfsbelehrung). Diese Anhörung gibt Ihnen Gelegenheit, sich zu äußern, da Sie Leistungen zu Unrecht erhalten haben.\nMit freundlichen Grüßen', heute);
  pruef('zwei Briefarten → nachfragen', r.typ === 'unbekannt' && r.art.kandidaten.length >= 2, [r.typ, r.art.punkte, r.art.kandidaten]); }

// 3b. Störungen wie aus der Texterkennung
{ const T = JSON.parse(require('fs').readFileSync('paket/kleinkram-testfaelle.json', 'utf8'));
  for (const v of T.ocr_varianten) { const r = E.analysieren(v.text, heute), x = v.erwartet;
    pruef(v.id + ' Briefart', r.typ === x.briefart, r.typ);
    if (x.frist) pruef(v.id + ' Frist', r.f.frist && E.dmy(r.f.frist.d) === x.frist, r.f.frist && E.dmy(r.f.frist.d));
    if (x.unterlagen) pruef(v.id + ' Unterlagen', (r.f.unterlagen || []).length === x.unterlagen);
    if (x.betrag) pruef(v.id + ' Betrag', r.f.betrag && r.f.betrag.roh === x.betrag);
    if (x.betrag_unsicher_oder) pruef(v.id + ' kein falscher Betrag', !r.f.betrag || Math.round(r.f.betrag.wert * 100) === Math.round(+x.betrag_unsicher_oder.replace(/[^\d,]/g, '').replace(',', '.') * 100), r.f.betrag);
    if (x.betrag_unsicher_oder) pruef(v.id + ' als unsicher markiert', r.f.unsicher && r.f.unsicher.length > 0);
    if (v.id === 'ocr-trennung') pruef(v.id + ' Muster trotz Trennung', r.einfach.filter(s => !s.punkt).every(s => s.muster), r.einfach.filter(s => !s.punkt && !s.muster).map(s => s.x)); } }

// 3c. Leerzeilen mitten im Satz (Texterkennung): Rechtsbehelfsbelehrung darf keine Frist zum Handeln erzeugen
{ const r = E.analysieren('Jobcenter Musterstadt\nMusterstadt, 10.12.2026\n\nAblehnungsbescheid\n\nSehr geehrte Frau Demir,\n\nIhr Antrag vom 20.11.2026 wird abgelehnt.\n\nRechtsbehelfsbelehrung:\n\nGegen diesen Bescheid kann innerhalb eines Monats nach seiner Bekanntgabe\n\nWiderspruch erhoben werden.\n\nMit freundlichen Grüßen', heute);
  pruef('Leerzeile im Satz: keine erfundene Frist', !r.f.frist, r.f.frist && E.dmy(r.f.frist.d));
  pruef('Leerzeile im Satz: Widerspruchsfrist erkannt', r.f.wfrist && E.dmy(r.f.wfrist.d) === '14.01.2027', r.f.wfrist && E.dmy(r.f.wfrist.d)); }

// 4. Vorlagen vollständig: jede Sprache, gleiche Platzhalter
for (const [id, , v] of M.MUSTER) {
  const ph = t => (t.match(/\{\d\??\}/g) || []).map(x => x.replace('?', '')).sort().join();
  for (const l of ['de', 'tr', 'ar', 'uk', 'en']) {
    pruef(id + ' hat ' + l, !!v[l]);
    if (v[l]) pruef(id + ' Platzhalter ' + l, ph(v[l]) === ph(v.de), [ph(v[l]), ph(v.de)]);
  }
}
for (const [k, t] of Object.entries(D.TYPES)) for (const l of ['de', 'tr', 'ar', 'uk', 'en']) pruef('Briefart ' + k + ' hat ' + l, t[l] && t[l].todo.length === t.de.todo.length);
for (const k of ['achtung', 'neg', 'negTodo', 'antrag', 'welche', 'keins', 'mehrFristen', 'ungeprueft']) for (const l of ['de', 'tr', 'ar', 'uk', 'en']) pruef('UI ' + k + ' ' + l, D.UI[l][k] !== undefined);

console.log(`\n${ok} Prüfungen bestanden, ${fehl} fehlgeschlagen. Satzmuster: ${mitMuster} von ${saetze} Sätzen der Beispielbriefe haben eine geprüfte Übersetzung.`);
process.exit(fehl ? 1 : 0);
