// Eigene Übungsbriefe (nicht die Gemini-Testbriefe). Heute = 13.12.2026.
// Bei unklaren Feldern sind mehrere Antworten erlaubt (Liste).
const K = 'Frau\nElif Demir\nBeispielweg 3\n12345 Musterstadt\n';
module.exports = [
  { id: 'u01', text: `Bundesagentur für Arbeit – Familienkasse Musterstadt
Postfach 1234, 12345 Musterstadt

${K}
Kindergeldnummer: 123FK456789
Musterstadt, 10.12.2026

Bescheid über Kindergeld

Sehr geehrte Frau Demir,

auf Ihren Antrag vom 12.11.2026 wird Kindergeld für Ihr Kind Emir ab Januar 2027 in Höhe von 259,00 EUR monatlich festgesetzt. Das Kindergeld wird auf Ihr Konto überwiesen.

Sie müssen nichts weiter tun. Bitte teilen Sie uns Änderungen, zum Beispiel einen Umzug, unverzüglich mit.

Rechtsbehelfsbelehrung:
Gegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Einspruch eingelegt werden. Der Einspruch ist bei der Familienkasse Musterstadt schriftlich einzureichen.

Mit freundlichen Grüßen
Ihre Familienkasse`,
    loesung: { absender: /Familienkasse/, briefdatum: '10.12.2026', briefart: ['bewilligung'], frist: null, weitere_fristen: ['14.01.2027'], termin: null, betrag: '259,00 EUR', zahlung: null, antrag: 'ja' } },

  { id: 'u02', text: `Musterkrankenkasse
Gesundheitsweg 5, 12345 Musterstadt

${K}
Versichertennummer: A123456789
Musterstadt, 07.12.2026

Ihr Beitrag ab 1. Januar 2027

Sehr geehrte Frau Demir,

wir informieren Sie über eine Änderung: Ab dem 01.01.2027 beträgt unser Zusatzbeitrag 2,9 Prozent. Der Beitrag wird wie bisher von Ihrem Arbeitgeber abgeführt.

Sie müssen nichts tun. Dieses Schreiben dient nur zu Ihrer Information.

Mit freundlichen Grüßen
Ihre Musterkrankenkasse`,
    loesung: { absender: /krankenkasse/i, briefdatum: '07.12.2026', briefart: ['information'], frist: null, weitere_fristen: [], termin: null, betrag: null, zahlung: null, antrag: null } },

  { id: 'u03', text: `Deutsche Rentenversicherung Musterland
Rentenallee 1, 12345 Musterstadt

${K}
Versicherungsnummer: 12 150885 D 123
Musterstadt, 08.12.2026

Kontenklärung

Sehr geehrte Frau Demir,

in Ihrem Versicherungsverlauf fehlen für die Zeit vom 01.09.2012 bis 31.08.2015 Angaben zu Ihrer Ausbildung.

Bitte senden Sie uns den beiliegenden Vordruck V0100 ausgefüllt zurück und legen Sie Nachweise über Ihre Ausbildung bei. Wir bitten um Rücksendung innerhalb von vier Wochen nach Zugang dieses Schreibens.

Fehlen die Nachweise, können diese Zeiten bei Ihrer späteren Rente nicht berücksichtigt werden.

Mit freundlichen Grüßen
Ihre Deutsche Rentenversicherung`,
    loesung: { absender: /Rentenversicherung/, briefdatum: '08.12.2026', briefart: ['mitwirkung'], frist: ['11.01.2027', '09.01.2027', '05.01.2027'], weitere_fristen: [], termin: null, betrag: null, zahlung: null, antrag: null } },

  { id: 'u04', text: `Stadt Musterstadt – Ausländerbehörde
Rathausplatz 1, 12345 Musterstadt

${K}
Aktenzeichen: AB-2026-4471
Musterstadt, 09.12.2026

Terminbestätigung

Sehr geehrte Frau Demir,

Ihr Termin zur Verlängerung Ihres Aufenthaltstitels: Donnerstag, 07.01.2027, 10 Uhr, Rathaus, Raum 1.12.

Bitte bringen Sie mit:
- Ihren Reisepass
- ein aktuelles biometrisches Passfoto
- Ihren Arbeitsvertrag

Können Sie den Termin nicht wahrnehmen, sagen Sie ihn bitte spätestens zwei Tage vorher ab.

Mit freundlichen Grüßen
Ihre Ausländerbehörde`,
    loesung: { absender: /Ausländerbehörde/, briefdatum: '09.12.2026', briefart: ['einladung'], frist: null, weitere_fristen: [], termin: '07.01.2027 10:00', betrag: null, zahlung: null, antrag: null } },

  { id: 'u05', text: `Stadt Musterstadt – Ausländerbehörde
Rathausplatz 1, 12345 Musterstadt

${K}
Aktenzeichen: AB-2026-4471
Musterstadt, 03.12.2026

Ihr Antrag auf Erteilung einer Niederlassungserlaubnis

Sehr geehrte Frau Demir,

zur Bearbeitung Ihres Antrags fehlen noch folgende Unterlagen:
- Mietvertrag
- Gehaltsnachweise der letzten drei Monate
- Nachweis über Rentenversicherungsbeiträge

Bitte reichen Sie diese Unterlagen bis spätestens 15.01.2027 ein. Andernfalls muss Ihr Antrag abgelehnt werden.

Mit freundlichen Grüßen
Im Auftrag`,
    loesung: { absender: /Ausländerbehörde/, briefdatum: '03.12.2026', briefart: ['mitwirkung'], frist: '15.01.2027', weitere_fristen: [], termin: null, betrag: null, zahlung: null, antrag: null } },

  { id: 'u06', text: `Zentrale Bußgeldstelle Musterland
Ordnungsstraße 9, 12345 Musterstadt

${K}
Aktenzeichen: 123.45.678901.2
Musterstadt, 07.12.2026

Bußgeldbescheid

Sehr geehrte Frau Demir,

Ihnen wird vorgeworfen, am 02.11.2026 um 14:12 Uhr in Musterstadt die zulässige Höchstgeschwindigkeit innerorts um 18 km/h überschritten zu haben.

Wegen dieser Ordnungswidrigkeit wird gegen Sie eine Geldbuße von 70,00 EUR festgesetzt. Hinzu kommen Gebühren und Auslagen von 28,50 EUR.
- Gesamtbetrag: 98,50 EUR

Der Gesamtbetrag ist innerhalb von zwei Wochen nach Rechtskraft dieses Bescheides zu zahlen.

Rechtsbehelfsbelehrung:
Gegen diesen Bescheid kann innerhalb von zwei Wochen nach Zustellung Einspruch eingelegt werden.

Mit freundlichen Grüßen
Ihre Bußgeldstelle`,
    loesung: { absender: /Bußgeldstelle/, briefdatum: '07.12.2026', briefart: ['zahlungsaufforderung', 'sonstiges'], frist: null, weitere_fristen: '*', termin: null, betrag: '98,50 EUR', zahlung: 'ja', antrag: null } },

  { id: 'u07', text: `Zentrale Bußgeldstelle Musterland
Ordnungsstraße 9, 12345 Musterstadt

${K}
Aktenzeichen: 123.45.678902.3
Musterstadt, 11.12.2026

Anhörung im Bußgeldverfahren

Sehr geehrte Frau Demir,

Ihnen wird vorgeworfen, am 20.11.2026 im Halteverbot geparkt zu haben.

Sie erhalten hiermit Gelegenheit, sich zu dem Vorwurf zu äußern. Sie sind nicht verpflichtet, Angaben zur Sache zu machen. Bitte senden Sie den beiliegenden Anhörungsbogen innerhalb einer Woche nach Zugang zurück.

Mit freundlichen Grüßen
Ihre Bußgeldstelle`,
    loesung: { absender: /Bußgeldstelle/, briefdatum: '11.12.2026', briefart: ['anhoerung'], frist: '22.12.2026', weitere_fristen: [], termin: null, betrag: null, zahlung: null, antrag: null } },

  { id: 'u08', text: `ARD ZDF Deutschlandradio Beitragsservice
50656 Köln

${K}
Beitragsnummer: 123 456 789
Köln, 04.12.2026

Festsetzungsbescheid

Sehr geehrte Frau Demir,

für den Zeitraum 01.07.2026 bis 30.09.2026 werden rückständige Rundfunkbeiträge in Höhe von 55,08 EUR zuzüglich eines Säumniszuschlags von 8,00 EUR festgesetzt.

Bitte überweisen Sie den Gesamtbetrag von 63,08 EUR bis zum 30.12.2026.

Rechtsbehelfsbelehrung:
Gegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.

Mit freundlichen Grüßen
Ihr Beitragsservice`,
    loesung: { absender: /Beitragsservice/, briefdatum: '04.12.2026', briefart: ['zahlungsaufforderung', 'mahnung'], frist: '30.12.2026', weitere_fristen: ['08.01.2027'], termin: null, betrag: '63,08 EUR', zahlung: 'ja', antrag: null } },

  { id: 'u09', text: `ARD ZDF Deutschlandradio Beitragsservice
50656 Köln

${K}
Beitragsnummer: 123 456 789
Köln, 02.12.2026

Befreiung von der Rundfunkbeitragspflicht

Sehr geehrte Frau Demir,

Ihrem Antrag auf Befreiung von der Rundfunkbeitragspflicht wird stattgegeben. Die Befreiung gilt vom 01.01.2027 bis 31.12.2027.

Sie müssen in dieser Zeit keine Rundfunkbeiträge zahlen. Bitte stellen Sie rechtzeitig vor Ablauf einen neuen Antrag.

Mit freundlichen Grüßen
Ihr Beitragsservice`,
    loesung: { absender: /Beitragsservice/, briefdatum: '02.12.2026', briefart: ['bewilligung'], frist: null, weitere_fristen: [], termin: null, betrag: null, zahlung: 'nein', antrag: 'ja' } },

  { id: 'u10', text: `Stadt Musterstadt – Steueramt
Rathausplatz 1, 12345 Musterstadt

${K}
Kassenzeichen: 5.2026.004711
Musterstadt, 01.12.2026

Bescheid über Abfallgebühren 2027

Sehr geehrte Frau Demir,

für das Jahr 2027 werden Abfallgebühren in Höhe von 186,00 EUR festgesetzt. Die Gebühr ist fällig am 15.02.2027 und wird per Lastschrift von Ihrem Konto eingezogen.

Sie müssen nichts überweisen.

Rechtsbehelfsbelehrung:
Gegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.

Mit freundlichen Grüßen
Ihr Steueramt`,
    loesung: { absender: /Musterstadt/, briefdatum: '01.12.2026', briefart: ['information', 'sonstiges', 'zahlungsaufforderung'], frist: [null, '15.02.2027'], weitere_fristen: '*', termin: null, betrag: '186,00 EUR', zahlung: ['nein', 'ja'], antrag: null } }, // Lastschrift: es wird abgebucht (ja), aber nichts überwiesen (nein) – beides vertretbar, „Was tun?“ muss es erklären

  { id: 'u11', text: `Jobcenter Musterstadt
Beispielallee 10, 12345 Musterstadt

${K}
BG-Nummer: 12345BG0067890
Musterstadt, 10.12.2026

Ablehnungsbescheid

Sehr geehrte Frau Demir,

Ihr Antrag vom 20.11.2026 auf Übernahme der Kosten für eine neue Waschmaschine wird abgelehnt.

Begründung:
Die Kosten für Haushaltsgeräte sind im Regelbedarf enthalten. Eine gesonderte Übernahme ist nicht möglich.

Rechtsbehelfsbelehrung:
Gegen diesen Bescheid kann innerhalb eines Monats nach seiner Bekanntgabe Widerspruch erhoben werden.

Mit freundlichen Grüßen
Im Auftrag`,
    loesung: { absender: /Jobcenter/, briefdatum: '10.12.2026', briefart: ['ablehnung'], frist: null, weitere_fristen: ['14.01.2027'], termin: null, betrag: null, zahlung: null, antrag: 'nein' } },

  { id: 'u12', text: `Hausverwaltung Muster GmbH
Verwalterstraße 2, 12345 Musterstadt

${K}
Objekt: Beispielweg 3, Wohnung 4
Musterstadt, 06.12.2026

Nebenkostenabrechnung 2025

Sehr geehrte Frau Demir,

aus der beiliegenden Nebenkostenabrechnung für 2025 ergibt sich eine Nachzahlung von 214,37 €.

Bitte überweisen Sie den Betrag bis zum 31.01.2027 auf unser Konto. Ihre monatliche Vorauszahlung bleibt unverändert.

Mit freundlichen Grüßen
Ihre Hausverwaltung`,
    loesung: { absender: /Hausverwaltung/, briefdatum: '06.12.2026', briefart: ['zahlungsaufforderung'], frist: '31.01.2027', weitere_fristen: [], termin: null, betrag: '214,37 EUR', zahlung: 'ja', antrag: null } },

  { id: 'u13', text: `Finanzamt Musterstadt
Am Steuerplatz 1, 12345 Musterstadt

${K}
Steuernummer: 99/123/45678
Musterstadt, 05.12.2026

Bescheid für 2025 über Einkommensteuer

Sehr geehrte Frau Demir,

die Einkommensteuer für 2025 wird auf 2.140,00 EUR festgesetzt. Nach Anrechnung der Lohnsteuer ergibt sich eine Erstattung von 312,00 EUR.

Der Erstattungsbetrag wird auf Ihr Konto überwiesen. Sie müssen nichts zahlen.

Rechtsbehelfsbelehrung:
Gegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Einspruch eingelegt werden.

Mit freundlichen Grüßen
Ihr Finanzamt`,
    loesung: { absender: /Finanzamt/, briefdatum: '05.12.2026', briefart: ['steuerbescheid', 'information', 'sonstiges', 'bewilligung'], frist: null, weitere_fristen: ['11.01.2027'], termin: null, betrag: ['312,00 EUR', '2.140,00 EUR'], zahlung: 'nein', antrag: null } },

  { id: 'u14', text: `Muster Inkasso GmbH
Forderungsweg 7, 12345 Musterstadt

${K}
Unser Zeichen: INK-88231
Musterstadt, 08.12.2026

Zahlungsaufforderung

Sehr geehrte Frau Demir,

im Auftrag unserer Mandantin, der Musterversand GmbH, machen wir folgende offene Forderung geltend:
- Hauptforderung: 120,00 EUR
- Inkassokosten: 58,50 EUR
- Gesamtforderung: 178,50 EUR

Bitte zahlen Sie den Gesamtbetrag bis zum 28.12.2026.

Haben Sie bereits gezahlt, betrachten Sie dieses Schreiben bitte als gegenstandslos.

Mit freundlichen Grüßen
Muster Inkasso GmbH`,
    loesung: { absender: /Inkasso/, briefdatum: '08.12.2026', briefart: ['zahlungsaufforderung'], frist: '28.12.2026', weitere_fristen: [], termin: null, betrag: '178,50 EUR', zahlung: 'ja', antrag: null } },

  { id: 'u15', text: `Musterkrankenkasse
Gesundheitsweg 5, 12345 Musterstadt

${K}
Versichertennummer: A123456789
Musterstadt, 09.12.2026

Familienversicherung Ihrer Kinder

Sehr geehrte Frau Demir,

damit wir prüfen können, ob Ihre Kinder weiterhin familienversichert bleiben, benötigen wir aktuelle Angaben.

Bitte senden Sie uns den beiliegenden Fragebogen bis zum 10.01.2027 ausgefüllt zurück.

Mit freundlichen Grüßen
Ihre Musterkrankenkasse`,
    loesung: { absender: /krankenkasse/i, briefdatum: '09.12.2026', briefart: ['mitwirkung'], frist: '10.01.2027', weitere_fristen: [], termin: null, betrag: null, zahlung: null, antrag: null } },

  { id: 'u16', text: `Finanzamt Musterstadt
Am Steuerplatz 1, 12345 Musterstadt

${K}
Steuernummer: 99/123/45678
Musterstadt, 04.12.2026

Einkommensteuererklärung 2025 – Rückfragen

Sehr geehrte Frau Demir,

bei der Bearbeitung Ihrer Einkommensteuererklärung 2025 haben sich Rückfragen ergeben.

Bitte reichen Sie Belege zu den angegebenen Fahrtkosten und Arbeitsmitteln bis 12.01.2027 ein. Ohne Nachweise kann ich diese Kosten nicht berücksichtigen.

Mit freundlichen Grüßen
Im Auftrag`,
    loesung: { absender: /Finanzamt/, briefdatum: '04.12.2026', briefart: ['mitwirkung'], frist: '12.01.2027', weitere_fristen: [], termin: null, betrag: null, zahlung: null, antrag: null } },

  { id: 'u17', text: `Stadtwerke Musterstadt GmbH
Kraftwerkstraße 1, 12345 Musterstadt

${K}
Kundennummer: SW-2026-1254
Musterstadt, 1O.12.2026

Zahlungs-
erinnerung

Sehr geehrte Frau Demir,

zu unserer Rechnung vom 05.11.2026 konnten wir leider noch keinen Zahlungs-
eingang feststellen. Bitte überweisen Sie den offenen Betrag von 2O,OO EUR
bis zum 1O.01.2027.

Mit freundlichen Grüßen
Ihre Stadtwerke`,
    loesung: { absender: /Stadtwerke/, briefdatum: '10.12.2026', briefart: ['zahlungsaufforderung'], frist: '10.01.2027', weitere_fristen: [], termin: null, betrag: '20,00 EUR', zahlung: 'ja', antrag: null } }
];
