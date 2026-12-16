'use strict';
/* Ketten-Rechner.
   Eine Wortkette ist ein Muster aus Elementen (Wort, Wortart, Lemma, andere Kette …) mit Bedingungen.
   Der Rechner legt über den Satz ein „Chart“: zuerst die Lesarten jedes Worts, dann Stufe für Stufe alle Ketten,
   die auf eine Folge von Einträgen passen. Kongruenz (Artikel–Adjektiv–Nomen, Präposition–Kasus) wird als
   Schnittmenge von Bitmasken gerechnet; ist sie leer, passt die Kette nicht.
   Am Ende wählt eine dynamische Programmierung die beste Abdeckung des Satzes: Punktwert einer Kette = Länge² × Gewicht. */

const M = require('./merkmale.js');

const ELEMENT_FELDER = ['w', 'l', 'a', 'k', 'typ', 'kasus', 'kng', 'rektion', 'vf', 'logik', 'bed', 'gross', 'opt', 'mehr', 'name', 'nicht', 're'];
const ERGEBNIS_FELDER = ['art', 'kng', 'kopf', 'typ', 'lemma', 'wert', 'kasus', 'logik', 'bed', 'koord', 'vf'];
const KETTEN_FELDER = ['id', 'art', 'stufe', 'beschreibung', 'muster', 'ergebnis', 'gewicht', 'beispiele', 'gegenbeispiele', 'hinweis'];

const alsListe = x => x == null ? null : (Array.isArray(x) ? x : [x]);
const klein = x => alsListe(x) && alsListe(x).map(s => String(s).toLowerCase());

/** Regeln vorbereiten (Listen normalisieren, Masken vorberechnen) */
function bereiteVor(kette) {
  const r = Object.assign({ stufe: 5, gewicht: 1 }, kette);
  r.muster = kette.muster.map(e => {
    const x = Object.assign({}, e);
    x.w = klein(e.w); x.l = klein(e.l); x.a = alsListe(e.a); x.k = alsListe(e.k); x.typ = alsListe(e.typ);
    x.vf = alsListe(e.vf); x.logik = alsListe(e.logik); x.bed = alsListe(e.bed);
    x.kasusM = e.kasus ? M.kasusMaske(e.kasus) : 0;
    x.reR = e.re ? new RegExp('^(?:' + e.re + ')$', 'iu') : null;
    if (e.nicht) x.nicht = bereiteVor({ id: '_', muster: [e.nicht] }).muster[0];
    return x;
  });
  const erg = r.ergebnis || {};
  r.erg = Object.assign({}, erg);
  if (erg.kng && !String(erg.kng).startsWith('@')) r.erg.kngM = M.leseKNG(erg.kng);
  if (erg.kasus) r.erg.kasusM = M.kasusMaske(erg.kasus);
  return r;
}

const ABK_PRAEP = { 'in höhe von': { kasus: 'dat', bed: 'betrag' }, 'in verbindung mit': { kasus: 'dat' }, 'zu händen': { kasus: 'gen,dat' } };

