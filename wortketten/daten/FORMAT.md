# Datenformat der Wortketten-Engine

Alle Daten liegen als JSON unter `daten/`. Die Engine berechnet daraus alle Wortformen, die Wortketten und die Bedeutung.
Prüfen: `node werkzeuge/pruefe.js` (alles) oder `node werkzeuge/pruefe.js --datei NAME.json` (eine Datei).
Formen ansehen: `node werkzeuge/pruefe.js --formen einreichen` · Lesarten einer Form: `node werkzeuge/pruefe.js --lesarten Unterlagen`

## 1. Lexikon (`daten/lexikon/*.json`)

```json
{ "bereich": "Jobcenter / Bürgergeld", "autor": "agent-b", "eintraege": [ … ] }
```

Jeder Eintrag hat `g` (Grundform), `wa` (Wortart) und `beschreibung` (einfaches Deutsch, ein kurzer Satz – sie wird später übersetzt und dem Leser gezeigt).
Nur die Grundform eintragen. Alle Formen berechnet die Engine. Mit `--formen` kontrollieren, ob sie stimmen; wenn nicht, die Angaben ergänzen.

### Nomen (`"wa": "N"`)
| Feld | Pflicht | Bedeutung |
|---|---|---|
| `g` | ja | Nominativ Einzahl, groß: `"Bescheid"` |
| `genus` | ja | `"m"`, `"f"` oder `"n"` |
| `pl` | ja* | Nominativ Plural: `"Bescheide"`. Gibt es keinen: `"pl": "-"` oder `"nur_sg": true` |
| `gen` | nein | Genitiv Einzahl, nur wenn die Regel falsch rät: `"Bescheids,Bescheides"` |
| `schwach` | nein | n-Deklination: `"der Kunde, des Kunden"` → `"schwach": true` (bei Bedarf `"obl": "Herrn"`) |
| `adj` | nein | wie ein Adjektiv gebeugt: `"der Berechtigte / ein Berechtigter"` → `"adj": true`, `g` = Form nach „der“ |
| `nur_pl` | nein | nur Mehrzahl, `g` ist die Mehrzahl: `"Kosten"`, `"Unterlagen"` gibt es auch als Einzahl („Unterlage“) – dann normal eintragen |
| `typ` | ja | Bedeutungstyp(en), Liste aus: `person, behoerde, organisation, dokument, geld, leistung, zeit, verfahren, recht, pflicht, ort, wohnung, arbeit, gesundheit, familie, information, sache, handlung, abstrakt` |
| `bed` | nein | Bedeutungs-Kennung, wenn sie vom Wort abweicht |
| `zu` | nein | Nomen mit zu-Infinitiv: `"Gelegenheit, … zu"` → `"zu": {"modal": "moeglichkeit"}` |

Zusammensetzungen (`Mitwirkungspflichtverletzung`) zerlegt die Engine selbst in bekannte Teile. Einzeln eintragen lohnt sich nur, wenn die Bedeutung nicht aus den Teilen folgt (`Bedarfsgemeinschaft`, `Säumniszuschlag`, `Rechtsbehelfsbelehrung`) oder das Wort sehr häufig ist.

### Verben (`"wa": "V"`)
| Feld | Bedeutung |
|---|---|
| `g` | Infinitiv: `"einreichen"` |
| `teil` | abtrennbare Partikel: `"ein"` (→ „reichen Sie … ein“, „eingereicht“, „einzureichen“) |
| `stark` | nur unregelmäßige Verben, **ohne Partikel**: `{"praes3": "gibt", "praet": "gab", "part2": "gegeben"}`; bei Bedarf `"praes2": "gibst"`, `"konj2": "gäbe"`. Für „abgeben“: `"teil": "ab", "stark": {"praes3": "gibt", "praet": "gab", "part2": "gegeben"}` |
| `ge` | `false`, wenn das Partizip kein ge- hat und die Regel es nicht erkennt |
| `hilfs` | `"sein"` bei Perfekt mit sein (erscheinen, eintreten) |
| `rahmen` | Liste der Bedeutungen, siehe unten |

