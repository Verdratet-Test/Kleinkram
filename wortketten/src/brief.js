'use strict';
/* Brief-Zusammenfassung: aus den Bedeutungsrahmen aller Sätze wird abgeleitet,
   was der Brief vom Leser will (Aufgaben, Fristen, Termin, Betrag, Zahlung, Antrag, Briefart).
   Grundsätze:
   – Nur Rahmen der obersten Ebene zählen als Auftrag. Was in einer Bedingung steht („Haben Sie bereits gezahlt, …“), ist kein Auftrag.
   – Ein Zeitraum („vom … bis …“) ist keine Frist (steht in zeitangabe, nicht in frist).
   – Fristen als Dauer („innerhalb eines Monats nach Bekanntgabe“) werden ab Briefdatum + 4 Tage (Zugang) gerechnet;
     fällt das Ende auf ein Wochenende, gilt der folgende Montag. */

const ZAHLEN = new Set(['zahlen', 'überweisen', 'begleichen', 'entrichten', 'erstatten', 'zurückzahlen', 'nachzahlen', 'einzahlen', 'ausgleichen', 'tilgen', 'leisten_zahlung', 'abbuchen']);
const AN_LESER = new Set(['zahlen', 'überweisen', 'erstatten', 'auszahlen', 'nachzahlen', 'gutschreiben', 'bewilligen', 'gewähren']);
const AUFTRAG = new Set(['pflicht', 'aufforderung']);
const RECHTSBEHELF = new Set(['widersprechen', 'einlegen', 'klagen', 'erheben', 'beschweren', 'anfechten']);
const BEWILLIGT = new Set(['bewilligen', 'gewähren', 'genehmigen', 'stattgeben']);
const BEWILLIGT_PASSIV = new Set(['verlängern', 'erteilen', 'zulassen', 'anerkennen']);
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
  else if (einheit === 'werktag' || einheit === 'arbeitstag') { let n = zahl; while (n > 0) { r.setUTCDate(r.getUTCDate() + 1); if (r.getUTCDay() % 6) n--; } }
  else if (einheit === 'woche') r.setUTCDate(r.getUTCDate() + 7 * zahl);
  else if (einheit === 'monat') { const t = r.getUTCDate(); r.setUTCDate(1); r.setUTCMonth(r.getUTCMonth() + zahl); const max = new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0)).getUTCDate(); r.setUTCDate(Math.min(t, max)); }
  else if (einheit === 'jahr') r.setUTCFullYear(r.getUTCFullYear() + zahl);
  else return null;
  return r;
}
const werktag = d => { const r = new Date(d.getTime()); while (r.getUTCDay() === 0 || r.getUTCDay() === 6) r.setUTCDate(r.getUTCDate() + 1); return r; };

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
    const zugang = plus(start, 4, 'tag');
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

/** Briefdatum: Zeile „Ort, TT.MM.JJJJ“ oder „Datum: TT.MM.JJJJ“ oder eine Zeile nur mit einem Datum */
function briefdatumAus(analyse, abschnitte) {
  /* Ausdrückliche Angabe („Datum: …“) vor „Ort, Datum“ vor einer Zeile nur mit einem Datum */
  const MUSTER = [/^(?:Datum|Briefdatum|Ausstellungsdatum|Bescheiddatum)\s*:?\s*(\d{1,2}\.\d{1,2}\.\d{4})$/i,
    /^[A-ZÄÖÜ][\wäöüß .\-/]*,\s*(?:den\s+)?(\d{1,2}\.\d{1,2}\.\d{4})$/, /^(\d{1,2}\.\d{1,2}\.\d{4})$/];
  for (const re of MUSTER) for (const a of abschnitte) {
    if (a.art !== 'zeile' && a.art !== 'satz') continue;
    const m = re.exec(a.text.trim());
    if (m) return m[1].split('.').map((x, i) => i < 2 ? x.padStart(2, '0') : x).join('.');
  }
  return null;
}

/** Steht im Rahmen „auf Ihren (Erst-/Weiterbewilligungs-)Antrag …“? */
function aufAntrag(f) {
  const texte = [].concat(Object.values(f.rollen || {}).map(r => r && r.text), (f.angaben || []).map(a => a.text), f.text);
  return texte.some(t => /(^|\s)(auf|aufgrund) (Ihren|Ihr|Ihres|den|des|Ihre|die) ([\wäöüß-]+ )?[\wäöüß-]*(antrag|antrags|anmeldung)\b/i.test(String(t || '')));
}

