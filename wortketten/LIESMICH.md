# Wortketten-Engine

Eine eigene, regelbasierte Sprach-Engine für deutsche Behördenbriefe, von Grund auf gebaut. Sie kommt ohne Abhängigkeiten aus und arbeitet offline in Node, im Browser und in WebView-Apps (Capacitor, Android, iOS). Die Engine **versteht** Sätze: Sie berechnet, wer was bis wann tun muss, und gibt das als Bedeutungsrahmen aus. Dieser Rahmen ist die Grundlage für eine spätere Übersetzung: übersetzt wird die Bedeutung, nicht Wort für Wort.

```
„Bitte reichen Sie die Unterlagen bis zum 15.01.2027 ein, andernfalls müssen wir die Leistung versagen.“
   einreichen  aufforderung  agens=leser  thema=Unterlage  frist=15.01.2027
   FOLGE_SONST: versagen  pflicht  agens=absender  thema=Leistung
```

## Wie sie rechnet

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
   - Rollen vergibt eine Bewertung aller Zuordnungen zu den Verbrahmen.
   - Verknüpfungen: Bedingung, „es sei denn“, andernfalls, oder, Zweck, Grund und Steuerung („Wir bitten Sie, … einzureichen“ → der Leser reicht ein).
6. **Brief** (`src/brief.js`): Fasst den Brief zusammen: Aufgaben, Frist, weitere Fristen, Termin, Betrag, Zahlung ja/nein, Antrag bewilligt/abgelehnt und Briefart. Eine Frist als Dauer wird ab Briefdatum + 4 Tage gerechnet; endet sie an einem Wochenende, gilt der Montag.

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
| `node werkzeuge/buendel.js` | `dist/wortketten.js` bauen: eine Datei mit Code und Daten für Apps |

## Daten

Lexikon und Ketten sind reine JSON-Dateien, das Format steht in [`daten/FORMAT.md`](daten/FORMAT.md). Mehrere Agenten haben die Fachbereiche parallel gefüllt, und der Prüfer kontrolliert jede Datei:

| Datei | Inhalt |
|---|---|
| `kern-funktionswoerter.json`, `kern-verben.json` | Artikel, Pronomen, Präpositionen, Konjunktionen, Hilfs-, Modal- und Steuerverben |
| `allgemein-verwaltung.json`, `sozialleistungen.json`, `steuern-geld.json`, `aufenthalt-buergeramt.json`, `versicherung-arbeit-recht.json` | Fachwortschatz mit Verbrahmen und Wendungen |
| `ketten/kern-grammatik.json` | Nominal- und Präpositionalgruppen, Mehrwortausdrücke |
| `ketten/zeit-fristen.json`, `ketten/geld-verweise-kennungen.json` | Fristen, Zeiträume, Termine, Beträge, Paragraphen, Kennzeichen, Briefteile |

## Messwerte

Die Werte unten sind gemessen, nicht geschätzt. Die genauen Zahlen gibt `node test/…` aus.

- **Goldstandard** (160 Sätze zu Satzklammer, Modalität, Verneinung, Passiv, Geldrichtung, Bedingung, Folge/Alternative und Frist): Sätze ganz richtig und Felder richtig liefert `node test/pruefe-saetze.js`.
- **Blindtest** (24 Briefe, die beim Bau der Regeln nicht angesehen wurden): Der erste Lauf ergab **140 von 159 Feldern (88,1 %)**, 12 von 24 Briefen ganz richtig.
  - Danach wurden die Regeln nicht an diesen Briefen nachgestellt, damit die Zahl ehrlich bleibt.
  - Spätere Läufe ändern sich nur durch allgemeine Verbesserungen und neue Lexikondaten.

## Grenzen

- Die Engine ist **regelbasiert**: Was weder im Lexikon steht noch geraten werden kann, wird als `offen` markiert (`verb_unbekannt`, `bedeutung_mehrdeutig`, `partikel_fehlt`).
- Die `sicherheit` sinkt in diesen Fällen. Solche Sätze sollen in einer App markiert werden, statt frei übersetzt zu werden.
- Die Übersetzung ist der nächste Schritt: Jeder Rahmen (Handlung, Modalität, Rollen, Frist) wird mit Satzmustern der Zielsprache erzeugt.
