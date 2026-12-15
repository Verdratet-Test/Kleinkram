/* OCR-Robustheit: erfundene Briefköpfe und Absätze, wie Tesseract sie aus Scans liefert
   (keine Leerzeilen, verlesene Etiketten, Leerzeilen mitten im Satz). Aufruf: node test/ocr.js */
const W = require('../src/engine.js');
const e = W.erstelle();
const faelle = [
  { name: 'verlesenes „Datum“ am Ende der Anschriftzeile', feld: 'briefdatum', soll: '13.08.2027',
    text: 'Stadt Musterhausen\nHerrn Max Beispiel Darum: 13.08.2027\nHauptstraße 1\n12345 Musterhausen\nAblehnungsbescheid über Ihren Antrag auf Wohngeld\nSehr geehrter Herr Beispiel,\nIhr Antrag vom 01.07.2027 wird abgelehnt.\nMit freundlichen Grüßen' },
  { name: 'Betreff ohne Etikett, ohne Leerzeilen', feld: 'betreff', soll: 'Ablehnungsbescheid über Ihren Antrag auf Wohngeld',
    text: 'Stadt Musterhausen\nHerrn Max Beispiel Datum: 13.08.2027\nHauptstraße 1\n12345 Musterhausen\nAblehnungsbescheid über Ihren Antrag auf Wohngeld\nSehr geehrter Herr Beispiel,\nIhr Antrag vom 01.07.2027 wird abgelehnt.\nMit freundlichen Grüßen' },
  { name: 'beschädigte Anrede', feld: 'betreff', soll: 'Bescheid über die Festsetzung der Hundesteuer',
    text: 'Stadt Musterhausen\nFrau Eva Beispiel\n12345 Musterhausen\nDatum: 02.03.2027\nBescheid über die Festsetzung der Hundesteuer\nr geehrte Frau Beispiel,\ndie Hundesteuer wird auf 96,00 EUR festgesetzt.\nMit freundlichen Grüßen' },
  { name: 'Leerzeile mitten im Satz', feld: 'frist', soll: '12.05.2028',
    text: 'Finanzamt Musterhausen\nDatum: 02.05.2028\nBetreff: Mahnung\nSehr geehrte Frau Beispiel,\ndie unten genannten Steuern sind bislang nicht eingegangen. Ich fordere Sie hiermit auf, den offenen\n\nGesamtbetrag von 250,00 EUR spätestens bis zum 12.05.2028 zu begleichen.\nMit freundlichen Grüßen' },
  { name: 'Unterstriche vor dem Satz', feld: 'frist', soll: '26.01.2028',
    text: 'Jobcenter Musterhausen\nDatum: 05.01.2028\nBetreff: Aufforderung zur Mitwirkung\nSehr geehrter Herr Beispiel,\nfür die Prüfung fehlen noch Unterlagen.\n___ Bitte reichen Sie die Kontoauszüge bis spätestens zum 26.01.2028 ein.\nMit freundlichen Grüßen' },
];
let ok = 0;
for (const f of faelle) {
  const ist = e.brief(f.text)[f.feld];
  const gut = ist === f.soll; if (gut) ok++;
  console.log(`${gut ? '✓' : '✗'} ${f.name}: ${f.feld} = ${JSON.stringify(ist)}${gut ? '' : ' (soll ' + JSON.stringify(f.soll) + ')'}`);
}
console.log(`OCR-Fälle richtig: ${ok}/${faelle.length}`);
process.exitCode = ok === faelle.length ? 0 : 1;
