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
  for (const a of abschnitte) {
    if (a.art !== 'zeile' && a.art !== 'satz') continue;
    const t = a.text.trim();
    let m = /^[A-ZÄÖÜ][\wäöüß .\-/]*,\s*(?:den\s+)?(\d{1,2}\.\d{1,2}\.\d{4})$/.exec(t) || /^(?:Datum|Briefdatum)\s*:?\s*(\d{1,2}\.\d{1,2}\.\d{4})$/i.exec(t) || /^(\d{1,2}\.\d{1,2}\.\d{4})$/.exec(t);
    if (m) return m[1].split('.').map((x, i) => i < 2 ? x.padStart(2, '0') : x).join('.');
  }
  return null;
}

/** Steht im Rahmen „auf Ihren (Erst-/Weiterbewilligungs-)Antrag …“? */
function aufAntrag(f) {
  const texte = [].concat(Object.values(f.rollen || {}).map(r => r && r.text), (f.angaben || []).map(a => a.text), f.text);
  return texte.some(t => /(^|\s)auf (Ihren|Ihr|den|Ihre) [\wäöüß-]*antrag/i.test(String(t || '')));
}

/** Zusammenfassung eines analysierten Briefs */
function fasseZusammen(analyse, eng) {
  const abschnitte = analyse.abschnitte;
  const briefdatum = briefdatumAus(analyse, abschnitte);
  const oben = [];
  for (const a of abschnitte) for (const f of a.rahmen) { oben.push(f); for (const x of f.alternative || []) oben.push(x); }

  const aufgaben = [], fristen = [], weitere = [], betraege = [];
  let termin = null, zahlung = null, antrag = null;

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
  /* Rechtskraft: Tag nach Ablauf der spätesten Rechtsbehelfsfrist */
  const ctx = {};
  if (rbDaten.length) ctx.rechtskraft = plus(new Date(Math.max(...rbDaten.map(d => d.getTime()))), 1, 'tag');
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
    const fd = fristDatum(f.frist, briefdatum, ctx);
    const auftragAnLeser = AUFTRAG.has(f.modal) && (agens === 'leser' || f.modal === 'aufforderung' || (!agens && f.passiv && f.modal === 'pflicht'));
    /* Widerspruch/Einspruch/Klage ist ein Recht, kein Auftrag („Der Widerspruch ist … einzulegen“) */
    if (auftragAnLeser && !RECHTSBEHELF.has(h) && !RECHTSBEHELF.has(verb(f))) {
      aufgaben.push(Object.assign({ handlung: h, modal: f.modal, frist: fd, text: f.text }, f.bedingung || f.bedingung_neg ? { bedingt: true } : {}));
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
    /* Antrag: „wird Ihnen … bewilligt“, „wird Ihre Aufenthaltserlaubnis … verlängert“ */
    const positiv = !f.negiert && ['tatsache', 'ankuendigung'].includes(f.modal) && !f.bedingung && !f.bedingung_neg;
    if (positiv && (BEWILLIGT.has(h) || (BEWILLIGT_PASSIV.has(h) && f.passiv))) antrag = antrag || 'ja';
    /* „auf Ihren Antrag vom … wird … festgesetzt“: eine Entscheidung auf Antrag, die nichts ablehnt */
    if (positiv && f.passiv && !['ablehnen', 'zurückweisen', 'versagen', 'entziehen', 'aufheben_ungueltig'].includes(h) && aufAntrag(f)) antrag = antrag || 'ja';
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
  /* Beträge: zuerst der einer Zahlungsaufgabe, dann alle anderen in Textreihenfolge */
  const alle = [];
  const sammle = f => { if (!f) return; if (f.betrag != null) alle.push({ cent: f.betrag, f }); for (const k of ['bedingung', 'bedingung_neg', 'folge_sonst', 'inhalt', 'grund', 'zweck']) sammle(f[k]); for (const x of f.alternative || []) sammle(x); };
  for (const f of oben) sammle(f);
  const zahlBetrag = alle.find(x => istZahlen(x.f) && AUFTRAG.has(x.f.modal));
  if (zahlBetrag) betraege.push(betragText(zahlBetrag.cent));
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

  if (abbuchung && !zahlung) zahlung = 'lastschrift';

  /* Briefart aus den Aufgaben und Handlungen */
  const hs = new Set(oben.map(handlung));
  let briefart = 'information';
  const hat = (...xs) => xs.some(x => hs.has(x));
  if (zahlung === 'ja') briefart = hat('mahnen', 'vollstrecken') ? 'mahnung' : 'zahlungsaufforderung';
  else if (termin && aufgaben.length) briefart = 'einladung';
  else if (hat('äußern', 'anhören') && oben.some(f => handlung(f) === 'äußern' && f.modal === 'moeglichkeit')) briefart = 'anhoerung';
  else if (antrag === 'nein') briefart = 'ablehnung';
  else if (antrag === 'ja') briefart = 'bewilligung';
  /* Mitwirkung: der Brief verlangt eine Handlung mit Frist (Unterlagen, Erklärung, Abholung) – nicht bloß „Änderungen bitte melden“ */
  else if (aufgaben.some(a => a.frist && !a.bedingt && !ZAHLEN.has(a.handlung)) || aufgaben.some(a => EINREICHEN.has(a.handlung) && !a.bedingt && !['mitteilen', 'melden'].includes(a.handlung))) briefart = 'mitwirkung';
  if (hat('aufheben_ungueltig') && hat('erstatten')) briefart = 'rueck';

  return {
    briefdatum, briefart,
    frist: fristen.length ? fristen[0] : null, fristen: [...new Set(fristen)], weitere_fristen: [...new Set(weitere)],
    termin: termin ? [termin.datum, termin.uhrzeit].filter(Boolean).join(' ') : null,
    betrag: betraege.length ? betraege[0] : null, betrag_periode: betragPeriode, betraege,
    zahlung, abbuchung, antrag, aufgaben, tabellen
  };
}

module.exports = { fasseZusammen, fristDatum, betragText, briefdatumAus };
