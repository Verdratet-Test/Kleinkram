/* Briefkopf als Spaltenzeile, Ort und Datum am Zeilenende, Mahnung mit Bezeichnung über dem Wert, verbundene Aufträge.
   Alle Texte sind erfunden.   node test/kopf.js */
const E = require('../src/engine.js');
const e = E.erstelle();
let ok = 0, n = 0;
const pruefe = (name, gut, info) => { n++; if (gut) ok++; else console.log('✗', name, info || ''); };
const auf = b => JSON.stringify(b.aufgaben.map(a => [a.handlung, a.modal, a.frist]));

const mahnung = `Beispiel & Partner Steuerberatung
Musterweg 1
12345 Musterhausen

Firma
Erika Beispiel

Mahnung

Sachbearbeiter    Telefon    Kunden-Nr.    Datum    Seite
                             10001         11.11.2026    1

Sehr geehrte Damen und Herren,

nach unseren Unterlagen sind noch folgende Rechnungen zu begleichen:

Datum | Belegnummer | fällig | Rechnungen EUR
Rechnung 11.09.2026 | 2026000001 | 11.10.2026 | 52,30
Summe | | | 52,30
Mahngebühren | | | 5,00

Ihr aktueller Kontostand    Überfälliger Betrag
52,30 EUR                   57,30

Bitte denken Sie in den nächsten 10 Tagen daran und begleichen Sie die Außenstände.

Mit freundlichen Grüßen
Beispiel & Partner`;
{ const b = e.brief(mahnung);
  pruefe('Kopfzeile „… Datum …“, Wert darunter', b.briefdatum === '11.11.2026', b.briefdatum);
  pruefe('„in den nächsten 10 Tagen“ ab Briefdatum, Samstag → Montag', b.frist === '23.11.2026', b.frist);
  pruefe('Überfälliger Betrag über dem Wert', b.betrag === '57,30 EUR', b.betrag);
  pruefe('Mahnung mit Zahlung', b.briefart === 'mahnung' && b.zahlung === 'ja', b.briefart + ' ' + b.zahlung);
  pruefe('„denken … daran und begleichen“: Frist am Zahlungsauftrag', b.aufgaben.some(a => a.handlung === 'zahlen' && a.frist === '23.11.2026') && !b.aufgaben.some(a => a.handlung === 'denken'), auf(b)); }
{ const b = e.brief(mahnung.replace('Bitte denken Sie in den nächsten 10 Tagen daran und begleichen Sie die Außenstände.', 'Bitte denken Sie in den nächsten 10 Tagen daran und begl ie di n gleichen Sie die Außenstände.')
    .replace('nach unseren Unterlagen sind noch folgende Rechnungen zu begleichen:', 'nach unseren Unterlagen ist noch Folgendes offen:'));
  pruefe('Mahnung mit unlesbarem Zahlungssatz: Zahlung ja', b.zahlung === 'ja' && b.betrag === '57,30 EUR', b.zahlung + ' ' + b.betrag); }

const kurz = `Beispiel & Partner Steuerberatung
Musterweg 1, 12345 Musterhausen

Kurzmitteilung

[ ] zur Erledigung
[x] mit der Bitte um Kenntnisnahme         Musterhausen, den 13.11.2026
[ ] mit der Bitte um Rückruf

Anbei erhalten Sie die Unterlagen zu Ihrer Steuererklärung.

Mit freundlichen Grüßen`;
{ const b = e.brief(kurz);
  pruefe('„Ort, den Datum“ am Zeilenende', b.briefdatum === '13.11.2026', b.briefdatum);
  pruefe('Kurzmitteilung zur Kenntnisnahme: Information', b.briefart === 'information' && b.zahlung === 'nein' && !b.frist, b.briefart); }
{ const b = e.brief('Montag, den 13.11.2026 ist geschlossen.\nDatum: 05.11.2026\n\nSehr geehrte Frau Beispiel,\n\nwir informieren Sie.');
  pruefe('Wochentag ist kein Ort', b.briefdatum === '05.11.2026', b.briefdatum); }

{ const b = e.brief('Datum: 01.12.2026\n\nSehr geehrte Frau Beispiel,\n\nbitte füllen Sie das Formular bis zum 10.12.2026 aus und senden Sie es an uns zurück.');
  pruefe('verbundene Aufträge teilen die Frist', auf(b) === JSON.stringify([['ausfüllen', 'aufforderung', '10.12.2026'], ['zurücksenden', 'aufforderung', '10.12.2026']]), auf(b)); }
{ const b = e.brief('Datum: 01.08.2027\n\nSehr geehrte Frau Beispiel,\n\nnach Prüfung Ihres Antrags wird Ihr Kind der Grundschule Musterhausen zugewiesen. Bitte denken Sie daran, der Schulleitung spätestens bis zum 01.09.2027 den Nachweis über den Impfschutz vorzulegen.');
  pruefe('„Bitte denken Sie daran, … vorzulegen“: Aufforderung', b.aufgaben.some(a => a.handlung === 'einreichen' && a.modal === 'aufforderung' && a.frist === '01.09.2027'), auf(b));
  pruefe('Nachweis an Dritte: keine fehlenden Antragsunterlagen', b.antrag !== 'unterlagen_erforderlich', b.antrag); }
console.log(`Kopf, Mahnung, verbundene Aufträge: ${ok}/${n}`);
process.exitCode = ok === n ? 0 : 1;
