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
  /* Handy-OCR mit schmalen Zeilen und vertauschten Spalten: „Datum:“ steht allein, das Datum weiter unten und zerrissen („29.09. 2027“) */
  ...(() => { const t = 'Stadtkasse Musterhausen\nFrau Eva Beispiel\n12345 Musterhausen\nSehr geehrte Frau Beispiel,\nfür Ihre Anmeldung werden die\nGebühren wie folgt festgesetzt:\nMit freundlichen Grüßen\nDatum:\n(Maschinell erstellt)\n29.09. 2027\nBitte überweisen Sie\nden fälligen Betrag von 40,00 EUR\ninnerhalb von zehn Kalendertagen nach\nBekanntgabe dieses Bescheides an die\nStadtkasse.\nGegen diesen Bescheid kann innerhalb eines\nMonats nach Bekanntgabe Widerspruch bei der\nStadt\nMusterhausen schriftlich eingelegt werden.';
    return [
      { name: 'zerrissenes Datum, Etikett allein', feld: 'briefdatum', soll: '29.09.2027', text: t },
      { name: 'Frist über schmale Zeilen', feld: 'frist', soll: '13.10.2027', text: t },
      { name: 'Widerspruchsfrist mit kurzer Restzeile', feld: 'weitere_fristen', soll: ['03.11.2027'], text: t },
    ]; })(),
  /* Fristdatum am Zeilenende, Verb in der nächsten Zeile: das Datum gehört zum Satz und schließt die Zeile nicht ab */
  ...[
    'Der Betrag von 40,00 EUR ist bis zum 13.10.2027\nan die Stadtkasse zu überweisen.',
    'Sie werden gebeten, den Betrag von 40,00 EUR bis zum 13.10.2027\nzu überweisen.',
    'Den Betrag von 40,00 EUR bitten wir bis spätestens 13.10.2027\nzu überweisen.',
  ].map((satz, i) => ({ name: 'Fristdatum am Zeilenende ' + (i + 1), feld: 'frist', soll: '13.10.2027',
    text: 'Stadt Musterhausen\nDatum: 29.09.2027\nBetreff: Gebührenbescheid\nSehr geehrte Frau Beispiel,\n' + satz + '\nMit freundlichen Grüßen' })),
  { name: 'Steuerverb im selben Satz („bitten wir … zu überweisen“)', feld: 'zahlung', soll: 'ja',
    text: 'Stadt Musterhausen\nDatum: 29.09.2027\nBetreff: Gebührenbescheid\nSehr geehrte Frau Beispiel,\nDen Betrag von 40,00 EUR bitten wir bis spätestens 13.10.2027 zu überweisen.\nMit freundlichen Grüßen' },
];
let ok = 0;
for (const f of faelle) {
  const ist = e.brief(f.text)[f.feld];
  const gut = JSON.stringify(ist) === JSON.stringify(f.soll); if (gut) ok++;
  console.log(`${gut ? '✓' : '✗'} ${f.name}: ${f.feld} = ${JSON.stringify(ist)}${gut ? '' : ' (soll ' + JSON.stringify(f.soll) + ')'}`);
}
console.log(`OCR-Fälle richtig: ${ok}/${faelle.length}`);
process.exitCode = ok === faelle.length ? 0 : 1;
