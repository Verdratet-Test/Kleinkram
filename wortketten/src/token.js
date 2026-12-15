'use strict';
/* Text → Wörter (Token) → Abschnitte (Sätze, Zeilen, Aufzählungspunkte).
   Zahlen, Daten, Beträge, Uhrzeiten, IBAN und Kennungen werden schon hier als eine Einheit erkannt,
   damit „15.01.2027“ oder „1.234,56 €“ nicht in Einzelteile zerfällt. */

const MONATE = {
  januar: 1, jan: 1, jänner: 1, februar: 2, feb: 2, märz: 3, maerz: 3, mär: 3, april: 4, apr: 4, mai: 5,
  juni: 6, jun: 6, juli: 7, jul: 7, august: 8, aug: 8, september: 9, sep: 9, sept: 9, oktober: 10, okt: 10,
  november: 11, nov: 11, dezember: 12, dez: 12
};
const MONATSMUSTER = Object.keys(MONATE).sort((a, b) => b.length - a.length).join('|');

/* Abkürzungen: Schreibweise → Langform. Ist die Langform ein einzelnes Wort, wird sie wie dieses Wort behandelt. */
const ABK = {
  'z. B.': 'zum Beispiel', 'u. a.': 'unter anderem', 'bzw.': 'beziehungsweise', 'ggf.': 'gegebenenfalls',
  'gem.': 'gemäß', 'Abs.': 'Absatz', 'Nr.': 'Nummer', 'Az.': 'Aktenzeichen', 'Str.': 'Straße', 'd. h.': 'das heißt',
  'i. V. m.': 'in Verbindung mit', 'ca.': 'circa', 'inkl.': 'inklusive', 'zzgl.': 'zuzüglich', 'Tel.': 'Telefon',
  'Dr.': 'Doktor', 'u. U.': 'unter Umständen', 'evtl.': 'eventuell', 'usw.': 'und so weiter', 'etc.': 'et cetera',
  'vgl.': 'vergleiche', 'Buchst.': 'Buchstabe', 'Ziff.': 'Ziffer', 'ff.': 'folgende', 'Kto.': 'Konto', 'geb.': 'geboren',
  'i. d. R.': 'in der Regel', 'o. Ä.': 'oder Ähnliches', 'u. Ä.': 'und Ähnliches', 'sog.': 'sogenannt',
  'bzgl.': 'bezüglich', 'max.': 'maximal', 'min.': 'minimal', 'mind.': 'mindestens', 'zzt.': 'zurzeit',
  'Hr.': 'Herr', 'Fr.': 'Frau', 'lt.': 'laut', 'gez.': 'gezeichnet', 'i. A.': 'im Auftrag', 'i. V.': 'in Vertretung',
  'Mio.': 'Millionen', 'Anl.': 'Anlage', 'insb.': 'insbesondere', 'Art.': 'Artikel', 'Hs.': 'Halbsatz',
  'z. Hd.': 'zu Händen', 'S.': 'Satz', 'v.': 'vom', 'Std.': 'Stunden', 'Pers.': 'Person', 'Kfz.': 'Kraftfahrzeug',
  'i. H. v.': 'in Höhe von', 'Kunden-Nr.': 'Kundennummer', 'BG-Nr.': 'BG-Nummer', 'St.-Nr.': 'Steuernummer', 'Steuer-Nr.': 'Steuernummer',
  'Betr.': 'Betreff', 'IdNr.': 'Identifikationsnummer', 'lit.': 'Buchstabe', 'Vers.-Nr.': 'Versicherungsnummer', 'Rg.-Nr.': 'Rechnungsnummer',
  'allg.': 'allgemein', 'zust.': 'zuständig', 'Tsd.': 'Tausend', 'lfd.': 'laufend', 'Ref.': 'Referat', 'St.': 'Sankt',
  'verst.': 'verstorben', 'gest.': 'gestorben', 'verw.': 'verwitwet', 'led.': 'ledig', 'verh.': 'verheiratet', 'e. V.': 'eingetragener Verein', 'e.V.': 'eingetragener Verein'
};
const ABK_LISTE = Object.keys(ABK).sort((a, b) => b.length - a.length);
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/* „z. B.“ auch als „z.B.“: Leerzeichen innerhalb optional */
const ABK_RE = new RegExp('(?:' + ABK_LISTE.map(a => esc(a).replace(/ /g, ' ?')).join('|') + ')(?![\\p{L}\\p{N}])', 'iuy');
const ABK_NORM = Object.fromEntries(ABK_LISTE.map(a => [a.replace(/ /g, '').toLowerCase(), a]));

