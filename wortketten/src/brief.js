'use strict';
/* Brief-Zusammenfassung: aus den Bedeutungsrahmen aller Sätze wird abgeleitet,
   was der Brief vom Leser will (Aufgaben, Fristen, Termin, Betrag, Zahlung, Antrag, Briefart).
   Grundsätze:
   – Nur Rahmen der obersten Ebene zählen als Auftrag. Was in einer Bedingung steht („Haben Sie bereits gezahlt, …“), ist kein Auftrag.
   – Ein Zeitraum („vom … bis …“) ist keine Frist (steht in zeitangabe, nicht in frist).
   – Fristen als Dauer („innerhalb eines Monats nach Bekanntgabe“) werden ab Briefdatum + 4 Tage (Zugang) gerechnet;
     fällt das Ende auf ein Wochenende oder einen bundesweiten Feiertag, gilt der nächste Werktag. */

const ZAHLEN = new Set(['zahlen', 'überweisen', 'begleichen', 'entrichten', 'erstatten', 'zurückzahlen', 'nachzahlen', 'einzahlen', 'ausgleichen', 'tilgen', 'leisten_zahlung', 'abbuchen']);
const AN_LESER = new Set(['zahlen', 'überweisen', 'erstatten', 'auszahlen', 'nachzahlen', 'gutschreiben', 'bewilligen', 'gewähren']);
const AUFTRAG = new Set(['pflicht', 'aufforderung']);
const RECHTSBEHELF = new Set(['widersprechen', 'einlegen', 'klagen', 'erheben', 'beschweren', 'anfechten']);
const BEWILLIGT = new Set(['bewilligen', 'gewähren', 'genehmigen', 'stattgeben']);
const BEWILLIGT_PASSIV = new Set(['verlängern', 'erteilen', 'zulassen', 'anerkennen', 'gestatten', 'erlauben']);
const EINREICHEN = new Set(['einreichen', 'vorlegen', 'nachreichen', 'mitteilen', 'nachweisen', 'ausfüllen', 'unterschreiben', 'senden', 'beibringen', 'mitwirken']);

const dText = d => `${String(d.getUTCDate()).padStart(2, '0')}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${d.getUTCFullYear()}`;
function dParse(s) {
  const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(String(s || ''));
  return m ? new Date(Date.UTC(+m[3], +m[2] - 1, +m[1])) : null;
}
function plus(d, zahl, einheit) {
  const e0 = String(einheit || '').toLowerCase();
  einheit = /^kalendertag/.test(e0) ? 'tag' : /^werktag/.test(e0) ? 'werktag' : /^arbeitstag/.test(e0) ? 'arbeitstag' : /^tag/.test(e0) ? 'tag'
    : /^woche/.test(e0) ? 'woche' : /^monat/.test(e0) ? 'monat' : /^jahr/.test(e0) ? 'jahr' : e0;
  const r = new Date(d.getTime());
  if (einheit === 'tag' || einheit === 'kalendertag') r.setUTCDate(r.getUTCDate() + zahl);
  else if (einheit === 'werktag' || einheit === 'arbeitstag') { let n = zahl; while (n > 0) { r.setUTCDate(r.getUTCDate() + 1); if (!freierTag(r)) n--; } }
  else if (einheit === 'woche') r.setUTCDate(r.getUTCDate() + 7 * zahl);
  else if (einheit === 'monat') { const t = r.getUTCDate(); r.setUTCDate(1); r.setUTCMonth(r.getUTCMonth() + zahl); const max = new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0)).getUTCDate(); r.setUTCDate(Math.min(t, max)); }
  else if (einheit === 'jahr') r.setUTCFullYear(r.getUTCFullYear() + zahl);
  else return null;
  return r;
}
/* Bundesweite gesetzliche Feiertage (Landesfeiertage hängen vom Bundesland ab und werden nicht verschoben) */
function ostersonntag(j) {
  const a = j % 19, b = Math.floor(j / 100), c = j % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const monat = Math.floor((h + l - 7 * m + 114) / 31), tag = ((h + l - 7 * m + 114) % 31) + 1;
  return Date.UTC(j, monat - 1, tag);
}
const FEIERTAGE = new Map();
function feiertag(d) {
  const j = d.getUTCFullYear();
  if (!FEIERTAGE.has(j)) {
    const o = ostersonntag(j), T = 86400000;
    FEIERTAGE.set(j, new Set([Date.UTC(j, 0, 1), o - 2 * T, o + T, Date.UTC(j, 4, 1), o + 39 * T, o + 50 * T, Date.UTC(j, 9, 3), Date.UTC(j, 11, 25), Date.UTC(j, 11, 26)]));
  }
  return FEIERTAGE.get(j).has(Date.UTC(j, d.getUTCMonth(), d.getUTCDate()));
}
const freierTag = d => d.getUTCDay() === 0 || d.getUTCDay() === 6 || feiertag(d);
/* Fristende an einem Samstag, Sonntag oder Feiertag: der nächste Werktag (§ 31 Abs. 3 VwVfG, § 108 Abs. 3 AO, § 193 BGB) */
const werktag = d => { const r = new Date(d.getTime()); while (freierTag(r)) r.setUTCDate(r.getUTCDate() + 1); return r; };

/** Frist eines Rahmens als Datum „TT.MM.JJJJ“ (Dauer wird ab Briefdatum gerechnet) */
function fristDatum(frist, briefdatum, ctx = {}) {
  if (!frist) return null;
  if (frist.bis && /\d{4}$/.test(frist.bis)) return frist.bis;
  /* „binnen 2 Wochen nach Rechtskraft“: rechtskräftig am Tag nach Ablauf der Einspruchs-/Widerspruchsfrist */
  if (frist.dauer && frist.ab === 'rechtskraft') {
    if (!ctx.rechtskraft) return null;
    const ende = plus(ctx.rechtskraft, Number(frist.dauer.zahl) || 1, frist.dauer.einheit);
    return ende ? dText(werktag(ende)) : null;
  }
  /* „zwei Wochen vor dem Termin“ */
  if (frist.vor && /termin/i.test(String(frist.bezug || '')) && ctx.termin && ctx.termin.datum) {
    const t = dParse(ctx.termin.datum);
    const e = frist.vor.einheit;
    if (!t || !['tag', 'woche', 'monat', 'werktag'].includes(String(e).toLowerCase().replace(/e?n$/, ''))) return null;
    const ende = plus(t, -(Number(frist.vor.zahl) || 1), e);
    return ende ? dText(ende) : null;
  }
  /* „bis zum Einschulungstag“: Datum des Termins */
  if (frist.bezug === 'termin' && !frist.vor && !frist.dauer) return ctx.termin && ctx.termin.datum ? ctx.termin.datum : null;
  if (frist.dauer && briefdatum) {
    const start = dParse(briefdatum);
    if (!start) return null;
    /* „in den nächsten 10 Tagen“, „innerhalb der kommenden zwei Wochen“ ohne Anlass: gerechnet ab dem Tag des Schreibens, nicht ab Zugang */
    const abSchreiben = !frist.ab && /\b(nächsten|kommenden)\b/i.test(String(frist.text || ''));
    const zugang = abSchreiben ? start : plus(start, 4, 'tag');
    const ende = plus(zugang, Number(frist.dauer.zahl) || 1, frist.dauer.einheit);
    return ende ? dText(werktag(ende)) : null;
  }
  return null;
}

const betragText = cent => {
  const e = Math.floor(Math.abs(cent) / 100), c = Math.abs(cent) % 100;
  return `${String(e).replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${String(c).padStart(2, '0')} EUR`;
};

function rolle(f, r) { const v = f.rollen && f.rollen[r]; return v ? (v.ref || v.kurz || v.lemma) : null; }
const handlung = f => String(f.handlung || f.verb || '').toLowerCase();
const verb = f => String(f.verb || '').toLowerCase();
const istZahlen = f => ZAHLEN.has(handlung(f)) || ZAHLEN.has(verb(f));

/* Anrede, auch nach OCR mit beschädigtem Anfang („r geehrter Herr Jung,“, „Sehr geehrte Frau …“) */
const ANREDE = /^\s*(?:(?:[^\s\p{Ll}]\s+)?Sehr geehrte|(?:\S{1,5}\s+)?geehrte[rn]?\s+(?:Herr|Frau|Damen|Eheleute|Familie)|Guten Tag|Liebe[rs]?\b|Hallo\b)/u;

/** Levenshtein-Abstand (kurze Wörter; für OCR-Fehler in Kopfangaben) */
function abstand(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/** Briefdatum: Zeile „Ort, TT.MM.JJJJ“ oder „Datum: TT.MM.JJJJ“ oder eine Zeile nur mit einem Datum */
function briefdatumAus(analyse, abschnitte0) {
  /* OCR trennt Datumsteile („29.09. 2027“): für die Suche zusammenziehen */
  const abschnitte = abschnitte0.map(a => (/\d\.\s\d/.test(String(a.text)) ? Object.assign(Object.create(Object.getPrototypeOf(a)), a, { text: String(a.text).replace(/\b(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4})\b/g, '$1.$2.$3') }) : a));
  /* Ausdrückliche Angabe („Datum: …“, verlesen auch „Datum; …“) vor „Ort, Datum“ vor einer Zeile nur mit einem Datum */
  const MUSTER = [/^(?:Datum|Briefdatum|Ausstellungsdatum|Bescheiddatum)\s*[:;]?\s*(\d{1,2}\.\d{1,2}\.\d{4})$/i,
    /^[A-ZÄÖÜ][\wäöüß .\-/]*,\s*(?:den\s+)?(\d{1,2}\.\d{1,2}\.\d{4})$/, /^(\d{1,2}\.\d{1,2}\.\d{4})$/];
  for (const re of MUSTER) for (const a of abschnitte) {
    if (a.art !== 'zeile' && a.art !== 'satz') continue;
    const m = re.exec(a.text.trim().replace(/^[|>»•]+\s*/, ''));
    if (m) return m[1].split('.').map((x, i) => i < 2 ? x.padStart(2, '0') : x).join('.');
  }
  /* eigene Zeile „Datun: 22.02.2029“ (Etikett bis auf ein Zeichen „Datum“, verlesen) – auch ohne Anrede im Brief */
  for (const a of abschnitte) {
    if (a.art !== 'zeile' && a.art !== 'satz') continue;
    const m = /^([A-ZÄÖÜ][a-zäöüß]{3,6})\s*[:;]\s*(\d{1,2}\.\d{1,2}\.\d{4})$/.exec(String(a.text).trim());
    if (m && abstand(m[1].toLowerCase(), 'datum') <= 1) return m[2].split('.').map((x, i) => i < 2 ? x.padStart(2, '0') : x).join('.');
  }
  /* „Datum: …“ mitten in einem Abschnitt (die Kopfzeile davor endete klein: „Stammumfang 168 cm“ + „Datum: 22.10.2026“);
     im Briefkopf auch ohne Doppelpunkt („Geschäftszeichen 78-225/26     Datum 11.12.2026“) */
  const ia = abschnitte.findIndex(a => ANREDE.test(String(a.text)));
  const kopf = ia > 0 ? abschnitte.slice(0, ia) : [];
  const norm = d => d.split('.').map((x, i) => i < 2 ? x.padStart(2, '0') : x).join('.');
  for (const a of abschnitte) {
    const m = /(?:^|\s)(?:Datum|Briefdatum)\s*[:;]\s*(\d{1,2}\.\d{1,2}\.\d{4})\b/.exec(a.text) || (kopf.includes(a) && /(?:^|\s)(?:Datum|Briefdatum)\s+(\d{1,2}\.\d{1,2}\.\d{4})\s*$/m.exec(a.text));
    if (m) return norm(m[1]);
  }
  /* Bezugszeile im Briefkopf, die mit dem Datum endet: „Az. 97-217/26  /  10.12.2026“, „Aktenzeichen 43-287/26      11.12.2026“ */
  for (const a of kopf) {
    const m = /^\s*(?:Az\.?|Aktenzeichen|Geschäftszeichen|Gz\.?|Unser Zeichen|Unsere Zeichen|Kassenzeichen|Vorgangsnummer|Zeichen)\b[^\n]*?\s(?:[\/|·–-]\s+)?(?<!\bvom\s)(\d{1,2}\.\d{1,2}\.\d{4})\s*$/im.exec(String(a.text));
    if (m) return norm(m[1]);
  }
  /* OCR: zweispaltiger Kopf, das Datum steht am Ende einer Anschriftzeile und sein Etikett ist verlesen
     („Herrn Max Muster   Darum: 13.08.2027“, „Dat 23.09.2027“). Nur ein Etikett, das „Datum“ bis auf zwei Zeichen gleicht. */
  for (const a of kopf) for (const z of String(a.text).split('\n')) {
    const m = /(?:^|\s)([A-ZÄÖÜ][\wäöüß]{1,5})\s*[:;]?\s+(\d{1,2}\.\d{1,2}\.\d{4})\s*$/.exec(z);
    if (m && m[1][0] === 'D' && abstand(m[1].toLowerCase(), 'datum') <= 2) return norm(m[2]);
  }
  /* Kopfzeile aus Spaltenetiketten mit „Datum“, die Werte stehen in der Zeile darunter
     („Sachbearbeiter  Telefon  Kunden-Nr.  Datum  Seite“ / „17268  11.11.2026  1“); dazwischen darf eine kurze Störzeile der OCR stehen */
  const roh = String(analyse && analyse.quelltext || abschnitte.map(a => a.text).join('\n')).split(/\r?\n/);
  const anredeZeile = roh.findIndex(z => ANREDE.test(z));
  const zeilen = anredeZeile > 0 ? roh.slice(0, anredeZeile) : roh;
  for (let i = 0; i < zeilen.length; i++) {
    const z = zeilen[i].trim(), w = z.split(/\s+/);
    if (!/\bDatum\b/.test(z) || /\d/.test(z) || w.length < 2 || w.length > 8 || w.some(x => /^[a-zäöüß]{3,}$/.test(x))) continue;
    for (let j = i + 1; j <= i + 2 && j < zeilen.length; j++) {
      const v = zeilen[j].trim(), d = v.match(/\b\d{1,2}\.\d{1,2}\.\d{4}\b/g) || [];
      if (d.length === 1 && v.split(/\s+/).length <= 6 && v.split(/\s+/).every(x => /^[\d.\/-]+$/.test(x))) return norm(d[0]);
      if (/\d/.test(v) || v.length > 12) break;
    }
  }
  /* „Musterhausen, den 13.11.2026“ am Ende einer Zeile, rechts neben anderem Text (Ankreuzfelder, zweispaltiger Kopf) */
  const WOCHENTAG = /^(Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonnabend|Sonntag)$/;
  for (const z of roh) {
    const m = /(?:^|\s)([A-ZÄÖÜ][\wäöüß.-]+(?:[ -][A-ZÄÖÜ][\wäöüß.-]+)?),\s*den\s+(\d{1,2}\.\d{1,2}\.\d{4})\s*$/.exec(z);
    if (m && !WOCHENTAG.test(m[1])) return norm(m[2]);
  }
  /* „Musterhausen, 28. Dezember 2006“, „Beispielstadt, den 3. März 2027“: Ort und Datum mit ausgeschriebenem Monat am Zeilenende */
  for (const z of zeilen) {
    const m = /(?:^|\s)([A-ZÄÖÜ][\wäöüß.-]+(?:[ -][A-ZÄÖÜ][\wäöüß.-]+)?),\s*(?:den\s+)?(\d{1,2})\.\s*([A-ZÄÖÜ][a-zä]+)\s+(\d{4})\s*$/.exec(z);
    const mo = m && MONATE.indexOf(m[3].toLowerCase().replace(/^jänner$/, 'januar')) + 1;
    if (m && mo > 0 && !WOCHENTAG.test(m[1])) return `${m[2].padStart(2, '0')}.${String(mo).padStart(2, '0')}.${m[4]}`;
  }
  /* „(3) Datum / Ende der HU : 02.04.2026, 08:46 Uhr“, „Datum:     08.04.2026   Kundennummer: …“: Etikett „Datum“ am Zeilenanfang, das erste Datum danach */
  for (const z0 of zeilen) {
    const z = z0.replace(/\|/g, ' ');
    const m = /^\s*(?:\(\d{1,2}\)\s*)?Datum\b[^:;\n\d]{0,30}[:;]\s*(\d{1,2}\.\d{1,2}\.\d{4})\b/.exec(z)
      /* zweispaltig zusammengelesen: „(3) Prüfort: … (3) Datum / Ende der HU 02.04.2026, 08:46 Uhr“ */
      || /\(\d{1,2}\)\s*Datum\b[^:;\n\d]{0,30}[:;]?\s*(\d{1,2}\.\d{1,2}\.\d{4})\b/.exec(z);
    if (m) return norm(m[1]);
  }
  return null;
}
const MONATE = ['januar', 'februar', 'märz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'];

