# Brief-Engine (für „Brief verstehen“ in Kleinkram)

Dieser Ordner ist das Paket `brief-engine-kleinkram.zip` vom 13.12.2026, unverändert übernommen (ohne die gebaute Testseite und ohne die Übergabe-Notiz; was daraus für den Einbau gilt, steht in `ARCHITEKTUR.md`).
Die Engine wird **nicht hier** weiterentwickelt, sondern im Engine-Chat; hier liegt immer nur die zuletzt gelieferte Fassung.
Bitte nichts in diesem Ordner von Hand ändern – eine neue Fassung ersetzt ihn ganz.

| Datei | Zweck |
|---|---|
| `brief-engine.js` | das Bündel. Dieselbe Datei liegt als `www/js/35-brief-engine.js` in der App |
| `engine/` | Quellen (`data.js`, `muster.js`, `engine.js`), `bauen.js`, Tests (`alles-pruefen.sh`) |
| `testseite/` | Quellen der Referenz-Oberfläche (nur als Vorbild) |

## Neue Fassung einspielen
1. Diesen Ordner durch das neue Paket ersetzen.
2. `sh brief-engine/engine/alles-pruefen.sh` – baut `brief-engine/brief-engine.js` neu und prüft Engine und Bündel. (Der Bau schreibt den Bautag in den Kopf der Datei; läuft das Skript an einem anderen Tag nur zum Prüfen, ändert sich dort also eine Zeile – dann `git checkout brief-engine/brief-engine.js`.)
3. `cp brief-engine/brief-engine.js www/js/35-brief-engine.js`
4. `cd pruefstand && node brief.js` – prüft die Oberfläche und dass beide Bündel gleich sind.

Hat sich an der Schnittstelle der Engine etwas geändert, wird nur der Adapter in `www/js/36-brief-schicht.js` angepasst.

Was die Oberfläche von selbst übernimmt und was nicht:
- **Neue Briefart** (z. B. Steuerbescheid): Auswahl und Namen kommen aus der Engine (`arten`, `artName`). Für die Ablage und den Aufgaben-Vorschlag gibt es dann noch keinen eigenen Kurznamen – bis er in `BV_KURZ` (`37-brief.js`) und `BV_AUFG` (`38-brief-texte.js`) steht, heißt es „Brief prüfen“. Soll die Erklärung bei dieser Art auch dann zuerst kommen, wenn eine IBAN im Brief steht: in `BV_AMT` (`37-brief.js`) eintragen.
- **Neue Erklärsprache:** Angeboten wird sie erst, wenn es in `www/js/38-brief-texte.js` Kleinkrams eigene Beschriftungen dafür gibt (`bvTexteMelden`). Arabisch und Ukrainisch kann die Engine schon, die Beschriftungen fehlen noch.
- **Neue Felder im Ergebnis:** kommen nur an, wenn der Adapter sie in die feste Form übersetzt.

## Andere Engine einsetzen
Die Oberfläche (`www/js/37-brief.js`) spricht nur mit der Zwischenschicht (`www/js/36-brief-schicht.js`).
Eine andere Engine braucht einen Adapter, der ein Ergebnis in der dort beschriebenen Form liefert, und meldet sich mit
`bvEngineMelden('kennung', adapter)` an. Mehr dazu in `ARCHITEKTUR.md`, Abschnitt „Brief verstehen“.
