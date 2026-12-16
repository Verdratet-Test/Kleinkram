/* Rechnungen, Mahnungen und Schreiben ohne Behördenform: Betrag „€ 500,-“, Rechenblock ohne Tabellenstriche, „bitten um Überweisung“,
   ausgeschriebener Monat, fehlendes Komma vor dem zu-Infinitiv, Datum auf eigener Zeile, Prüfbericht, Strafbefehl.
   Alle Texte sind erfunden.   node test/rechnung.js */
const E = require('../src/engine.js');
const e = E.erstelle();
let ok = 0, n = 0;
const pruefe = (name, gut, info) => { n++; if (gut) ok++; else console.log('✗', name, info || ''); };
const auf = b => JSON.stringify(b.aufgaben.map(a => [a.handlung, a.modal, a.frist, !!a.bedingt]));

{ const b = e.brief(`Praxis Beispiel
Musterweg 1
12345 Musterhausen

Herrn
Max Muster
Musterstr. 2
12345 Musterhausen

Mahnung zu
Rechnungnr. 1001 + 1002

30.10.2026

Sehr geehrter Herr Muster,

die oben genannten Rechnungen wurden noch nicht beglichen.

Bitte zahlen Sie bis spätestens 16.11.2026 durch Überweisung auf oben angegebenes Konto:

                € 300,-
Mahnkosten      € 10,-
Summe           € 310,-

Mit freundlichen Grüßen`);
  pruefe('„Mahnung zu“ / „Rechnungnr. …“: Mahnung', b.briefart === 'mahnung', b.briefart + ' ' + b.betreff);
  pruefe('Rechenblock „€ 300,- / Mahnkosten € 10,- / Summe € 310,-“', b.betrag === '310,00 EUR', b.betrag);
  pruefe('Mahnung: Frist und Zahlung', b.frist === '16.11.2026' && b.zahlung === 'ja', b.frist + ' ' + b.zahlung); }

{ const b = e.brief(`Praxis Beispiel, Musterweg 1, 12345 Musterhausen

Herrn
Max Muster

Rechnungnr. 2001
(Juni 2026)

03.07.2026

Sehr geehrter Herr Muster,

für die Behandlung am 02.06.2026 stelle ich Ihnen in Rechnung:

€ 125,-

Ich bitte um Überweisung auf oben angegebenes Konto.

Mit freundlichen Grüßen`);
  pruefe('„Ich bitte um Überweisung“: Zahlungsauftrag ohne Frist', auf(b) === JSON.stringify([['zahlen', 'aufforderung', null, false]]) && b.zahlung === 'ja', auf(b));
  pruefe('Rechnung ohne Frist: Zahlungsaufforderung', b.briefart === 'zahlungsaufforderung' && !b.frist, b.briefart);
  pruefe('einzelne Betragszeile „€ 125,-“', b.betrag === '125,00 EUR', b.betrag);
  pruefe('zweizeiliger Betreff mit Klammer', b.betreff === 'Rechnungnr. 2001 (Juni 2026)', b.betreff); }

{ const b = e.brief('Datum: 08.04.2026\n\nZahlungserinnerung\n\nSehr geehrte Frau Beispiel,\n\nwir bitten um Überprüfung und Überweisung des fälligen Betrages spätestens bis zum 20.04.2026.\n\nMit freundlichen Grüßen');
  pruefe('„bitten um Überprüfung und Überweisung … bis“: Zahlung mit Frist', b.aufgaben.some(a => a.handlung === 'zahlen' && a.frist === '20.04.2026') && b.zahlung === 'ja', auf(b)); }
{ const b = e.brief('Datum: 08.04.2026\n\n| Bahlungserinnerung\n\nSehr geehrte Frau Beispiel,\n\nbitte überweisen Sie 50,00 EUR bis zum 20.04.2026.\n\nMit freundlichen Grüßen');
  pruefe('verlesenes Stichwort „Bahlungserinnerung“: Mahnung', b.briefart === 'mahnung' && b.betreff === 'Zahlungserinnerung', b.briefart + ' ' + b.betreff); }
{ const b = e.brief('Stadt Musterhausen\nAnhörung vom: 02.10.2026\nDatum: 20.10.2026\n\nBetreff: Aufhebungsbescheid\n\nSehr geehrte Frau Beispiel,\n\nbitte überweisen Sie 50,00 EUR bis zum 20.11.2026.');
  pruefe('„Anhörung vom: …“ ist keine Anhörung', b.briefart !== 'anhoerung', b.briefart); }

