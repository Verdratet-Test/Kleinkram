# Wortketten-Engine

Eine eigene, regelbasierte Sprach-Engine für deutsche Behördenbriefe, von Grund auf gebaut. Sie kommt ohne Abhängigkeiten aus und arbeitet offline in Node, im Browser und in WebView-Apps (Capacitor, Android, iOS). Die Engine **versteht** Sätze: Sie berechnet, wer was bis wann tun muss, und gibt das als Bedeutungsrahmen aus. Dieser Rahmen ist die Grundlage für eine spätere Übersetzung: übersetzt wird die Bedeutung, nicht Wort für Wort.

```
„Bitte reichen Sie die Unterlagen bis zum 15.01.2027 ein, andernfalls müssen wir die Leistung versagen.“
   einreichen  aufforderung  agens=leser  thema=Unterlage  frist=15.01.2027
   FOLGE_SONST: versagen  pflicht  agens=absender  thema=Leistung
```

## Wie sie rechnet

0. **Eingang** (`eingang()` in `src/engine.js`): Unicode wird vereinheitlicht (zerlegte Umlaute aus PDF/macOS, geschützte und schmale Leerzeichen, Ligaturen, „ı“/„ł“ der Texterkennung). Kurzer Randmüll der Texterkennung am Zeilenanfang („EL Bitte …“, „~ Termin …“) wird entfernt, wenn er keine Lexikon-Lesart hat und vor einem bekannten Wort steht. Aufzählungszeichen und bekannte Wörter bleiben (abschalten: `{ randmuell: false }`). Danach repariert `src/ocr.js` Daten und Beträge.
1. **Token** (`src/token.js`): Wörter, Datum, Uhrzeit, Beträge, IBAN, Paragraphen und Abkürzungen werden erkannt. Silbentrennung über Zeilenumbrüche wird zusammengefügt.
2. **Lexikon** (`src/lexikon.js`): Aus den Grundformen in `daten/lexikon/*.json` werden alle Wortformen berechnet:
   - Deklination und Konjugation, Partikelverben (reichen … ein), zu-Infinitive, Partizipien als Adjektive
   - Zerlegung von Komposita: Bestimmungswort + Fugenlaut + Kopf, wobei der Kopf Genus und Bedeutung bestimmt
   - unbekannte Wörter werden an ihrer Endung geraten
3. **Merkmale als Bitmasken** (`src/merkmale.js`): Kasus × Genus/Numerus sind 16 Bit, Person/Numerus 6 Bit. Kongruenz (Artikel–Adjektiv–Nomen, Präposition–Kasus, Subjekt–Verb) ist die **Schnittmenge** der Masken; ist sie leer, passt die Kette nicht.
4. **Wortketten** (`src/ketten.js`, `daten/ketten/*.json`): Jede Kette ist ein Muster mit Beschreibung, zum Beispiel „Artikel + Adjektive + Nomen, gleiche Merkmalsgruppe“ oder „bis zum + Datum = FRIST“.
   - Der Rechner legt die Ketten Stufe für Stufe über den Satz (Chart-Parser).
   - Die beste Abdeckung des Satzes wählt eine dynamische Programmierung: Punktwert = Σ Länge² × Gewicht.
5. **Satzlogik** (`src/satz.js`):
   - Teilsätze erkennen (Haupt-, Neben-, Relativ- und zu-Sätze).
   - Finites Verb und Satzklammer bestimmen.
   - Modalität ist Operator × Verneinung, zum Beispiel müssen + nicht = keine Pflicht, dürfen + nicht = Verbot.
   - Die Verneinung gilt für ihren Teilsatz, nicht für ein Wortfenster. Feste Floskeln gehen vor:
     - „nicht später als“ = spätestens; „nicht vor dem …“, „nicht vor Erhalt …“, „…, nicht vorher“ schließt nur eine frühere Zeit aus. Bei „dürfen“ bleibt es ein Verbot.
     - „nicht nur X, sondern auch Y“ = X und Y.
     - „(nicht) erforderlich / notwendig / nötig“ = (keine) Pflicht, auch mit „…, dass Sie …“. „Es besteht kein Handlungsbedarf“ = keine Pflicht.
     - Verben mit eingebauter Verneinung (versäumen, vergessen, verpassen, unterlassen): „Versäumen Sie nicht, … zu …“ = Aufforderung, „Unterlassen Sie es, … zu …“ = Verbot.
     - sein + zu bei Verben des Erkennens („ist zu entnehmen“, „ist zu erwarten“) ist eine Feststellung, keine Pflicht.
   - Rollen vergibt eine Bewertung aller Zuordnungen zu den Verbrahmen.
   - Verknüpfungen: Bedingung, „es sei denn“, andernfalls, oder, Zweck, Grund und Steuerung („Wir bitten Sie, … einzureichen“ → der Leser reicht ein).