/* ---------- Basis-Einträge aus Token ---------- */
function basisEintraege(tokens, lex) {
  const chart = tokens.map(() => []);
  tokens.forEach((tok, i) => {
    const neu = o => chart[i].push(Object.assign({ von: i, bis: i + 1, tok, punkte: 1 }, o));
    if (tok.art === 'WORT' || (tok.art === 'ABK' && tok.lang && !/\s/.test(tok.lang))) {
      const satzanfang = i === 0 || tokens[i - 1].art === 'SZ' && /[.:!?„"(]/.test(tokens[i - 1].t) || tok.zeilenanfang;
      let ls = lex.lesarten(tok.art === 'ABK' ? tok.n : tok.t).filter(l => {
        if (l.gross === true && !tok.gross) return false;
        if (l.gross === false && tok.gross && !satzanfang) return false;
        if (l.wa === 'N' && !tok.gross) return false;                         // Nomen (auch zusammengesetzte) werden groß geschrieben
        return true;
      });
      /* großgeschriebenes Wort mitten im Satz: Nomen-Lesart bevorzugen, Verb-/Adjektiv-Lesarten nur, wenn es keine Nomen gibt */
      if (tok.gross && !satzanfang && ls.some(l => l.wa === 'N' || l.wa === 'NAME' || l.wa === 'PRON')) {
        ls = ls.filter(l => ['N', 'NAME', 'PRON', 'ART'].includes(l.wa) || l.gross);
      } else if (tok.gross && !satzanfang && ls.length && !ls.some(l => l.gross)) {
        /* großgeschrieben mitten im Satz, aber nur Verb-/Adjektiv-Lesarten („Unterlagen“ ≠ unterlagen von unterliegen):
           Verben fallen weg, das Wort wird als unbekanntes Nomen gelesen */
        ls = ls.filter(l => l.wa === 'ADJ');
        neu({ art: 'N', unbekannt: true, lemma: tok.t, kng: M.ALLE, typ: ['abstrakt'], l: { wa: 'N', lemma: tok.t, kng: M.ALLE } });
      } else if (tok.gross && satzanfang && ls.length && ls.every(l => l.wa === 'V' || l.wa === 'ADJ')) {
        /* am Satzanfang: großgeschriebenes Wort ohne Nomen-Lesart, das kein Satzanfang-Verb (Sie-Form) sein kann → auch Nomen */
        neu({ art: 'N', unbekannt: true, lemma: tok.t, kng: M.ALLE, typ: ['abstrakt'], l: { wa: 'N', lemma: tok.t, kng: M.ALLE } });
      }
      for (const l of ls) neu({ art: l.wa, l, lemma: l.lemma, kng: l.kng, typ: l.typ, bed: l.bed, logik: l.logik, kasus: l.kasus, wert: l.wa === 'ZAHLWORT' ? { zahl: l.zahl } : undefined });
      if (!ls.length) {
        if (tok.gross) {
          neu({ art: 'N', unbekannt: true, lemma: tok.t, kng: M.ALLE, typ: ['abstrakt'], l: { wa: 'N', lemma: tok.t, kng: M.ALLE } });
          neu({ art: 'NAME', unbekannt: true, lemma: tok.t, kng: M.ALLE, l: { wa: 'NAME', lemma: tok.t } });
          /* am Satzanfang kann ein großgeschriebenes unbekanntes Wort auch ein Verb sein („Wirken Sie nicht mit, …“) */
          if (satzanfang) for (const g of rateVerb(tok.n)) if (g.vf === 'fin') neu({ art: 'V', lemma: g.lemma, unbekannt: true, geraten: true, l: Object.assign({ wa: 'V', lemma: g.lemma, geraten: true }, g) });
        } else {
          neu({ art: 'UNBEKANNT', lemma: tok.t, unbekannt: true });
          /* unbekanntes kleines Wort: an der Endung geratene Adjektiv- oder Verb-Lesart, damit der Satz nicht zerfällt */
          /* zwischen Begleiter und großgeschriebenem Wort steht ein Adjektiv („keinen neuen Antrag“) */
          const zwischen = /(e|en|em|er|es)$/.test(tok.n) && i > 0 && i + 1 < tokens.length && tokens[i + 1].gross &&
            lex.lesarten(tokens[i - 1].t).some(l => l.wa === 'ART');
          const adj = rateAdj(tok.n) || (zwischen ? tok.n.replace(/(e|en|em|er|es)$/, '') : null);
          if (adj) neu({ art: 'ADJ', lemma: adj, unbekannt: true, geraten: true, l: { wa: 'ADJ', lemma: adj, geraten: true, flex: { stark: M.ALLE, schwach: M.ALLE, gemischt: M.ALLE } } });
          /* „-enden“ ist mehrdeutig: ausstehenden (Adjektiv) / einsenden (Verb) → beide Lesarten */
          if (!adj || /enden$/.test(tok.n)) for (const g of rateVerb(tok.n)) neu({ art: 'V', lemma: g.lemma, unbekannt: true, geraten: true, l: Object.assign({ wa: 'V', lemma: g.lemma, geraten: true }, g) });
        }
      }
    } else if (tok.art === 'ABK') {
      neu({ art: 'ABK', lemma: tok.lang, wert: tok.lang });
      /* mehrwortige Abkürzungen, die wie eine Präposition wirken: „i. H. v.“ = „in Höhe von“, „i. V. m.“ */
      const p = ABK_PRAEP[String(tok.lang).toLowerCase()];
      if (p) neu(Object.assign({ art: 'PRAEP', lemma: tok.lang.toLowerCase(), kasus: M.kasusMaske(p.kasus), l: { wa: 'PRAEP', lemma: tok.lang.toLowerCase() } }, p.bed ? { bed: p.bed } : {}));
    } else {
      neu({ art: tok.art, wert: tok.wert || null, lemma: tok.t });
    }
  });
  return chart;
}

/* Adjektiv an typischer Endung raten (gesetzlichen, schriftlich, monatliche, ausstehenden, gezahlte, beglaubigter).
   „-igen“ mit Vorsilbe ist meist ein Verb (bestätigen, berücksichtigen), „-ten“ ohne ge- meist auch (bearbeiten). */
function rateAdj(w) {
  if (w.length < 6) return null;
  const end = '(e|en|em|er|es)';
  let m;
  /* Verneinung mit un- vor Partizip oder Adjektiv: unaufgefordert, ungeklärten, unverbindlich */
  if ((m = new RegExp('^(un(?:(?:ab|an|auf|aus|bei|ein|mit|nach|vor|zu)?ge.{2,}(?:t|en)|.{3,}(?:lich|bar|sam|haft|ig)))' + end + '?$').exec(w))) return m[1];
  if ((m = new RegExp('^(.{3,}(?:lich|isch|bar|haft|sam|los))' + end + '?$').exec(w))) return m[1];
  if ((m = new RegExp('^(.{3,}ig)' + end + '$').exec(w)) && !(m[2] === 'en' && /^(be|ver|er|ent|zer|ge|an|auf|aus|nach|vor|ein)/.test(w))) return m[1];
  if ((m = new RegExp('^(.{3,}(?:end|iv|ell|ös|är|ant|ent|al))' + end + '$').exec(w))) return m[1];
  if ((m = new RegExp('^(ge.{2,}t)' + end + '$').exec(w))) return m[1];
  /* Partizip mit Partikel als Adjektiv: angegebene, eingereichten, ausgefüllte, festgesetzten */
  if ((m = new RegExp('^((?:ab|an|auf|aus|bei|ein|fest|mit|nach|vor|zu|zurück|weiter|hinzu|vorher|bereit|frei)ge.{2,}(?:t|en))' + end + '$').exec(w))) return m[1];
  if ((m = /^((?:be|ver|er|ent|zer|über|unter).{2,}t)(e|em|er|es)$/.exec(w))) return m[1];
  return null;
}

const TEIL_ZU = /^(ab|an|auf|aus|bei|ein|fest|her|hin|mit|nach|vor|weg|zurück|zusammen|weiter|dar|bereit|frei|teil|fort|wieder|hinzu|heraus|offen|vorbei|statt|nieder|kund|gut|bekannt)zu(.{3,}(?:en|rn|ln))$/;
/* Infinitiv aus Stamm: änder → ändern, sammel → sammeln, reich → reichen */
const infVon = st => /[^aeiouäöü](er|el)$/.test(st) ? st + 'n' : st + 'en';
const TEIL_GE = /^(ab|an|auf|aus|bei|ein|fest|her|hin|hoch|mit|nach|vor|weg|zurück|zusammen|weiter|dar|bereit|frei|teil|fort|wieder|hinzu|heraus|offen|vorbei|statt|nieder|kund|gut|bekannt|wahr|zu)ge(.{2,}?)(?:e?t|en)$/;
function rateVerb(w) {
  const out = [];
  if (w.length < 4) return out;
  const z = TEIL_ZU.exec(w);
  if (z) { out.push({ vf: 'zuinf', lemma: z[1] + z[2], teil: z[1] }); return out; }
  /* Partizip II mit Partikel: eingereicht → einreichen, hochgeladen → hochladen */
  const p2 = TEIL_GE.exec(w);
  if (p2) { out.push({ vf: 'part2', lemma: p2[1] + infVon(p2[2]) }); return out; }
  /* untrennbare Vorsilbe + -t: bearbeitet (er bearbeitet / hat bearbeitet) */
  if (/^(be|ver|er|ent|zer|über|unter|miss)..+[^s]t$/.test(w)) {
    out.push({ vf: 'part2', lemma: infVon(w.replace(/e?t$/, '')) });
    out.push({ vf: 'fin', tempus: 'praes', modus: 'ind', pn: M.pn('3sg,2pl'), lemma: infVon(w.replace(/e?t$/, '')) });
    return out;
  }
  if (/ten$/.test(w)) {
    out.push({ vf: 'fin', tempus: 'praes', modus: 'ind', pn: M.pn('1pl,3pl'), lemma: w });
    out.push({ vf: 'inf', lemma: w });
    out.push({ vf: 'fin', tempus: 'praet', modus: 'ind', pn: M.pn('1pl,3pl'), lemma: w.slice(0, -3) + 'en' });
    if (/^(be|ver|er|ent|zer|über|unter|miss|hinter|wider)..+en$/.test(w)) out.push({ vf: 'part2', lemma: w, starkGeraten: true });   // erhalten, verboten
  }
  else if (/[^aeiouäöü](er|el)n$/.test(w)) { out.push({ vf: 'inf', lemma: w }); out.push({ vf: 'fin', tempus: 'praes', modus: 'ind', pn: M.pn('1pl,3pl'), lemma: w }); }   // sichern, handeln
  else if (/te$/.test(w)) out.push({ vf: 'fin', tempus: 'praet', modus: 'ind', pn: M.pn('1sg,3sg'), lemma: w.slice(0, -2) + 'en' });
  else if (/en$/.test(w)) {
    out.push({ vf: 'inf', lemma: w }); out.push({ vf: 'fin', tempus: 'praes', modus: 'ind', pn: M.pn('1pl,3pl'), lemma: w });
    /* untrennbare Vorsilbe: kann auch starkes Partizip sein (unterschrieben, entschieden) */
    if (/^(be|ver|er|ent|zer|über|unter|miss|hinter|wider)..+en$/.test(w)) out.push({ vf: 'part2', lemma: w, starkGeraten: true });
  }
  else if (/^ge.+t$/.test(w)) out.push({ vf: 'part2', lemma: infVon(w.slice(2).replace(/e?t$/, '')) });
  else if (/[^s]t$/.test(w)) out.push({ vf: 'fin', tempus: 'praes', modus: 'ind', pn: M.pn('3sg,2pl'), lemma: w.replace(/e?t$/, '') + 'en' });
  return out;
}

/* ---------- Muster gegen einen Eintrag prüfen ---------- */
function effektiveMaske(item, gruppe) {
  if (item.l && item.l.flex) return item.l.flex[(gruppe && gruppe.flex) || 'stark'];
  return item.kng == null ? M.ALLE : item.kng;
}

function passt(e, item, tokens) {
  if (e.w) {
    if (item.bis - item.von !== 1 || item.k) return false;
    const t = tokens[item.von];
    if (!e.w.includes(t.n) && !e.w.includes(t.t.toLowerCase())) return false;
  }
  if (e.a && !e.a.includes(item.art)) return false;
  if (e.k && !e.k.includes(item.id)) return false;
  if (e.l && !(item.lemma && e.l.includes(String(item.lemma).toLowerCase()))) return false;
  if (e.typ && !(item.typ && item.typ.some(t => e.typ.includes(t)))) return false;
  if (e.vf && !(item.l && e.vf.includes(item.l.vf))) return false;
  if (e.logik && !e.logik.includes(item.logik)) return false;
  if (e.bed && !e.bed.includes(item.bed)) return false;
  if (e.gross !== undefined && (item.bis - item.von !== 1 || !!tokens[item.von].gross !== e.gross)) return false;
  if (e.reR && !e.reR.test(textVon(tokens, item.von, item.bis))) return false;
  if (e.nicht && passt(e.nicht, item, tokens)) return false;
  return true;
}

function textVon(tokens, von, bis) {
  let s = '';
  for (let i = von; i < bis; i++) s += (i > von && tokens[i].von > tokens[i - 1].bis ? ' ' : '') + tokens[i].t;
  return s;
}

/** Alle Treffer einer Regel ab Position pos. Liefert [{bis, bindungen, gruppen, folge}] */
function treffer(regel, pos, chart, tokens) {
  const ergebnisse = [];
  const muster = regel.muster;
  const n = chart.length;

  function schritt(ei, p, bind, gruppen, folge, wiederholung) {
    if (ei === muster.length) { ergebnisse.push({ bis: p, bind, gruppen, folge }); return; }
    const e = muster[ei];
    /* überspringen, wenn optional (oder Wiederholung schon mindestens einmal erfüllt) */
    if (e.opt || wiederholung) schritt(ei + 1, p, bind, gruppen, folge, false);
    if (p >= n) return;
    for (const item of chart[p]) {
      if (!passt(e, item, tokens)) continue;
      let maske = null, g2 = gruppen;
      const label = e.kng;
      const brauchtMaske = label || e.kasusM || e.rektion;
      if (brauchtMaske) {
        const gr = label ? gruppen[label] : null;
        maske = effektiveMaske(item, gr);
        if (e.kasusM) maske &= e.kasusM;
        if (e.rektion) {
          const p0 = bind[e.rektion];
          const rek = p0 && (Array.isArray(p0) ? p0[0] : p0).kasus;
          if (rek) maske &= rek;
        }
        if (label) {
          if (gr) maske &= gr.maske;
          if (!maske) continue;
          const flex = (gr && gr.flex) || (item.l && item.l.artFlex) || null;
          g2 = Object.assign({}, gruppen, { [label]: { maske, flex } });
        } else if (!maske) continue;
      }
      let b2 = bind;
      if (e.name) {
        b2 = Object.assign({}, bind);
        if (e.mehr) b2[e.name] = (bind[e.name] || []).concat([item]);
        else b2[e.name] = item;
      }
      const f2 = folge.concat([{ item, maske, ei }]);
      if (e.mehr) schritt(ei, item.bis, b2, g2, f2, true);
      else schritt(ei + 1, item.bis, b2, g2, f2, false);
    }
  }
  schritt(0, pos, {}, {}, [], false);
  return ergebnisse.filter(r => r.bis > pos);
}

/* ---------- Werte aus Bindungen ---------- */
function pfad(item, teile) {
  let v;
  const [kopf, ...rest] = teile;
  if (kopf === undefined) v = item.wert != null ? item.wert : item.text;
  else if (item.wert && typeof item.wert === 'object' && kopf in item.wert) v = item.wert[kopf];
  else v = item[kopf];
  for (const t of rest) v = v == null ? v : v[t];
  return v;
}
function loese(vorlage, bind) {
  if (typeof vorlage === 'string' && vorlage.startsWith('$')) {
    const [name, ...teile] = vorlage.slice(1).split('.');
    const b = bind[name];
    if (b === undefined) return null;
    if (Array.isArray(b)) return b.map(x => pfad(x, teile));
    return pfad(b, teile);
  }
  if (Array.isArray(vorlage)) return vorlage.map(v => loese(v, bind));
  if (vorlage && typeof vorlage === 'object') {
    const o = {};
    for (const [k, v] of Object.entries(vorlage)) { const x = loese(v, bind); if (x !== null && x !== undefined) o[k] = x; }
    return o;
  }
  return vorlage;
}

function baueEintrag(regel, pos, t, tokens) {
  const erg = regel.erg;
  const kopf = erg.kopf ? t.bind[erg.kopf] : null;
  const kopfItem = Array.isArray(kopf) ? kopf[kopf.length - 1] : kopf;
  let kng = null;
  if (erg.kng && String(erg.kng).startsWith('@')) kng = t.gruppen[erg.kng.slice(1)] ? t.gruppen[erg.kng.slice(1)].maske : null;
  else if (erg.kngM) kng = erg.kngM;
  else if (erg.koord) {
    /* Aufzählung: gemeinsamer Kasus aller Glieder, immer Mehrzahl */
    let kas = M.kasusMaske('*');
    for (const x of t.folge) if (x.item.art === 'NP' || x.item.art === 'N') kas &= x.item.kng == null ? M.ALLE : x.item.kng;
    kng = 0;
    for (const k of M.KASUS) if (kas & M.KASUS_MASKE[k]) kng |= M.kng(k, 'pl');
  }
  else if (kopfItem) {
    const f = t.folge.find(x => x.item === kopfItem);
    kng = f && f.maske != null ? f.maske : effektiveMaske(kopfItem, null);
  }
  const laenge = t.bis - pos;
  const item = {
    id: regel.id, art: erg.art || regel.art || regel.id, von: pos, bis: t.bis, kng,
    lemma: erg.lemma ? loese(erg.lemma, t.bind) : kopfItem ? kopfItem.lemma : null,
    typ: erg.typ ? alsListe(erg.typ) : kopfItem ? kopfItem.typ : null,
    bed: erg.bed || (kopfItem ? kopfItem.bed : null),
    logik: erg.logik || null,
    kasus: erg.kasusM || null,
    l: erg.vf ? Object.assign({}, kopfItem && kopfItem.l, { vf: erg.vf }) : kopfItem ? kopfItem.l : null,
    kinder: t.folge.map(x => x.item),
    bind: t.bind,
    punkte: laenge * laenge * (regel.gewicht || 1),
    stufe: regel.stufe
  };
  item.text = textVon(tokens, pos, t.bis);
  item.wert = erg.wert ? loese(erg.wert, t.bind) : null;
  if (kopfItem && kopfItem.unbekannt) item.unbekannt = true;
  return item;
}

const schluessel = it => [it.id, it.von, it.bis, it.kng, it.lemma, JSON.stringify(it.wert)].join('|');

/** Rechnet alle Ketten über einen Abschnitt. Gibt das Chart (Liste je Startposition) zurück. */
function rechne(tokens, lex, regeln) {
  const chart = basisEintraege(tokens, lex);
  for (const it of chart.flat()) it.text = textVon(tokens, it.von, it.bis);
  const gesehen = new Set(chart.flat().map(schluessel));
  const stufen = [...new Set(regeln.map(r => r.stufe))].sort((a, b) => a - b);
  for (const s of stufen) {
    const rs = regeln.filter(r => r.stufe === s);
    for (let runde = 0; runde < 4; runde++) {
      let neu = 0;
      for (const r of rs) {
        for (let p = 0; p < tokens.length; p++) {
          if (!r.muster.length) continue;
          for (const t of treffer(r, p, chart, tokens)) {
            const it = baueEintrag(r, p, t, tokens);
            const k = schluessel(it);
            if (gesehen.has(k)) continue;
            gesehen.add(k);
            chart[p].push(it);
            neu++;
          }
        }
      }
      if (!neu) break;
    }
  }
  return chart;
}

/** Beste Abdeckung: Folge von Spannen, die den Abschnitt lückenlos abdeckt und die Summe der Punkte maximiert.
    Je Spanne werden alle Einträge mit genau dieser Spanne behalten (Lesarten), sortiert nach Punkten. */
function besteAbdeckung(chart) {
  const n = chart.length;
  const best = new Array(n + 1).fill(-Infinity);
  const zurueck = new Array(n + 1).fill(null);
  best[0] = 0;
  const nachEnde = Array.from({ length: n + 1 }, () => []);
  for (const l of chart) for (const it of l) nachEnde[it.bis].push(it);
  for (let j = 1; j <= n; j++) {
    for (const it of nachEnde[j]) {
      const v = best[it.von] + it.punkte;
      if (v > best[j] || (v === best[j] && zurueck[j] && it.stufe > (zurueck[j].stufe || 0))) { best[j] = v; zurueck[j] = it; }
    }
  }
  const stuecke = [];
  for (let j = n; j > 0;) {
    const it = zurueck[j];
    const alle = chart[it.von].filter(x => x.bis === it.bis && x.punkte === it.punkte).sort((a, b) => (b.stufe || 0) - (a.stufe || 0));
    stuecke.unshift({ von: it.von, bis: it.bis, art: it.art, lesarten: alle, text: it.text });
    j = it.von;
  }
  return stuecke;
}

/* ---------- Prüfung einer Ketten-Datei ---------- */
function pruefeKettenDatei(inhalt, eng) {
  const out = [];
  const F = t => out.push({ art: 'fehler', text: t }), W = t => out.push({ art: 'warnung', text: t });
  if (!inhalt.bereich) F('Feld „bereich“ fehlt');
  if (!Array.isArray(inhalt.ketten)) { F('Feld „ketten“ muss eine Liste sein'); return out; }
  const ids = new Set();
  for (const k of inhalt.ketten) {
    const wo = k.id || '?';
    for (const f of Object.keys(k)) if (!KETTEN_FELDER.includes(f)) F(`${wo}: unbekanntes Feld „${f}“`);
    if (!k.id || !/^[A-Z0-9_]+$/.test(k.id)) F(`${wo}: id muss GROSS_MIT_UNTERSTRICH sein`);
    if (ids.has(k.id)) F(`${wo}: id doppelt`);
    ids.add(k.id);
    if (!k.beschreibung) W(`${wo}: beschreibung fehlt`);
    if (!Array.isArray(k.muster) || !k.muster.length) { F(`${wo}: muster fehlt`); continue; }
    k.muster.forEach((e, i) => {
      for (const f of Object.keys(e)) if (!ELEMENT_FELDER.includes(f)) F(`${wo}: muster[${i}] unbekanntes Feld „${f}“`);
      if (e.kasus) try { M.kasusMaske(e.kasus); } catch (x) { F(`${wo}: muster[${i}] ${x.message}`); }
    });
    for (const f of Object.keys(k.ergebnis || {})) if (!ERGEBNIS_FELDER.includes(f)) F(`${wo}: ergebnis unbekanntes Feld „${f}“`);
    if (!(k.beispiele || []).length) W(`${wo}: keine beispiele`);
    for (const b of k.beispiele || []) {
      const r = eng.findeKette(b, k.id);
      if (!r.ganz && r.unbekannt && r.unbekannt.length) W(`${wo}: Beispiel „${b}“ nicht prüfbar – Wort fehlt im Lexikon: ${r.unbekannt.join(', ')}`);
      else if (!r.ganz) F(`${wo}: Beispiel „${b}“ wird nicht als ganze Kette erkannt${r.teil ? ' (nur „' + r.teil + '“)' : ''}`);
    }
    for (const b of k.gegenbeispiele || []) {
      const r = eng.findeKette(b, k.id);
      if (r.ganz && r.unbekannt && r.unbekannt.length) W(`${wo}: Gegenbeispiel „${b}“ nicht prüfbar – Wort fehlt im Lexikon: ${r.unbekannt.join(', ')}`);
      else if (r.ganz) F(`${wo}: Gegenbeispiel „${b}“ wird fälschlich als Kette erkannt`);
    }
  }
  return out;
}

module.exports = { bereiteVor, rechne, besteAbdeckung, pruefeKettenDatei, textVon, KETTEN_FELDER, ELEMENT_FELDER, ERGEBNIS_FELDER };