**Rahmen = wer tut was mit wem.** Jede Bedeutung eines Verbs ist ein Rahmen:
```json
{"bed": "einreichen", "beschreibung": "Unterlagen an eine Stelle geben",
 "rollen": {"nom": "agens", "akk": "thema", "bei+dat": "empfaenger", "an+akk": "empfaenger"},
 "typen": {"akk": ["dokument"]}}
```
- Plätze (`rollen`-Schlüssel): `nom`, `akk`, `dat`, `gen`, Präposition+Kasus (`an+akk`, `bei+dat`, `von+dat`, `für+akk`, `über+akk`, `gegen+akk`, `zu+dat` …), `dass` (dass-Satz), `ob` (ob-Satz), `zu` (zu-Infinitiv).
- Rollen: `agens` (wer handelt), `thema` (worum es geht / was), `empfaenger` (wer bekommt), `quelle` (von wem), `inhalt` (dass-/zu-Satz), `zweck`, `ort`, `zeit`, `betrag`, `grund`, `bezug`, `partner`, `mittel`, `ziel`.
- `typen`: welche Bedeutungstypen an einem Platz passen. Damit wählt die Engine die richtige Bedeutung aus. Einzelne Wörter mit `=`: `{"akk": ["=Bescheid", "=Entscheidung"]}`.
- Mehrere Bedeutungen = mehrere Rahmen. Beispiel „aufheben“: `{"bed": "aufheben_ungueltig", "typen": {"akk": ["=Bescheid", "=Entscheidung", "verfahren", "recht"]}}` und `{"bed": "aufbewahren", "typen": {"akk": ["dokument", "sache"]}}`.
- Verben mit zu-Infinitiv: `"rollen": {"zu": "inhalt"}, "steuerung": "akk", "modal": "aufforderung"` (wer den zu-Satz ausführt und was er bedeutet). Die Kernverben dafür (bitten, auffordern, verpflichten, …) stehen schon in `kern-verben.json`.
- Mögliche `modal`-Werte: `pflicht, keine_pflicht, aufforderung, empfehlung, erlaubnis, verbot, moeglichkeit, unmoeglich, ankuendigung, tatsache, versuch, bereitschaft`.

**Bedeutungs-Kennung `bed`:** klein, mit Unterstrich. Grundregel: der Infinitiv (`"einreichen"`). Bei mehreren Bedeutungen Infinitiv + Zusatz (`"einstellen_beenden"`, `"einstellen_arbeit"`). Synonyme, die für den Leser genau dasselbe heißen, bekommen die gemeinsame Kennung aus dieser Liste:

| bed | Verben / Wendungen |
|---|---|
| `einreichen` | einreichen, vorlegen, nachreichen, einsenden, abgeben (Unterlagen), übersenden/zusenden **an die Behörde** |
| `zahlen` | zahlen, bezahlen, begleichen, entrichten, leisten (Zahlung) |
| `überweisen` | überweisen |
| `erstatten` | erstatten, zurückzahlen, zurückerstatten |
| `zurückfordern` | zurückfordern, zurückverlangen, Erstattung verlangen |
| `mitteilen` | mitteilen, melden (Änderung), anzeigen (Änderung), benachrichtigen, informieren, unterrichten, Bescheid geben |
| `beantragen` | beantragen, Antrag stellen |
| `bewilligen` | bewilligen, gewähren, genehmigen, stattgeben, anerkennen (Anspruch) |
| `ablehnen` | ablehnen, versagen, zurückweisen, abweisen |
| `aufheben_ungueltig` | aufheben (Bescheid), zurücknehmen (Bescheid), widerrufen, für ungültig erklären |
| `aufbewahren` | aufbewahren, aufheben (Brief, Unterlagen) |
| `widersprechen` | widersprechen, Widerspruch einlegen/erheben, Einspruch einlegen/erheben |
| `klagen` | klagen, Klage erheben/einreichen |
| `erscheinen` | erscheinen, vorsprechen, Termin wahrnehmen |
| `äußern` | sich äußern, Stellung nehmen, sich erklären |
| `prüfen` | prüfen, überprüfen, kontrollieren |
| `festsetzen` | festsetzen, festlegen (Betrag, Steuer) |
| `mahnen` | mahnen |
| `vollstrecken` | vollstrecken, pfänden, beitreiben, zwangsweise einziehen |
| `kürzen` | kürzen, mindern, absenken, reduzieren (Leistung) |
| `einstellen_beenden` | einstellen (Leistung, Zahlung), beenden |
| `unterschreiben` | unterschreiben, unterzeichnen |
| `erhalten` | erhalten, bekommen, beziehen (Leistung) |
| `senden` | senden, schicken, zusenden, übersenden **an den Leser** (Behörde schickt) |
| `verlängern` | verlängern |
| `anrechnen` | anrechnen, berücksichtigen (Einkommen) |