6. **Tabellen** (`src/tabelle.js`): Zeilen mit „|“ (auch Markdown „| a | b |“) oder mit Tabulator-/breiten Leerspalten werden als Tabelle gelesen, nicht als Satz.
   - Jede Zelle läuft durch dieselben Ketten wie der Fließtext (Beträge, Daten, Fristen, Dauern). Eine Zahl wie „40,00“ zählt als Betrag, wenn die Spaltenüberschrift „EUR“, „€“ oder „Betrag“ enthält.
   - Jede Zeile bekommt eine Rolle: `endbetrag` („gesamt“, „Summe“, „verbleibend“, „Auszahlungsbetrag“ …), `abzug` („abzüglich“, Minuszeichen) oder `posten`. Das Ergebnis der Rechnung ist der letzte Endbetrag, sonst die letzte Zeile mit Betrag.
   - Fälligkeiten in der Bezeichnung („fällig am 16.11.2026“, „zahlbar binnen 2 Wochen nach Rechtskraft“) oder in einer Spalte „Fälligkeit“ werden zu Fristen. „Nach Rechtskraft“ heißt: ab dem Tag nach Ablauf der Einspruchs- oder Widerspruchsfrist des Briefs.
   - Einschübe in Klammern im Fließtext („(ELSTER)“) und Überschriften vor einem Doppelpunkt („Zahlungshinweis: …“) werden vor der Satzanalyse abgetrennt.
7. **Brief** (`src/brief.js`): Fasst den Brief zusammen: Aufgaben, Frist, weitere Fristen, Termin, Betrag, Zahlung ja/nein, Antrag bewilligt/abgelehnt und Briefart. Eine Frist als Dauer wird ab Briefdatum + 4 Tage gerechnet, „in den nächsten / kommenden N Tagen“ ohne Anlass ab dem Briefdatum selbst; endet sie an einem Samstag, Sonntag oder bundesweiten Feiertag (Neujahr, Karfreitag, Ostermontag, 1. Mai, Christi Himmelfahrt, Pfingstmontag, 3. Oktober, 25./26. Dezember), gilt der nächste Werktag. Landesfeiertage werden nicht berücksichtigt. „Der Betrag ist bis zum … fällig“ (ohne Lastschrift, nicht bei Erstattung oder Guthaben) ist eine Zahlungsfrist (`abgeleitet: "faellig"`). „Sollten Sie … nicht bis zum … zahlen, wird ein Säumniszuschlag …“ ergibt eine Pflicht mit dieser Frist (`abgeleitet: "folge"`), aber nur bei einer nachteiligen Folge und nie für einen Rechtsbehelf. „Falls Sie bereits gezahlt haben, ist dieses Schreiben gegenstandslos“ hängt an die Aufgabe `hinfaellig_wenn` (die Frist bleibt). Dazu kommen `tabellen` (Zeilen und Ergebnis) und `betrag_periode` (z. B. monatlich). Hat eine Zahlungsaufgabe im Text keine Frist, gilt die Fälligkeit aus der Tabelle (`frist_aus: "tabelle"`). Aufgaben unter einer Bedingung tragen `bedingt: true`. `zahlung` ist `ja`, `nein` oder `lastschrift` (der Betrag wird abgebucht, ohne dass der Leser etwas tun muss; Datum und Betrag stehen in `abbuchung`). Fristen relativ zu einem Termin („bis spätestens zwei Wochen vor dem Termin“) werden vom Termin aus zurückgerechnet.
   - **Briefkopf:** Das Briefdatum steht auch in einer Spaltenzeile („Sachbearbeiter  Telefon  Kunden-Nr.  Datum  Seite“, Werte in der Zeile darunter) oder als „Musterhausen, den 13.11.2026“ am Ende einer Zeile neben Ankreuzfeldern. Ein einzelnes Wort auf „-ung“ über dieser Kopfzeile („Mahnung“) ist der Betreff.
   - **Bezeichnung über Wert:** „Ihr aktueller Kontostand   Überfälliger Betrag“ / „99,77 EUR   107,27“: der letzte Wert gehört zur letzten Bezeichnung. Ein überfälliger, offener oder zu zahlender Gesamtbetrag geht der Tabellensumme vor (dort fehlt oft die Mahngebühr). Eine Mahnung mit Betrag und Frist fordert Zahlung, auch wenn der Zahlungssatz unlesbar ist.
   - **Verbundene Aufträge:** „Bitte füllen Sie … bis zum … aus und senden Sie es zurück“: die Frist gilt für beide. „Bitte denken Sie in den nächsten 10 Tagen daran und begleichen Sie …“: „denken … daran“ ist nur die Erinnerung, die Aufgabe ist das Begleichen. „Bitte denken Sie daran, … vorzulegen“ ist eine Aufforderung. Fehlende Antragsunterlagen (`unterlagen_erforderlich`) gehen an den Absender; ein Nachweis an Dritte („der Schulleitung … vorzulegen“) zählt nicht dazu.
   - **Rechnungen und Schreiben ohne Behördenform:**
     - **Beträge:** „€ 500,-“ und „300,-- €“ sind Beträge.
     - **Rechenblock ohne Tabellenstriche:** Gemeint sind Zeilen aus Bezeichnung und genau einem Betrag, zum Beispiel „€ 500,-“ / „Mahnkosten € 10,-“ / „Summe € 510,-“ oder „Berechnung (EUR):“ … „Gesamtbetrag Brutto: 8,00“. Dort ist die letzte Endbetrag-Zeile das Ergebnis.
     - **Einzelne Betragszeile:** Bei einer Zahlungsaufforderung gilt eine einzelne Betragszeile im Brieftext als Betrag.
     - **„bitten um“ + Nomen:** „Ich bitte um Überweisung“ und „Wir bitten um … Überweisung … bis …“ sind Zahlungsaufträge, auch ohne Frist. Ebenso gilt: Mitteilung = mitteilen, Rücksendung = zurücksenden, Vorlage/Zusendung = einreichen.
     - **Datum mit ausgeschriebenem Monat:** „Musterhausen, 28. Dezember 2006“ ist das Briefdatum. „(3) Datum / Ende der HU : 02.04.2026“ und „Datum:     08.04.2026   Kundennummer: …“ werden ebenfalls als Datum erkannt.
     - **Nächste Prüfung:** „Nächste HU : März 2028“ ergibt das Monatsende als weiteres Datum.
     - **Kopfwort:** Eine Kopfzeile, die mit der Art des Schreibens beginnt, bestimmt die Briefart. Beispiele: „Mahnung zu …“, „Zahlungserinnerung“, verlesen „Bahlungserinnerung“, „S t r a f b e f e h l“. Eine Bezugsangabe wie „Anhörung vom: …“ zählt nicht. Ein Strafbefehl ist ein Bescheid.
     - **Betreff:**
       - Ein zweizeiliger Betreff wird zusammengesetzt („Mahnung zu“ / „Rechnungnr. …“; „Rechnungnr. …“ / „(Juni 2021)“).
       - Ohne Betreff gilt die Zeile vor der Anrede, wenn sie keine Anschrift und kein Satz ist.
       - Ein Störzeichen vor Betreff und Anrede wird ignoriert.
     - **Satzfolge:**
       - „fordere ich Sie auf diese Forderung bis … zu begleichen“ bekommt das fehlende Komma. „auf“ ist hier die Verbpartikel.
       - Ein Datum auf eigener Zeile mitten im Satz („… bis zum“ / „10.06.2024“ / „wie folgt nachzuweisen“) wird in den Satz zurückgeholt.
     - **Sachverhalt statt Auftrag:**
       - „Sie fuhren am … um … Uhr“ ist Sachverhalt, kein Termin.
       - „muss ein Verwaltungsverfahren durchgeführt werden“ ist keine Aufgabe des Lesers.
       - „In diesen Fällen müssen Sie …“ ist bedingt.
   - **`pruefen`** („Bitte prüfen“): Liste von Widersprüchen im Ergebnis, die auf einen Lesefehler deuten (`regel`, `feld`, `text`): kein Briefdatum, Frist vor dem Briefdatum oder mehr als ein Jahr danach, Termin vor dem Briefdatum, Zahlung ohne Betrag oder ohne Frist, Zahlungs-Briefart ohne Zahlung, Aufforderung ohne Frist und Termin, Lastschrift zusammen mit einer Zahlungsaufforderung, Antrag passt nicht zur Briefart. Leer heißt: nichts aufgefallen. Es heißt nicht, dass alles stimmt.
  - **Voraussetzungen über Satzgrenzen:** Hängt eine Aufgabe an einer Bedingung („Sie müssen nur dann zahlen, wenn eine Freigabe vorliegt“) und stellt ein anderer Satz den Sachverhalt fest („In Ihrem Fall liegt keine Freigabe vor“), wird beides verknüpft. Verglichen werden Rahmen, nicht Wortlaut: ein Sachverhaltsverb (vorliegen, bestehen, zugrunde liegen, erteilen, eingehen …) und der Kopf des Gegenstands („staatsanwaltschaftlicher Auftrag“ = „Auftrag der Staatsanwaltschaft“).
     - `fehlt`: Die Voraussetzung fehlt. Aus dieser Regel folgt keine Pflicht. Die Aufgabe trägt `entfaellt: true` und setzt weder `zahlung` noch `termin`.
     - `erfuellt`: Eine hinreichende Bedingung („Wenn …, müssen Sie …“, „…, es sei denn …“) ist festgestellt. Die Aufgabe gilt unbedingt.
     - `offen`: Die Bedingung ist mit „nur“ nur notwendig und liegt vor. Daraus allein folgt keine Pflicht. Die Aufgabe bleibt `bedingt`.
     - `unklar`: Die Feststellungen widersprechen sich („inzwischen liegt … vor“), oder der Brief nennt dieselbe Pflicht noch einmal ohne Bedingung („Sie müssen dennoch …“).
     - Fragen, andere Gegenstände und Feststellungen unter einer Bedingung zählen nicht. Die Liste steht in `voraussetzungen` (`handlung`, `ergebnis`, `grund`, `regel`, `beleg`).
     - Eine nachgestellte Bedingung gilt für alle verbundenen Verben („verpflichtet zu erscheinen und auszusagen, wenn …“).

