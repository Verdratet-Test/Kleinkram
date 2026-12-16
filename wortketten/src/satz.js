'use strict';
/* Satzlogik: aus den Wortketten eines Abschnitts werden Teilsätze, aus jedem Teilsatz ein Bedeutungsrahmen.
   1. Teilsätze: Trennung an Komma/Semikolon, Einordnung als Hauptsatz (HS), Nebensatz (NS), Relativsatz (REL),
      zu-Infinitiv (ZU) oder Bruchstück (ohne Verb); Bruchstücke werden angehängt.
   2. Verbkomplex: finites Verb (Position, Kongruenz, Partikel), Satzklammer, Hilfs- und Modalverben → Tempus, Passiv, Modaloperator.
   3. Verneinung und Modaloperator ergeben zusammen die Modalität (Tabelle MODAL_TAB).
   4. Rollen: alle Zuordnungen der Nominal- und Präpositionalgruppen zu den Plätzen der Verbrahmen werden bewertet;
      die beste gewinnt (Kasus = Bitmaske, Bedeutungstyp = Bonus). Gleichstand verschiedener Bedeutungen → als unsicher markiert.
   5. Verknüpfung: Bedingung, Folge, Zweck, Inhalt, Alternative, Relativsatz, Steuerung (wer den zu-Satz ausführt). */

const M = require('./merkmale.js');

const TEILE = new Set(['ab', 'an', 'auf', 'aus', 'bei', 'ein', 'fest', 'her', 'hin', 'los', 'mit', 'nach', 'vor', 'weg', 'zu', 'zurück',
  'zusammen', 'weiter', 'dar', 'bereit', 'frei', 'statt', 'teil', 'fort', 'nieder', 'wieder', 'hinzu', 'heraus', 'herein', 'hinaus',
  'vorbei', 'entgegen', 'um', 'durch', 'über', 'unter', 'offen', 'fern', 'kund', 'wahr', 'hoch', 'stand', 'gut', 'zurecht', 'nahe', 'bekannt', 'fehl', 'gegenüber', 'voran', 'vorweg', 'vorher', 'nach', 'abhanden']);
const HILFS = new Set(['sein', 'haben', 'werden']);
/* Verben mit eingebauter Verneinung („etwas nicht tun“) */
const NEG_VERBEN = new Set(['versäumen', 'vergessen', 'verpassen', 'unterlassen']);
/* sein + zu mit diesen Verben heißt „man kann erkennen/annehmen“ */
const SEIN_ZU_FESTSTELLUNG = new Set(['entnehmen', 'ersehen', 'erkennen', 'erwarten', 'befürchten', 'vermuten', 'annehmen', 'feststellen', 'sehen', 'lesen', 'verstehen', 'rechnen', 'bezweifeln', 'beobachten']);

/* Modaloperator × Verneinung → Modalität */
const MODAL_TAB = {
  muessen: ['pflicht', 'keine_pflicht'],
  haben_zu: ['pflicht', 'keine_pflicht'],
  sein_zu: ['pflicht', 'keine_pflicht'],
  brauchen: ['pflicht', 'keine_pflicht'],
  duerfen: ['erlaubnis', 'verbot'],
  koennen: ['moeglichkeit', 'unmoeglich'],
  sollen: ['pflicht', 'verbot'],
  wollen: ['wunsch', 'wunsch'],
  moegen: ['wunsch', 'wunsch'],
  imperativ: ['aufforderung', 'verbot'],
  aufforderung: ['aufforderung', 'verbot'],
  pflicht: ['pflicht', 'verbot'],
  erlaubnis: ['erlaubnis', 'verbot'],
  moeglichkeit: ['moeglichkeit', 'unmoeglich'],
  empfehlung: ['empfehlung', 'verbot'],
  futur: ['ankuendigung', 'ankuendigung'],
  ankuendigung: ['ankuendigung', 'ankuendigung'],
  bereitschaft: ['bereitschaft', 'bereitschaft'],
  versuch: ['versuch', 'versuch'],
  tatsache: ['tatsache', 'tatsache'],
  /* prädikatives Adjektiv „erforderlich/notwendig/nötig“; die Verneinung bleibt sichtbar (für „Es ist nicht erforderlich, … zu …“) */
  adj_pflicht: ['pflicht', 'keine_pflicht'],
  feststellung: ['tatsache', 'tatsache']
};
/* Diese Modalitäten nehmen die Verneinung in sich auf (müssen nicht = keine Pflicht). Bei den anderen bleibt „negiert“. */
const SCHLUCKT_NEG = new Set(['muessen', 'haben_zu', 'sein_zu', 'brauchen', 'duerfen', 'koennen', 'sollen', 'imperativ', 'aufforderung', 'pflicht', 'erlaubnis', 'moeglichkeit', 'empfehlung']);

const STEUER_BITTE = new Set(['bitten', 'auffordern', 'ersuchen']);
/* Handlungen, die eine Behörde mit dem Brief ankündigt / vornimmt */
const BEHOERDEN_HANDLUNG = new Set(['ablehnen', 'bewilligen', 'aufheben_ungueltig', 'festsetzen', 'zahlen', 'erstatten', 'einstellen_beenden', 'kürzen',
  'zurückfordern', 'vollstrecken', 'mahnen', 'prüfen', 'senden', 'überweisen', 'entscheiden', 'anrechnen', 'verlängern', 'mitteilen', 'gewähren', 'auszahlen', 'nachzahlen', 'berechnen', 'erheben']);

const BEGLEIT_NEG_BEZUG = new Set(['rechtzeitig', 'vollständig', 'fristgerecht', 'fristgemäß', 'ausreichend', 'richtig', 'korrekt', 'pünktlich', 'persönlich', 'mehr', 'nur', 'erneut', 'nochmals', 'wieder', 'sofort']);

/* ---------- Hilfen ---------- */
const istSZ = (st, z) => st.lesarten[0].art === 'SZ' && (!z || z.includes(st.text));
const L0 = st => st.lesarten[0];
const hat = (st, pred) => st.lesarten.some(pred);
const finLesarten = st => st.bis - st.von === 1 ? st.lesarten.filter(l => l.art === 'V' && l.l && l.l.vf === 'fin') : [];
const verbLesarten = st => st.lesarten.filter(l => (l.art === 'V' && l.l) || l.art === 'ZUINF');
const npLesart = st => st.lesarten.find(l => ['NP', 'N', 'NAME'].includes(l.art) || (l.art === 'PRON' && !(l.l && l.l.rel))) ||
  /* Fachketten mit Kopfnomen (GELD „den Betrag von 80 €“, KENNZEICHEN „das Kassenzeichen …“) sind auch Nominalgruppen */
  st.lesarten.find(l => ['GELD', 'KENNZEICHEN'].includes(l.art) && l.kng != null && l.lemma);
const ppLesart = st => st.lesarten.find(l => l.art === 'PP');
const wort = st => st.text.toLowerCase();

/** Werte aus Fachketten vereinheitlichen: Datumsobjekte → „TT.MM.JJJJ“, Uhrzeit → „HH:MM“, Einheiten klein */
function normWert(w) {
  if (w == null || typeof w !== 'object') return w;
  if (Array.isArray(w)) return w.map(normWert);
  if ('t' in w && 'm' in w && Object.keys(w).every(k => ['t', 'm', 'j'].includes(k))) return datumText(w);
  if ('h' in w && 'min' in w) return `${String(w.h).padStart(2, '0')}:${String(w.min).padStart(2, '0')}`;
  const o = {};
  for (const [k, v] of Object.entries(w)) o[k] = k === 'einheit' && typeof v === 'string' ? einheitNorm(v) : normWert(v);
  if (o.dauer && typeof o.dauer.zahl === 'string') o.dauer.zahl = parseFloat(o.dauer.zahl);
  /* „zwischen 8 und 12 Uhr“: die erste Stunde der Spanne kommt als bloße Zahl → „08:00“ */
  for (const k of ['uhrzeit', 'uhrzeit_bis']) if (o[k] && typeof o[k] === 'object' && o[k].zahl != null && !isNaN(parseInt(o[k].zahl, 10))) o[k] = `${String(parseInt(o[k].zahl, 10)).padStart(2, '0')}:00`;
  /* „vom 01.01. bis 31.12.2027“: fehlendes Jahr vom Enddatum übernehmen */
  if (typeof o.von === 'string' && typeof o.bis === 'string' && /\.$/.test(o.von) && /\d{4}$/.test(o.bis)) o.von += o.bis.slice(-4);
  /* Monatszeitraum („von Oktober 2026 bis September 2027“, „für die Monate Januar bis März 2027“): erster Tag bis letzter Tag */
  const MON = ['januar', 'februar', 'märz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'];
  const mNr = x => MON.indexOf(String(x || '').toLowerCase()) + 1;
  const jv = Number(o.von_jahr || o.jahr), jb = Number(o.bis_jahr || o.jahr);
  if (mNr(o.von_monat) && mNr(o.bis_monat) && jv && jb && !o.von) {
    const letzter = new Date(Date.UTC(jb, mNr(o.bis_monat), 0)).getUTCDate();
    o.von = `01.${String(mNr(o.von_monat)).padStart(2, '0')}.${jv}`;
    o.bis = `${letzter}.${String(mNr(o.bis_monat)).padStart(2, '0')}.${jb}`;
  }
  return o;
}

function einheitNorm(v) {
  const e = v.toLowerCase();
  for (const x of ['kalendertag', 'werktag', 'arbeitstag', 'tag', 'woche', 'monat', 'jahr', 'stunde']) if (e.startsWith(x)) return x;
  return e;
}

function datumText(d) {
  if (!d) return null;
  const p = n => String(n).padStart(2, '0');
  return `${p(d.t)}.${p(d.m)}.${d.j ? d.j : ''}`;
}

