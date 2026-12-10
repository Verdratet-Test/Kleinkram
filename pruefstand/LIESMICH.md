# Prüfstand: Rechnungs-Auslesen und Oberfläche

Eigene, erfundene Testbelege (keine echten Daten): Rechnungen mit Fallen, leere Seiten, Briefe, Kontoauszug, Kassenbon.
Gehört nicht zur App – der Ordner wird weder in die APK noch in die Web-App gepackt.

Aufruf immer in diesem Ordner (Playwright muss auffindbar sein, z. B. über `NODE_PATH`; die Fotos in `foto/` entstehen mit `ocr.js` und `foto*.py` und liegen nicht im Repo, `ecken*.json` sind die wahren Ecken der Blätter darauf):

| Befehl | prüft | braucht |
|---|---|---|
| `node run.js - img` | Auslesen auf sauberen Seiten (gespeicherte Texterkennung) | nur Node |
| `node run.js - e2e-foto` | Auslesen auf den „Handyfotos“ (gespeicherte Lesung aus dem Browser) | nur Node |
| `node streng.js img e2e-foto` | Empfänger muss **genau** stimmen | nur Node |
| `node iban-test.js` | IBAN-Sicherheit (Sätze, Wortsalat, Zahlendreher) | nur Node |
| `node ocr.js [Kennung]` | Belege neu rendern und lesen → `img/` | Playwright, tesseract (deu) |
| `python3 foto5.py <Kennungen>` | künstliche Handyfotos → `foto/` | OpenCV, numpy |
| `node srv.js` + `node e2e.js foto jpg "" auto` | ganze Kette im Browser: Foto → Aufbereitung → Texterkennung → Auslesen | Playwright, vorher `npm run web:build` |
| `node ui.js`, `node flow.js` | Oberfläche (GiroCode, Ablegen, Steuer, Verwerfen-Schutz), Ablauf mit Dateiauswahl | wie oben |
| `node live.js <Kennungen>` | Gegenprobe an der Web-App bei Cloudflare | Playwright, Fotos in `foto/` |
| `node nativ.js` | Umschaltung der Texterkennung in einer nachgestellten App-Umgebung (Capacitor und Googles Texterkennung sind Attrappen, die eigene läuft echt): Wahl, Rückfall in beide Richtungen, Vergleichs-Knopf, Schalter | wie oben; ersetzt keinen Test auf dem Handy |
| `node start.js [bilder]` | Startseite zum Einrichten, „Alle Funktionen“, Dringend-Zeile, Leiste unten: Vorlage, jedes Widget in jeder Größe (mit und ohne Daten), Anpassen (Größe, Pfeile, Ziehen, Seiten), Suche, Karten, Update bei bisherigen Nutzern, sechs Designs hell/dunkel. Mit `bilder` entstehen Bildschirmfotos in `shots/` | wie oben |
| `node finger.js` | dasselbe mit echten Berührungen (Chrome-Protokoll): Tippen, lang drücken, Ziehen am Griff, Wischen zwischen Seiten, Scrollen | wie oben; ersetzt keinen Test auf dem Handy |

Regeln: Neue Belege kommen mit festem Soll in `docs.js` (neue Runde), **bevor** sie das erste Mal gelesen werden.
Das Ergebnis des ersten Versuchs wird festgehalten. Der Empfänger zählt nur, wenn er genau stimmt.
