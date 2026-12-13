// Kleinkram – Brief verstehen: Regelwerk (ohne KI, läuft komplett im Gerät)
const ENGINE = (() => {
  const MONATE = { januar: 1, februar: 2, märz: 3, maerz: 3, april: 4, mai: 5, juni: 6, juli: 7, august: 8, september: 9, oktober: 10, november: 11, dezember: 12 };
  const ABK = new Set(['abs', 'nr', 'str', 'ggf', 'bzw', 'ca', 'vgl', 'gem', 'inkl', 'evtl', 'usw', 'dr', 'hr', 'fr', 'st', 'tel', 'az', 'anl', 'bspw', 'ff', 'z', 'b', 'u', 'a', 'i', 'v', 'm', 's', 'd', 'h', 'o', 'e', 'g', 'n']);

  const tagOnly = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const plusTage = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const plusMonat = d => { const x = new Date(d.getFullYear(), d.getMonth() + 1, 1); const letzter = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); x.setDate(Math.min(d.getDate(), letzter)); return x; };
  const werktag = d => { const x = new Date(d); while (x.getDay() === 0 || x.getDay() === 6) x.setDate(x.getDate() + 1); return x; };
  const tageBis = (d, heute) => Math.round((tagOnly(d) - tagOnly(heute)) / 864e5);
  const dmy = d => String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear();

  // 1. Text glätten: harte Zeilenumbrüche mitten im Satz zusammenfügen
  function glaetten(raw) {
    const zeilen = raw.replace(/\r/g, '').replace(/\t/g, ' ').split('\n').map(z => z.replace(/ {2,}/g, ' ').trimEnd());
    const PUNKT = /^\s*([-•–*]|\d+[.)])\s+/;
    // Leerzeile zwischen zwei Teilen desselben Satzes entfernen (z. B. Texterkennung mit Leerzeilen zwischen allen Zeilen)
    let anrede = false;
    for (let i = 1; i < zeilen.length - 1; i++) {
      if (/^\s*(sehr geehrte|guten tag|hallo)/i.test(zeilen[i - 1])) anrede = true;
      if (/^\s*(mit freundlichen|freundliche grüße|hochachtungsvoll)/i.test(zeilen[i + 1])) anrede = false;
      const v = zeilen[i - 1].trim(), n = zeilen[i + 1].trim();
      if (anrede && !zeilen[i].trim() && v && n && !/[.!?:;]$/.test(v) && v.split(' ').length >= 4 && !PUNKT.test(zeilen[i + 1]) && !PUNKT.test(zeilen[i - 1]) && !/^\s*(mit freundlichen|freundliche grüße)/i.test(n)) { zeilen.splice(i, 1); i--; }
    }
    const out = [];
    let imText = false;
    for (const z of zeilen) {
      const prev = out.length ? out[out.length - 1] : '';
      const p = prev.trim(), istPunkt = PUNKT.test(z);
      if (/^\s*(sehr geehrte|guten tag|hallo)/i.test(z)) imText = true;
      const gruss = /^\s*(mit freundlichen|freundliche grüße|hochachtungsvoll)/i.test(z);
      if (gruss) imText = false;
      // Im Brieftext: Zeile ohne Satzende gehört zur nächsten (auch nach „:“ mitten im Satz, aber nicht vor Aufzählungen)
      const imSatz = imText && p && z.trim() && !istPunkt && !PUNKT.test(prev) && !gruss
        && !/^\s*(sehr geehrte|guten tag|hallo)/i.test(p) && !/[.!?;]$/.test(p) && (!/:$/.test(p) || p.split(' ').length > 3);
      const umbruch = imSatz || (prev && z.trim() && !istPunkt && !/[.:!?;,]$/.test(p) && !PUNKT.test(prev)
        && /^\s*[a-zäöüß(„"]/.test(z) && p.split(' ').length > 3);
      if (prev && /[a-zäöüß]-$/.test(prev) && /^\s*[a-zäöüß]/.test(z)) out[out.length - 1] = prev.slice(0, -1) + z.trim();
      else if (umbruch) out[out.length - 1] = prev + ' ' + z.trim();
      else out.push(z);
    }
    return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  // 2. Sätze mit Positionen
  function saetze(text) {
    const res = [];
    let pos = 0;
    for (const zeile of text.split('\n')) {
      const start = pos; pos += zeile.length + 1;
      if (!zeile.trim()) continue;
      if (/^\s*([-•–*]|\d+[.)])\s+/.test(zeile)) { res.push({ s: start, e: start + zeile.length, punkt: true }); continue; }
      let a = 0;
      const re = /[.!?](?=\s+["„(]?[A-ZÄÖÜ0-9])/g;
      let m;
      while ((m = re.exec(zeile))) {
        const wort = zeile.slice(a, m.index).split(/\s+/).pop();
        const vor = wort.toLowerCase().replace(/[^a-zäöüß0-9]/g, '');
        if (!/[)"“]$/.test(wort) && (ABK.has(vor) || /^\d{1,3}$/.test(vor))) continue;
        res.push({ s: start + a, e: start + m.index + 1 });
        a = m.index + 1; while (zeile[a] === ' ') a++;
      }
      if (a < zeile.length) res.push({ s: start + a, e: start + zeile.length });
    }
    res.forEach(r => { r.t = text.slice(r.s, r.e); });
    return res;
  }

  // 3. Schützenswertes finden: Datum, Uhrzeit, Betrag, Paragraf, IBAN, Nummern
  //    „O“ statt „0“ (Texterkennung) wird in Datum und Betrag erkannt und als unsicher markiert.
  function tokens(text) {
    const list = [];
    const add = (art, s, e, extra) => list.push(Object.assign({ art, s, e, roh: text.slice(s, e) }, extra));
    const z = x => +String(x).replace(/O/g, '0');
    let m;
    const reD = /\b([\dO]{1,2})\.\s?([\dO]{1,2})\.\s?([\dO]{4}|\d{2})\b/g;
    while ((m = reD.exec(text))) {
      if (![m[1], m[2], m[3]].every(p => /\d/.test(p))) continue;
      const y = z(m[3]) < 100 ? 2000 + z(m[3]) : z(m[3]); const d = new Date(y, z(m[2]) - 1, z(m[1]));
      if (d.getMonth() === z(m[2]) - 1) add('datum', m.index, m.index + m[0].length, { d, ocr: /O/.test(m[0]) });
    }
    const reDW = /\b(\d{1,2})\.\s?(Januar|Februar|März|Maerz|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\s+(\d{4})\b/gi;
    while ((m = reDW.exec(text))) add('datum', m.index, m.index + m[0].length, { d: new Date(+m[3], MONATE[m[2].toLowerCase()] - 1, +m[1]) });
    const reU = /\b(\d{1,2})[:.](\d{2})\s?Uhr\b/g;
    while ((m = reU.exec(text))) add('uhr', m.index, m.index + m[0].length, { h: +m[1], min: +m[2] });
    const reU2 = /\b(\d{1,2})\s?Uhr\b/g;
    while ((m = reU2.exec(text))) if (+m[1] <= 23) add('uhr', m.index, m.index + m[0].length, { h: +m[1], min: 0 });
    const reB = /[\dO]{1,3}(?:\.[\dO]{3})*,[\dO]{2}\s?(?:EUR|Euro|€)|(?:EUR|€)\s?[\dO]{1,3}(?:\.[\dO]{3})*,[\dO]{2}/g;
    while ((m = reB.exec(text))) {
      const zahlteil = m[0].replace(/EUR|Euro|€/g, '');
      if (!/\d/.test(zahlteil)) continue;
      add('betrag', m.index, m.index + m[0].length, { wert: +zahlteil.replace(/O/g, '0').replace(/[^\d,]/g, '').replace(',', '.'), ocr: /O/.test(zahlteil) });
    }
    const reP = /§§?\s?\d+[a-z]?(?:\s?(?:ff\.|f\.))?(?:\s?(?:Abs\.|Absatz)\s?\d+)?(?:\s?(?:Satz|S\.)\s?\d+)?(?:\s?Nr\.\s?\d+)?(?:\s?,\s?\d+[a-z]?)*(?:\s(?:Erstes|Zweites|Drittes|Zehntes|Zwölftes)\s(?:Buch\s)?Sozialgesetzbuch)?(?:\s?\((?:SGB\s?[IVX]+|AO|BGB|SGG|EStG|VwGO|BetrKV|OWiG)\)|\s(?:SGB\s?[IVX]+|AO|BGB|SGG|EStG|VwGO|BetrKV|OWiG)\b)?/g;
    while ((m = reP.exec(text))) add('gesetz', m.index, m.index + m[0].replace(/\s+$/, '').length);
    const reI = /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,3})?\b/g;
    while ((m = reI.exec(text))) add('iban', m.index, m.index + m[0].length);
    const reN = /(BG-Nummer|Nummer der Bedarfsgemeinschaft|Steuernummer|St\.-?Nr\.|Aktenzeichen|Az\.|Kundennummer|Kassenzeichen|Vorgangsnummer|Kindergeldnummer|Versichertennummer|Versicherungsnummer|Beitragsnummer|Unser Zeichen|Mein Zeichen)\s*:?\s*([A-Z0-9][A-Z0-9/\-.]{3,30}(?: [A-Z0-9]{1,8}){0,3})/gi;
    while ((m = reN.exec(text))) { const s = m.index + m[0].lastIndexOf(m[2]); add('nummer', s, s + m[2].length, { label: m[1] }); }
    list.sort((a, b) => a.s - b.s || (b.e - b.s) - (a.e - a.s));
    const out = [];
    for (const t of list) if (!out.length || t.s >= out[out.length - 1].e) out.push(t);
    out.forEach((t, i) => { t.i = i; });
    return out;
  }

  // 4. Aussagen prüfen: ganzer Satz, Bedingungen und Verneinungen
  const ZAHLWORT = /\b(?:be)?zahlen\b|\bbezahlen\b|(?<![a-zäöüß])überweisen\b|\bbegleichen\b|\bentrichten\b|zu erstatten|zurückzuzahlen|zurückzahlen|zahlung (?:ist|wird) (?:nicht )?(?:erforderlich|fällig|notwendig)/i;
  const ANTRAG_NEIN = /nicht (?:stattgegeben|bewilligt|genehmigt|gewährt)|\babgelehnt\b|lehnen wir[^.]{0,60}\bab\b|antrag[^.]{0,60}ablehnen|nicht entsprochen/i;
  const ANTRAG_JA = /stattgegeben|\bbewilligt\b|bewilligen wir|\bgenehmigt\b|genehmigen wir|\bgewährt\b|(?:kindergeld|leistungen|grundsicherungsgeld|wohngeld|elterngeld|bafög|rente)[^.]{0,80}festgesetzt/i;
  function aussagen(ss) {
    const zahl = [], antr = [];
    for (const st of ss) {
      const t = st.t;
      const bedingt = /^\s*(wenn|falls|sofern|sollte|sollten|haben sie|hast du|ist der|sind die)\b/i.test(t) || /gegenstandslos|betrachten sie/i.test(t) || /^\s*(?:wird|werden|zahlen sie|überweisen sie|geht|gehen|erfolgt)\b[^.]*\bnicht\b[^.]*,/i.test(t);
      if (!bedingt && ZAHLWORT.test(t) && !/für jeden|säumniszuschläge in höhe|entstehen/i.test(t)) {
        let z = 'ja';
        if (/\bnicht (?:erneut|nochmals|noch einmal|ein zweites mal)\b/i.test(t)) z = 'nichterneut';
        else if (/\bnoch nicht\b|\bvorerst nicht\b|\bderzeit nicht\b|\berst (?:dann|wenn|nach)\b/i.test(t)) z = 'nochnicht';
        else if (/\bnicht\b|\bnichts\b|\bkein(?:e|en|er|em)?\b|\bentfällt\b|\berlassen\b/i.test(t)) z = 'nein';
        zahl.push({ z, s: st.s, e: st.e });
      }
      const bedingtA = /\b(andernfalls|anderenfalls|ansonsten|sonst|falls|wenn|sofern|sollte|sollten)\b/i.test(t) || (/\b(kann|können|könnte|könnten|würde|würden)\b/i.test(t) && !/nicht entsprochen/i.test(t));
      if (!bedingtA && (ANTRAG_NEIN.test(t) || ANTRAG_JA.test(t))) antr.push({ z: ANTRAG_NEIN.test(t) ? 'nein' : 'ja', s: st.s, e: st.e });
    }
    const a = {};
    if (zahl.length) { const neg = zahl.find(x => x.z !== 'ja'), pos = zahl.find(x => x.z === 'ja'); a.zahlung = neg && pos ? { z: 'konflikt', s: neg.s, e: neg.e } : (neg || pos); a.zahlSaetze = zahl; }
    if (antr.length) a.antrag = antr.find(x => x.z === 'nein') || antr[0];
    return a;
  }

  // 5. Briefart erkennen – Punkte je Stichwort, dazu Punkte aus den Aussagen
  const ARTEN = {
    mitwirkung: [[/mitwirkung/i, 3], [/§§?\s?60/, 2], [/§§?\s?(?:60,\s?)?66/, 2], [/nachzureichen|einzureichen|vorzulegen|nachreichen|reichen sie(?:[^.\n]|(?<=\d)\.|\.(?=\s?\d)){0,100}\bein\b/i, 2], [/unterlagen|nachweise|angaben/i, 1], [/versag|entzieh|entzogen/i, 3], [/aufgefordert|gebeten/i, 1], [/fehlen (?:noch )?(?:folgende |die )?(?:unterlagen|nachweise|angaben)|benötigen (?:wir|ich)/i, 3], [/bitte (?:senden|schicken|reichen|legen) sie|senden sie uns|fragebogen|vordruck|rücksendung/i, 2], [/rückfrage/i, 2]],
    einladung: [[/einladung|laden sie .* ein/i, 3], [/meldetermin|persönlich(?:es|en)? erscheinen|vorsprache|bitte kommen sie/i, 3], [/\bihr termin\b|termin zur|terminbestätigung|termin am|zum termin\b/i, 3], [/§\s?59 SGB II|§\s?309 SGB III/, 2], [/\d\s?Uhr/, 1], [/zimmer|raum \w|etage/i, 1], [/meldeversäumnis/i, 2], [/mitbringen|bringen sie/i, 1]],
    anhoerung: [[/anhörung/i, 4], [/§\s?24 (?:Zehntes|SGB X)/, 3], [/äußern|stellung (?:zu )?nehmen|stellungnahme/i, 2], [/überzahl|zu unrecht/i, 2], [/beabsichtig/i, 2], [/aktenlage/i, 1], [/anhörungsbogen|vorgeworfen|ordnungswidrigkeit/i, 2]],
    rueck: [[/aufhebungs- und erstattungsbescheid|erstattungsbescheid|aufhebungsbescheid/i, 4], [/§§?\s?(?:45|48|50) SGB X/, 2], [/zu erstatten|zurückzuzahlen|rückforderung/i, 2], [/rechtsbehelfsbelehrung/i, 2], [/aufgehoben|hebe .* auf/i, 2], [/widerspruch/i, 1]],
    zahlung: [[/zahlungsaufforderung|zahlungserinnerung/i, 4], [/\bmahnung\b/i, 2], [/ausstehend|offene[nr]? (?:betrag|rechnung|forderung)|begleichen/i, 2], [/mahngebühr|inkasso|mahnverfahren/i, 2], [/rechnung/i, 1], [/stadtwerke|vermieter|versicherung|energie|telekom|bank/i, 1], [/nachzahlung|forderung|überweisen sie|zahlen sie (?:bitte )?(?:den|die)/i, 2], [/geldbuße|bußgeld|rückständige (?:rundfunk)?beiträge|gesamtbetrag|gesamtforderung/i, 2], [/beitragsservice|rundfunkbeitr|hausverwaltung/i, 1]],
    mahnung: [[/\bmahnung\b/i, 3], [/finanzamt|steuernummer/i, 1], [/säumniszuschl/i, 3], [/rückständig|rückstand/i, 2], [/vollstreck|pfändung/i, 2], [/§\s?2(?:40|59) AO/, 2], [/finanzkasse|steuerkonto/i, 1]],
    erinnerung: [[/steuererklärung/i, 3], [/erinnerung|erinnern/i, 2], [/verspätungszuschlag/i, 3], [/zwangsgeld/i, 2], [/§\s?(?:149|152|328) AO/, 2], [/schätz/i, 1], [/abzugeben|abgabe/i, 1]],
    bewilligung: [[/bewilligungsbescheid/i, 4], [/kindergeld|elterngeld|wohngeld|befreiung/i, 1], [/festgesetzt|gewährt/i, 1]],
    ablehnung: [[/ablehnungsbescheid/i, 4], [/nicht entsprochen werden/i, 3]],
    information: [[/sie müssen nichts (?:weiter |mehr )?(?:tun|unternehmen|veranlassen|zahlen|überweisen)/i, 4], [/nur zu ihrer information|zur kenntnis(?:nahme)?|zu ihrer information|dient (?:nur )?(?:zu ihrer |der )?information/i, 3], [/wir informieren sie|informieren wir sie|teilen (?:wir )?ihnen mit|renteninformation/i, 2], [/änderung/i, 1]]
  };
  function erkennen(text, au) {
    const punkte = {}, treffer = {};
    for (const [art, regeln] of Object.entries(ARTEN)) {
      punkte[art] = 0; treffer[art] = [];
      for (const [re, w] of regeln) {
        const m = re.exec(text);
        if (m) { punkte[art] += w; treffer[art].push({ s: m.index, e: m.index + m[0].length, wort: m[0] }); }
      }
    }
    if (au) {
      if (au.antrag && au.antrag.z === 'ja') { punkte.bewilligung += 5; treffer.bewilligung.push({ s: au.antrag.s, e: au.antrag.e, wort: 'Antrag genehmigt' }); }
      if (au.antrag && au.antrag.z === 'nein') { punkte.ablehnung += 6; treffer.ablehnung.push({ s: au.antrag.s, e: au.antrag.e, wort: 'Antrag abgelehnt' }); }
      if (au.zahlung && au.zahlung.z === 'ja') punkte.zahlung += 2;
    }
    const sortiert = Object.entries(punkte).sort((a, b) => b[1] - a[1]);
    const [best, p] = sortiert[0];
    const zweit = sortiert[1][1];
    const sicher = p >= 6 && p - zweit >= 2;
    const kandidaten = !sicher && p >= 6 ? sortiert.filter(([, q]) => q >= 6 && p - q < 2).map(([k]) => k) : [];
    return { typ: sicher ? best : 'unbekannt', punkte, treffer: sicher ? treffer[best] : [], best, sicher, kandidaten, alleTreffer: treffer };
  }

  // 6. Felder auslesen
  const ABSENDER = /jobcenter|finanzamt|familienkasse|agentur für arbeit|krankenkasse|kasse\b|landratsamt|\bstadt\b|gemeinde|beitragsservice|amt\b|behörde|bußgeldstelle|versicherung|stadtwerke|hausverwaltung|vermiet|inkasso|gmbh|\bag\b|e\.\s?v\.|gericht|polizei/i;
  function felder(text, ss, tk, typ, heute, au) {
    const satzVon = pos => ss.find(s => pos >= s.s && pos < s.e) || null;
    const daten = tk.filter(t => t.art === 'datum');
    const f = {};
    // Absender: Zeile mit Behörde/Firma vor dem Empfängerblock
    const zeilen = text.split('\n');
    const empf = zeilen.findIndex(l => /^\s*(frau|herrn?|familie|eheleute)\b/i.test(l));
    const grenze = empf > 0 ? empf : Math.min(8, zeilen.length);
    let pos = 0;
    for (let i = 0; i < grenze; i++) {
      const l = zeilen[i];
      if (l.trim() && ABSENDER.test(l) && !/^\s*\d{5}\b/.test(l)) {
        f.absender = { text: l.trim().split(/\s+[·•|]\s+/)[0].replace(/\s+[-–:]\s*\d{5}\b.*$/, '').trim(), s: pos, e: pos + l.length };
        if (/\b\d{5}\b/.test(zeilen[i + 1] || '')) f.absAdresse = zeilen[i + 1].trim();
        break;
      }
      pos += l.length + 1;
    }
    // Briefdatum: „Ort, (den) Datum“, „Datum: …“ oder Datum allein in einer Zeile
    for (const t of daten) {
      const zs = text.lastIndexOf('\n', t.s - 1) + 1;
      const ze = text.indexOf('\n', t.e); const rest = text.slice(t.e, ze < 0 ? text.length : ze).trim();
      const vor = text.slice(zs, t.s);
      if (!rest && (/^[A-ZÄÖÜ][\wäöüß\- ]{1,30},\s*(den\s)?$/.test(vor) || /datum:?\s*$/i.test(vor) || (!vor.trim() && t.s < text.length / 2))) {
        if (t.d > plusTage(heute, 14) || t.d < plusTage(heute, -730)) { (f.plausibel = f.plausibel || []).push('Briefdatum ' + t.roh + ' unplausibel'); continue; }
        f.datum = { d: t.d, s: t.s, e: t.e, ocr: t.ocr }; break;
      }
    }
    const ab = f.datum ? f.datum.d : null;
    // Frist: Datum nach „bis (zum)“, „spätestens“, „fällig am“ … – kein Zeitraum, keine Gültigkeit. Alle Kandidaten sammeln.
    const kand = [];
    for (const t of daten) {
      if (ab && t.d < ab) continue;
      if (t.d > plusTage(ab || heute, 548)) { (f.plausibel = f.plausibel || []).push('Datum ' + t.roh + ' liegt unplausibel weit in der Zukunft'); continue; }
      const vor = text.slice(Math.max(0, t.s - 60), t.s);
      if (!/(?:bis(?:\s+spätestens)?(?:\s+zum)?|spätestens(?:\s+(?:bis|zum|am))?(?:\s+zum)?|bis einschließlich|fällig (?:am|zum)|zahlbar (?:bis|am)|zahlungsziel:?)\s*$/i.test(vor)) continue;
      if (/\d{1,2}\.\s?\d{1,2}\.\s?\d{2,4}\s+bis(?:\s+zum)?\s*$/i.test(vor)) continue;
      if (/(?<![a-zäöüß])(?:gültig|gilt|befristet|läuft|laufen|endet|enden|bewilligt|gewährt|zeitraum|befreiung)\b[^.]{0,40}\bbis(?:\s+zum)?\s*$/i.test(vor)) continue;
      if (/\b(?:ab|vom|von)\b[^.,]{0,25}\bbis(?:\s+zum)?\s*$/i.test(vor)) continue;
      const st = satzVon(t.s);
      if (st && /\d\s?Uhr/.test(st.t) && /kommen|erscheinen|termin am/i.test(st.t)) continue;
      kand.push({ d: t.d, s: st ? st.s : t.s, e: st ? st.e : t.e, ocr: t.ocr });
    }
    if (kand.length) f.frist = kand[0];
    const versch = kand.filter((k, i) => kand.findIndex(x => +x.d === +k.d) === i);
    if (versch.length > 1) f.fristKandidaten = versch;
    const ZAHL = { einer: 1, eines: 1, einem: 1, zwei: 2, drei: 3, vier: 4, sechs: 6, acht: 8, zehn: 10, vierzehn: 14 };
    const dauer = (m, start) => { const n = ZAHL[m[1].toLowerCase()] || +m[1]; let d = start; if (/woche/i.test(m[2])) d = plusTage(d, 7 * n); else if (/tag/i.test(m[2])) d = plusTage(d, n); else for (let i = 0; i < n; i++) d = plusMonat(d); return werktag(d); };
    const DAUER = /(?:innerhalb|binnen) (?:von )?(einer|eines|einem|zwei|drei|vier|sechs|acht|zehn|vierzehn|\d+) (Woche|Wochen|Tag|Tagen|Monat|Monats|Monaten)/i;
    if (!f.frist && ab) {
      const rbb = /rechtsbehelfsbelehrung/i.exec(text);
      for (const st of ss) {
        if (/widerspruch|einspruch|klage|rechtskraft|bekanntgabe/i.test(st.t)) continue;
        if (rbb && st.s > rbb.index) continue;
        if (!/send|schick|zahl|überweis|reich|zurück|äußer|melden|mitteil|vorleg|abgeb|einzu|nach (?:zugang|erhalt|eingang)/i.test(st.t)) continue;
        const m = DAUER.exec(st.t);
        if (!m) continue;
        f.frist = { d: dauer(m, plusTage(ab, 4)), s: st.s, e: st.e, calc: 'Zugang am 4. Tag nach dem Briefdatum angenommen' };
        break;
      }
    }
    // Widerspruchs-/Einspruchsfrist aus der Rechtsbehelfsbelehrung
    const rb = ss.find(s => /(widerspruch|einspruch|klage)/i.test(s.t) && DAUER.test(s.t));
    if (rb) {
      f.rechtsbehelf = /einspruch/i.test(rb.t) ? 'Einspruch' : 'Widerspruch';
      if (ab) f.wfrist = { d: dauer(DAUER.exec(rb.t), plusTage(ab, 4)), s: rb.s, e: rb.e, calc: 'Briefdatum + 4 Tage (gilt als angekommen) + Frist aus dem Brief, Wochenende → Montag; Feiertage nicht berücksichtigt' };
    }
    // Termin: Datum + Uhrzeit im selben Satz
    for (const t of daten) {
      const st = satzVon(t.s); if (!st) continue;
      const u = tk.find(x => x.art === 'uhr' && x.s >= st.s && x.e <= st.e);
      if (u && (!ab || t.d >= ab) && t.d <= plusTage(ab || heute, 365) && /kommen|erscheinen|termin|einladung|uhr/i.test(st.t)) {
        const d = new Date(t.d); d.setHours(u.h, u.min);
        f.termin = { d, s: st.s, e: st.e };
        const o = /in (?:das|die|den|der|dem) ([^\n]*?(?:Zimmer|Raum)\s*[\w\-.]+)/i.exec(st.t) || /((?:Zimmer|Raum)\s*[\w\-.]+)/.exec(st.t);
        if (o) f.ort = { text: o[1].trim().replace(/[.,]$/, ''), s: st.s + o.index, e: st.s + o.index + o[0].length };
        break;
      }
    }
    // Betrag: zuerst im Zahlungssatz, dann „Gesamt…“, dann je Briefart
    const betraege = tk.filter(t => t.art === 'betrag');
    const imSatz = (t, re) => re.test((satzVon(t.s) || {}).t || '');
    let b = null;
    const zahlJa = au.zahlSaetze ? au.zahlSaetze.filter(x => x.z === 'ja') : [];
    for (const zs of zahlJa) { b = betraege.find(t => t.s >= zs.s && t.e <= zs.e); if (b) break; }
    if (!b && ['mahnung', 'zahlung', 'unbekannt', 'rueck'].includes(typ)) b = betraege.find(t => imSatz(t, /gesamt/i));
    if (!b) {
      if (typ === 'mahnung' || typ === 'zahlung') b = betraege.slice().sort((x, y) => y.wert - x.wert)[0];
      else if (typ === 'rueck' || typ === 'anhoerung') b = betraege.find(t => imSatz(t, /erstatten|zu unrecht|überzahl|aufgehoben|zurück/i)) || betraege[0];
      else if (['unbekannt', 'bewilligung', 'ablehnung', 'information'].includes(typ)) b = betraege.find(t => !imSatz(t, /zuzüglich|gebühr/i)) || betraege[0];
    }
    if (b) { const st = satzVon(b.s); f.betrag = { wert: b.wert, roh: b.roh, ocr: b.ocr, s: st ? st.s : b.s, e: st ? st.e : b.e }; }
    if (b && imSatz(b, /gesamt/i)) {
      const st = satzVon(b.s), i = ss.indexOf(st), posten = [];
      for (let k = i - 1; k >= 0 && ss[k].punkt; k--) { const x = betraege.find(t => t.s >= ss[k].s && t.e <= ss[k].e); if (x) posten.push(x.wert); }
      const summe = Math.round(posten.reduce((a, c) => a + c, 0) * 100);
      if (posten.length >= 2 && summe !== Math.round(b.wert * 100)) (f.plausibel = f.plausibel || []).push('Gesamtbetrag ' + b.roh + ' passt nicht zur Summe der Posten');
      else if (posten.length >= 2) f.betrag.rechenprobe = true;
    }
    // Unterlagen: Aufzählung direkt nach einem Satz über Unterlagen
    for (let i = 0; i < ss.length; i++) {
      if (ss[i].punkt || !/(unterlagen|nachweise|belege|mitbringen|bringen sie|vorzulegen|einzureichen|nachzureichen)/i.test(ss[i].t) || /beträge/i.test(ss[i].t)) continue;
      const liste = [];
      for (let j = i + 1; j < ss.length && ss[j].punkt; j++) liste.push({ text: ss[j].t.replace(/^\s*([-•–*]|\d+[.)])\s+/, ''), s: ss[j].s, e: ss[j].e });
      if (liste.length) { f.unterlagen = liste; break; }
    }
    // Nummer, Jahr
    const nr = tk.find(t => t.art === 'nummer');
    if (nr) f.nummer = { label: nr.label, wert: nr.roh, s: nr.s, e: nr.e };
    const j = /(?:steuererklärung|erklärung)(?: für das jahr| für)?\s+(20\d{2})/i.exec(text);
    if (j) f.jahr = j[1];
    // Abschnitt „Rechtsfolgen-/Rechtsbehelfsbelehrung“ bis zur nächsten Leerzeile
    const rf = /(rechtsfolgenbelehrung|rechtsbehelfsbelehrung)/i.exec(text);
    if (rf) { const zz = text.indexOf('\n\n', rf.index); f.folgen = { s: text.lastIndexOf('\n', rf.index) + 1, e: zz < 0 ? text.length : zz }; }
    else { const st = ss.find(s => /versag|vollstreck|verspätungszuschlag|gemindert|aktenlage|inkasso|mahnverfahren/i.test(s.t)); if (st) f.folgen = { s: st.s, e: st.e }; }
    if (au.zahlung) f.zahlung = au.zahlung;
    if (au.antrag) f.antrag = au.antrag;
    f.unsicher = tk.filter(t => t.ocr).map(t => ({ s: t.s, e: t.e, roh: t.roh }));
    if (f.frist) f.fristTage = tageBis(f.frist.d, heute);
    if (f.termin) f.terminTage = tageBis(f.termin.d, heute);
    if (f.wfrist) f.wfristTage = tageBis(f.wfrist.d, heute);
    return f;
  }

  // 7. Amtsdeutsch vereinfachen. ⟪…⟫ markiert, was geändert wurde.
  const GESETZ_WEG = [
    [/\s*\((?:\s*(?:⟦L\d+⟧|in Verbindung mit|i\.\s?V\.\s?m\.|und|,)\s*)+\)/g, ''],
    [/\s*(?:gemäß|nach|laut|auf Grundlage (?:des|der|von)|im Sinne (?:des|der))\s+⟦L\d+⟧(?:\s*(?:,|und|in Verbindung mit|i\.\s?V\.\s?m\.)\s*⟦L\d+⟧)*/g, '']
  ];
  const REGELN = [
    [/^Rechtsfolgenbelehrung:?$/i, '⟪Was passiert, wenn Sie nicht reagieren:⟫'],
    [/^Rechtsbehelfsbelehrung:?$/i, '⟪So können Sie sich wehren:⟫'],
    [/^Begründung:?$/i, '⟪Der Grund:⟫'],
    [/^Die Einladung erfolgt\s*\.?$/i, '⟪Das Gesetz erlaubt dem Jobcenter, Sie einzuladen.⟫'],
    [/(?:für die|in der) Zeit vom (⟦\d+⟧) bis (?:zum )?(⟦\d+⟧)/gi, '⟪für die Zeit von⟫ $1 ⟪bis⟫ $2'],
    [/Kommen Sie Ihrer Pflicht zur Mitwirkung (.*?)nicht nach, können die Geldleistungen ganz oder teilweise bis zur Nachholung der Mitwirkung versagt werden/i, '⟪Schicken Sie die Unterlagen⟫ $1⟪nicht, kann das Amt das Geld ganz oder teilweise nicht zahlen, bis die Unterlagen da sind⟫'],
    [/Wird die Mitwirkung nachgeholt und liegen die Leistungsvoraussetzungen vor, kann die Leistung nachträglich ganz oder teilweise erbracht werden/i, '⟪Schicken Sie die Unterlagen später und haben Sie Anspruch, kann das Amt das Geld nachzahlen⟫'],
    [/Sie werden (?:hiermit |daher |hierdurch )?(?:gebeten|aufgefordert),\s*/i, '⟪Bitte⟫ '],
    [/Ich bitte Sie(?: hiermit)?,\s*/i, '⟪Bitte⟫ '],
    [/(die|den|das) zur (?:abschließenden |weiteren )?(?:Bearbeitung|Prüfung) Ihres Antrag(?:e)?s (?:erforderlichen|notwendigen|benötigten|fehlenden) /i, '$1 ⟪noch fehlenden⟫ '],
    [/Zur abschließenden Bearbeitung Ihres Antrags werden die nachfolgend aufgeführten Unterlagen benötigt/i, '⟪Um Ihren Antrag fertig zu bearbeiten, braucht das Amt noch diese Unterlagen⟫'],
    [/Sie haben am (⟦\d+⟧) einen Antrag auf Weiterbewilligung von Leistungen zur Sicherung des Lebensunterhalts/i, 'Sie haben am $1 ⟪beantragt, dass Sie weiter Geld zum Leben bekommen⟫'],
    [/(⟪beantragt, dass Sie weiter Geld zum Leben bekommen⟫)(\s*\([^)]*\))?\s+gestellt/i, '$1$2'],
    [/(?:bis spätestens zum|bis spätestens|spätestens bis zum|bis zum)\s+(?=⟦\d+⟧)/gi, '⟪bis⟫ '],
    [/bis zum genannten Termin/gi, '⟪bis zur Frist⟫'],
    [/bis zu diesem Termin/gi, '⟪bis zu diesem Datum⟫'],
    [/Bei ausbleibender Mitwirkung/i, '⟪Wenn Sie das nicht tun,⟫'],
    [/kann (?:eine|die) Versagung der (?:beantragten )?Leistung(?:en)? erfolgen/i, '⟪kann das Amt Ihren Antrag ablehnen⟫'],
    [/Bitte reichen Sie die Unterlagen in Kopie ein/i, '⟪Bitte schicken Sie Kopien, nicht die Originale⟫'],
    [/und geben Sie auf jeder Seite Ihre BG-Nummer an/i, '⟪und schreiben Sie Ihre BG-Nummer auf jede Seite⟫'],
    [/Ich möchte mit Ihnen/i, '⟪Das Jobcenter möchte mit Ihnen⟫'],
    [/Können Sie den Termin aus wichtigem Grund nicht wahrnehmen, teilen Sie dies bitte (?:unverzüglich|umgehend|sofort) mit/i, '⟪Können Sie aus einem wichtigen Grund nicht kommen, sagen Sie bitte sofort Bescheid⟫'],
    [/Bei Arbeitsunfähigkeit legen Sie bitte eine ärztliche Bescheinigung vor/i, '⟪Sind Sie krank, schicken Sie bitte eine Krankmeldung vom Arzt⟫'],
    [/Fahrkosten können auf Antrag erstattet werden/i, '⟪Fahrkosten bekommen Sie zurück, wenn Sie das beantragen⟫'],
    [/Wenn Sie ohne wichtigen Grund nicht zu diesem Termin erscheinen, wird dies durch Bescheid festgestellt/i, '⟪Kommen Sie ohne wichtigen Grund nicht, hält das Amt das in einem Bescheid fest⟫'],
    [/Bei einem weiteren Meldeversäumnis wird Ihr (Grundsicherungsgeld|Bürgergeld) um (\d+) Prozent des maßgebenden Regelbedarfs für einen Monat gemindert/i, '⟪Verpassen Sie danach noch einen Termin, wird Ihr⟫ $1 ⟪einen Monat lang um⟫ $2 ⟪Prozent vom Grundbetrag gekürzt⟫'],
    [/nach den mir vorliegenden Unterlagen|nach meinen Unterlagen/i, '⟪Laut den Unterlagen des Amts⟫'],
    [/in Höhe von insgesamt/gi, '⟪von insgesamt⟫'],
    [/zu Unrecht erhalten/gi, '⟪zu viel bekommen⟫'],
    [/Einkommen aus einer Beschäftigung bei der/i, '⟪Lohn von der⟫'],
    [/\berzielt\b/g, '⟪bekommen⟫'],
    [/wurde bei der Berechnung Ihrer Leistungen nicht berücksichtigt/i, '⟪hat das Amt beim Berechnen Ihres Geldes nicht mitgezählt⟫'],
    [/weil Sie die Arbeitsaufnahme erst am (⟦\d+⟧) mitgeteilt haben/i, '⟪weil Sie erst am⟫ $1 ⟪gemeldet haben, dass Sie arbeiten⟫'],
    [/Es ist beabsichtigt,\s*/i, '⟪Das Amt plant,⟫ '],
    [/die Entscheidung über die Bewilligung von Leistungen für diesen Zeitraum teilweise aufzuheben und die überzahlten Leistungen zurückzufordern/i, '⟪für diese Zeit einen Teil des Geldes zurückzufordern⟫'],
    [/Bevor ich eine Entscheidung treffe, erhalten Sie Gelegenheit, sich zu den für die Entscheidung erheblichen Tatsachen zu äußern/i, '⟪Bevor das Amt entscheidet, dürfen Sie schreiben, wie Sie die Sache sehen⟫'],
    [/Bitte nutzen Sie hierzu den beigefügten Anhörungsbogen und senden Sie ihn (.*?) zurück/i, '⟪Bitte füllen Sie dafür den beigelegten Bogen aus und schicken Sie ihn⟫ $1 ⟪zurück⟫'],
    [/Äußern Sie sich (.*?) nicht, entscheide ich nach Aktenlage/i, '⟪Schreiben Sie⟫ $1 ⟪nichts, entscheidet das Amt nur mit den Unterlagen, die es schon hat⟫'],
    [/die Entscheidung vom (⟦\d+⟧) über die Bewilligung von Leistungen zur Sicherung des Lebensunterhalts wird (.*?) teilweise in Höhe von (⟦\d+⟧) aufgehoben/i, '⟪Das Amt nimmt seine Zusage vom⟫ $1 ⟪teilweise zurück:⟫ $2 ⟪bekommen Sie⟫ $3 ⟪weniger⟫'],
    [/Sie haben ab (⟦\d+⟧) Einkommen ⟪bekommen⟫, das zum Wegfall des Anspruchs in dieser Höhe geführt hat/i, '⟪Sie hatten ab⟫ $1 ⟪eigenes Einkommen. Deshalb stand Ihnen dieser Betrag nicht zu⟫'],
    [/Die überzahlten Leistungen in Höhe von (⟦\d+⟧) sind\s+zu erstatten/i, '⟪Sie müssen⟫ $1 ⟪zurückzahlen⟫'],
    [/Der Betrag ist (.*?) unter Angabe der BG-Nummer auf folgendes Konto zu überweisen/i, '⟪Überweisen Sie den Betrag⟫ $1 ⟪mit Ihrer BG-Nummer auf dieses Konto⟫'],
    [/Gegen diesen Bescheid kann innerhalb eines Monats nach seiner Bekanntgabe Widerspruch erhoben werden/i, '⟪Sind Sie nicht einverstanden, können Sie Widerspruch einlegen. Dafür haben Sie einen Monat Zeit, nachdem der Brief angekommen ist⟫'],
    [/Der Widerspruch ist schriftlich oder zur Niederschrift beim (.*?) einzulegen/i, '⟪Schicken Sie den Widerspruch schriftlich an das⟫ $1 ⟪oder gehen Sie hin und lassen Sie ihn dort aufschreiben⟫'],
    [/bei Ihrem Steuerkonto sind folgende Beträge rückständig/i, '⟪Diese Beträge haben Sie noch nicht bezahlt⟫'],
    [/Bitte zahlen Sie den Gesamtbetrag innerhalb einer Woche nach Erhalt dieses Schreibens/i, '⟪Bitte zahlen Sie alles innerhalb einer Woche, nachdem Sie diesen Brief bekommen haben⟫'],
    [/Für jeden angefangenen Monat der Säumnis entstehen weitere Säumniszuschläge in Höhe von (\d+) Prozent des abgerundeten rückständigen Steuerbetrags/i, '⟪Für jeden Monat, den Sie zu spät zahlen, kommt eine Strafgebühr von⟫ $1 ⟪Prozent der offenen Steuer dazu⟫'],
    [/Sollte der Betrag nicht fristgerecht eingehen, muss ich Vollstreckungsmaßnahmen einleiten/i, '⟪Kommt das Geld nicht pünktlich an, holt sich das Amt das Geld mit Zwang⟫'],
    [/zum Beispiel eine Pfändung Ihres Bankkontos oder Ihres Arbeitslohns/i, '⟪zum Beispiel von Ihrem Konto oder von Ihrem Lohn⟫'],
    [/Hierdurch entstehen Ihnen weitere Kosten/i, '⟪Das kostet Sie zusätzlich Geld⟫'],
    [/(?:Haben Sie den Betrag bereits gezahlt|Sollten Sie den Betrag bereits gezahlt haben), betrachten Sie dieses Schreiben (?:bitte )?als gegenstandslos/i, '⟪Haben Sie schon bezahlt, ist dieser Brief erledigt⟫'],
    [/sind Sie verpflichtet, (.*?) abzugeben/i, '⟪müssen Sie⟫ $1 ⟪abgeben⟫'],
    [/Die gesetzliche Frist zur Abgabe ist abgelaufen/i, '⟪Die normale Frist zur Abgabe ist schon vorbei⟫'],
    [/Ihre Erklärung ist bisher nicht eingegangen/i, '⟪Ihre Erklärung ist noch nicht angekommen⟫'],
    [/Wird die Erklärung nicht fristgerecht abgegeben, muss ich einen Verspätungszuschlag festsetzen/i, '⟪Geben Sie die Erklärung nicht pünktlich ab, muss das Amt eine Strafgebühr verlangen (Verspätungszuschlag)⟫'],
    [/Außerdem kann ich die Abgabe durch die Festsetzung von Zwangsgeld erzwingen/i, '⟪Außerdem kann das Amt ein Strafgeld verlangen, bis Sie abgeben (Zwangsgeld)⟫'],
    [/oder die Besteuerungsgrundlagen schätzen/i, '⟪oder Ihre Steuer selbst schätzen⟫'],
    [/Sollten Sie die Erklärung zwischenzeitlich abgegeben haben, betrachten Sie dieses Schreiben bitte als gegenstandslos/i, '⟪Haben Sie die Erklärung schon abgegeben, ist dieser Brief erledigt⟫'],
    [/betrachten Sie dieses Schreiben (?:bitte )?als gegenstandslos/i, '⟪ist dieser Brief erledigt⟫'],
    [/elektronisch über ELSTER/i, '⟪online über ELSTER⟫'],
    [/Leistungen zur Sicherung des Lebensunterhalts/gi, '⟪Geld zum Leben⟫'],
    [/\b(?:unverzüglich|umgehend)\b/gi, '⟪sofort⟫'],
    [/\bnunmehr\b/gi, '⟪jetzt⟫'],
    [/\bzwischenzeitlich\b/gi, '⟪inzwischen⟫'],
    [/\bfristgerecht\b/gi, '⟪pünktlich⟫'],
    [/\bentrichten\b/gi, '⟪zahlen⟫'],
    [/\bhiermit\s+/gi, ''],
    [/\bhierzu\b/gi, '⟪dafür⟫'],
    [/\b(?:bezüglich|hinsichtlich)\b/gi, '⟪zu⟫'],
    [/\bbeigefügte(n?)\b/gi, '⟪beigelegte$1⟫'],
    [/\bSofern\b/g, '⟪Wenn⟫'], [/\bsofern\b/g, '⟪wenn⟫'],
    [/Bei Nichterscheinen/gi, '⟪Wenn Sie nicht kommen⟫'],
    [/\berforderlich(en|e)?\b/gi, '⟪nötig$1⟫'],
    [/den (?:ausstehenden|offenen) Betrag/gi, '⟪den offenen Betrag⟫'],
    [/\bzu begleichen\b/g, '⟪zu bezahlen⟫']
  ];

  function musterFinden(satz) {
    let x = satz;
    for (const [re, to] of GESETZ_WEG) x = x.replace(re, to);
    x = x.trim();
    const liste = typeof MUSTER !== 'undefined' ? MUSTER : [];
    for (const [id, re, vorlagen] of liste) {
      const m = re.exec(x);
      if (!m) continue;
      const caps = m.slice(1).map(c => c || '');
      if (caps.some(c => /\b(nicht|nichts|kein\w*)\b/i.test(c)) && !/\b(nicht|nichts|kein\w*)\b/i.test(vorlagen.de)) continue;
      return { id, caps, vorlagen };
    }
    return null;
  }

  function vereinfachen(satz) {
    let x = satz, n = 0;
    for (const [re, to] of GESETZ_WEG) x = x.replace(re, () => { n++; return to; }) ;
    for (const [re, to] of REGELN) {
      const v = x;
      x = x.replace(re, (...a) => {
        const gr = a.slice(1, a.findIndex(z => typeof z === 'number'));
        if (gr.some(g => g && /\b(nicht|kein\w*|nie)\b/i.test(g))) return a[0];
        return to.replace(/\$(\d)/g, (m, k) => gr[k - 1] || '');
      });
      if (x !== v) n++;
    }
    if (/^⟪Bitte⟫|⟪müssen Sie⟫/.test(x)) {
      x = x.replace(/\b(nach|ein|vor|mit|ab|zurück|an|aus)zu([a-zäöüß]+en)\b/g, (m, a, b) => { n++; return '⟪' + a + b + '⟫'; });
      x = x.replace(/\bzu (übersenden|senden|zahlen|überweisen|erscheinen|melden|äußern|kommen)\b/g, (m, a) => { n++; return '⟪' + a + '⟫'; });
      x = x.replace(/⟪zu bezahlen⟫/g, '⟪bezahlen⟫');
    }
    x = x.replace(/\s+([.,:;])/g, '$1').replace(/ {2,}/g, ' ').replace(/^\s+/, '');
    x = x.replace(/^(⟪?)([a-zäöü])/, (m, a, b) => a + b.toUpperCase());
    return { x, n };
  }

  // Satz mit Platzhaltern ⟦i⟧ / ⟦Li⟧ für Gesetze
  function mitPlatzhaltern(satz, tk) {
    let out = '', p = satz.s;
    for (const t of tk) {
      if (t.s < satz.s || t.e > satz.e) continue;
      out += satz.t.slice(p - satz.s, t.s - satz.s) + (t.art === 'gesetz' ? '⟦L' + t.i + '⟧' : '⟦' + t.i + '⟧');
      p = t.e;
    }
    return out + satz.t.slice(p - satz.s);
  }

  function analysieren(raw, heute, erzwungen) {
    heute = tagOnly(heute || new Date());
    const text = glaetten(raw);
    const ss = saetze(text);
    const tk = tokens(text);
    const au = aussagen(ss);
    const art = erkennen(text, au);
    if (erzwungen) { art.typ = erzwungen; art.treffer = art.alleTreffer[erzwungen] || []; art.gewaehlt = true; art.kandidaten = []; }
    const f = felder(text, ss, tk, art.typ, heute, au);
    // Brieftext zwischen Anrede und Gruß
    let von = ss.findIndex(s => /^sehr geehrte|^guten tag|^hallo/i.test(s.t.trim()));
    let bis = ss.findIndex(s => /^(mit freundlichen grüßen|freundliche grüße|hochachtungsvoll)/i.test(s.t.trim()));
    if (von < 0) von = -1; if (bis < 0) bis = ss.length;
    const einfach = [];
    let regeln = 0;
    for (let i = von + 1; i < bis; i++) {
      const s = ss[i];
      if (!s.punkt && s.t.split(/\s+/).length < 2 && !/belehrung|begründung|einladung/i.test(s.t)) continue;
      const roh = mitPlatzhaltern(s, tk);
      const v = s.punkt ? { x: roh, n: 0 } : vereinfachen(roh);
      const muster = s.punkt ? null : musterFinden(roh);
      regeln += v.n;
      let liste = null;
      if (s.punkt && typeof LISTE !== 'undefined') { const l = LISTE.find(([re]) => re.test(s.t)); if (l) liste = l[1]; }
      einfach.push({ i, s: s.s, e: s.e, x: v.x, punkt: !!s.punkt, geaendert: v.n > 0, muster, liste });
    }
    const woerter = [];
    for (const g of GLOSSAR_REF()) {
      const m = g[1].exec(text);
      if (m) woerter.push({ g, s: m.index, e: m.index + m[0].length });
    }
    woerter.sort((a, b) => a.s - b.s);
    return { text, ss, tk, art, typ: art.typ, f, einfach, regeln, woerter, heute };
  }

  // 8. Ergebnis im Vergleichsformat (gleiche Felder wie die Lösungen der Testbriefe)
  const ART_NAME = { rueck: 'rueckforderung', erinnerung: 'erinnerung_steuer', zahlung: 'zahlungsaufforderung', unbekannt: 'sonstiges' };
  const euro = w => { const [i, d] = w.toFixed(2).split('.'); return i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + d + ' EUR'; };
  const hhmm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  function zuTun(r) {
    const f = r.f, fr = f.frist ? dmy(f.frist.d) : null, be = f.betrag ? euro(f.betrag.wert) : 'den Betrag';
    if (f.zahlung && f.zahlung.z !== 'ja') return { nein: 'Nichts bezahlen – laut Brief ist keine Zahlung nötig.', nochnicht: 'Noch nichts bezahlen – laut Brief ist die Zahlung noch nicht fällig.', nichterneut: 'Nicht noch einmal bezahlen – die Zahlung ist schon eingegangen.', konflikt: 'Brief genau lesen: Er sagt zahlen und nicht zahlen.' }[f.zahlung.z];
    switch (r.typ) {
      case 'mitwirkung': return 'Die verlangten Unterlagen ' + (fr ? 'bis ' + fr + ' ' : '') + 'einreichen.';
      case 'einladung': return f.termin ? 'Am ' + dmy(f.termin.d) + ' um ' + hhmm(f.termin.d) + ' Uhr zum Termin gehen.' : 'Zum Termin gehen.';
      case 'anhoerung': return 'Sich ' + (fr ? 'bis ' + fr + ' ' : '') + 'zum Vorwurf oder Sachverhalt äußern (freiwillig).';
      case 'rueck': return 'Bescheid prüfen: ' + (f.wfrist ? 'bis ' + dmy(f.wfrist.d) + ' ' : '') + 'Widerspruch einlegen oder ' + be + (fr ? ' bis ' + fr : '') + ' zurückzahlen.';
      case 'mahnung': case 'zahlung': return be + (fr ? ' bis ' + fr : '') + ' bezahlen, wenn die Forderung stimmt.';
      case 'erinnerung': return 'Steuererklärung' + (fr ? ' bis ' + fr : '') + ' abgeben.';
      case 'bewilligung': return 'Nichts zu tun – der Antrag wurde genehmigt. Bescheid prüfen und aufheben.';
      case 'ablehnung': return 'Ablehnung prüfen und bei Bedarf ' + (f.wfrist ? 'bis ' + dmy(f.wfrist.d) + ' ' : '') + (f.rechtsbehelf || 'Widerspruch') + ' einlegen.';
      case 'information': return 'Nichts zu tun – das Schreiben dient nur zur Information.';
      default: return f.zahlung && f.zahlung.z === 'ja' ? be + (fr ? ' bis ' + fr : '') + ' bezahlen, wenn die Forderung stimmt.' : fr ? 'Brief prüfen und bis ' + fr + ' reagieren.' : 'Brief prüfen.';
    }
  }
  function ergebnis(r) {
    const f = r.f;
    const fr = (f.fristKandidaten ? f.fristKandidaten.map(k => k.d) : f.frist ? [f.frist.d] : []).slice().sort((a, b) => a - b);
    const weitere = fr.slice(1).concat(f.wfrist ? [f.wfrist.d] : []);
    const hinweise = [];
    if (f.fristKandidaten) hinweise.push('mehrere mögliche Fristen');
    if (f.frist && f.frist.calc) hinweise.push('Frist berechnet: ' + f.frist.calc);
    if (f.unsicher && f.unsicher.length) hinweise.push('unsicher gelesen: ' + f.unsicher.map(u => u.roh).join(', '));
    if (r.art.kandidaten && r.art.kandidaten.length) hinweise.push('Briefart unsicher: ' + r.art.kandidaten.join(' / '));
    if (f.plausibel) hinweise.push(...f.plausibel);
    return {
      absender: f.absender ? f.absender.text : null,
      briefdatum: f.datum ? dmy(f.datum.d) : null,
      briefart: ART_NAME[r.typ] || r.typ,
      frist: fr.length ? dmy(fr[0]) : null,
      weitere_fristen: weitere.map(dmy),
      termin: f.termin ? dmy(f.termin.d) + ' ' + hhmm(f.termin.d) : null,
      betrag: f.betrag ? euro(f.betrag.wert) : null,
      zahlung: f.zahlung ? f.zahlung.z : null,
      antrag: f.antrag ? f.antrag.z : null,
      zu_tun: zuTun(r),
      hinweise
    };
  }

  let GLOSSAR_REF = () => (typeof GLOSSAR !== 'undefined' ? GLOSSAR : []);
  return { analysieren, ergebnis, glaetten, saetze, tokens, erkennen, vereinfachen, musterFinden, tageBis, dmy, plusTage, setGlossar: g => { GLOSSAR_REF = () => g; } };
})();

if (typeof module !== 'undefined') module.exports = ENGINE;
