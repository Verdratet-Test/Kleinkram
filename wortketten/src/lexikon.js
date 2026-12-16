'use strict';
/* Lexikon und Formenbildung.
   Im Lexikon steht nur die Grundform mit wenigen Angaben (Genus, Plural, starke Verbformen …).
   Alle anderen Formen werden hier berechnet und in einen Index Form → Lesarten geschrieben.
   Unbekannte Zusammensetzungen („Mitwirkungspflichtverletzung“) werden in bekannte Teile zerlegt;
   das letzte Teil (Kopf) bestimmt Genus, Kasus und Bedeutungstyp. */

const M = require('./merkmale.js');

const WORTARTEN = ['N', 'V', 'ADJ', 'ADV', 'PRAEP', 'ART', 'PRON', 'KONJ', 'SUBJ', 'PTK', 'NEG', 'ZAHLWORT', 'WENDUNG', 'NAME'];
const TYPEN = ['person', 'behoerde', 'organisation', 'dokument', 'geld', 'leistung', 'zeit', 'verfahren', 'recht', 'pflicht',
  'ort', 'wohnung', 'arbeit', 'gesundheit', 'familie', 'information', 'sache', 'handlung', 'abstrakt'];
const ROLLEN = ['agens', 'thema', 'empfaenger', 'quelle', 'inhalt', 'zweck', 'ort', 'zeit', 'betrag', 'grund', 'bezug', 'partner', 'mittel', 'ziel'];
const LOGIK = ['bedingung', 'bedingung_neg', 'einschraenkung', 'grund', 'zweck', 'folge', 'folge_sonst', 'gegensatz', 'alternative',
  'und', 'inhalt', 'inhalt_frage', 'zeit_vor', 'zeit_nach', 'zeit_bis', 'zeit_ab', 'zeit_gleich', 'dauer', 'vergleich', 'mittel',
  'einraeumung', 'korrektur', 'relativ', 'bitte', 'negation', 'noch_nicht', 'nicht_mehr', 'bereits', 'wiederholung', 'sofort',
  'optional', 'nur', 'auch', 'hinweis', 'zusatz', 'ausnahme', 'spaetestens', 'fruehestens', 'unsicher', 'periode', 'ohne', 'ersatz'];

const UNTRENNBAR = /^(be|ge|er|ver|zer|ent|emp|miss|hinter|wider|über|unter|voll|durch)/;

/* ---------- Adjektiv-Endungen (stark / schwach / gemischt) ---------- */
const ADJ_TAB = {
  stark: { e: 'nom.f akk.f nom.pl akk.pl', en: 'gen.m akk.m gen.n dat.pl', er: 'nom.m gen.f dat.f gen.pl', es: 'nom.n akk.n', em: 'dat.m dat.n' },
  schwach: { e: 'nom.m nom.f akk.f nom.n akk.n', en: 'gen.m dat.m akk.m gen.f dat.f gen.n dat.n *.pl' },
  gemischt: { e: 'nom.f akk.f', en: 'gen.m dat.m akk.m gen.f dat.f gen.n dat.n *.pl', er: 'nom.m', es: 'nom.n akk.n' }
};
const ADJ_MASKEN = {};
for (const [fl, tab] of Object.entries(ADJ_TAB)) for (const [end, s] of Object.entries(tab)) {
  (ADJ_MASKEN[end] = ADJ_MASKEN[end] || { stark: 0, schwach: 0, gemischt: 0 })[fl] = M.leseKNG(s);
}

function adjStamm(g, stamm) {
  if (stamm) return stamm;
  if (/e$/.test(g)) return g.slice(0, -1);
  if (/el$/.test(g)) return g.slice(0, -2) + 'l';
  if (/(au|eu)er$/.test(g)) return g.slice(0, -2) + 'r';
  return g;
}
/** → [[form, {stark, schwach, gemischt}], …] */
function adjFormen(g, stamm) {
  const s = adjStamm(g, stamm);
  return Object.entries(ADJ_MASKEN).map(([end, flex]) => [s + end, flex]);
}

/* ---------- Nomen ---------- */
function liste(x) { return x == null ? [] : (Array.isArray(x) ? x : String(x).split(',')).map(s => s.trim()).filter(Boolean); }

function genitivStandard(g) {
  if (/nis$/.test(g)) return [g + 'ses'];
  if (/(s|ß|x|z)$/.test(g)) return [g + 'es'];
  if (/(e|el|er|en|em|chen|lein|ling|ig|um|o|a|i|y|ent|ant)$/.test(g)) return [g + 's'];
  return [g + 's', g + 'es'];
}
/* Dativ Plural: -n anhängen, außer bei -n/-s und bei Abkürzungen (Kfz, BIC) */
const dativPlural = pl => /[nsaiouy]$/.test(pl) || /.[A-ZÄÖÜ]/.test(pl) ? pl : pl + 'n';

