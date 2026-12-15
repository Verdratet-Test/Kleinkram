'use strict';
/* Übersetzung der Aufgaben eines Briefs in Einfaches Deutsch (de), Türkisch (tr) und Englisch (en).
   Eigenes Modul: Die Engine braucht es nicht, und brief() ändert sich nicht, wenn es fehlt.
   Es liest nur das Ergebnis von brief() (aufgaben mit kern, betrag, abbuchung, zahlung) und baut daraus feste Sätze.

   const U = require('./src/uebersetzung.js');
   const ue = U.erstelle();                     // Node: lädt daten/uebersetzung selbst; Browser/Bündel: erstelle({daten})
   ue.uebersetze(eng.brief(text), 'tr')         // → { sprache, saetze:[{text, zeilen, sicher, teilweise, grund, original}], abdeckung }

   Grundsätze:
   - Übersetzt wird nur, was die Engine sicher verstanden hat (bekannte Handlung, nicht verneint, Sicherheit hoch).
     Alles andere bleibt Deutsch (text: null, grund nennt warum) – die App zeigt dann den Satz aus dem Brief.
   - Datum, Uhrzeit und Betrag bleiben unverändert. Namen von Dokumenten stehen in EN/TR zusätzlich auf Deutsch,
     damit man sie beim Amt nennen kann. Unbekannte Nomen werden nicht geraten, sondern auf Deutsch in „…“ gezeigt.
   - Bedingungen werden übersetzt, wenn ein Muster passt; sonst steht die Bedingung auf Deutsch dabei (teilweise: true). */

const VERSION = '0.2.0';
const SPRACHEN = ['de', 'tr', 'en'];
const ZAHLEN = new Set(['zahlen', 'überweisen', 'erstatten']);
const DET = { den: 'def', die: 'def', das: 'def', der: 'def', dem: 'def', des: 'def',
  ihren: 'poss', ihre: 'poss', ihr: 'poss', ihrem: 'poss', ihres: 'poss', ihrer: 'poss',
  diese: 'dem', diesen: 'dem', dieses: 'dem', dieser: 'dem', ein: 'indef', eine: 'indef', einen: 'indef', einem: 'indef',
  jede: 'jede', jeden: 'jede', jedes: 'jede', jeder: 'jede', alle: 'alle', sämtliche: 'alle', etwaige: 'etwaige', eventuelle: 'etwaige' };
/* Wortlaut im Deutschen direkt einsetzbar (Akkusativ gleich Nominativ oder schon Akkusativ) */
const DE_DIREKT = /^(den|die|das|ihren|ihre|ihr|diese|diesen|dieses|eine|einen|ein|alle|sämtliche|etwaige|eventuelle|jede|jedes|jeden)$/i;
const KEIN_OBJEKT = /^(minuten|stunden|tage|tagen|wochen|monate|unabhängig|woche|monat|jahr|tag|dies|diesen|das|es|er|sie|ihn|ihm|ihr|ihnen|diese|dieser|dieses|welche|wir|ich)$/i;

function ladeDatenNode() {
  const fs = require('fs'), path = require('path');
  const ordner = path.join(__dirname, '..', 'daten', 'uebersetzung');
  const lies = f => JSON.parse(fs.readFileSync(path.join(ordner, f), 'utf8'));
  return { handlungen: lies('handlungen.json'), woerter: lies('woerter.json') };
}

