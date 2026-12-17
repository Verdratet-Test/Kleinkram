# Paar-App – Version 1

Haushalt als Spiel zu zweit: Wer etwas erledigt, bekommt Punkte. Mit Punkten löst man kleine Gefallen beim anderen ein. Beide Handys sehen immer denselben Stand.

Umgesetzt ist **Version 1** aus dem Konzept: Aufgaben anlegen, Punkte verdienen und ausgeben, Punktestand für beide, Abgleich zwischen zwei Handys. Noch nicht drin: Beziehungs-Batterie, Danke-Knopf, Stimmungs-Knopf (Version 2) und alles Weitere.

## Was die App kann
- **Koppeln ohne Passwort und Mailadresse:** Einer legt das Paar an und bekommt einen 6-stelligen Code, auch als QR-Code und als Link zum Teilen. Der Code gilt 7 Tage und nur einmal.
- **Wiederherstellungs-Code** (16 Zeichen) für jeden zum Aufschreiben. Damit kommt man auf ein neues Handy; das alte wird dabei abgemeldet. Unter „Wir“ lässt sich ein neuer erzeugen.
- **Punkte:** Monatswertung mit Balken, Vormonats-Sieger in der ersten Woche („… plant das nächste Date“). Antippen = erledigt, mit „Rückgängig“. Aufgaben mit Spanne (z. B. Küche 5–10): beim Antippen den Wert wählen.
- **Einlösen:** Gefallen kosten Punkte vom eigenen Guthaben (nie ins Minus). Der andere sieht sie unter „Offen für dich“ und hakt sie ab.
- **Verlauf** der letzten zwei Monate und „Wer macht was“ im laufenden Monat. Eigene Einträge lassen sich einen Monat lang zurücknehmen, fremde nie. Niemand zieht dem anderen Punkte ab.
- **Aufgaben und Gefallen** legt das Paar selbst fest („Ändern“, „Neue Aufgabe“); Änderungen schreiben den Verlauf nicht um.
- **Ohne Netz:** Erledigtes wird auf dem Handy vorgemerkt und gesendet, sobald wieder Netz da ist. Einlösen braucht Netz.
- Installierbar als Web-App (Startbildschirm), hell und dunkel.

**Wertung:** Für den Monatssieg zählen die im Monat *verdienten* Punkte. Ausgeben senkt nur das Guthaben, nicht die Wertung. Sonst würde sich Sparen lohnen und Einlösen bestraft.

## Aufbau
| Datei | Inhalt |
|---|---|
| `src/worker.js` | Schnittstelle `/api/*` (Cloudflare Worker), liefert alle anderen Pfade aus `public/` |
| `migrations/0001_start.sql` | Datenbank (D1): `paare`, `mitglieder`, `geraete`, `aufgaben`, `buchungen` |
| `public/` | Die App: `index.html`, `app.js`, `app.css`, `sw.js` (Start ohne Netz), `manifest.webmanifest`, Symbole, `lib/qrcode.js` (qrcode-generator, MIT), `_headers` (Sicherheits-Kopfzeilen) |
| `test/api-test.mjs` | 45 Prüfungen der Schnittstelle mit zwei (und einem fremden) Handy |
| `test/ui-test.mjs` | Zwei Handys im Browser: koppeln, verdienen, einlösen, offline, wiederherstellen |
| `scripts/icons.mjs` | Erzeugt die PNG-Symbole aus `public/icon.svg` |

**Abgleich:** Jede Änderung zählt `paare.version` hoch. Die offene App fragt alle 4 Sekunden nur nach dieser Nummer und lädt den Stand nur bei einer Änderung neu.

**Sicherheit:** Jedes Handy hat einen eigenen langen Schlüssel. In der Datenbank liegen von Schlüsseln und Wiederherstellungs-Codes nur SHA-256-Werte. Jede Abfrage prüft, dass sie zum eigenen Paar gehört. Gefallen werden in einem einzigen Datenbank-Schritt auf Guthaben geprüft und gebucht.

## Lokal ausprobieren
```
cd paar-app
npm install
npm run dev          # Datenbank lokal anlegen und starten: http://localhost:8787
npm test             # Schnittstellen-Test
node test/ui-test.mjs   # Oberflächen-Test (braucht Playwright mit Chromium)
```
Zwei Handys simulieren: zwei Browser-Fenster, eines davon privat.

## Auf Cloudflare bringen (einmalig)
1. `npx wrangler login`
2. `npx wrangler d1 create paar-app` und die ausgegebene `database_id` in `wrangler.jsonc` eintragen.
3. `npm run deploy` (legt die Tabellen an und lädt die App hoch).

Die App läuft dann unter `https://paar-app.<dein-konto>.workers.dev`. Alternativ wie bei Kleinkram über **Workers & Pages → mit GitHub verbinden**: Stammverzeichnis `paar-app`, Build-Befehl `npm install && npx wrangler d1 migrations apply paar-app --remote`, Deploy-Befehl `npx wrangler deploy`.

**Kosten:** Für ein Paar reicht der kostenlose Tarif (Workers: 100.000 Anfragen am Tag; D1: 5 Mio. gelesene und 100.000 geschriebene Zeilen am Tag). Eine Stunde offene App pro Handy und Tag sind etwa 1.800 Anfragen. Die aktuellen Grenzen vor dem Start prüfen.

## Gut zu wissen
- **iPhone:** Erst „Zum Home-Bildschirm“ und dann in der App koppeln. Die Home-Bildschirm-App hat einen eigenen Speicher, getrennt von Safari. Wer in Safari gekoppelt hat, holt sich das Konto in der installierten App mit dem Wiederherstellungs-Code.
- **Benachrichtigungen bei geschlossener App** (Web-Push) fehlen noch. Was der andere tut, sieht man beim nächsten Öffnen.
- Neuer Kopplungs-Code: unter „Wir“, solange man allein ist.