/** → [[form, kngMaske, flex?], …]  (flex nur bei adjektivisch gebeugten Nomen wie „der Berechtigte“) */
function nomenFormen(e) {
  const out = [];
  const add = (f, s) => out.push([f, M.leseKNG(s)]);
  const g = e.g;
  if (e.adj) {
    for (const [f, flex] of adjFormen(g)) out.push([f, flex.stark | flex.schwach | flex.gemischt, flex]);
    return out;
  }
  const kl = e.genus;
  if (!e.nur_pl) {
    if (e.schwach) {
      const obl = e.obl || (g.endsWith('e') ? g + 'n' : g + 'en');
      add(g, 'nom.' + kl);
      if (e.gen) { add(obl, 'dat,akk.' + kl); for (const gen of liste(e.gen)) add(gen, 'gen.' + kl); }   // der Name – des Namens
      else add(obl, 'gen,dat,akk.' + kl);
      if (!e.pl && !e.nur_sg) add(obl, '*.pl');
    } else if (kl === 'f') {
      add(g, '*.f');
    } else {
      add(g, 'nom,dat,akk.' + kl);
      for (const gen of (e.gen ? liste(e.gen) : genitivStandard(g))) add(gen, 'gen.' + kl);
    }
  }
  const pl = e.nur_pl ? g : (e.pl && e.pl !== '-' ? e.pl : null);
  if (pl && !e.nur_sg) {
    for (const p of liste(pl)) {
      add(p, 'nom,gen,akk.pl');
      /* unveränderter Plural ohne -el/-er/-en („der Cent – die Cent“) bekommt kein Dativ-n */
      add(p === g && !/(el|er|en)$/.test(p) ? p : dativPlural(p), 'dat.pl');
    }
  }
  return out;
}

/* ---------- Verben ---------- */
const PN_NAMEN = M.PN;

function verbStamm(basis) {
  if (/(el|er)n$/.test(basis)) return { stamm: basis.slice(0, -1), elern: true };
  if (/en$/.test(basis)) return { stamm: basis.slice(0, -2) };
  if (/n$/.test(basis)) return { stamm: basis.slice(0, -1) };                     // tun → tu
  return { stamm: basis };
}
const brauchtE = st => /[dt]$/.test(st) || (/([^aeiouäöülrhmn]|ch)[mn]$/.test(st) && !/(mm|nn)$/.test(st));
const zischt = st => /(s|ß|x|z)$/.test(st);

/** Formen der Grundform ohne Verbpartikel: {fin:[[form, tempus, modus, pn]], inf, part2} */
function verbBasisFormen(basis, e) {
  const { stamm, elern } = verbStamm(basis);
  const ee = !elern && brauchtE(stamm);
  const st = e.stark || {};
  const fin = [];
  const push = (f, tempus, modus, pn) => fin.push([f, tempus, modus, pn]);
  /* Präsens */
  push(elern ? stamm.replace(/e([lr])$/, '$1') + 'e' : stamm + 'e', 'praes', 'ind', '1sg');
  if (elern) push(stamm + 'e', 'praes', 'ind', '1sg');
  let p3 = st.praes3 || (stamm + (ee ? 'et' : 't'));
  let p2 = st.praes2;
  if (!p2) {
    if (!st.praes3) p2 = stamm + (ee ? 'est' : zischt(stamm) ? 't' : 'st');
    else if (/t$/.test(stamm) && !/et$/.test(p3)) p2 = p3 + 'st';
    else if (/(s|ß|z)t$/.test(p3)) p2 = p3;
    else p2 = p3.replace(/t$/, '') + 'st';
  }
  push(p2, 'praes', 'ind', '2sg');
  push(p3, 'praes', 'ind', '3sg');
  push(basis, 'praes', 'ind', '1pl,3pl');
  push(stamm + (ee ? 'et' : 't'), 'praes', 'ind', '2pl');
  /* Konjunktiv I (nur 3sg, in Bescheiden selten: „er habe“) */
  push(stamm + 'e', 'praes', 'konj1', '1sg,3sg');
  /* Präteritum */
  if (st.praet) {
    const p = st.praet;
    if (/te$/.test(p)) {
      push(p, 'praet', 'ind', '1sg,3sg'); push(p + 'st', 'praet', 'ind', '2sg'); push(p + 'n', 'praet', 'ind', '1pl,3pl'); push(p + 't', 'praet', 'ind', '2pl');
    } else {
      const e2 = /[sßdtz]$/.test(p) ? 'e' : '';
      push(p, 'praet', 'ind', '1sg,3sg'); push(p + e2 + 'st', 'praet', 'ind', '2sg'); push(p + 'en', 'praet', 'ind', '1pl,3pl'); push(p + e2 + 't', 'praet', 'ind', '2pl');
    }
    if (st.konj2) push(st.konj2, 'praet', 'konj2', '1sg,3sg'), push(st.konj2 + 'n', 'praet', 'konj2', '1pl,3pl');
  } else {
    const p = stamm + (ee ? 'ete' : 'te');
    push(p, 'praet', 'ind', '1sg,3sg'); push(p + 'st', 'praet', 'ind', '2sg'); push(p + 'n', 'praet', 'ind', '1pl,3pl'); push(p + 't', 'praet', 'ind', '2pl');
    push(p, 'praet', 'konj2', '1sg,3sg');
  }
  /* Partizip II */
  let part2 = st.part2;
  if (!part2) {
    const ohneGe = e.ge === false || (e.ge !== true && (UNTRENNBAR.test(basis) || /ieren$/.test(basis)));
    part2 = (ohneGe ? '' : 'ge') + stamm + (ee ? 'et' : 't');
  }
  return { fin, inf: basis, part2, part1: basis + 'd' };
}