## Benutzen

```js
const W = require('./src/engine.js');          // oder dist/wortketten.js im Browser: window.Wortketten
const eng = W.erstelle();
eng.analysiere(text);   // Abschnitte → Teilsätze → Bedeutungsrahmen (mit sicherheit und offen-Markern)
eng.brief(text);        // Zusammenfassung des ganzen Briefs
```

Werkzeuge:

| Befehl | Zweck |
|---|---|
| `node werkzeuge/zeige.js "Satz …"` | Rahmen kurz anzeigen (`--ketten`, `--json`, `--datei brief.txt`) |
| `node werkzeuge/pruefe.js` | alle Daten prüfen (`--datei`, `--lesarten Wort`, `--formen Verb`, `--kette "Text"`) |
| `node test/pruefe-saetze.js` | Goldstandard: 160 Prüfsätze (`--fehler`, `--phaenomen modal`) |
| `node test/blindtest.js` | Blindtest auf 24 fremden Briefen (`--zeige`) |
| `node test/voraussetzung.js` | Voraussetzungen über Satzgrenzen (39 erfundene Fälle) |
| `node test/tabellen.js` | erfundene Briefe mit Tabellen (Strich-, Markdown-, Tabulator-Form) |
| `node test/ocr.js` | OCR-Robustheit: verlesene Kopfangaben, fehlende Leerzeilen, Leerzeilen mitten im Satz, schmale Handy-Zeilen, Fristdatum am Zeilenende, schmale Spalten, Lesefehler in Daten und Beträgen (27 erfundene Fälle) |
| `node werkzeuge/stapel.js ordner [--soll soll.json] [--aus bericht]` | viele Briefe auf einmal: Trefferquote je Feld, unbekannte Wörter nach Häufigkeit, unsichere Rahmen, Bericht als JSON/CSV |
| `node test/uebersetzung.js` | Übersetzungs-Modul: 26 erfundene Sätze × 3 Sprachen, dazu „brief() bleibt unverändert“ (79 Prüfungen) |
| `node werkzeuge/uebersetzung.js ordner … [--sprache tr] [--zeige 20] [--grund x]` | Abdeckung der Übersetzung über viele Briefe, nicht übersetzte Handlungen nach Häufigkeit |
| `node werkzeuge/buendel.js` | `dist/wortketten.js` bauen: eine Datei mit Code und Daten für Apps; dazu getrennt `dist/wortketten-uebersetzung.js` |