/* Dauer „nach“ einem Ereignis, das nicht der Zugang des Briefs ist („binnen 14 Tagen nach Fristablauf“): kein Datum berechenbar */
const ANKER_BRIEF = /^(dem |der |des )?(Kenntnis|Bekanntgabe|Zugang|Zustellung|Erhalt|Eingang|Empfang|Eröffnung|Rechtskraft|Bestandskraft|Erlass|Datum|Ausstellung|Zugehen|diese[sm]? )/i;
function fremderAnker(f) {
  const fr = f && f.frist;
  if (!fr || !fr.dauer || fr.ab || fr.bis || !fr.text) return false;
  const t = String(f.text || ''), i = t.indexOf(fr.text);
  if (i < 0) return false;
  const m = /^\s*nach\s+(.{0,30})/.exec(t.slice(i + fr.text.length));
  return !!m && !ANKER_BRIEF.test(m[1]);
}

/** Steht im Rahmen „auf Ihren (Erst-/Weiterbewilligungs-)Antrag …“? */
function aufAntrag(f) {
  const texte = [].concat(Object.values(f.rollen || {}).map(r => r && r.text), (f.angaben || []).map(a => a.text), f.text);
  return texte.some(t => /(^|\s)(auf|aufgrund) (Ihren|Ihr|Ihres|den|des|Ihre|die) ([\wäöüß-]+ )?[\wäöüß-]*(antrag|antrags|anmeldung)\b/i.test(String(t || '')));
}

/* „verpflichtet zu erscheinen“, „verpflichtet auszusagen“: die eigentliche Handlung ist der zu-Infinitiv */
/* Bausteine einer Aufgabe für Folgemodule (z. B. die Übersetzung): Rollen ohne den Leser, Betrag, Termin, Bedingung, Sicherheit.
   Nur lesend abgeleitet – die Felder des Briefs hängen nicht davon ab. */
function kernVon(g, f) {
  const rolle = r => r && { text: r.text || null, lemma: r.lemma || null, typ: r.typ || [], ref: r.ref || null };
  const rollen = {};
  for (const [k, v] of Object.entries(g.rollen || {})) if (k !== 'agens' || (v && v.ref !== 'leser')) rollen[k] = rolle(v);
  const bed = f.bedingung || f.bedingung_neg || g.bedingung || null;
  return {
    verb: g.verb || null, negiert: !!(g.negiert || f.negiert), rollen,
    betrag: g.betrag != null ? betragText(g.betrag) : (f.betrag != null ? betragText(f.betrag) : null),
    termin: g.termin || f.termin || null,
    bedingung: bed ? { handlung: bed.handlung || bed.verb || null, negiert: !!bed.negiert, modal: bed.modal || null, text: bed.text || null,
      rollen: Object.fromEntries(Object.entries(bed.rollen || {}).map(([k, v]) => [k, rolle(v)])), umgekehrt: !!f.bedingung_neg } : null,
    sicherheit: f.sicherheit != null ? f.sicherheit : (g.sicherheit != null ? g.sicherheit : null),
    offen: f.offen || g.offen || null,
  };
}

/* „bitten um Überweisung / Zahlung / Mitteilung / Rücksendung …“: Handlung aus dem Nomen hinter „um“ (bis zum Satzende oder Komma) */
const UM_NOMEN = [[/^(überweisung|zahlung|bezahlung|begleichung|ausgleich|entrichtung|einzahlung|nachzahlung)$/, 'zahlen'],
  [/^(mitteilung|nachricht|rückmeldung|stellungnahme|auskunft)$/, 'mitteilen'], [/^(rücksendung|rückgabe)$/, 'zurücksenden'],
  [/^(vorlage|einreichung|zusendung|übersendung|übermittlung|nachreichung)$/, 'einreichen'], [/^(rückruf|anruf)$/, 'anrufen']];
function bitteUmHandlung(text) {
  const m = /\b(?:bitten?|bitte|ersuchen?|ersuche)\b[^.,;]*?\bum\s+((?:(?:die|eine|Ihre|baldige|umgehende|kurze|schriftliche)\s+)*[A-ZÄÖÜ][\wäöüß]*(?:\s+(?:und|sowie)\s+[A-ZÄÖÜ][\wäöüß]*)*)/.exec(String(text || ''));
  if (!m) return null;
  const nomen = m[1].split(/\s+/).filter(w => /^[A-ZÄÖÜ]/.test(w)).map(w => w.toLowerCase());
  /* mehrere Nomen („Überprüfung und Überweisung“): eine Zahlung geht vor */
  let erst = null;
  for (const n of nomen) for (const [re, hd] of UM_NOMEN) if (re.test(n)) { if (hd === 'zahlen') return hd; erst = erst || hd; }
  return erst;
}
function zuHandlung(h, f) {
  if (!['verpflichten', 'anhalten', 'gehalten'].includes(h) || f.inhalt) return h;
  const m = /\bzu ([a-zäöüß]+(?:en|ern|eln))\s*$|\b(ab|an|auf|aus|bei|ein|mit|nach|vor|zurück|weiter|teil|fest|dar|her|hin)zu([a-zäöüß]+(?:en|ern|eln))\s*$/.exec(String(f.text || ''));
  return m ? (m[1] || m[2] + m[3]) : h;
}

/* Voraussetzungen über Satzgrenzen hinweg:
   Regel „Sie müssen nur dann zahlen, wenn eine Freigabe vorliegt.“ + Feststellung „Eine Freigabe liegt nicht vor.“
   → aus dieser Regel folgt keine Pflicht (ergebnis „fehlt“).
   Bei einer hinreichenden Bedingung ohne „nur“ („Wenn eine Freigabe vorliegt, müssen Sie zahlen.“) macht eine
   festgestellte Voraussetzung die Aufgabe unbedingt (ergebnis „erfuellt“). Bei „nur … wenn“ beweist die
   Voraussetzung allein keine Pflicht (ergebnis „offen“). Widersprechen sich die Feststellungen, ist das Ergebnis „unklar“.
   Verglichen werden Rahmen, nicht Wortlaut: Sachverhaltsverb (vorliegen, bestehen, erteilen …) und Kopf des Gegenstands. */
const SACH_VERB = { vorliegen: 'da', liegen: 'da', bestehen: 'da', vorhanden: 'da', geben: 'da', existieren: 'da',
  erteilen: 'erteilt', ausstellen: 'erteilt', genehmigen: 'erteilt', bewilligen: 'erteilt', freigeben: 'erteilt', eingehen: 'eingegangen', einreichen: 'eingegangen', vorlegen: 'eingegangen' };
function pruefeVoraussetzungen(oben, satzText) {
  const erg = new Map();
  const gegenstand = fr => { const r = fr.rollen || {}; const x = r.thema || r.patiens || (fr.passiv ? null : r.agens); return x && x.lemma ? String(x.lemma).toLowerCase() : null; };
  const schluessel = fr => { const k = SACH_VERB[fr.verb] || SACH_VERB[fr.handlung]; const g = gegenstand(fr); return k && g ? k + '|' + g : null; };
  /* Feststellungen: unbedingte Aussagesätze über einen Sachverhalt */
  const fakten = new Map();
  for (const fr of oben) {
    if (fr.bedingung || fr.bedingung_neg || !['tatsache', 'ankuendigung'].includes(fr.modal)) continue;
    const st = String(satzText.get(fr) || fr.text || '').trim();
    if (/\?\s*$/.test(st)) continue;
    const k = schluessel(fr); if (!k) continue;
    if (!fakten.has(k)) fakten.set(k, []);
    fakten.get(k).push({ wert: !fr.negiert, text: st, spaet: /\b(inzwischen|mittlerweile|nunmehr)\b/i.test(st) });
  }
  for (const f of oben) {
    const c = f.bedingung || f.bedingung_neg; if (!c) continue;
    const k = schluessel(c); if (!k || !fakten.has(k)) continue;
    const fs = fakten.get(k), werte = new Set(fs.map(x => x.wert));
    const regel = String(satzText.get(f) || f.text || '').trim();
    if (werte.size > 1) { erg.set(f, { ergebnis: 'unklar', grund: 'widersprüchliche Angaben', regel, beleg: fs.map(x => x.text).join(' / ') }); continue; }
    const v = [...werte][0];
    /* gilt die Bedingung? „wenn eine Freigabe vorliegt“ (c positiv), „wenn keine Freigabe vorliegt“ (c verneint), „es sei denn, …“ (umgekehrt) */
    let gilt = c.negiert ? !v : v;
    if (f.bedingung_neg && !f.bedingung) gilt = !gilt;
    const nur = /\b(nur|ausschließlich|erst)\b/i.test(String(f.text || ''));
    const beleg = fs[0].text;
    if (!gilt) erg.set(f, { ergebnis: 'fehlt', grund: 'Voraussetzung fehlt', regel, beleg });
    else erg.set(f, nur ? { ergebnis: 'offen', grund: 'Voraussetzung erfüllt, aber nur notwendig', regel, beleg } : { ergebnis: 'erfuellt', grund: 'Voraussetzung erfüllt', regel, beleg });
  }
  /* „Sie müssen dennoch zahlen“: eine eigene unbedingte Pflicht derselben Handlung macht das Ergebnis unklar */
  for (const [f, r] of erg) {
    if (r.ergebnis !== 'fehlt') continue;
    const h = zuHandlung(f.handlung, f);
    const andere = oben.find(x => x !== f && !x.bedingung && !x.bedingung_neg && !x.negiert && zuHandlung(x.handlung, x) === h && x.modal === 'pflicht' && (x.rollen && x.rollen.agens && x.rollen.agens.ref === 'leser' || /\b(dennoch|trotzdem|gleichwohl|unabhängig davon)\b/i.test(x.text || '')));
    if (andere) Object.assign(r, { ergebnis: 'unklar', grund: 'weitere Pflicht im Brief', beleg: r.beleg + ' / ' + String(satzText.get(andere) || andere.text).trim() });
  }
  return erg;
}

/* wie in tabelle.js: Bezeichnungen eines Endbetrags */
const ENDBETRAG = /(gesamt|summe|insgesamt|verbleibend|endbetrag|auszahlungsbetrag|zahlbetrag|zahlbar|zu zahlen|restbetrag|offener betrag|noch offen|abschlusszahlung|forderung gesamt|saldo)/i;

const s2c = x => Math.round(Number(String(x).replace(/\./g, '').replace(',', '.')) * 100);

