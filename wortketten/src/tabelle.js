'use strict';
/* Tabellen in Briefen: Zeilen mit „|“ als Spaltentrenner, oft mit Kopfzeile und Trennlinie „-----“.
   Eine Tabelle hat keinen Satzbau, ihre Bedeutung steckt in der Zuordnung Bezeichnung → Wert:
     „Verbleibende Nachzahlung (fällig am 16.11.2026) | 482,40 | 0,00“
     → Bezeichnung „Verbleibende Nachzahlung“, Betrag 482,40 EUR, fällig am 16.11.2026.
   Jede Zelle wird mit dem Ketten-Rechner gelesen (Beträge, Daten, Fristen, Dauern) – dieselben Ketten wie im Fließtext.
   Eine Zahl ohne Währung zählt als Betrag, wenn die Spaltenüberschrift „EUR“, „€“ oder „Betrag“ enthält.

   Rolle einer Zeile (aus der Bezeichnung):
     endbetrag  – „gesamt“, „Summe“, „verbleibend“, „Auszahlungsbetrag“, „Zahlbetrag“, „zu zahlen“ …: das Ergebnis der Rechnung
     abzug      – „abzüglich“, „anzurechnen“, Minuszeichen: wird abgezogen
     posten     – alles andere
   Ist keine Zeile als Endbetrag erkennbar, gilt die letzte Zeile mit Betrag als Ergebnis (Rechnungen stehen von oben nach unten). */

const ENDBETRAG = /(gesamt|summe|insgesamt|verbleibend|endbetrag|auszahlungsbetrag|zahlbetrag|zahlbar|zu zahlen|restbetrag|offener betrag|noch offen|abschlusszahlung|forderung gesamt|saldo)/i;
const ABZUG = /^(abzüglich|abzgl\.?|minus|abzug|anzurechnend|anrechnung|bereits gezahlt|einbehalten)/i;
const PERIODE = [[/monatlich|pro monat|je monat|mtl\./i, 'monatlich'], [/täglich|pro tag|je tag|kalendertäglich/i, 'täglich'], [/jährlich|pro jahr|je jahr/i, 'jährlich'], [/wöchentlich|pro woche/i, 'wöchentlich']];
const FAELLIG = new Set(['fällig', 'zahlbar', 'spätestens', 'bis', 'zahlungsziel']);

const istTrennlinie = toks => toks.length >= 3 && toks.every(t => /^[-=_–—+|]+$/.test(t.t));
const istZeile = toks => toks.some(t => t.t === '|');

/** Zellen einer Zeile (Token-Listen) */
function zellen(toks) {
  const out = [[]];
  for (const t of toks) { if (t.t === '|') out.push([]); else out[out.length - 1].push(t); }
  /* Markdown-Form „| a | b |“: leere Zelle vor dem ersten und nach dem letzten Strich weglassen */
  if (toks.length && toks[0].t === '|') out.shift();
  if (toks.length > 1 && toks[toks.length - 1].t === '|') out.pop();
  return out;
}
/* Spalte, deren Betrag das Ergebnis einer Zeile ist („Differenz“, „Gesamt“, „zu zahlen“) */
const ERGEBNIS_SPALTE = /(differenz|saldo|gesamt|summe|zu zahlen|erstattung|nachzahlung|rest|\bneu\b|künftig|ab sofort)/i;
/* Spalte mit Fälligkeitsdaten („Fälligkeit“, „zahlbar bis“, „Zahlungstermin“) */
const FAELLIG_SPALTE = /(fällig|zahlbar|zahlungstermin|zahlungsfrist|frist|einzug|abbuchung|lastschrift)/i;
const text = toks => toks.map((t, i, a) => (i && t.von > a[i - 1].bis ? ' ' : '') + t.t).join('');

/* Datum ohne Jahr („15.02.“) bekommt das Jahr aus derselben Zelle („Gesamtbetrag 2026“), sonst bleibt es offen (JJJJ) und der Brief ergänzt es */
let zellJahr = null;
const datumText = w => `${String(w.t).padStart(2, '0')}.${String(w.m).padStart(2, '0')}.${w.j || zellJahr || 'JJJJ'}`;

