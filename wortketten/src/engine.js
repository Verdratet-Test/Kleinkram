'use strict';
/* Öffentliche Schnittstelle der Wortketten-Engine.
   const eng = erstelle();            // Node: lädt daten/ selbst
   const eng = erstelle({daten});     // Browser/Bündel: Daten mitgeben {lexikon:[{datei, inhalt}], ketten:[…]}
   eng.analysiere(text)               // → Abschnitte mit Wortketten und Bedeutungsrahmen */
const T = require('./token.js');
const L = require('./lexikon.js');
const K = require('./ketten.js');
const O = require('./ocr.js');

function erstelle(opt = {}) {
  const daten = opt.daten || require('./laden.js').ladeDaten(opt.ordner);
  const lex = L.baueLexikon(daten.lexikon);
  const regeln = [];
  for (const { inhalt } of daten.ketten) for (const k of inhalt.ketten || []) regeln.push(K.bereiteVor(k));
  let S = null;
  try { S = require('./satz.js'); } catch (e) { if (!/Cannot find module '\.\/satz\.js'/.test(e.message)) throw e; }

  const rechne = tokens => {
    const chart = K.rechne(tokens, lex, regeln);
    return { chart, stuecke: K.besteAbdeckung(chart) };
  };

  return {
    lex, regeln,
    version: '0.12.5',
    /** Prüft, ob ein Text als Ganzes von der Kette id erkannt wird (für Beispiele in den Daten) */
    findeKette(text, id) {
      let tokens = T.zerlege(text).filter(t => t.art !== 'UMBRUCH' && t.art !== 'ABSATZ');
      while (tokens.length && tokens[tokens.length - 1].art === 'SZ' && /[.!?]/.test(tokens[tokens.length - 1].t)) tokens.pop();
      const { chart } = rechne(tokens);
      const alle = chart.flat().filter(it => it.id === id);
      const ganz = alle.some(it => it.von === 0 && it.bis === tokens.length);
      const teil = alle.sort((a, b) => (b.bis - b.von) - (a.bis - a.von))[0];
      const unbekannt = tokens.filter(t => t.art === 'WORT' && !lex.lesarten(t.t).length).map(t => t.t);
      return { ganz, teil: teil && teil.text, unbekannt };
    },
    /** Lesbare Darstellung der besten Kettenabdeckung (zum Prüfen) */
    ketten(text) {
      const zeilen = [];
      for (const seg of T.abschnitte(T.zerlege(text))) {
        const { stuecke } = rechne(seg.tokens);
        zeilen.push(stuecke.map(s => {
          const it = s.lesarten[0];
          const tag = it.id || it.art;
          return s.bis - s.von > 1 || it.id ? `[${tag} ${s.text}]` : `${s.text}/${it.art}`;
        }).join(' '));
      }
      return zeilen;
    },
    rechne,
    abschnitte: text => T.abschnitte(T.zerlege(text)),
    analysiere(text, o = {}) {
      if (!S) throw new Error('Satzlogik (satz.js) fehlt');
      /* OCR-Lesefehler in Daten und Beträgen vorher reparieren (abschalten: { ocr: false }) */
      return S.analysiereText(o.ocr === false ? text : O.repariere(text), this, o);
    },
    /** Zusammenfassung eines ganzen Briefs: Aufgaben, Fristen, Termin, Betrag, Zahlung, Antrag, Briefart */
    brief(text) {
      const analyse = this.analysiere(text);
      return Object.assign(require('./brief.js').fasseZusammen(analyse, this), { analyse });
    }
  };
}

module.exports = { erstelle };