### Adjektive (`"wa": "ADJ"`)
`{"g": "zuständig", "wa": "ADJ", "beschreibung": "verantwortlich für die Sache"}` – Grundform ohne Endung. Unregelmäßiger Stamm: `"stamm": "hoh"` (hoch → hohe). Partizipien (eingereicht, ausstehend) entstehen automatisch aus den Verben, nicht eintragen. Mit zu-Infinitiv: `"zu": {"steuerung": "nom", "modal": "pflicht"}`.

### Wendungen (`"wa": "WENDUNG"`) – Verb + festes Wort mit eigener Bedeutung
```json
{"wa": "WENDUNG", "verb": "einlegen", "kern": {"lemma": "Widerspruch", "slot": "akk"}, "bed": "widersprechen",
 "beschreibung": "sich offiziell gegen einen Bescheid wehren", "rollen": {"nom": "agens", "gegen+akk": "thema", "bei+dat": "empfaenger"}}
```
`kern.slot`: an welchem Platz das feste Wort steht (`akk`, `dat`, `zu+dat`, `in+akk` …). Beispiele: zur Kenntnis nehmen (`zu+dat`, Kenntnis), in Kraft treten (`in+akk`, Kraft), Stellung nehmen (`akk`, Stellung), zur Verfügung stellen (`zu+dat`, Verfügung). Das Verb muss im Lexikon stehen.

### Sonstige Wortarten
`ADV` (Adverb, mit `logik` falls es Satzlogik trägt), `PRAEP` (`"kasus": "dat"`), `KONJ`/`SUBJ` (mit `logik`), `NAME` (Eigennamen, Behördennamen mit `genus`). Die Funktionswörter stehen schon in `kern-funktionswoerter.json` – nicht erneut eintragen.

## 2. Bedeutungsrahmen (Ergebnis der Engine)

Für jede Handlung in einem Satz liefert die Engine einen Rahmen:
```json
{"handlung": "einreichen", "verb": "einreichen", "modal": "aufforderung", "negiert": false, "passiv": false, "zeit": "gegenwart",
 "rollen": {"agens": "leser", "thema": "Unterlage", "empfaenger": "absender"},
 "frist": {"bis": "15.01.2027"}, "betrag": null,
 "bedingung": null, "folge_sonst": null, "alternative": []}
```
- `agens`/`empfaenger` …: `leser` (Empfänger des Briefs: Sie, Ihnen, Ihr), `absender` (die Behörde: wir, uns), sonst die Grundform des Kopfnomens (`"Unterlage"`, `"Jobcenter"`).
- `modal`: siehe Liste oben. Verneinung wird verrechnet: müssen + nicht = `keine_pflicht`, dürfen + nicht = `verbot`. `negiert` heißt: die Handlung selbst ist verneint („Wir zahlen nicht“).
- Verknüpfungen: `bedingung` (wenn/falls/sofern …), `bedingung_neg` (es sei denn), `folge_sonst` (andernfalls …), `alternative` (oder), `grund`, `zweck`, `inhalt` (dass-Satz / zu-Satz).