/** Eine Zelle lesen: Beträge, Daten, Fristen, Dauern, Periode */
function leseZelle(toks, eng, betragsSpalte) {
  const z = { text: text(toks) };
  if (!toks.length) return z;
  const ohneKlammer = [], inKlammer = [];
  let tiefe = 0;
  for (const t of toks) { if (t.t === '(') { tiefe++; continue; } if (t.t === ')') { tiefe--; continue; } (tiefe > 0 ? inKlammer : ohneKlammer).push(t); }
  z.bezeichnung = text(ohneKlammer).replace(/[:\s]+$/, '').replace(/\s*:\s*[-\d.,]+\s*(EUR|€)?$/, '');
  if (inKlammer.length) z.zusatz = text(inKlammer);
  const { stuecke } = eng.rechne(toks.filter(t => t.t !== '(' && t.t !== ')'));
  let negativ = false;
  const jm = /\b(20\d\d)\b/.exec(toks.filter(t => t.art !== 'DATUM').map(t => t.t).join(' '));
  zellJahr = jm ? jm[1] : null;
  /* alle Daten nach „fällig“/„zahlbar“ in der Zelle: Raten („Fällig: 15.02., 15.05., 15.08., 15.11.“) */
  const faelligAb = stuecke.findIndex(st => FAELLIG.has(String(st.text).toLowerCase().replace(/:$/, '')));
  if (faelligAb >= 0) {
    const daten = [];
    for (const st of stuecke.slice(faelligAb + 1)) {
      const l = st.lesarten[0], w = l.wert;
      if (l.art === 'DATUM' && w && w.t) daten.push(datumText(w));
      else if (w && w.art === 'DATUM' && w.wert) daten.push(datumText(w.wert));
    }
    if (daten.length > 1) z.faelligkeiten = daten;
  }
  stuecke.forEach((st, i) => {
    const l = st.lesarten[0];
    const w = l.wert;
    const vor = stuecke[i - 1];
    const vorWort = vor ? String(vor.text).toLowerCase() : '';
    if (st.text === '-' || st.text === '–') { negativ = true; return; }
    if (w && w.cent != null && z.betrag == null) {
      z.betrag = negativ ? -w.cent : w.cent;
      if (w.periode) z.periode = w.periode;
      return;
    }
    if (l.art === 'ZAHL' && w && w.zahl != null && betragsSpalte && z.betrag == null && /,\d\d$/.test(st.text)) {
      z.betrag = Math.round((negativ ? -1 : 1) * w.zahl * 100);
      return;
    }
    if (l.art === 'FRIST' && w) {
      /* „Verzugszinsen bis 24.08.2027“, „Stand bis …“: Stichtag einer Berechnung, keine Fälligkeit */
      if (/zinsen$|^(stand|berechnet|gerechnet|errechnet)$/.test(vorWort) && w.bis) { z.datum = z.datum || (typeof w.bis === 'object' ? datumText(w.bis) : w.bis); return; }
      z.frist = Object.assign({}, w);
      if (w.bis && typeof w.bis === 'object' && w.bis.t) z.frist.bis = datumText(w.bis);   // „zahlbar bis 24.11.2026“ als Fristkette
      return;
    }
    if (l.art === 'DATUM' && w && w.t) {
      if (FAELLIG.has(vorWort)) z.frist = z.frist || { bis: datumText(w) };
      else z.datum = z.datum || datumText(w);
      return;
    }
    if (w && w.art === 'DATUM' && w.wert) {
      /* „fällig am 16.11.2026“, „zahlbar bis 01.12.2026“ */
      const davor = stuecke.slice(0, i).map(s => String(s.text).toLowerCase());
      if (davor.some(x => FAELLIG.has(x))) z.frist = z.frist || { bis: datumText(w.wert) };
      else z.datum = z.datum || datumText(w.wert);
      return;
    }
    if (l.id === 'DAUER_ZAHL' && w) { z.dauer = z.dauer || w; return; }
  });
  for (const [re, p] of PERIODE) if (!z.periode && re.test(z.text)) z.periode = p;
  /* wiederkehrende Fälligkeit: „fällig am 15. des Folgemonats“, „fällig zum 05. eines jeden Monats“ */
  const mf = /(fällig|zahlbar|zu zahlen)\s+(?:jeweils\s+)?(?:am|zum|bis zum|bis)?\s*(\d{1,2})\.\s*(des Folgemonats|des folgenden Monats|des nächsten Monats|eines jeden Monats|jedes Monats|des jeweiligen Monats|des laufenden Monats|des Monats)/i.exec(z.text);
  if (mf) { z.faellig_monatlich = { tag: Number(mf[2]), folgemonat: /folge|nächsten/i.test(mf[3]) }; z.periode = z.periode || 'monatlich'; }
  /* Beginn einer Leistung oder eines Beitrags: „ab 01.09.2026“ */
  const ab = /\b(?:ab|mit Wirkung ab|beginnend am|seit)\s+(?:dem\s+)?(\d{1,2})\.(\d{1,2})\.(\d{4})/i.exec(z.text);
  if (ab) z.ab = `${ab[1].padStart(2, '0')}.${ab[2].padStart(2, '0')}.${ab[3]}`;
  return z;
}