/* ---------- 1. Teilsätze ---------- */
function teilsaetze(stuecke) {
  const roh = [];
  let akt = [];
  for (const st of stuecke) {
    if (istSZ(st, [',', ';', '–', '(', ')'])) { if (akt.length) roh.push({ els: akt, trenner: st.text }); akt = []; continue; }
    if (istSZ(st, ['.', '!', '?', ':', '"', '„', '“'])) { continue; }
    akt.push(st);
  }
  if (akt.length) roh.push({ els: akt, trenner: null });

  /* Aufzählung mit Komma: „schriftlich, elektronisch oder zur Niederschrift“ – Adjektiv/Adverb am Ende, Adjektiv/Adverb am Anfang,
     dahinter „und/oder“: kein neuer Teilsatz */
  for (let i = roh.length - 2; i >= 0; i--) {
    const a = roh[i], b = roh[i + 1];
    if (a.trenner !== ',' || !a.els.length || b.els.length < 2) continue;
    const adv = st => st.bis - st.von === 1 && st.lesarten.some(l => l.art === 'ADJ' || l.art === 'ADV') && !finLesarten(st).length;
    const konjIn = b.els.slice(1).some(st => hat(st, l => l.art === 'KONJ' && ['und', 'alternative'].includes(l.logik)));
    const ppAnfang = L0(b.els[0]).art === 'PP';
    const ohneFinit = b.els.slice(0, -1).every(st => !finLesarten(st).some(l => !l.l.geraten));
    if (adv(a.els[a.els.length - 1]) && (adv(b.els[0]) || (ppAnfang && ohneFinit)) && konjIn && !hat(b.els[0], l => l.art === 'SUBJ')) {
      a.els = a.els.concat(b.els); a.trenner = b.trenner; roh.splice(i + 1, 1);
    }
  }
  /* Offene Satzklammer über eine Apposition hinweg: „kann … Widerspruch bei der BG HLT, Bezirksverwaltung Süd, schriftlich … erhoben werden“ –
     vorne ein finites Modal-/Hilfsverb ohne Infinitiv dahinter, dazwischen Teile ohne Verb, hinten der Infinitiv/das Partizip am Ende */
  const MODAL_HILF = ['können', 'müssen', 'dürfen', 'sollen', 'werden', 'wollen', 'sein', 'haben'];
  const infinitEl = st => verbLesarten(st).some(l => l.art === 'ZUINF' || (l.l && ['inf', 'part2', 'zuinf'].includes(l.l.vf)));
  const echtFinit = st => finLesarten(st).some(l => !l.l.geraten);
  for (let i = 0; i < roh.length - 2; i++) {
    const a = roh[i];
    if (a.trenner !== ',') continue;
    const fi = a.els.findIndex(st => finLesarten(st).some(l => MODAL_HILF.includes(String(l.l.lemma).toLowerCase())));
    if (fi < 0 || hat(a.els[0], l => l.art === 'SUBJ') || a.els.slice(fi + 1).some(infinitEl)) continue;
    let j = i + 1;
    while (j < roh.length && roh[j - 1].trenner === ',' && !roh[j].els.some(st => echtFinit(st) || infinitEl(st)) && roh[j].els.length <= 4 && !hat(roh[j].els[0], l => l.art === 'SUBJ' || (l.art === 'PRON' && l.l && l.l.rel))) j++;
    if (j === i + 1 || j >= roh.length || roh[j - 1].trenner !== ',') continue;
    const b = roh[j];
    if (!b.els.length || hat(b.els[0], l => l.art === 'SUBJ' || (l.art === 'PRON' && l.l && l.l.rel))) continue;
    /* hinten: nur Infinitive/Partizipien und ggf. ein finites Hilfsverb ganz am Ende („erhoben werden“) */
    const ende = b.els.length - 1;
    const finIdx = b.els.map((st, k) => k).filter(k => echtFinit(b.els[k]) && !infinitEl(b.els[k]));
    if (!b.els.some(infinitEl) || finIdx.some(k => k !== ende)) continue;
    for (let k = i + 1; k <= j; k++) a.els = a.els.concat(roh[k].els);
    a.trenner = b.trenner;
    roh.splice(i + 1, j - i);
  }
  /* „…, sondern …“ gehört zum vorigen Teil (Korrektur einer Satzgliedes, kein eigener Satz) */
  for (let i = roh.length - 1; i > 0; i--) {
    if (!roh[i].els[0] || wort(roh[i].els[0]) !== 'sondern') continue;
    /* „…, sondern rechnen ihn … auf“: eigener Satz (mit Verb), Subjekt vom vorigen */
    if (roh[i].els[1] && finLesarten(roh[i].els[1]).length) { roh[i].els = roh[i].els.slice(1); roh[i].konj = 'sondern'; continue; }
    roh[i - 1].els = roh[i - 1].els.concat(roh[i].els); roh[i - 1].trenner = roh[i].trenner; roh.splice(i, 1);
  }
  /* Einordnung */
  for (const t of roh) einordnen(t);

  /* Koordination innerhalb eines Teils: „… aus und senden Sie …“ → zwei Hauptsätze */
  const geteilt = [];
  for (const t of roh) {
    let rest = t;
    for (;;) {
      const konjIdx = rest.els.map((st, i) => i).filter(i => i > 0 && wort(rest.els[i]) !== 'entweder' && hat(rest.els[i], l => l.art === 'KONJ' && ['und', 'alternative'].includes(l.logik)) && rest.els[i].bis - rest.els[i].von === 1);
      let erfolg = false;
      for (const i of konjIdx) {
        const konj = hat(rest.els[i], l => l.logik === 'alternative') ? 'alternative' : 'und';
        const vorne = { els: rest.els.slice(0, i) }, hinten = { els: rest.els.slice(i + 1) };
        /* verbundene Verben in der Klammer: „muss ausgefüllt und unterschrieben werden“ → zwei Teilsätze mit gleichem Rest */
        const infinit = st => verbLesarten(st).some(l => l.art === 'ZUINF' || ['inf', 'part2', 'zuinf'].includes(l.l.vf));
        const links = vorne.els[vorne.els.length - 1];
        if (links && infinit(links) && hinten.els.length && infinit(hinten.els[0]) && hinten.els.every(st => verbLesarten(st).length)) {
          const a = { els: vorne.els.concat(hinten.els.slice(1)), trenner: null }, b = { els: vorne.els.slice(0, -1).concat(hinten.els) };
          einordnen(a); einordnen(b);
          if (a.typ !== 'FRAG' && b.typ !== 'FRAG') {
            if (rest.subj) { a.subj = b.subj = rest.subj; a.typ = b.typ = rest.typ; }
            geteilt.push(a); b.konj = konj; b.teiltMit = a; rest = b; erfolg = true; break;
          }
        }
        einordnen(vorne); einordnen(hinten);
        /* Ellipse: „Sie können den Betrag überweisen oder uns eine Einzugsermächtigung erteilen“ –
           der zweite Teil hat nur einen Infinitiv am Ende; finites Modal-/Hilfsverb und Subjekt kommen aus dem ersten */
        const fv = vorne.fin ? waehleFinit(vorne.els, 'HS') : null;
        const hEnde = hinten.els[hinten.els.length - 1];
        const hatSubjekt = hinten.els.some(st => hat(st, l => l.art === 'PRON' && l.l && ['leser', 'absender'].includes(l.l.ref) && (l.kng & M.KASUS_MASKE.nom)));
        if (fv && links && infinit(links) && fv.i < vorne.els.length - 1 && hEnde && infinit(hEnde) && !hatSubjekt &&
            ['können', 'müssen', 'dürfen', 'sollen', 'werden', 'wollen'].includes(String(fv.l.lemma).toLowerCase()) && !hinten.els.slice(0, -1).some(st => finLesarten(st).some(l => !l.l.geraten))) {
          let kopfEnde = fv.i + 1;
          const nachFin = vorne.els[fv.i + 1];
          if (nachFin && hat(nachFin, l => l.art === 'PRON' && l.l && l.l.pn)) kopfEnde++;
          const b = { els: vorne.els.slice(0, kopfEnde).concat(hinten.els) };
          einordnen(b);
          vorne.trenner = null; geteilt.push(vorne);
          if (rest.subj) { b.subj = rest.subj; b.typ = rest.typ; }
          b.konj = konj; b.teiltMit = vorne; rest = b; erfolg = true; break;
        }
        /* offene Satzklammer: „kann … schriftlich oder zur Niederschrift … eingelegt werden“ – der hintere Teil schließt
           die Klammer des vorderen (Infinitiv/Partizip am Ende, kein eigenes Pronomen-Subjekt) und ist kein eigener Satz */
        if (fv && ['können', 'müssen', 'dürfen', 'sollen', 'werden', 'wollen', 'sein', 'haben'].includes(String(fv.l.lemma).toLowerCase()) &&
            !vorne.els.slice(fv.i + 1).some(infinit) && hEnde && infinit(hEnde) && !hatSubjekt && rest.typ !== 'ZU' &&
            !hinten.els.slice(0, -1).some(st => finLesarten(st).some(l => !l.l.geraten) && !infinit(st))) continue;
        /* ein Teil, dessen „finites Verb“ nur geraten ist und der kein Subjekt hat, ist kein eigener Satz („ganz oder teilweise versagen“) */
        const nurGeraten = x => x.els.every(st => finLesarten(st).every(l => l.l.geraten));
        const subjektIn = x => x.els.some(st => hat(st, l => l.art === 'PRON' && l.l && l.l.pn && (l.kng & M.KASUS_MASKE.nom)) || hat(st, l => ['NP', 'N', 'NAME'].includes(l.art) && l.kng != null && (l.kng & M.KASUS_MASKE.nom)));
        if (hinten.fin && nurGeraten(hinten) && !subjektIn(hinten) && !(vorne.typ === 'ZU' && hinten.typ === 'ZU')) continue;
        const beideVerb = vorne.fin && hinten.fin || (vorne.typ === 'ZU' && hinten.typ === 'ZU');
        if (!beideVerb) continue;
        vorne.trenner = null;
        geteilt.push(vorne);
        hinten.konj = konj;
        if (rest.subj && !hinten.subj) { hinten.subj = rest.subj; hinten.typ = rest.typ; }
        rest = hinten; erfolg = true; break;
      }
      if (!erfolg) break;
    }
    geteilt.push(rest);
  }

  /* Bruchstücke ohne Verb anhängen */
  const out = [];
  for (let i = 0; i < geteilt.length; i++) {
    const t = geteilt[i];
    if (t.typ !== 'FRAG') { out.push(t); continue; }
    if (i + 1 < geteilt.length && t.els.every(st => hat(st, l => l.art === 'SUBJ' || l.art === 'KONJ'))) {
      const n = geteilt[i + 1];
      n.els = t.els.concat(n.els); n.subj = null; einordnen(n);
      continue;
    }
    /* Vorfeld vor eingeschobenem Relativsatz: „Die Unterlagen, die …, sind …“ */
    let j = i + 1;
    while (j < geteilt.length && (geteilt[j].typ === 'REL' || geteilt[j].typ === 'NS')) j++;
    if (j < geteilt.length && j > i + 1 && geteilt[j].typ === 'HS' && geteilt[j].v1) {
      const hs = geteilt[j];
      hs.els = t.els.concat(hs.els);
      einordnen(hs, true);
      for (let k = i + 1; k < j; k++) { geteilt[k].antezedentAus = t; out.push(geteilt[k]); }
      out.push(hs);
      i = j;
      continue;
    }
    const vor = out[out.length - 1];
    /* ist der vorige Teilsatz schon geschlossen (endet mit Verb/Partikel) und folgt ein zu-Satz, gehört das Bruchstück zu diesem:
       „Sie werden aufgefordert, am 25.01. um 8:30 Uhr in der Ausländerbehörde, Zimmer 104, persönlich vorzusprechen.“ */
    let j2 = i + 1;
    while (j2 < geteilt.length && geteilt[j2].typ === 'FRAG') j2++;
    const vorZu = vor && vor.els.length && verbLesarten(vor.els[vor.els.length - 1]).length;
    if (vorZu && j2 < geteilt.length && geteilt[j2].typ === 'ZU') {
      const ziel = geteilt[j2];
      ziel.els = geteilt.slice(i, j2).reduce((a, x) => a.concat(x.els), []).concat(ziel.els);
      einordnen(ziel, true);
      i = j2 - 1;
      continue;
    }
    /* Nachtrag hinter geschlossener Satzklammer („… festgesetzt, zahlbar bis zum 20.11.2026“): liefert Angaben (Frist, Betrag),
       ändert aber nicht den Verbkomplex */
    const geschlossen = vor && vor.els.length && verbLesarten(vor.els[vor.els.length - 1]).length && vor.typ !== 'FRAG';
    if (geschlossen && t.els[0] && L0(t.els[0]).art === 'ADJ' && !t.fin) { vor.nachfeld = (vor.nachfeld || []).concat(t.els); continue; }
    if (vor && vor.typ !== 'REL') { vor.els = vor.els.concat(t.els); einordnen(vor, true); continue; }
    if (i + 1 < geteilt.length && geteilt[i + 1].typ !== 'FRAG') { geteilt[i + 1].els = t.els.concat(geteilt[i + 1].els); einordnen(geteilt[i + 1], true); continue; }
    out.push(t);
  }
  return out;
}

