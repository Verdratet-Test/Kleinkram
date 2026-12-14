# brief-engine/ – die Engines hinter „Brief verstehen“

Dieser Ordner gehört **nicht** zur App. Er enthält die Engines so, wie sie geliefert wurden, mit ihren Quellen und Tests.
Hier nichts von Hand ändern: Verbesserungen kommen als neues Paket.

| Ordner / Datei | Inhalt | in der App als |
|---|---|---|
| `brief-engine.js` | Engine A als ein Bündel (aus `engine/data.js`, `muster.js`, `engine.js`): Erklärtexte in 5 Sprachen, Satz für Satz, Wörter, Fragen, Antwortbriefe – und ein eigener Leser für Frist, Termin, Betrag, Zahlung | `www/js/35-brief-engine.js` |
| `wortketten/wortketten.js` | Wortketten-Engine als ein Bündel: liest die acht Felder (Briefdatum, Briefart, Frist, weitere Fristen, Termin, Betrag, Zahlung, Antrag). Quellen: Zweig/Ordner `wortketten/` dieses Repos, gebaut mit `node wortketten/werkzeuge/buendel.js` | `www/js/35w-wortketten.js` |
| `kombi/36k-brief-kombi.js` | Engine „Kombi“: Felder von der Wortketten-Engine, Texte von Engine A, Engine A liest als zweiter Leser mit | `www/js/36k-brief-kombi.js` |
| `kombi/39-brief-kombi-ui.js` | Ergänzungen für die Oberfläche: Sperre „kein Überweisen“, Prüfstellen, Kurznamen und Aufgaben-Vorschläge der neuen Briefarten | `www/js/39-brief-kombi-ui.js` |
| `kombi/test-kombi.js` | lädt Kleinkrams `www/js` wie die App und lässt Testbriefe und Kleinkrams Proben in 5 Sprachen durchlaufen | – |
| `engine/` | Quellen und Tests von Engine A (`alles-pruefen.sh`), Testbriefe unter `engine/regression/` | – |
| `PRUEFSUMMEN.txt` | SHA-256 der vier Dateien, die in die App kommen | – |

Die vier Dateien liegen **Byte für Byte** so in `www/js/`, wie sie hier stehen – `pruefstand/brief.js` prüft das bei jedem Lauf.

## Neues Paket einspielen

1. Diesen Ordner durch das Paket ersetzen (diese Datei behalten). Übergabe-Notizen aus dem Paket nicht ins Repo legen.
2. `sh brief-engine/engine/alles-pruefen.sh` und `node brief-engine/kombi/test-kombi.js` – beide müssen ohne Fehler enden.
   (`alles-pruefen.sh` baut das Bündel neu und schreibt den Bautag in den Kopf; danach die gelieferte Datei wiederherstellen.)
3. Die vier Dateien nach `www/js/` kopieren (Namen siehe Tabelle), in `www/sw.js` den Cache-Namen hochzählen.
4. `cd pruefstand && node brief.js` – dazu die übrigen Suiten aus `pruefstand/LIESMICH.md`.

Hat sich an der Schnittstelle einer Engine etwas geändert, wird nur ihr Adapter angepasst
(`www/js/36-brief-schicht.js` für Engine A, `36k-brief-kombi.js` für Kombi). Die Oberfläche (`37-brief.js`) bleibt, wie sie ist.

## Was die Oberfläche von selbst übernimmt und was nicht

- **Neue Briefart:** Auswahl und Namen kommen aus der Engine (`arten`, `artName`). Für die Ablage und den Aufgaben-Vorschlag braucht sie
  einen Kurznamen (`BV_KURZ`) und einen Vorschlag je Sprache (`BV_AUFG`) – bis dahin heißt es „Brief prüfen“. Soll die Erklärung bei dieser
  Art auch dann zuerst kommen, wenn eine IBAN im Brief steht: in `BV_AMT` eintragen. Für die bisherigen Arten erledigt das `39-brief-kombi-ui.js`.
- **Neue Erklärsprache:** Angeboten wird sie erst, wenn es in `www/js/38-brief-texte.js` Kleinkrams eigene Beschriftungen dafür gibt
  (`bvTexteMelden`). Arabisch und Ukrainisch können die Engines schon, die Beschriftungen fehlen noch.
- **Hinweise der Engine** (`hinweise`) zeigt die Oberfläche alle, außer denen, die sie selbst schon zeigt („Frist berechnet …“,
  „mehrere mögliche Fristen“, „Briefart unsicher …“). Sie sind deutsch. Die Prüfstellen zweier Leser (`pruefen`) baut die Oberfläche
  außerhalb des Deutschen selbst in der Erklärsprache.
- **Neue Felder im Ergebnis:** kommen nur an, wenn der Adapter sie in die feste Form übersetzt (Vertrag oben in `36-brief-schicht.js`).

## Engine wechseln oder vergleichen

Jede Engine meldet sich mit `bvEngineMelden('kennung', adapter)` an. Die erste in der Liste ist die Vorgabe (zurzeit `kombi`),
unter Alles → Allgemein lässt sich eine andere wählen (`S.set.bvEngine`), ebenso der zweite Leser abschalten (`S.set.bvZweit`).