function leseVerbMerkmale(s) {
  const r = { vf: null, tempus: null, modus: null, pn: 0 };
  for (const w of String(s).split(/\s+/)) {
    if (['fin', 'inf', 'zuinf', 'part2', 'imp'].includes(w)) r.vf = w;
    else if (['praes', 'praet'].includes(w)) r.tempus = w;
    else if (['ind', 'konj1', 'konj2'].includes(w)) r.modus = w;
    else if (w) r.pn |= M.pn(w);
  }
  return r;
}

/* ---------- Lexikon bauen ---------- */
class Lexikon {
  constructor() {
    this.index = new Map();          // form (klein) → [Lesart]
    this.eintraege = [];
    this.nachLemma = new Map();      // lemma (klein) → [Eintrag]
    this.wendungen = new Map();      // verb-lemma → [Wendung]
    this.fehler = [];
    this.kompositaCache = new Map();
  }

  neu(form, lesart) {
    const k = form.toLowerCase();
    let l = this.index.get(k);
    if (!l) this.index.set(k, l = []);
    /* gleiche Lesart mit anderer Person/Kasus-Maske zusammenführen */
    const gleich = l.find(x => x.e === lesart.e && x.wa === lesart.wa && x.vf === lesart.vf && x.tempus === lesart.tempus &&
      x.modus === lesart.modus && x.teil === lesart.teil && !!x.getrennt === !!lesart.getrennt && !!x.flex === !!lesart.flex &&
      x.lemma === lesart.lemma && x.part === lesart.part && !lesart.flex);
    if (gleich) {
      if (lesart.kng) gleich.kng = (gleich.kng || 0) | lesart.kng;
      if (lesart.pn) gleich.pn = (gleich.pn || 0) | lesart.pn;
      return;
    }
    l.push(lesart);
  }