function einordnen(t, behalteSubj) {
  const els = t.els;
  const erst = els[0];
  t.subj = behalteSubj && t.subj ? t.subj : null;
  if (!t.subj && erst && hat(erst, l => l.art === 'SUBJ') && els.length > 1) {
    const l = erst.lesarten.find(l => l.art === 'SUBJ');
    /* „da“ und „bis“ und „während“ sind nur dann Subjunktion, wenn das finite Verb am Ende steht */
    t.subj = { logik: l.logik, wort: wort(erst) };
  }
  const fins = els.map((st, i) => ({ st, i })).filter(x => finLesarten(x.st).length);
  /* „bis“, „seit“, „während“, „da“ sind nur Subjunktion, wenn das finite Verb am Ende steht („bis Sie … erhalten“),
     sonst Präposition/Adverb („Bis zum 10.03. haben Sie …“, „Da ist …“) */
  if (t.subj && ['bis', 'seit', 'während', 'da', 'nachdem'].includes(t.subj.wort) && !(fins.length && fins[fins.length - 1].i >= els.length - 2)) t.subj = null;
  const zus = els.filter(st => hat(st, l => l.art === 'ZUINF' || (l.art === 'V' && l.l && l.l.vf === 'zuinf')));
  t.fin = fins.length > 0;
  t.struktur = null;
  if (t.subj && t.subj.logik === 'bedingung_neg' && /\s/.test(erst.text) && t.fin) t.struktur = 'HS';
  const rel = erst && hat(erst, l => l.art === 'PRON' && l.l && l.l.rel) && !hat(erst, l => l.art === 'NP');
  const relPP = erst && L0(erst).art === 'PP' && L0(erst).kinder && L0(erst).kinder.some(k => k.art === 'PRON' && k.l && k.l.rel);
  if (t.subj && t.subj.wort === 'um' || t.subj && t.subj.wort === 'ohne' && zus.length) { t.typ = 'ZU'; t.zuLogik = t.subj.logik; }
  else if (t.subj && t.fin) t.typ = 'NS';
  else if ((rel || relPP) && t.fin && fins[fins.length - 1].i === els.length - 1 - (els.length > 1 && !finLesarten(els[els.length - 1]).length ? 1 : 0) || (rel || relPP) && t.fin && els.length <= 6) t.typ = 'REL';
  /* „… übermitteln zu lassen“: der Infinitiv vor einem zu-Infinitiv ist kein finites Verb */
  /* … aber ein eindeutig finites „sein/haben“ vor dem zu-Infinitiv ist das Prädikat („Die Belege sind einzureichen.“) */
  else if (t.fin && zus.length && fins.every(x => zus.includes(x.st) || (els[x.i + 1] && zus.includes(els[x.i + 1]) && !hilfsFinit(x.st)) || finLesarten(x.st).every(l => l.l.geraten))) { t.typ = 'ZU'; t.fin = false; }
  else if (t.fin) t.typ = 'HS';
  else if (zus.length) t.typ = 'ZU';
  else t.typ = 'FRAG';
  if (t.typ === 'NS' && t.subj && ['da', 'bis', 'während', 'als', 'wie', 'um', 'ohne', 'damit'].includes(t.subj.wort)) {
    /* Gegenprobe: steht ein finites Verb am Ende? sonst Hauptsatz (Adverb „da“, „damit“ …) */
    const letzterFin = fins[fins.length - 1];
    const endeNah = letzterFin && letzterFin.i >= els.length - 3;
    if (!endeNah) { t.typ = 'HS'; t.subj = null; }
  }
  const fw = t.typ === 'HS' ? waehleFinit(els, 'HS') : null;
  t.v1 = !!(fw && fw.i === 0);
  return t;
}

/* ---------- 2. Verbkomplex ---------- */
function waehleFinit(els, typ, ctx) {
  const kand = [];
  els.forEach((st, i) => {
    for (const l of finLesarten(st)) {
      let p = 0;
      const tok = st.lesarten[0].tok || {};
      /* „Nicht Sie, sondern Ihr Arbeitgeber muss …“: die Korrektur gehört zum Vorfeld */
      const si = els.findIndex(s => wort(s) === 'sondern');
      const pos = si >= 0 && si < i && si <= 3 ? i - si - 1 : i;
      if (typ === 'HS') p += pos <= 1 ? 3 : pos <= 3 ? 1 : -2;
      else p += i >= els.length - 3 ? 3 : -2;
      if (!tok.gross || i === 0) p += 1;
      if (st.lesarten.some(x => x.art !== 'V')) p -= 1;
      const pn = l.l.pn || 0;
      if (pn === M.pn('1sg') && !els.some(s => wort(s) === 'ich')) p -= 4;
      if (wort(st) === 'bitte') p -= 6;
      if (pn & M.pn('3pl') && els.some(s => hat(s, x => x.art === 'PRON' && x.l && x.l.ref === 'leser'))) p += 2;
      if (l.l.teil) {
        const ende = els[els.length - 1];
        if (ende && wort(ende) === l.l.teil && ende !== st) p += 3; else p -= 3;
      }
      if (l.l.getrennt && typ !== 'HS') p -= 3;
      /* gibt es eine passende Nominativ-Gruppe? */
      if (els.some((s, j) => j !== i && subjektPasst(s, pn))) p += 2;
      kand.push({ st, i, l, p });
    }
  });
  kand.sort((a, b) => b.p - a.p);
  return kand[0] || null;
}

function subjektPasst(st, pn) {
  for (const l of st.lesarten) {
    if (l.art === 'PRON' && l.l && !l.l.rel && l.l.pn && (l.kng & M.KASUS_MASKE.nom)) { if (l.l.pn & pn) return true; }
    else if (['NP', 'N', 'NAME'].includes(l.art) && l.kng != null && (l.kng & M.KASUS_MASKE.nom)) { if (M.pnVonKNG(l.kng) & pn) return true; }
  }
  return false;
}

function verbkomplex(t, lex) {
  const els = t.els;
  const vk = { verben: [], teil: null, op: null, passiv: false, zustand: false, zeit: 'gegenwart', konj2: false, imperativ: false, finit: null };
  let fin = null;
  if (t.typ !== 'ZU') {
    fin = waehleFinit(els, (t.struktur || t.typ) === 'HS' ? 'HS' : 'NS');
    if (!fin) return null;
    vk.finit = fin;
  }
  /* rechte Klammer: Verben (Infinitiv, Partizip, zu-Infinitiv) und Partikel am Ende */
  const klammer = [];
  let teil = null;
  const struktur = t.struktur || t.typ;
  if (fin && struktur !== 'HS') {
    /* Nebensatz: Verbkomplex steht am Ende, die übrigen Verben direkt vor dem finiten Verb („eingereicht werden muss“) */
    for (let i = fin.i - 1; i >= 0; i--) {
      const st = els[i];
      const vl = verbLesarten(st).filter(l => l.art === 'ZUINF' || ['inf', 'part2', 'zuinf'].includes(l.l.vf));
      if (!vl.length) break;
      klammer.unshift({ st, i, ls: vl });
    }
  }
  /* steht hinter der Klammer ein „sondern …“-Teil, beginnt die Suche vor „sondern“, wenn am Ende kein Verb steht */
  const sIdx = els.findIndex(st => wort(st) === 'sondern');
  const endeVerb = els.length && (verbLesarten(els[els.length - 1]).length || (fin && fin.l.l.teil && wort(els[els.length - 1]) === fin.l.l.teil));
  const start = sIdx > 0 && !endeVerb && (!fin || sIdx > fin.i) ? sIdx - 1 : els.length - 1;
  for (let i = start; i >= 0 && (struktur === 'HS' || !fin); i--) {
    const st = els[i];
    if (fin && st === fin.st) break;
    const vl = verbLesarten(st).filter(l => l.art === 'ZUINF' || ['inf', 'part2', 'zuinf'].includes(l.l.vf));
    if (vl.length) { klammer.unshift({ st, i, ls: vl }); continue; }
    if (!teil && !klammer.length && fin && fin.l.l.teil && wort(st) === fin.l.l.teil) { teil = { st, i }; continue; }
    /* Partikel am Satzende, die zu keiner bekannten Lesart passt („legen … vor“, ohne „vorlegen“ im Lexikon): Verb aus Partikel + Grundverb raten */
    if (!teil && !klammer.length && fin && struktur === 'HS' && st.bis - st.von === 1 && TEILE.has(wort(st)) && i > fin.i + 1
      /* „…, nicht vorher“ ist ein Zeitadverb, keine Verbpartikel */
      && !(wort(st) === 'vorher' && els[i - 1] && hat(els[i - 1], x => x.art === 'NEG'))) { teil = { st, i, fremd: true }; continue; }
    /* Nachfeld: Präpositionalgruppen und Fristen hinter der Klammer überspringen */
    if (!klammer.length && !teil && ['PP', 'FRIST', 'ZEIT', 'TERMIN', 'GELD'].includes(L0(st).art) && i > (fin ? fin.i + 1 : 0)) continue;
    break;
  }
  /* „Mitzubringen sind: …“ – zu-Infinitiv im Vorfeld vor „sein“ */
  if (fin && struktur === 'HS' && !klammer.length && String(fin.l.lemma).toLowerCase() === 'sein' && fin.i > 0) {
    const st0 = els[fin.i - 1];
    const vl = verbLesarten(st0).filter(l => l.art === 'ZUINF' || l.l.vf === 'zuinf');
    if (vl.length) klammer.push({ st: st0, i: fin.i - 1, ls: vl });
  }
  vk.teil = teil;
  vk.klammer = klammer;
  const gebrauchte = new Set(klammer.map(k => k.st));
  if (fin) gebrauchte.add(fin.st);
  if (teil) gebrauchte.add(teil.st);
  vk.gebraucht = gebrauchte;

  /* Verbkette in Reihenfolge der Abhängigkeit: finites Verb, dann Klammer von rechts nach links (Deutsch: „eingereicht werden muss“) */
  const kette = [];
  if (fin) {
    const f = fin.l;
    let lemma = f.l.teil && teil ? f.lemma : (f.l.teil && !teil ? null : f.lemma);
    let geraten = false;
    if (teil && teil.fremd) {
      const p = wort(teil.st);
      const passend = fin.st.lesarten.find(x => x.art === 'V' && x.l && x.l.vf === 'fin' && x.l.teil === p);
      if (passend) lemma = passend.lemma;
      else { lemma = p + (f.l.teil ? String(f.lemma).slice(f.l.teil.length) : f.lemma); geraten = true; }
    }
    kette.push({ lemma: lemma || f.lemma, vf: 'fin', l: f.l, tempus: f.l.tempus, modus: f.l.modus, pn: f.l.pn, ohneTeil: f.l.teil && !teil, geraten });
  }
  for (let k = klammer.length - 1; k >= 0; k--) {
    const ls = klammer[k].ls;
    /* bevorzuge Vollverb-Lesart */
    /* regierendes Verb: das rechts daneben in der Klammer, sonst das finite. Ein nur geratenes starkes Partizip
       („entschieden“) zählt nur nach sein/haben/werden, sonst ist es ein Infinitiv („müssen … entscheiden“) */
    const regiert = k + 1 < klammer.length ? klammer[k + 1].ls[0].lemma : fin ? fin.l.lemma : null;
    const hilfsDavor = ['sein', 'haben', 'werden'].includes(String(regiert).toLowerCase()) || /^(ge)?worden$/.test(String(regiert));
    /* nach „werden“ ist ein geratenes „-ten“ meist Infinitiv (werden … bearbeiten), ein echtes Partizip hieße „bearbeitet“ */
    /* „-ei-en“ ist Infinitiv (überweisen, entscheiden); das Partizip hat den Ablaut (überwiesen, entschieden) */
    const passtStark = x => hilfsDavor && !(String(regiert).toLowerCase() === 'werden' && /ten$/.test(wort(klammer[k].st))) && !/ei[^aeiouäöü]*en$/.test(wort(klammer[k].st));
    /* nach einem Modalverb steht der Infinitiv („müssen … verlassen“), auch wenn das Wort wie ein Partizip aussieht */
    const modalDavor = regiert && (lex.nachLemma.get(String(regiert).toLowerCase()) || []).some(x => x.modalverb);
    const l = ls.find(x => x.art === 'ZUINF') || (modalDavor && ls.find(x => x.l.vf === 'inf'))
      || ls.find(x => x.l.vf === 'part2' && (!x.l.starkGeraten || passtStark(x))) || ls.find(x => x.l.vf !== 'part2') || ls[0];
    kette.push({ lemma: l.lemma, vf: l.art === 'ZUINF' ? 'zuinf' : l.l.vf, l: l.l });
  }
  /* finites Verb mit Partikel-Lesart, aber ohne Partikel im Satz: Grundverb suchen (reichen statt einreichen) */
  if (kette[0] && kette[0].ohneTeil) {
    const basis = fin.st.lesarten.find(x => x.art === 'V' && x.l.vf === 'fin' && !x.l.teil);
    if (basis) { kette[0].lemma = basis.lemma; kette[0].l = basis.l; }
  }
  vk.verben = kette;
  const istModal = v => { const e = lex.nachLemma.get(String(v.lemma).toLowerCase()); return e && e.find(x => x.modalverb) ? e.find(x => x.modalverb).modalverb : null; };

  /* Vollverb = letztes Verb in der Abhängigkeitskette, das kein Hilfs-/Modalverb in Hilfsfunktion ist */
  let voll = kette[kette.length - 1];
  vk.voll = voll;
  const lemmata = kette.map(v => v.lemma);
  if (fin) {
    vk.zeit = fin.l.l.tempus === 'praet' && fin.l.l.modus !== 'konj2' ? 'vergangenheit' : 'gegenwart';
    vk.konj2 = fin.l.l.modus === 'konj2';
  }
  for (let i = 0; i < kette.length; i++) {
    const v = kette[i], nach = kette[i + 1];
    const m = istModal(v);
    if (m && nach && (nach.vf === 'inf' || nach.vf === 'zuinf')) {
      if (m === 'brauchen' && nach.vf !== 'zuinf') continue;
      vk.op = vk.op || m; continue;
    }
    /* „Den Betrag bitten wir (Sie) bis … zu überweisen“: Steuerverb und zu-Infinitiv im selben Satz – gebeten wird der Leser */
    if (i === 0 && STEUER_BITTE.has(String(v.lemma).toLowerCase()) && nach && nach.vf === 'zuinf') { vk.op = vk.op || 'aufforderung'; vk.bitteZu = true; continue; }
    if (v.lemma === 'haben' && nach && nach.vf === 'zuinf') { vk.op = vk.op || 'haben_zu'; continue; }
    if (v.lemma === 'sein' && nach && nach.vf === 'zuinf') { vk.op = vk.op || 'sein_zu'; vk.passiv = true; continue; }
    if (v.lemma === 'werden' && nach && nach.vf === 'inf') { vk.op = vk.op || (vk.konj2 ? null : 'futur'); vk.zeit = vk.konj2 ? vk.zeit : 'zukunft'; continue; }
    if (v.lemma === 'werden' && nach && nach.vf === 'part2') { vk.passiv = true; continue; }
    if (v.lemma === 'sein' && nach && nach.vf === 'part2') {
      const e = (lex.nachLemma.get(String(nach.lemma).toLowerCase()) || [])[0];
      const naechst = kette[i + 2];
      if (naechst || (e && e.hilfs === 'sein')) vk.zeit = 'vergangenheit';
      else if (nach.l && nach.l.vf === 'part2') { vk.passiv = true; vk.zustand = true; }
      continue;
    }
    if (v.lemma === 'haben' && nach && nach.vf === 'part2') { vk.zeit = 'vergangenheit'; continue; }
    if (v.lemma === 'worden') { continue; }
  }
  /* „worden“ (Perfekt Passiv: ist … bewilligt worden) */
  if (lemmata.includes('werden') && kette.some(v => v.l && v.l.vf === 'part2' && /worden$/.test(String(v.lemma)))) vk.zeit = 'vergangenheit';
  /* Vollverb bestimmen */
  const hilfsfrei = kette.filter((v, i) => !(i < kette.length - 1 && (HILFS.has(v.lemma) || istModal(v))) && !/^(ge)?worden$/.test(String(v.lemma)));
  voll = hilfsfrei[hilfsfrei.length - 1] || kette[kette.length - 1];
  /* Partizip als Adjektiv-Lesart ist kein Verb: Lemma des Verbs nehmen */
  vk.voll = voll;
  /* Imperativ (Sie-Form): Verb-Erst mit „Sie“ direkt danach, kein Fragezeichen */
  if (t.typ === 'HS' && !t.bedingungV1 && fin && (fin.i === 0 || (fin.i === 1 && hat(els[0], l => l.logik === 'bitte'))) && fin.l.l.pn & M.pn('3pl') && fin.l.l.modus !== 'konj2') {
    const naechst = els[fin.i + 1];
    if (naechst && hat(naechst, l => l.art === 'PRON' && l.l && l.l.ref === 'leser') && !t.frage) { vk.imperativ = true; vk.op = vk.op || 'imperativ'; }
  }
  if (t.typ === 'ZU') vk.zeit = 'gegenwart';
  if (t.bedingungV1) {
    if (vk.op === 'sollen') vk.op = null;
    vk.zeit = 'gegenwart'; vk.konj2 = false;
  }
  /* „Sie sollten …“ (Konjunktiv II von sollen) = Empfehlung; „falls Sie … sollten“ = bloße Bedingung */
  if (vk.op === 'sollen' && fin && fin.l.l.tempus === 'praet' && !t.bedingungV1) {
    vk.op = t.subj && /^bedingung/.test(t.subj.logik) ? null : 'empfehlung';
    vk.zeit = 'gegenwart';
  }
  return vk;
}