/** Zusammenfassung eines analysierten Briefs */
function fasseZusammen(analyse, eng) {
  const abschnitte = analyse.abschnitte;
  const briefdatum = briefdatumAus(analyse, abschnitte);
  const oben = [];
  const satzAbschnitt = new Map();
  const satzText = new Map();   // Rahmen → voller Text seines Abschnitts (mit Klammern)
  const auflage = new Set();    // Rahmen unter „Auflagen/Nebenbestimmungen:“ – gelten nur, wenn die Erlaubnis genutzt wird
  for (const a of abschnitte) {
    const einl = a.punktZu != null ? abschnitte.find(x => x.nr === a.punktZu) : null;
    /* auch inline: „Auflagen: Die Verkehrszeichen sind … aufzustellen“ */
    const istAuflage = (einl && /auflage|nebenbestimmung/i.test(einl.text)) || /^(auflagen?|nebenbestimmungen?)$/i.test(String(a.ueberschrift || '').trim()) || /^\s*(Auflagen?|Nebenbestimmungen?)\s*:/i.test(String(a.text));
    for (const f of a.rahmen) {
      oben.push(f); for (const x of f.alternative || []) oben.push(x);
      satzText.set(f, a.text); satzAbschnitt.set(f, abschnitte.indexOf(a));
      if (istAuflage) auflage.add(f);
    }
  }
  const BEZAHLT = /(bereits|schon|vor Ort|in bar|bar|sofort|direkt)\b[^.;]{0,30}?(beglichen|bezahlt|gezahlt|entrichtet|vereinnahmt|erhoben)/i;

  const voraus = pruefeVoraussetzungen(oben, satzText);
  const aufgaben = [], fristen = [], weitere = [], betraege = [];
  let zusendung = false;   // Antrag „bewilligt“ nur, weil das Beantragte zugesandt wird
  let termin = null, zahlung = null, antrag = null, gebuehr = false, gebuehrInfo = null;
  const enden0 = [];   // Ablaufdaten, die schon beim Sammeln der Aufgaben auffallen

  const rbDaten = [];
  /* Rechtsbehelfsfristen (Widerspruch, Einspruch, Klage) – auch wenn sie in einer Bedingung stehen */
  const rb = f => {
    if (!f || typeof f !== 'object') return;
    /* „Gegen den Beschluss findet binnen eines Monats … die Beschwerde … statt“: der Rechtsbehelf steht als Rolle im Satz */
    const rbRolle = ['agens', 'thema'].some(r => f.rollen && f.rollen[r] && /^(widerspruch|einspruch|beschwerde|klage|rechtsbehelf|rechtsmittel|berufung|revision)$/i.test(String(f.rollen[r].lemma || '')));
    if ((RECHTSBEHELF.has(handlung(f)) || RECHTSBEHELF.has(verb(f)) || (rbRolle && ['stattfinden', 'zulässig', 'sein', 'geben', 'bestehen', 'zustehen'].includes(handlung(f)))) && f.frist) { const fd = fristDatum(f.frist, briefdatum); if (fd) { weitere.push(fd); rbDaten.push(dParse(fd)); } }
    for (const k of ['bedingung', 'bedingung_neg', 'folge_sonst', 'inhalt', 'grund', 'zweck', 'bezug']) rb(f[k]);
    for (const x of f.alternative || []) rb(x);
    for (const w of f.weitere || []) rb(w.rahmen);
  };
  for (const f of oben) rb(f);
  /* Rechtskraft tritt mit Ablauf der spätesten Rechtsbehelfsfrist ein. Eine Frist „binnen 2 Wochen nach Rechtskraft“
     beginnt am Folgetag und endet am gleichen Wochentag zwei Wochen später (§ 187 Abs. 1, § 188 Abs. 2 BGB): Fristende + 2 Wochen. */
  const ctx = {};
  if (rbDaten.length) ctx.rechtskraft = new Date(Math.max(...rbDaten.map(d => d.getTime())));
  const bd0 = dParse(briefdatum);
  const kuenftig = t => t && t.datum && (!bd0 || !dParse(t.datum) || dParse(t.datum) >= bd0);
  /* Termin vorab (für Fristen „… vor dem Termin“) */
  ctx.termin = (oben.find(f => kuenftig(f.termin) && f.termin.uhrzeit) || {}).termin || null;
  /* Lastschrift: „wird … von Ihrem Konto abgebucht/eingezogen“ – gezahlt wird, aber ohne eigenes Zutun */
  let abbuchung = null;
  for (const f of oben) {
    if (['abbuchen', 'einziehen'].includes(handlung(f)) && (f.passiv || rolle(f, 'agens') === 'absender') && !f.negiert && !f.bedingung && ['tatsache', 'ankuendigung'].includes(f.modal)) {
      abbuchung = { datum: (f.zeitangabe && f.zeitangabe.datum) || (f.termin && f.termin.datum) || null, betrag: f.betrag != null ? betragText(f.betrag) : null };
      /* „Der Betrag ist am 01.04.2026 fällig. … ziehen wir 148,20 EUR an diesem Tag … ein“: das Datum steht im Satz davor */
      if (!abbuchung.datum && /\ban (diesem|dem genannten|dem Fälligkeits)[\wäöüß]* ?Tag|\bzum Fälligkeitstermin\b/i.test(satzText.get(f) || f.text || '')) {
        const m = /\b(\d{2}\.\d{2}\.\d{4})\s+fällig\b|\bfällig\s+(?:am|zum)\s+(\d{2}\.\d{2}\.\d{4})/i.exec(abschnitte.map(a => a.text).join('\n'));
        if (m) abbuchung.datum = m[1] || m[2];
      }
      break;
    }
  }
  for (const f of oben) {
    const h = handlung(f);
    const agens = rolle(f, 'agens');
    /* „Bitte denken Sie daran, … spätestens bis … vorzulegen“: die Frist steht im Inhalt */
    let fd = fremderAnker(f) ? null : fristDatum(f.frist || (f.inhalt && f.inhalt.frist), briefdatum, ctx);
    /* „Er ist befristet gültig bis zum 02.09.2027. Innerhalb dieser Frist müssen Sie …“: die Frist ist das zuletzt davor genannte Enddatum */
    if (!fd && /\b(innerhalb|binnen|vor Ablauf|bis zum Ablauf) (dieser|der genannten|der vorgenannten|der o\.\s?g\.) Frist\b|\bbis dahin\b/i.test(f.text || '')) {
      const ai = satzAbschnitt.get(f);
      for (const a of [abschnitte[ai], abschnitte[ai - 1]]) {
        if (!a || a.art === 'tabelle') continue;
        const st0 = String(a.text || ''), i = a === abschnitte[ai] ? st0.indexOf(String(f.text || '').slice(0, 30)) : st0.length;
        const vorher = [...(i > 0 ? st0.slice(0, i) : '').matchAll(/\bbis (?:zum |spätestens )?(\d{2}\.\d{2}\.\d{4})/g)].pop();
        if (vorher) { fd = vorher[1]; break; }
      }
    }
    /* „bitten wir um Mitteilung bis spätestens 23.07.2027“: die Bitte des Absenders mit Frist ist ein Auftrag an den Leser */
    const bitteMitFrist = ['bitten', 'ersuchen'].includes(h) && agens === 'absender' && !f.negiert && !!fd;
    /* „Ich bitte um Überweisung auf oben angegebenes Konto“, „Wir bitten um Überprüfung und Überweisung des fälligen Betrages bis …“:
       die erbetene Handlung steht als Nomen hinter „um“ – auch ohne Frist ein Auftrag an den Leser */
    const umNomen = ['bitten', 'ersuchen'].includes(h) && (agens === 'absender' || !agens) && !f.negiert ? bitteUmHandlung(satzText.get(f) || f.text) : null;
    /* „ordne ich hiermit an, bis spätestens zum 29.10.2027 ein … Gutachten … vorzulegen“: der Inhalt der Anordnung ist ein Auftrag an den Leser */
    const anordnung = ['anordnen', 'verlangen', 'auffordern', 'verpflichten'].includes(h) && agens === 'absender' && f.inhalt && !f.negiert && !f.bedingung && !f.bedingung_neg
      && ['tatsache', 'ankuendigung'].includes(f.modal) && rolle(f.inhalt, 'agens') !== 'leser' ? true : false;
    /* „Für die Neuerteilung muss ein gesondertes Verwaltungsverfahren durchgeführt werden“: ein Verfahren führt die Behörde durch, nicht der Leser */
    const behoerdenVerfahren = f.passiv && /verfahren$/i.test(String(rolle(f, 'thema') || ''));
    const auftragAnLeser = anordnung || bitteMitFrist || !!umNomen || (AUFTRAG.has(f.modal) && (agens === 'leser' || f.modal === 'aufforderung' || (!agens && f.passiv && f.modal === 'pflicht' && !behoerdenVerfahren)));
    /* Widerspruch/Einspruch/Klage ist ein Recht, kein Auftrag („Der Widerspruch ist … einzulegen“) */
    if (auftragAnLeser && !RECHTSBEHELF.has(h) && !RECHTSBEHELF.has(verb(f))) {
      const fr0 = f.frist || (f.inhalt && f.inhalt.frist);
      /* „Bei Verlust …“, „Im Falle …“ am Satzanfang ist eine Bedingung; Auflagen einer Genehmigung ebenso */
      /* „In diesen Fällen müssen Sie …“, „In diesem Fall …“: Rückverweis auf eine vorher genannte Bedingung */
      const beiFall = /^(Bei|Im Falle?|Für den Fall|Sofern|Soweit|Falls|In (?:diesen|solchen) Fällen|In (?:diesem|einem solchen|solchem) Fall?e?)\b/.test(String(f.text || '').trim()) || auflage.has(f);
      const vs = voraus.get(f);
      const auf = Object.assign({ handlung: anordnung ? handlung(f.inhalt) : umNomen || zuHandlung(h, f), modal: anordnung || umNomen ? 'aufforderung' : f.modal, frist: fd, text: f.text },
        (f.bedingung || f.bedingung_neg || beiFall) && !(vs && vs.ergebnis === 'erfuellt') ? { bedingt: true } : {},
        fr0 && fr0.bezug === 'termin' && !fr0.vor ? { bis_termin: true } : {},
        vs ? { voraussetzung: vs } : {}, vs && vs.ergebnis === 'fehlt' ? { entfaellt: true } : {});
      auf.kern = kernVon(anordnung && f.inhalt ? f.inhalt : f, f);
      const entfaellt = !!auf.entfaellt;
      /* Datum in einer Klammer des Satzes: „(gültig bis 14.10.2027)“ – die Aufgabe ist bis zum Ablauf eines Dokuments möglich, keine dringende Frist;
         „(erster Nachweis fällig bis 31.03.2027)“ – die Frist der Aufgabe */
      const kl = String(satzText.get(f) || '').match(/\(([^()]*)\)/g) || [];
      for (const k of kl) {
        const g = /gültig bis (?:zum )?(\d{2}\.\d{2}\.\d{4})/i.exec(k);
        const fa = /\b(?:fällig|spätestens|einzureichen|vorzulegen|vorzunehmen|Nachweis|nachzuweisen)\s+(?:bis\s+)?(?:zum\s+)?(?:spätestens\s+)?(\d{2}\.\d{2}\.\d{4})/i.exec(k);
        if (g && (!fr0 || !fr0.bis)) { auf.frist = g[1]; auf.gueltig = true; enden0.push(g[1]); }
        else if (fa && !fd) auf.frist = fa[1];
      }
      /* wiederkehrende Pflicht („einmal halbjährlich einen Beratungsbesuch abzurufen“): ihre erste Fälligkeit ist ein weiteres Datum, keine Handlungsfrist */
      if (/\b(halbjährlich|vierteljährlich|jährlich|monatlich|wöchentlich|regelmäßig)\b/i.test(f.text || '')) auf.wiederkehrend = true;
      aufgaben.push(auf);
      if (fd) fristen.push(fd);
      if ((istZahlen(f) || ZAHLEN.has(umNomen)) && !f.negiert && !entfaellt) zahlung = 'ja';
      /* „bringen Sie … eine EC-Karte zur Begleichung der Bearbeitungsgebühr … mit“: gezahlt wird vor Ort */
      if (!f.negiert && /\bzur (Begleichung|Bezahlung|Zahlung|Entrichtung) (der|des|einer|eines|Ihrer|Ihres) [\wäöüß-]*(gebühr|gebühren|kosten|entgelt|entgelts|beitrag|beitrags|betrag|betrags)\b/i.test(satzText.get(f) || f.text || '')) zahlung = 'ja';
      if (kuenftig(f.termin) && !entfaellt) termin = termin || f.termin;
    } else if (f.modal === 'moeglichkeit' || f.modal === 'erlaubnis') {
      if (fd) weitere.push(fd);
    }
    /* keine Zahlungspflicht: „müssen Sie nichts zahlen“, „bitte nicht erneut überweisen“ */
    if (istZahlen(f) && (f.modal === 'keine_pflicht' || f.modal === 'verbot') && zahlung !== 'ja') zahlung = 'nein';
    /* Geld fließt zum Leser */
    /* bewilligt/gewährt wird nur Geld, wenn ein Betrag oder eine Geldleistung genannt ist (eine bewilligte Halteverbotszone ist kein Geld) */
    const geldThema = f.betrag != null || Object.values(f.rollen || {}).some(r => r && /(geld|leistung|zuschuss|förderung|beihilfe|rente|betrag|zahlung|erstattung|unterhalt|vorschuss|grundsicherung)/i.test(String(r.lemma || '')));
    if (AN_LESER.has(h) && (!['bewilligen', 'gewähren'].includes(h) || geldThema) && agens !== 'leser' && (rolle(f, 'empfaenger') === 'leser') && f.modal !== 'pflicht' && zahlung !== 'ja') zahlung = 'nein';
    /* „wird … auf das von Ihnen angegebene Konto überwiesen“: die Behörde zahlt (Passiv, Ziel ist ein Konto, keine Aufforderung) */
    if (['überweisen', 'auszahlen', 'erstatten', 'gutschreiben'].includes(h) && f.passiv && agens !== 'leser' && ['tatsache', 'ankuendigung'].includes(f.modal) && !f.negiert && f.rollen && f.rollen.ziel && zahlung !== 'ja') zahlung = 'nein';
    /* Gebühr, die dem Leser auferlegt wird: „Die Gebühr beträgt 13,00 EUR“, „wird eine Verwaltungsgebühr … erhoben“ */
    const st = satzText.get(f) || '';
    const EUR = /([\d.]+,\d\d)\s*(?:EUR|€|Euro)/g;
    const eurIm = x => [...String(x).matchAll(EUR)].map(m => Math.round(Number(m[1].replace(/\./g, '').replace(',', '.')) * 100));
    if (['betragen', 'erheben_geld', 'erheben', 'festsetzen', 'anfallen'].includes(h) && (f.betrag != null || eurIm(st).length) && !f.negiert && ['tatsache', 'ankuendigung'].includes(f.modal) && !f.bedingung
        && (Object.values(f.rollen || {}).some(r => r && /(gebühr|kosten|auslagen|beitrag)$/i.test(String(r.lemma || ''))) || /(gebühr|kosten|auslagen)\w* (in Höhe )?von/i.test(f.text || ''))
        && !BEZAHLT.test(f.text || '') && !BEZAHLT.test(st)
        /* „(gesonderte Zahlungsaufforderung)“, „Rechnung folgt“: in diesem Brief wird nicht zur Zahlung aufgefordert */
        && !/gesondert\w* (Zahlungsaufforderung|Rechnung|Kostenrechnung|Bescheid)|Rechnung folgt|wird gesondert (erhoben|in Rechnung gestellt|angefordert)/i.test(st)) {
      gebuehr = true;
      /* Betrag: „(gesamt 21,40 EUR)“ oder „(16,80 EUR zzgl. MwSt. = 19,99 EUR)“ – die Summe; sonst der Betrag des Satzes */
      const g = /\b(?:gesamt|insgesamt|zusammen)\s*:?\s*([\d.]+,\d\d)\s*(?:EUR|€|Euro)/i.exec(st) || /=\s*([\d.]+,\d\d)\s*(?:EUR|€|Euro)/.exec(st);
      const cent = g ? Math.round(Number(g[1].replace(/\./g, '').replace(',', '.')) * 100) : f.betrag != null ? f.betrag : eurIm(st).pop();
      if (!gebuehrInfo) gebuehrInfo = { cent };
      /* „(zahlbar binnen vier Wochen an die Stadtkasse)“ */
      let fz = fd;
      const zb = /zahlbar (?:binnen|innerhalb)(?: von)? (\w+) (Tag|Tagen|Woche|Wochen|Monat|Monaten)\b/i.exec(st);
      const ZW = { ein: 1, einem: 1, einer: 1, eines: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, zwölf: 12, vierzehn: 14, dreißig: 30 };
      if (!fz && zb) { const n = Number(zb[1]) || ZW[zb[1].toLowerCase()]; if (n) fz = fristDatum({ dauer: { zahl: n, einheit: zb[2] } }, briefdatum, ctx); }
      if (fz && !aufgaben.some(a => a.frist === fz)) { aufgaben.push({ handlung: 'zahlen', modal: 'gebuehr', frist: fz, text: f.text }); fristen.push(fz); }
    }
    /* Antrag: „wird Ihnen … bewilligt“, „wird Ihre Aufenthaltserlaubnis … verlängert“ */
    const positiv = !f.negiert && ['tatsache', 'ankuendigung'].includes(f.modal) && !f.bedingung && !f.bedingung_neg;
    /* die Lesart kann eine Unterbedeutung tragen („anerkennen_vaterschaft“); maßgeblich ist das Verb */
    if (positiv && (BEWILLIGT.has(h) || ((BEWILLIGT_PASSIV.has(h) || BEWILLIGT_PASSIV.has(verb(f))) && f.passiv))) antrag = antrag || 'ja';
    /* „auf Ihren Antrag vom … wird … festgesetzt“: eine Entscheidung auf Antrag, die nichts ablehnt */
    /* Verfahrensschritte („wurde … geprüft“, „ist eingegangen“) sind noch keine Entscheidung */
    const VERFAHREN = ['prüfen', 'überprüfen', 'bearbeiten', 'eingehen', 'begutachten', 'weiterleiten', 'erfassen', 'registrieren'];
    if (positiv && f.passiv && !['ablehnen', 'zurückweisen', 'versagen', 'entziehen', 'aufheben_ungueltig', ...VERFAHREN].includes(h) && aufAntrag(f)) antrag = antrag || 'ja';
    /* „auf Ihren Antrag … erhalten Sie anliegend das beantragte Führungszeugnis“: der Leser bekommt, was er beantragt hat */
    /* „auf Ihren Antrag … wird dem Verein … gestattet, … Getränke abzugeben“: die Erlaubnis selbst ist die Bewilligung */
    if (!f.negiert && !f.bedingung && !f.bedingung_neg && f.modal === 'erlaubnis' && agens !== 'absender' && (aufAntrag(f) || aufAntrag({ text: satzText.get(f) }))
      && /\b(gestattet|erlaubt|genehmigt)\b/i.test(satzText.get(f) || '')) antrag = antrag || 'ja';
    /* „auf Ihre Online-Bestellung … übersenden wir Ihnen anliegend die beantragten Urkunden“: der Leser bekommt, was er beantragt hat */
    if (positiv && ['senden', 'übersenden', 'zusenden', 'übermitteln', 'aushändigen'].includes(h) && agens !== 'leser' && rolle(f, 'empfaenger') === 'leser'
      && (aufAntrag(f) || /\bbeantragte[nrs]?\b|\b(auf|aufgrund) Ihre[rs]? [\wäöüß-]*bestellung\b/i.test(f.text || ''))) { if (!antrag) zusendung = true; antrag = antrag || 'ja'; }
    if (positiv && h === 'erhalten' && (aufAntrag(f) || /\bbeantragte[nrs]?\b/i.test(f.text || ''))) { if (!antrag && /\bbeantragte[nrs]?\b/i.test(f.text || '')) zusendung = true; antrag = antrag || 'ja'; }
    /* „Legen Sie … nicht vor, darf die Behörde … schließen und Ihren Antrag … ablehnen“: die Bedingung gilt für den ganzen Satz */
    const satzBedingt = oben.some(x => satzText.get(x) === satzText.get(f) && (x.bedingung || x.bedingung_neg));
    /* „Ihren Antrag … müssen wir … leider ablehnen“: die Behörde lehnt ab (das „müssen“ ist ihre Begründung, keine Pflicht des Lesers) */
    if (h === 'ablehnen' && !f.negiert && (['tatsache', 'ankuendigung'].includes(f.modal) || (f.modal === 'pflicht' && agens === 'absender')) && !satzBedingt) antrag = 'nein';
    /* „Eine Genehmigung wurde bisher (noch) nicht erteilt“: noch keine Entscheidung, keine Ablehnung */
    if (h === 'bewilligen' && (f.negiert || f.modal === 'unmoeglich') && !/\b(bisher|bislang|noch|derzeit|zurzeit|vorerst|ebenfalls)\b/i.test(f.text || '')) antrag = 'nein';
    if (!termin && kuenftig(f.termin) && f.termin.uhrzeit && ['aufforderung', 'pflicht', 'ankuendigung'].includes(f.modal)) termin = f.termin;
  }
  /* Termin, der nur als Tatsache genannt ist („Für Sie wurde folgender Termin reserviert: …“): Datum mit Uhrzeit nach dem Briefdatum */
  if (!termin) {
    const bd = dParse(briefdatum);
    /* „Sie fuhren am 29.05.2010 gegen 05:45 Uhr …“: ein Zeitpunkt in einem Satz der Vergangenheit ist der Sachverhalt, kein Termin */
    const t = oben.filter(f => !(f.zeit === 'vergangenheit' && rolle(f, 'agens') === 'leser')).map(f => f.termin).find(x => x && x.datum && x.uhrzeit && (!bd || (dParse(x.datum) || 0) > bd));
    if (t) termin = t;
  }
  /* Ladung/Einladung, deren Termin in einer eigenen Zeile steht („… die stattfindet am:“ / „Donnerstag, den 17.12.2026 um 09:30 Uhr …“)
     oder im Kopf („Sitzungstag: 17.12.2026, 09:30 Uhr“): erstes künftiges Datum mit Uhrzeit */
  if (!termin) {
    const bd = dParse(briefdatum);
    const ladung = oben.some(f => ['laden', 'einladen', 'erscheinen', 'stattfinden', 'vorsprechen', 'vorladen'].includes(handlung(f)))
      || abschnitte.some(a => /^\s*Betr(eff|\.)?\s*:.*(ladung|termin)/i.test(a.text))
      /* „Der dafür maßgebliche Termin ist der 15.01.2027 um 08:15 Uhr“ */
      || abschnitte.some(a => /\bTermin\s+(?:ist|lautet)\s+(?:der|am)\s+\d{1,2}\.\d{1,2}\.\d{4}\s*,?\s*um\s+\d/i.test(String(a.text)))
      /* Kopfzeile eines Termins: „Prüfungsbeginn: Dienstag, den 27.03.2029 um 09:30 Uhr“, „Termin zur Vorsprache und Abholung: 04.11.2027 um 10:15 Uhr“ */
      || abschnitte.some(a => /^\s*(?:Termin|Prüfungsbeginn|Beginn|Vorsprache|Treffpunkt|Uhrzeit|Abholtermin|Gesprächstermin|Vorsprachetermin)\b[\wäöüß ]{0,40}:\s*(?:[A-ZÄÖÜ][a-zäöüß]+,\s*(?:den\s+)?)?\d{1,2}\.\d{1,2}\.\d{4}\s*,?\s*(?:um\s+)?\d{1,2}[:.]\d{2}/.test(String(a.ueberschrift && !String(a.text).startsWith(a.ueberschrift) ? a.ueberschrift + ': ' + a.text : a.text)));
    /* ohne Ladung nur ein Zeitpunkt, der kein Fristende ist („bis 06.03.2026, 15:00 Uhr“) – Wahltag, Genehmigungszeitraum */
    for (const a of abschnitte) {
      if (a.art === 'tabelle') continue;
      const re = ladung ? /(\d{1,2})\.(\d{1,2})\.(\d{4})\s*,?\s*(?:um|ab)?\s*(\d{1,2})[:.](\d{2})\s*Uhr/
        : /(?<!bis\s(?:zum\s)?|spätestens\s(?:am\s)?)(\d{1,2})\.(\d{1,2})\.(\d{4}),?\s*(?:in der Zeit\s+)?(?:von|um|ab)?\s*(\d{1,2})[:.](\d{2})\s*(?:Uhr)?\s*(?:[–-]|bis)\s*\d{1,2}[:.]\d{2}/;
      const m = re.exec(a.text);
      if (!m) continue;
      const datum = `${m[1].padStart(2, '0')}.${m[2].padStart(2, '0')}.${m[3]}`;
      if (bd && dParse(datum) <= bd) continue;
      termin = { datum, uhrzeit: `${m[4].padStart(2, '0')}:${m[5]}` };
      break;
    }
  }
  /* Abgesagter oder verlegter Termin („Der für den 17.03.2026 vorgesehene Termin entfällt“, „wird hiermit abgesagt“):
     gilt ein Ersatztermin („Als Ersatztermin ist nunmehr der 31.03.2026 um 08:45 Uhr vorgesehen“), dann dieser, sonst keiner */
  if (termin && termin.datum) {
    const ABSAGE = /\b(entfällt|entfallen|abgesagt|aufgehoben|storniert)\b|\bfällt\b[^.]{0,30}\baus\b|findet\b[^.]{0,40}\bnicht statt/i;
    const ERSATZ = /\b(Ersatztermin|neue[rn]? Termin|nunmehr|stattdessen|verlegt auf|verschoben auf)\b/i;
    const saetze = abschnitte.filter(a => a.art !== 'tabelle').map(a => String(a.text));
    if (saetze.some(t => t.includes(termin.datum) && ABSAGE.test(t) && !ERSATZ.test(t))) {
      let neu = null;
      for (const t of saetze) {
        if (!ERSATZ.test(t)) continue;
        const m = /(\d{1,2})\.(\d{1,2})\.(\d{4})\s*,?\s*(?:um|ab)?\s*(\d{1,2})[:.](\d{2})\s*Uhr/.exec(t);
        if (m) { neu = { datum: `${m[1].padStart(2, '0')}.${m[2].padStart(2, '0')}.${m[3]}`, uhrzeit: `${m[4].padStart(2, '0')}:${m[5]}` }; break; }
      }
      termin = neu;
    }
  }
  /* Beträge: zuerst der einer Zahlungsaufgabe, dann alle anderen in Textreihenfolge */
  const alle = [];
  const sammle = f => { if (!f) return; if (f.betrag != null) alle.push({ cent: f.betrag, f }); for (const k of ['bedingung', 'bedingung_neg', 'folge_sonst', 'inhalt', 'grund', 'zweck']) sammle(f[k]); for (const x of f.alternative || []) sammle(x); };
  for (const f of oben) sammle(f);
  const zahlBetrag = alle.find(x => istZahlen(x.f) && AUFTRAG.has(x.f.modal));
  /* „Gesamtbetrag von 3.420,00 EUR (zuzüglich Säumniszuschläge von 34,00 EUR, gesamt 3.454,00 EUR)“: zu zahlen ist die Summe mit Zuschlägen */
  if (zahlBetrag) {
    const st = satzText.get(zahlBetrag.f) || '';
    /* „10,00 EUR je Kalendertag (… bei 21 Tagen somit 210,00 EUR)“: zu zahlen ist die Summe, nicht der Satz je Einheit */
    const g = /(?:zuzüglich|zzgl\.|zuz\.|einschließlich|inkl\.)[^()]{0,160}?\b(?:gesamt|insgesamt|zusammen)\s*:?\s*([\d.]+,\d\d)\s*(?:EUR|€|Euro)/i.exec(st)
      || /[\d.]+,\d\d\s*(?:EUR|€|Euro)\s+(?:je|pro)\s+[\wäöüß]+[^.]{0,160}?\b(?:somit|insgesamt|gesamt|zusammen|also)\s+([\d.]+,\d\d)\s*(?:EUR|€|Euro)/i.exec(st);
    const c = g ? Math.round(Number(g[1].replace(/\./g, '').replace(',', '.')) * 100) : null;
    betraege.push(betragText(c && c > zahlBetrag.cent ? c : zahlBetrag.cent));
  }
  else if (gebuehrInfo && gebuehrInfo.cent != null) betraege.push(betragText(gebuehrInfo.cent));
  /* „Den Restbetrag von 160,80 EUR überweisen wir Ihnen bis zum 13.01.2027“: zahlt die Behörde aus, ist das der Betrag des Briefs */
  else {
    const aus = alle.find(x => ['überweisen', 'auszahlen', 'erstatten', 'gutschreiben'].includes(handlung(x.f)) && !x.f.negiert && !x.f.bedingung && !x.f.bedingung_neg
      && rolle(x.f, 'agens') === 'absender' && rolle(x.f, 'empfaenger') === 'leser' && ['tatsache', 'ankuendigung'].includes(x.f.modal));
    if (aus) betraege.push(betragText(aus.cent));
  }
  /* Schwellen („ab einem Sachwert von 150,00 EUR“, „über einem Betrag von …“) sind kein Betrag des Briefs */
  const schwellen = new Set();
  for (const a of abschnitte) for (const m of String(a.text).matchAll(/\b(?:ab|über|unter|oberhalb|unterhalb)\s+(?:einem|einer)\s+[\wäöüß-]*(?:wert|betrag|summe|grenze)\s+von\s+([\d.]+,\d\d)\s*(?:EUR|€)/gi))
    schwellen.add(Math.round(Number(m[1].replace(/\./g, '').replace(',', '.')) * 100));
  /* Verhältnisse des Lesers aus einer Begründung („verfügen Sie über verwertbares Vermögen in Höhe von 58.400,00 EUR“,
     „Vermögensgrenze … von 40.000,00 EUR … um 18.400,00 EUR überschritten“) sind kein Betrag, den der Brief festsetzt */
  const VERHAELTNIS = /\b(?:[\wäöüß]*(?:vermögen|einkommen|einkünfte|guthaben|ersparnisse|freibetrag|freibeträge|grenze|kaltmiete|warmmiete|miete))\b(?:(?!\.\s+\p{Lu}\p{Ll})[^;\n]){0,80}?([\d.]+,\d\d)\s*(?:EUR|€)|\bum\s+([\d.]+,\d\d)\s*(?:EUR|€)\s+(?:über|unter)schritten/giu;
  /* „Für eine Ersatzbeschaffung können Kosten von bis zu 85,00 EUR entstehen“: eine mögliche Obergrenze, kein Betrag des Briefs */
  for (const a of abschnitte) if (a.art !== 'tabelle' && /\b(können|kann|könnten|könnte)\b/i.test(String(a.text)))
    for (const m of String(a.text).matchAll(/\b(?:bis zu|maximal|höchstens)\s+([\d.]+,\d\d)\s*(?:EUR|€)/gi)) schwellen.add(Math.round(Number(m[1].replace(/\./g, '').replace(',', '.')) * 100));
  /* „Es ergibt sich ein Guthaben von 184,10 EUR zu Ihren Gunsten“: das Ergebnis einer Abrechnung, kein Vermögen des Lesers */
  const ABRECHNUNG_GUTHABEN = /\b(?:ergibt|ergeben|errechnet|entsteht|verbleibt)\b[^.]{0,30}\bGuthaben\b|\bGuthaben\b[^.]{0,40}\bzu Ihren Gunsten\b/i;
  for (const a of abschnitte) if (a.art !== 'tabelle') for (const m of String(a.text).matchAll(VERHAELTNIS))
    if (!(/guthaben/i.test(m[0]) && ABRECHNUNG_GUTHABEN.test(String(a.text).slice(Math.max(0, m.index - 40), m.index + m[0].length + 40))))
    schwellen.add(Math.round(Number((m[1] || m[2]).replace(/\./g, '').replace(',', '.')) * 100));
  /* „Von den beantragten 47,90 EUR bewilligen wir 27,90 EUR“: der beantragte Betrag ist nicht der Betrag des Briefs, wenn der Satz einen zweiten nennt */
  const beantragtErsatz = new Map();
  for (const a of abschnitte) if (a.art !== 'tabelle') {
    const t = String(a.text), alleEur = [...t.matchAll(/([\d.]+,\d\d)\s*(?:EUR|€)/g)].map(m => m[1]);
    const m = /\bbeantragte[nrs]?\s+(?:[\wäöüß]+\s+)?(?:(?:von|in Höhe von)\s+)?([\d.]+,\d\d)\s*(?:EUR|€)/i.exec(t);
    const anderer = m && alleEur.find(x => x !== m[1]);
    if (anderer) { const c = s2c(m[1]); schwellen.add(c); beantragtErsatz.set(c, s2c(anderer)); }
  }
  const textBetraege = [];
  /* „können Sie … auf Antrag eine Aufwandsentschädigung von 425,00 EUR jährlich erhalten“: eine mögliche Leistung auf späteren Antrag, kein Betrag dieses Briefs */
  const aufSpaeterenAntrag = x => ['erhalten', ...AN_LESER].includes(handlung(x.f)) && /\bauf Antrag\b/i.test(satzText.get(x.f) || x.f.text || '') && /\b(können|kann)\b/i.test(satzText.get(x.f) || x.f.text || '');
  for (const x of alle) { if (beantragtErsatz.has(x.cent) && !alle.some(y => y.cent === beantragtErsatz.get(x.cent))) { const t = betragText(beantragtErsatz.get(x.cent)); if (!textBetraege.includes(t)) textBetraege.push(t); continue; }
    if (schwellen.has(x.cent) || aufSpaeterenAntrag(x)) continue; const t = betragText(x.cent); if (!textBetraege.includes(t)) textBetraege.push(t); }

  /* Tabellen: Ergebnis der Rechnung (Endbetrag) und seine Fälligkeit */
  const tabellen = [];
  for (const a of abschnitte) {
    if (a.art !== 'tabelle' || !a.tabelle) continue;
    const zeile = z => {
      const o = { bezeichnung: z.bezeichnung };
      if (z.betrag != null) o.betrag = (z.betrag < 0 ? '-' : '') + betragText(z.betrag);
      if (z.periode) o.periode = z.periode;
      if (z.bezahlt) o.bezahlt = true;
      if (z.datum) o.datum = z.datum;
      if (z.dauer) o.dauer = `${z.dauer.zahl} ${z.dauer.einheit}`;
      if (z.frist) { const fd = fristDatum(z.frist, briefdatum, ctx); o.faellig = fd || (z.zusatz || null); }
      return o;
    };
    const erg = a.tabelle.zeilen.find(z => z.ergebnis);
    tabellen.push({ kopf: a.tabelle.kopf, ergebnis: erg ? zeile(erg) : null, zeilen: a.tabelle.zeilen.map(zeile) });
  }
  /* Aufzählung wie eine zweispaltige Tabelle („- Hauptforderung: 1.200,00 EUR / - Mahngebühr: 52,00 EUR / - Gesamtbetrag: 1.252,00 EUR“):
     die letzte Zeile mit Endbetrag-Bezeichnung ist das Ergebnis */
  for (let i = 0; i < abschnitte.length; i++) {
    const posten = [];
    for (; i < abschnitte.length && abschnitte[i].art === 'punkt'; i++) {
      const m = /^\s*([^:\n]{2,60}?)\s*:\s*(-?\s*[\d.]+,\d\d)\s*(?:EUR|€|Euro)\s*$/i.exec(String(abschnitte[i].text));
      if (m) posten.push({ bezeichnung: m[1].trim(), cent: Math.round(Number(m[2].replace(/[\s.]/g, '').replace(',', '.')) * 100) });
    }
    const ende = posten.filter(z => ENDBETRAG.test(z.bezeichnung) && z.cent > 0).pop();
    if (ende && posten.length >= 2 && !BEZAHLT.test(ende.bezeichnung)) tabellen.push({ kopf: null, liste: true, ergebnis: { bezeichnung: ende.bezeichnung, betrag: betragText(ende.cent) },
      zeilen: posten.map(z => ({ bezeichnung: z.bezeichnung, betrag: (z.cent < 0 ? '-' : '') + betragText(Math.abs(z.cent)) })) });
  }
  /* Rechenblock ohne Tabellenstriche, Zeile für Zeile Bezeichnung + Betrag („€ 500,-“ / „Mahnkosten  € 10,-“ / „Summe  € 510,-“;
     „Berechnung (EUR):“ / „Gesamtbetrag Brutto: 8,00“): die letzte Zeile mit Endbetrag-Bezeichnung ist das Ergebnis.
     Beträge ohne Währung zählen nur, wenn eine Zeile des Blocks oder die Zeile davor „EUR“ oder „€“ nennt. */
  { const roh = String(analyse.quelltext || '').split(/\r?\n/).map(z => z.replace(/\|/g, ' ').trim());
    const BZ = /^(?:([^€|]{0,60}?[^\d\s.,€|][^\d€|]{0,4})\s*:?\s*)?(?:(€|EUR)\s*)?(-?\d{1,3}(?:\.\d{3})*|-?\d+),(\d\d|--?)(?:\s*(€|EUR|Euro))?\s*$/;
    for (let i = 0; i < roh.length; i++) {
      const block = [];
      for (; i < roh.length; i++) {
        const m = BZ.exec(roh[i]);
        /* genau ein Betrag je Zeile; Zeilen mit mehreren Beträgen oder Daten sind Tabellenzeilen („10.06.2028 1.450,00 1.760,00 +310,00“) */
        if (!m || (m[1] || '').split(/\s+/).length > 7 || /\d,\d|\d{1,2}\.\d{1,2}\.\d{2,4}/.test(m[1] || '')) break;
        block.push({ bezeichnung: (m[1] || '').replace(/[:\s]+$/, '').trim(), cent: s2c(m[3] + ',' + (/^\d\d$/.test(m[4]) ? m[4] : '00')), waehrung: !!(m[2] || m[5]) });
      }
      if (block.length < 2) continue;
      const kopfEur = /(\(EUR\)|\bin EUR\b|€|\bEUR\b)/.test(roh[i - block.length - 1] || '');
      if (!kopfEur && !block.some(z => z.waehrung)) continue;
      const ende = block.filter(z => ENDBETRAG.test(z.bezeichnung) && z.cent > 0).pop();
      if (!ende || BEZAHLT.test(ende.bezeichnung) || tabellen.some(t => t.ergebnis && t.ergebnis.betrag === betragText(ende.cent))) continue;
      tabellen.push({ kopf: null, liste: true, ergebnis: { bezeichnung: ende.bezeichnung, betrag: betragText(ende.cent) },
        zeilen: block.map(z => ({ bezeichnung: z.bezeichnung, betrag: (z.cent < 0 ? '-' : '') + betragText(Math.abs(z.cent)) })) });
    }
  }
  const tabErgebnis = tabellen.map(t => t.ergebnis).filter(e => e && e.betrag && !e.betrag.startsWith('-') && !e.bezahlt);
  let betragPeriode = null;
  /* Reihenfolge: Betrag der Zahlungsaufgabe, dann Ergebnis der Tabellenrechnung, dann übrige Beträge aus dem Text */
  const betreffA = abschnitte.find(x => x.ueberschrift && /^betr(eff|\.)?$/i.test(x.ueberschrift)) || abschnitte.find(x => /^\s*Betr(eff|\.)?\s*(?::|[–—-]\s)/i.test(x.text));
  let betreff = betreffA ? betreffA.text.replace(/^\s*Betr(eff|\.)?\s*(?::|[–—-])\s*/i, '') : '';
  /* Betreff ohne „Betreff:“: die Zeile direkt vor der Anrede („Eingang Ihrer Bewerbung um einen Atelierraum“ / „Sehr geehrter Herr …“),
     wenn sie keine Kopfangabe („Datum: …“), keine Anschrift und kein Satz ist */
  if (!betreff) {
    const ia = abschnitte.findIndex(a => ANREDE.test(String(a.text)));
    /* Bezugs- und Datumszeilen zwischen Betreff und Anrede überspringen („Anhörung zur …“ / „Az. 62-331/26  /  07.12.2026“) */
    let iv = ia - 1;
    /* ebenso eine Kopfzeile aus Spaltenetiketten mit Werten („Sachbearbeiter  Telefon  Kunden-Nr.  Datum  Seite“ / „10001  11.11.2026  1“) */
    const kopfzeile = t => t.length < 200 && /\bDatum\b|\d{1,2}\.\d{1,2}\.\d{4}/.test(t) && t.split(/\s+/).filter(Boolean).every(w => !/^[a-zäöüß]{3,}/.test(w));
    while (iv > 0 && (/^\s*(?:Az\.?|Aktenzeichen|Geschäftszeichen|Gz\.?|Unser Zeichen|Ihr Zeichen|Kassenzeichen|Datum)\b/i.test(String(abschnitte[iv].text)) || kopfzeile(String(abschnitte[iv].text)))) iv--;
    const v = ia > 0 && iv >= 0 ? abschnitte[iv] : null;
    /* ohne Leerzeilen (OCR) hängt der Betreff unten am Anschriftenblock: dessen letzte Zeile(n) */
    const zeilen = v ? String(v.text).trim().split('\n').map(z => z.trim()).filter(Boolean) : [];
    let t = zeilen.length ? zeilen[zeilen.length - 1].replace(/^[|>»•*~_]+\s*/, '') : '';
    /* zweizeiliger Betreff: „Mahnung zu“ / „Rechnungnr. 26221 …“, „Rechnungnr. 34921“ / „(Juni 2021)“ */
    /* Klammerzeile als eigener Abschnitt („Rechnungnr. 2001“ / „(Juni 2026)“): die Zeile davor gehört dazu */
    const qz = String(analyse.quelltext || '').split(/\r?\n/).map(z => z.trim()), qi = qz.indexOf(t);
    const vorher = qi > 0 ? qz[qi - 1] : '';
    if (zeilen.length === 1 && /^\(.*\)$/.test(t) && vorher && vorher.length <= 80 && !ANREDE.test(vorher) && !/\|/.test(vorher)) t = vorher + ' ' + t;
    else if (zeilen.length > 1 && (/^\(/.test(t) || /\b(zu|zum|zur|für|über|vom|von|wegen|betreffend|bzgl\.)$/i.test(zeilen[zeilen.length - 2])) && zeilen[zeilen.length - 2].length <= 80) t = zeilen[zeilen.length - 2] + ' ' + t;
    else if (zeilen.length > 1 && /^(?:[a-zäöüß(§]|Abs\.|Satz\b|Nr\.)/.test(t) && zeilen[zeilen.length - 2].length >= 20 && !/:\s*\S/.test(zeilen[zeilen.length - 2].slice(0, 30))) t = zeilen[zeilen.length - 2] + ' ' + t;
    if (v && v.art !== 'tabelle' && (t.length >= 8 || /^[A-ZÄÖÜ][a-zäöüß]{2,}ung$/.test(t)) && t.length <= 160 && !/^[\wäöüßÄÖÜ .\/-]{1,30}:/.test(t) && !/[.!?]$/.test(t)
      && !/^\d{5}\s/.test(t) && !/\b\d{1,2}\.\d{1,2}\.\d{4}\s*$/.test(t) && !/^(Herr|Frau|Familie|Eheleute)\b/.test(t)) betreff = t;
  }
  /* Minderungs-/Kürzungsbescheid: der Betrag ist die Kürzung („um 10 Prozent … – dies entspricht einem Betrag von 56,30 EUR – gemindert“), nicht die neue Auszahlung */
  if (!betraege.length && /minderung|kürzung|absenkung|sanktion/i.test(betreff)) {
    const k = alle.find(x => ['kürzen', 'mindern', 'absenken'].includes(handlung(x.f)) && !x.f.negiert && !x.f.bedingung);
    if (k) betraege.push(betragText(k.cent));
  }
  /* „um 10 Prozent des maßgebenden Regelbedarfs (56,30 EUR) gemindert“: der Betrag steht in einer Klammer des Minderungssatzes */
  if (/minderung|kürzung|absenkung|sanktion/i.test(betreff) && !alle.some(x => ['kürzen', 'mindern', 'absenken'].includes(handlung(x.f)))) {
    for (const a of abschnitte) {
      if (a.art === 'tabelle' || !/\b(gemindert|gekürzt|abgesenkt|vermindert)\b/i.test(String(a.text))) continue;
      const m = /([\d.]+,\d\d)\s*(?:EUR|€)/.exec(String(a.text));
      if (m) { const t = betragText(s2c(m[1])); betraege.splice(0, betraege.length, t); break; }
    }
  }
  /* Bezeichnungszeile über Wertzeile („Ihr aktueller Kontostand   Überfälliger Betrag“ / „99,77 EUR   107,27“):
     der letzte Wert gehört zur letzten Bezeichnung. Ein ausdrücklich überfälliger oder zu zahlender Gesamtbetrag geht der Tabellensumme vor
     (die Summe der Rechnungen enthält die Mahngebühr noch nicht) */
  if (!betraege.length) {
    const zl = String(analyse.quelltext || '').split(/\r?\n/).map(z => z.replace(/\|/g, ' ').trim());
    const LABEL = /(?:^|\s)((?:überfällige[rn]?|fällige[rn]?|offene[rn]?|zu zahlende[rn]?|ausstehende[rn]?)\s+(?:Gesamtbetrag|Betrag|Summe|Forderung)|Gesamtbetrag|Gesamtforderung|Zahlbetrag|Endbetrag)\s*:?\s*$/i;
    for (let i = 0; i < zl.length - 1; i++) {
      if (/\d/.test(zl[i]) || zl[i].split(/\s+/).length > 8 || !LABEL.test(zl[i])) continue;
      if (!/^(?:-?[\d.]+,\d\d\s*(?:EUR|€)?\s*)+$/.test(zl[i + 1])) continue;
      const bs = [...zl[i + 1].matchAll(/([\d.]+,\d\d)/g)];
      const c = s2c(bs[bs.length - 1][1]);
      if (c > 0 && !schwellen.has(c)) { betraege.push(betragText(c)); break; }
    }
  }
  for (const e of tabErgebnis) if (!betraege.includes(e.betrag)) betraege.push(e.betrag);
  for (const t of textBetraege) if (!betraege.includes(t)) betraege.push(t);
  /* „Der Betrag ist bis zum 15.01.2027 fällig.“, „Die Gebühr wird am … fällig“: eine Fälligkeit ohne Lastschrift ist eine Zahlungsfrist des Lesers.
     Nur Forderungen an den Leser (Betrag, Gebühr, Beitrag, Steuer, Kosten, Rate, Nachzahlung), nicht Erstattung, Guthaben oder Leistungen */
  if (!abbuchung && zahlung !== 'nein' && !aufgaben.some(a => ZAHLEN.has(a.handlung) && !a.bedingt)) {
    for (const a of abschnitte) {
      if (a.art === 'tabelle' || (a.rahmen || []).some(x => x.bedingung || x.bedingung_neg)) continue;
      for (const satz of String(a.text || '').split(/(?<=[.;!?])\s+/)) {
        if (!/\bfällig\b/i.test(satz) || /^\s*(Falls|Sofern|Soweit|Wenn|Sollten|Bei|Im Fall)/i.test(satz)) continue;
        if (!/\b[\wäöüß-]*(betrag|beträge|gebühr|gebühren|forderung|nachzahlung|rate|raten|beitrag|beiträge|steuer|steuern|kosten|zahlung|entgelt|zuschlag)\b/i.test(satz)) continue;
        if (/erstatt|auszahl|gutschr|guthaben|rente|leistung|lastschrift|abgebucht|eingezogen|einzug|überweisen wir|zahlen wir|wird Ihnen|erhalten Sie/i.test(satz)) continue;
        const m = /\b(?:bis\s+(?:spätestens\s+)?(?:zum\s+)?|spätestens\s+(?:am\s+|zum\s+)?|am\s+|zum\s+)(\d{2}\.\d{2}\.\d{4})\b[^.;]{0,30}?\bfällig\b|\bfällig\s+(?:bis\s+(?:spätestens\s+)?(?:zum\s+)?|am\s+|zum\s+)(\d{2}\.\d{2}\.\d{4})/i.exec(satz);
        const d = m && (m[1] || m[2]);
        if (!d || (bd0 && dParse(d) < bd0)) continue;
        aufgaben.push({ handlung: 'zahlen', modal: 'pflicht', frist: d, text: satz.trim(), abgeleitet: 'faellig' });
        fristen.push(d); zahlung = 'ja';
        break;
      }
      if (aufgaben.some(x => x.abgeleitet === 'faellig')) break;
    }
  }
  /* „Sollten Sie den Betrag nicht bis zum 15.01.2027 zahlen, wird ein Säumniszuschlag erhoben.“: die Bedingung nennt, was der Leser
     bis wann tun muss – sonst droht eine Folge (Zuschlag, Gebühr, Vollstreckung, Zwangsgeld, Bußgeld …) */
  const FOLGE_NEGATIV = /säumniszuschl|mahngebühr|mahnung|verspätungszuschl|zwangsgeld|zwangsmittel|vollstreck|beitreib|pfändung|bußgeld|ordnungsgeld|kostenpflichtig|gebührenpflichtig|gerichtlich|mahnverfahren|inkasso|zinsen|versagt|entzogen|eingestellt|abgelehnt|gesperrt|zurückgefordert|ersatzvornahme/i;
  for (const f of oben) {
    if (f.negiert || !(f.bedingung && typeof f.bedingung === 'object')) continue;
    const x = f.bedingung;
    if (!x.negiert || rolle(x, 'agens') !== 'leser' || !x.frist || x.zeit === 'vergangenheit') continue;
    /* „Sollten Sie nicht … Einspruch einlegen, wird der Bescheid rechtskräftig und vollstreckbar“: ein Rechtsbehelf ist ein Recht, keine Pflicht */
    if (!FOLGE_NEGATIV.test(satzText.get(f) || f.text || '') || /rechtskräftig|bestandskräftig|unanfechtbar/i.test(satzText.get(f) || f.text || '')) continue;
    if (RECHTSBEHELF.has(handlung(x)) || RECHTSBEHELF.has(verb(x)) || /(Einspruch|Widerspruch|Klage|Beschwerde|Rechtsbehelf)/.test(x.text || '')) continue;
    const xd = fristDatum(x.frist, briefdatum, ctx);
    const h = zuHandlung(handlung(x), x);
    /* die Bedingung wiederholt oft nur eine schon genannte Frist („Sollten Sie dieser Verfügung nicht bis zum … nachkommen“) */
    if (!xd || (bd0 && dParse(xd) < bd0) || aufgaben.some(a => (a.handlung === h || a.frist === xd) && !a.bedingt)) continue;
    aufgaben.push({ handlung: h, modal: 'pflicht', frist: xd, text: x.text, abgeleitet: 'folge', folge: f.text });
    fristen.push(xd);
    if (istZahlen(x) && !abbuchung) zahlung = 'ja';
  }
  /* Fälligkeiten aus Tabellen (Raten, „Verbleibende Nachzahlung (fällig am …)“) */
  const tabFristen = [];
  for (const t of tabellen) for (const z of t.zeilen) if (z.faellig && /^\d/.test(z.faellig) && (!bd0 || dParse(z.faellig) >= bd0)) tabFristen.push(z.faellig);
  tabFristen.sort((a, b) => dParse(a) - dParse(b));
  /* Zahlungsaufgabe ohne Frist im Text: Fälligkeit aus der Tabelle („Gesamtbetrag (zahlbar binnen 2 Wochen nach Rechtskraft)“) */
  /* „Fälliger Gesamtbetrag (zahlbar bis 15.06.2026)“ in einer Tabelle, ohne Satz dazu: der Leser muss zahlen */
  const tabZahlbar = tabErgebnis.find(e => e.faellig && /^\d/.test(e.faellig) && (!bd0 || dParse(e.faellig) >= bd0));
  if (zahlung == null && tabZahlbar && !abbuchung && !aufgaben.some(a => ZAHLEN.has(a.handlung))) {
    zahlung = 'ja';
    aufgaben.push({ handlung: 'zahlen', modal: 'tabelle', frist: null, text: tabZahlbar.bezeichnung });
  }
  if (zahlung === 'ja') {
    const mitFrist = tabErgebnis.find(e => e.faellig && /^\d/.test(e.faellig));
    const naechste = mitFrist ? mitFrist.faellig : tabFristen[0];
    for (const a of aufgaben) if (ZAHLEN.has(a.handlung) && !a.frist && naechste) { a.frist = naechste; a.frist_aus = 'tabelle'; }
    if (aufgaben.some(a => a.frist_aus === 'tabelle')) for (const d of mitFrist ? [mitFrist.faellig] : tabFristen) fristen.push(d);
  }
  const hauptTab = tabErgebnis.find(e => e.betrag === betraege[0]);
  if (hauptTab && hauptTab.periode) betragPeriode = hauptTab.periode;
  fristen.sort((a, b) => dParse(a) - dParse(b));

  /* „Falls Sie bereits gezahlt haben, ist dieses Schreiben gegenstandslos.“: die Aufgabe bleibt (mit Frist), entfällt aber, wenn der Leser
     sie schon erledigt hat. Die Bedingung wird an die passende Aufgabe gehängt (Zahlung zu Zahlung, sonst gleiche Handlung). */
  const inBed2 = f => f && typeof f === 'object' ? [f, ...['bedingung', 'bedingung_neg'].flatMap(k => inBed2(f[k]))] : [];
  for (const f of oben) {
    if (!/\b(gegenstandslos|hinfällig|als erledigt)\b/i.test(satzText.get(f) || f.text || '')) continue;
    const bed = inBed2(f.bedingung).find(x => x !== f && rolle(x, 'agens') === 'leser' && !x.negiert);
    if (!bed) continue;
    const bh = zuHandlung(handlung(bed), bed);
    for (const a of aufgaben) if (!a.hinfaellig_wenn && (ZAHLEN.has(a.handlung) && istZahlen(bed) || a.handlung === bh)) a.hinfaellig_wenn = bed.text;
  }

  /* ---------- Ausgabe nach dem Soll-Schema ----------
     zahlung: „ja“, wenn der Leser zahlen muss (Aufforderung, Lastschrift, ihm auferlegte Gebühr), sonst „nein“. */
  /* „Mitzubringen ist der Zahlungsnachweis über die Gebühr von 255,00 EUR“: wer die Zahlung nachweisen muss, muss zahlen */
  const nachweis = aufgaben.find(a => /zahlungsnachweis|zahlungsbeleg|einzahlungsbeleg|überweisungsbeleg|nachweis über die (zahlung|entrichtung)/i.test(a.text || ''));
  /* Verwarnungsgeldangebot: „Die Verwarnung wird nur wirksam, wenn Sie … das Verwarnungsgeld innerhalb einer Woche … überweisen“ –
     die Zahlung steht in der Bedingung, ist aber das, was der Leser tun soll */
  if (/verwarnungsgeld/i.test(betreff)) {
    const inBed = f => f && typeof f === 'object' ? [f, ...['bedingung', 'bedingung_neg'].flatMap(k => inBed(f[k]))] : [];
    const z = oben.flatMap(f => ['bedingung', 'bedingung_neg'].flatMap(k => inBed(f[k]))).find(x => istZahlen(x) && !x.negiert && rolle(x, 'agens') === 'leser' && x.frist);
    const zd = z ? fristDatum(z.frist, briefdatum, ctx) : null;
    if (zd) { zahlung = 'ja'; if (!aufgaben.some(a => ZAHLEN.has(a.handlung) && a.frist === zd)) aufgaben.push({ handlung: 'zahlen', modal: 'angebot', frist: zd, text: z.text }); }
  }
  if (nachweis && zahlung !== 'nein') { zahlung = 'ja'; }
  if (zahlung !== 'ja' && gebuehr) zahlung = 'ja';
  /* Lastschrift: „wird am 07.04.2026 automatisch von Ihrem Konto abgebucht. Bitte überweisen Sie diesen Betrag nicht selbst.“
     Gezahlt wird ohne Zutun des Lesers – er darf nicht zusätzlich überweisen (Doppelzahlung). Eine eigene Zahlungsaufforderung an ihn geht vor. */
  const selbstZahlen = aufgaben.some(a => ZAHLEN.has(a.handlung) && a.modal !== 'gebuehr' && !a.bedingt);
  if (abbuchung && !selbstZahlen) zahlung = 'lastschrift';
  /* Ratenplan in einer Tabelle (Vorauszahlungen, Raten mit eigenen Fälligkeiten), ohne dass Geld zum Leser fließt */
  if (zahlung == null && abschnitte.some(a => a.art === 'tabelle' && a.tabelle && a.tabelle.ratenplan)) zahlung = 'ja';
  if (zahlung !== 'ja' && zahlung !== 'lastschrift') zahlung = 'nein';

  /* Zeitpunkte, die keine Aufgabe sind, aber wichtig: Ende eines Bewilligungszeitraums, Gültigkeit, Ablauf eines Dokuments */
  const ENDE = new Set(['ablaufen', 'enden', 'erlöschen', 'auslaufen']);
  const enden = [...enden0];
  const zeitpunkt = f => {
    if (!f || typeof f !== 'object' || f.handlung === undefined) return;
    const h = handlung(f);
    if (ENDE.has(h) && !f.negiert) {
      const d = (f.termin && f.termin.datum) || (f.frist && f.frist.bis) || (f.zeitangabe && (f.zeitangabe.bis || f.zeitangabe.datum));
      if (d) enden.push(d);
      else {
        /* „erlischt, wenn innerhalb von drei Jahren nach ihrer Erteilung …“: Dauer ab Briefdatum (Erteilung) */
        const fr = f.frist || (f.bedingung && f.bedingung.frist);
        /* „erlischt, wenn … nicht innerhalb von zwei Jahren nach Bestandskraft (bis 20.04.2029) begonnen wird“: das genannte Datum gilt */
        const genannt = /\(\s*(?:bis|spätestens|längstens)\s+(?:zum\s+)?(\d{2}\.\d{2}\.\d{4})\s*\)/.exec(satzText.get(f) || '');
        if (genannt) enden.push(genannt[1]);
        else if (fr && fr.dauer && bd0) { const e = plus(bd0, Number(fr.dauer.zahl) || 1, fr.dauer.einheit); if (e) enden.push(dText(e)); }
      }
    }
    /* „Der Ausweis wird … bis zum 31.10.2031 befristet ausgestellt“, „ist gültig bis …“ */
    if (/befristet|gültig/i.test(f.text || '') && !f.negiert) {
      const d = (f.frist && f.frist.bis) || (f.zeitangabe && f.zeitangabe.bis);
      if (d) enden.push(d);
    }
    if ((BEWILLIGT.has(h) || BEWILLIGT_PASSIV.has(h) || aufAntrag(f)) && !f.negiert) {
      if (f.frist && f.frist.bis) enden.push(f.frist.bis);
      if (f.zeitangabe && f.zeitangabe.bis) enden.push(f.zeitangabe.bis);
    }
    for (const k of ['bedingung', 'bedingung_neg', 'grund', 'inhalt', 'zweck', 'bezug']) zeitpunkt(f[k]);
    for (const w of f.weitere || []) zeitpunkt(w.rahmen);
  };
  for (const f of oben) zeitpunkt(f);

  /* Raten ohne Jahr in Tabellen: Jahr des Briefdatums (liegt das Datum davor, das Folgejahr) */
  const jahrDazu = d => { if (!/JJJJ$/.test(d) || !bd0) return d; let x = d.replace('JJJJ', bd0.getUTCFullYear()); if (dParse(x) < bd0) x = d.replace('JJJJ', bd0.getUTCFullYear() + 1); return x; };
  const raten = [];
  for (const a of abschnitte) if (a.art === 'tabelle' && a.tabelle) for (const z of a.tabelle.zeilen) for (const d of z.faelligkeiten || []) raten.push(jahrDazu(d));

  /* frist: die nächste Frist für eine Handlung des Lesers (Aufgabe, Zahlung, Abbuchung, Rate).
     Gibt es keine, die nächste Frist, die er kennen muss (Widerspruch/Einspruch, Äußerung, Ablauf eines Dokuments).
     Eine Zahlungsfrist „nach Rechtskraft“ kommt erst nach der Rechtsbehelfsfrist und steht deshalb unter den weiteren Fristen.
     weitere_fristen: alle übrigen künftigen Daten dieser Art. */
  const kuenftigD = d => d && /^\d\d\.\d\d\.\d{4}$/.test(d) && (!bd0 || dParse(d) >= bd0);
  const rechtskraftFristen = new Set();
  for (const t of tabellen) for (const z of t.zeilen) if (z.faellig && /^\d/.test(z.faellig)) {
    const roh = abschnitte.filter(x => x.art === 'tabelle').flatMap(x => x.tabelle.zeilen).find(r => r.bezeichnung === z.bezeichnung && r.frist);
    if (roh && roh.frist.ab === 'rechtskraft') rechtskraftFristen.add(z.faellig);
  }
  /* Frist im Briefkopf („Antwortfrist: 16.11.2026“): gilt für Aufgaben ohne eigene Frist */
  for (const a of abschnitte) {
    const m = /^\s*(?:Antwortfrist|Rückantwort bis|Einsendefrist|Abgabefrist|Vorlagefrist|Rücksendung bis|Frist)\s*:\s*(\d{1,2})\.(\d{1,2})\.(\d{4})\s*$/i.exec(a.text);
    if (!m) continue;
    const d = `${m[1].padStart(2, '0')}.${m[2].padStart(2, '0')}.${m[3]}`;
    const offen = aufgaben.filter(x => !x.frist && !x.bedingt);
    for (const x of offen) { x.frist = d; x.frist_aus = 'kopf'; }
    if (!offen.length) enden.push(d);
    break;
  }
  /* „Gültig bis: 04.04.2028“ im Kopf, „besitzt eine Gültigkeit von einem Jahr … (bis zum 04.04.2028)“: Ablauf eines Dokuments */
  for (const a of abschnitte) if (a.art !== 'tabelle') for (const m of String(a.text).matchAll(/(?<!nicht |nicht mehr )\bgültig\s+bis\s*:?\s*(?:zum\s+)?(\d{2}\.\d{2}\.\d{4})|\bGültigkeit\b[^.]{0,80}?\bbis\s+(?:zum\s+)?(\d{2}\.\d{2}\.\d{4})/gi))
    enden.push(m[1] || m[2]);
  for (const a of abschnitte) if (a.art !== 'tabelle') for (const m of String(a.text).matchAll(/\bgilt\b[^.]{0,80}?\bbis\s+(?:spätestens\s+)?(?:zum\s+)?(\d{2}\.\d{2}\.\d{4})/gi))
    enden.push(m[1]);
  /* „Die erste Rate ist am 30.09.2027 fällig; die weiteren Raten folgen jeweils zum 31.12., 31.03., 30.06. und 30.09.“:
     wiederkehrende Fälligkeiten ohne Jahr, ab dem zuletzt davor genannten Datum fortgeschrieben (ein Durchlauf) */
  for (const a of abschnitte) if (a.art !== 'tabelle') for (const m of String(a.text).matchAll(/\bjeweils\s+(?:zum|am)\s+((?:\d{1,2}\.\d{1,2}\.(?!\d)\s*(?:,|und|sowie)?\s*)+)/gi)) {
    const vorher = [...String(a.text).slice(0, m.index).matchAll(/(\d{2})\.(\d{2})\.(\d{4})/g)].pop();
    let ref = vorher ? dParse(vorher[0]) : bd0;
    if (!ref) continue;
    for (const d of m[1].matchAll(/(\d{1,2})\.(\d{1,2})\./g)) {
      const tt = d[1].padStart(2, '0'), mm = d[2].padStart(2, '0');
      let j = ref.getUTCFullYear(), x = dParse(`${tt}.${mm}.${j}`);
      if (x && x <= ref) x = dParse(`${tt}.${mm}.${++j}`);
      if (!x) continue;
      enden.push(`${tt}.${mm}.${j}`); ref = x;
    }
  }
  /* „für den Kalendermonat Juni 2027 (01.06.2027 bis 30.06.2027)“: Zeitraum in Klammern, sein Ende ist ein weiteres Datum */
  for (const a of abschnitte) if (a.art !== 'tabelle') for (const m of String(a.text).matchAll(/\((?:vom\s+)?\d{2}\.\d{2}\.\d{4}\s*(?:bis(?: zum)?|–|-)\s*(\d{2}\.\d{2}\.\d{4})\)/g))
    enden.push(m[1]);
  /* „(Fälligkeitstermine: 15.03., 15.06., 15.09. und 15.12.2026)“: Liste von Fälligkeiten im Text, Jahr vom letzten Datum */
  for (const a of abschnitte) for (const m of String(a.text).matchAll(/Fälligkeits(?:termine|tage|daten)\s*:?\s*((?:\d{1,2}\.\d{1,2}\.(?:\d{4})?\s*(?:,|und|sowie)?\s*)+)/gi)) {
    const ds = [...m[1].matchAll(/(\d{1,2})\.(\d{1,2})\.(\d{4})?/g)];
    const jahr = (ds.map(d => d[3]).filter(Boolean).pop()) || 'JJJJ';
    for (const d of ds) enden.push(jahrDazu(`${d[1].padStart(2, '0')}.${d[2].padStart(2, '0')}.${d[3] || jahr}`));
  }
  /* Ein Zeitraum, der am Briefdatum läuft („für die Zeit vom 01.10.2026 bis zum 23.12.2026 ist eine Sperrzeit eingetreten“): sein Ende ist ein weiteres Datum */
  for (const f of oben) {
    const z = f.zeitangabe;
    if (!z || !z.von || !z.bis || f.negiert || f.bedingung || !bd0) continue;
    const v = dParse(z.von), b = dParse(z.bis);
    if (v && b && b > bd0) enden.push(z.bis);   // auch ein künftiger Zeitraum („liegt vom 16.02. bis 20.02.2026 aus“)
  }
  /* Verlängerte oder ersetzte Frist: „Wir verlängern die Frist bis einschließlich 19.01.2027“,
     „Der bisherige Rückgabetag 13.01.2027 wird durch den 21.01.2027 ersetzt“, „bis 21.01.2027 statt 13.01.2027“.
     Die alte Frist gilt nicht mehr; eine Aufgabe „bis zum neuen Termin“ bekommt das neue Datum */
  {
    const nd = d => d.split('.').map((x, i) => i < 2 ? x.padStart(2, '0') : x).join('.');
    const DT = '(\\d{1,2}\\.\\d{1,2}\\.\\d{4})';
    const ersetzt = new Map(); let neu = null;
    const setze = (alt, n) => { if (alt && n && alt !== n) ersetzt.set(nd(alt), nd(n)); neu = nd(n); };
    abschnitte.forEach((a, ai) => {
      if (a.art === 'tabelle') return;
      const t = String(a.text);
      for (const m of t.matchAll(new RegExp(DT + '[^.]{0,40}?\\b(?:wird|werden|ist)\\s+durch\\s+(?:den\\s+|das\\s+)?' + DT + '\\s+ersetzt', 'gi'))) setze(m[1], m[2]);
      for (const m of t.matchAll(new RegExp('\\b(?:bis(?: zum)?|am|auf(?: den)?)\\s+' + DT + '\\s+(?:statt|anstelle|anstatt)\\s+(?:des |dem |bis )?(?:zum )?' + DT, 'gi'))) setze(m[2], m[1]);
      for (const m of t.matchAll(new RegExp('\\b(?:verlänger|verschieb|verleg)\\w*\\b[^.]{0,60}?\\b(?:bis|auf)\\s+(?:einschließlich\\s+|zum\\s+|den\\s+)*' + DT, 'gi'))) {
        /* alte Frist: ein früheres Datum im selben Satz vor der Verlängerung oder im Satz davor */
        const vorher = t.slice(0, m.index) + ' ' + (ai > 0 && abschnitte[ai - 1].art !== 'tabelle' ? String(abschnitte[ai - 1].text) : '');
        const n = nd(m[1]);
        for (const d of vorher.match(/\d{1,2}\.\d{1,2}\.\d{4}/g) || []) if ((dParse(nd(d)) || 0) < (dParse(n) || 0) && (!bd0 || dParse(nd(d)) > bd0)) ersetzt.set(nd(d), n);
        neu = n;
      }
    });
    if (neu) for (const a of aufgaben) {
      if (a.frist && ersetzt.has(a.frist)) a.frist = ersetzt.get(a.frist);
      else if (/\bbis (?:zum|zur) neuen (?:Termin|Frist|Rückgabetag|Abgabetermin|Datum|Tag)\b/i.test(a.text || '')) { a.frist = neu; delete a.bis_termin; }
    }
    for (let i = 0; i < fristen.length; i++) if (ersetzt.has(fristen[i])) fristen[i] = ersetzt.get(fristen[i]);
  }
  /* Eine Aufgabe „bis zum Termin“ gehört zum Termin; ihre Frist ist ein weiteres Datum, keine eigene Handlungsfrist */
  /* Eine Rückmeldung („Bitte teilen Sie uns innerhalb von zwei Wochen mit, welche Stelle …“) ist ein Zwischenschritt:
     gibt es eine eigentliche Aufgabe mit Frist (Gutachten vorlegen), ist deren Frist die Hauptfrist */
  /* Mehrere Zahl- oder Abbuchungstage: „überweisen Sie … in zwei gleichen Raten … am 19.01.2027 und am 19.02.2027“,
     „Abbuchtage sind der 18.01.2027, der 16.02.2027 und der 16.03.2027“ – der erste ist die Frist, die übrigen sind weitere Daten */
  {
    const nd = d => d.split('.').map((x, i) => i < 2 ? x.padStart(2, '0') : x).join('.');
    const kuenftigeDaten = t => [...String(t).matchAll(/\b(\d{1,2}\.\d{1,2}\.\d{4})\b/g)].map(m => nd(m[1])).filter(d => !bd0 || dParse(d) > bd0);
    if (abbuchung && !abbuchung.datum) {
      const ds = abschnitte.filter(a => a.art !== 'tabelle' && /\b(Abbuch|Einzug|eingezogen|abgebucht|Lastschrift)\w*/i.test(String(a.text))).flatMap(a => kuenftigeDaten(a.text));
      if (ds.length) { abbuchung.datum = ds[0]; raten.push(...ds.slice(1)); }
    }
    for (const a of aufgaben) {
      if (a.frist || a.bedingt || a.entfaellt || !ZAHLEN.has(a.handlung)) continue;
      const st = [...satzText.entries()].find(([f]) => f.text === a.text);
      const ds = st ? [...String(st[1]).matchAll(/\bam\s+(\d{1,2}\.\d{1,2}\.\d{4})\b/g)].map(m => nd(m[1])).filter(d => !bd0 || dParse(d) > bd0) : [];
      if (ds.length) { a.frist = ds[0]; raten.push(...ds.slice(1)); }
    }
  }
  const RUECKMELDUNG = new Set(['mitteilen', 'melden', 'informieren', 'benachrichtigen']);
  const sachAufgabe = aufgaben.some(a => a.frist && !a.bedingt && !a.bis_termin && !a.gueltig && !a.wiederkehrend && !RUECKMELDUNG.has(a.handlung) && kuenftigD(a.frist));
  for (const a of aufgaben) if (sachAufgabe && RUECKMELDUNG.has(a.handlung) && a.frist) a.zwischenschritt = true;
  const primaer = [...aufgaben.filter(a => a.frist && !a.bedingt && !a.bis_termin && !a.gueltig && !a.wiederkehrend && !a.zwischenschritt).map(a => a.frist), ...tabFristen, ...raten, abbuchung && abbuchung.datum]
    .filter(kuenftigD).filter(d => !rechtskraftFristen.has(d));
  const sekundaer = [...weitere, ...enden.map(jahrDazu), ...rechtskraftFristen, ...aufgaben.filter(a => a.frist && (a.bedingt || a.bis_termin || a.gueltig || a.wiederkehrend || a.zwischenschritt)).map(a => a.frist)].filter(kuenftigD);
  const sortiert = xs => [...new Set(xs)].sort((x, y) => dParse(x) - dParse(y));
  let frist = sortiert(primaer)[0] || sortiert(sekundaer)[0] || null;
  /* Ablaufdaten zur Information (Tilgungsfrist im Register): nur unter den weiteren Daten, nie als Frist */
  const infoDaten = abschnitte.filter(a => a.art === 'tabelle' && a.tabelle).flatMap(a => a.tabelle.zeilen.flatMap(z => [z.ablauf, ...(z.ablaeufe || []).map(jahrDazu)])).filter(kuenftigD);
  /* „Nächste HU / Plakette : März 2028 / ja“, „nächste Prüfung: 05/2029“: fällig bis zum Ende des Monats – ein weiteres Datum, keine Handlungsfrist */
  for (const z of String(analyse.quelltext || '').split(/\r?\n/)) {
    const m = /\bnächste[rns]?\s+(?:HU|AU|Hauptuntersuchung|Abgasuntersuchung|Prüfung|Untersuchung|Inspektion|Wartung|Überprüfung)\b[^:\n]{0,30}:?\s*(?:(\p{L}+)\s+(\d{4})|(\d{1,2})\s*[\/.]\s*(\d{4}))\b/iu.exec(z);
    if (!m) continue;
    const mo = m[1] ? MONATE.indexOf(m[1].toLowerCase()) + 1 : Number(m[3]), j = Number(m[2] || m[4]);
    if (mo >= 1 && mo <= 12) { const d = dText(new Date(Date.UTC(j, mo, 0))); if (kuenftigD(d)) infoDaten.push(d); }
  }
  let weitereFristen = sortiert([...primaer, ...sekundaer, ...infoDaten]).filter(d => d !== frist);

  let monatsFaellig = false;
  /* Wiederkehrende Fälligkeit aus einer Tabelle („Gesamtbeitrag monatlich (fällig am 15. des Folgemonats)“):
     die erste Fälligkeit ab Beginn der Leistung (Tabelle „ab 01.09.2026“, sonst „ab dem …“ im Text).
     Ein laufender Beitrag ist eine Zahlung des Lesers; seine Fälligkeit ist ein weiteres Datum, keine einmalige Handlungsfrist. */
  for (const a of abschnitte) {
    if (a.art !== 'tabelle' || !a.tabelle) continue;
    const zs = a.tabelle.zeilen;
    const fm = zs.find(z => z.faellig_monatlich && z.betrag != null && z.betrag > 0 && !z.bezahlt);
    if (!fm) continue;
    const abT = zs.map(z => dParse(z.ab)).filter(Boolean).sort((x, y) => x - y)[0];
    const abText = oben.map(f => f.zeitangabe && dParse(f.zeitangabe.ab)).filter(Boolean).sort((x, y) => x - y)[0];
    const beginn = abT || abText || bd0;
    if (!beginn) continue;
    const { tag, folgemonat } = fm.faellig_monatlich;
    let d = new Date(Date.UTC(beginn.getUTCFullYear(), beginn.getUTCMonth() + (folgemonat ? 1 : 0), tag));
    if (d < beginn || (bd0 && d < bd0)) d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, tag));
    sekundaer.push(dText(d)); monatsFaellig = true;
    zahlung = 'ja';
  }
  frist = sortiert(primaer)[0] || sortiert(sekundaer)[0] || null;
  weitereFristen = sortiert([...primaer, ...sekundaer, ...infoDaten]).filter(d => d !== frist);

  /* Betrag: bezahlte Tabellenergebnisse zählen als Betrag des Briefs (aber nicht als offene Zahlung) */
  for (const t of tabellen) if (t.ergebnis && t.ergebnis.bezahlt && t.ergebnis.betrag && !betraege.includes(t.ergebnis.betrag)) betraege.push(t.ergebnis.betrag);

  /* antrag: bewilligt / teilweise_bewilligt / abgelehnt / unterlagen_erforderlich / in_bearbeitung */
  const volltext = abschnitte.map(x => x.text).join('\n');
  let antragS = null, teilweiseZusatz = false;
  const B0 = re => re.test(betreff);
  /* Der Betreff nennt die Entscheidung selbst („Bewilligungsbescheid über Krankengeld“, „Ablehnungsbescheid über Ihren Antrag …“) */
  if (antrag == null && /\bbewilligungsbescheid\b/i.test(betreff) && !/ablehn/i.test(betreff)) antrag = 'ja';
  if (antrag == null && /\bablehnungsbescheid\b|\bablehnung (Ihres|des) [\wäöüß-]*antrag/i.test(betreff)) antrag = 'nein';
  /* teilweise: ausdrücklich, oder ein Teil des Beantragten wird verneint („Die Voraussetzungen für das beantragte Merkzeichen … liegen nicht vor“) */
  const teilweise = /teilweise (bewilligt|stattgegeben|anerkannt|anerkennt|gewährt)|im Übrigen (wird|werden) .{0,60}abgelehnt|im Übrigen abgelehnt/i.test(volltext)
    || (antrag === 'ja' && /beantragte[nrs]? [^.]{0,150}\b(liegen|liegt|sind|ist) [^.]{0,80}\bnicht (vor|gegeben|erfüllt)|beantragte[nrs]? [^.]{0,150}\b(kann|können|wird|werden) [^.]{0,60}\bnicht (zuerkannt|anerkannt|gewährt|bewilligt)/i.test(volltext));
  /* „… wesentliche Unterschiede …, die nicht vollständig … ausgeglichen werden konnten“: dem Antrag wird nur zum Teil entsprochen */
  const nurTeil = /nicht vollständig\b[^.]{0,80}\b(erfüllt|gegeben|ausgeglichen|anerkannt|nachgewiesen|gleichwertig)/i.test(volltext);
  if (antrag == null && nurTeil && /(Ihr(es|em|en|e)?|einen|den|des) [\wäöüß-]*antrag/i.test(volltext) && B0(/bescheid/i)) { antrag = 'ja'; teilweiseZusatz = true; }
  if (antrag === 'ja') antragS = teilweise || teilweiseZusatz ? 'teilweise_bewilligt' : 'bewilligt';
  /* „beabsichtige ich, Ihren Antrag abzulehnen“ / Anhörung vor der Entscheidung: noch nicht entschieden */
  else if (antrag === 'nein' && (B0(/anhörung/i) || /beabsichtig\w*\b[^.]{0,100}\b(abzulehnen|zu versagen|zurückzuweisen|nicht zu verlängern)/i.test(volltext))) antragS = 'in_bearbeitung';
  else if (antrag === 'nein') antragS = teilweise ? 'teilweise_bewilligt' : 'abgelehnt';
  else {
    /* fehlende Antragsunterlagen gehen an den Absender; „der Schulleitung … den Nachweis vorzulegen“ ist eine Pflicht gegenüber Dritten */
    const anUns = a => { const e = a.kern && a.kern.rollen && a.kern.rollen.empfaenger; return !e || !e.lemma || e.ref === 'absender' || /^(uns|wir)$/i.test(e.lemma); };
    const unterlagen = (a, mitBed) => EINREICHEN.has(a.handlung) && a.frist && (mitBed || !a.bedingt) && anUns(a);
    /* ein Antrag, der nur in einer Folge-Drohung vorkommt („darf die Behörde … Ihren Antrag auf Neuerteilung ablehnen“), ist kein gestellter Antrag dieses Verfahrens */
    const textUnbedingt = abschnitte.filter(a => !(a.rahmen || []).some(x => x.bedingung || x.bedingung_neg)).map(a => a.text).join('\n');
    const antragGestellt = /(Ihr(es|em|en|e)?|einen|den|des) [\wäöüß-]*antrag|beantragt/i.test(textUnbedingt);
    /* „Ihr beantragter Personalausweis … liegt zur Abholung bereit“ */
    if (/beantragte[nr]? .{0,40}(liegt|liegen|ist|sind) .{0,60}(bereit|eingetroffen|fertiggestellt)/i.test(volltext)) antragS = 'bewilligt';
    else if (antragGestellt && /(antrag|verfahren)[\wäöüß]*\b[^\n]{0,160}?\bpositiv (abgeschlossen|beschieden|entschieden)/i.test(volltext)) antragS = 'bewilligt';
    /* fehlen Unterlagen mit Frist, ist das der Stand – auch wenn der Eingang bestätigt wird („ist eingegangen … Bitte legen Sie … bis zum … vor“) */
    else if (antragGestellt && aufgaben.some(a => unterlagen(a))) antragS = 'unterlagen_erforderlich';
    else if (antragGestellt && /Eingangsbestätigung|Eingang Ihres .{0,40}antrags|Bearbeitung .{0,60}noch/i.test(volltext)) antragS = 'in_bearbeitung';
    /* „Wir prüfen derzeit die Stellungnahme …“, „Nach Abschluss der fachlichen Prüfung erhalten Sie einen gesonderten Bescheid“ */
    else if (antragGestellt && /\b(prüfen|bearbeiten)\b[^.]{0,40}\b(derzeit|zurzeit|noch)\b|\b(derzeit|zurzeit|noch)\b[^.]{0,40}\b(geprüft|bearbeitet)\b|nach Abschluss der [\wäöüß ]{0,30}Prüfung/i.test(volltext)) antragS = 'in_bearbeitung';
    /* „Über Ihren Antrag … ist noch nicht entschieden“, „Die … Ablehnung wird aufgehoben … Wir prüfen Ihren Antrag erneut“ */
    else if (antragGestellt && /\bnoch nicht (?:abschließend |endgültig )?(?:entschieden|beschieden)\b|\bnoch keine (?:abschließende |endgültige )?Entscheidung\b|\b(?:prüfen|bearbeiten)\b[^.]{0,40}\b(?:erneut|nochmals|neu)\b|\bAblehnung\b[^.]{0,60}\b(?:wird|wurde|ist)\s+aufgehoben\b/i.test(volltext)) antragS = 'in_bearbeitung';
    /* „Nach Prüfung Ihres Anmeldeantrags … wird Ihr Kind … zugewiesen“, „die angemeldete Eheschließung wurde … geprüft“: geprüft und nichts abgelehnt */
    /* „Über die Erteilung … wird im Rahmen des Termins abschließend entschieden“: die Entscheidung steht noch aus */
    else if (antragGestellt && /\b(wird|werden)\b[^.]{0,100}\b(abschließend\s+)?entschieden\b|Entscheidung\b[^.]{0,60}\b(steht|stehen)\b[^.]{0,20}\baus\b/i.test(volltext)) antragS = 'in_bearbeitung';
    else if (/\bPrüfung (Ihres|Ihrer|der|des) (?:(?:angemeldeten|beantragten) [\wäöüß-]+|[\wäöüß-]*(antrag|anmeldung|anzeige)s?\b)|(angemeldete|beantragte)[\wäöüß -]{0,40}\b(wurde|wird|ist)\b[^\n]{0,160}?\bgeprüft/i.test(volltext)
      && !oben.some(f => ['ablehnen', 'zurückweisen', 'versagen'].includes(handlung(f)) && !f.negiert)) antragS = 'bewilligt';
    else if (antragGestellt && aufgaben.some(a => unterlagen(a, true))) antragS = 'unterlagen_erforderlich';
    /* Anhörung, bevor über eine laufende Leistung entschieden wird („Bevor über eine Sperrzeit entschieden wird …“):
       der Leistungsanspruch ist offen. Bußgeld- und Kostenanhörungen betreffen keinen Anspruch des Lesers. */
    else if (B0(/anhörung/i) && /\b(?:bevor|ehe)\b[^.]{0,80}\bentschieden\b|\bvor (?:einer|der) (?:abschließenden )?Entscheidung\b/i.test(volltext)
      && /\b(?:Sperrzeit|Ruhen|Leistungs?anspruch|Arbeitslosengeld|Bürgergeld|Krankengeld|Elterngeld|Wohngeld|Kindergeld|Rente|Pflegegeld|Leistungen)\b/i.test(betreff + '\n' + volltext)
      && !/bußgeld|ordnungswidrig|kostenfestsetzung|gebühr/i.test(betreff)) antragS = 'in_bearbeitung';
    /* auch ohne Antrag: „Nachweise/Unterlagen … einzureichen“ mit Frist (Klärungs- und Prüfverfahren) */
    else if (aufgaben.some(a => unterlagen(a) && /\b(Nachweise|Unterlagen|Belege)\b/.test(a.text || ''))) antragS = 'unterlagen_erforderlich';
  }

  /* briefart: zuerst nach dem Betreff (die Behörde sagt selbst, was der Brief ist), dann nach dem Inhalt */
  const hs = new Set(oben.map(handlung));
  const hat = (...xs) => xs.some(x => hs.has(x));
  /* Kopfwort: eine kurze Zeile im Kopf, die mit der Art des Schreibens beginnt („Mahnung zu …“, „Zahlungserinnerung“, „S t r a f b e f e h l“),
     auch wenn der Betreff anders erkannt wurde oder fehlt; die Texterkennung darf einen Buchstaben verlesen („Bahlungserinnerung“) */
  const KOPFWORT = ['Mahnung', 'Zahlungserinnerung', 'Zahlungsaufforderung', 'Strafbefehl', 'Bußgeldbescheid', 'Anhörung', 'Einladung'];
  let kopfwort = '';
  { const roh = String(analyse.quelltext || '').split(/\r?\n/);
    const ia = roh.findIndex(z => ANREDE.test(z));
    for (const z0 of (ia > 0 ? roh.slice(0, ia) : roh.slice(0, Math.ceil(roh.length * 0.6)))) {
      let z = z0.replace(/^[\s|>»•*~_.:;,]+/, '').trim();
      if (/^(?:\p{L} ){3,}\p{L}$/u.test(z)) z = z.replace(/ /g, '');
      const w = (/^\p{L}+/u.exec(z) || [''])[0];
      /* „Anhörung vom: 02.10.2026“ ist eine Bezugsangabe, keine Art des Schreibens */
      if (!w || z.split(/\s+/).length > 12 || /^\p{L}+\s*(?:vom|am)?\s*:?\s*\d/u.test(z)) continue;
      const k = KOPFWORT.find(x => x.toLowerCase() === w.toLowerCase() || (x.length >= 10 && w.length >= 10 && abstand(x.toLowerCase(), w.toLowerCase()) <= 1));
      if (k && (ia > 0 || z.split(/\s+/).length <= 3)) { kopfwort = k; break; }
    }
  }
  /* ohne Betreff: die Zeile direkt vor der Anrede im Quelltext („Prüfbescheinigung nach Richtlinie …“), wenn sie kein Satz, keine Anschrift und keine Kopfangabe ist */
  if (!betreff && !kopfwort) {
    const roh = String(analyse.quelltext || '').split(/\r?\n/).map(z => z.trim());
    let ia = roh.findIndex(z => ANREDE.test(z)), j = ia - 1;
    while (j > 0 && !roh[j]) j--;
    /* ein einzelnes Störzeichen der Texterkennung vorn („D Prüfbescheinigung …“) gehört nicht zum Betreff */
    const t = ia > 0 && j >= 0 ? roh[j].replace(/^[^\s\p{Ll}\d]\s+(?=\p{Lu}\p{Ll}{3,})/u, '') : '';
    if (t.length >= 8 && t.length <= 160 && !/[.!?,]$/.test(t) && !/^[\wäöüßÄÖÜ .\/()-]{1,30}:/.test(t) && !/^\d{5}\s/.test(t) && !/\d{1,2}\.\d{1,2}\.\d{4}/.test(t)
      && !/^(Herr|Frau|Familie|Eheleute|Firma)\b/.test(t) && /^[A-ZÄÖÜ]/.test(t) && !/\|/.test(t) && t.split(/\s+/).length >= 3 && !/\b\d{5}\b/.test(t)) betreff = t;
  }
  if (!betreff && kopfwort) betreff = kopfwort;
  else if (/^[|>»•*~_]/.test(betreff)) betreff = betreff.replace(/^[|>»•*~_]+\s*/, '');
  /* verlesenes Stichwort im Betreff selbst („Bahlungserinnerung“) */
  if (kopfwort && !new RegExp(kopfwort, 'i').test(betreff) && betreff.split(/\s+/).some(w => w.length >= 10 && abstand(w.toLowerCase(), kopfwort.toLowerCase()) <= 1)) betreff = kopfwort;
  const B = re => re.test(betreff) || (!!kopfwort && re.test(kopfwort));
  let briefart;
  /* Mahnung: laut Betreff oder weil gemahnt/vollstreckt wird – eine angedrohte Vollstreckung („Sollte … keine Zahlung eingehen, …“) allein macht keine Mahnung */
  /* nennt der Betreff die Genehmigung selbst („Ausnahmegenehmigung …“, „Erteilung eines …“, „Gestattung …“), bleibt es eine Bewilligung mit Gebühr;
     sonst („Verkehrsrechtliche Anordnung …“, „Übersendung … und Gebührenbescheid“) ist die Zahlung das Anliegen */
  const gebuehrZahlen = !B(/genehmigung|erteilung|gestattung|erlaubnis|bewilligung|zulassung/i)
    && aufgaben.some(a => ZAHLEN.has(a.handlung) && a.frist && !a.bedingt && /\b[\wäöüß]*(gebühr|gebühren|kosten|auslagen)\b/i.test(a.text || ''));
  const mahnt = oben.some(f => ['mahnen', 'vollstrecken'].includes(handlung(f)) && !f.negiert && !f.bedingung && !f.bedingung_neg);
  /* „Aufhebung der Mahnung und Berichtigung des Kundenkontos“: keine Mahnung, sondern die Bestätigung, dass nichts offen ist */
  const mahnungWeg = B(/(aufhebung|rücknahme|zurücknahme|stornierung|erledigung|gegenstandslos)\w*\b[^,;]{0,20}\bmahnung/i);
  if (mahnungWeg) briefart = 'bestaetigung';
  /* „Festsetzungsbescheid über rückständige …“ nach einer Erinnerung: der Betreff sagt, was der Brief ist */
  else if (B(/(?<!er)mahnung|mahnbescheid|zahlungserinnerung|vollstreckung/i) || (mahnt && !B(/bescheid|festsetzung/i))) briefart = 'mahnung';
  else if (B(/bußgeldbescheid/i)) briefart = 'bussgeldbescheid';
  /* „Verwarnung mit Verwarnungsgeldangebot / Anhörung“ mit Zahlungsfrist: das Angebot zu zahlen steht vorn;
     „Ladung zum Termin … und persönlichen Anhörung“: eine Ladung mit Termin */
  else if (B(/verwarnungsgeld/i) && zahlung === 'ja') briefart = 'zahlungsaufforderung';
  else if (B(/ladung/i) && termin) briefart = 'einladung';
  else if (B(/anhörung/i) || (hat('äußern', 'anhören') && oben.some(f => handlung(f) === 'äußern' && f.modal === 'moeglichkeit'))) briefart = 'anhoerung';
  else if (B(/einladung|vorladung|ladung/i)) briefart = 'einladung';
  /* „Zahlungsaufforderung für die Nutzungsentschädigung“ ist keine allgemeine Aufforderung */
  else if (B(/zahlungsaufforderung/i) && zahlung === 'ja') briefart = 'zahlungsaufforderung';
  /* „Ablehnung Ihres Antrags …, Ausreiseaufforderung …“: die Ablehnung ist die Entscheidung, die Aufforderung folgt aus ihr */
  else if (antrag === 'nein' && !teilweise && B(/^\s*(Bescheid über die )?Ablehnung\b/i)) briefart = 'ablehnung';
  else if (antrag === 'ja' && gebuehrZahlen && zahlung === 'ja') briefart = 'zahlungsaufforderung';
  /* „Prüfungsanordnung … Prüfungsbeginn: 27.03.2029 um 09:30 Uhr“: angeordnet wird ein Termin */
  else if (B(/ankündigung/i) && !B(/aufforderung/i) && termin && termin.uhrzeit) briefart = 'einladung';
  else if (B(/(?<!zahlungs)aufforderung|anordnung|erinnerung|anforderung|mitwirkung/i)) briefart = 'aufforderung';
  /* Bestätigung – außer der Brief fordert zugleich eine Zahlung („Empfangsbescheinigung … und Gebührenbescheid“ mit Zahlungsfrist) */
  else if (B(/bestätigung|bescheinigung|\beingang (Ihrer|Ihres)\b|eintragungs(bekanntmachung|nachricht|mitteilung)|vollzugsmitteilung|begleitschreiben/i) && !B(/bewilligung/i) && !(zahlung === 'ja' && aufgaben.some(a => ZAHLEN.has(a.handlung) && a.frist && !a.bedingt))) briefart = 'bestaetigung';
  /* Lastschrift ohne eigene Zahlung: Festsetzung = Bescheid, sonst Vorabinformation */
  else if (zahlung === 'lastschrift') briefart = B(/bescheid|festsetzung/i) ? 'bescheid' : 'benachrichtigung';
  else if (B(/benachrichtigung|zwischenmitteilung|zwischennachricht|sachstandsmitteilung|mitteilung über die fertigstellung|abholbereit|\babholung\b|\babsage\b/i) && !(antrag === 'ja' && B(/bescheid/i))) briefart = 'benachrichtigung';
  /* Bescheide, die etwas feststellen oder zuweisen, sind Bescheide – auch wenn sie einem Antrag folgen */
  else if ((B(/(feststellungs|zuweisungs|zulassungs|einstufungs|änderungs|aufhebungs|rücknahme)bescheid/i)) && zahlung !== 'ja') briefart = 'bescheid';
  /* Zusendung des Beantragten mit Zahlungsfrist („Übersendung beantragter Urkunden und Gebührenbescheid“): die Zahlung ist das Anliegen */
  /* Teilbewilligung: „Bescheid über die Erstattung …“ bewilligt (teilweise); ein Feststellungs- oder Defizitbescheid bleibt Bescheid */
  else if (antragS === 'teilweise_bewilligt' && !B(/feststellung|defizit/i) && zahlung !== 'ja') briefart = 'bewilligung';
  /* Bewilligung mit Gebühr („wird … genehmigt … Bitte überweisen Sie die Gebühr von 50,00 EUR bis …“): die Zahlung ist das Anliegen */
  else if (antrag === 'ja' && !teilweise && !teilweiseZusatz && !((zusendung || gebuehrZahlen) && zahlung === 'ja' && aufgaben.some(a => ZAHLEN.has(a.handlung) && a.frist && !a.bedingt))) briefart = 'bewilligung';
  else if (antrag === 'nein' && !teilweise) briefart = 'ablehnung';
  /* Zahlungsaufforderung nur mit einem Zahlungsdatum (Frist, Fälligkeit, Rate, Abbuchung); eine Gebühr nebenbei („Rechnung beiliegend“) macht den Bescheid nicht dazu */
  else if (zahlung === 'ja' && (aufgaben.some(a => ZAHLEN.has(a.handlung) && a.frist) || tabFristen.length || raten.length || monatsFaellig || (abbuchung && abbuchung.datum) || !B(/bescheid/i))) briefart = 'zahlungsaufforderung';
  else if (termin && aufgaben.length) briefart = 'einladung';
  else if (aufgaben.some(a => a.frist && !a.bedingt && !ZAHLEN.has(a.handlung)) || aufgaben.some(a => EINREICHEN.has(a.handlung) && !a.bedingt && !['mitteilen', 'melden'].includes(a.handlung))) briefart = 'aufforderung';
  else if (B(/bescheid|feststellung|entscheidung|abrechnung|festsetzung|strafbefehl|urteil|beschluss/i) || teilweise) briefart = 'bescheid';
  else briefart = 'information';
  /* Rechnung mit Zahlungsbitte, deren Betrag allein auf einer Zeile steht („€ 125,-“): genau eine solche Zeile im Brieftext ist der Betrag */
  if (!betraege.length && zahlung === 'ja') {
    const roh = String(analyse.quelltext || '').split(/\r?\n/).map(z => z.replace(/^[|>»•\s]+/, '').trim());
    const ia = roh.findIndex(z => ANREDE.test(z));
    const nur = roh.slice(Math.max(0, ia)).map(z => /^(?:(?:€|EUR)\s*(\d{1,3}(?:\.\d{3})*|\d+),(\d\d|--?)|(\d{1,3}(?:\.\d{3})*|\d+),(\d\d|--?)\s*(?:€|EUR|Euro))$/.exec(z)).filter(Boolean);
    if (nur.length === 1) { const m = nur[0]; const c = s2c((m[1] || m[3]) + ',' + (/^\d\d$/.test(m[2] || m[4]) ? (m[2] || m[4]) : '00')); if (c > 0) betraege.push(betragText(c)); }
  }
  /* Eine Mahnung mit offenem Betrag und Frist fordert Zahlung, auch wenn der Zahlungssatz unlesbar ist (OCR) */
  if (briefart === 'mahnung' && zahlung === 'nein' && betraege.length && frist && !abbuchung) zahlung = 'ja';

  const ergebnis = {
    briefdatum, briefart, betreff: betreff || null,
    frist, weitere_fristen: weitereFristen, handlungsfrist: sortiert(primaer)[0] || null, fristen: [...new Set(fristen)],
    termin: termin ? [termin.datum, termin.uhrzeit].filter(Boolean).join(' ') : null,
    betrag: betraege.length ? betraege[0] : null, betrag_periode: betragPeriode, betraege,
    zahlung, abbuchung, antrag: antragS, aufgaben, tabellen,
    voraussetzungen: aufgaben.filter(a => a.voraussetzung).map(a => Object.assign({ handlung: a.handlung }, a.voraussetzung))
  };
  ergebnis.pruefen = plausibel(ergebnis);
  return ergebnis;
}