  fuegeHinzu(e, quelle) {
    e.quelle = quelle;
    this.eintraege.push(e);
    const lk = (e.g || e.verb || '').toLowerCase();
    if (lk) { if (!this.nachLemma.has(lk)) this.nachLemma.set(lk, []); this.nachLemma.get(lk).push(e); }
    const basis = { lemma: e.g, wa: e.wa, e };
    if (e.typ) basis.typ = liste(e.typ);
    if (e.bed) basis.bed = e.bed;
    if (e.logik) basis.logik = e.logik;
    switch (e.wa) {
      case 'N':
        for (const [f, kng, flex] of nomenFormen(e)) this.neu(f, Object.assign({}, basis, { kng }, flex ? { flex } : {}));
        break;
      case 'NAME':
        this.neu(e.g, Object.assign({}, basis, { kng: e.genus ? M.leseKNG('*.' + e.genus) : M.ALLE }));
        break;
      case 'ADJ':
        this.neu(e.g, Object.assign({}, basis, { praed: true }));
        for (const [f, flex] of adjFormen(e.g, e.stamm)) this.neu(f, Object.assign({}, basis, { flex }));
        break;
      case 'V': this.verb(e, basis); break;
      case 'ART': case 'PRON':
        for (const [f, v] of Object.entries(e.formen || {})) {
          const o = typeof v === 'string' ? { kng: v } : v;
          const l = Object.assign({}, basis, { kng: M.leseKNG(o.kng) });
          if (o.pn || e.pn) l.pn = M.pn(o.pn || e.pn);
          if (o.ref || e.ref) l.ref = o.ref || e.ref;
          if (e.flexion) l.artFlex = e.flexion;
          if (e.neg) l.neg = true;
          if (e.def) l.def = true;
          if (e.besitz) l.besitz = e.besitz;
          if (e.rel) l.rel = true;
          if (e.gross !== undefined) l.gross = e.gross;
          this.neu(f, l);
        }
        break;
      case 'PRAEP': {
        const l = Object.assign({}, basis, { kasus: M.kasusMaske(e.kasus) });
        if (e.praep) { l.praep = e.praep; l.kng = M.leseKNG(e.kng); l.artFlex = 'schwach'; }
        this.neu(e.g, l);
        break;
      }
      case 'WENDUNG': {
        const v = e.verb.toLowerCase();
        if (!this.wendungen.has(v)) this.wendungen.set(v, []);
        this.wendungen.get(v).push(e);
        break;
      }
      case 'ZAHLWORT':
        this.neu(e.g, Object.assign({}, basis, { zahl: e.zahl }));
        break;
      default:
        this.neu(e.g, basis);
    }
  }

  verb(e, basis) {
    const teil = e.teil || '';
    if (teil && !e.g.startsWith(teil)) { this.fehler.push(`${e.g}: Partikel „${teil}“ steht nicht am Anfang`); return; }
    const basisForm = e.g.slice(teil.length);
    const add = (f, o) => this.neu(f, Object.assign({}, basis, o));
    if (e.formen) {
      for (const [f, s] of Object.entries(e.formen)) {
        for (const merk of String(s).split('|')) {
          const r = leseVerbMerkmale(merk);
          add(f, { vf: r.vf, tempus: r.tempus || undefined, modus: r.modus || undefined, pn: r.pn || undefined });
        }
      }
      if (!e.vollstaendig) { /* explizite Formen ergänzen nur */ }
      if (e.vollstaendig) return;
    }
    const F = verbBasisFormen(basisForm, e);
    for (const [f, tempus, modus, pns] of F.fin) {
      const pn = M.pn(pns);
      if (teil) {
        add(f, { vf: 'fin', tempus, modus, pn, teil, getrennt: true });
        add(teil + f, { vf: 'fin', tempus, modus, pn, verbunden: true });
      } else add(f, { vf: 'fin', tempus, modus, pn });
    }
    add(e.g, { vf: 'inf' });
    if (teil) add(teil + 'zu' + basisForm, { vf: 'zuinf' });
    const part2 = teil + F.part2;
    add(part2, { vf: 'part2' });
    /* Partizipien als Adjektive: „die eingereichten Unterlagen“, „der ausstehende Betrag“ */
    for (const [f, flex] of adjFormen(part2)) this.neu(f, { lemma: part2, wa: 'ADJ', flex, vonVerb: e.g, part: 2, e });
    for (const [f, flex] of adjFormen(teil + F.part1)) this.neu(f, { lemma: teil + F.part1, wa: 'ADJ', flex, vonVerb: e.g, part: 1, e });
    this.neu(part2, { lemma: part2, wa: 'ADJ', praed: true, vonVerb: e.g, part: 2, e });
    /* Imperativ (Sie-Form = 3pl, also schon da) */
  }

  /** Lesarten einer Wortform; bei unbekannten Wörtern Zerlegung in Teile */
  lesarten(form) {
    const k = form.toLowerCase();
    const l = this.index.get(k);
    if (l) return l;
    return this.kompositum(form) || [];
  }

  kompositum(form) {
    const k = form.toLowerCase();
    if (this.kompositaCache.has(k)) return this.kompositaCache.get(k);
    let r = null;
    /* Bindestrich: „SGB-II-Leistungen“ → Kopf „Leistungen“ */
    if (k.includes('-')) {
      const kopf = k.slice(k.lastIndexOf('-') + 1);
      const ls = (this.index.get(kopf) || []).filter(x => x.wa === 'N');
      if (ls.length) r = ls.map(x => Object.assign({}, x, { lemma: form.slice(0, form.lastIndexOf('-') + 1) + x.lemma, komp: [form.slice(0, k.lastIndexOf('-')), x.lemma] }));
    }
    if (!r) {
      const z = this.zerlege(k, 0);
      if (z) {
        const kopfForm = z.teile[z.teile.length - 1];
        const ls = (this.index.get(kopfForm) || []).filter(x => x.wa === 'N' || (x.wa === 'ADJ' && z.teile.length > 1));
        const vorne = k.slice(0, k.length - kopfForm.length);
        r = ls.map(x => {
          const lemma = form.slice(0, vorne.length) + x.lemma.toLowerCase();
          return Object.assign({}, x, { lemma: lemma.charAt(0).toUpperCase() + lemma.slice(1), komp: z.teile, kopf: x.lemma });
        });
        if (!r.length) r = null;
      }
    }
    this.kompositaCache.set(k, r);
    return r;
  }