/** finites „sein“/„haben“ ohne andere Verblesart („sind“, „ist“, „hat“) */
function hilfsFinit(st) {
  const ls = verbLesarten(st);
  return ls.length > 0 && ls.every(l => l.l && l.l.vf === 'fin' && ['sein', 'haben'].includes(String(l.lemma).toLowerCase()));
}

/* ---------- 3. Verneinung ---------- */
/** Zeitangabe „vor …“ / „vorher“ / „früher“: verneint („nicht vor dem 15.01.2027“) schließt sie nur eine frühere Zeit aus */
const ZEIT_BEZUG = /^(erhalt|eingang|zugang|zustellung|bekanntgabe|ablauf|beginn|ende|abschluss|rechtskraft|bestandskraft|fälligkeit|vorlage|zahlung|eintritt|vollendung|termin|tag)/i;
function zeitVor(els, j) {
  const st = els[j];
  if (!st) return false;
  if (/^(vorher|zuvor|früher|davor)$/.test(wort(st))) return true;
  /* „vor dem 15.01.2027“ steht als Präposition, Artikel, Datum */
  if (wort(st) === 'vor' && hat(st, x => x.art === 'PRAEP')) {
    const k = els[j + 1] && hat(els[j + 1], x => x.art === 'ART') ? j + 2 : j + 1;
    return !!(els[k] && hat(els[k], x => x.art === 'DATUM'));
  }
  const pp = ppLesart(st);
  if (!pp || String((pp.wert || {}).praep || '').toLowerCase() !== 'vor') return false;
  return (pp.wert && pp.wert.art === 'DATUM') || ZEIT_BEZUG.test(String(pp.lemma || ''));
}
function verneinung(els, gebraucht) {
  let neg = null, bezug = null, zusatz = [];
  els.forEach((st, i) => {
    const l = st.lesarten.find(x => x.art === 'NEG');
    if (l) {
      const nach = els[i + 1];
      if (nach && hat(nach, x => x.logik === 'nur') ) return;      // „nicht nur … sondern auch“
      if (els.slice(i + 1).some(s => wort(s) === 'sondern')) return; // „nicht X, sondern Y“: Korrektur, keine Satzverneinung
      /* „nicht vor dem 15.01.2027“, „nicht vor Erhalt des Bescheids“, „…, nicht vorher“: eine frühere Zeit ist ausgeschlossen,
         die Handlung selbst bleibt (später) zu tun */
      if (zeitVor(els, i + 1)) { zusatz.push('nicht_vor'); return; }
      if (l.logik === 'noch_nicht') zusatz.push('noch_nicht');
      if (l.logik === 'nicht_mehr') zusatz.push('nicht_mehr');
      neg = neg || 'nicht';
      if (nach && !gebraucht.has(nach) && BEGLEIT_NEG_BEZUG.has(wort(nach))) {
        bezug = wort(nach);
        if (['erneut', 'nochmals', 'wieder'].includes(bezug)) zusatz.push('nicht_erneut');
      }
    }
    const np = npLesart(st) || ppLesart(st);
    if (np && np.wert && np.wert.neg && els.slice(i + 1).some(s => wort(s) === 'sondern')) return; // „keine Originale, sondern Kopien“
    if (np && np.wert && np.wert.neg) { neg = neg || 'kein'; }
    if (np && np.l && np.l.neg && np.art === 'PRON') { neg = neg || 'kein'; }
    if (hat(st, x => x.logik === 'wiederholung')) zusatz.push('wiederholung');
  });
  if (zusatz.includes('wiederholung') && neg) zusatz.push('nicht_erneut');
  return { neg, bezug, zusatz: [...new Set(zusatz)] };
}

/* ---------- 4. Rollen ---------- */
/** „nicht X, sondern Y“ / „keine X, sondern Y“: X ist durch Y ersetzt und bekommt keine Rolle */
function korrigiert(els) {
  const aus = new Set();
  const si = els.findIndex(st => wort(st) === 'sondern');
  if (si < 0) return aus;
  for (let i = 0; i < si; i++) {
    const st = els[i];
    if (hat(st, x => x.art === 'NEG')) {
      const nach = els[i + 1];
      if (nach && hat(nach, x => x.logik === 'nur')) return aus;      // „nicht nur … sondern auch“: beide gelten
      if (nach && i + 1 < si && !finLesarten(nach).length) aus.add(nach);
    }
    const np = npLesart(st) || ppLesart(st);
    if (np && np.wert && np.wert.neg) aus.add(st);
  }
  return aus;
}

function kandidaten(els, gebraucht, ctx) {
  const out = [];
  const ersetzt = korrigiert(els);
  els.forEach((st, i) => {
    if (gebraucht.has(st) || ersetzt.has(st)) return;
    if (st.bis - st.von === 1 && hat(st, l => l.logik === 'bitte')) return;
    if (ctx.relEl === st) {
      const l = st.lesarten.find(x => x.art === 'PRON' && x.l && x.l.rel);
      const a = ctx.antezedent;
      out.push({ st, i, art: 'NP', kng: l.kng, lemma: a ? a.lemma : 'der', typ: a ? a.typ : null, ref: a ? a.ref : null, text: a ? a.text : st.text, pn: a ? a.pn : M.pnVonKNG(l.kng), rel: true });
      return;
    }
    const pp = ppLesart(st);
    if (pp) {
      const w = pp.wert || {};
      const ref = w.ref || null;
      out.push({ st, i, art: 'PP', praep: String(w.praep || '').toLowerCase(), kng: pp.kng, lemma: pp.lemma, typ: pp.typ, text: st.text, ref, besitz: w.besitz, wert: w, bed: w.bed });
      return;
    }
    const np = npLesart(st);
    if (np) {
      if (np.art === 'PRON' && np.l && np.l.ref === 'reflexiv') { out.push({ st, i, art: 'REFL', kng: np.kng, text: st.text }); return; }
      if (np.art === 'PRON' && wort(st) === 'es' && i === 0) { out.push({ st, i, art: 'ES', text: st.text }); return; }
      const w = np.wert || {};
      let pn = np.art === 'PRON' && np.l ? np.l.pn : M.pnVonKNG(np.kng == null ? M.ALLE : np.kng);
      out.push({ st, i, art: 'NP', kng: np.kng == null ? M.ALLE : np.kng, lemma: np.lemma, typ: np.typ, text: st.text,
        ref: np.art === 'PRON' && np.l ? np.l.ref : null, pn, besitz: w.besitz, neg: !!(w.neg || (np.l && np.l.neg)), glieder: w.glieder, unbekannt: np.unbekannt,
        zu: np.l && np.l.e && np.l.e.zu });
    }
  });
  return out;
}

function slotPasst(slot, k) {
  if (['nom', 'akk', 'dat', 'gen'].includes(slot)) return k.art === 'NP' && (k.kng & M.KASUS_MASKE[slot]) !== 0;
  const m = /^(.+)\+(akk|dat|gen)$/.exec(slot);
  /* Präposition + Betrag/Datum/Zahl („von 70 Euro“, „vom 01.02.“) ist keine Ergänzung des Verbs, sondern eine Angabe */
  if (m && k.wert && ['BETRAG', 'DATUM', 'ZAHL', 'UHRZEIT', 'PROZENT'].includes(k.wert.art)) return false;
  if (m) return k.art === 'PP' && k.praep === m[1] && (k.kng == null || (k.kng & M.KASUS_MASKE[m[2]]) !== 0);
  return false;
}

function passivRollen(rollen) {
  const r = {};
  for (const [s, v] of Object.entries(rollen)) {
    if (s === 'nom') { r['von+dat'] = v; r['durch+akk'] = v; }
    else if (s === 'akk') r.nom = v;
    else r[s] = v;
  }
  return r;
}

function typWert(slot, k, typen) {
  const want = typen && typen[slot];
  if (!want) return 0;
  const liste = [].concat(want);
  if (liste.some(t => t.startsWith('=') && t.slice(1).toLowerCase() === String(k.lemma || '').toLowerCase())) return 2;
  if (k.ref === 'leser' || k.ref === 'absender') return liste.some(t => ['person', 'behoerde'].includes(t)) ? 1 : -0.5;
  if (!k.typ || k.unbekannt) return 0;
  if (k.typ.some(t => liste.includes(t))) return 1;
  return -1.5;
}

