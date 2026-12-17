-- Version 1: Paar, zwei Mitglieder, Geräte, Aufgaben/Gefallen, Buchungen.
-- Zeiten sind Millisekunden seit 1970 (UTC).

CREATE TABLE paare (
  id            TEXT PRIMARY KEY,
  version       INTEGER NOT NULL DEFAULT 1,   -- steigt bei jeder Änderung; Handys fragen nur danach
  kopplung_code TEXT,                         -- 6 Zeichen, gilt nur bis der Partner da ist
  kopplung_bis  INTEGER,
  erstellt      INTEGER NOT NULL
);
CREATE UNIQUE INDEX paare_kopplung ON paare(kopplung_code) WHERE kopplung_code IS NOT NULL;

CREATE TABLE mitglieder (
  id           TEXT PRIMARY KEY,
  paar_id      TEXT NOT NULL REFERENCES paare(id),
  name         TEXT NOT NULL,
  rettung_hash TEXT NOT NULL UNIQUE,          -- SHA-256 des Wiederherstellungs-Codes
  erstellt     INTEGER NOT NULL
);
CREATE INDEX mitglieder_paar ON mitglieder(paar_id);

CREATE TABLE geraete (
  token_hash  TEXT PRIMARY KEY,               -- SHA-256 des Geräte-Schlüssels
  mitglied_id TEXT NOT NULL REFERENCES mitglieder(id),
  erstellt    INTEGER NOT NULL
);
CREATE INDEX geraete_mitglied ON geraete(mitglied_id);

-- Aufgaben (art = 'verdienen') und Gefallen (art = 'ausgeben')
CREATE TABLE aufgaben (
  id          TEXT PRIMARY KEY,
  paar_id     TEXT NOT NULL REFERENCES paare(id),
  art         TEXT NOT NULL CHECK (art IN ('verdienen', 'ausgeben')),
  titel       TEXT NOT NULL,
  symbol      TEXT NOT NULL DEFAULT '',
  punkte      INTEGER NOT NULL CHECK (punkte BETWEEN 1 AND 999),
  punkte_bis  INTEGER CHECK (punkte_bis IS NULL OR punkte_bis BETWEEN punkte AND 999),
  reihenfolge INTEGER NOT NULL DEFAULT 0,
  archiviert  INTEGER NOT NULL DEFAULT 0,
  erstellt    INTEGER NOT NULL
);
CREATE INDEX aufgaben_paar ON aufgaben(paar_id);

-- Jede erledigte Aufgabe und jeder eingelöste Gefallen.
-- punkte: positiv beim Verdienen, negativ beim Ausgeben. Titel und Symbol als Schnappschuss,
-- damit spätere Änderungen an der Aufgabe den Verlauf nicht umschreiben.
CREATE TABLE buchungen (
  id          TEXT PRIMARY KEY,
  paar_id     TEXT NOT NULL REFERENCES paare(id),
  mitglied_id TEXT NOT NULL REFERENCES mitglieder(id),
  aufgabe_id  TEXT,
  art         TEXT NOT NULL CHECK (art IN ('verdienen', 'ausgeben')),
  titel       TEXT NOT NULL,
  symbol      TEXT NOT NULL DEFAULT '',
  punkte      INTEGER NOT NULL,
  zeit        INTEGER NOT NULL,
  storniert   INTEGER NOT NULL DEFAULT 0,
  erledigt    INTEGER                        -- bei Gefallen: wann der Partner ihn erfüllt hat
);
CREATE INDEX buchungen_paar_zeit ON buchungen(paar_id, zeit);
CREATE INDEX buchungen_mitglied ON buchungen(mitglied_id, storniert, punkte);
