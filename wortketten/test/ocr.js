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
  /* schmale Spalten (Handy-OCR, 30–45 Zeichen): jede Zeile ist kurz, der Satz läuft trotzdem weiter */
  ...(() => { const k = 'Stadt Musterhausen\nDatum: 01.11.2027\nBetreff: Vorladung\nSehr geehrter Herr Beispiel,\n';
    return [
      { name: 'Wochentag mit „den“ am Zeilenende', feld: 'termin', soll: '22.11.2027 15:45',
        text: k + 'Sie werden gebeten, am Montag, den 22.11.2027\num 15:45 Uhr im Rathaus, Zimmer 4,\nvorzusprechen.\nMit freundlichen Grüßen' },
      { name: 'Etikett mit Doppelpunkt, Datum in der nächsten Zeile', feld: 'termin', soll: '04.11.2027 10:15',
        text: k + 'Termin zur Vorsprache und Abholung:\n04.11.2027 um 10:15 Uhr, Zimmer 201.\nMit freundlichen Grüßen' },
      { name: 'Klammer mit Abkürzung am Zeilenende', feld: 'frist', soll: '15.11.2027',
        text: 'Agentur für Arbeit Musterhausen\nDatum: 01.11.2027\nBetreff: Anhörung zum Eintritt einer Sperrzeit\nSehr geehrter Herr Beispiel,\nzu Ihrem Meldetermin am 25.10.2027 sind Sie nicht erschienen.\nBevor über eine Sperrzeit entschieden wird,\nerhalten Sie Gelegenheit, sich bis\nspätestens zum 15.11.2027 schriftlich zu\näußern und wichtige Gründe (z. B.\nArbeitsunfähigkeit) nachzuweisen.\nMit freundlichen Grüßen' },
      { name: 'Einschub mit Gedankenstrichen über zwei Zeilen', feld: 'weitere_fristen', soll: ['14.11.2027'],
        text: k.replace('Vorladung', 'Genehmigung einer Halteverbotszone') + 'Auflagen: Die Verkehrszeichen sind mindestens\n72 Stunden vorher – spätestens am 14.11.2027\n– aufzustellen; ein Protokoll ist zu führen.\nBitte überweisen Sie die Gebühr von 50,00 EUR\nbis zum 20.11.2027 an die Stadtkasse.\nMit freundlichen Grüßen' },
      { name: 'Zeile endet auf Funktionswort („Gegen“)', feld: 'frist', soll: '06.12.2027',
        text: k.replace('Vorladung', 'Bescheid') + 'Die Gebühr wird auf 20,00 EUR\nfestgesetzt.\nRechtsbehelfsbelehrung: Gegen\ndiesen Bescheid kann innerhalb\neines Monats nach Bekanntgabe\nWiderspruch beim Bürgeramt\nMusterhausen erhoben werden.\nMit freundlichen Grüßen' },
      { name: 'volle Zeile endet groß, nächste Zeile groß', feld: 'frist', soll: '12.11.2027',
        text: k + 'Nach § 55 OWiG erhalten Sie\nGelegenheit, sich innerhalb einer\nWoche nach Zugang dieses Schreibens\nzu äußern.\nMit freundlichen Grüßen' },
    ]; })(),
  /* OCR-Lesefehler in Daten und Beträgen (src/ocr.js) */
  ...(() => { const k = 'Stadt Musterhausen\nDatum: 01.11.2027\nBetreff: Gebührenbescheid\nSehr geehrte Frau Beispiel,\n';
    const f = (name, feld, soll, satz, kopf = k) => ({ name, feld, soll, text: kopf + satz + '\nMit freundlichen Grüßen' });
    return [
      f('Datum ohne zweiten Punkt', 'frist', '15.11.2027', 'Bitte überweisen Sie 40,00 EUR bis zum 15.112027 an die Stadtkasse.'),
      f('Komma und Doppelpunkt im Datum', 'frist', '15.11.2027', 'Bitte überweisen Sie 40,00 EUR bis zum 15,11:2027 an die Stadtkasse.'),
      f('O statt 0, l statt 1', 'frist', '10.11.2027', 'Bitte überweisen Sie 40,00 EUR bis zum lO.ll.2O27 an die Stadtkasse.'),
      f('Anführungszeichen im Datum', 'frist', '15.11.2027', 'Bitte überweisen Sie 40,00 EUR bis zum 15.11. ‚2027 an die Stadtkasse.'),
      f('unmögliches Jahr (0 als 8 gelesen)', 'briefdatum', '01.11.2027', 'Bitte überweisen Sie 40,00 EUR bis zum 15.11.2027.', k.replace('01.11.2027', '01.11.2827')),
      f('verlesenes Etikett ohne Anrede', 'briefdatum', '01.11.2027', 'Bitte überweisen Sie 40,00 EUR bis zum 15.11.2027.', 'Amtsgericht Musterhausen\nDatun: 01.11.2027\nBetreff: Mahnbescheid\n'),
      f('Betrag mit Punkt statt Komma', 'betrag', '86,40 EUR', 'Bitte überweisen Sie 86.40 EUR bis zum 15.11.2027.'),
      f('Betrag mit Leerzeichen und verlesenem EUR', 'betrag', '86,40 EUR', 'Bitte überweisen Sie 86, 40 FUR bis zum 15.11.2027.'),
      /* nicht reparieren: Nummer ohne Datumswort, Aufzählung mit Kommas */
      f('Nummer bleibt Nummer', 'frist', null, 'Ihr Zeichen lautet Az. 2611.2027, bitte stets angeben.'),
    ]; })(),
];
let ok = 0;
for (const f of faelle) {
  const ist = e.brief(f.text)[f.feld];
  const gut = JSON.stringify(ist) === JSON.stringify(f.soll); if (gut) ok++;
  console.log(`${gut ? '✓' : '✗'} ${f.name}: ${f.feld} = ${JSON.stringify(ist)}${gut ? '' : ' (soll ' + JSON.stringify(f.soll) + ')'}`);
}
console.log(`OCR-Fälle richtig: ${ok}/${faelle.length}`);
process.exitCode = ok === faelle.length ? 0 : 1;