## Übersetzung (Zusatzmodul, wahlweise)

`src/uebersetzung.js` mit den Daten in `daten/uebersetzung/` macht aus den Aufgaben eines Briefs kurze feste Sätze in **Einfachem Deutsch, Türkisch und Englisch**. Es ist ein eigenes Modul: Die Engine lädt es nicht, `brief()` liefert mit und ohne dieselben Felder (die Engine gibt jeder Aufgabe nur zusätzlich `kern` mit: Verb, Rollen, Betrag, Termin, Bedingung).

```js
const U = require('./src/uebersetzung.js');     // Browser: dist/wortketten-uebersetzung.js → window.WortkettenUebersetzung
const ue = U.erstelle();
ue.uebersetze(eng.brief(text), 'tr');           // { saetze: [{ text, zeilen, sicher, teilweise, grund, original }], abdeckung }
```

- Übersetzt wird nur, was sicher verstanden ist: bekannte Handlung (36 Stück, z. B. überweisen, einreichen, mitbringen, erscheinen, mitteilen, abmelden, ausreisen, entnehmen), nicht verneint, Sicherheit ≥ 0,75. Sonst `sicher: false` mit `grund`, und die App zeigt den deutschen Satz.
- Datum, Uhrzeit und Betrag bleiben unverändert. Dokumentnamen stehen in EN/TR zusätzlich auf Deutsch in Klammern; unbekannte Wörter werden nicht geraten, sondern auf Deutsch in „…“ gezeigt.
- Bedingungen („Wenn Sie schon bezahlt haben: …“) werden über Muster übersetzt; passt keines, steht die Bedingung auf Deutsch dabei (`teilweise: true`).
- Abdeckung auf den 540 Briefen (Klartext): 498 von 590 Aufgaben (84,4 %), davon 12 mit deutscher Bedingung oder Liste (19 Bedingungsmuster). Nicht übersetzt: unbekannte Handlung 67 (darunter viele, die gar keine Aufgabe des Lesers sind: abschleppen, auferlegen, ermahnen …), unsicher 24, Empfänger nicht das Amt 1. Auf den App-OCR-Texten von Teil 5: 182 von 209 (87,1 %). (Version 0.1.0: 74,9 % / 83,3 %.)
- Die türkischen und englischen Muster sind von Hand geschrieben und sollten von Muttersprachlern geprüft werden.
- **Entfernen**: `src/uebersetzung.js`, `daten/uebersetzung/`, `test/uebersetzung.js`, `werkzeuge/uebersetzung.js` löschen und `dist/wortketten-uebersetzung.js` nicht mehr einbinden. Die Engine und alle anderen Tests laufen unverändert weiter.

## Daten

Lexikon und Ketten sind reine JSON-Dateien, das Format steht in [`daten/FORMAT.md`](daten/FORMAT.md). Mehrere Agenten haben die Fachbereiche parallel gefüllt, und der Prüfer kontrolliert jede Datei:

| Datei | Inhalt |
|---|---|
| `kern-funktionswoerter.json`, `kern-verben.json` | Artikel, Pronomen, Präpositionen, Konjunktionen, Hilfs-, Modal- und Steuerverben |
| `allgemein-verwaltung.json`, `sozialleistungen.json`, `steuern-geld.json`, `aufenthalt-buergeramt.json`, `versicherung-arbeit-recht.json` | Fachwortschatz mit Verbrahmen und Wendungen |
| `ketten/kern-grammatik.json` | Nominal- und Präpositionalgruppen, Mehrwortausdrücke |
| `ketten/zeit-fristen.json`, `ketten/geld-verweise-kennungen.json` | Fristen, Zeiträume, Termine, Beträge, Paragraphen, Kennzeichen, Briefteile |

## Messwerte (gemessen, Stand dieses Commits)