/** „Bitte prüfen“: Widersprüche im Ergebnis, die auf einen Lesefehler (meist OCR) hindeuten. Leere Liste = nichts aufgefallen.
   Gemessen: auf 340 sauberen Briefen mit Soll-Werten kein Fehlalarm; auf OCR-Briefen ist jeder markierte Brief wirklich falsch
   (etwa ein Drittel der falschen wird markiert). Die App soll markierte Felder zum Gegenprüfen anzeigen, nicht verwerfen. */
const ZAHLART = new Set(['zahlungsaufforderung', 'mahnung', 'bussgeldbescheid']);
const FRISTART = new Set(['aufforderung', 'zahlungsaufforderung', 'mahnung', 'anhoerung', 'bussgeldbescheid']);
function plausibel(r) {
  const w = [], TAG = 864e5;
  const add = (regel, feld, text) => w.push({ regel, feld, text });
  const bd = dParse(r.briefdatum), fr = dParse(r.frist), te = dParse(r.termin && r.termin.slice(0, 10));
  if (!bd) add('ohne_briefdatum', 'briefdatum', 'Kein Briefdatum gefunden – Fristen ab Zugang können nicht berechnet werden.');
  if (bd && fr && fr < bd) add('frist_vor_briefdatum', 'frist', `Die Frist ${r.frist} liegt vor dem Briefdatum ${r.briefdatum}.`);
  if (bd && fr && fr - bd > 400 * TAG) add('frist_ueber_jahr', 'frist', `Die Frist ${r.frist} liegt mehr als ein Jahr nach dem Briefdatum.`);
  if (bd && te && te < bd) add('termin_vor_briefdatum', 'termin', `Der Termin ${r.termin} liegt vor dem Briefdatum.`);
  if (bd && (r.weitere_fristen || []).some(x => dParse(x) && dParse(x) < bd)) add('weitere_frist_vor_briefdatum', 'weitere_fristen', 'Ein weiteres Datum liegt vor dem Briefdatum.');
  if (r.zahlung === 'ja' && !r.betrag) add('zahlung_ohne_betrag', 'betrag', 'Eine Zahlung wird verlangt, aber kein Betrag wurde erkannt.');
  if (ZAHLART.has(r.briefart) && r.zahlung === 'nein') add('zahlart_ohne_zahlung', 'zahlung', `Briefart ${r.briefart}, aber keine Zahlung erkannt.`);
  if (r.zahlung === 'ja' && !r.frist && !r.handlungsfrist) add('zahlung_ohne_frist', 'frist', 'Eine Zahlung wird verlangt, aber keine Frist wurde erkannt.');
  if (FRISTART.has(r.briefart) && !r.frist && !r.termin) add('aufforderung_ohne_frist', 'frist', `Briefart ${r.briefart}, aber weder Frist noch Termin erkannt.`);
  if (r.zahlung === 'lastschrift' && (r.aufgaben || []).some(a => ZAHLEN.has(a.handlung) && !a.bedingt && !a.entfaellt && a.modal !== 'tabelle'))
    add('lastschrift_und_ueberweisen', 'zahlung', 'Lastschrift erkannt, aber auch eine Aufforderung zu zahlen.');
  if ((r.antrag === 'abgelehnt' && r.briefart === 'bewilligung') || (r.antrag === 'bewilligt' && r.briefart === 'ablehnung'))
    add('antrag_widerspricht_briefart', 'antrag', `Antrag ${r.antrag}, aber Briefart ${r.briefart}.`);
  return w;
}

module.exports = { fasseZusammen, fristDatum, betragText, briefdatumAus, plausibel };