## 3. Prüfsätze (`test/pruefsaetze*.json`)

```json
{"saetze": [
  {"satz": "Bitte reichen Sie die Unterlagen bis zum 15.01.2027 ein.", "phaenomen": "satzklammer",
   "erwartet": [{"handlung": "einreichen", "modal": "aufforderung", "agens": "leser", "thema": "Unterlage", "frist_bis": "15.01.2027"}]}
]}
```
Geprüft wird nur, was unter `erwartet` steht. Felder: `handlung`, `modal`, `negiert`, `passiv`, `agens`, `thema`, `empfaenger`, `quelle`, `frist_bis` (TT.MM.JJJJ), `frist_dauer` (`"2 woche"`), `betrag` (Cent als Zahl), `bedingung` / `bedingung_neg` / `folge_sonst` (verschachtelter erwarteter Rahmen).

## 4. Wortketten (`daten/ketten/*.json`)

Eine Wortkette ist eine benannte Folge von Elementen mit einer **Beschreibung**, einer **Rechenvorschrift** (Kongruenz als Schnittmenge von Bitmasken) und einem **Ergebnis**. Der Rechner legt die Ketten Stufe für Stufe über den Satz (Chart). Danach wählt eine dynamische Programmierung die beste lückenlose Abdeckung des Satzes, Punktwert je Kette = Länge² × `gewicht`. Längere Ketten gewinnen also, bei Gleichstand die höhere Stufe.

```json
{"bereich": "Zeit und Fristen", "autor": "agent-zeit", "ketten": [
 {"id": "FRIST_INNERHALB", "art": "FRIST", "stufe": 6,
  "beschreibung": "Frist als Dauer: „innerhalb von zwei Wochen“, „binnen eines Monats“",
  "muster": [{"k": "INNERHALB_VON"}, {"k": ["NP_ZAHL", "NP_ART"], "l": ["tag", "werktag", "woche", "monat", "jahr"], "name": "d"}],
  "ergebnis": {"wert": {"dauer": {"zahl": "$d.anzahl", "einheit": "$d.lemma"}}},
  "beispiele": ["innerhalb von zwei Wochen", "binnen eines Monats"],
  "gegenbeispiele": ["innerhalb von zwei Anträgen"]}
]}
```

### Felder einer Kette
| Feld | Bedeutung |
|---|---|
| `id` | `GROSS_MIT_UNTERSTRICH`, über alle Dateien eindeutig |
| `art` | Art des Ergebnisses (siehe Ergebnisarten unten). Fehlt sie, ist die id die Art |
| `stufe` | Rechenreihenfolge. Eine Kette kann nur Ketten **niedrigerer oder gleicher** Stufe verwenden. Kern: 1 Mehrwortausdrücke, 2 Nominalgruppen, 3 Genitiv/Aufzählung, 4 Präpositionalgruppen. **Fachketten: Stufe 5–8** |
| `beschreibung` | Pflicht: in einem Satz, was die Kette bedeutet, mit Beispiel |
| `muster` | Liste von Elementen (siehe unten) |
| `ergebnis` | was die Kette als neuer Eintrag liefert |
| `gewicht` | Faktor für den Punktwert, Standard 1. Nur erhöhen (1.2–2), wenn eine Fachkette gegen eine gleich lange allgemeine Kette gewinnen muss |
| `beispiele` | Pflicht: Wortfolgen, die **vollständig** von dieser Kette erkannt werden müssen |
| `gegenbeispiele` | Wortfolgen, die **nicht** vollständig erkannt werden dürfen |
| `hinweis` | freie Anmerkung |