| Test | Ergebnis |
|---|---|
| Goldstandard, 160 Sätze, Satz ganz richtig | **151/160 (94,4 %)** |
| Goldstandard, einzelne Felder | **764/781 (97,8 %)** |
| Blindtest, 24 fremde Briefe, Felder (erster Lauf) | 140/159 (88,1 %) |
| Blindtest, 24 fremde Briefe, Felder (jetzt, in das neue Schema umgerechnet) | **146/159 (91,8 %)** ¹ ³ |
| 10 weitere fremde Briefe (2. Runde), erster Lauf vor jeder Anpassung | 40/49 (81,6 %) |
| 20 Briefe gegen die Soll-Werte des Nutzers (Schema unten), nach Anpassung des Schemas | 159/160 |
| 10 weitere Briefe (3. Runde, 21–30) gegen die Soll-Werte, erster Lauf vor jeder Anpassung | 59/80 (73,8 %) |
| 30 Briefe gegen die Soll-Werte nach den Regeln der 3. Runde | 239/240 |
| 10 weitere Briefe (4. Runde, 31–40) gegen die Soll-Werte, erster Lauf vor jeder Anpassung | 64/80 (80,0 %) |
| 40 Briefe gegen die Soll-Werte nach den Regeln der 4. Runde | 319/320 |
| 10 weitere Briefe (5. Runde, 41–50) gegen die Soll-Werte, erster Lauf vor jeder Anpassung | 67/80 (83,8 %) |
| 50 Briefe gegen die Soll-Werte nach den Regeln der 5. Runde | 399/400 |
| 10 weitere Briefe (6. Runde, 51–60) gegen die Soll-Werte, erster Lauf vor jeder Anpassung | 52/80 (65,0 %) |
| 60 Briefe gegen die Soll-Werte nach den Regeln der 6. Runde | 478/480 |
| Neufassung (v2) der Briefe 01–10: gleiche Vorlagen, neue Daten und Formulierungen, erster Lauf | 80/80 (100 %) ² |
| 10 Briefe neuer Brieftypen (7. Runde, 61–70), ohne Lösung durchgelaufen, vom Nutzer bewertet | 68/80 (85,0 %) |
| 70 Briefe gegen die Soll-Werte nach den Regeln der 7. Runde (dazu v2 01–10: 80/80) | 558/560 |
| 10 Briefe neuer Brieftypen (8. Runde, 71–80), ohne Lösung durchgelaufen, vom Nutzer bewertet | 67/80 (83,8 %) |
| 80 Briefe gegen die Soll-Werte nach den Regeln der 8. Runde (dazu v2 01–10: 80/80) | 637/640 |
| 10 Briefe neuer Brieftypen (9. Runde, 81–90), ohne Lösung durchgelaufen, vom Nutzer bewertet | 71/80 (88,8 %) |
| **Blindtest 61–90 gesamt (erster Lauf, 30 neue Brieftypen)** | **206/240 (85,8 %), 10 von 30 Briefen ganz richtig** |
| 90 Briefe gegen die Soll-Werte nach den Regeln der 9. Runde (dazu v2 01–10: 80/80) | 717/720 |
| 50 Briefe (10. Runde, 151–200), ohne Lösung durchgelaufen, gegen die Soll-Werte des Nutzers | 373/400 (93,3 %) |
| 50 Briefe 151–200 nach den Regeln der 10. Runde | **400/400** ⁴ |
| 90 Briefe 01–90 nach den Regeln der 10. Runde (dazu v2 01–10: 80/80) | **717/720** ⁴ |
| 200 Briefe (11. Runde, 217–416, 50 Themen × 4 Fallen), ohne Lösung durchgelaufen, gegen Prüfpunkte aus den Kernaussagen | 407/611 (66,6 %), ohne Briefdatum 353/411 (85,9 %); 42 von 200 Briefen ganz richtig ⁵ |
| 200 Briefe 217–416 nach den Regeln der 11. Runde (alle älteren Werte unverändert) | **611/611**, Betreff 200/200 ⁵ |
| 200 Briefe (12. Runde, Teil 5, 151–350), ohne Lösung durchgelaufen, gegen die Soll-Werte des Nutzers | 1520/1600 (95,0 %), 151 von 200 Briefen ganz richtig; mit den SEPA-Soll-Werten nach ⁶: 1536/1600 (96,0 %) |
| 200 Briefe Teil 5 nach den Regeln der 12. Runde (alle älteren Werte unverändert) | **1600/1600** ⁶ |
| Teil 5 als **Bild → Tesseract (wie in der App) → Engine**, Engine im Stand des ersten Laufs | 1273/1600 (79,6 %) ⁶ ⁷ |
| dasselbe mit der Engine nach den Regeln der 12. Runde, vor den OCR-Regeln | 1310/1600 (81,9 %, noch mit den alten SEPA-Soll-Werten) ⁷ |
| dasselbe nach den OCR-Regeln (Kopf, Anrede, Absätze, schmale Zeilen) | **1398/1600 (87,4 %)** ⁶ ⁷ (0.12.5/0.12.6: 87,3 %, vor der OCR-Reparatur 0.12.5: 86,6 %) |
| Teil 5 durch die **ganze Bildkette der App** (`prepDoc`: Blatt finden, entzerren, bis 2× hochrechnen, Licht ausgleichen, schärfen, gerade richten → `ocrEigen`), Engine im Stand des ersten Laufs | 1369/1600 (85,6 %) ⁶ ⁸ |
| dasselbe mit der Engine jetzt | **1482/1600 (92,6 %)** ⁶ ⁸ (0.12.5/0.12.6: 91,8 %, vor 0.12.5: 91,6 %) |
| Tabellen-Test, 4 erfundene Briefe, Felder | **13/13** |
| OCR-Test, 27 erfundene Fälle (inkl. Fristdatum am Zeilenende, schmale Spalten, Lesefehler in Daten und Beträgen) | **27/27** |
| OCR-Lesefehler simuliert (Teil 5, 35–50 % der Daten, Beträge, Uhrzeiten, „Datum:“ beschädigt; 5 Zufallsläufe) | 0.12.4: 86,6–88,3 % → 0.12.5: **99,9–100 %** |
| Gegenprobe Lesefehler auf Briefen, an denen nicht entwickelt wurde (1–60 / 81–90 / 151–200, 50 % beschädigt) | 0.12.4: 80,4 / 82,5 / 89,8 % → 0.12.5: **99,6 / 100 / 100 %** (= Klartext) |
| OCR-Reparatur verändert saubere Texte | **0 von 550** |
| Schmale Spalten: Teil 5 künstlich auf 35 / 45 / 60 Zeichen umbrochen (wie Handy-OCR) | 0.12.3: 90,5 % / 88,9 % / 99,0 % → 0.12.4: **99,2 % / 99,4 % / 99,5 %** |
| Gegenprobe schmale Spalten auf Briefen, an denen nicht entwickelt wurde (1–60 / 81–90 / 151–200, je 35 Zeichen) | 0.12.3: 88,5 % / 93,8 % / 98,5 % → 0.12.4: **98,1 % / 100 % / 100 %** |
| Voraussetzungen über Satzgrenzen, 39 erfundene Fälle | **39/39** |
| Eingang, Unicode-Varianten, „Datum;“, Randmüll, „Bitte prüfen“: 21 erfundene Fälle | **21/21** |
| Metamorphe Tests (`werkzeuge/robust/metamorph.js`, 350 Briefe mit Soll × 23 Umformungen, ohne Soll-Werte): Verstöße | 0.12.6: 645 → 0.12.7: 150 → 0.12.9: **148** (zerlegte Umlaute 161 → 0, „Datum;“ 334 → 0); Rest: Tabellen ohne „\|“ 81, Umbruch auf 40 Zeichen 28, Betreff ohne Etikett/zweizeilig/Versalien 27, +28 Jahre 11 (bewegliche Feiertage, erwartet) |
| „Bitte prüfen“ (`pruefen`): Fehlalarme auf 350 sauberen Briefen | **0** |
| 2 echte Briefe einer Steuerkanzlei (Kurzmitteilung, Mahnung), Foto → App-Kette → Engine, erster Lauf | 11/16 (68,8 %); abgetippt 12/16 (75 %) |
| dieselben nach den Regeln von 0.12.8 (Kopfzeile, „Ort, den …“, „in den nächsten 10 Tagen“, Überfälliger Betrag, Mahnung) | **16/16** (App-Kette und abgetippt); alle anderen Messwerte unverändert, 0 von 750 Briefen ändern ein Briefebenen-Feld |
| Kopfzeile, Mahnung, verbundene Aufträge: 12 erfundene Fälle | **12/12** |
| 8 echte private und gewerbliche Briefe (Arztrechnung, Mahnung, TÜV-Bericht, Werkstatt, Landratsamt, Strafbefehl S. 1, Privatbrief), Foto → App-Kette → Engine, erster Lauf | 43/64 (67,2 %); abgetippt 45/64 (70,3 %). 3 Fotos lagen quer und wurden von der App nicht gedreht |
| dieselben nach den Regeln von 0.12.9 | abgetippt **64/64**; App-Kette mit automatischer Drehung (Vorschlag für die App) **63/64**; ohne Drehung 57/64. Alle älteren Messwerte gleich oder besser (Tesseract Teil 5 1398 → 1399) |
| Rechnung, Mahnung, Prüfbericht, Strafbefehl: 23 erfundene Fälle | **23/23** |
| „Bitte prüfen“ auf OCR-Briefen (Teil 5): markierte Briefe, die wirklich falsch sind / Anteil der falschen, die markiert werden | App-Kette 16 von 16 / 27 %; Tesseract 35 von 35 / 36 % |
| Teil 5 App-Kette / Tesseract mit 0.12.7 | **1482/1600 (92,6 %)** / **1398/1600 (87,4 %)** (0.12.6: 91,8 % / 87,3 %) |
| Verneinung, Floskeln, Fälligkeit, Folgen, Feiertage: 46 erfundene Fälle (12 Testsätze aus dem Verneinungs-Konzept des Nutzers + Gegenproben) | 0.12.5: 20/46 → 0.12.6: **46/46** |
| Feiertage (0.12.6): Teil 5 hatte 7 Soll-Fristen auf Feiertagen (Karfreitag, Ostermontag, Himmelfahrt, Pfingstmontag, Weihnachten); Brief 70 ebenso | Soll-Werte auf den nächsten Werktag korrigiert, Messwerte unverändert ⁹ |

