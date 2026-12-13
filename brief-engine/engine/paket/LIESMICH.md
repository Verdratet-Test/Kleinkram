# Kleinkram – Testpaket für die Brief-Engine

Stand: 13.12.2026. Alle Briefe sind erfunden, aber wie echte Schreiben aufgebaut.
Die Testdaten gehen vom Datum **13.12.2026** aus.

## Dateien

- `kleinkram-testfaelle.json` – Testfälle mit erwarteten Ergebnissen:
  - `briefe`: 7 ganze Briefe (Mitwirkung, Einladung, Anhörung, Rückforderung, Finanzamt-Mahnung, Zahlungserinnerung, Erinnerung Steuererklärung). Unter `erwartet` stehen Briefart, Frist, Termin, Widerspruchsfrist, Betrag, Anzahl Unterlagen und Zahlungsaussage.
  - `ocr_varianten`: dieselben Briefe mit Störungen wie aus der Texterkennung (Silbentrennung, Zeilenumbrüche, „O“ statt „0“, Leerzeichen im Datum).
  - `saetze`: 11 Einzelsätze, z. B. die vier Verneinungsfälle, „(nicht) stattgegeben“, ein Zeitraum, zwei Fristen in einem Satz und ein Satz, der gar nichts mit Behörden zu tun hat.
  - `regeln`: 8 Regeln, die jede Version erfüllen muss.
- `kleinkram-satzmuster.json` – 57 Satzmuster mit Kennung und Vorlagen in Deutsch, Türkisch, Englisch, Arabisch und Ukrainisch. Status überall `ungeprueft`: Die Übersetzungen müssen noch Muttersprachler prüfen.

## Was die Werte bedeuten

- `zahlung`: `ja` = Aufforderung zu zahlen, `nein` = nicht zahlen, `nochnicht` = noch nicht zahlen, `nichterneut` = nicht noch einmal zahlen, `null` = keine Zahlungsaussage.
- `antrag`: `ja` = genehmigt, `nein` = abgelehnt.
- `frist_berechnet: true`: Die Frist steht nicht als Datum im Brief, sondern muss berechnet werden („innerhalb einer Woche nach Erhalt“ = Briefdatum + 4 Tage + 7 Tage).
- `widerspruchsfrist`: Briefdatum + 4 Tage (gilt als angekommen) + 1 Monat; fällt das auf ein Wochenende, gilt der Montag. Feiertage sind noch nicht berücksichtigt.
- `betrag_unsicher_oder`: Die Engine muss entweder diesen Betrag liefern oder den Betrag als unsicher markieren. Ein falscher Betrag gilt als Fehler.

## So testet man

Jeden Brief und jeden Satz durch die Engine schicken und das Ergebnis mit `erwartet` vergleichen. Die Wortwahl der Übersetzung muss nicht gleich sein. Gleich sein müssen Aussage, Verneinung, Beträge und Daten.