function rahmenFuer(lemma, lex) {
  const es = (lex.nachLemma.get(String(lemma || '').toLowerCase()) || []).filter(e => e.wa === 'V');
  const r = [];
  for (const e of es) for (const x of e.rahmen || []) r.push(Object.assign({ verb: e.g }, x));
  return r;
}

/** Beste Zuordnung Kandidaten → Plätze. finitPn: Personmaske des finiten Verbs (Subjekt muss passen) */
function ordneZu(kands, rahmenListe, finitPn, passiv, extra) {
  let best = null, zweit = null;
  const sub = kands.filter(k => k.art === 'NP' || k.art === 'PP');
  for (const r0 of rahmenListe) {
    const rollen = passiv ? passivRollen(r0.rollen || {}) : Object.assign({}, r0.rollen || {});
    const typen = passiv && r0.typen ? Object.fromEntries(Object.entries(r0.typen).map(([s, v]) => [s === 'akk' ? 'nom' : s, v])) : (r0.typen || {});
    const slots = Object.keys(rollen).filter(s => !['zu', 'dass', 'ob', 'w'].includes(s));
    const belegt = {};
    let lokalBest = null;
    const rek = (ki, punkte) => {
      if (ki === sub.length) {
        let p = punkte;
        if (finitPn && rollen.nom && !belegt.nom && sub.some(k => k.art === 'NP' && (k.kng & M.KASUS_MASKE.nom) && !Object.values(belegt).includes(k))) p -= 1;
        for (const s of r0.pflicht || []) if (!belegt[s]) p -= 1;
        if (!lokalBest || p > lokalBest.p) lokalBest = { p, belegt: Object.assign({}, belegt) };
        return;
      }
      const k = sub[ki];
      rek(ki + 1, punkte);                                         // nicht zuordnen
      for (const s of slots) {
        if (belegt[s] || !slotPasst(s, k)) continue;
        if (s === 'nom' && finitPn && !(k.pn & finitPn)) continue;
        if (s === 'nom' && extra && extra.keinNom) continue;
        belegt[s] = k;
        const eindeutig = s.length === 3 && M.kasusVon(k.kng).length === 1 ? 0.3 : 0;
        /* Subjekt: „Sie“/„wir“ vor einer vorangestellten Nominalgruppe („Ihre Unterlagen können Sie …“) */
        const pers = s === 'nom' && (k.ref === 'leser' || k.ref === 'absender') ? 0.6 : s === 'nom' && k.i === 0 ? 0.3 : 0;   // Subjekt oft im Vorfeld
        /* Zeitmaß („15 Stunden“, „zwei Wochen“) ist meist Angabe, nicht Ergänzung – außer der Rahmen verlangt eine Zeit */
        const zeitmass = ['nom', 'akk'].includes(s) && (k.typ || []).includes('zeit') && !([].concat(typen[s] || [])).includes('zeit') ? -1.2 : 0;
        rek(ki + 1, punkte + 2 + typWert(s, k, typen) + eindeutig + pers + zeitmass);
        delete belegt[s];
      }
    };
    rek(0, 0);
    const erg = { rahmen: r0, rollen, p: lokalBest.p + (r0.wendung ? 3 : 0), belegt: lokalBest.belegt };
    if (!best || erg.p > best.p) { zweit = best; best = erg; }
    else if (!zweit || erg.p > zweit.p) zweit = erg;
  }
  if (best) best.unsicher = !!(zweit && zweit.p === best.p && zweit.rahmen.bed !== best.rahmen.bed);
  return best;
}

function rollenWert(k) {
  if (!k) return null;
  const o = { text: k.text };
  if (k.ref && k.ref !== 'dritte') o.ref = k.ref;
  if (k.lemma) o.lemma = k.lemma;
  if (k.besitz) o.besitz = k.besitz;
  if (k.glieder) o.glieder = [].concat(...[].concat(k.glieder).map(g => Array.isArray(g) ? g : [g])).filter(Boolean);
  if (k.typ) o.typ = k.typ;
  o.kurz = o.ref || o.lemma || k.text;
  return o;
}

/* ---------- Fristen, Beträge, Termine im Teilsatz ---------- */
function zusatzangaben(els, kands, gebraucht) {
  const z = { frist: null, betrag: null, termin: null, zeit: null, adjunkte: [] };
  els.forEach((st, i) => {
    const l0 = L0(st);
    const vor = els[i - 1], vorvor = els[i - 2];
    const spaet = (vor && hat(vor, x => x.logik === 'spaetestens')) || (vorvor && hat(vorvor, x => x.logik === 'spaetestens') && vor && wort(vor) === 'bis');
    if (l0.art === 'FRIST' && l0.wert) {
      const neu = Object.assign(normWert(l0.wert), { text: st.text, kette: l0.id });
      /* „innerhalb von drei Werktagen … – spätestens bis zum 11.11.2026“: das genannte Datum geht der Dauer vor */
      if (!z.frist || ((z.frist.dauer || z.frist.vor) && !z.frist.bis && neu.bis)) z.frist = Object.assign(neu, z.frist && z.frist.dauer ? { dauer_auch: z.frist.dauer } : {});
      return;
    }
    if (l0.art === 'ZEIT' && l0.wert) {
      const neu = Object.assign(normWert(l0.wert), { text: st.text, kette: l0.id });
      /* ein Zeitraum mit Ende („vom 01.10.2026 bis zum 31.03.2027“) ergänzt eine frühere Angabe ohne Ende („Antrag vom 04.09.2026“) */
      if (!z.zeit) z.zeit = neu; else if (!z.zeit.bis && neu.bis) z.zeit = Object.assign({}, z.zeit, { von: neu.von, bis: neu.bis, zeitraum_text: neu.text });
      /* ein Beginn („ab dem 01.11.2026“) ergänzt eine andere Zeitangabe („für das Jahr 2024“) */
      else if (neu.ab && !z.zeit.ab) z.zeit = Object.assign({}, z.zeit, { ab: neu.ab });
      return;
    }
    if (l0.art === 'TERMIN' && l0.wert) {
      /* Datum und Uhrzeit können getrennt stehen („am 12.03.2027 … um 9:30 Uhr“): Teile zusammenführen */
      const w = normWert(l0.wert);
      if (!z.termin) z.termin = Object.assign(w, { text: st.text, kette: l0.id });
      else for (const [k, v] of Object.entries(w)) if (z.termin[k] == null) z.termin[k] = v;
      return;
    }
    if (['VERWEIS', 'KENNZEICHEN'].includes(l0.art) && l0.wert) { (z.verweise = z.verweise || []).push(Object.assign({}, normWert(l0.wert), { kategorie: l0.art, text: st.text })); return; }
    if (l0.art === 'GELD' && l0.wert && l0.wert.cent != null) { if (z.betrag == null) z.betrag = l0.wert.cent; return; }
    /* Grundformen ohne Fachketten */
    const pp = ppLesart(st);
    const w = pp && pp.wert || {};
    if (pp && w.art === 'DATUM') {
      const praep = String(w.praep || '').toLowerCase();
      const bis = praep === 'bis' || ((praep === 'zum' || praep === 'zu') && ((vor && wort(vor) === 'bis') || spaet)) || (spaet && ['am', 'an'].includes(praep));
      if (bis) z.frist = !z.frist || ((z.frist.dauer || z.frist.vor) && !z.frist.bis) ? { bis: datumText(w.wert), text: (vor && wort(vor) === 'bis' ? 'bis ' : '') + st.text } : z.frist;
      else if (['ab', 'seit', 'mit wirkung ab'].includes(praep)) z.zeit = !z.zeit ? { ab: datumText(w.wert), text: st.text } : z.zeit.ab ? z.zeit : Object.assign({}, z.zeit, { ab: datumText(w.wert) });
      else if (['am', 'an'].includes(praep)) z.termin = z.termin || { datum: datumText(w.wert), text: st.text };
      else if (['vom', 'von'].includes(praep)) z.zeit = z.zeit || { datum: datumText(w.wert), text: st.text };
      else z.zeit = z.zeit || { datum: datumText(w.wert), text: st.text };
      return;
    }
    /* „spätestens bis zum Einschulungstag“, „bis zum Termin“: Frist bis zu einem Termin, der anderswo im Brief steht */
    if (pp && /(tag|termin)$/i.test(st.text) && !/^(bis )?(zum|am) (nächsten|folgenden) /i.test(st.text)) {
      const praep = String(w.praep || '').toLowerCase();
      if (praep === 'bis' || ((praep === 'zum' || praep === 'zu') && ((vor && wort(vor) === 'bis') || spaet))) { z.frist = z.frist || { bezug: 'termin', text: (vor && wort(vor) === 'bis' ? 'bis ' : '') + st.text }; return; }
    }
    if (pp && w.art === 'BETRAG') { if (z.betrag == null) z.betrag = w.wert.cent; return; }
    if (pp && w.art === 'UHRZEIT' && w.wert) { z.termin = Object.assign(z.termin || {}, { uhrzeit: normWert(w.wert) }); return; }
    if (l0.art === 'BETRAG' && l0.wert) { if (z.betrag == null) z.betrag = l0.wert.cent; return; }
    /* ein genanntes Datum geht einer Dauer oder einem „… vor …“ vor („72 Stunden vor Inkrafttreten – also spätestens am 12.11.2026“) */
    if (l0.art === 'DATUM' && l0.wert && spaet) { z.frist = !z.frist || ((z.frist.dauer || z.frist.vor) && !z.frist.bis) ? { bis: datumText(l0.wert), text: st.text } : z.frist; return; }
    if (l0.art === 'DATUM' && l0.wert && vor && wort(vor) === 'bis') { z.frist = z.frist || { bis: datumText(l0.wert), text: 'bis ' + st.text }; return; }
    if (l0.art === 'UHRZEIT' && l0.wert) { z.termin = Object.assign(z.termin || {}, { uhrzeit: `${String(l0.wert.h).padStart(2, '0')}:${String(l0.wert.min).padStart(2, '0')}` }); return; }
    if (pp && ['innerhalb', 'binnen'].includes(String(w.praep || '').toLowerCase())) {
      const einheit = String(pp.lemma || '').toLowerCase();
      if (['tag', 'woche', 'monat', 'jahr'].includes(einheit)) {
        const anzahl = (pp.kinder && pp.kinder[1] && pp.kinder[1].wert && (pp.kinder[1].wert.anzahl || pp.kinder[1].wert.anzahlWort)) || 1;
        z.frist = z.frist || { dauer: { zahl: anzahl, einheit }, text: st.text };
      }
      return;
    }
    /* „zwei Wochen vor dem Termin“, „15 Minuten vor Beginn“: Frist relativ zu einem Bezugspunkt */
    if (l0.id === 'DAUER_ZAHL' && l0.wert && els[i + 1]) {
      const n = ppLesart(els[i + 1]);
      if (n && String((n.wert || {}).praep || '').toLowerCase() === 'vor') {
        if (!z.frist || z.frist.sofort) z.frist = { vor: { zahl: l0.wert.zahl, einheit: einheitNorm(String(l0.wert.einheit)) }, bezug: n.lemma, text: st.text + ' ' + els[i + 1].text };
        return;
      }
    }
    if (hat(st, x => x.logik === 'sofort') && !gebraucht.has(st)) { z.frist = z.frist || { sofort: true, text: st.text }; }
  });
  /* Uhrzeit und Datum zusammen = Termin */
  if (z.termin && !z.termin.datum && z.zeit && z.zeit.datum) z.termin.datum = z.zeit.datum;
  if (z.frist && z.frist.dauer && z.frist.dauer.einheit) z.frist.dauer.einheit = einheitNorm(String(z.frist.dauer.einheit));
  return z;
}