¹ Seit Runde 5 zählt beim alten Schema `antrag: null` auch „unterlagen_erforderlich“ und „in_bearbeitung“ als richtig (das alte Schema kannte nur ja/nein/null). Ohne diese Umrechnung: 146/159.

² Kein Blindtest im strengen Sinn: Die Vorlagen der Briefe 01–10 kannte die Engine schon. Der Lauf zeigt, dass die Regeln geänderte Daten und Formulierungen vertragen; für neue Brieftypen gilt der erste Lauf der Runden 3–9 (65–89 %).

³ Bis Runde 9: 148/159. Der Rückgang betrifft nur `briefart` (6 Briefe; 2 Felder kamen danach durch Zeitspanne und Aufzählung zurück): Seit Runde 10 gilt eine Zeile direkt vor der Anrede als Betreff, auch ohne „Betreff:“. Damit vergibt die Engine dort Briefarten des neuen Schemas (`bussgeldbescheid`, `mahnung`, `bescheid`), die das alte Schema nicht kannte. Ohne diese Regel: 147/159, dafür 5 Fehler mehr in 151–200.

⁵ Für 217–416 gab es statt der 8 Felder eine Kernaussage je Brief („Neue Frist 19.01.2027 ersetzt 11.01.2027“, „Derzeit keine Pflicht (zahlen). Freigabe fehlt.“). Daraus wurden nur eindeutige Prüfpunkte abgeleitet (Briefdatum, Frist, Termin, Betrag, Zahlung, Antrag, Handlungsfrist, Voraussetzung). Die Briefart wurde nicht bewertet. Die Briefe folgen 50 Vorlagen mit je 4 Varianten; die Zahl nach den Regeln ist deshalb optimistisch, für neue Briefe gilt der erste Lauf. Größter Fehler im ersten Lauf war das Briefdatum in einer Bezugszeile („Az. 97-217/26  /  10.12.2026“, „Geschäftszeichen … Datum 11.12.2026“).