/** Tabellen finden: aufeinanderfolgende Abschnitte, die Tabellenzeilen oder Trennlinien sind.
   Eine einzelne Zeile mit „|“ (Briefkopf „Tel. … | Fax …“, Fußzeile) ist keine Tabelle. */
function findeTabellen(segs) {
  const gruppen = [];
  let akt = [];
  const schliesse = () => {
    const zeilen = akt.filter(s => !istTrennlinie(s.tokens));
    const trenn = akt.some(s => istTrennlinie(s.tokens));
    if (zeilen.length >= 3 || (zeilen.length >= 2 && trenn)) gruppen.push(akt);
    akt = [];
  };
  for (const s of segs) {
    if (istZeile(s.tokens) || (akt.length && istTrennlinie(s.tokens))) akt.push(s);
    else if (istTrennlinie(s.tokens) && !akt.length) akt.push(s);
    else schliesse();
  }
  schliesse();
  return gruppen;
}

/** Eine Tabelle (Liste von Abschnitten) lesen */
function leseTabelle(segs, eng) {
  const zeilenSegs = segs.filter(s => !istTrennlinie(s.tokens));
  /* Kopfzeile: erste Zeile, wenn danach eine Trennlinie folgt oder sie keine Zahlen enthält */
  const erste = zeilenSegs[0];
  const nachErster = segs[segs.indexOf(erste) + 1];
  const hatKopf = (nachErster && istTrennlinie(nachErster.tokens)) || !erste.tokens.some(t => t.art === 'ZAHL' || t.art === 'BETRAG');
  const kopf = hatKopf ? zellen(erste.tokens).map(text) : null;
  const betragsSpalten = kopf ? kopf.map(k => /(EUR|€|betrag|euro)/i.test(k)) : [];
  /* „Tilgungsfrist“, „Aufbewahrungsfrist“: ein Ablaufdatum zur Information, keine Fälligkeit für den Leser */
  const INFO_FRIST = /tilgung|aufbewahrung|verjährung|überliege|lösch|speicher|gültig/i;
  const infoSpalten = kopf ? kopf.map(k => INFO_FRIST.test(k)) : [];
  /* „Fristenzeitraum“, „Turnus“: wiederkehrende Zeiträume (Schornsteinfeger, Wartung) – ihr nächstes Ende ist ein weiteres Datum, keine Zahlungsfälligkeit */
  const periodSpalten = kopf ? kopf.map(k => /zeitraum|turnus|intervall/i.test(k) && /frist|durchführung|ausführung/i.test(k)) : [];
  const faelligSpalten = kopf ? kopf.map((k, i) => FAELLIG_SPALTE.test(k) && !infoSpalten[i] && !periodSpalten[i] && !/gewesen|ursprünglich|bisher/i.test(k)) : [];   // „Fällig gewesen am“ ist keine offene Fälligkeit
  const ergSpalten = kopf ? kopf.map((k, i) => i > 0 && ERGEBNIS_SPALTE.test(k)) : [];
  const ergSpalte = ergSpalten.filter(Boolean).length === 1 ? ergSpalten.indexOf(true) : -1;
  const kopfPeriode = kopf ? (PERIODE.find(([re]) => kopf.some(k => re.test(k))) || [])[1] : null;
  const zeilen = [];
  for (const s of zeilenSegs.slice(hatKopf ? 1 : 0)) {
    const cs = zellen(s.tokens);
    const gelesen = cs.map((c, i) => leseZelle(c, eng, betragsSpalten[i] || ergSpalten[i] || (!kopf && i > 0)));
    gelesen.forEach((g, i) => {
      if (infoSpalten[i]) { if (g.frist && g.frist.bis) { g.ablauf = g.frist.bis; delete g.frist; } else if (g.datum) { g.ablauf = g.datum; delete g.datum; } }
      if (faelligSpalten[i] && g.datum && !g.frist) { g.frist = { bis: g.datum }; delete g.datum; }
      if (periodSpalten[i]) {
        delete g.frist; delete g.datum;
        const jahre = (/\(([\d,\s]+)\)/.exec(g.text) || [, ''])[1].match(/\d{4}/g) || [];
        const enden = [];
        for (const m of g.text.matchAll(/(\d{1,2})\.(\d{1,2})\.(\d{4})?\s*[–-]\s*(\d{1,2})\.(\d{1,2})\.(\d{4})?/g)) {
          const tm = `${m[4].padStart(2, '0')}.${m[5].padStart(2, '0')}.`;
          if (m[6]) enden.push(tm + m[6]); else if (jahre.length) for (const j of jahre) enden.push(tm + j); else enden.push(tm + 'JJJJ');
        }
        if (enden.length) g.ablaeufe = enden;
      }
    });
    /* Datum ohne Jahr („01.07. jährlich“): Jahr aus einer anderen Zelle derselben Zeile („Ab Kalenderjahr 2027“) */
    const zeilenJahr = (/\b(20\d\d)\b/.exec(gelesen.map(g => g.text.replace(/\d{1,2}\.\d{1,2}\.\d{4}/g, '')).join(' ')) || [])[1];
    if (zeilenJahr) for (const g of gelesen) {
      if (g.frist && /JJJJ$/.test(g.frist.bis || '')) g.frist = Object.assign({}, g.frist, { bis: g.frist.bis.replace('JJJJ', zeilenJahr) });
      if (/JJJJ$/.test(g.datum || '')) g.datum = g.datum.replace('JJJJ', zeilenJahr);
    }
    const erst = gelesen[0];
    const z = { nr: s.nr, zellen: gelesen.map(g => g.text), bezeichnung: erst.bezeichnung || erst.text };
    if (erst.zusatz) z.zusatz = erst.zusatz;
    /* Wert: erste Zelle mit Betrag (die Bezeichnung selbst kann einen Betrag tragen: „Zu versteuerndes Einkommen: 46.820,00 EUR“) */
    /* Spalten mit Betrags-Überschrift zuerst („Betrag (EUR)“), erst dann Beträge in anderen Spalten („Messbetrag 112,50 EUR“) */
    /* mehrere Spalten mit „EUR“ („Steuersatz (Jahressteuer: 108,00 EUR)“ | „Betrag (EUR)“): die Spalte „Betrag“ zuerst, sonst die erste */
    const kandidaten = gelesen.map((g, i) => ({ g, i })).filter(x => x.i > 0 && betragsSpalten[x.i] && x.g.betrag != null);
    const inBetragsSpalte = ((kandidaten.find(x => /betrag/i.test(kopf[x.i])) || kandidaten[0]) || {}).g;
    const mitBetrag = (ergSpalte > 0 && gelesen[ergSpalte] && gelesen[ergSpalte].betrag != null ? gelesen[ergSpalte] : null)
      || inBetragsSpalte || gelesen.slice(1).find(g => g.betrag != null) || (erst.betrag != null ? erst : null);
    if (mitBetrag) z.betrag = mitBetrag.betrag;
    /* „32,50 (Gesamt: 2.163,00)“: eine ausdrücklich genannte Summe in der Zeile ist ihr Betrag */
    const gs = /\b(?:gesamt|insgesamt|summe)\s*:?\s*([\d.]+,\d\d)\b/i.exec(gelesen.slice(1).map(g => g.text).join(' | '));
    if (gs) z.betrag = Math.round(Number(gs[1].replace(/\./g, '').replace(',', '.')) * 100);
    const alle = gelesen.filter(g => g.betrag != null);
    if (alle.length > 1) z.werte = gelesen.map((g, i) => g.betrag != null ? { spalte: kopf ? kopf[i] : i, betrag: g.betrag } : null).filter(Boolean);
    const fl = gelesen.find(x => x.faelligkeiten);
    if (fl) { z.faelligkeiten = fl.faelligkeiten; if (!gelesen.some(x => x.frist)) z.frist = { bis: fl.faelligkeiten[0] }; }
    for (const k of ['frist', 'datum', 'dauer', 'periode', 'faellig_monatlich', 'ab', 'ablauf', 'ablaeufe']) {
      const g = gelesen.find(x => x[k] != null);
      if (g) z[k] = g[k];
    }
    if (!z.periode && kopfPeriode && z.betrag != null) z.periode = kopfPeriode;
    const bez = String(z.bezeichnung).toLowerCase();
    /* „Gesamtbetrag (bereits beglichen / Quittung …)“: schon bezahlt, keine offene Forderung */
    if (/bereits (beglichen|bezahlt|gezahlt|entrichtet|überwiesen)|bezahlt am|quittung/i.test(z.zusatz || '') || /bereits (beglichen|bezahlt|gezahlt|entrichtet)/i.test(z.zellen.join(' '))) z.bezahlt = true;
    z.rolle = ENDBETRAG.test(bez) ? 'endbetrag' : (ABZUG.test(bez) || (z.betrag != null && z.betrag < 0)) ? 'abzug' : 'posten';
    zeilen.push(z);
  }
  /* Ergebnis der Rechnung */
  /* Rechenvarianten („Prognose bei jährlicher Rentenanpassung von 2 %“, „Beispiel“, „Szenario“) sind kein Ergebnis */
  const VARIANTE = /^(prognose|szenario|variante|beispiel|modellrechnung)\b|\bbei (einer )?(jährlicher|angenommener|unterstellter) /i;
  /* Höchstbeträge („bis 796,00 EUR“), Alternativen, zweckgebundene (auch der Entlastungsbetrag nach § 45b SGB XI, der nur gegen Belege erstattet wird) oder nur auf Antrag gewährte Posten sind nicht der Betrag, der dem Leser zusteht */
  const NEBEN = /^alternativ|zweckgebunden|entlastungsbetrag|\bauf antrag\b|wahlweise|optional/i;
  const hoechst = z => z.zellen.slice(1).some(c => /^\s*(bis|max\.?|maximal|höchstens)\s+[\d.]+,\d\d/i.test(c));
  const nebenposten = z => z.rolle !== 'endbetrag' && (NEBEN.test(z.bezeichnung + ' ' + (z.zusatz || '')) || hoechst(z));
  let mitBetrag = zeilen.filter(z => z.betrag != null && !(z.rolle !== 'endbetrag' && VARIANTE.test(z.bezeichnung)));
  if (mitBetrag.some(z => !nebenposten(z))) mitBetrag = mitBetrag.filter(z => !nebenposten(z));
  const ende = mitBetrag.filter(z => z.rolle === 'endbetrag');
  /* ohne Endbetrag: eine laufende (monatliche …) Leistung geht einer einmaligen Nachzahlung vor */
  const laufend = mitBetrag.filter(z => z.periode && z.periode !== 'einmalig' && !/einmalig|nachzahlung/i.test(z.zellen.join(' ')));
  const ergebnis = ende.length ? ende[ende.length - 1] : laufend.length ? laufend[laufend.length - 1] : mitBetrag[mitBetrag.length - 1];
  /* Ratenplan: mehrere Zeilen mit eigener Fälligkeit und Betrag – das Ergebnis ist die nächste fällige Rate, nicht die Jahressumme */
  const raten = mitBetrag.filter(z => z.frist && z.frist.bis && /\d{4}$/.test(z.frist.bis) && z.betrag > 0 && !z.bezahlt);
  if (raten.length >= 2) {
    const d = s => { const [t, m, j] = s.split('.').map(Number); return Date.UTC(j, m - 1, t); };
    raten.sort((a, b) => d(a.frist.bis) - d(b.frist.bis));
    for (const r of raten) r.rate = true;
    raten[0].ergebnis = true;
    return { kopf, zeilen, ratenplan: true };
  }
  if (ergebnis) ergebnis.ergebnis = true;
  return { kopf, zeilen };
}

module.exports = { findeTabellen, leseTabelle, istTrennlinie, istZeile };
