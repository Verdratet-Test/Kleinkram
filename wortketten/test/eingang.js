/* Eingang: Unicode-Varianten, verlesenes „Datum;“, Randmüll der Texterkennung. Saubere Texte bleiben gleich.
   Alle Texte sind erfunden.   node test/eingang.js */
const E = require('../src/engine.js');
const e = E.erstelle();
let ok = 0, n = 0;
const pruefe = (name, gut, info) => { n++; if (gut) ok++; else console.log('✗', name, info || ''); };
const brief = 'Stadt Musterhausen\nDatum: 05.01.2027\nBetreff: Gebührenbescheid\n\nSehr geehrte Frau Beispiel,\n\nbitte überweisen Sie die Gebühr in Höhe von 45,00 EUR bis zum 15.01.2027. Für Rückfragen stehen wir gern zur Verfügung.\n\nMit freundlichen Grüßen';
const sig = b => JSON.stringify(['briefdatum', 'briefart', 'frist', 'betrag', 'zahlung'].map(k => b[k]));
const basis = e.brief(brief);
pruefe('Grundfall', sig(basis) === JSON.stringify(['05.01.2027', 'zahlungsaufforderung', '15.01.2027', '45,00 EUR', 'ja']) && basis.pruefen.length === 0, sig(basis));
for (const [name, t] of [
  ['zerlegte Umlaute (NFD)', brief.normalize('NFD')],
  ['geschützte Leerzeichen', brief.replace(/ (?=\d|EUR)/g, ' ')],
  ['schmales Leerzeichen', brief.replace(/ EUR/g, ' EUR')],
  ['„Datum;“ statt „Datum:“', brief.replace('Datum:', 'Datum;')],
  ['Fremdbuchstabe „Datım:“', brief.replace('Datum:', 'Datım:')],
  ['Randmüll vor „Bitte“', brief.replace('bitte überweisen', 'EL Bitte überweisen').replace('Frau Beispiel,\n\n', 'Frau Beispiel,\n\n')],
  ['Randmüll „~“ am Zeilenanfang', brief.replace('Für Rückfragen', '~ Für Rückfragen')],
  ['Windows-Zeilenenden', brief.replace(/\n/g, '\r\n')],
]) { const b = e.brief(t); pruefe(name, sig(b) === sig(basis), sig(b)); }
for (const [roh, soll] of [['EL Bitte reichen Sie ein.', 'Bitte reichen Sie ein.'], ['a) Bitte zahlen', 'a) Bitte zahlen'], ['1. Bitte zahlen', '1. Bitte zahlen'],
  ['- Bitte zahlen', '- Bitte zahlen'], ['Am Montag', 'Am Montag'], ['Es Bitte', 'Es Bitte'], ['Dr Müller', 'Dr Müller'], ['§ Bitte', '§ Bitte']])
  pruefe('Randmüll: ' + roh, E.eingang(roh, e.lex) === soll, E.eingang(roh, e.lex));
pruefe('Randmüll abschaltbar', E.eingang('EL Bitte', e.lex, { randmuell: false }) === 'EL Bitte');
{ const b = e.brief(brief.replace('Datum: 05.01.2027\n', ''));
  pruefe('Bitte prüfen: ohne Briefdatum', b.pruefen.some(x => x.regel === 'ohne_briefdatum' && x.feld === 'briefdatum'), JSON.stringify(b.pruefen)); }
{ const b = e.brief(brief.replace('bis zum 15.01.2027', 'bis zum 15.01.2029'));
  pruefe('Bitte prüfen: Frist über ein Jahr', b.pruefen.some(x => x.regel === 'frist_ueber_jahr'), JSON.stringify(b.pruefen)); }
{ const b = e.brief(brief.replace(' bis zum 15.01.2027', ''));
  pruefe('Bitte prüfen: Zahlung ohne Frist', b.pruefen.some(x => x.regel === 'zahlung_ohne_frist'), JSON.stringify(b.pruefen)); }
console.log(`Eingang und Bitte-prüfen: ${ok}/${n}`);
process.exitCode = ok === n ? 0 : 1;