⁴ Neue Festlegung seit Runde 10: Wird ein Betrag nur abgebucht (Lastschrift, „bitte nicht überweisen“), ist `zahlung` = `lastschrift` und die Briefart `bescheid` (bei einer Festsetzung) oder `benachrichtigung`. Die Soll-Werte der Briefe 15, 17 und 57 (vorher `ja` / `zahlungsaufforderung`) wurden darauf umgestellt. Festgelegt vom Nutzer: Ein Gebühren- oder Rückforderungsbescheid mit Zahlungsfrist ist `zahlungsaufforderung`. Die Soll-Werte von 172 und 191 (vorher `bescheid`) wurden darauf umgestellt. Ausnahme, ebenfalls vom Nutzer festgelegt: Wird ein Antrag abgelehnt und die Zahlung trotzdem verlangt („Ratenantrag abgelehnt, einmalig … bis … überweisen“), bleibt die Briefart `ablehnung`. Die Zahlung steht in `zahlung: ja` und in der Frist.

⁶ Festlegung des Nutzers nach Teil 5: Es bleibt bei Runde 10 (⁴). Wird ein Betrag per SEPA-Lastschrift abgebucht (auch bei einem Kfz- oder Grundsteuerbescheid), ist `zahlung` = `lastschrift` und die Briefart `bescheid`. Die Soll-Werte der 8 Briefe 174, 182, 228, 233, 253, 259, 312 und 321 (vorher `ja` / `zahlungsaufforderung`) wurden darauf umgestellt; die Messwerte von Teil 5 gelten mit diesen Soll-Werten. Grund: Kleinkram sperrt „Überweisung vorbereiten“ nur bei `lastschrift`; mit `ja` würde die App zum Überweisen auffordern und der Betrag doppelt gezahlt.

⁷ OCR wie in der Kleinkram-App: tesseract.js 5.1.1, tesseract.js-core 5.1.1, Sprachdaten `deu` 4.0.0 best_int (@tesseract.js-data/deu 1.0.0), Seitensegmentierung Standard, Vorverarbeitung wie `prepCanvas` (höchstens 2400 px, Graustufen, Kontrastspreizung). Das Zuschneiden und Entzerren der App (`prepDoc`) ist nicht nachgebaut. Die Bilder sind 1042 px breit (etwa 125 dpi bei A4); 95,5 % der Datumsangaben und alle Soll-Beträge kommen wörtlich durch, 7,4 % der Soll-Daten, die im Text stehen, sind verlesen. Nach Scan-Art (Felder richtig, Stand nach den OCR-Regeln, alte SEPA-Soll-Werte): sauber 90,1 %, Scanner 84,0 %, Fax 87,5 %, Foto 82,2 %, schiefes Foto 81,6 %; 94 von 200 Briefen ganz richtig (auf Klartext 192). Die OCR-Regeln sind allgemein: Datum am Ende einer Anschriftzeile mit verlesenem Etikett („Darum:“), Anrede mit beschädigtem Anfang, Betreff ohne Etikett am Ende des Anschriftenblocks, Leerzeile mitten im Satz, Unterstrich-Reste.

⁸ Die App-Kette lief mit dem Code aus `www/js` in Chromium (Playwright), Tesseract wie in ⁷. Das Blatt wurde in 197 von 200 Bildern sicher gefunden, alle Bilder wurden auf 1697×2400 px gebracht. Durch die OCR kamen 96,3 % der Soll-Daten, die im Text stehen (ohne Aufbereitung 92,6 %), und 96,9 % der Wörter (94,6 %). Nach Scan-Art (alte SEPA-Soll-Werte): sauber 90,5 %, Scanner 92,6 %, Fax 91,9 %, Foto 91,4 %, schiefes Foto 85,3 %. Je Feld: briefdatum 181, briefart 175, frist 168, weitere_fristen 172, termin 193, betrag 185, zahlung 185, antrag 195 (von 200). In der installierten App liest standardmäßig Googles Texterkennung im Gerät; die ist hier nicht messbar.

⁹ Die Soll-Werte waren ohne Feiertage gerechnet. Beispiel Brief 70: Briefdatum 22.02.2027 + 4 Tage + 1 Monat = Freitag 26.03.2027 = Karfreitag; danach Wochenende und Ostermontag, also Dienstag 30.03.2027 (§ 31 Abs. 3 VwVfG, § 108 Abs. 3 AO, § 193 BGB). Mit den alten Soll-Werten: Teil 5 1593/1600, Runde 7 79/80.