/* ---------- Rahmen eines Teilsatzes ---------- */
function rahmenTeilsatz(t, lex, ctx) {
  const els = t.els.slice(t.subj ? 1 : 0);
  const tt = Object.assign({}, t, { els });
  const vk = verbkomplex(tt, lex);
  if (!vk || !vk.voll) return null;
  const gebraucht = vk.gebraucht;
  const voll = vk.voll;
  let vollLemma = voll.l && voll.l.vonVerb ? voll.l.vonVerb : voll.lemma;
  const neg = verneinung(els, gebraucht);
  const kands = kandidaten(els, gebraucht, ctx);
  const finitPn = vk.finit ? vk.finit.l.l.pn : null;

  /* Rahmen: Wendungen zuerst (Verb + festes Wort), dann die Rahmen des Verbs */
  let rahmenListe = [];
  for (const w of lex.wendungen.get(String(vollLemma).toLowerCase()) || []) {
    const kern = kands.find(k => String(k.lemma || '').toLowerCase() === w.kern.lemma.toLowerCase() && slotPasst(vk.passiv && w.kern.slot === 'akk' ? 'nom' : w.kern.slot, k));
    if (kern) rahmenListe.push({ verb: w.verb, bed: w.bed, beschreibung: w.beschreibung, rollen: w.rollen || { nom: 'agens' }, typen: w.typen, wendung: true, kern, modal: w.modal });
  }
  const eigene = rahmenFuer(vollLemma, lex);
  rahmenListe = rahmenListe.concat(eigene);
  let standard = false;
  if (!rahmenListe.length) {
    standard = true;
    rahmenListe = [{ verb: vollLemma, bed: String(vollLemma || '').toLowerCase(), rollen: { nom: 'agens', akk: 'thema', dat: 'empfaenger' } }];
  }
  /* Kopula „sein“/„werden“ mit Prädikativ: „Der Bescheid ist rechtskräftig“ */
  /* zu-Infinitiv ohne finites Verb hat kein Subjekt: der Nominativ-Platz bleibt leer (der Handelnde kommt über die Steuerung) */
  if (!vk.finit) rahmenListe = rahmenListe.map(r => {
    const rollen = Object.assign({}, r.rollen);
    delete rollen.nom;
    return Object.assign({}, r, { rollen, ohneSubjekt: true });
  });
  const z = ordneZu(kands.filter(k => !rahmenListe.some(r => r.kern === k) || true), rahmenListe.map(r => r.kern ? Object.assign({}, r, { rollen: Object.assign({}, r.rollen) }) : r), finitPn, vk.passiv);
  const r = z.rahmen;
  const belegt = Object.assign({}, z.belegt);
  /* das feste Wort einer Wendung („Widerspruch einlegen“) ist keine Rolle – außer die Wendung gibt ihm ausdrücklich eine („die Kosten tragen“: thema) */
  if (r.kern) for (const [s, k] of Object.entries(belegt)) if (k === r.kern && !(z.rollen && z.rollen[s])) delete belegt[s];

  const rollen = {};
  for (const [s, k] of Object.entries(belegt)) {
    const rolle = z.rollen[s];
    if (!rollen[rolle]) rollen[rolle] = rollenWert(k);
  }
  const benutzt = new Set(Object.values(z.belegt));
  /* Passiv mit „von“, wo das Verb auch eine Quelle mit „von“ hat („wurde von der Stadtkasse erhoben“ / „wird von Ihnen zurückgefordert“):
     eine Behörde/Organisation ist der Handelnde, der Leser die Quelle */
  /* „Bei alleinigem Bezug von Pflegegeld ist … nachzuweisen“: ein „von“ mit einer Sache (Geld, Leistung, Dokument) ist kein Handelnder des Passivs */
  if (vk.passiv && rollen.agens && /^von\b/i.test(String(rollen.agens.text || '')) && !['leser', 'absender'].includes(rollen.agens.ref)
      && (rollen.agens.typ || []).length && !(rollen.agens.typ || []).some(t => ['behoerde', 'organisation', 'person'].includes(t))) { rollen.quelle = rollen.agens; delete rollen.agens; }
  if (vk.passiv && rollen.quelle && !rollen.agens) {
    const k = z.belegt[Object.keys(z.rollen).find(s => z.rollen[s] === 'quelle' && z.belegt[s])];
    if (k && k.praep === 'von' && k.ref !== 'leser' && (k.typ || []).some(t => ['behoerde', 'organisation', 'person'].includes(t))) { rollen.agens = rollen.quelle; delete rollen.quelle; }
  }
  /* Wendung ohne eigenes Thema („die Kosten tragen“): das feste Wort ist das Thema */
  if (r.kern && r.wendung && !rollen.thema && !Object.values(z.rollen).includes('thema') && r.kern.art === 'NP') rollen.thema = rollenWert(r.kern);
  /* Imperativ: Leser ist der Handelnde */
  if (vk.imperativ && !rollen.agens) rollen.agens = { ref: 'leser', kurz: 'leser', text: 'Sie' };
  if (vk.bitteZu) {
    for (const [k, v] of Object.entries(rollen)) if (k !== 'thema' && v && v.ref === 'leser') delete rollen[k];
    rollen.agens = { ref: 'leser', kurz: 'leser', text: 'Sie' };
  }

  /* Modalität */
  let op = vk.op;
  if (!op && r.modal && r.wendung) op = r.modal;
  /* „Den Unterlagen ist zu entnehmen, …“, „Es ist zu erwarten, …“: sein + zu bei Verben des Erkennens ist eine Feststellung, keine Pflicht */
  if (op === 'sein_zu' && SEIN_ZU_FESTSTELLUNG.has(String(vollLemma || '').toLowerCase())) op = 'feststellung';
  /* „Ein Widerspruch ist nicht erforderlich.“, „Ihre Unterschrift ist notwendig.“: prädikatives Pflicht-Adjektiv (unflektiert) */
  const vl0 = String(vollLemma || '').toLowerCase();
  if (!op && vl0 === 'sein' && vk.zeit !== 'vergangenheit'
    && els.some(st => st.bis - st.von === 1 && st.lesarten.some(l => l.art === 'ADJ' && l.l && l.l.e && l.l.e.zu && l.l.e.zu.modal === 'pflicht' && wort(st) === String(l.lemma).toLowerCase()))) op = 'adj_pflicht';
  /* „Es besteht kein Handlungsbedarf.“: ausdrücklich nichts zu tun */
  if (!op && ['bestehen', 'sein', 'geben'].includes(vl0) && neg.neg && vk.zeit !== 'vergangenheit'
    && els.some(st => /^handlungsbedarf$/i.test(String((npLesart(st) || {}).lemma || '')))) op = 'adj_pflicht';
  const z2 = zusatzangaben(t.nachfeld ? els.concat(t.nachfeld) : els, kands, gebraucht);
  /* „Sie dürfen nicht vor dem 01.03.2027 einreisen“: beim Dürfen bleibt das Verbot (für die Zeit davor) */
  const negiertRoh = !!neg.neg || (neg.zusatz.includes('nicht_vor') && op === 'duerfen');
  let modal, negiert = false;
  if (op && MODAL_TAB[op]) {
    modal = MODAL_TAB[op][negiertRoh ? 1 : 0];
    if (negiertRoh && !SCHLUCKT_NEG.has(op)) negiert = true;
  } else {
    if (vk.zeit === 'vergangenheit' || vk.zustand) modal = 'tatsache';
    else if (vk.passiv || (rollen.agens && rollen.agens.ref === 'absender') || BEHOERDEN_HANDLUNG.has(r.bed) && !(rollen.agens && rollen.agens.ref === 'leser')) modal = 'ankuendigung';
    else modal = 'tatsache';
    negiert = negiertRoh;
  }
  if (vk.konj2 && !op) modal = 'moeglichkeit';
  /* „bitte“ im Satz mit dem Leser als Handelndem (oder Imperativ) = Aufforderung */
  const bitte = els.some(st => hat(st, l => l.logik === 'bitte' && l.art === 'ADV'));
  if (bitte && (vk.imperativ || (rollen.agens && rollen.agens.ref === 'leser')) && vk.zeit !== 'vergangenheit') {
    if (['tatsache', 'aufforderung', 'ankuendigung'].includes(modal)) { modal = negiertRoh ? 'verbot' : 'aufforderung'; negiert = false; }
  }

  const offen = [];
  if (standard) offen.push('verb_unbekannt');
  if (z.unsicher) offen.push('bedeutung_mehrdeutig');
  if (vk.voll && vk.voll.ohneTeil) offen.push('partikel_fehlt');
  if (op === 'sein_zu' && negiertRoh) offen.push('sein_zu_verneint');
  const unbekannt = els.filter(st => hat(st, l => l.unbekannt) && !hat(st, l => l.art === 'NAME' && l.lemma && /^\p{Lu}/u.test(l.lemma))).length;

  let sicherheit = 1;
  if (standard) sicherheit -= 0.35;
  if (vk.verben.some(v => v.geraten || (v.l && v.l.geraten))) { sicherheit -= 0.2; offen.push('verb_geraten'); }
  if (z.unsicher) sicherheit -= 0.3;
  sicherheit -= Math.min(0.4, unbekannt * 0.1);
  if (!rollen.agens && !vk.passiv && t.typ !== 'ZU' && r.rollen && r.rollen.nom === 'agens') sicherheit -= 0.15;
  if (offen.includes('sein_zu_verneint')) sicherheit -= 0.3;

  const frame = {
    handlung: r.bed, verb: r.verb || vollLemma, modal, negiert, passiv: vk.passiv, zeit: vk.zeit,
    rollen, frist: z2.frist, betrag: z2.betrag,
    /* „am 05.01.2027“ in einem Satz über Vergangenes ist kein Termin, sondern eine Zeitangabe */
    termin: vk.zeit === 'vergangenheit' && z2.termin && !z2.termin.uhrzeit ? null : z2.termin,
    zeitangabe: vk.zeit === 'vergangenheit' && z2.termin && !z2.termin.uhrzeit ? Object.assign({ datum: z2.termin.datum }, z2.zeit || {}) : z2.zeit, verweise: z2.verweise,
    zusatz: neg.zusatz.length ? neg.zusatz : undefined, verneinungBezug: neg.bezug || undefined,
    typ: t.typ, text: els.map(s => s.text).join(' '),
    sicherheit: Math.max(0, Math.round(sicherheit * 100) / 100),
    offen: offen.length ? offen : undefined
  };
  if (r.wendung) frame.wendung = r.kern.text;
  /* übrige Gruppen als Angaben */
  const adj = [];
  for (const k of kands) {
    if (benutzt.has(k) || k === r.kern) continue;
    if (k.art === 'PP' && k.wert && (k.wert.art === 'DATUM' || k.wert.art === 'BETRAG')) continue;
    if (k.art === 'PP') adj.push({ praep: k.praep, bed: k.bed, text: k.text, lemma: k.lemma });
    else if (k.art === 'NP') adj.push({ text: k.text, lemma: k.lemma, kasus: M.kasusVon(k.kng).join('/') });
  }
  if (adj.length) frame.angaben = adj;
  /* Steuerinfo für zu-Infinitive: welche Rolle führt den zu-Satz aus, mit welcher Modalität */
  const steuer = steuerung(r, z, kands, vk, els, benutzt);
  if (steuer) frame._steuer = steuer;
  frame._kands = kands;
  frame._belegt = z.belegt;
  return frame;
}

/** Wer führt einen angehängten zu-Satz aus? Aus Verbrahmen (bitten, auffordern …), Adjektiv (verpflichtet …) oder Nomen (Gelegenheit …) */
function steuerung(r, z, kands, vk, els, benutzt) {
  const wert = slot => { const k = z.belegt[slot]; return k ? rollenWert(k) : null; };
  if (r.steuerung) {
    let slot = r.steuerung;
    if (vk.passiv && slot === 'akk') slot = 'nom';
    return { modal: r.modal || 'tatsache', agens: wert(slot) };
  }
  for (const st of els) {
    const a = st.lesarten.find(l => l.art === 'ADJ' && l.l && l.l.e && l.l.e.zu);
    if (a) {
      const s = a.l.e.zu;
      return { modal: s.modal, agens: s.steuerung === 'nom' ? wert('nom') : null };
    }
  }
  for (const k of kands) {
    if (k.zu) {
      const sub = z.belegt.nom && z.belegt.nom !== k ? rollenWert(z.belegt.nom) : null;
      const dat = z.belegt.dat ? rollenWert(z.belegt.dat) : null;
      return { modal: k.zu.modal, agens: r.bed === 'geben' ? dat : sub };
    }
  }
  return null;
}