function erstelle(opt = {}) {
  const daten = opt.daten || ladeDatenNode();
  /* \b kennt in JavaScript nur ASCII – vor „überwiesen“ oder nach „Änderung“ griffe es nie; daher Wortgrenze über Unicode-Buchstaben */
  const muster = m => new RegExp(String(m).replace(/\\b/g, '(?:(?<![\\p{L}\\p{N}])(?=[\\p{L}\\p{N}])|(?<=[\\p{L}\\p{N}])(?![\\p{L}\\p{N}]))'), 'iu');
  const H = daten.handlungen.handlungen, BED = daten.handlungen.bedingungen.map(b => Object.assign({}, b, { re: muster(b.muster) }));
  const TX = daten.handlungen.texte, NOMEN = daten.woerter.nomen, ADJ = daten.woerter.adjektive;
  const ALIAS = {};
  for (const [k, v] of Object.entries(H)) { ALIAS[k] = k; for (const a of v.alias || []) ALIAS[a] = k; }

  const gross = (s, spr) => s ? s.charAt(0).toLocaleUpperCase(spr === 'tr' ? 'tr' : 'de') + s.slice(1) : s;
  const fuelle = (muster, werte) => muster.replace(/\{(\w+)\}/g, (_, k) => werte[k] != null ? werte[k] : '');
  const zitat = t => '„' + String(t).trim().replace(/\s+([,.;:])/g, '$1').replace(/\s+/g, ' ') + '“';
  /* in EN/TR ohne deutschen Artikel: „Umsatzsteuererklärung“ statt „die Umsatzsteuererklärung“ */
  const zitatFremd = t => zitat(String(t).trim().replace(/^(der|die|das|den|dem|des|ein|eine|einen|einem|diese[nmrs]?)\s+/i, '').replace(/^(ihre[nmrs]?|unsere[nmrs]?)\s+/i, '').replace(/^(oben\s+)?genannte[nmrs]?\s+/i, ''));
  /* Kompositum: Grundwort aus dem Wörterbuch („Immatrikulationsbescheinigung“ → Bescheinigung); das ganze Wort steht dann in Klammern */
  const GRUNDWOERTER = (daten.woerter.grundwoerter || []).filter(n => NOMEN[n]).sort((a, b) => b.length - a.length);
  function nomenEintrag(wort) {
    if (NOMEN[wort]) return { e: NOMEN[wort], kompositum: false };
    const g = GRUNDWOERTER.find(n => wort.length > n.length + 2 && wort.toLowerCase().endsWith(n.toLowerCase()));
    return g ? { e: Object.assign({}, NOMEN[g], { dok: true }), kompositum: true } : null;
  }

  function adjStamm(w) {
    const x = w.toLowerCase();
    for (const s of [x, x.replace(/(en|em|er|es|e)$/, '')]) if (ADJ[s]) return s;
    return null;
  }
  /* „Ihren gültigen Personalausweis“ → {det:'poss', adj:['gültig'], nomen:'Personalausweis'}; null, wenn mehr dasteht als Artikel, Adjektive und ein bekanntes Nomen */
  function zerlegeObjekt(text) {
    let w = String(text || '').trim().split(/\s+/).filter(Boolean);
    let det = 'none';
    if (w.length && DET[w[0].toLowerCase()]) { det = DET[w[0].toLowerCase()]; w = w.slice(1); }
    const adj = [];
    while (w.length > 1) {
      if (w[0].toLowerCase() === 'oben' && /^genannt/i.test(w[1])) { w = w.slice(1); continue; }
      const st = adjStamm(w[0]); if (!st) break; adj.push(st); w = w.slice(1);
    }
    const ne = w.length === 1 ? nomenEintrag(w[0]) : null;
    if (!ne) return null;
    return { det, adj, nomen: w[0], e: ne.e };
  }
  function objektEn(o) {
    const kopf = [...o.adj.map(a => ADJ[a].en), o.e.en].join(' ');
    const pl = o.e.pl;
    const vor = { def: 'the ', poss: 'your ', dem: pl ? 'these ' : 'this ', indef: pl ? '' : (/^[aeiou]/i.test(kopf) ? 'an ' : 'a '),
      jede: pl ? 'all ' : 'every ', alle: 'all ', etwaige: 'any ', none: '' }[o.det];
    return vor + kopf + (o.e.dok ? ' (' + o.nomen + ')' : '');
  }
  function objektTr(o, kasus) {
    const adj = o.adj.map(a => ADJ[a].tr).join(' ');
    const mit = s => s == null ? null : (adj ? adj + ' ' : '') + s;
    const f = o.e.tr, k = kasus || 'akk';
    /* Kasus: akk (Standard), nom, dat, gen; fehlt die Form im Glossar, wird zitiert statt geraten */
    const form = k === 'nom' ? f.nom : f[k], formPoss = k === 'nom' ? f.poss : f['poss_' + k];
    if (form == null) return null;
    const t = {
      def: mit(form), poss: mit(formPoss), dem: 'bu ' + mit(form),
      /* unbestimmt: Einzahl „bir kopya“ ohne Akkusativ; Mehrzahl als Objekt mit Akkusativ („bilgileri“), „bilgiler okuyun“ wäre falsch */
      indef: k === 'akk' && !o.e.pl ? 'bir ' + mit(f.nom) : mit(form), none: k === 'akk' && !o.e.pl ? mit(f.nom) : mit(form),
      jede: 'her ' + mit(form), alle: 'tüm ' + mit(form), etwaige: 'olası ' + mit(form) }[o.det];
    if (t == null || /null/.test(t)) return null;
    return t + (o.e.dok ? ' (' + o.nomen + ')' : '');
  }
  function objektDe(text) {
    const w = String(text).trim().replace(/\s+-\s+/g, '- ').split(/\s+/);
    if ((DET[w[0].toLowerCase()] && DET[w[0].toLowerCase()] !== 'poss') || adjStamm(w[0])) w[0] = w[0].toLowerCase();
    return w.join(' ');
  }
  /* Rolle als Ort/Empfänger: nur Behörden und Organisationen mit Namen, ohne Präposition und Artikel */
  function stelle(r) {
    if (!r || !r.text || !(r.typ || []).some(t => ['behoerde', 'organisation'].includes(t))) return null;
    const t = String(r.text).replace(/^(an|auf|in|bei|zu|zum|zur|beim|ins|im|über|mit)\s+/i, '').replace(/^(den|die|das|dem|der)\s+/i, '').trim();
    if (!t || /^(uns|mir|ihnen)$/i.test(t)) return null;
    return t;
  }
  function terminText(t, spr) {
    if (!t) return null;
    if (typeof t === 'string') { const m = /^(\d{2}\.\d{2}\.\d{4})\s+(\d{1,2}:\d{2})$/.exec(t.trim()); return m ? m[1] + ', ' + fuelle(TX[spr].uhr, { uhr: m[2] }) : t; }
    const d = t.datum || null, u = t.uhrzeit || t.uhr || null;
    if (!d) return null;
    return u ? d + ', ' + fuelle(TX[spr].uhr, { uhr: u }) : d;
  }

  function aufgabeUebersetzen(a, brief, spr, zahlAufgaben) {
    const T = TX[spr];
    const k = a.kern || {};
    const raus = grund => ({ handlung: a.handlung, sicher: false, teilweise: false, text: null, zeilen: [], grund, original: a.text });
    const key = ALIAS[a.handlung];
    if (!key) return raus('handlung_unbekannt');
    const h = H[key];
    if (h.nur_wenn && !muster(h.nur_wenn).test(a.text || '')) return raus('handlung_unbekannt');
    if (k.negiert) return raus('verneint');
    if (k.sicherheit != null && k.sicherheit < 0.75) return raus('unsicher');
    const M = h[spr];
    let teilweise = false;

    /* Empfänger, der nicht das Amt ist („dies Ihrem Arbeitgeber mitzuteilen“): die Muster sagen „dem Amt“ – dann nicht übersetzen */
    if (h.an_amt) {
      const r = (k.rollen || {}).empfaenger || (k.rollen || {}).partner;
      if (r && r.text && r.ref !== 'absender' && ((r.typ || []).includes('person') || /arbeitgeber|dienstherr|vermieter|versicher|arzt|ärztin|schule|bank|rechtsanw/i.test(String(r.lemma || r.text)))) return raus('empfaenger_unklar');
    }

    /* Objekt: der Wortlaut der Rolle, nach vorn ergänzt um Artikel und Adjektive („Ihre oben genannte BG-Nummer“) */
    let satz = null;
    let thema = (k.rollen || {}).thema;
    if (thema && thema.text) {
      const i = String(a.text || '').indexOf(thema.text);
      if (i > 0) {
        const vor = a.text.slice(0, i).trim().split(/\s+/);
        let n = 0;
        while (n < 3 && vor.length > n) { const w = vor[vor.length - 1 - n]; if (DET[w.toLowerCase()] || w.toLowerCase() === 'oben' || (adjStamm(w) && adjStamm(w) !== w.toLowerCase())) n++; else break; }  /* ungebeugt („gesondert“) ist Adverb, nicht Teil des Objekts */
        if (n) thema = Object.assign({}, thema, { text: vor.slice(vor.length - n).join(' ') + ' ' + thema.text });
      }
    }
    if (thema && thema.text) {
      const w = String(thema.text).trim().split(/\s+/);
      while (w.length > 1 && adjStamm(w[0]) === w[0].toLowerCase()) w.shift();
      if (w.join(' ') !== String(thema.text).trim()) thema = Object.assign({}, thema, { text: w.join(' ') });
    }
    const themaGut = thema && thema.text && !/^\d/.test(thema.text) && !KEIN_OBJEKT.test(String(thema.lemma || thema.text).split(/\s+/).pop())
      && String(thema.text).length <= 90
      /* nacktes Wort vor einer Zahl ist eher Anschrift oder Nummer („… Frachtstraße 11 Schalter 2“) als ein Gegenstand */
      && !(!DET[String(thema.text).split(/\s+/)[0].toLowerCase()] && /^\s*\d/.test(String(a.text || '').slice(String(a.text || '').indexOf(thema.text) + thema.text.length)));
    let themaVoll = themaGut;
    /* Aufzählung („… Reisepass, … Lebenslauf sowie Nachweise …“): die Rolle trägt oft nur ein Glied – dann ohne Objekt, Liste im Brief */
    if (themaGut && /\bsowie\b/.test(a.text || '')) { themaVoll = false; teilweise = true; }
    if (themaGut && themaVoll) {
      const i = String(a.text || '').indexOf(thema.text);
      if (i >= 0 && /^\s*(,|sowie\b|und\b|oder\b|bzw\.?)/.test(a.text.slice(i + thema.text.length))) { themaVoll = false; teilweise = true; }
    }
    if (h.objekt === 'betrag') {
      let betrag = k.betrag;
      if (!betrag && zahlAufgaben === 1 && brief.betrag && !(themaGut && zerlegeObjekt(thema.text))) betrag = brief.betrag;
      if (betrag) satz = fuelle(M.betrag, { betrag });
      else if (themaGut && themaVoll) {
        const o = zerlegeObjekt(thema.text);
        const ob = o && (spr === 'de' ? objektDe(thema.text) : spr === 'en' ? objektEn(o) : objektTr(o, h.tr_kasus));
        if (ob) satz = fuelle(M.obj, { obj: ob });
      }
      if (!satz) satz = M.ohne;
    } else if (h.objekt === 'thema' && themaGut && themaVoll) {
      if (spr === 'de') {
        const w0 = String(thema.text).trim().split(/\s+/)[0];
        satz = M.obj && (DE_DIREKT.test(w0) || adjStamm(w0) || /^\p{Lu}/u.test(w0) && !DET[w0.toLowerCase()] && String(thema.text).split(/\s+/).length <= 3)
          ? fuelle(M.obj, { obj: objektDe(thema.text) }) : fuelle(M.zitat, { zitat: zitat(thema.text) });
      } else {
        const o = zerlegeObjekt(thema.text);
        const ob = o && M.obj ? (spr === 'en' ? objektEn(o) : objektTr(o, h.tr_kasus)) : null;
        satz = ob ? fuelle(M.obj, { obj: ob }) : fuelle(M.zitat, { zitat: zitatFremd(thema.text) });
      }
    } else satz = M.ohne;
    satz = gross(satz, spr);

    /* Bedingung, entfallende Pflicht */
    let vor = null;
    const zeilen = [];
    if (a.entfaellt) {
      vor = T.entfaellt;
      const g = a.voraussetzung && (a.voraussetzung.beleg ? String(a.voraussetzung.beleg).split(/[;:]/)[0].replace(/[.\s]+$/, '') : a.voraussetzung.grund);
      if (g) zeilen.push(T.grund + ': ' + zitat(g));
    } else if (a.bedingt || (a.voraussetzung && a.voraussetzung.ergebnis !== 'erfuellt')) {
      const bt = (k.bedingung && k.bedingung.text) || '';
      const quelle = bt || String(a.text || '').slice(0, 60);
      const b = BED.find(x => x.re.test(quelle));
      if (b) vor = b[spr];
      else if (bt) { vor = fuelle(T.nur_fall, { zitat: zitat(bt) }); teilweise = true; }
      else { vor = T.nur_faelle; teilweise = true; }
    }
    const text = vor ? vor + ' ' + satz : satz;

    /* Zusatzzeilen: Frist, Termin, Empfänger/Ort */
    if (a.frist) zeilen.push((a.gueltig ? T.gueltig : T.frist) + ': ' + a.frist);
    else if (a.bis_termin) zeilen.push(T.bis_termin);
    if (h.termin) {
      const tt = terminText(k.termin || brief.termin, spr);
      if (tt) zeilen.push(T.termin + ': ' + tt);
      const ort = key === 'erscheinen' && (stelle((k.rollen || {}).ziel) || stelle((k.rollen || {}).ort));
      if (ort) zeilen.push(T.ort + ': ' + zitat(ort));
    }
    if (ZAHLEN.has(key)) {
      const emp = stelle((k.rollen || {}).empfaenger) || stelle((k.rollen || {}).ziel);
      if (emp) zeilen.push(T.empfaenger + ': ' + zitat(emp));
    }
    if (h.an_amt) {
      const an = stelle((k.rollen || {}).empfaenger) || stelle((k.rollen || {}).partner);
      if (an) zeilen.push(T.an + ': ' + zitat(an));
    }
    if (a.wiederkehrend) zeilen.push(T.wiederkehrend);
    return { handlung: a.handlung, sicher: true, teilweise, text, zeilen, original: a.text };
  }

  function uebersetze(brief, sprache) {
    const spr = SPRACHEN.includes(sprache) ? sprache : 'de';
    const aufgaben = (brief && brief.aufgaben) || [];
    const zahlAufgaben = aufgaben.filter(a => ZAHLEN.has(ALIAS[a.handlung]) && !a.entfaellt).length;
    const saetze = [];
    if (brief && brief.zahlung === 'lastschrift') {
      const ab = brief.abbuchung || {};
      const t = ab.datum && (ab.betrag || brief.betrag) ? fuelle(TX[spr].lastschrift_am, { betrag: ab.betrag || brief.betrag, datum: ab.datum }) : TX[spr].lastschrift;
      saetze.push({ handlung: 'lastschrift', sicher: true, teilweise: false, text: t, zeilen: [TX[spr].deckung], original: null });
    }
    const gesehen = new Set();
    for (const a of aufgaben) {
      /* „für Deckung sorgen“ steckt schon im Lastschrift-Satz */
      if (saetze.length && saetze[0].handlung === 'lastschrift' && ALIAS[a.handlung] === 'sorgen') continue;
      const s = aufgabeUebersetzen(a, brief, spr, zahlAufgaben);
      const schluessel = (s.text || s.original) + '|' + s.zeilen.join('|');
      if (gesehen.has(schluessel)) continue;
      gesehen.add(schluessel);
      saetze.push(s);
    }
    const auf = saetze.filter(s => s.handlung !== 'lastschrift');
    return { sprache: spr, version: VERSION, saetze,
      abdeckung: { aufgaben: auf.length, uebersetzt: auf.filter(s => s.sicher).length, teilweise: auf.filter(s => s.sicher && s.teilweise).length } };
  }

  return { version: VERSION, sprachen: SPRACHEN.slice(), uebersetze };
}

module.exports = { erstelle, VERSION };
