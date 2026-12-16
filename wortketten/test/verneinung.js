/* Verneinungslogik: Floskeln, doppelte Verneinung, Zeitgrenzen, Fälligkeit, Folgen bei Versäumnis, Feiertage.
   Alle Sätze sind erfunden.   node test/verneinung.js */
const W = require('../src/engine.js');
const e = W.erstelle();
let ok = 0, n = 0;
const pruefe = (name, gut, info) => { n++; if (gut) ok++; else console.log('✗', name, info || ''); };

/* Satzebene: Modalität des Rahmens, der die eigentliche Handlung trägt */
const rahmen = s => { const a = e.analysiere(s); return [].concat(...(a.abschnitte || a).map(x => x.rahmen || [])); };
const haupt = (s, h) => rahmen(s).find(f => !h || f.handlung === h) || {};
for (const [satz, handlung, modal, frist] of [
  ['Bitte zahlen Sie den Betrag bis zum 15.01.2027.', 'zahlen', 'aufforderung', '15.01.2027'],
  ['Sie müssen nichts weiter unternehmen.', 'unternehmen', 'keine_pflicht'],
  ['Versäumen Sie nicht, die Unterlagen bis zum 31.01.2027 einzureichen.', 'einreichen', 'aufforderung', '31.01.2027'],
  ['Bitte vergessen Sie nicht, den Antrag bis zum 31.01.2027 zu unterschreiben.', 'unterschreiben', 'aufforderung', '31.01.2027'],
  ['Unterlassen Sie es, das Grundstück zu betreten.', 'betreten', 'verbot'],
  ['Sie haben es versäumt, die Unterlagen einzureichen.', 'einreichen', 'tatsache'],
  ['Ein Widerspruch ist nicht erforderlich.', 'sein', 'keine_pflicht'],
  ['Eine Zahlung ist nicht notwendig.', 'sein', 'keine_pflicht'],
  ['Ihre Unterschrift ist erforderlich.', 'sein', 'pflicht'],
  ['Es war nicht erforderlich.', 'sein', 'tatsache'],
  ['Es ist nicht erforderlich, die Unterlagen einzureichen.', 'einreichen', 'keine_pflicht'],
  ['Es ist nicht erforderlich, dass Sie Belege beifügen.', 'beifügen', 'keine_pflicht'],
  ['Es ist erforderlich, dass Sie die Unterlagen bis zum 31.01.2027 einreichen.', 'einreichen', 'pflicht', '31.01.2027'],
  ['Es besteht kein Handlungsbedarf.', null, 'keine_pflicht'],
  ['Sie sind nicht verpflichtet, Belege beizufügen, jedoch müssen Sie die Summe angeben.', 'beifügen', 'keine_pflicht'],
  ['Sie sind nicht verpflichtet, Belege beizufügen, jedoch müssen Sie die Summe angeben.', 'angeben', 'pflicht'],
  ['Zahlen Sie nicht später als am 15.01.2027.', 'zahlen', 'aufforderung', '15.01.2027'],
  ['Bitte zahlen Sie nicht vor dem 15.01.2027.', 'zahlen', 'aufforderung'],
  ['Bitte zahlen Sie nicht vor Erhalt des Bescheids.', 'zahlen', 'aufforderung'],
  ['Sie dürfen nicht vor dem 01.03.2027 einreisen.', 'einreisen', 'verbot'],
  ['Kommen Sie bitte nicht vor Ort.', 'kommen', 'verbot'],
  ['Die Belege sind einzureichen.', 'einreichen', 'pflicht'],
  ['Der Betrag ist zu zahlen.', 'zahlen', 'pflicht'],
  ['Nicht nur die Erklärung, sondern auch die Belege sind einzureichen.', 'einreichen', 'pflicht'],
  ['Sie müssen nicht nur die Erklärung, sondern auch die Belege einreichen.', 'einreichen', 'pflicht'],
  ['Sie müssen die Miete nicht mehr überweisen.', 'überweisen', 'keine_pflicht'],
  ['Sie brauchen nichts zu tun.', 'tun', 'keine_pflicht'],
]) {
  const f = haupt(satz, handlung);
  pruefe(satz + ' → ' + (handlung || '') + ' ' + modal, f.modal === modal && (!frist || (f.frist && f.frist.bis) === frist),
    'ist ' + f.handlung + ' ' + f.modal + ' frist ' + (f.frist && f.frist.bis));
}
{ const f = haupt('Sofern Sie nicht widersprechen, gilt der Bescheid als anerkannt.');
  pruefe('sofern nicht → Bedingung', f.bedingung && f.bedingung.negiert, JSON.stringify(f.bedingung && f.bedingung.text)); }
{ const f = haupt('Bitte zahlen Sie bis zum 15.01.2027, es sei denn, Sie haben bereits gezahlt.', 'zahlen');
  pruefe('es sei denn → Bedingung', f.modal === 'aufforderung' && !!f.bedingung_neg, f.modal); }
{ const f = haupt('Die Zahlung ist erst nach Erhalt des Bescheids fällig, nicht vorher.');
  pruefe('„nicht vorher“ ist keine Verbpartikel', f.handlung === 'sein' && !f.negiert, f.handlung + ' neg ' + f.negiert); }