### Elemente im Muster (alle Bedingungen eines Elements müssen gelten)
| Feld | Bedeutung |
|---|---|
| `w` | Wortform(en), klein geschrieben: `"bis"` oder `["innerhalb","binnen"]`. Passt nur auf ein einzelnes Wort |
| `l` | Grundform(en) (Lemma): `"woche"` |
| `a` | Art des Eintrags: Wortart aus dem Lexikon (`N`, `V`, `ADJ`, `ART`, `PRAEP`, `PRON`, `ADV`, `KONJ`, `SUBJ`, `NEG`, `PTK`, `ZAHLWORT`, `NAME`), Token-Art (`DATUM`, `UHRZEIT`, `BETRAG`, `PROZENT`, `ZAHL`, `PARAGRAPH`, `KENNUNG`, `IBAN`, `ABK`, `SZ`) oder Ergebnis-Art einer Kette (`NP`, `PP`, `FRIST`, …) |
| `k` | id(s) einer anderen Kette: `{"k": "NP_ZAHL"}` |
| `typ` | semantischer Typ des Kopfnomens (`zeit`, `geld`, `dokument`, `behoerde`, …, nur die Typen aus dem Lexikonteil) |
| `kasus` | erlaubte Kasus: `"dat"`, `"akk,dat"` |
| `kng` | Name einer Kongruenzgruppe (`"1"`). Alle Elemente derselben Gruppe müssen in Kasus, Zahl und Genus übereinstimmen: der Rechner bildet die Schnittmenge ihrer Bitmasken. Ist sie leer, passt die Kette nicht |
| `rektion` | Name eines früheren Elements (meist einer Präposition). Dessen Kasus schränkt dieses Element ein |
| `vf` | Verbform: `fin`, `inf`, `zuinf`, `part2`, `part1` |
| `logik` / `bed` | Logik- bzw. Bedeutungsmarke des Eintrags (z. B. `"bed": "frist"` bei Präpositionen) |
| `gross` | `true`/`false`: Wort muss groß/klein geschrieben sein |
| `re` | regulärer Ausdruck auf den Text des Elements (ganzer Text, Groß/klein egal) |
| `opt` | Element darf fehlen |
| `mehr` | Element darf sich wiederholen (mindestens einmal; mit `opt` beliebig oft) |
| `name` | Name, unter dem das Element im Ergebnis angesprochen wird |
| `nicht` | ein Element, auf das dieses **nicht** passen darf: `{"a": "N", "nicht": {"typ": "geld"}}` |

### Ergebnis
| Feld | Bedeutung |
|---|---|
| `art` | überschreibt die Art |
| `kopf` | Name des Kopf-Elements. Dessen Lemma, Typ und Merkmale werden übernommen |
| `kng` | `"@1"` = Schnittmaske der Gruppe 1, oder fest: `"dat.f"` |
| `kasus` | Kasus, den diese Kette regiert (für Präpositions-Ketten) |
| `lemma` | festes Lemma oder `"$name"` |
| `typ` | fester semantischer Typ |
| `bed`, `logik` | Bedeutungs-/Logikmarke |
| `wert` | Objekt mit Vorlagen. `"$name"` = Wert des Elements, `"$name.feld"` = ein Feld daraus (zuerst aus dessen `wert`, sonst aus dem Eintrag selbst, z. B. `$d.lemma`, `$p.lemma`, `$x.text`, `$det.l.neg`) |

Werte der Grund-Token: `DATUM` → `{t, m, j}` (Tag, Monat, Jahr; `j` kann fehlen), `UHRZEIT` → `{h, min}`, `BETRAG` → `{cent}`, `ZAHL` → `{zahl}`, `PROZENT` → `{zahl}`, `ZAHLWORT` → `{zahl}`. Nominalgruppen aus dem Kern: `NP_ZAHL` → `{anzahl, anzahlWort}`, `NP_ART` → `{det, neg, besitz, def, adj}`; Lemma = Grundform des Kopfnomens (`woche`, `monat`). `PP_WERT` → `{praep, bed, art, wert}`.

### Ergebnisarten, die die Satzlogik auswertet
Diese Arten werden aus der besten Abdeckung direkt in den Bedeutungsrahmen übernommen. Datumsobjekte `{t,m,j}` und Uhrzeiten `{h,min}` darf man direkt einsetzen, die Engine wandelt sie in „TT.MM.JJJJ“ und „HH:MM“ um.