const L = '\\p{L}';
const REGELN = [
  ['ABSATZ', /\n[ \t]*\n\s*/y],
  ['UMBRUCH', /\n/y],
  ['LEER', /[ \t\u00a0]+/y],
  ['IBAN', /[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,4})?(?![A-Za-z0-9])/y],
  ['DATUM', /(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4}|\d{2})(?!\d)/y],
  ['DATUM', new RegExp('(\\d{1,2})\\.\\s?(' + MONATSMUSTER + ')\\.?(?:\\s+(\\d{4}))?(?![\\p{L}])', 'iuy')],
  ['DATUM', /(\d{1,2})\.(\d{1,2})\.(?!\d)/y],
  ['UHRZEIT', /(\d{1,2})[:.](\d{2})\s?Uhr(?![\p{L}])/uy],
  ['UHRZEIT', /(\d{1,2})\s?Uhr(?![\p{L}])/uy],
  ['UHRZEIT', /(\d{1,2}):(\d{2})(?!\d)/y],
  ['BETRAG', /(?:€|EUR(?![\p{L}])|Euro(?![\p{L}]))\s?(-?\d{1,3}(?:\.\d{3})+|-?\d+)(?:,(\d{1,2}|-{1,2}))?/uy],
  ['BETRAG', /(-?\d{1,3}(?:\.\d{3})+|-?\d+)(?:,(\d{1,2}|-{1,2}))?\s?(?:€|EUR(?![\p{L}])|Euro(?![\p{L}]))/uy],
  ['PROZENT', /(\d+(?:,\d+)?)\s?(?:%|Prozent(?![\p{L}]))/uy],
  ['KENNUNG', /\d+(?:\/\d+)+(?:[-\/]\w+)*/y],
  ['KENNUNG', new RegExp('\\d[\\d' + L + '\\/\\-]*' + L + '[\\d' + L + '\\/\\-]*', 'uy')],
  ['KENNUNG', new RegExp('[' + L + ']+\\d[' + L + '\\d\\/\\-]*', 'uy')],
  ['ZAHL', /\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/y],
  ['PARAGRAPH', /§§?/y],
  ['ABK', ABK_RE],
  ['WORT', new RegExp('[' + L + ']+-(?=\\s+(?:und|oder|bzw\\.|sowie)\\s)', 'uy')],
  ['WORT', new RegExp('[' + L + '][' + L + '\\p{M}]*(?:[-\'’][' + L + '\\p{N}]+)*', 'uy')],
  ['SZ', /[^\s]/y]
];

function zahlWert(s) { return parseFloat(String(s).replace(/\./g, '').replace(',', '.')); }

function wertVon(art, m) {
  switch (art) {
    case 'DATUM': {
      const t = +m[1];
      const mo = /^\d+$/.test(m[2]) ? +m[2] : MONATE[m[2].toLowerCase()];
      let j = m[3] ? +m[3] : null;
      if (j !== null && j < 100) j += 2000;
      if (!(t >= 1 && t <= 31 && mo >= 1 && mo <= 12)) return undefined;
      return { t, m: mo, j };
    }
    case 'UHRZEIT': return { h: +m[1], min: m[2] ? +m[2] : 0 };
    case 'BETRAG': {
      const euro = zahlWert(m[1]);
      const cent = m[2] && /^\d+$/.test(m[2]) ? +(m[2].length === 1 ? m[2] + '0' : m[2]) : 0;
      return { cent: Math.round(Math.abs(euro) * 100 + cent) * (String(m[1]).startsWith('-') ? -1 : 1) };
    }
    case 'PROZENT': return { zahl: zahlWert(m[1]) };
    case 'ZAHL': return { zahl: zahlWert(m[0]) };
    case 'IBAN': return { iban: m[0].replace(/\s/g, '') };
    default: return null;
  }
}