/* Briefebene */
const kopf = (datum, betreff) => `Stadt Musterhausen\nDatum: ${datum}\nBetreff: ${betreff}\nSehr geehrte Frau Beispiel,\n`;
const brief = (t, datum = '05.01.2027', betreff = 'Gebührenbescheid') => e.brief(kopf(datum, betreff) + t + '\nMit freundlichen Grüßen');
for (const satz of ['Der Betrag ist am 15.01.2027 fällig.', 'Der Betrag ist bis zum 15.01.2027 fällig.', 'Der Betrag ist fällig am 15.01.2027.', 'Die Gebühr wird zum 15.01.2027 fällig.']) {
  const b = brief('die Gebühr beträgt 45,00 EUR. ' + satz);
  pruefe('fällig: ' + satz, b.frist === '15.01.2027' && b.zahlung === 'ja' && b.briefart === 'zahlungsaufforderung', b.frist + ' ' + b.zahlung + ' ' + b.briefart);
}
{ const b = brief('die Gebühr beträgt 45,00 EUR. Der Betrag ist am 15.01.2027 fällig und wird an diesem Tag per Lastschrift von Ihrem Konto eingezogen.');
  pruefe('fällig mit Lastschrift → keine eigene Zahlungsfrist', !b.aufgaben.some(a => a.abgeleitet === 'faellig'), JSON.stringify(b.aufgaben)); }
{ const b = brief('Ihr Guthaben beträgt 45,00 EUR. Die Erstattung ist am 15.01.2027 fällig.', '05.01.2027', 'Erstattung');
  pruefe('Erstattung fällig → kein Auftrag', !b.aufgaben.some(a => a.abgeleitet === 'faellig'), JSON.stringify(b.aufgaben)); }
{ const b = brief('die Gebühr beträgt 45,00 EUR. Sollten Sie den Betrag nicht bis zum 15.01.2027 zahlen, wird ein Säumniszuschlag erhoben.');
  pruefe('Sollten Sie … nicht bis … zahlen → Pflicht mit Frist', b.frist === '15.01.2027' && b.zahlung === 'ja' && b.aufgaben.some(a => a.abgeleitet === 'folge'), b.frist + ' ' + JSON.stringify(b.aufgaben)); }
{ const b = brief('Sollten Sie nicht bis zum 15.01.2027 widersprechen, wird der Bescheid bestandskräftig.', '05.01.2027', 'Bescheid');
  pruefe('Sollten Sie … nicht widersprechen (keine negative Folge) → kein Auftrag', !b.aufgaben.some(a => a.abgeleitet === 'folge'), JSON.stringify(b.aufgaben)); }
for (const s of ['Falls Sie bereits gezahlt haben, ist dieses Schreiben gegenstandslos.', 'Sollten Sie den Betrag bereits überwiesen haben, betrachten Sie dieses Schreiben bitte als gegenstandslos.']) {
  const b = brief('bitte zahlen Sie 45,00 EUR bis zum 15.01.2027. ' + s, '05.01.2027', 'Mahnung');
  const z = b.aufgaben.find(a => a.handlung === 'zahlen');
  pruefe('gegenstandslos: ' + s, b.frist === '15.01.2027' && z && !!z.hinfaellig_wenn, b.frist + ' ' + JSON.stringify(z));
}
/* Feiertage: Fristende auf einem bundesweiten Feiertag → nächster Werktag */
for (const [datum, soll, wo] of [['30.08.2028', '04.10.2028', 'Tag der Deutschen Einheit'], ['21.11.2027', '27.12.2027', 'Weihnachten + Sonntag'],
  ['27.02.2027', '05.04.2027', 'Samstag vor Ostern'], ['22.02.2027', '30.03.2027', 'Karfreitag bis Ostermontag'], ['13.04.2027', '18.05.2027', 'Pfingstmontag'],
  ['02.12.2027', '06.01.2028', 'kein bundesweiter Feiertag (Heilige Drei Könige nur in einigen Ländern)']]) {
  const b = brief('Gegen diesen Bescheid können Sie innerhalb eines Monats nach Bekanntgabe Widerspruch einlegen.', datum, 'Bescheid über Gebühren');
  pruefe('Feiertag: ' + wo, b.frist === soll, 'ist ' + b.frist);
}
console.log(`Verneinung, Floskeln und Fristen: ${ok}/${n}`);
process.exitCode = ok === n ? 0 : 1;