{ const b = e.brief(`Erika Beispiel
Musterweg 4
12345 Musterhausen

Max Muster                                     Musterhausen, 28. Dezember 2026
Musterstr. 2

Schaden vom 18.11.2026

Sehr geehrter Herr Muster,

durch einen Kostenvoranschlag haben sich Kosten in folgender Höhe ergeben:

Reparatur der Tür                 376,14 €
Kostenvoranschlag                  55,00 €
Gesamt entstandene Kosten         431,14 €

Hiermit fordere ich Sie auf diese Forderung bis spätestens zum 12. Januar 2027 in Form einer Überweisung zu begleichen.`);
  pruefe('„Musterhausen, 28. Dezember 2026“ am Zeilenende', b.briefdatum === '28.12.2026', b.briefdatum);
  pruefe('„fordere ich Sie auf … zu begleichen“ ohne Komma: Zahlungsauftrag', b.aufgaben.some(a => a.handlung === 'zahlen' && a.modal === 'aufforderung' && a.frist === '12.01.2027'), auf(b));
  pruefe('privat: Zahlungsaufforderung mit Betrag', b.briefart === 'zahlungsaufforderung' && b.betrag === '431,14 EUR' && b.zahlung === 'ja', b.briefart + ' ' + b.betrag); }

{ const b = e.brief('Datum: 29.05.2026\n\nSehr geehrte Frau Beispiel,\n\nSie werden hiermit aufgefordert, die Beseitigung der Mängel bis zum\n\n10.06.2026\n\nwie folgt nachzuweisen oder Ihr Fahrzeug abzumelden:\n\na) Bescheinigung einer Werkstatt');
  pruefe('Datum auf eigener Zeile mitten im Satz', b.frist === '10.06.2026' && b.briefart === 'aufforderung', b.frist + ' ' + b.briefart); }

{ const b = e.brief('Amtsgericht Musterhausen\n\nS t r a f b e f e h l\n\nDie Staatsanwaltschaft legt Ihnen folgenden Sachverhalt zur Last:\n\nSie fuhren am 29.05.2026 gegen 05:45 Uhr mit dem Pkw in Musterhausen, obwohl Sie fahruntüchtig waren.');
  pruefe('Strafbefehl (Sperrschrift, ohne Anrede): Bescheid', b.briefart === 'bescheid', b.briefart);
  pruefe('Tatzeit „Sie fuhren am … um … Uhr“ ist kein Termin', b.termin === null, b.termin); }

{ const b = e.brief(`Prüfstelle Musterhausen
(3) Datum / Ende der HU : 02.04.2026, 08:46 Uhr
(7) Ergebnis : Ohne erkennbare Mängel
(8) Nächste HU / Plakette : März 2028 / ja

Prüfbescheinigung nach Richtlinie 2014/45/EU
Sehr geehrte Kundin, sehr geehrter Kunde,
an Ihrem Fahrzeug wurden keine Mängel festgestellt.

Berechnung (EUR):
Untersuchungsentgelt Netto: 2,52
Werkstattkosten: 4,20
MwSt 19%: 1,28
Gesamtbetrag Brutto: 8,00`);
  pruefe('Prüfbericht: Datum aus „(3) Datum / Ende der HU : …“', b.briefdatum === '02.04.2026', b.briefdatum);
  pruefe('„Nächste HU : März 2028“ → weiteres Datum 31.03.2028', JSON.stringify(b.weitere_fristen) === '["31.03.2028"]' && !b.frist, JSON.stringify(b.weitere_fristen));
  pruefe('„Berechnung (EUR)“-Block ohne Währung je Zeile', b.betrag === '8,00 EUR' && b.zahlung === 'nein', b.betrag + ' ' + b.zahlung);
  pruefe('Prüfbescheinigung: Bestätigung', b.briefart === 'bestaetigung', b.briefart); }

{ const b = e.brief('Datum: 01.03.2026\n\nSehr geehrter Herr Muster,\n\nfür die Neuerteilung muss ein gesondertes Verwaltungsverfahren durchgeführt werden. Eignungsbedenken liegen z.B. dann vor, wenn Sie wiederholt aufgefallen sind. In diesen Fällen müssen Sie sich einer Untersuchung unterziehen.');
  pruefe('Verwaltungsverfahren „durchgeführt werden“ ist keine Aufgabe des Lesers', !b.aufgaben.some(a => a.handlung === 'durchführen'), auf(b));
  pruefe('„In diesen Fällen müssen Sie …“ ist bedingt', b.aufgaben.some(a => a.handlung === 'unterziehen' && a.bedingt), auf(b)); }
{ const b = e.brief('Datum: 01.03.2026\n\nSehr geehrter Herr Muster,\n\nSollten Sie das Fahrzeug nicht selbst geführt haben, bitten wir um Mitteilung der Personalien des Fahrers.');
  pruefe('„Sollten Sie …, bitten wir um Mitteilung …“: bedingte Aufgabe', b.aufgaben.some(a => a.handlung === 'mitteilen' && a.bedingt), auf(b)); }

console.log(`Rechnung, Mahnung, Prüfbericht, Strafbefehl: ${ok}/${n}`);
process.exitCode = ok === n ? 0 : 1;