/** Zerlegt Text in Token: {t, n, art, von, bis, gross, wert} */
function zerlege(text) {
  text = String(text).replace(/\r\n?/g, '\n').replace(/\u00ad/g, '').replace(/[\u2009\u202f]/g, ' ')
    /* Silbentrennung am Zeilenende: „Mitwir-\nkung“ → „Mitwirkung“ */
    .replace(/(\p{Ll})-[ \t]*\n[ \t]*(\p{Ll})/gu, '$1$2');
  const tokens = [];
  let pos = 0;
  while (pos < text.length) {
    let treffer = null;
    for (const [art, re] of REGELN) {
      re.lastIndex = pos;
      const m = re.exec(text);
      if (!m || m[0].length === 0) continue;
      const wert = wertVon(art, m);
      if (wert === undefined) continue;           // z. B. „45.13.“ ist kein Datum
      treffer = { art, m, wert };
      break;
    }
    /* Zeichen, das keine Regel kennt (Steuerzeichen, Ersatzzeichen aus kaputten Dateien): überspringen statt abbrechen */
    if (!treffer) { pos += text.codePointAt(pos) > 0xffff ? 2 : 1; continue; }
    const { art, m, wert } = treffer;
    const t = m[0];
    if (art !== 'LEER') {
      const tok = { t: art === 'ABSATZ' || art === 'UMBRUCH' ? '\n' : t, n: t.toLowerCase(), art, von: pos, bis: pos + t.length };
      if (wert) tok.wert = wert;
      if (art === 'WORT' || art === 'ABK') tok.gross = /^\p{Lu}/u.test(t);
      if (art === 'WORT' && t.endsWith('-')) tok.ergaenzung = true;     // „Kranken- und Pflegeversicherung“
      if (art === 'ABK') {
        const lang = ABK[ABK_NORM[t.replace(/ /g, '').toLowerCase()]] || t;
        tok.lang = lang;
        if (!/\s/.test(lang)) tok.n = lang.toLowerCase();               // „gem.“ verhält sich wie „gemäß“
      }
      tokens.push(tok);
    }
    pos += t.length;
  }
  /* Zeilenanfang markieren */
  let anfang = true;
  for (const tok of tokens) {
    if (tok.art === 'UMBRUCH' || tok.art === 'ABSATZ') { anfang = true; continue; }
    if (anfang) tok.zeilenanfang = true;
    anfang = false;
  }
  return tokens;
}

const LISTENZEICHEN = new Set(['-', '•', '–', '*', '·', '▪', '◦']);
const istWort = t => t.art === 'WORT';
/* Mit diesen Wörtern endet weder ein Satz noch eine Kopfzeile („Rechtsbehelfsbelehrung: Gegen“ / „… erhalten Sie“): die Zeile läuft weiter */
const OFFENE_WOERTER = new Set(['der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'einem', 'einer', 'eines',
  'gegen', 'für', 'mit', 'von', 'vom', 'zu', 'zum', 'zur', 'bei', 'beim', 'nach', 'aus', 'an', 'auf', 'in', 'im', 'am', 'über', 'unter', 'durch', 'ohne', 'um', 'bis', 'seit', 'ab',
  'und', 'oder', 'sowie', 'bzw', 'sie', 'wir', 'ihr', 'ihre', 'ihren', 'ihrem', 'ihrer', 'ihres', 'ihnen', 'dieser', 'diese', 'diesen', 'dieses', 'diesem', 'dass', 'wenn', 'falls', 'sofern']);