/* ---------- 5. Satz analysieren und verknüpfen ---------- */
function analysiereAbschnitt(seg, eng) {
  const { stuecke } = eng.rechne(seg.tokens);
  const lex = eng.lex;
  const teile = teilsaetze(stuecke);
  const frage = seg.endet === '?';
  const ergebnisse = [];
  let letztesNP = null;
  for (let i = 0; i < teile.length - 1; i++) {
    const t = teile[i], n = teile[i + 1];
    const nV1 = n.typ === 'HS' && (n.v1 || (n.els[0] && ['so', 'dann'].includes(wort(n.els[0]))));
    const bitte = t.els.some(st => hat(st, l => l.logik === 'bitte'));
    if (t.typ === 'HS' && t.v1 && nV1 && !frage && !n.konj && !bitte) t.bedingungV1 = true;
  }
  for (let i = 0; i < teile.length; i++) {
    const t = teile[i];
    t.frage = frage;
    const ctx = {};
    if (t.typ === 'REL') {
      ctx.relEl = t.els.find(st => hat(st, l => l.art === 'PRON' && l.l && l.l.rel)) || null;
      ctx.antezedent = letztesNP;
    }
    let f = null;
    if (t.typ !== 'FRAG') f = rahmenTeilsatz(t, lex, ctx);
    /* letzte Nominalgruppe für einen folgenden Relativsatz merken */
    const src = t.antezedentAus || t;
    for (const st of src.els) {
      const np = npLesart(st) || ppLesart(st);
      if (np && np.art !== 'PRON') letztesNP = { lemma: np.lemma, typ: np.typ, text: st.text, pn: M.pnVonKNG(np.kng == null ? M.ALLE : np.kng) };
    }
    if (t.antezedentAus) {
      const np = t.antezedentAus.els.map(npLesart).filter(Boolean).pop();
      if (np) { ctx.antezedent = { lemma: np.lemma, typ: np.typ, text: np.text, pn: M.pnVonKNG(np.kng || M.ALLE) }; if (t.typ === 'REL' && f) { f = rahmenTeilsatz(t, lex, Object.assign(ctx, { relEl: t.els.find(st => hat(st, l => l.art === 'PRON' && l.l && l.l.rel)) })); } }
    }
    ergebnisse.push({ t, f });
  }

  /* Verknüpfen */
  const haupt = [];
  for (let i = 0; i < ergebnisse.length; i++) {
    const { t, f } = ergebnisse[i];
    if (!f) continue;
    const vor = ergebnisse.slice(0, i).reverse().find(x => x.f);
    const nach = ergebnisse.slice(i + 1).find(x => x.f);
    if (t.typ === 'NS' && t.subj) {
      const ziel = vor ? vor.f : nach ? nach.f : null;
      /* steht der Nebensatz vorne, gehört er zum folgenden Hauptsatz */
      const zielF = (!vor || vor.t.typ === 'ZU') && nach ? nach.f : (vor && vor.t.typ === 'NS' && nach && nach.t.typ === 'HS' && i === 1 ? nach.f : ziel);
      /* „da/weil … sonst …“ ist keine Begründung, sondern die Folge bei Nichtbefolgen */
      const logik = t.subj.logik === 'grund' && t.els.some(st => wort(st) === 'sonst') ? 'folge_sonst' : t.subj.logik;
      /* „Es ist (nicht) erforderlich, dass Sie … beifügen“: der dass-Satz ist die eigentliche Handlung, das Adjektiv gibt die Modalität */
      if (zielF && logik === 'inhalt' && vor && zielF === vor.f && zielF.handlung === 'sein' && ['pflicht', 'keine_pflicht'].includes(zielF.modal)
        && f.modal === 'tatsache' && !f.negiert && f.rollen.agens && f.rollen.agens.ref === 'leser' && haupt.includes(zielF)) {
        f.modal = zielF.modal;
        f.traeger = { handlung: zielF.handlung, verb: zielF.verb, rollen: zielF.rollen, modal: zielF.modal };
        for (const k of ['bedingung', 'bedingung_neg', 'folge_sonst', 'grund']) if (zielF[k] && !f[k]) f[k] = zielF[k];
        if (!f.frist && zielF.frist) f.frist = zielF.frist;
        zielF._angehaengt = true; zielF._ersetztDurch = f;
        haupt.splice(haupt.indexOf(zielF), 1);
        haupt.push(f);
        continue;
      }
      if (zielF) {
        verknuepfe(zielF, logik, f); f._angehaengt = true;
        /* „sind nur dann verpflichtet zu erscheinen und auszusagen, wenn …“: eine nachgestellte Bedingung gilt für alle verbundenen Verben des Satzes */
        if (zielF === (vor && vor.f) && /^bedingung/.test(logik)) {
          for (let tz = vor.t, k = ergebnisse.indexOf(vor) - 1; tz && tz.teiltMit && k >= 0; k--) {
            const x = ergebnisse[k];
            if (x.t !== tz.teiltMit) break;
            if (x.f && !x.f.bedingung && !x.f.bedingung_neg) verknuepfe(x.f._ersetztDurch || x.f, logik, f);
            tz = x.t;
          }
        }
        continue;
      }
    }
    if (t.typ === 'ZU' && t.konj && vor && vor.t.typ === 'ZU' && vor.f) {
      /* „…, das Formular auszufüllen und zu unterschreiben“: zweiter zu-Satz übernimmt Modalität, Handelnden und Frist des ersten */
      const v = vor.f._ersetztDurch || vor.f;
      if (f.modal === 'tatsache' || !f.modal) f.modal = v.modal;
      if (!f.rollen.agens && v.rollen.agens) f.rollen.agens = v.rollen.agens;
      if (!f.frist && v.frist) f.frist = v.frist;
      if (v.traeger) f.traeger = v.traeger;
      for (const k of ['bedingung', 'bedingung_neg', 'folge_sonst', 'grund']) if (v[k] && !f[k]) f[k] = v[k];
      if (t.konj === 'alternative') { (v.alternative = v.alternative || []).push(f); f._angehaengt = true; }
      continue;
    }
    if (t.typ === 'ZU') {
      const ziel = vor ? vor.f : nach ? nach.f : null;
      if (t.zuLogik) { if (ziel) { verknuepfe(ziel, t.zuLogik, f); f._angehaengt = true; if (!f.rollen.agens && ziel.rollen.agens) f.rollen.agens = ziel.rollen.agens; continue; } }
      if (ziel) {
        const st = ziel._steuer;
        if (st) {
          if (!f.rollen.agens && st.agens) f.rollen.agens = st.agens;
          const m0 = st.modal;
          if (m0 && MODAL_TAB[m0]) {
            /* verneint ist entweder der zu-Satz („…, nicht zu zahlen“) oder der Träger („Sie sind nicht verpflichtet, …“) */
            const negZu = f.negiert || ['keine_pflicht', 'verbot'].includes(f.modal);
            const NEG_TRAEGER = { pflicht: 'keine_pflicht', erlaubnis: 'verbot', moeglichkeit: 'unmoeglich' };
            f.modal = ziel.negiert && !negZu && NEG_TRAEGER[m0] ? NEG_TRAEGER[m0] : MODAL_TAB[m0][negZu ? 1 : 0];
            if (SCHLUCKT_NEG.has(m0)) f.negiert = false;
            /* „Bitte denken Sie daran, … vorzulegen“: ein Verb ohne eigene Modalität im Imperativ gibt die Aufforderung an den zu-Satz weiter */
            if (m0 === 'tatsache' && ziel.modal === 'aufforderung' && !negZu && !ziel.negiert) f.modal = 'aufforderung';
          }
          /* versäumen, vergessen, verpassen, unterlassen tragen selbst eine Verneinung: „Versäumen Sie nicht, … zu …“ = Aufforderung,
             „Unterlassen Sie es, … zu …“ = Verbot (zwei Verneinungen heben sich auf) */
          if (NEG_VERBEN.has(String(ziel.verb || ziel.handlung).toLowerCase()) && ziel.zeit !== 'vergangenheit' && !ziel.bedingung) {
            if (ziel.modal === 'verbot' && !f.negiert) { f.modal = 'aufforderung'; f.negiert = false; }
            else if (['aufforderung', 'pflicht'].includes(ziel.modal) && !f.negiert) f.modal = 'verbot';
          }
          /* Der zu-Satz ist die eigentliche Handlung; das steuernde Verb (bitten, auffordern …) wird zum Träger */
          f.traeger = { handlung: ziel.handlung, verb: ziel.verb, rollen: ziel.rollen, modal: ziel.modal };
          for (const k of ['bedingung', 'bedingung_neg', 'folge_sonst', 'grund']) if (ziel[k] && !f[k]) f[k] = ziel[k];
          if (!f.frist && ziel.frist) f.frist = ziel.frist;
          ziel._angehaengt = true; ziel._ersetztDurch = f; f._angehaengt = false;
          const pos = haupt.indexOf(ziel);
          if (pos >= 0) haupt.splice(pos, 1);
        } else { verknuepfe(ziel, 'inhalt', f); f._angehaengt = true; }
      }
      if (f.rollen.agens == null && vor && vor.f && vor.f.rollen.agens) f.rollen.agens = vor.f.rollen.agens;
    }
    if (t.bedingungV1 && nach) { verknuepfe(nach.f, 'bedingung', f); f._angehaengt = true; continue; }
    if (t.typ === 'HS' && t.v1 && !f.modal.startsWith('aufforderung') && nach && nach.t.typ === 'HS' && t.els.length && !t.frage) {
      /* „Sollten Sie …, wird …“, „Kommen Sie … nicht nach, …“ → Bedingung */
      const naechsterV1 = nach.t.v1 || (nach.t.els[0] && ['so', 'dann'].includes(wort(nach.t.els[0])));
      if (naechsterV1) { if (f.modal === 'pflicht' && f.verb === 'sollen') f.modal = 'tatsache'; verknuepfe(nach.f, 'bedingung', f); f._angehaengt = true; continue; }
    }
    if (t.typ === 'HS' && t.v1 && f.modal === 'aufforderung' && nach && (nach.t.v1 || (nach.t.els[0] && ['so', 'dann'].includes(wort(nach.t.els[0])))) && !f.rollen.agens) {
      /* kein Imperativ */
    }
    if (t.typ === 'HS' && t.v1 && vkBedingungDurchSollen(t, f) && nach && nach.t.typ === 'HS') {
      f.modal = f.negiert ? 'tatsache' : 'tatsache';
      verknuepfe(nach.f, 'bedingung', f); f._angehaengt = true; continue;
    }
    if (t.typ === 'REL') { f.relativZu = ctxText(ergebnisse, i); }
    /* verbundener Hauptsatz ohne eigenes Subjekt („…, sondern rechnen ihn … auf“, „… und senden … zurück“): Handelnder vom vorigen */
    if (t.konj && t.typ === 'HS' && !f.rollen.agens && !f.passiv && vor && vor.f && vor.f.rollen.agens) f.rollen.agens = vor.f.rollen.agens;
    /* „zeigen Sie dies bitte an und legen eine Bescheinigung vor“: zweiter Teil ohne eigenes Subjekt ist ebenfalls Aufforderung */
    if (t.konj === 'und' && t.typ === 'HS' && t.v1 && vor && vor.f && f.modal === 'tatsache' && !f.negiert) {
      const v = vor.f._ersetztDurch || vor.f;
      const eigenesSubj = t.els[1] && hat(t.els[1], l => l.art === 'PRON' && l.l && l.l.pn && (l.kng & M.KASUS_MASKE.nom));
      if (v.modal === 'aufforderung' && !eigenesSubj) {
        f.modal = 'aufforderung';
        for (const k of ['bedingung', 'bedingung_neg']) if (v[k] && !f[k]) f[k] = v[k];
      }
    }
    /* „Bitte füllen Sie das Formular bis zum 10.12.2026 aus und senden Sie es zurück“: die Frist des ersten Auftrags gilt auch für den zweiten.
       „Bitte denken Sie in den nächsten 10 Tagen daran und begleichen Sie …“: „denken … daran“ ist nur die Erinnerung, der Auftrag ist der zweite Teil */
    if (t.konj === 'und' && t.typ === 'HS' && vor && vor.f && f.modal === 'aufforderung' && !f.negiert) {
      const v = vor.f._ersetztDurch || vor.f;
      if (v.modal === 'aufforderung' && !v.negiert) {
        if (!f.frist && v.frist) f.frist = v.frist;
        if (v.verb === 'denken' && /\bdaran\b/i.test(String(v.text)) && !(v.rollen && v.rollen.thema)) { const k = haupt.indexOf(v); if (k >= 0) { haupt.splice(k, 1); v._angehaengt = true; } }
      }
    }
    if (t.konj === 'alternative' && vor && vor.f) { (vor.f.alternative = vor.f.alternative || []).push(f); f._angehaengt = true; continue; }
    /* „…, andernfalls/sonst …“ im selben Satz: Folge, wenn der vorige Auftrag nicht befolgt wird */
    if (t.typ === 'HS' && vor && vor.f && t.els.slice(0, 2).some(st => hat(st, l => l.logik === 'folge_sonst'))) {
      verknuepfe(vor.f._ersetztDurch || vor.f, 'folge_sonst', f); f._angehaengt = true; continue;
    }
    haupt.push(f);
  }
  return { teile: ergebnisse.map(x => ({ typ: x.t.typ, text: x.t.els.map(s => s.text).join(' '), subj: x.t.subj && x.t.subj.wort })), rahmen: ergebnisse.map(x => x.f).filter(f => f && !f._angehaengt), stuecke };
}