- Die Goldsätze sind ein Entwicklungs-Satz: Die Lexikon-Agenten durften daran testen, deshalb ist ihre Quote optimistisch.
- Ehrlich ist der Blindtest. Die Brieftexte wurden beim Bau nie gelesen und die Regeln nicht an ihnen nachgestellt; Verbesserungen dort kommen nur aus allgemeinen Regeln und neuem Wortschatz.

## Ausgabe von `eng.brief(text)` (Schema)

| Feld | Bedeutung |
|---|---|
| `briefdatum` | Datum des Briefs |
| `briefart` | zuerst nach dem Betreff, dann nach dem Inhalt: `mahnung`, `bussgeldbescheid`, `anhoerung`, `einladung`, `aufforderung`, `bestaetigung`, `benachrichtigung`, `bewilligung`, `ablehnung`, `zahlungsaufforderung`, `bescheid`, `information` |
| `frist` | die nächste Frist für eine Handlung des Lesers (Aufgabe, Zahlung, Abbuchung, Rate); gibt es keine, die nächste Frist, die er kennen muss (Widerspruch/Einspruch, Äußerung, Ablauf eines Dokuments). Eine Zahlungsfrist „nach Rechtskraft“ kommt nach der Rechtsbehelfsfrist. |
| `weitere_fristen` | alle übrigen künftigen Fristen und Enddaten (Raten, Ende des Bewilligungszeitraums, Gültigkeit), aufsteigend |
| `handlungsfrist` | nur die Frist einer Handlung des Lesers (ohne Rückfall auf die Widerspruchsfrist) |
| `termin` | Datum und Uhrzeit eines Termins |
| `betrag`, `betrag_periode`, `betraege` | Hauptbetrag (Zahlungsaufgabe, sonst Ergebnis der Tabelle, sonst Text), Periode, alle Beträge |
| `zahlung` | `ja`, wenn der Leser selbst zahlen muss (Aufforderung, ihm auferlegte Gebühr); `lastschrift`, wenn der Betrag nur abgebucht wird und der Leser nichts überweisen darf; sonst `nein`. `abbuchung` nennt Datum und Betrag der Lastschrift. Eine App sollte die Handlung aus `zahlung` und `aufgaben` ableiten, nicht aus `briefart`: Auch eine `bewilligung` kann eine Zahlung verlangen (Ratenzahlung). |
| `antrag` | `bewilligt`, `teilweise_bewilligt`, `abgelehnt`, `unterlagen_erforderlich`, `in_bearbeitung` oder `null` |
| `aufgaben`, `tabellen`, `betreff`, `analyse` | Einzelheiten |

## Robustheit ohne Soll-Werte (`werkzeuge/robust/`)

- `metamorph.js <ordner…>`: Jeder Brief wird verändert (umbrochen, Tabellen ohne „|“, Unicode-Varianten, „Datum;“, Betreff ohne Etikett, +28 Jahre, Beträge × 2, Namen getauscht). Das Ergebnis muss gleich bleiben oder vorhersagbar mitwandern. So wird jeder vorhandene Brief zum Test, auch ohne neue Soll-Werte.
- `schnappschuss.js <ordner…> --schreibe stand.json` / `--vergleiche stand.json`: hält die Rahmen jedes Satzes fest. Nach einer Änderung muss jeder geänderte Satz gewollt sein. So fiel in 0.12.6 der fälschlich als Pflicht abgeleitete Einspruch auf.

## Grenzen

- Die Engine ist **regelbasiert**: Was weder im Lexikon steht noch geraten werden kann, wird als `offen` markiert (`verb_unbekannt`, `bedeutung_mehrdeutig`, `partikel_fehlt`).
- Die `sicherheit` sinkt in diesen Fällen. Solche Sätze sollen in einer App markiert werden, statt frei übersetzt zu werden.
- **OCR**: `src/ocr.js` repariert vor der Analyse typische Lesefehler, wenn das Ergebnis eindeutig ist: Trennzeichen in Daten („15,11:2027“, „15.112027“, „15.11. ‚2027“), O/l statt 0/1 in Datumsformen, unmögliche Jahre („2827“), Beträge („86.40 EUR“, „86, 40 FUR“). Abschalten: `eng.analysiere(text, { ocr: false })`. Nicht zurückholen kann die Engine, was Tesseract ganz verliert oder als andere gültige Ziffer liest („11.06.“ statt „11.08.“, „22.1.2027“ statt „22.11.2027“), fehlende Wörter und zerrissene Zeilen im zweispaltigen Kopf. Auf Teil 5 sinkt die Quote vom Klartext (100 %) zum Bild nur mit Tesseract (87,4 %) um 13 Punkte, mit der ganzen Bildkette der App (92,6 %) um 7 Punkte; am stärksten betroffen sind Frist (75 %), weitere Fristen (78 %) und Briefart (80 %).
- **Verneinung**: „Ohne Ihre Mitwirkung kann … nicht …“ wird als Unmöglichkeit gelesen, nicht als Voraussetzung „Mitwirkung nötig“. „Die Zahlung ist erst nach Erhalt … fällig“ ohne Datum ergibt keine Frist. „Sollten Sie die Frist nicht einhalten, …“ ohne Datum bleibt eine Bedingung; die Frist steht dann in einem anderen Satz. Feiertage nur bundesweit.
- **Übersetzung**: nur Aufgaben (was der Leser tun muss), nicht der ganze Brief; Erklärtexte und Begründungen bleiben Sache der App. Listen und Nebensätze, die die Muster nicht kennen, bleiben Deutsch.
