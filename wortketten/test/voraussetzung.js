/* Voraussetzungen über Satzgrenzen hinweg und zwei Lesefehler (Zeitspanne, Aufzählung mit Beträgen).
   Alle Sätze sind erfunden.   node test/voraussetzung.js */
const W = require('../src/engine.js');
const e = W.erstelle();
const brief = t => e.brief('Datum: 01.12.2026\nBetreff: Hinweis\n\nSehr geehrte Damen und Herren,\n\n' + t + '\n\nMit freundlichen Grüßen');
let ok = 0, n = 0;
const pruefe = (name, gut, info) => { n++; if (gut) ok++; else console.log('✗', name, info || ''); };

for (const verb of ['zahlen', 'erscheinen', 'unterschreiben', 'antworten']) {
  const regel = 'Sie müssen nur dann ' + verb + ', wenn eine Freigabe vorliegt. ';
  const nein = 'In Ihrem Fall liegt keine Freigabe vor.';
  for (const [text, soll] of [
    [nein, 'fehlt'], ['Eine Freigabe liegt nicht vor.', 'fehlt'], ['', null], ['Eine Freigabe liegt vor.', 'offen'],
    ['Eine Genehmigung liegt nicht vor.', null], [nein + ' Sie müssen dennoch ' + verb + '.', 'unklar'],
    ['Eine Freigabe liegt nicht vor?', null], [nein + ' Inzwischen liegt eine Freigabe vor.', 'unklar']]) {
    const v = brief(regel + text).voraussetzungen.find(x => x.handlung === verb);
    pruefe(verb + ' | ' + text, (v ? v.ergebnis : null) === soll, 'ist ' + (v ? v.ergebnis : null));
  }
}
for (const [text, soll, zahlung] of [
  ['Wenn eine Freigabe vorliegt, müssen Sie 50,00 EUR zahlen. Eine Freigabe liegt vor.', 'erfuellt', 'ja'],
  ['Sie müssen nur dann 50,00 EUR zahlen, wenn eine Freigabe vorliegt. Eine Freigabe liegt nicht vor.', 'fehlt', 'nein'],
  ['Sie müssen 50,00 EUR zahlen, es sei denn, eine Befreiung liegt vor. Eine Befreiung liegt nicht vor.', 'erfuellt', 'ja'],
  ['Auf polizeiliche Ladung sind Zeugen nur dann verpflichtet zu erscheinen und auszusagen, wenn der Ladung ein Auftrag der Staatsanwaltschaft zugrunde liegt. Im vorliegenden Verfahren liegt bislang kein staatsanwaltschaftlicher Auftrag vor.', 'fehlt', null],
]) {
  const r = brief(text), v = r.voraussetzungen[0];
  pruefe(text, (v ? v.ergebnis : null) === soll && (zahlung == null || r.zahlung === zahlung), JSON.stringify(r.voraussetzungen) + ' zahlung ' + r.zahlung);
}
{ const r = brief('Auf polizeiliche Ladung sind Zeugen nur dann verpflichtet zu erscheinen und auszusagen, wenn der Ladung ein Auftrag der Staatsanwaltschaft zugrunde liegt. Im vorliegenden Verfahren liegt bislang kein staatsanwaltschaftlicher Auftrag vor.');
  pruefe('beide verbundenen Verben', ['erscheinen', 'aussagen'].every(h => r.voraussetzungen.some(v => v.handlung === h && v.ergebnis === 'fehlt')), JSON.stringify(r.voraussetzungen.map(v => v.handlung))); }
{ const r = brief('Unser Mitarbeiter kommt am 17.12.2026 zwischen 8 und 12 Uhr zu Ihnen. Bitte sorgen Sie dafür, dass der Zähler zugänglich ist.');
  pruefe('Zeitspanne als Termin', r.termin === '17.12.2026 08:00', r.termin); }
{ const r = brief('Folgende Beträge sind offen:\n\n- Hauptforderung: 1.200,00 EUR\n- Mahngebühr: 52,00 EUR\n- Gesamtbetrag: 1.252,00 EUR\n\nBitte zahlen Sie den Gesamtbetrag bis zum 15.12.2026.');
  pruefe('Betrag aus Aufzählung', r.betrag === '1.252,00 EUR', r.betrag); }
console.log(`Voraussetzungen und Lesefehler: ${ok}/${n}`);
process.exitCode = ok === n ? 0 : 1;