| `art` | `wert` | Beispiel |
|---|---|---|
| `FRIST` | `{"bis": Datum}` oder `{"dauer": {"zahl": n, "einheit": "tag/werktag/woche/monat/jahr"}, "ab": "zugang/bekanntgabe/erhalt/datum"}` oder `{"sofort": true}` | „bis zum 15.01.2027“, „innerhalb eines Monats nach Bekanntgabe“, „unverzüglich“ |
| `ZEIT` | `{"ab": Datum}`, `{"bis": Datum}`, `{"von": Datum, "bis": Datum}`, `{"datum": Datum}`, `{"zeitraum": "monatlich"}` | „ab dem 01.02.2027“, „für die Zeit vom 01.01. bis 30.06.2027“, „monatlich“ |
| `TERMIN` | `{"datum": Datum, "uhrzeit": Uhrzeit, "ort": "…"}` | „am 12.03.2027 um 9:30 Uhr“ |
| `GELD` | `{"cent": n, "art": "betrag/rate/rueckforderung/gebuehr/saeumnis/…"}` | „einen Betrag in Höhe von 120,50 €“, „monatliche Raten von 50 Euro“ |
| `VERWEIS` | `{"gesetz": "SGB II", "paragraph": "60", "absatz": "1", "satz": "1", "nummer": "3"}` | „§ 60 Abs. 1 SGB I“ |
| `KENNZEICHEN` | `{"art": "aktenzeichen/kundennummer/bg_nummer/steuernummer/iban/…", "wert": "…"}` | „Aktenzeichen: 123-45“, „BG-Nummer 12345BG0001234“ |
| `BRIEFTEIL` | `{"teil": "betreff/anrede/gruss/anlage/rechtsbehelf/…"}` | „Mit freundlichen Grüßen“, „Rechtsbehelfsbelehrung“ |

### Zusätzliche Wert-Felder (von den Ketten-Agenten eingeführt, von der Engine durchgereicht)
- `TERMIN`: `uhrzeit_bis` (Zeitspanne „von 9:00 bis 12:00 Uhr“)
- `ZEIT`: `monat`, `jahr`, `ab_monat`, `von_monat`, `bis_monat` (Monatsnamen), `tag` (Zahl oder `ende`/`beginn`), `unbefristet: true`, `rueckwirkend: true`
- `FRIST`: `ab: "sofort"`, `uhrzeit` („bis zum 15.01.2027, 12:00 Uhr“)
- `GELD`: `periode` („monatlich 50 €“)
- `VERWEIS`: `in_verbindung_mit` (verschachtelter Verweis)
- In `verweise` steht die Art der Kette als `kategorie` (`VERWEIS`/`KENNZEICHEN`). `art` bleibt die Unterart aus der Kette (z. B. `kundennummer`).
- GELD- und KENNZEICHEN-Ketten mit Kopfnomen zählen in der Satzlogik auch als Nominalgruppe (Objekt), zum Beispiel „Bitte zahlen Sie den Betrag von 80 €“ mit thema = Betrag.

### Regeln für Ketten-Autoren
1. Jede Kette hat eine `beschreibung`, mindestens zwei `beispiele` und, wo sinnvoll, `gegenbeispiele`.
2. Möglichst auf Kern-Ketten aufbauen (`NP_ZAHL`, `NP_ART`, `PP`, `PP_WERT`, `INNERHALB_VON` …) statt Wörter einzeln aufzuzählen. Die Kongruenz rechnet dann der Kern.
3. Stufe 5–8 verwenden. Eine Kette, die eine andere Fachkette benutzt, braucht eine höhere Stufe als diese.
4. Prüfen: `node werkzeuge/pruefe.js --datei <datei>` und `node werkzeuge/pruefe.js --kette "<Text>"` (zeigt die beste Abdeckung).
5. Fehlen Wörter eines Beispiels im Lexikon, meldet der Prüfer eine Warnung „nicht prüfbar“. Solche Wörter in einer eigenen kleinen Lexikondatei ergänzen.