/** Zusammenfassung eines analysierten Briefs */
function fasseZusammen(analyse, eng) {
  const abschnitte = analyse.abschnitte;
  const briefdatum = briefdatumAus(analyse, abschnitte);
  const oben = [];
  const satzText = new Map();   // Rahmen → voller Text seines Abschnitts (mit Klammern)
  for (const a of abschnitte) for (const f of a.rahmen) {
    oben.push(f); for (const x of f.alternative || []) oben.push(x);
    satzText.set(f, a.text);
  }
  const BEZAHLT = /(bereits|schon|vor Ort|in bar|bar|sofort|direkt)\b[^.;]{0,30}?(beglichen|bezahlt|gezahlt|entrichtet|vereinnahmt|erhoben)/i;

  const aufgaben = [], fristen = [], weitere = [], betraege = [];
  let termin = null, zahlung = null, antrag = null, gebuehr = false, gebuehrInfo = null;
  const enden0 = [];   // Ablaufdaten, die schon beim Sammeln der Aufgaben auffallen

  const rbDaten = [];
  /* Rechtsbehelfsfristen (Widerspruch, Einspruch, Klage) – auch wenn sie in einer Bedingung stehen */
  const rb = f => {
    if (!f || typeof f !== 'object') return;
    if ((RECHTSBEHELF.has(handlung(f)) || RECHTSBEHELF.has(verb(f))) && f.frist) { const fd = fristDatum(f.frist, briefdatum); if (fd) { weitere.push(fd); rbDaten.push(dParse(fd)); } }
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
    if (['abbuchen', 'einziehen'].includes(handlung(f)) && f.passiv && !f.negiert && ['tatsache', 'ankuendigung'].includes(f.modal)) {
      abbuchung = { datum: (f.zeitangabe && f.zeitangabe.datum) || (f.termin && f.termin.datum) || null, betrag: f.betrag != null ? betragText(f.betrag) : null };
      break;
    }
  }
  for (const f of oben) {
    const h = handlung(f);
    const agens = rolle(f, 'agens');
    /* „Bitte denken Sie daran, … spätestens bis … vorzulegen“: die Frist steht im Inhalt */
    const fd = fristDatum(f.frist || (f.inhalt && f.inhalt.frist), briefdatum, ctx);
    const auftragAnLeser = AUFTRAG.has(f.modal) && (agens === 'leser' || f.modal === 'aufforderung' || (!agens && f.passiv && f.modal === 'pflicht'));
    /* Widerspruch/Einspruch/Klage ist ein Recht, kein Auftrag („Der Widerspruch ist … einzulegen“) */
    if (auftragAnLeser && !RECHTSBEHELF.has(h) && !RECHTSBEHELF.has(verb(f))) {
      const fr0 = f.frist || (f.inhalt && f.inhalt.frist);
      const auf = Object.assign({ handlung: h, modal: f.modal, frist: fd, text: f.text }, f.bedingung || f.bedingung_neg ? { bedingt: true } : {},
        fr0 && fr0.bezug === 'termin' && !fr0.vor ? { bis_termin: true } : {});
      /* Datum in einer Klammer des Satzes: „(gültig bis 14.10.2027)“ – die Aufgabe ist bis zum Ablauf eines Dokuments möglich, keine dringende Frist;
         „(erster Nachweis fällig bis 31.03.2027)“ – die Frist der Aufgabe */
      const kl = String(satzText.get(f) || '').match(/\(([^()]*)\)/g) || [];
      for (const k of kl) {
        const g = /gültig bis (?:zum )?(\d{2}\.\d{2}\.\d{4})/i.exec(k);
        const fa = /\b(?:fällig|spätestens|einzureichen|vorzulegen|vorzunehmen)\s+(?:bis\s+)?(?:zum\s+)?(?:spätestens\s+)?(\d{2}\.\d{2}\.\d{4})/i.exec(k);
        if (g && (!fr0 || !fr0.bis)) { auf.frist = g[1]; auf.gueltig = true; enden0.push(g[1]); }
        else if (fa && !fd) auf.frist = fa[1];
      }
      /* wiederkehrende Pflicht („einmal halbjährlich einen Beratungsbesuch abzurufen“): ihre erste Fälligkeit ist ein weiteres Datum, keine Handlungsfrist */
      if (/\b(halbjährlich|vierteljährlich|jährlich|monatlich|wöchentlich|regelmäßig)\b/i.test(f.text || '')) auf.wiederkehrend = true;
      aufgaben.push(auf);
      if (fd) fristen.push(fd);
      if (istZahlen(f) && !f.negiert) zahlung = 'ja';
      if (kuenftig(f.termin)) termin = termin || f.termin;
    } else if (f.modal === 'moeglichkeit' || f.modal === 'erlaubnis') {
      if (fd) weitere.push(fd);
    }
    /* keine Zahlungspflicht: „müssen Sie nichts zahlen“, „bitte nicht erneut überweisen“ */
    if (istZahlen(f) && (f.modal === 'keine_pflicht' || f.modal === 'verbot') && zahlung !== 'ja') zahlung = 'nein';
    /* Geld fließt zum Leser */
    if (AN_LESER.has(h) && agens !== 'leser' && (rolle(f, 'empfaenger') === 'leser') && f.modal !== 'pflicht' && zahlung !== 'ja') zahlung = 'nein';
    /* „wird … auf das von Ihnen angegebene Konto überwiesen“: die Behörde zahlt (Passiv, Ziel ist ein Konto, keine Aufforderung) */
    if (['überweisen', 'auszahlen', 'erstatten', 'gutschreiben'].includes(h) && f.passiv && agens !== 'leser' && ['tatsache', 'ankuendigung'].includes(f.modal) && !f.negiert && f.rollen && f.rollen.ziel && zahlung !== 'ja') zahlung = 'nein';
    /* Gebühr, die dem Leser auferlegt wird: „Die Gebühr beträgt 13,00 EUR“, „wird eine Verwaltungsgebühr … erhoben“ */
    if (['betragen', 'erheben_geld', 'erheben', 'festsetzen', 'anfallen'].includes(h) && f.betrag != null && !f.negiert && ['tatsache', 'ankuendigung'].includes(f.modal) && !f.bedingung
        && (Object.values(f.rollen || {}).some(r => r && /(gebühr|kosten|auslagen|beitrag)$/i.test(String(r.lemma || ''))) || /(gebühr|kosten|auslagen)\w* in Höhe von/i.test(f.text || ''))
        && !BEZAHLT.test(f.text || '') && !BEZAHLT.test(satzText.get(f) || '')) {
      gebuehr = true;
      /* „(gesamt 21,40 EUR)“: die Summe ist der Betrag; „zahlbar bis zum …“: Zahlungsfrist */
      const g = /\b(?:gesamt|insgesamt|zusammen)\s*:?\s*([\d.]+,\d\d)\s*(?:EUR|€|Euro)/i.exec(satzText.get(f) || '');
      const cent = g ? Math.round(Number(g[1].replace(/\./g, '').replace(',', '.')) * 100) : f.betrag;
      if (!gebuehrInfo) gebuehrInfo = { cent };
      if (fd && !aufgaben.some(a => a.frist === fd)) { aufgaben.push({ handlung: 'zahlen', modal: 'gebuehr', frist: fd, text: f.text }); fristen.push(fd); }
    }
    /* Antrag: „wird Ihnen … bewilligt“, „wird Ihre Aufenthaltserlaubnis … verlängert“ */
    const positiv = !f.negiert && ['tatsache', 'ankuendigung'].includes(f.modal) && !f.bedingung && !f.bedingung_neg;
    if (positiv && (BEWILLIGT.has(h) || (BEWILLIGT_PASSIV.has(h) && f.passiv))) antrag = antrag || 'ja';
    /* „auf Ihren Antrag vom … wird … festgesetzt“: eine Entscheidung auf Antrag, die nichts ablehnt */
    if (positiv && f.passiv && !['ablehnen', 'zurückweisen', 'versagen', 'entziehen', 'aufheben_ungueltig'].includes(h) && aufAntrag(f)) antrag = antrag || 'ja';
    /* „auf Ihren Antrag … erhalten Sie anliegend das beantragte Führungszeugnis“: der Leser bekommt, was er beantragt hat */
    if (positiv && h === 'erhalten' && (aufAntrag(f) || /\bbeantragte[nrs]?\b/i.test(f.text || ''))) antrag = antrag || 'ja';
    if (h === 'ablehnen' && !f.negiert && ['tatsache', 'ankuendigung'].includes(f.modal)) antrag = 'nein';
    if (h === 'bewilligen' && (f.negiert || f.modal === 'unmoeglich')) antrag = 'nein';
    if (!termin && kuenftig(f.termin) && f.termin.uhrzeit && ['aufforderung', 'pflicht', 'ankuendigung'].includes(f.modal)) termin = f.termin;
  }
  /* Termin, der nur als Tatsache genannt ist („Für Sie wurde folgender Termin reserviert: …“): Datum mit Uhrzeit nach dem Briefdatum */
  if (!termin) {
    const bd = dParse(briefdatum);
    const t = oben.map(f => f.termin).find(x => x && x.datum && x.uhrzeit && (!bd || (dParse(x.datum) || 0) > bd));
    if (t) termin = t;
  }
  /* Ladung/Einladung, deren Termin in einer eigenen Zeile steht („… die stattfindet am:“ / „Donnerstag, den 17.12.2026 um 09:30 Uhr …“)
     oder im Kopf („Sitzungstag: 17.12.2026, 09:30 Uhr“): erstes künftiges Datum mit Uhrzeit */
  if (!termin) {
    const bd = dParse(briefdatum);
    const ladung = oben.some(f => ['laden', 'einladen', 'erscheinen', 'stattfinden', 'vorsprechen', 'vorladen'].includes(handlung(f)))
      || abschnitte.some(a => /^\s*Betr(eff|\.)?\s*:.*(ladung|termin)/i.test(a.text));
    if (ladung) for (const a of abschnitte) {
      if (a.art === 'tabelle') continue;
      const m = /(\d{1,2})\.(\d{1,2})\.(\d{4})\s*,?\s*(?:um|ab)?\s*(\d{1,2})[:.](\d{2})\s*Uhr/.exec(a.text);
      if (!m) continue;
      const datum = `${m[1].padStart(2, '0')}.${m[2].padStart(2, '0')}.${m[3]}`;
      if (bd && dParse(datum) <= bd) continue;
      termin = { datum, uhrzeit: `${m[4].padStart(2, '0')}:${m[5]}` };
      break;
    }
  }
  /* Beträge: zuerst der einer Zahlungsaufgabe, dann alle anderen in Textreihenfolge */
  const alle = [];
  const sammle = f => { if (!f) return; if (f.betrag != null) alle.push({ cent: f.betrag, f }); for (const k of ['bedingung', 'bedingung_neg', 'folge_sonst', 'inhalt', 'grund', 'zweck']) sammle(f[k]); for (const x of f.alternative || []) sammle(x); };
  for (const f of oben) sammle(f);
  const zahlBetrag = alle.find(x => istZahlen(x.f) && AUFTRAG.has(x.f.modal));
  if (zahlBetrag) betraege.push(betragText(zahlBetrag.cent));
  else if (gebuehrInfo && gebuehrInfo.cent != null) betraege.push(betragText(gebuehrInfo.cent));
  const textBetraege = [];
  for (const x of alle) { const t = betragText(x.cent); if (!textBetraege.includes(t)) textBetraege.push(t); }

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
  const tabErgebnis = tabellen.map(t => t.ergebnis).filter(e => e && e.betrag && !e.betrag.startsWith('-') && !e.bezahlt);
  let betragPeriode = null;
  /* Reihenfolge: Betrag der Zahlungsaufgabe, dann Ergebnis der Tabellenrechnung, dann übrige Beträge aus dem Text */
  for (const e of tabErgebnis) if (!betraege.includes(e.betrag)) betraege.push(e.betrag);
  for (const t of textBetraege) if (!betraege.includes(t)) betraege.push(t);
  /* Fälligkeiten aus Tabellen (Raten, „Verbleibende Nachzahlung (fällig am …)“) */
  const tabFristen = [];
  for (const t of tabellen) for (const z of t.zeilen) if (z.faellig && /^\d/.test(z.faellig) && (!bd0 || dParse(z.faellig) >= bd0)) tabFristen.push(z.faellig);
  tabFristen.sort((a, b) => dParse(a) - dParse(b));
  /* Zahlungsaufgabe ohne Frist im Text: Fälligkeit aus der Tabelle („Gesamtbetrag (zahlbar binnen 2 Wochen nach Rechtskraft)“) */
  if (zahlung === 'ja') {
    const mitFrist = tabErgebnis.find(e => e.faellig && /^\d/.test(e.faellig));
    const naechste = mitFrist ? mitFrist.faellig : tabFristen[0];
    for (const a of aufgaben) if (ZAHLEN.has(a.handlung) && !a.frist && naechste) { a.frist = naechste; a.frist_aus = 'tabelle'; }
    if (aufgaben.some(a => a.frist_aus === 'tabelle')) for (const d of mitFrist ? [mitFrist.faellig] : tabFristen) fristen.push(d);
  }
  const hauptTab = tabErgebnis.find(e => e.betrag === betraege[0]);
  if (hauptTab && hauptTab.periode) betragPeriode = hauptTab.periode;
  fristen.sort((a, b) => dParse(a) - dParse(b));

  /* ---------- Ausgabe nach dem Soll-Schema ----------
     zahlung: „ja“, wenn der Leser zahlen muss (Aufforderung, Lastschrift, ihm auferlegte Gebühr), sonst „nein“. */
  /* „Mitzubringen ist der Zahlungsnachweis über die Gebühr von 255,00 EUR“: wer die Zahlung nachweisen muss, muss zahlen */
  const nachweis = aufgaben.find(a => /zahlungsnachweis|zahlungsbeleg|einzahlungsbeleg|überweisungsbeleg|nachweis über die (zahlung|entrichtung)/i.test(a.text || ''));
  if (nachweis && zahlung !== 'nein') { zahlung = 'ja'; }
  if (zahlung !== 'ja' && (abbuchung || gebuehr)) zahlung = 'ja';
  /* Ratenplan in einer Tabelle (Vorauszahlungen, Raten mit eigenen Fälligkeiten), ohne dass Geld zum Leser fließt */
  if (zahlung == null && abschnitte.some(a => a.art === 'tabelle' && a.tabelle && a.tabelle.ratenplan)) zahlung = 'ja';
  if (zahlung !== 'ja') zahlung = 'nein';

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
        if (fr && fr.dauer && bd0) { const e = plus(bd0, Number(fr.dauer.zahl) || 1, fr.dauer.einheit); if (e) enden.push(dText(e)); }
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
  /* Ein Zeitraum, der am Briefdatum läuft („für die Zeit vom 01.10.2026 bis zum 23.12.2026 ist eine Sperrzeit eingetreten“): sein Ende ist ein weiteres Datum */
  for (const f of oben) {
    const z = f.zeitangabe;
    if (!z || !z.von || !z.bis || f.negiert || f.bedingung || !bd0) continue;
    const v = dParse(z.von), b = dParse(z.bis);
    if (v && b && v <= bd0 && b > bd0) enden.push(z.bis);
  }
  /* Eine Aufgabe „bis zum Termin“ gehört zum Termin; ihre Frist ist ein weiteres Datum, keine eigene Handlungsfrist */
  const primaer = [...aufgaben.filter(a => a.frist && !a.bedingt && !a.bis_termin && !a.gueltig && !a.wiederkehrend).map(a => a.frist), ...tabFristen, ...raten, abbuchung && abbuchung.datum]
    .filter(kuenftigD).filter(d => !rechtskraftFristen.has(d));
  const sekundaer = [...weitere, ...enden.map(jahrDazu), ...rechtskraftFristen, ...aufgaben.filter(a => a.frist && (a.bedingt || a.bis_termin || a.gueltig || a.wiederkehrend)).map(a => a.frist)].filter(kuenftigD);
  const sortiert = xs => [...new Set(xs)].sort((x, y) => dParse(x) - dParse(y));
  let frist = sortiert(primaer)[0] || sortiert(sekundaer)[0] || null;
  /* Ablaufdaten zur Information (Tilgungsfrist im Register): nur unter den weiteren Daten, nie als Frist */
  const infoDaten = abschnitte.filter(a => a.art === 'tabelle' && a.tabelle).flatMap(a => a.tabelle.zeilen.map(z => z.ablauf)).filter(kuenftigD);
  let weitereFristen = sortiert([...primaer, ...sekundaer, ...infoDaten]).filter(d => d !== frist);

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
    sekundaer.push(dText(d));
    zahlung = 'ja';
  }
  frist = sortiert(primaer)[0] || sortiert(sekundaer)[0] || null;
  weitereFristen = sortiert([...primaer, ...sekundaer, ...infoDaten]).filter(d => d !== frist);

  /* Betrag: bezahlte Tabellenergebnisse zählen als Betrag des Briefs (aber nicht als offene Zahlung) */
  for (const t of tabellen) if (t.ergebnis && t.ergebnis.bezahlt && t.ergebnis.betrag && !betraege.includes(t.ergebnis.betrag)) betraege.push(t.ergebnis.betrag);

  /* antrag: bewilligt / teilweise_bewilligt / abgelehnt / unterlagen_erforderlich / in_bearbeitung */
  const volltext = abschnitte.map(x => x.text).join('\n');
  const betreffA = abschnitte.find(x => x.ueberschrift && /^betr(eff|\.)?$/i.test(x.ueberschrift)) || abschnitte.find(x => /^\s*Betr(eff|\.)?\s*:/i.test(x.text));
  const betreff = betreffA ? betreffA.text.replace(/^\s*Betr(eff|\.)?\s*:\s*/i, '') : '';
  let antragS = null;
  /* teilweise: ausdrücklich, oder ein Teil des Beantragten wird verneint („Die Voraussetzungen für das beantragte Merkzeichen … liegen nicht vor“) */
  const teilweise = /teilweise (bewilligt|stattgegeben|anerkannt|anerkennt|gewährt)|im Übrigen (wird|werden) .{0,60}abgelehnt|im Übrigen abgelehnt/i.test(volltext)
    || (antrag === 'ja' && /beantragte[nrs]? [^.]{0,150}\b(liegen|liegt|sind|ist) [^.]{0,80}\bnicht (vor|gegeben|erfüllt)|beantragte[nrs]? [^.]{0,150}\b(kann|können|wird|werden) [^.]{0,60}\bnicht (zuerkannt|anerkannt|gewährt|bewilligt)/i.test(volltext));
  if (antrag === 'ja') antragS = teilweise ? 'teilweise_bewilligt' : 'bewilligt';
  else if (antrag === 'nein') antragS = teilweise ? 'teilweise_bewilligt' : 'abgelehnt';
  else {
    const antragGestellt = /(Ihr(es|em|en|e)?|einen|den|des) [\wäöüß-]*antrag|beantragt/i.test(volltext);
    /* „Ihr beantragter Personalausweis … liegt zur Abholung bereit“ */
    if (/beantragte[nr]? .{0,40}(liegt|liegen|ist|sind) .{0,60}(bereit|eingetroffen|fertiggestellt)/i.test(volltext)) antragS = 'bewilligt';
    else if (antragGestellt && /(antrag|verfahren)[\wäöüß]*\b[^\n]{0,160}?\bpositiv (abgeschlossen|beschieden|entschieden)/i.test(volltext)) antragS = 'bewilligt';
    else if (antragGestellt && /Eingangsbestätigung|Eingang Ihres .{0,40}antrags|Bearbeitung .{0,60}noch/i.test(volltext)) antragS = 'in_bearbeitung';
    /* „Nach Prüfung Ihres Anmeldeantrags … wird Ihr Kind … zugewiesen“, „die angemeldete Eheschließung wurde … geprüft“: geprüft und nichts abgelehnt */
    else if (/Prüfung (Ihres|Ihrer|der|des) [\wäöüß-]*(antrag|anmeldung|anzeige)s?\b|(angemeldete|beantragte)[\wäöüß -]{0,40}\b(wurde|wird|ist)\b[^\n]{0,160}?\bgeprüft/i.test(volltext)
      && !oben.some(f => ['ablehnen', 'zurückweisen', 'versagen'].includes(handlung(f)) && !f.negiert)) antragS = 'bewilligt';
    else if (antragGestellt && aufgaben.some(a => EINREICHEN.has(a.handlung) && a.frist)) antragS = 'unterlagen_erforderlich';
    /* auch ohne Antrag: „Nachweise/Unterlagen … einzureichen“ mit Frist (Klärungs- und Prüfverfahren) */
    else if (aufgaben.some(a => EINREICHEN.has(a.handlung) && a.frist && !a.bedingt && /\b(Nachweise|Unterlagen|Belege)\b/.test(a.text || ''))) antragS = 'unterlagen_erforderlich';
  }

  /* briefart: zuerst nach dem Betreff (die Behörde sagt selbst, was der Brief ist), dann nach dem Inhalt */
  const hs = new Set(oben.map(handlung));
  const hat = (...xs) => xs.some(x => hs.has(x));
  const B = re => re.test(betreff);
  let briefart;
  /* Mahnung: laut Betreff oder weil gemahnt/vollstreckt wird – eine angedrohte Vollstreckung („Sollte … keine Zahlung eingehen, …“) allein macht keine Mahnung */
  const mahnt = oben.some(f => ['mahnen', 'vollstrecken'].includes(handlung(f)) && !f.negiert && !f.bedingung && !f.bedingung_neg);
  if (B(/(?<!er)mahnung|mahnbescheid|zahlungserinnerung|vollstreckung/i) || mahnt) briefart = 'mahnung';
  else if (B(/bußgeldbescheid/i)) briefart = 'bussgeldbescheid';
  else if (B(/anhörung/i) || (hat('äußern', 'anhören') && oben.some(f => handlung(f) === 'äußern' && f.modal === 'moeglichkeit'))) briefart = 'anhoerung';
  else if (B(/einladung|vorladung|ladung/i)) briefart = 'einladung';
  else if (B(/aufforderung|anordnung|erinnerung|anforderung|mitwirkung/i)) briefart = 'aufforderung';
  /* Bestätigung – außer der Brief fordert zugleich eine Zahlung („Empfangsbescheinigung … und Gebührenbescheid“ mit Zahlungsfrist) */
  else if (B(/bestätigung|bescheinigung|eintragungs(bekanntmachung|nachricht|mitteilung)|vollzugsmitteilung|begleitschreiben/i) && !B(/bewilligung/i) && !(zahlung === 'ja' && aufgaben.some(a => ZAHLEN.has(a.handlung) && a.frist && !a.bedingt))) briefart = 'bestaetigung';
  else if (B(/benachrichtigung|mitteilung über die fertigstellung|abholbereit/i) && !(antrag === 'ja' && B(/bescheid/i))) briefart = 'benachrichtigung';
  /* Bescheide, die etwas feststellen oder zuweisen, sind Bescheide – auch wenn sie einem Antrag folgen; eine teilweise Bewilligung ebenso */
  else if ((B(/(feststellungs|zuweisungs|zulassungs|einstufungs|änderungs|aufhebungs|rücknahme)bescheid/i) || (teilweise && B(/bescheid/i))) && zahlung !== 'ja') briefart = 'bescheid';
  else if (antrag === 'ja' && !teilweise) briefart = 'bewilligung';
  else if (antrag === 'nein' && !teilweise) briefart = 'ablehnung';
  else if (zahlung === 'ja') briefart = 'zahlungsaufforderung';
  else if (termin && aufgaben.length) briefart = 'einladung';
  else if (aufgaben.some(a => a.frist && !a.bedingt && !ZAHLEN.has(a.handlung)) || aufgaben.some(a => EINREICHEN.has(a.handlung) && !a.bedingt && !['mitteilen', 'melden'].includes(a.handlung))) briefart = 'aufforderung';
  else if (B(/bescheid|feststellung|entscheidung/i) || teilweise) briefart = 'bescheid';
  else briefart = 'information';

  return {
    briefdatum, briefart, betreff: betreff || null,
    frist, weitere_fristen: weitereFristen, handlungsfrist: sortiert(primaer)[0] || null, fristen: [...new Set(fristen)],
    termin: termin ? [termin.datum, termin.uhrzeit].filter(Boolean).join(' ') : null,
    betrag: betraege.length ? betraege[0] : null, betrag_periode: betragPeriode, betraege,
    zahlung, abbuchung, antrag: antragS, aufgaben, tabellen
  };
}

module.exports = { fasseZusammen, fristDatum, betragText, briefdatumAus };
