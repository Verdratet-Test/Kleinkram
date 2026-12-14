// Kleinkram – Brief verstehen: Regelwerk (ohne KI, läuft komplett im Gerät)
const ENGINE = (() => {
  const MONATE = { januar: 1, februar: 2, märz: 3, maerz: 3, april: 4, mai: 5, juni: 6, juli: 7, august: 8, september: 9, oktober: 10, november: 11, dezember: 12 };
  const ABK = new Set(['abs', 'nr', 'str', 'ggf', 'bzw', 'ca', 'vgl', 'gem', 'inkl', 'evtl', 'usw', 'dr', 'hr', 'fr', 'st', 'tel', 'az', 'anl', 'bspw', 'ff', 'geb', 'dt', 'lfd', 'zzgl', 'max', 'min', 'flst', 'ing', 'dipl', 'z', 'b', 'u', 'a', 'i', 'v', 'm', 's', 'd', 'h', 'o', 'e', 'g', 'n']);

  const tagOnly = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const plusTage = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const plusMonat = d => { const x = new Date(d.getFullYear(), d.getMonth() + 1, 1); const letzter = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); x.setDate(Math.min(d.getDate(), letzter)); return x; };
  const werktag = d => { const x = new Date(d); while (x.getDay() === 0 || x.getDay() === 6) x.setDate(x.getDate() + 1); return x; };
  const tageBis = (d, heute) => Math.round((tagOnly(d) - tagOnly(heute)) / 864e5);
  const dmy = d => String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear();

  const ANREDE = /^\s*(sehr geehrte|guten tag|hallo|zustellung an (?:herrn|frau)\b)/i;
  // 1. Text glätten: harte Zeilenumbrüche mitten im Satz zusammenfügen
  function glaetten(raw) {
    const zeilen = raw.replace(/\r/g, '').replace(/\t/g, ' ').split('\n').map(z => z.replace(/ {2,}/g, ' ').trimEnd());
    const PUNKT = /^\s*([-•–*]|\d+[.)])\s+/;
    const TABELLE = z => /\s\|\s|\|$|^\s*\|/.test(z) || /^\s*[-=_]{5,}\s*$/.test(z) || /\S {4,}\S/.test(z)
      || (/\d,\d{2}\s?(?:€|EUR|Euro)?\s*$/.test(z) && z.trim().split(/\s+/).length <= 6 && !/^\s*(?:bitte|sie|wir|ich|der|die|das)\b/i.test(z));
    // Leerzeile zwischen zwei Teilen desselben Satzes entfernen (z. B. Texterkennung mit Leerzeilen zwischen allen Zeilen)
    let anrede = false;
    for (let i = 1; i < zeilen.length - 1; i++) {
      if (ANREDE.test(zeilen[i - 1])) anrede = true;
      if (/^\s*(mit freundlichen|freundliche grüße|hochachtungsvoll)/i.test(zeilen[i + 1])) anrede = false;
      const v = zeilen[i - 1].trim(), n = zeilen[i + 1].trim();
      if (anrede && !zeilen[i].trim() && v && n && !TABELLE(v) && !TABELLE(n) && !/[.!?:;]$/.test(v) && v.split(' ').length >= 4 && !PUNKT.test(zeilen[i + 1]) && !PUNKT.test(zeilen[i - 1]) && !/^\s*(mit freundlichen|freundliche grüße)/i.test(n)) { zeilen.splice(i, 1); i--; }
    }
    const out = [];
    let imText = false;
    for (const z of zeilen) {
      const prev = out.length ? out[out.length - 1] : '';
      const p = prev.trim(), istPunkt = PUNKT.test(z) || TABELLE(z) || TABELLE(prev);
      if (ANREDE.test(z)) imText = true;
      const gruss = /^\s*(mit freundlichen|freundliche grüße|hochachtungsvoll)/i.test(z);
      if (gruss) imText = false;
      // Im Brieftext: Zeile ohne Satzende gehört zur nächsten (auch nach „:“ mitten im Satz, aber nicht vor Aufzählungen)
      const imSatz = imText && p && z.trim() && !istPunkt && !PUNKT.test(prev) && !gruss && !ANREDE.test(z)
        && !ANREDE.test(p) && !/[.!?;]$/.test(p) && (!/:$/.test(p) || p.split(' ').length > 3);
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
      if (/\s\|\s|\|\s*$/.test(zeile)) { res.push({ s: start, e: start + zeile.length, tabelle: true }); continue; }
      let a = 0;
      const re = /[.!?](?=\s+["„(]?[A-ZÄÖÜ0-9])/g;
      let m;
      while ((m = re.exec(zeile))) {
        const wort = zeile.slice(a, m.index).split(/\s+/).pop();
        const vor = wort.toLowerCase().replace(/[^a-zäöüß0-9]/g, '');
        // Zahl vor dem Punkt ist meist eine Ordnungszahl („3. Mahnung“) – außer danach beginnt erkennbar ein neuer Satz („Zimmer 112. Bitte …“)
        const naechstes = (zeile.slice(m.index + 1).trim().split(/\s+/)[0] || '').replace(/^["„(]/, '');
        const satzAnfang = /^(Bitte|Mitzubringen|Mitbringen|Bringen|Sie|Wir|Ich|Ihr|Ihre|Ihren|Die|Der|Das|Dies|Diese|Dieser|Dieses|Bei|Für|Falls|Wenn|Sollten|Sollte|Hinweis|Hinweise|Eine|Ein|Zur|Zum|Nach|Mit|Gegen|Es|Er|Rechtsbehelfsbelehrung|Rechtsfolgenbelehrung|Achtung|Wichtig)$/.test(naechstes);
        if (!/[)"“]$/.test(wort) && (ABK.has(vor) || (/^\d{1,3}$/.test(vor) && !satzAnfang))) continue;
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
    // Beträge in Tabellen ohne „EUR“, wenn der Tabellenkopf eine Euro-Spalte hat („Betrag (EUR)“)
    { let pos = 0, euroTab = false;
      for (const zl of text.split('\n')) {
        if (!zl.includes('|')) { if (!/^\s*[-=_]{5,}\s*$/.test(zl)) euroTab = false; }
        else if (/\((?:EUR|€)\)|in (?:EUR|€)|\b(?:EUR|Euro)\b|€/.test(zl) && !/\d,\d{2}/.test(zl)) euroTab = true;
        else if (euroTab) {
          let off = 0;
          for (const zelle of zl.split('|')) {
            const c = zelle.trim();
            if (/^\d{1,3}(?:\.\d{3})*,\d{2}$/.test(c)) { const st = pos + off + zelle.indexOf(c); add('betrag', st, st + c.length, { wert: +c.replace(/\./g, '').replace(',', '.'), ocr: false, tabelle: true }); }
            off += zelle.length + 1;
          }
        }
        pos += zl.length + 1;
      }
    }
    const GES = 'SGB\\s?[IVX]+|AO|BGB|SGG|EStG|VwGO|BetrKV|OWiG|AufenthG|AufenthV|AsylG|StVO|StVG|BKat|BMG|PAuswG|PassG|VwVfG|ZPO|StPO|GG|WoGG|BEEG|BKGG|BAföG|RBStV|UStG|GewO|FeV|StAG|KraftStG|PStG|LBO|FZV|PflVG|GebOSt|StVZO|BauGB|GrStG|KAG';
    const reP = new RegExp('§§?\\s?\\d+[a-z]?(?:\\s?(?:ff\\.|f\\.))?(?:\\s?(?:Abs\\.|Absatz|Satz|S\\.|Nr\\.)\\s?\\d+[a-z]?|\\s?,\\s?\\d+[a-z]?(?!\\s?(?:EUR|Euro|€|%|Tage|Wochen|Monate))|\\s(?:und|bis)\\s\\d+[a-z]?(?=\\s(?:' + GES + ')\\b))*(?:\\s(?:Erstes|Zweites|Drittes|Zehntes|Zwölftes)\\s(?:Buch\\s)?Sozialgesetzbuch)?(?:\\s?\\((?:' + GES + ')\\)|\\s(?:' + GES + ')\\b|\\s(?:des|der) (?:Gesetzes über [A-ZÄÖÜ][a-zäöüß]+|[A-ZÄÖÜ][a-zäöüß]*(?:gesetz(?:es|buchs)?|verordnung))(?:\\s\\((?:' + GES + ')\\))?)?', 'g');
    while ((m = reP.exec(text))) add('gesetz', m.index, m.index + m[0].replace(/\s+$/, '').length);
    const reI = /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,3})?\b/g;
    while ((m = reI.exec(text))) add('iban', m.index, m.index + m[0].length);
    const reN = /(BG-Nummer|Nummer der Bedarfsgemeinschaft|Steuernummer|St\.-?Nr\.|Aktenzeichen|Az\.|Kundennummer|Kassenzeichen|Vorgangsnummer|Kindergeldnummer|Versichertennummer|Versicherungsnummer|Beitragsnummer|Unser Zeichen|Mein Zeichen)\s*:?\s*([A-Z0-9](?=[A-Z0-9/\-.]*\d)[A-Z0-9/\-.]{2,30}(?: (?=[A-Z0-9]*\d)[A-Z0-9]{1,8}){0,3})/gi;
    while ((m = reN.exec(text))) { const s = m.index + m[0].lastIndexOf(m[2]); add('nummer', s, s + m[2].length, { label: m[1] }); }
    list.sort((a, b) => a.s - b.s || (b.e - b.s) - (a.e - a.s));
    const out = [];
    for (const t of list) if (!out.length || t.s >= out[out.length - 1].e) out.push(t);
    out.forEach((t, i) => { t.i = i; });
    return out;
  }

  // 4. Aussagen prüfen: ganzer Satz, Bedingungen und Verneinungen
  const ZAHLWORT = /\b(?:be)?zahlen\b|\bbezahlen\b|(?<![a-zäöüß])überweisen\b|\bbegleichen\b|\bentrichten\b|zu erstatten|zurückzuzahlen|zurückzahlen|zahlung (?:ist|wird) (?:nicht )?(?:erforderlich|fällig|notwendig)/i;
  const ANTRAG_NEIN = /(?:voraussetzungen)(?: für [^.]{0,120})? liegen[^.]{0,80}\bnicht vor|nicht (?:stattgegeben|bewilligt|genehmigt|gewährt)|\babgelehnt\b|lehnen wir[^.]{0,60}\bab\b|antrag[^.]{0,60}ablehnen|nicht entsprochen/i;
  const ANTRAG_JA = /auf ihren [a-zäöüß]*antrag(?:[^.]|(?<=\d)\.(?=\d)|\.(?=\s?\d)){0,400}\b(?:verlängert|erteilt|ausgestellt|festgesetzt|festgestellt|bewilligt|genehmigt)\b|nach prüfung ihres [a-zäöüß]*antrags[^.]{0,200}\b(?:zugewiesen|aufgenommen|zugelassen)\b|stattgegeben|\bbewilligt\b|bewilligen wir|\bgenehmigt\b|genehmigen wir|\bgewährt\b|(?:kindergeld|leistungen|grundsicherungsgeld|wohngeld|elterngeld|bafög|rente)(?:[^.]|(?<=\d)\.){0,200}festgesetzt/i;
  function aussagen(ss) {
    const zahl = [], antr = [];
    for (const st of ss) {
      const t = st.t;
      const bedingt = /^\s*(wenn|falls|sofern|sollte|sollten|haben sie|hast du|ist der|sind die)\b/i.test(t) || /gegenstandslos|betrachten sie/i.test(t) || /^\s*(?:wird|werden|zahlen sie|überweisen sie|geht|gehen|erfolgt)\b[^.]*\bnicht\b[^.]*,/i.test(t);
      if (!bedingt && ZAHLWORT.test(t) && !/für jeden|säumniszuschläge in höhe|entstehen/i.test(t)) {
        let z = 'ja';
        if (/\b(?:ist|sind|wurde|wurden) (?:bisher |bis heute |leider )?noch nicht (?:beglichen|bezahlt|gezahlt|ausgeglichen|eingegangen)\b/i.test(t) && !/\b(?:müssen|brauchen) sie\b[^.]{0,40}noch nicht/i.test(t)) z = 'ja';
        else if (/\bnicht (?:erneut|nochmals|noch einmal|ein zweites mal)\b/i.test(t)) z = 'nichterneut';
        else if (/\bnoch (?:nicht|nichts|kein(?:e|en|er|em)?)\b|\bvorerst nicht\b|\bderzeit nicht\b|\berst (?:dann|wenn|nach)\b/i.test(t)) z = 'nochnicht';
        else if (/\bnicht\b|\bnichts\b|\bkein(?:e|en|er|em)?\b|\bentfällt\b|\berlassen\b/i.test(t)) z = 'nein';
        zahl.push({ z, s: st.s, e: st.e });
      }
      // Lastschrift: Das Amt bucht selbst ab – gezahlt wird, aber nicht überwiesen
      if (!bedingt && /lastschrift/i.test(t) && /\b(?:abgebucht|eingezogen|abbuchen|einziehen)\b/i.test(t) && !/\bkein(?:e|en)?\b[^.]{0,40}lastschrift|\bnicht\b[^.]{0,40}(?:abgebucht|eingezogen)/i.test(t)) {
        const da = zahl.find(x => x.s === st.s);
        if (da) da.lastschrift = true; else zahl.push({ z: 'ja', s: st.s, e: st.e, lastschrift: true });
      }
      const bedingtA = /\b(andernfalls|anderenfalls|ansonsten|sonst|falls|wenn|sofern|sollte|sollten)\b/i.test(t) || (/\b(kann|können|könnte|könnten|würde|würden)\b/i.test(t) && !/nicht entsprochen/i.test(t));
      if (!bedingtA && (ANTRAG_NEIN.test(t) || ANTRAG_JA.test(t))) antr.push({ z: ANTRAG_NEIN.test(t) ? 'nein' : 'ja', s: st.s, e: st.e });
    }
    const a = {};
    // „Sie müssen nichts überweisen“ neben einer Lastschrift ist kein Widerspruch: Es wird abgebucht
    if (zahl.some(x => x.z === 'ja' && x.lastschrift)) for (let i = zahl.length - 1; i >= 0; i--) if (zahl[i].z === 'nein' && /überweis|selbst (?:zahlen|bezahlen)/i.test(ss.find(x => x.s === zahl[i].s).t)) zahl.splice(i, 1);
    if (zahl.length) { const neg = zahl.find(x => x.z !== 'ja'), pos = zahl.find(x => x.z === 'ja'); a.zahlung = neg && pos ? { z: 'konflikt', s: neg.s, e: neg.e } : (neg || pos); a.zahlSaetze = zahl; }
    if (zahl.some(x => x.z === 'ja' && x.lastschrift)) a.lastschrift = zahl.find(x => x.z === 'ja' && x.lastschrift);
    if (antr.length) { const ja = antr.find(x => x.z === 'ja'), nein = antr.find(x => x.z === 'nein'); a.antrag = ja && nein ? { z: 'teilweise', s: nein.s, e: nein.e } : (nein || ja); }
    return a;
  }

  // 5. Briefart erkennen – Punkte je Stichwort, dazu Punkte aus den Aussagen
  const ARTEN = {
    mitwirkung: [[/mitwirkung/i, 3], [/§§?\s?60/, 2], [/§§?\s?(?:60,\s?)?66/, 2], [/nachzureichen|einzureichen|vorzulegen|nachreichen|reichen sie(?:[^.\n]|(?<=\d)\.|\.(?=\s?\d)){0,100}\bein\b/i, 2], [/unterlagen|nachweise|angaben/i, 1], [/versag|entzieh|entzogen/i, 3], [/aufgefordert|gebeten/i, 1], [/fehlen (?:noch )?(?:folgende |die )?(?:unterlagen|nachweise|angaben)|benötigen (?:wir|ich)/i, 3], [/bitte (?:senden|schicken|reichen|legen) sie|senden sie uns|fragebogen|vordruck|rücksendung/i, 2], [/rückfrage/i, 2]],
    einladung: [[/einladung|laden sie .* ein/i, 3], [/meldetermin|persönlich(?:es|en)? erscheinen|vorsprache|bitte kommen sie/i, 3], [/\bihr termin\b|termin zur|terminbestätigung|termin am|zum termin\b/i, 3], [/§\s?59 SGB II|§\s?309 SGB III/, 2], [/\d{1,2}(?:[:.]\d{2})?\s?Uhr/, 1], [/zimmer|raum \w|etage/i, 1], [/meldeversäumnis/i, 2], [/mitbringen|mitzubringen|bringen sie|unter vorlage/i, 1], [/bitte erscheinen sie|erscheinen sie bitte|finden sie sich[^.]{0,160}\bein\b|seien sie (?:bitte )?(?:pünktlich|rechtzeitig)/i, 2]],
    anhoerung: [[/anhörung/i, 4], [/§\s?24 (?:Zehntes|SGB X)/, 3], [/äußern|stellung (?:zu )?nehmen|stellungnahme/i, 2], [/überzahl|zu unrecht/i, 2], [/beabsichtig/i, 2], [/aktenlage/i, 1], [/anhörungsbogen|vorgeworfen|ordnungswidrigkeit/i, 2], [/§\s?55 OWiG|anhörungsschreiben|anhörungsportal|antwortbogen|gelegenheit,? sich/i, 2]],
    rueck: [[/aufhebungs- und erstattungsbescheid|erstattungsbescheid|aufhebungsbescheid/i, 4], [/§§?\s?(?:45|48|50) SGB X/, 2], [/zu erstatten|zurückzuzahlen|rückforderung/i, 2], [/rechtsbehelfsbelehrung/i, 2], [/aufgehoben|hebe .* auf/i, 2], [/widerspruch/i, 1]],
    zahlung: [[/zahlungsaufforderung|zahlungserinnerung/i, 4], [/ausstehend|offene[nr]? (?:betrag|rechnung|forderung)|begleichen/i, 2], [/mahngebühr|inkasso|mahnverfahren/i, 2], [/rechnung/i, 1], [/stadtwerke|vermieter|versicherung|energie|telekom|bank/i, 1], [/nachzahlung|forderung|überweisen sie|zahlen sie (?:bitte )?(?:den|die)/i, 2], [/geldbuße|bußgeld|rückständige (?:rundfunk)?beiträge|gesamtbetrag|gesamtforderung/i, 2], [/beitragsservice|rundfunkbeitr|hausverwaltung/i, 1]],
    mahnung: [[/\bmahnung\b/i, 3], [/^\s*(?:\d\.\s*|erste |zweite |dritte |letzte )?mahnung\s*$/im, 5], [/mahngebühr|gesamtforderung|noch nicht (?:beglichen|bezahlt|ausgeglichen)|zahlungsrückstand/i, 2], [/finanzamt|steuernummer/i, 1], [/säumniszuschl/i, 3], [/rückständig|rückstand/i, 2], [/vollstreck|pfändung/i, 2], [/§\s?2(?:40|59) AO/, 2], [/finanzkasse|steuerkonto/i, 1]],
    erinnerung: [[/steuererklärung/i, 3], [/erinnerung|erinnern/i, 2], [/verspätungszuschlag/i, 3], [/zwangsgeld/i, 2], [/§\s?(?:149|152|328) AO/, 2], [/schätz/i, 1], [/abzugeben|abgabe/i, 1]],
    steuerbescheid: [[/bescheid für (?:das jahr )?\d{4} über [^\n]{0,40}steuer|(?:einkommen|umsatz|gewerbe|grund|kraftfahrzeug)steuerbescheid(?!e?s\b)|\bsteuerbescheid(?!e?s\b)/i, 4], [/festgesetzt/i, 1], [/abschlusszahlung|nachzahlung|erstattungsbetrag|ergibt sich eine erstattung|einbehaltene[n]? lohnsteuer|anrechnung der lohnsteuer|zu versteuernde[sn]? einkommen/i, 2], [/abgabenordnung|finanzamt|finanzkasse/i, 1], [/einspruch/i, 1], [/bescheid über (?:die )?(?:[a-zäöü]*steuer\b|grundbesitzabgaben|kommunale abgaben)|abgabenbescheid|grundbesitzabgaben/i, 4], [/hebesatz|messbetrag|steuermessbescheid|kraftfahrzeugsteuer|kfz-steuer|hauptzollamt/i, 2]],
    bewilligung: [[/bewilligungsbescheid/i, 4], [/baugenehmigung|genehmigungsbescheid|feststellungsbescheid|zuweisungsbescheid|aufnahmebescheid|zulassungsbescheid/i, 2], [/bescheid über die (?:verlängerung|erteilung|bewilligung|gewährung)/i, 3], [/kindergeld|elterngeld|wohngeld|befreiung/i, 1], [/festgesetzt|gewährt/i, 1]],
    ablehnung: [[/ablehnungsbescheid/i, 4], [/nicht entsprochen werden/i, 3]],
    information: [[/sie müssen nichts (?:weiter |mehr )?(?:tun|unternehmen|veranlassen|zahlen|überweisen)/i, 4], [/nur zu ihrer information|zur kenntnis(?:nahme)?|zu ihrer information|dient (?:nur )?(?:zu ihrer |der )?information/i, 3], [/wir informieren sie|informieren wir sie|teilen (?:wir )?ihnen mit|renteninformation/i, 2], [/änderung/i, 1], [/rechtlich unverbindlich|ersetzt keinen (?:rechtsverbindlichen )?\w*bescheid|unverbindliche (?:auskunft|information|prognose)/i, 3], [/renteninformation|rentenauskunft|leistungsprognose/i, 2], [/bescheinigung über|erstbelehrung|belehrung gemäß|benachrichtigung über/i, 2], [/hiermit (?:wird |werden )?(?:[^.\n]|\.(?=\s?\d)|(?<=\d)\.){0,120}\b(?:bestätigt|bescheinigt)|bestätigen (?:wir )?(?:ihnen )?hiermit|wir bestätigen (?:ihnen )?(?:den|die|das)\b/i, 3], [/bewahren sie (?:[^.\n]){0,60}\bauf\b/i, 2], [/bestätigung|bescheinigung/i, 1]],
    aufforderung: [[/androhung|angedroht|zwangsmittel|zwangsgeld|zwangsweise|ersatzvornahme|außerbetriebsetzung/i, 3], [/(?:sie werden|werden sie) (?:hiermit )?aufgefordert|wir fordern sie (?:hiermit )?auf|\banordnung\b|\bverfügung\b|wird (?:hiermit )?angeordnet/i, 3], [/sofortige vollziehung|keine aufschiebende wirkung/i, 2], [/§\s?80 Abs\.\s?2|VwGO/, 1]],
    beitragsbescheid: [[/beitragsbescheid|festsetzung der beiträge|beiträge (?:werden|wird)\b[^.]{0,120}festgesetzt|monatsbeitrag|gesamtbeitrag|elternbeitrag|kostenbeitrag|festsetzung des (?:monatlichen )?\w*beitrags/i, 4], [/§\s?90 SGB VIII|kindertages|\bkita\b|einkommensstufe|beitragssatzung/i, 2], [/krankenversicherung|pflegeversicherung|krankenkasse|beitragssatz|zusatzbeitrag/i, 2], [/§\s?240 SGB V|beitragspflichtige einnahmen|beitragskonto|versichertennummer/i, 2]],
    mahnbescheid: [[/^\s*(?:betreff:?[^\n]*)?mahnbescheid\b/im, 8], [/mahnbescheid/i, 2], [/mahngericht|antragsteller(?:in)?\b|antragsgegner/i, 3], [/vollstreckungsbescheid|§§?\s?688|\bZPO\b/i, 2]],
    nachlass: [[/nachlassgericht|nachlasssache|testament\b[^.]{0,80}eröffnet|eröffnung einer verfügung von todes wegen|erbschein|erbschaft/i, 4], [/ausschlag/i, 3], [/erblasser|verstorben/i, 2]],
    abholung: [[/liegt(?:[^.\n]|(?<=\d)\.(?=\d)){0,80}zur (?:\w+ )?(?:abholung|aushändigung) bereit|zur abholung bereit|kann (?:ab \S+ )?abgeholt werden/i, 4], [/hergestellt|fertiggestellt|fertigstellung|eingetroffen|ist fertig/i, 2], [/abholung|aushändigung|abholen/i, 1], [/personalausweis|reisepass|aufenthaltstitel|führerschein|ausweisdokument|\beat\b/i, 1]]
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
      if (au.antrag && au.antrag.z === 'teilweise') { punkte.bewilligung += 4; punkte.ablehnung += 2; }
      if (au.antrag && au.antrag.z === 'nein') { punkte.ablehnung += 6; treffer.ablehnung.push({ s: au.antrag.s, e: au.antrag.e, wort: 'Antrag abgelehnt' }); }
      if (au.zahlung && au.zahlung.z === 'ja' && !au.lastschrift) { punkte.zahlung += 2; punkte.information -= 3; }
      // Brief sagt „nicht / noch nicht zahlen“: keine Zahlungsaufforderung
      if (au.zahlung && ['nein', 'nochnicht', 'nichterneut'].includes(au.zahlung.z)) { punkte.zahlung -= 4; punkte.mahnung -= 2; }
      // Ein Bescheid mit Abholtermin bleibt ein Bescheid – die Abholung steht dann bei „Was tun?“
      if (au.antrag && au.antrag.z === 'ja') punkte.abholung -= 3;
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
      if (!rest && (/^[A-ZÄÖÜ][\wäöüß\- ]{1,30},\s*(den\s)?$/.test(vor) || /(?<![a-zäöüß])datum:?\s*$/i.test(vor) || (!vor.trim() && t.s < text.length / 2))) {
        if (t.d > plusTage(heute, 14) || t.d < plusTage(heute, -730)) { (f.plausibel = f.plausibel || []).push('Briefdatum ' + t.roh + ' unplausibel'); continue; }
        f.datum = { d: t.d, s: t.s, e: t.e, ocr: t.ocr }; break;
      }
    }
    const ab = f.datum ? f.datum.d : null;
    // Frist: Datum nach „bis (zum)“, „spätestens“, „fällig am“ … – kein Zeitraum, keine Gültigkeit. Alle Kandidaten sammeln.
    const kand = [];
    for (const t of daten) {
      if (ab && t.d < ab) continue;
      const vor = text.slice(Math.max(0, t.s - 60), t.s);
      if (!/(?:bis(?:\s+spätestens)?(?:\s+zum)?|spätestens(?:\s+(?:bis|zum|am))?(?:\s+zum)?|bis einschließlich|fällig (?:am|zum)|zahlbar (?:bis|am)|zahlungsziel:?)\s*$/i.test(vor)) continue;
      if (/^\s*(?:verlängert|befristet|gültig|erteilt|bewilligt|gewährt|genehmigt|erlaubt|gestattet)\b/i.test(text.slice(t.e, t.e + 30))) continue;
      if (t.d > plusTage(ab || heute, 548)) { (f.plausibel = f.plausibel || []).push('Datum ' + t.roh + ' liegt unplausibel weit in der Zukunft'); continue; }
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
        if (/widerspruch|einspruch|klage|rechtskraft|bekanntgabe/i.test(st.t) && !/(?:aufgefordert|bitte)\b[^.]*\b(?:zu begleichen|zu zahlen|zu bezahlen|zu überweisen)\b/i.test(st.t)) continue;
        if (rbb && st.s > rbb.index) continue;
        if (!/send|schick|zahl|überweis|begleich|reich|zurück|äußer|melden|mitteil|vorleg|abgeb|einzu|abhol|holen sie|nach (?:zugang|erhalt|eingang)|(?:ab|nach|seit) (?:der )?zustellung/i.test(st.t)) continue;
        const m = DAUER.exec(st.t);
        if (!m) continue;
        f.frist = { d: dauer(m, plusTage(ab, 4)), s: st.s, e: st.e, calc: 'Zugang am 4. Tag nach dem Briefdatum angenommen' };
        break;
      }
    }
    // Ausschlagung einer Erbschaft: sechs Wochen ab Bekanntgabe (Zugang am 4. Tag angenommen)
    { const st = ss.find(x => /ausschlag/i.test(x.t) && DAUER.test(x.t)); if (st && ab) f.ausschlagung = { d: dauer(DAUER.exec(st.t), plusTage(ab, 4)), s: st.s, e: st.e }; }
    if (typ === 'nachlass' && f.ausschlagung && !f.frist) f.frist = Object.assign({ calc: 'Zugang am 4. Tag nach dem Briefdatum angenommen – gilt nur, wenn Sie das Erbe ausschlagen wollen' }, f.ausschlagung);
    // Widerspruchs-/Einspruchsfrist aus der Rechtsbehelfsbelehrung
    const RB = /(widerspruch|einspruch|klage)/i;
    let rb = ss.find(s => RB.test(s.t) && DAUER.test(s.t));
    if (!rb) {
      const i = ss.findIndex((s, k) => RB.test(s.t) && ss[k + 1] && DAUER.test(ss[k + 1].t) && !/\n\s*\n/.test(text.slice(s.e, ss[k + 1].s)) && !/zahl|überweis/i.test(ss[k + 1].t));
      if (i >= 0) rb = { s: ss[i].s, e: ss[i + 1].e, t: ss[i].t + ' ' + ss[i + 1].t };
    }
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
    // Frist „spätestens bis zum Einschulungstag / Termin“ = Tag des Termins
    if (!f.frist && f.termin) { const st = ss.find(x => /bis (?:spätestens )?zum (?:einschulungstag|termin|tag (?:des termins|der einschulung)|ersten schultag)\b/i.test(x.t)); if (st) { const d = new Date(f.termin.d); d.setHours(0, 0, 0, 0); const was = /(?:den|die|das) ([^.]{5,160}?) vorzulegen/i.exec(st.t); f.frist = { d, s: st.s, e: st.e, calc: 'Tag des Termins', was: was ? was[0].replace(/ vorzulegen$/, '') : null }; } }
    // Betrag: zuerst im Zahlungssatz, dann „Gesamt…“, dann je Briefart
    const schonBezahlt = t => /bereits (?:entrichtet|bezahlt|gezahlt|überwiesen|beglichen)\w*[^.\d]{0,50}$/i.test(text.slice(Math.max(0, t.s - 80), t.s)) || /^\s*(?:EUR|Euro|€)?\s*(?:wurden? |haben sie )?(?:bereits |schon )(?:gezahlt|bezahlt|entrichtet|überwiesen|beglichen|eingegangen)/i.test(text.slice(t.e, t.e + 40))
      || (/^[^.]{0,40}\([^)]{0,40}\b(?:bereits |schon |vor ort |bar )?(?:beglichen|bezahlt|gezahlt|entrichtet)\)/i.test(text.slice(t.e, t.e + 90)) && !/nicht/i.test(text.slice(t.e, t.e + 90).split(')')[0]));
    const zeilenVon = t => { const a = text.lastIndexOf('\n', t.s - 1) + 1, e = text.indexOf('\n', t.e); return text.slice(a, e < 0 ? text.length : e); };
    // Tabelle, deren Gesamtzeile „bereits beglichen“ sagt: alle Posten sind bezahlt
    const tabelleBezahlt = t => {
      if (!zeilenVon(t).includes('|')) return false;
      const zl = text.split('\n'); let p = 0, i = 0;
      for (; i < zl.length; i++) { if (t.s < p + zl[i].length + 1) break; p += zl[i].length + 1; }
      let a = i, e = i;
      while (a > 0 && (zl[a - 1].includes('|') || /^\s*[-=_]{5,}\s*$/.test(zl[a - 1]))) a--;
      while (e < zl.length - 1 && (zl[e + 1].includes('|') || /^\s*[-=_]{5,}\s*$/.test(zl[e + 1]))) e++;
      return /bereits (?:beglichen|bezahlt|gezahlt|entrichtet)|schon bezahlt/i.test(zl.slice(a, e + 1).join('\n'));
    };
    // Einzelpreis oder Rechengrundlage („Messbetrag 112,50 EUR“, „× 0,85 EUR“) ist nie der Betrag
    const einzelpreis = t => /(?:×|\bx\b|\bje\b|\bpro\b|messbetrag|grundlage|hebesatz)\s*$/i.test(text.slice(Math.max(0, t.s - 25), t.s)) || /^\s*(?:EUR|Euro|€)?\s*(?:×|\/\s?\w|je\b|pro\b)/i.test(text.slice(t.e, t.e + 12));
    const steuerAnteil = t => /(?:mwst|ust|umsatzsteuer|mehrwertsteuer|netto(?:betrag)?|zzgl)\.?[^\n\d]{0,20}(?:\d{1,2}\s?%[^\n\d]{0,12})?\s*$/i.test(text.slice(Math.max(0, t.s - 40), t.s).replace(/\n/g, ' '));
    const hypothetisch = t => /\b(?:wären sie|bekämen sie|würden sie|hätten sie|erhielten sie)\b/i.test((satzVon(t.s) || {}).t || '');
    const betraege = tk.filter(t => t.art === 'betrag' && !schonBezahlt(t) && !tabelleBezahlt(t) && !einzelpreis(t) && !steuerAnteil(t) && !hypothetisch(t));
    // Summe mit Kennwort direkt davor (gleiche Zeile oder Zeile davor): „Gesamtforderung 35,50 €“, „Rechnungsbetrag⏎487,90 €“
    const SUMME = /(?:gesamtforderung|gesamtbetrag|gesamtbeitrag|gesamtsumme|rechnungsbetrag|endbetrag|zahlbetrag|zu zahlen(?:der betrag)?|offener betrag|noch offen|bruttobetrag|summe)[^\n\d(]{0,40}(?:\([^)\n]{0,60}\))?[^\n\d]{0,10}(?:\n\s*)?(?:[^\n\d]{0,6})?$/i;
    const mitSumme = betraege.filter(t => SUMME.test(text.slice(Math.max(0, t.s - 70), t.s)));
    const imSatz = (t, re) => re.test((satzVon(t.s) || {}).t || '');
    let b = null;
    const zahlJa = au.zahlSaetze ? au.zahlSaetze.filter(x => x.z === 'ja') : [];
    for (const zs of zahlJa) { const drin = betraege.filter(t => t.s >= zs.s && t.e <= zs.e); b = drin.find(t => mitSumme.includes(t)) || (drin.length === 1 ? drin[0] : null) || drin[0] || null; if (b) break; }
    // Zahlungssatz ohne Betrag („Bitte überweisen Sie den Rechnungsbetrag …“): die genannte Summe nehmen
    if (!b && zahlJa.length && mitSumme.length && ['zahlung', 'mahnung', 'unbekannt', 'steuerbescheid', 'rueck'].includes(typ)) b = mitSumme.slice().sort((x, y) => y.wert - x.wert)[0];
    // Rate („jeweils 216,80 EUR vierteljährlich“): Betrag ist der Gesamtbetrag, die Rate wird gemerkt
    if (b && imSatz(b, /jeweils|je rate|\braten\b|vierteljahres|vierteljährlich|quartal|monatlich/i)) {
      const g = betraege.find(t => t !== b && t.wert > b.wert && imSatz(t, /gesamt|jahresbetrag|jahressteuer/i));
      if (g) { f.rate = { wert: b.wert, roh: b.roh }; b = g; }
    }
    if (!b && ['mahnung', 'zahlung', 'unbekannt', 'rueck'].includes(typ)) b = betraege.find(t => imSatz(t, /gesamt/i));
    if (!b) {
      if (typ === 'mahnung' || typ === 'zahlung') b = betraege.slice().sort((x, y) => y.wert - x.wert)[0];
      else if (typ === 'rueck' || typ === 'anhoerung') b = betraege.find(t => imSatz(t, /erstatten|zu unrecht|überzahl|aufgehoben|zurück/i)) || betraege[0];
      else if (typ === 'steuerbescheid') b = betraege.find(t => imSatz(t, /abschlusszahlung|nachzahlung|erstattung|zu zahlen|guthaben/i) && !imSatz(t, /zu versteuernde/i)) || betraege.find(t => imSatz(t, /gesamtbetrag|jahresbetrag|jährliche|festgesetzte steuer/i));
      else if (typ === 'unbekannt' && mitSumme.length) b = mitSumme.slice().sort((x, y) => y.wert - x.wert)[0];
      else if (typ === 'information') b = betraege.find(t => imSatz(t, /auszahl|erstatt|überwiesen|gutgeschrieben|zurückgezahlt/i)) || null;
      else if (typ === 'beitragsbescheid') b = mitSumme.slice().sort((x, y) => y.wert - x.wert)[0] || betraege.find(t => imSatz(t, /gesamt|monatsbeitrag|beitrag beträgt/i));
      else if (typ === 'mahnbescheid') b = mitSumme.slice().sort((x, y) => y.wert - x.wert)[0] || betraege.slice().sort((x, y) => y.wert - x.wert)[0];
      else if (['unbekannt', 'bewilligung', 'ablehnung'].includes(typ)) {
        const nutzbar = betraege.filter(t => !imSatz(t, /zuzüglich|mahngebühr|hinzu kommen|bemessung|entgelt|brutto|zu versteuernde/i));
        b = nutzbar.find(t => imSatz(t, /auszahl|gesamtleistung|gesamtbetrag|insgesamt|gesamt/i)) || nutzbar.find(t => imSatz(t, /monatlich/i)) || nutzbar[0];
      }
      else if (['einladung', 'abholung', 'mitwirkung', 'aufforderung', 'nachlass'].includes(typ)) b = betraege.find(t => imSatz(t, /gebühr|kosten|zu zahlen|zahlen sie|bezahlen|beträgt/i));
    }
    if (b) { const st = satzVon(b.s); f.betrag = { wert: b.wert, roh: b.roh, ocr: b.ocr, s: st ? st.s : b.s, e: st ? st.e : b.e }; }
    // Gebühr, für die ein eigener Bescheid kommt: zeigen, aber jetzt nicht zahlen
    if (b && imSatz(b, /gesondert(?:e[nr]?)? (?:kosten|gebühren)?(?:bescheid|rechnung)|(?:kosten|gebühren)(?:bescheid|rechnung) (?:separat|folgt|gesondert)|ergeht (?:ein |eine )?gesonderte/i)) f.betrag.separat = true;
    { const g = /^\s*antragsteller(?:in)?:\s*(.+)$/im.exec(text) || /\bdie antragstellerin \(([^,)]+)/i.exec(text); if (g) f.glaeubiger = g[1].trim(); }
    { const z = ss.find(x => /bewilligungszeitraum/i.test(x.t) && /endet am|bis (?:zum )?\d/i.test(x.t)); if (z) { const d = daten.filter(t => t.s >= z.s && t.e <= z.e).pop(); if (d) f.bewilligtBis = d.d; } }
    if (typ === 'beitragsbescheid' && b) {
      if (!au.zahlung) f.zahlung = { z: 'ja', s: f.betrag.s, e: f.betrag.e };
      const st = ss.find(x => /festgesetzt/i.test(x.t)); if (st) { const d = daten.find(t => t.s >= st.s && t.e <= st.e && /ab (?:dem )?$/i.test(text.slice(Math.max(0, t.s - 9), t.s))); if (d) f.gueltigAb = d.d; }
      const fa = /fällig (?:am|zum|bis) ([^|)\n]{3,40})/i.exec(zeilenVon(b)) || /fällig (?:am|zum|bis) ([^.\n]{3,40})/i.exec((satzVon(b.s) || {}).t || ''); if (fa) f.faellig = fa[1].trim();
    }
    if (au.lastschrift) { f.lastschrift = true; const d = tk.find(t => t.art === 'datum' && t.s >= au.lastschrift.s && t.e <= au.lastschrift.e); if (d) f.abbuchung = d.d; }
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
      if (liste.length) { f.unterlagen = liste; if (/mitbringen|mitzubringen|bringen sie/i.test(ss[i].t)) f.mitbringen = true; break; }
    }
    if (!f.unterlagen) for (const st of ss) {
      if (st.punkt) continue;
      const m = /\bbringen sie (?:bitte )?(.+?) mit\b(?=\s*(?:[.,;:]|$))/i.exec(st.t) || /\bmitzubringen (?:sind|ist)\s*:?\s*(.+?)\.?$/i.exec(st.t) || (/erscheinen|einfinden|finden sie sich|vorsprache|termin|abhol|kommen sie/i.test(st.t) ? /\bunter vorlage (?:Ihre[rs]?\s+)?(.+?)(?:\s+(?:ein|mit|vor|bei))?(?=[.,;]|$)/i.exec(st.t) : null);
      if (!m || /\bfolgende|\bfolgendes|nachstehend|nachfolgend/i.test(m[1])) continue;
      let x = m[1].replace(/\s*\([^()]*(?:§|\b(?:AufenthV|AufenthG|OWiG|SGB|AO|BMG)\b)[^()]*\)/g, '');
      const VORSPANN = /^(?:zu (?:diesem|dem|Ihrem|ihrem|unserem) \S+|zur \S+|zum \S+|unbedingt|bitte|auch|außerdem|zusätzlich|ebenfalls|dazu|dafür)\s+/i;
      while (VORSPANN.test(x)) x = x.replace(VORSPANN, '');
      x = x.replace(/\s*\(\s*((?:sowie|und|oder|ggf\.|bzw\.)[^()]*)\)/gi, ', $1').replace(/^(gültig|aktuell|amtlich)er\b/i, '$1e');
      const teile = x.split(/\s*,\s+|\s+sowie\s+|\s+und\s+(?=(?:Ihr|Ihre|Ihren|Ihrem|den|die|das|eine?n?|gültige[nr]?)\b)/i).map(t => t.replace(/^(?:sowie|und)\s+/i, '').trim()).filter(t => t.length > 2);
      if (teile.length) { f.unterlagen = teile.map(t => ({ text: t, s: st.s, e: st.e })); f.mitbringen = true; break; }
    }
    if (!f.unterlagen) for (const st of ss) {
      const m = !st.punkt && /\breichen sie (?:bitte )?(.+?) ein\b(?=\s*(?:[.,;:]|$))/i.exec(st.t);
      if (!m || /\bfolgende|nachstehend|nachfolgend|\bunterlagen\b/i.test(m[1])) continue;
      f.unterlagen = [{ text: m[1].replace(/^(?:ein|eine|einen)\s+/i, '').replace(/\s*\([^)]*\)/g, '').trim(), s: st.s, e: st.e }]; break;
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
    // Varianten: so wie im Brief, ohne Vorspann („Hinweis:“, „Rechtsbehelfsbelehrung:“ …), erster Buchstabe groß (Satz direkt nach der Anrede)
    const ohne = x.replace(/^(?:Rechtsbehelfsbelehrung|Rechtsfolgenbelehrung|Hinweis|Hinweise|Wichtig|Achtung|Zahlungshinweis|Datenschutzhinweis|Bitte beachten)\s*:\s*/i, '');
    const ohne2 = x.replace(/^[A-ZÄÖÜ][^:.]{2,60}:\s+(?=[A-ZÄÖÜ])/, '');
    const varianten = [...new Set([x, ohne, ohne2].flatMap(v => [v, v.charAt(0).toUpperCase() + v.slice(1)]))];
    for (const v of varianten) for (const [id, re, vorlagen] of liste) {
      const m = re.exec(v);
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
    let von = ss.findIndex(s => ANREDE.test(s.t.trim()));
    if (von < 0) von = ss.findIndex(s => /^betreff\b/i.test(s.t.trim()));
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
  const ART_NAME = { steuerbescheid: 'steuerbescheid', rueck: 'rueckforderung', erinnerung: 'erinnerung_steuer', zahlung: 'zahlungsaufforderung', unbekannt: 'sonstiges' };
  const euro = w => { const [i, d] = w.toFixed(2).split('.'); return i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + d + ' EUR'; };
  const hhmm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  function zuTun(r) {
    const f = r.f, T = r.text || '', fr = f.frist ? dmy(f.frist.d) : null, be = f.betrag ? euro(f.betrag.wert) : 'den Betrag';
    const termin = f.termin ? 'am ' + dmy(f.termin.d) + ' um ' + hhmm(f.termin.d) + ' Uhr' : null;
    const mit = f.mitbringen && f.unterlagen ? ' Mitbringen: ' + f.unterlagen.map(u => u.text).join(', ') + '.' : '';
    const wehr = f.wfrist ? ' Nicht einverstanden? Bis ' + dmy(f.wfrist.d) + ' ' + (f.rechtsbehelf || 'Widerspruch') + ' einlegen.' : '';
    const gebuehr = f.betrag && /gebühr|kosten/i.test(T.slice(f.betrag.s, f.betrag.e)) ? ' Gebühr laut Brief: ' + euro(f.betrag.wert) + '.' : '';
    let angabe = '';
    const ang = /(?:unter|mit) (?:zwingender |genauer |vollständiger )?angabe (?:des|der|ihres|ihrer|unseres) (kassenzeichens|aktenzeichens|steuernummer|kundennummer|bg-nummer|beitragsnummer|vorgangsnummer|versichertennummer)/i.exec(T);
    if (ang) { const lab = ang[1].toLowerCase().replace(/s$/, ''), n = (r.tk || []).find(t => t.art === 'nummer' && t.label.toLowerCase() === lab); if (n) angabe = ' Bei der Überweisung ' + n.label + ' ' + n.roh + ' angeben.'; }
    const ZN = { nein: 'Nichts bezahlen – laut Brief ist keine Zahlung nötig.', nochnicht: 'Noch nichts bezahlen – laut Brief ist die Zahlung noch nicht fällig.', nichterneut: 'Nicht noch einmal bezahlen – die Zahlung ist schon eingegangen.', konflikt: 'Brief genau lesen: Er sagt zahlen und nicht zahlen.' };
    const zn = f.zahlung && f.zahlung.z !== 'ja' ? ZN[f.zahlung.z] : null;
    const frueh = /spätestens (\d+) minuten vor(?:her|\s+(?:beginn|dem termin|terminbeginn))?/i.exec(T);
    const vorher = frueh ? ' Spätestens ' + frueh[1] + ' Minuten vorher da sein.' : '';
    const separat = f.betrag && f.betrag.separat ? ' Für die Gebühr von ' + euro(f.betrag.wert) + ' kommt eine eigene Zahlungsaufforderung (Bescheid oder Rechnung) – erst dann bezahlen.' : '';
    const abbuch = f.lastschrift ? be + (f.rate ? ' (in Raten zu je ' + euro(f.rate.wert) + ')' : '') + ' werden ' + (f.abbuchung ? 'am ' + dmy(f.abbuchung) + ' ' : '') + 'per Lastschrift abgebucht – nichts überweisen, nur das Konto gedeckt halten.' : null;
    const melden = /mitteilungspflicht|teilen sie (?:uns )?(?:jede|alle) änderung|(?:jede|alle) änderung(?:en)?[^.]{0,120}(?:mitzuteilen|zu melden|mitteilen|anzuzeigen)|(?:benachrichtigen|informieren) sie(?: uns)?[^.]{0,60}(?:unverzüglich|sofort)|änderungen[^.]{0,60}(?:sofort|unverzüglich) mit/i.test(T) ? ' Änderungen sofort melden (welche, steht im Brief).' : '';
    if (zn && ['mahnung', 'zahlung', 'unbekannt', 'information', 'bestaetigung', 'benachrichtigung'].includes(r.typ)) return zn;
    const zahlen = f.zahlung && f.zahlung.z === 'ja' ? (abbuch || be + (fr ? ' bis ' + fr : '') + ' bezahlen, wenn die Forderung stimmt.' + angabe) : '';
    let base;
    switch (r.typ) {
      case 'mitwirkung': base = 'Die verlangten Unterlagen ' + (fr ? 'bis ' + fr + ' ' : '') + 'einreichen.'; break;
      case 'einladung': base = (termin ? 'Am ' + termin.slice(3) + ' zum Termin gehen.' : 'Zum Termin gehen.') + vorher + mit + (separat || gebuehr); break;
      case 'aufforderung':
        if (/versicherungsbestätigung|\bevb\b|versicherungsschutz/i.test(T)) base = (fr ? 'Bis ' + fr + ' ' : 'Sofort ') + 'die Versicherung eine neue Versicherungsbestätigung (eVB) an die Zulassungsstelle schicken lassen – oder das Auto abmelden. Bis dahin nicht fahren und nicht auf öffentlichen Straßen abstellen.';
        else base = (fr ? 'Bis ' + fr + ' ' : '') + 'erledigen, was das Amt verlangt – sonst setzt es die angedrohten Zwangsmittel durch.';
        if (f.wfrist && /keine aufschiebende wirkung|sofortige vollziehung/i.test(T)) base += ' Ein Widerspruch (bis ' + dmy(f.wfrist.d) + ') hält die Anordnung nicht auf.';
        base += separat;
        break;
      case 'abholung': base = (termin ? 'Dokument ' + termin + ' abholen.' : fr ? 'Dokument bis ' + fr + ' abholen.' : 'Dokument abholen.') + mit + gebuehr; break;
      case 'anhoerung':
        if (/personalien|angaben (?:zu|über) ihre(?:r)? person/i.test(T) && /owig|ordnungswidrigkeit|bußgeld/i.test(T)) base = (fr ? 'Bis ' + fr + ' antworten' : 'Antworten') + ': Angaben zur Person sind Pflicht, zum Vorwurf dürfen Sie schweigen.' + (/nicht selbst geführt|fahrzeugführer/i.test(T) ? ' Ist jemand anderes gefahren: Fahrer nennen.' : '');
        else base = 'Sich ' + (fr ? 'bis ' + fr + ' ' : '') + 'zum Vorwurf oder Sachverhalt äußern (freiwillig).';
        break;
      case 'rueck': base = 'Bescheid prüfen: ' + (f.wfrist ? 'bis ' + dmy(f.wfrist.d) + ' ' : '') + 'Widerspruch einlegen oder ' + be + (fr ? ' bis ' + fr : '') + ' zurückzahlen.'; break;
      case 'mahnung': case 'zahlung': base = abbuch ? abbuch + wehr : be + (fr ? ' bis ' + fr : '') + ' bezahlen, wenn die Forderung stimmt.' + angabe + wehr + (f.wfrist && /keine aufschiebende wirkung/i.test(T) ? ' Ein Widerspruch stoppt die Zahlungspflicht nicht.' : ''); break;
      case 'mahnbescheid': {
        const bis = fr || (f.wfrist ? dmy(f.wfrist.d) : null);
        base = (bis ? 'Bis ' + bis + ' handeln: ' : 'Schnell handeln: ') + 'Stimmt die Forderung, ' + be + ' an ' + (f.glaeubiger || 'die Antragstellerin') + ' zahlen – nicht an das Gericht. Stimmt sie nicht oder nur teilweise, beim Gericht Widerspruch einlegen (Vordruck liegt meist bei). Nichts tun ist am schlechtesten: Dann droht ein Vollstreckungsbescheid und eine Pfändung.';
        if (/nicht geprüft/i.test(T)) base += ' Das Gericht hat die Forderung nicht geprüft.';
        break;
      }
      case 'beitragsbescheid':
        base = (f.betrag ? be + ' monatlich' : 'Den neuen Beitrag') + (f.gueltigAb ? ' ab ' + dmy(f.gueltigAb) : '') + ' zahlen' + (f.faellig ? ' (fällig ' + f.faellig.replace(/^am /, '') + ')' : '') + '. Stimmt etwas nicht? ' + (f.wfrist ? 'Bis ' + dmy(f.wfrist.d) + ' ' : '') + 'Widerspruch einlegen.' + (/einkommensrückgang|einkommensverschlechterung|einkünfte[^.]{0,60}verringern|anpassung[^.]{0,40}beantragen|antrag auf [^.]{0,40}erlass/i.test(T) ? ' Sinkt Ihr Einkommen deutlich, können Sie eine Anpassung oder Ermäßigung beantragen.' : '');
        break;
      case 'erinnerung': base = 'Steuererklärung' + (fr ? ' bis ' + fr : '') + ' abgeben.'; break;
      case 'steuerbescheid': {
        const rb = f.rechtsbehelf || 'Einspruch', bis = f.wfrist ? 'Bis ' + dmy(f.wfrist.d) + ' ' : '';
        if (abbuch) base = abbuch + ' Nicht einverstanden? ' + bis + rb + ' einlegen – die Zahlung bleibt trotzdem fällig.';
        else if (f.zahlung && f.zahlung.z === 'ja') base = (/nachzahlung|abschlusszahlung/i.test(T) ? 'Nachzahlung ' : '') + be + (fr ? ' bis ' + fr : '') + ' überweisen' + angabe.replace(/^ Bei der Überweisung (.*) angeben\.$/, ' – mit $1') + '. Nicht einverstanden? ' + bis + rb + ' einlegen – die Zahlung bleibt trotzdem fällig.';
        else base = 'Bescheid prüfen. Bei Fehlern ' + (f.wfrist ? 'bis ' + dmy(f.wfrist.d) + ' ' : '') + rb + ' einlegen.';
        break;
      }
      case 'bewilligung': {
        const auflagen = /nebenbestimmungen|\bauflagen\b/i.test(T);
        const teil = f.antrag && f.antrag.z === 'teilweise';
        base = teil ? 'Der Antrag wurde nur teilweise genehmigt. Prüfen, was abgelehnt wurde – dagegen ' + (f.wfrist ? 'bis ' + dmy(f.wfrist.d) + ' ' : '') + 'Widerspruch möglich.' : termin ? (f.antrag ? 'Der Antrag wurde genehmigt. ' : '') + 'Termin ' + termin + ' wahrnehmen.' + mit : auflagen ? 'Der Antrag wurde genehmigt – mit Auflagen. Auflagen lesen und einhalten.' : 'Nichts zu tun – der Antrag wurde genehmigt. Bescheid prüfen und aufheben.';
        if (f.frist && f.frist.was) base += ' Bis ' + dmy(f.frist.d) + ' vorlegen: ' + f.frist.was + '.';
        if (f.unterlagen && !f.mitbringen) base += ' Einreichen: ' + f.unterlagen.map(u => u.text).join(', ') + '.';
        const bb = /baubeginn[^.]*?(mindestens (?:eine|einen|zwei|drei|\d+) (?:woche|wochen|tag|tage|werktag|werktage)n?) vor/i.exec(T);
        if (bb) base += ' Baubeginn ' + bb[1] + ' vorher schriftlich anzeigen.';
        if (f.bewilligtBis && /weiterleistungsantrag|weiterbewilligungsantrag|folgeantrag|weiterbewilligung/i.test(T)) base += ' Rechtzeitig vor dem ' + dmy(f.bewilligtBis) + ' einen Weiterleistungsantrag stellen.';
        base += melden + separat;
        break;
      }
      case 'bescheid':
        base = zahlen ? zahlen.replace('wenn die Forderung stimmt', 'wenn der Bescheid stimmt') + wehr : 'Bescheid prüfen' + (fr ? ' und bis ' + fr + ' erledigen, was er verlangt' : '') + '.' + wehr;
        break;
      case 'bestaetigung': base = 'Nichts zu tun – Bestätigung prüfen und aufheben.' + (termin ? ' Termin ' + termin + ' wahrnehmen.' + mit : fr ? ' Frist im Brief: bis ' + fr + '.' : '') + (zahlen ? ' ' + zahlen : ''); break;
      case 'benachrichtigung': base = (termin ? 'Termin ' + termin + ' wahrnehmen.' + mit : fr ? 'Bis ' + fr + ' erledigen, was im Brief verlangt wird.' : 'Brief lesen und aufheben.') + (zahlen ? ' ' + zahlen : '') + melden; break;
      case 'bussgeldbescheid':
        base = (abbuch || be + (fr ? ' bis ' + fr : '') + ' bezahlen, wenn der Vorwurf stimmt.' + angabe) + ' Nicht einverstanden? ' + (f.wfrist ? 'Bis ' + dmy(f.wfrist.d) + ' ' : 'Innerhalb von zwei Wochen nach der Zustellung ') + 'schriftlich Einspruch einlegen.' + (/fahrverbot/i.test(T) ? ' Fahrverbot beachten – im Brief steht, ab wann es gilt und wohin der Führerschein muss.' : '');
        break;
      case 'ablehnung': base = 'Ablehnung prüfen und bei Bedarf ' + (f.wfrist ? 'bis ' + dmy(f.wfrist.d) + ' ' : '') + (f.rechtsbehelf || 'Widerspruch') + ' einlegen.'; break;
      case 'nachlass': {
        base = 'Erbe annehmen: nichts tun.' + (f.ausschlagung ? ' Erbe ausschlagen (z. B. wenn es Schulden gibt): bis ' + dmy(f.ausschlagung.d) + ' beim Nachlassgericht oder bei einem Notar erklären – danach gilt das Erbe als angenommen.' : ' Wer ausschlagen will, muss die Frist im Brief beachten.');
        if (/erbschein/i.test(T)) base += ' Für Bank oder Grundbuch braucht man meist einen Erbschein – den extra beantragen.';
        base += separat;
        break;
      }
      case 'information': {
        const vorl = /(?:ist|sind) (?:dem|der|beim|bei der) (\w+) im Original vorzulegen/i.exec(T);
        base = vorl ? 'Die Bescheinigung im Original dem ' + vorl[1] + ' geben und eine Kopie behalten.' : (/bewahren sie|aufbewahren/i.test(T) ? 'Nichts zu tun – Angaben prüfen und das Schreiben gut aufbewahren.' : 'Nichts zu tun – das Schreiben dient nur zur Information.');
        if (/kontenklärung/i.test(T)) base += ' Fehlt etwas im Versicherungsverlauf, eine Kontenklärung beantragen.';
        break;
      }
      default: base = abbuch ? abbuch + wehr : f.zahlung && f.zahlung.z === 'ja' ? be + (fr ? ' bis ' + fr : '') + ' bezahlen, wenn die Forderung stimmt.' : termin ? 'Termin ' + termin + ' wahrnehmen.' + mit : fr ? 'Brief prüfen und bis ' + fr + ' reagieren.' : 'Brief prüfen.';
    }
    return zn ? base + ' ' + zn : base;
  }
  function ergebnis(r) {
    const f = r.f;
    const fr = (f.fristKandidaten ? f.fristKandidaten.map(k => k.d) : f.frist ? [f.frist.d] : []).slice().sort((a, b) => a - b);
    const weitere = fr.slice(1).concat(f.wfrist ? [f.wfrist.d] : []).concat(f.ausschlagung && !(f.frist && +f.frist.d === +f.ausschlagung.d) ? [f.ausschlagung.d] : []);
    const hinweise = [];
    if (f.fristKandidaten) hinweise.push('mehrere mögliche Fristen');
    if (f.frist && f.frist.calc) hinweise.push('Frist berechnet: ' + f.frist.calc);
    if (f.unsicher && f.unsicher.length) hinweise.push('unsicher gelesen: ' + f.unsicher.map(u => u.roh).join(', '));
    if (r.art.kandidaten && r.art.kandidaten.length) hinweise.push('Briefart unsicher: ' + r.art.kandidaten.join(' / '));
    if (f.plausibel) hinweise.push(...f.plausibel);
    if ((f.frist && f.frist.calc || f.wfrist) && /(?:ab|nach|seit) (?:der |seiner |ihrer )?zustellung/i.test(r.text)) hinweise.push('Frist läuft ab Zustellung – das genaue Datum steht auf dem gelben Umschlag; berechnet ist Briefdatum + 4 Tage');
    if (f.lastschrift) hinweise.push('wird per Lastschrift abgebucht – nicht zusätzlich überweisen');
    if (f.betrag && f.betrag.separat) hinweise.push('für den Betrag kommt ein eigener Kosten- oder Gebührenbescheid');
    const aus = {
      absender: f.absender ? f.absender.text : null,
      briefdatum: f.datum ? dmy(f.datum.d) : null,
      briefart: ART_NAME[r.typ] || r.typ,
      frist: fr.length ? dmy(fr[0]) : null,
      weitere_fristen: weitere.map(dmy),
      termin: f.termin ? dmy(f.termin.d) + ' ' + hhmm(f.termin.d) : null,
      betrag: f.betrag ? euro(f.betrag.wert) : null,
      zahlung: f.zahlung ? f.zahlung.z : null,
      antrag: f.antrag ? f.antrag.z : null,
      lastschrift: !!f.lastschrift,
      zu_tun: zuTun(r),
      hinweise
    };
    if (!r.kombi) return aus;
    // Kombi: die acht Felder genau so, wie die Wortketten-Engine sie liest; dazu „Was tun?“, Hinweise und Prüfstellen
    // Wortlaut mit „passt nicht“: Kleinkrams Brief-Bildschirm zeigt solche Hinweise schon heute als Warnung an
    const NAME = { frist: 'Frist', termin: 'Termin', betrag: 'Betrag', zahlung: 'Zahlen ja/nein' };
    r.pruefen.forEach(p => hinweise.push(NAME[p.feld] + ' passt nicht zusammen: ' + (p.wortketten && p.claude ? 'Die zwei Leser lesen „' + p.wortketten + '“ und „' + p.claude + '“' : 'Nur einer der zwei Leser findet „' + (p.wortketten || p.claude) + '“') + ' – bitte am Brief prüfen.'));
    // anzeige: was Kleinkram zeigt (Wortketten-Felder, Lücken ergänzt); felder: die acht Felder der Wortketten-Engine
    const anzeige = { briefdatum: aus.briefdatum, frist: aus.frist, weitere_fristen: aus.weitere_fristen, termin: aus.termin, betrag: aus.betrag, zahlung: aus.zahlung, antrag: aus.antrag };
    return Object.assign(aus, r.felder, { anzeige, ergaenzt: r.ergaenzt.slice(), erklaerung: r.typ, lastschrift: !!f.lastschrift, pruefen: r.pruefen, keinUeberweisen: r.sperren.keinUeberweisen });
  }

  // ---------- Kombi: Felder von der Wortketten-Engine, Erklärungen von dieser Engine, Gegenprobe ----------
  // Die Wortketten-Engine hat im fairen Blindtest (Briefe 91–150) die Felder besser gelesen. Diese Engine liefert dazu
  // Erklärung, Übersetzung, Wörter und Antwortbriefe und liest die Kernfelder als zweite Meinung mit.
  const WK_ART = { // Briefart der Wortketten-Engine → passende Erklärtexte dieser Engine (die erste ist die Vorgabe)
    mahnung: ['mahnung', 'mahnbescheid', 'zahlung'], bussgeldbescheid: ['bussgeldbescheid'], anhoerung: ['anhoerung'], einladung: ['einladung', 'abholung'],
    aufforderung: ['aufforderung', 'mitwirkung', 'erinnerung'], bestaetigung: ['bestaetigung'], benachrichtigung: ['benachrichtigung', 'abholung', 'nachlass'],
    bewilligung: ['bewilligung'], ablehnung: ['ablehnung'], zahlungsaufforderung: ['zahlung', 'mahnung', 'steuerbescheid', 'beitragsbescheid', 'rueck', 'mahnbescheid', 'bescheid'],
    bescheid: ['bescheid', 'steuerbescheid', 'beitragsbescheid', 'rueck', 'mahnbescheid'], information: ['information', 'nachlass']
  };
  // Amtsbrief oder nicht? Die Wortketten-Engine nennt für jeden Text eine Briefart (auch für eine Speisekarte). Ob Kleinkram
  // beim Fotografieren „Das ist ein Brief“ anbietet, entscheidet darum dieses Zeichen: Rechtsbehelf, Bescheid, Akten- oder
  // Kassenzeichen, Paragraf – oder eine Behörde im Briefkopf. (Briefe 1–150 und die 30 Testbriefe: 237 von 240; Kleinkrams
  // Rechnungs-Proben: nur Finanzamt, Zoll, Stadtkasse und Inkasso.)
  const AMT_ZEICHEN = /rechtsbehelfsbelehrung|\bwiderspruch\b|\beinspruch\b|bescheid\b|\b(?:akten|geschäfts|kassen)zeichen\b|§\s?\d/i;
  const AMT_KOPF = /\b(?:jobcenter|finanzamt|familienkasse|agentur für arbeit|(?:kranken|pflege)kasse|landratsamt|landesamt|bundesamt|stadtverwaltung|gemeindeverwaltung|bürgerbüro|bürgeramt|ordnungsamt|standesamt|sozialamt|jugendamt|bauamt|bauaufsicht|ausländerbehörde|zulassungsstelle|hauptzollamt|zollamt|beitragsservice|rentenversicherung|amtsgericht|landgericht|sozialgericht|verwaltungsgericht|staatsanwaltschaft|polizei|bußgeldstelle|kreisverwaltung|bezirksamt|regierungspräsidium|ministerium|handwerkskammer|stadtkasse|gemeindekasse|kreiskasse|versorgungsamt|gesundheitsamt|schulamt|elterngeldstelle|wohngeldstelle|wohngeldbehörde|wahlamt|wahlbüro|amt für)\b/i;
  const amtlich = t => AMT_ZEICHEN.test(t) || AMT_KOPF.test(t.split('\n').slice(0, 14).join('\n'));
  const WK_ANTRAG = { bewilligt: 'ja', abgelehnt: 'nein', teilweise_bewilligt: 'teilweise' };
  // Datum der Wortketten-Engine lesen: 'TT.MM.JJJJ' oder 'TT.MM.JJJJ HH:MM'. Alles andere (z. B. eine Zeitspanne, die als
  // „[object Object]“ ankommt) gilt als Datum ohne Uhrzeit; ein unlesbares Datum als fehlend – nie ein ungültiges Datum.
  const ausDMY = x => {
    const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/.exec(String(x || '')); if (!m) return null;
    const v = new Date(+m[3], +m[2] - 1, +m[1]); if (v.getDate() !== +m[1] || v.getMonth() !== +m[2] - 1) return null;
    if (m[4] != null && +m[4] < 24 && +m[5] < 60) v.setHours(+m[4], +m[5]); return v;
  };
  const ausEuro = x => x ? +String(x).replace(/[^\d,]/g, '').replace(',', '.') : null;
  function kombi(text, heute, erzwungen, opt) {
    opt = opt || {};
    const r = analysieren(text, heute, erzwungen), f = r.f, eigen = ergebnis(r);
    const g = Object.assign({}, opt.wk.brief(text)); delete g.analyse;
    const satzBei = p => r.ss.find(x => p >= x.s && p < x.e);
    const stelleDatum = d => { const t = r.tk.find(x => x.art === 'datum' && dmy(x.d) === dmy(d)); if (!t) return null; const st = satzBei(t.s); return st ? { s: st.s, e: st.e } : { s: t.s, e: t.e }; };
    const stelleBetrag = w => { const t = r.tk.find(x => x.art === 'betrag' && Math.abs(x.wert - w) < 0.005); if (!t) return null; const st = satzBei(t.s); return st ? { s: st.s, e: st.e } : { s: t.s, e: t.e }; };
    const leer = { s: null, e: null };
    const f2 = Object.assign({}, f, { fristKandidaten: null });
    // Briefdatum
    const bd = ausDMY(g.briefdatum);
    if (!bd) f2.datum = null;
    else if (!f.datum || dmy(f.datum.d) !== dmy(bd)) f2.datum = Object.assign({ d: bd }, stelleDatum(bd) || leer);
    // Frist zum Handeln
    const hf = ausDMY(g.handlungsfrist) ? g.handlungsfrist : null;
    if (!hf) f2.frist = null;
    else if (f.frist && dmy(f.frist.d) === hf) f2.frist = f.frist;
    else { const d = ausDMY(hf), st = stelleDatum(d); f2.frist = Object.assign({ d, calc: st ? null : 'von der Wortketten-Engine aus dem Brief berechnet' }, st || leer); }
    // Widerspruchsfrist: eigene behalten, wenn die Wortketten-Engine dasselbe Datum kennt.
    // Ohne Handlungsfrist ist ihre „frist“ die nächste wichtige Frist – meist Widerspruch/Einspruch: Die wird fast immer
    // berechnet („innerhalb eines Monats“) und steht nicht wörtlich im Brief. Steht das Datum wörtlich da und der Satz
    // spricht nicht von Widerspruch, Einspruch oder Klage, ist es eine gewöhnliche Frist.
    const wkDaten = [g.frist, g.handlungsfrist].concat(g.weitere_fristen || []).filter(Boolean);
    if (f.wfrist && !wkDaten.includes(dmy(f.wfrist.d))) f2.wfrist = null;
    if (ausDMY(g.frist) && !hf && !(f2.wfrist && dmy(f2.wfrist.d) === g.frist)) {
      const d = ausDMY(g.frist), st = stelleDatum(d);
      if (st && !/widerspruch|einspruch|klage|rechtsbehelf/i.test(r.text.slice(st.s, st.e))) f2.frist = Object.assign({ d, calc: null }, st);
      else f2.wfrist = Object.assign({ d, calc: st ? null : 'von der Wortketten-Engine berechnet' }, st || (f.wfrist ? { s: f.wfrist.s, e: f.wfrist.e } : leer));
    }
    // Termin
    const td = ausDMY(g.termin);
    if (!td) f2.termin = null;
    else if (f.termin && dmy(f.termin.d) === dmy(td) && !/\s\d{1,2}:\d{2}$/.test(g.termin)) f2.termin = f.termin; // Wortketten ohne lesbare Uhrzeit: eigene behalten
    else if (!f.termin || +f.termin.d !== +td) f2.termin = Object.assign({ d: td }, stelleDatum(td) || leer);
    // Betrag
    if (!g.betrag || !(ausEuro(g.betrag) > 0)) f2.betrag = null;
    else { const w = ausEuro(g.betrag); if (!f.betrag || Math.abs(f.betrag.wert - w) >= 0.005) f2.betrag = Object.assign({ wert: w, roh: g.betrag.replace(/ EUR$/, ' €') }, stelleBetrag(w) || leer); }
    // Zahlung: „nein“ der Wortketten-Engine verträgt sich mit „noch nicht“ / „nicht erneut“ dieser Engine (genauer)
    const zEigen = f.zahlung ? f.zahlung.z : null, zWk = g.zahlung === 'lastschrift' ? 'ja' : g.zahlung;
    if (zWk === 'ja') f2.zahlung = f.zahlung && zEigen === 'ja' ? f.zahlung : Object.assign({ z: 'ja' }, f2.betrag ? { s: f2.betrag.s, e: f2.betrag.e } : leer);
    else f2.zahlung = zEigen && zEigen !== 'ja' ? f.zahlung : null;
    f2.lastschrift = g.zahlung === 'lastschrift' || !!f.lastschrift;
    // Antrag
    const a = WK_ANTRAG[g.antrag] || null;
    f2.antrag = !a ? null : f.antrag && f.antrag.z === a ? f.antrag : Object.assign({ z: a }, leer);
    // Mehrere mögliche Fristen (z. B. zwei Unterlagen mit zwei Daten): Kleinkram nimmt nie still eine davon, sondern lässt
    // wählen. Die Wortketten-Engine nennt nur eine – steht ihre nicht unter den Kandidaten, kommt sie dazu.
    if (f.fristKandidaten && f.fristKandidaten.length > 1) {
      const k = f.fristKandidaten.slice();
      if (f2.frist && !k.some(x => dmy(x.d) === dmy(f2.frist.d))) k.push(f2.frist);
      f2.fristKandidaten = k.sort((x, y) => x.d - y.d);
    }
    // Briefart: Erklärtexte dieser Engine, die zur Briefart der Wortketten-Engine passen
    const passend = WK_ART[g.briefart] || ['unbekannt'];
    // Zahlungsaufforderung mit Bescheid oder Rechtsbehelfsbelehrung (z. B. Gebührenbescheid): als Bescheid erklären
    const vorgabe = g.briefart === 'zahlungsaufforderung' && /bescheid\b|rechtsbehelfsbelehrung/i.test(r.text) ? 'bescheid' : passend[0];
    const typ = r.art.gewaehlt ? r.typ : passend.includes(r.typ) ? r.typ : vorgabe;
    // Gegenprobe der Kernfelder (im Zielschema verglichen)
    const tag = x => { const [t, m, j] = x.split('.'); return +new Date(+j, m - 1, +t); };
    const eigeneDaten = [...new Set((eigen.weitere_fristen || []).concat(f.bewilligtBis ? [dmy(f.bewilligtBis)] : []))].sort((x, y) => tag(x) - tag(y));
    const eigeneFrist = eigen.frist || eigeneDaten[0] || null;
    const grob = z => z === 'ja' || z === 'lastschrift' ? 'ja' : 'nein';
    const pruefen = [];
    if (opt.gegenprobe !== false) {
      const p = (feld, wk, cl, st) => pruefen.push({ feld, wortketten: wk, claude: cl, s: st ? st.s : null, e: st ? st.e : null });
      if ((g.frist || null) !== eigeneFrist) p('frist', g.frist || null, eigeneFrist, f.frist || f.wfrist);
      // Termin: verschieden, wenn der Tag verschieden ist oder beide eine Uhrzeit nennen und die verschieden ist
      const tn = x => { const m = /^(\d{1,2}\.\d{1,2}\.\d{4})(?:\s+(\d{1,2}:\d{2}))?/.exec(String(x || '')); return m ? { tag: m[1], zeit: m[2] && m[2] !== '00:00' ? m[2] : null } : null; };
      const tw = tn(g.termin), te = tn(eigen.termin), zeigT = t => t ? t.tag + (t.zeit ? ' ' + t.zeit : '') : null;
      if (!tw !== !te || tw && (tw.tag !== te.tag || tw.zeit && te.zeit && tw.zeit !== te.zeit)) p('termin', zeigT(tw), zeigT(te), f.termin || f2.termin);
      if ((g.betrag || null) !== eigen.betrag) p('betrag', g.betrag || null, eigen.betrag, f.betrag);
      if (grob(g.zahlung) !== grob(eigen.zahlung)) p('zahlung', grob(g.zahlung), grob(eigen.zahlung), f.zahlung);
    }
    // Lücken füllen (nur mit zweitem Leser): Findet die Wortketten-Engine gar keine Frist, keinen Termin oder – wenn beide
    // „zahlen: ja“ lesen – keinen Betrag, diese Engine aber schon, wird deren Wert gezeigt, immer mit Prüf-Hinweis (steht oben
    // schon in pruefen). Die acht Felder (felder) bleiben die der Wortketten-Engine.
    // Blindtest 91–150, wo Wortketten leer war und diese Engine etwas fand: Frist 7 von 7 richtig, Termin 5 von 7;
    // Beträge nur ohne „zahlen: ja“ falsch (Miete, abgelehnte Leistung) – darum Betrag nur bei Zahlbriefen.
    const ergaenzt = [];
    if (opt.gegenprobe !== false) {
      if (!g.frist && !g.handlungsfrist) {
        if (f.frist && !f2.frist) { f2.frist = f.frist; ergaenzt.push('frist'); }
        if (f.wfrist && !f2.wfrist) { f2.wfrist = f.wfrist; ergaenzt.push('widerspruch'); }
      }
      if (!g.termin && f.termin && !f2.termin) { f2.termin = f.termin; ergaenzt.push('termin'); }
      if (!g.betrag && f.betrag && !f2.betrag && grob(g.zahlung) === 'ja' && zEigen === 'ja') {
        f2.betrag = f.betrag; ergaenzt.push('betrag');
        if (f2.zahlung && f2.zahlung.s == null) f2.zahlung = Object.assign({}, f2.zahlung, { s: f.betrag.s, e: f.betrag.e });
      }
    }
    // Sperren: nie Überweisen anbieten bei Lastschrift, gerichtlichem Mahnbescheid (Zahlung an die Gegenseite) oder Gebühr mit eigenem Bescheid
    const keinUeberweisen = f2.lastschrift || r.typ === 'mahnbescheid' || typ === 'mahnbescheid' || !!(f.betrag && f.betrag.separat && f2.betrag && Math.abs(f.betrag.wert - f2.betrag.wert) < 0.005);
    const felder = {}; ['briefdatum', 'briefart', 'frist', 'weitere_fristen', 'termin', 'betrag', 'zahlung', 'antrag'].forEach(k => felder[k] = g[k] === undefined ? null : g[k]);
    return Object.assign({}, r, { f: f2, typ, eigenTyp: r.typ, amtlich: amtlich(r.text), kombi: true, wk: g, felder, eigen, pruefen, ergaenzt, sperren: { keinUeberweisen } });
  }

  let GLOSSAR_REF = () => (typeof GLOSSAR !== 'undefined' ? GLOSSAR : []);
  return { analysieren, kombi, ergebnis, glaetten, saetze, tokens, erkennen, vereinfachen, musterFinden, mitPlatzhaltern, tageBis, dmy, plusTage, setGlossar: g => { GLOSSAR_REF = () => g; } };
})();

if (typeof module !== 'undefined') module.exports = ENGINE;