/** Token → Abschnitte. art: 'satz' (endet mit . ! ?), 'zeile' (Kopfzeile, Anschrift …), 'punkt' (Aufzählungspunkt) */
function abschnitte(tokens) {
  const segs = [];
  let akt = [];
  let zeile = [];                                  // Token der aktuellen Zeile (für die Zeilen-Regel)
  let absatzDavor = true;                          // stand vor dem aktuellen Abschnitt eine Leerzeile?
  const schliesse = (grund) => {
    if (akt.length) { segs.push({ tokens: akt, grund, nachAbsatz: absatzDavor }); absatzDavor = false; }
    akt = [];
    klammer = 0;
    laufend = false;
  };
  let klammer = 0;                                 // offene runde Klammern im aktuellen Abschnitt
  let laufend = false;                             // endete die vorige Zeile mitten im Satz?
  /* Zeilen mit „|“ sind Tabellenzeilen: ein Punkt darin („I. Hauptforderung | …“) beendet keinen Satz */
  const inTabZeile = new Array(tokens.length).fill(false);
  for (let a = 0; a < tokens.length;) {
    let b = a; while (b < tokens.length && tokens[b].art !== 'UMBRUCH' && tokens[b].art !== 'ABSATZ') b++;
    if (tokens.slice(a, b).some(t => t.t === '|')) for (let k = a; k < b; k++) inTabZeile[k] = true;
    a = b + 1;
  }
  /* Zeilenbreite je Absatz: Bei schmalen Spalten (Handy-OCR) ist jede Zeile kurz. „Kurz“ heißt daher: kurz im Vergleich
     zu den anderen Zeilen desselben Absatzes. breiteMax[i] gilt für das Zeilenende-Token i. */
  const breiteMax = new Array(tokens.length).fill(0), zeilenImAbsatz = new Array(tokens.length).fill(0);
  for (let a = 0; a < tokens.length;) {
    const zeilen = [];                               // je Zeile: [Ende-Index, Breite]
    let e = a;
    for (let z = a; ; ) {
      let b = z; while (b < tokens.length && tokens[b].art !== 'UMBRUCH' && tokens[b].art !== 'ABSATZ') b++;
      const zl = tokens.slice(z, b);
      zeilen.push([b, zl.length ? zl[zl.length - 1].bis - zl[0].von : 0]); e = b;
      if (b >= tokens.length || tokens[b].art === 'ABSATZ') break;
      z = b + 1;
    }
    /* Vergleichsbreite: längste Zeile in der Nachbarschaft (±3 Zeilen) – OCR ohne Leerzeilen macht den ganzen Brief zu einem Block */
    zeilen.forEach(([b], k) => {
      if (b >= tokens.length) return;
      breiteMax[b] = Math.max(...zeilen.slice(Math.max(0, k - 3), k + 4).map(x => x[1]));
      zeilenImAbsatz[b] = zeilen.length;
    });
    a = e + 1;
  }
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i], vor = tokens[i - 1], nach = tokens[i + 1];
    /* Unterstriche („___“, Schreiblinien, OCR-Reste von Linien) tragen keine Bedeutung */
    if (tok.art === 'SZ' && /^_+$/.test(tok.t)) continue;
    /* OCR setzt Leerzeilen mitten in einen Satz („… Ich fordere Sie hiermit auf, den offenen“ / Leerzeile / „Gesamtbetrag von …“):
       endet ein langer Fließtextsatz offen (kleines Wort oder Komma), läuft er über die Leerzeile weiter */
    if (tok.art === 'ABSATZ') {
      const lz = zeile[zeile.length - 1];
      const fliess = zeile.length >= 8 && zeile.filter(t => istWort(t) && !t.gross).length >= 4 && !zeile.some(t => t.t === '|' || t.t === '@');
      const offenEnde = lz && (lz.art === 'WORT' && !lz.gross && /^[a-zäöüß]+$/.test(lz.t) || lz.t === ',');
      const weiter = nach && (nach.art === 'WORT' || nach.art === 'ZAHL' || nach.art === 'DATUM') && !(nach.art === 'ZAHL' && tokens[i + 2] && tokens[i + 2].t === '.');
      if (fliess && offenEnde && weiter && klammer === 0) { zeile = []; continue; }
      schliesse('absatz'); absatzDavor = true; zeile = []; klammer = 0; continue;
    }
    if (tok.t === '(') klammer++; else if (tok.t === ')' && klammer > 0) klammer--;
    if (tok.art === 'UMBRUCH') {
      /* Zeilenende = Abschnittsende, wenn die Zeile wie eine Kopfzeile aussieht oder die nächste Zeile ein Aufzählungspunkt ist */
      const kleineWoerter = zeile.filter(t => istWort(t) && !t.gross).length;
      /* offener Einschub („… vorher – spätestens am 04.06.2027“ / „– aufzustellen“): der Strich am Zeilenanfang schließt ihn, er ist kein Listenpunkt */
      const einschubOffen = akt.filter(t => t.t === '–' || t.t === '—').length % 2 === 1;
      const naechsteListe = nach && nach.art === 'SZ' && LISTENZEICHEN.has(nach.t) && !(einschubOffen && (nach.t === '–' || nach.t === '—'))
        || nach && nach.art === 'ZAHL' && tokens[i + 2] && tokens[i + 2].t === '.' && nach.t.length <= 2
        || nach && /^[a-z]$/.test(nach.t) && tokens[i + 2] && tokens[i + 2].t === ')';
      const laenge = zeile.length ? zeile[zeile.length - 1].bis - zeile[0].von : 0;
      const letztes = zeile[zeile.length - 1];
      const offen = letztes && (letztes.art === 'WORT' && !letztes.gross || letztes.t === ',' || letztes.art === 'ABK' || klammer > 0 || letztes.art === 'WORT' && zeile.length >= 2 && OFFENE_WOERTER.has(letztes.t.toLowerCase())
        || letztes.t === ':' && nach && nach.art === 'DATUM');
      /* Tabellenzeile („… | … | …“) und Trennlinie („-----“) sind immer eigene Zeilen; ebenso die Zeile davor */
      const tabelle = zeile.some(t => t.t === '|') || (zeile.length >= 3 && zeile.every(t => /^[-=_–—+|]+$/.test(t.t)));
      let n2 = i + 1, naechsteTabelle = false;
      while (n2 < tokens.length && tokens[n2].art !== 'UMBRUCH' && tokens[n2].art !== 'ABSATZ') { if (tokens[n2].t === '|') { naechsteTabelle = true; break; } n2++; }
      /* OCR-Text ohne Leerzeilen: die Anrede steht für sich („Sehr geehrter Herr Jung,“), und eine Kopfzeile, die auf ein Datum endet
         („Herrn Max Muster   Datum: 13.08.2027“), schließt ab, damit Betreff und Anrede nicht in den Anschriftenblock rutschen */
      const zeilenText = ts => ts.map(t => t.t).join(' ');
      let n3 = i + 1; const naechsteZeile = [];
      while (n3 < tokens.length && tokens[n3].art !== 'UMBRUCH' && tokens[n3].art !== 'ABSATZ') naechsteZeile.push(tokens[n3++]);
      const ANR = /^(?:Sehr geehrte|(?:\S{1,5} )?geehrte[rn]? (?:Herr|Frau|Damen|Eheleute|Familie)|Guten Tag\b)/;
      const anrede = ANR.test(zeilenText(zeile)) || ANR.test(zeilenText(naechsteZeile));
      /* … aber nur, wenn die Zeile außer „den“ („Musterhausen, den …“) keine kleinen Wörter hat; sonst gehört das Datum
         zu einem Satz („… bis zum 13.10.2027“ / „zu überweisen.“, „… am Montag, den 22.11.2027“ / „um 15:45 Uhr …“) */
      const datumEnde = letztes && letztes.art === 'DATUM' && zeile.length <= 12
        && ((zeile[zeile.length - 2] && zeile[zeile.length - 2].t === ':')          // Etikett („… Datum: 11.05.2027“)
          || !zeile.some(t => istWort(t) && /^[a-zäöüß]/.test(t.t) && t.t !== 'den'));
      /* beginnt die nächste Zeile klein („… von 86,40 EUR“ / „innerhalb von zehn Kalendertagen …“), läuft der Satz weiter (schmale OCR-Zeilen) */
      const naechsteKlein = nach && istWort(nach) && /^[a-zäöüß]/.test(nach.t) && zeile.length >= 2 && !datumEnde;
      /* kurzer Zeilenrest eines laufenden Satzes („… Einspruch beim“ / „Hauptzollamt“ / „Musterhausen schriftlich …“) */
      const rest = laufend && zeile.length <= 3 && akt.length > zeile.length;
      /* volle Zeile eines schmal umbrochenen Absatzes („… innerhalb eines Monats nach Bekanntgabe“ / „Einspruch beim …“): kein Kopfzeilen-Ende */
      const voll = zeilenImAbsatz[i] >= 3 && breiteMax[i] < 60 && laenge >= 0.75 * breiteMax[i] 
        && (akt.length > zeile.length ? kleineWoerter >= 1 : kleineWoerter >= 2 && istWort(zeile[0]) && /^[a-zäöüß]/.test(zeile[0].t));
      const zu = tabelle || naechsteTabelle || naechsteListe || anrede || datumEnde || (!naechsteKlein && !rest && !(klammer > 0 || letztes && letztes.art === 'ABK' || letztes && letztes.art === 'WORT' && zeile.length >= 2 && OFFENE_WOERTER.has(letztes.t.toLowerCase())) && (kleineWoerter === 0 || (laenge < 45 && !offen && !voll)));
      if (zu) schliesse('zeile');
      laufend = !zu && (offen || naechsteKlein || voll);
      zeile = [];
      continue;
    }
    /* Aufzählungszeichen am Zeilenanfang */
    if (tok.zeilenanfang && tok.art === 'SZ' && LISTENZEICHEN.has(tok.t) && !((tok.t === '–' || tok.t === '—') && akt.filter(t => t.t === '–' || t.t === '—').length % 2 === 1)) { schliesse('zeile'); akt.listenpunkt = true; zeile.push(tok); continue; }
    if (tok.zeilenanfang && tok.art === 'ZAHL' && tok.t.length <= 2 && nach && nach.t === '.' && tokens[i + 2] && tokens[i + 2].von > nach.bis) {
      schliesse('zeile'); akt.listenpunkt = true; i++; zeile.push(tok); continue;
    }
    akt.push(tok); zeile.push(tok);
    if (tok.art === 'SZ' && /[.!?]/.test(tok.t)) {
      /* Kein Satzende innerhalb einer Klammer („(IBAN endend auf ...4812)“) */
      if (klammer > 0 && nach && nach.art !== 'UMBRUCH') continue;
      if (inTabZeile[i]) continue;
      /* Kein Satzende, wenn klein weitergeht */
      if (nach && istWort(nach) && !nach.gross) continue;
      /* Ordnungszahl nach Artikel/Präposition („des 18. Lebensjahres“, „zum 1. Januar“) ist kein Satzende */
      const vv = tokens[i - 2];
      if (vor && vor.art === 'ZAHL' && /^\d{1,3}$/.test(vor.t) && vor.bis === tok.von && vv && /^(der|des|dem|den|die|das|zum|zur|am|im|vom|ab|bis|nach|seit|vor|im|beim|ihres|ihrem|ihren|seines|seinem)$/i.test(vv.t) && nach && istWort(nach)) continue;
      /* Initiale eines Namens („Frau B. Lorenz“) ist kein Satzende */
      if (vor && /^\p{Lu}$/u.test(vor.t) && vor.bis === tok.von && vv && /^(Frau|Herr|Herrn|Dr|Doktor|Prof|\p{Lu})$/u.test(vv.t) && nach && istWort(nach) && nach.gross) continue;
      /* Punkt mitten in einer Nummer („1234.5678.9“) ist kein Satzende */
      if (nach && nach.von === tok.bis && /^\d/.test(nach.t) && i > 0 && /\d$/.test(tokens[i - 1].t) && tokens[i - 1].bis === tok.von) continue;
      schliesse('satz');
    } else if (tok.art === 'SZ' && tok.t === ':' && nach && (nach.art === 'UMBRUCH' || nach.art === 'ABSATZ')
      /* „Termin zur Vorsprache:“ / „04.11.2027 um 10:15 Uhr“: Etikett und Datum gehören zusammen */
      && !(nach.art === 'UMBRUCH' && tokens[i + 2] && tokens[i + 2].art === 'DATUM')) {
      schliesse('doppelpunkt');
    }
  }
  schliesse('ende');

  /* Ergebnis anreichern: Text, Art, Bezug von Aufzählungspunkten auf den einleitenden Satz mit Doppelpunkt */
  let einleitung = null;
  return segs.map((s, i) => {
    const toks = s.tokens;
    const art = toks.listenpunkt ? 'punkt' : s.grund === 'satz' || s.grund === 'doppelpunkt' ? 'satz'
      : toks.some(t => t.art === 'SZ' && /[.!?]/.test(t.t)) ? 'satz' : 'zeile';
    const seg = { nr: i, tokens: toks, art, endet: s.grund === 'doppelpunkt' ? ':' : (toks[toks.length - 1].art === 'SZ' ? toks[toks.length - 1].t : '') };
    if (art === 'punkt' && einleitung !== null) seg.punktZu = einleitung;
    /* weiterer Satz desselben Aufzählungspunkts (keine Leerzeile davor): gehört noch zur Einleitung */
    else if (einleitung !== null && !s.nachAbsatz && segs[i - 1] && (segs[i - 1].tokens.listenpunkt || segs[i - 1].fortsetzung)) { seg.punktZu = einleitung; s.fortsetzung = true; }
    if (seg.endet === ':') einleitung = i; else if (art !== 'punkt' && !seg.punktZu) einleitung = null;
    return seg;
  });
}

const textVon = (tokens, von = 0, bis = tokens.length) =>
  tokens.slice(von, bis).map((t, i, a) => (i > 0 && t.von > a[i - 1].bis ? ' ' : '') + t.t).join('');

module.exports = { zerlege, abschnitte, textVon, MONATE, ABK, zahlWert };