function vkBedingungDurchSollen(t, f) {
  const erst = t.els[0];
  return erst && /^sollten?$/.test(wort(erst)) && f.modal !== 'aufforderung';
}
function ctxText(ergebnisse, i) {
  for (let j = i - 1; j >= 0; j--) { const np = ergebnisse[j].t.els.map(npLesart).filter(Boolean).pop(); if (np) return np.lemma; }
  return null;
}

function verknuepfe(ziel, logik, f) {
  const feld = { bedingung: 'bedingung', bedingung_neg: 'bedingung_neg', einschraenkung: 'bedingung', grund: 'grund', zweck: 'zweck', inhalt: 'inhalt',
    inhalt_frage: 'inhalt', zeit_vor: 'zeitbezug', zeit_nach: 'zeitbezug', zeit_bis: 'zeitbezug', zeit_ab: 'zeitbezug', zeit_gleich: 'zeitbezug',
    dauer: 'bedingung', folge: 'folge', folge_sonst: 'folge_sonst', einraeumung: 'einraeumung', mittel: 'mittel', zusatz: 'zusatz', vergleich: 'vergleich', ohne: 'ohne' }[logik] || 'bezug';
  f.logik = logik;
  if (ziel[feld]) { (ziel.weitere = ziel.weitere || []).push({ feld, rahmen: f }); return; }
  ziel[feld] = f;
}

/** Ganzer Text: Abschnitte, Rahmen, Verknüpfung über Satzgrenzen (andernfalls …, Aufzählungen nach Doppelpunkt) */
/** Spalten aus Tabulatoren oder breiten Leerräumen (aus PDF kopierte Tabellen) in „|“ umwandeln –
   nur wenn mindestens zwei aufeinanderfolgende Zeilen so gegliedert sind (ein einzelner Leerraum ist Zufall). */
function spaltenZuStrichen(text) {
  const zeilen = String(text).split(/\r?\n/);
  const spaltig = zeilen.map(z => !z.includes('|') && /\S(\t+| {3,})\S/.test(z.trim()));
  return zeilen.map((z, i) => spaltig[i] && (spaltig[i - 1] || spaltig[i + 1]) ? z.trim().replace(/\t+| {3,}/g, ' | ') : z).join('\n');
}

function analysiereText(text, eng, opt = {}) {
  const segs = eng.abschnitte(spaltenZuStrichen(text));
  const out = [];
  /* Tabellen gesondert lesen: ihre Zeilen haben keinen Satzbau */
  const TAB = require('./tabelle.js');
  const tabellen = TAB.findeTabellen(segs);
  const inTabelle = new Map();
  for (const g of tabellen) { const tab = TAB.leseTabelle(g, eng); for (const s of g) inTabelle.set(s, { g, tab }); }
  for (const seg of segs) {
    const tb = inTabelle.get(seg);
    if (tb) {
      if (seg !== tb.g[0]) continue;
      out.push({ nr: seg.nr, art: 'tabelle', text: tb.g.map(s => s.tokens.map((t, i, a) => (i && t.von > a[i - 1].bis ? ' ' : '') + t.t).join('')).join('\n'), teile: [], rahmen: [], tabelle: tb.tab, _stuecke: [] });
      continue;
    }
    const text = seg.tokens.map((t, i, a) => (i && t.von > a[i - 1].bis ? ' ' : '') + t.t).join('');
    const { tokens, klammern, ueberschrift } = vorbereiten(seg.tokens, eng.lex);
    const r = analysiereAbschnitt(Object.assign({}, seg, { tokens }), eng);
    const a = { nr: seg.nr, art: seg.art, text, punktZu: seg.punktZu, teile: r.teile, rahmen: r.rahmen, _stuecke: r.stuecke };
    if (ueberschrift) a.ueberschrift = ueberschrift;
    if (klammern.length) a.klammern = klammern;
    out.push(a);
  }
  /* Aufzählungspunkte an den einleitenden Satz hängen */
  for (const a of out) {
    if (a.art === 'punkt' && a.punktZu != null) {
      const ziel = out.find(x => x.nr === a.punktZu);
      const zf = ziel && ziel.rahmen[ziel.rahmen.length - 1];
      if (zf) (zf.liste = zf.liste || []).push(a.text);
    }
  }
  /* „Andernfalls …“ / „Sonst …“ → Folge des vorigen Auftrags */
  for (let i = 1; i < out.length; i++) {
    const a = out[i];
    const erst = a._stuecke[0];
    if (!erst || !hat(erst, l => l.logik === 'folge_sonst')) continue;
    for (let j = i - 1; j >= 0; j--) {
      const auftrag = out[j].rahmen.find(f => ['pflicht', 'aufforderung'].includes(f.modal) || (f.inhalt && ['pflicht', 'aufforderung'].includes(f.inhalt.modal)));
      if (auftrag && a.rahmen.length) {
        const ziel = auftrag.inhalt && ['pflicht', 'aufforderung'].includes(auftrag.inhalt.modal) ? auftrag.inhalt : auftrag;
        ziel.folge_sonst = a.rahmen[0];
        a.rahmen[0].logik = 'folge_sonst';
        a.folgeZu = out[j].nr;
        break;
      }
    }
  }
  if (!opt.intern) for (const a of out) { delete a._stuecke; for (const f of a.rahmen) aufraeumen(f); }
  return { abschnitte: out };
}

/** Vor der Analyse: Einschübe in Klammern („(ELSTER)“, „(§ 347 AO)“) und eine Überschrift vor einem Doppelpunkt
   („Zahlungshinweis: …“, „Hinweis zu den Folgen fehlender Mitwirkung: …“) sind nicht Teil des Satzbaus. */
function vorbereiten(tokens, lex) {
  const klammern = [];
  let out = [];
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].t === '(') {
      let tiefe = 0, j = i;
      for (; j < tokens.length; j++) { if (tokens[j].t === '(') tiefe++; else if (tokens[j].t === ')' && --tiefe === 0) break; }
      if (j < tokens.length) { klammern.push(tokens.slice(i + 1, j).map(t => t.t).join(' ')); i = j; continue; }
    }
    out.push(tokens[i]);
  }
  /* „nicht später als“ = „spätestens“, „nicht früher als“ = „frühestens“: eine Zeitgrenze, keine Verneinung der Handlung */
  for (let i = 0; i + 2 < out.length; i++) {
    if (/^nicht$/i.test(out[i].t) && /^(später|früher)$/i.test(out[i + 1].t) && /^als$/i.test(out[i + 2].t)) {
      const w = /^s/i.test(out[i + 1].t) ? 'spätestens' : 'frühestens';
      out.splice(i, 3, Object.assign({}, out[i + 1], { t: w, n: w, von: out[i].von, bis: out[i + 2].bis, gross: out[i].gross }));
    }
  }
  /* „nicht nur X, sondern auch Y“ heißt „X und Y“: beide Teile gelten, keine Verneinung */
  for (let i = 0; i + 1 < out.length; i++) {
    if (!(/^nicht$/i.test(out[i].t) && /^nur$/i.test(out[i + 1].t))) continue;
    let j = i + 2;
    while (j + 2 < out.length && j < i + 16 && !['.', ';', '?', '!'].includes(out[j].t) && !(out[j].t === ',' && /^sondern$/i.test(out[j + 1].t) && /^auch$/i.test(out[j + 2].t))) j++;
    if (!(j + 2 < out.length && out[j].t === ',' && /^sondern$/i.test(out[j + 1].t) && /^auch$/i.test(out[j + 2].t))) continue;
    const und = Object.assign({}, out[j + 1], { t: 'und', n: 'und', gross: false });
    out.splice(j, 3, und);
    out.splice(i, 2);
    /* das erste Wort des Satzes wird wieder groß geschrieben gelesen („Nicht nur die Erklärung …“ → „Die Erklärung …“) */
    if (i === 0 && out[0] && out[0].art === 'WORT') out[0] = Object.assign({}, out[0], { gross: true });
  }
  /* Einschub zwischen zwei Gedankenstrichen („– spätestens bis zum 11.11.2026 –“): Striche weg, Inhalt bleibt im Satz */
  const striche = out.map((t, i) => /^[–—]$/.test(t.t) || (t.t === '-' && out[i - 1] && out[i + 1] && out[i - 1].bis < t.von && t.bis < out[i + 1].von) ? i : -1).filter(i => i >= 0);
  if (striche.length >= 2 && striche.length % 2 === 0 && out.some(t => t.t === '.')) { const weg = new Set(striche); out = out.filter((t, i) => !weg.has(i)); }
  /* Anschrift im Satz („für den Wohnraum Fliederweg 8, 99102 Musterstadt, ein …“): die Kommas um „PLZ Ort“ trennen keine Teilsätze */
  for (let i = 0; i < out.length - 2; i++) {
    if (out[i].t === ',' && out[i + 1].art === 'ZAHL' && /^\d{5}$/.test(out[i + 1].t) && out[i + 2].art === 'WORT' && out[i + 2].gross) {
      let j = i + 3;
      while (j < out.length && out[j].art === 'WORT' && out[j].gross && j < i + 5) j++;
      if (out[j] && out[j].t === ',') out.splice(j, 1);
      out.splice(i, 1);
    }
  }
  /* Überschrift: bis zu 8 Wörter vor dem ersten Doppelpunkt, darin kein (kleingeschriebenes) finites Verb, danach ein großgeschriebener Satzanfang */
  let ueberschrift = null;
  const dp = out.findIndex(t => t.t === ':');
  if (dp > 0 && dp <= 8 && out.length > dp + 3 && out[0].gross && out[dp + 1].art === 'WORT' && out[dp + 1].gross) {
    const kopf = out.slice(0, dp);
    /* Lexikon-Lesarten haben die Form { lemma, wa, vf, … } */
    const istVerb = (w, vfs) => (lex.lesarten(w) || []).some(l => l.wa === 'V' && vfs.includes(l.vf));
    const verb = kopf.some((t, i) => t.art === 'WORT' && i > 0 && !t.gross && istVerb(t.t, ['fin', 'zuinf']));
    const erstVerb = istVerb(kopf[0].t, ['zuinf']);
    if (!verb && !erstVerb && kopf.every(t => t.art === 'WORT' || /^[-–§.,\d]$/.test(t.t) || t.art === 'ZAHL')) {
      ueberschrift = kopf.map(t => t.t).join(' ');
      out = out.slice(dp + 1);
    }
  }
  if (!out.length) return { tokens, klammern: [], ueberschrift: null };
  return { tokens: out, klammern, ueberschrift };
}

function aufraeumen(f) {
  if (!f || typeof f !== 'object') return;
  delete f._steuer; delete f._kands; delete f._belegt; delete f._angehaengt;
  for (const k of ['bedingung', 'bedingung_neg', 'folge_sonst', 'inhalt', 'zweck', 'grund', 'zeitbezug', 'folge', 'einraeumung', 'mittel', 'zusatz', 'vergleich', 'ohne', 'bezug']) if (f[k] && typeof f[k] === 'object' && f[k].handlung !== undefined) aufraeumen(f[k]);
  for (const a of f.alternative || []) aufraeumen(a);
  for (const w of f.weitere || []) aufraeumen(w.rahmen);
}

module.exports = { analysiereText, analysiereAbschnitt, teilsaetze, MODAL_TAB };
