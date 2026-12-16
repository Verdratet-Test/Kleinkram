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
    version: '0.12.9',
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
      text = eingang(text, this.lex, o);
      /* OCR-Lesefehler in Daten und Beträgen vorher reparieren (abschalten: { ocr: false }) */
      const quelle = o.ocr === false ? text : O.repariere(text);
      const r = S.analysiereText(quelle, this, o);
      /* der Text mit seinen Zeilen, für Regeln, die Zeilen brauchen (Spaltenkopf über Werten, Datum am Zeilenende) */
      Object.defineProperty(r, 'quelltext', { value: quelle, enumerable: false });
      return r;
    },
    /** Zusammenfassung eines ganzen Briefs: Aufgaben, Fristen, Termin, Betrag, Zahlung, Antrag, Briefart */
    brief(text) {
      const analyse = this.analysiere(text);
      return Object.assign(require('./brief.js').fasseZusammen(analyse, this), { analyse });
    }
  };
}

/** Eingang vereinheitlichen, bevor gelesen wird. Saubere Texte bleiben gleich.
   – Unicode: zerlegte Umlaute (NFD aus PDF/macOS) → NFC, geschützte und schmale Leerzeichen → Leerzeichen, Ligaturen fi/fl
   – Fremdbuchstaben, die eine Texterkennung statt deutscher liest („Datım“): ı → i, ł → l
   – Randmüll am Zeilenanfang („EL Bitte reichen Sie …“, „~ Termin …“): ein kurzes Stück aus Buchstaben oder Satzzeichen
     ohne Lexikon-Lesart vor einem bekannten großgeschriebenen Wort wird entfernt (abschalten: { randmuell: false }).
     Aufzählungszeichen („a)“, „1.“, „-“, „•“, „§“) und bekannte Wörter („Am“, „Im“, „Es“) bleiben. */
function eingang(text, lex, o = {}) {
  text = String(text).normalize('NFC').replace(/[\u00a0\u2007\u2009\u202f]/g, ' ').replace(/\ufb01/g, 'fi').replace(/\ufb02/g, 'fl')
    .replace(/\u0131/g, 'i').replace(/\u0142/g, 'l');
  /* Datum auf eigener (oft zentrierter) Zeile mitten im Satz: „… die Beseitigung der Mängel bis zum“ / „10.06.2024“ / „wie folgt nachzuweisen …“ → eine Zeile */
  text = text.replace(/(\b(?:bis zum|bis|spätestens|zum|am|vom)[ \t]*)\r?\n(?:[ \t]*\r?\n)*[ \t]*(\d{1,2}\.\d{1,2}\.\d{2,4})[ \t]*\r?\n(?:[ \t]*\r?\n)*[ \t]*(?=[a-zäöüß])/g, '$1 $2 ');
  /* fehlendes Komma vor dem zu-Infinitiv: „Hiermit fordere ich Sie auf diese Forderung bis … zu begleichen“ – „auf“ ist die Verbpartikel, nicht die Präposition */
  text = text.replace(/\b((?:fordere|fordern|forderte|forderten)\s+(?:ich|wir)\s+(?:Sie|Dich|dich|Euch|euch)\s+(?:(?:hiermit|hierdurch|nochmals|erneut|letztmalig|daher|deshalb)\s+)*auf)[ \t]+(?=(?:[^,;:!?.]|\d\.){3,200}?\bzu\s+[a-zäöüß]+(?:en|ern|eln)\b)/g, '$1, ');
  if (o.randmuell === false) return text;
  const bekannt = w => (lex.lesarten(w) || []).length > 0;
  return text.replace(/^([ \t]*)([^\s\d]{1,3})[ \t]+(?=([A-ZÄÖÜ][a-zäöüß]{2,})(?![\p{L}]))/gmu, (m0, ws, t, w) => {
    const muell = /^\p{L}+$/u.test(t) || /^[\[\]~_=+%&$#@!?;:,'"‚`´^°]+$/u.test(t);
    return muell && !bekannt(t) && bekannt(w) ? ws : m0;
  });
}

module.exports = { erstelle, eingang };