  /** Zerlegt ein kleingeschriebenes Wort in bekannte Teile. Kosten = Zahl der Teile (+0,5 je Fuge); kleinste Kosten gewinnen. */
  zerlege(w, tiefe) {
    if (tiefe > 3 || w.length < 6) return null;
    let best = null;
    for (let i = 3; i <= w.length - 3; i++) {
      const kopf = w.slice(i);
      const kopfLs = this.index.get(kopf);
      if (!kopfLs || !kopfLs.some(x => x.wa === 'N' || (tiefe === 0 && x.wa === 'ADJ' && x.flex))) continue;
      const vorne = w.slice(0, i);
      for (const [fuge, kosten] of [['', 0], ['s', 0.5], ['es', 0.5], ['n', 0.5], ['en', 0.5], ['e', 0.7], ['er', 0.7], ['-', 0]]) {
        if (fuge && !vorne.endsWith(fuge)) continue;
        const stamm = fuge ? vorne.slice(0, -fuge.length) : vorne;
        if (stamm.length < 3) continue;
        let teile = null, k = 0;
        if (this.bekanntesBestimmungswort(stamm)) { teile = [stamm]; k = 1; }
        else { const z = this.zerlege(stamm, tiefe + 1); if (z) { teile = z.teile; k = z.kosten; } }
        if (!teile) continue;
        const gesamt = k + 1 + kosten;
        if (!best || gesamt < best.kosten) best = { teile: [...teile, kopf], kosten: gesamt };
      }
    }
    return best;
  }

  bekanntesBestimmungswort(s) {
    const ls = this.index.get(s);
    if (ls && ls.some(x => x.wa === 'N' || x.wa === 'ADJ' || x.wa === 'ZAHLWORT' || x.wa === 'NAME')) return true;
    /* weggefallenes -e: „Sprach|kurs“ (Sprache), „Schul|pflicht“ (Schule) */
    const le = this.index.get(s + 'e');
    if (le && le.some(x => x.wa === 'N' && x.lemma && x.lemma.toLowerCase() === s + 'e')) return true;
    const v = this.index.get(s + 'en') || this.index.get(s + 'n');   // Verbstamm: „Wohn|geld“, „Zahl|tag“
    return !!(v && v.some(x => x.wa === 'V' && x.vf === 'inf'));
  }
}

/** Baut das Lexikon aus Datendateien: [{datei, inhalt:{bereich, eintraege:[…]}}] */
function baueLexikon(dateien) {
  const lex = new Lexikon();
  for (const { datei, inhalt } of dateien) {
    for (const e of inhalt.eintraege || []) lex.fuegeHinzu(e, datei);
  }
  /* Grundverben aus Partikelverben ableiten: kennt das Lexikon „auszahlen“, aber nicht „zahlen“, werden die Formen
     von „zahlen“ aus denen von „auszahlen“ gewonnen (gleiche Flexion, ohne Partikel). Bedeutung bleibt offen. */
  for (const e of lex.eintraege.slice()) {
    if (e.wa !== 'V' || !e.teil || e.formen) continue;
    const g = e.g.slice(e.teil.length);
    if (g.length < 4 || (lex.nachLemma.get(g.toLowerCase()) || []).some(x => x.wa === 'V')) continue;
    const abg = { g, wa: 'V', abgeleitet: e.g, beschreibung: 'Grundverb, abgeleitet aus ' + e.g };
    for (const f of ['stark', 'ge']) if (e[f] !== undefined) abg[f] = e[f];   // hilfs nicht: nachziehen (sein) ≠ ziehen (haben)
    lex.fuegeHinzu(abg, 'abgeleitet');
  }
  return lex;
}

module.exports = { baueLexikon, Lexikon, nomenFormen, verbBasisFormen, adjFormen, WORTARTEN, TYPEN, ROLLEN, LOGIK, ADJ_MASKEN, liste };
