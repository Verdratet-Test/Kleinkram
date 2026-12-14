// Prüfstand für „Brief verstehen“ – läuft mit: node pruefstand.js
const D = require('./data.js'); Object.assign(global, D);
const M = require('./muster.js'); Object.assign(global, M);
const E = require('./engine.js');
const heute = new Date(2026, 11, 13);
let ok = 0, fehl = 0;
const pruef = (name, bed, info) => { if (bed) ok++; else { fehl++; console.log('FEHLER:', name, info === undefined ? '' : JSON.stringify(info)); } };
const dmy = d => d ? E.dmy(d.d || d) : null;
const plus = n => E.dmy(E.plusTage(heute, n));

// 1. Beispielbriefe
const erwartet = {
  mitwirkung: { frist: plus(15), betrag: null, unterlagen: 3 },
  einladung: { termin: true, ort: /Zimmer 214/, unterlagen: 3 },
  anhoerung: { frist: plus(12), betrag: '412,80 EUR' },
  rueck: { frist: plus(30), wfrist: true, betrag: '412,80 EUR' },
  mahnung: { frist: true, betrag: '1.252,00 EUR', zahlung: 'ja' },
  zahlung: { frist: plus(15), betrag: '348,50 EUR', zahlung: 'ja' },
  erinnerung: { frist: plus(28), jahr: '2025' }
};
let saetze = 0, mitMuster = 0;
for (const b of D.beispielBriefe(heute)) {
  const r = E.analysieren(b.text, heute), x = erwartet[b.id];
  pruef(b.id + ' Briefart', r.typ === b.id, r.art.punkte);
  if (x.frist === true) pruef(b.id + ' Frist', !!r.f.frist); else if (x.frist) pruef(b.id + ' Frist', dmy(r.f.frist) === x.frist, dmy(r.f.frist));
  if (x.wfrist) pruef(b.id + ' Widerspruchsfrist', !!r.f.wfrist);
  if (x.termin) pruef(b.id + ' Termin', !!r.f.termin);
  if (x.ort) pruef(b.id + ' Ort', r.f.ort && x.ort.test(r.f.ort.text));
  if ('betrag' in x) pruef(b.id + ' Betrag', (r.f.betrag ? r.f.betrag.roh : null) === x.betrag, r.f.betrag && r.f.betrag.roh);
  if (x.unterlagen) pruef(b.id + ' Unterlagen', (r.f.unterlagen || []).length === x.unterlagen);
  if (x.jahr) pruef(b.id + ' Jahr', r.f.jahr === x.jahr);
  if (x.zahlung) pruef(b.id + ' Zahlung', r.f.zahlung && r.f.zahlung.z === x.zahlung, r.f.zahlung);
  pruef(b.id + ' eine Frist', !r.f.fristKandidaten, r.f.fristKandidaten && r.f.fristKandidaten.map(dmy));
  for (const s of r.einfach) if (!s.punkt) { saetze++; if (s.muster) mitMuster++; else console.log('   ohne Muster (' + b.id + '):', s.x.replace(/[⟪⟫]/g, '')); }
}

// 2. Verneinungen: vier Testsätze in einem Mahnungsbrief
const kopf = 'Stadtwerke Musterstadt\nKundennummer: SW-2026-1254\nMusterstadt, 10.12.2026\n\nMahnung\n\nSehr geehrte Frau Demir,\n';
const vier = [['Sie müssen den Betrag bezahlen.', 'ja', 'P-JA'], ['Sie müssen den Betrag nicht bezahlen.', 'nein', 'P-NEIN'], ['Sie müssen den Betrag noch nicht bezahlen.', 'nochnicht', 'P-NOCHNICHT'], ['Sie müssen den Betrag nicht erneut bezahlen.', 'nichterneut', 'P-NICHTERNEUT']];
for (const [satz, z, id] of vier) {
  const r = E.analysieren(kopf + 'die Rechnung über 348,50 EUR ist offen. ' + satz + '\nMit freundlichen Grüßen', heute);
  pruef('Verneinung „' + satz + '“', r.f.zahlung && r.f.zahlung.z === z, r.f.zahlung);
  const s = r.einfach.find(e => e.muster && e.muster.id.startsWith('P-'));
  pruef('Muster „' + satz + '“', s && s.muster.id === id, s && s.muster.id);
}
// widersprüchlich: zahlen und nicht zahlen
{ const r = E.analysieren(kopf + 'Bitte zahlen Sie 20,00 EUR bis zum 30.12.2026. Sie müssen den Betrag nicht bezahlen.\nMit freundlichen Grüßen', heute);
  pruef('Konflikt zahlen/nicht zahlen', r.f.zahlung && r.f.zahlung.z === 'konflikt', r.f.zahlung); }
// Bedingung zählt nicht als Aufforderung
{ const r = E.analysieren(kopf + 'Haben Sie den Betrag bereits gezahlt, betrachten Sie dieses Schreiben bitte als gegenstandslos.\nMit freundlichen Grüßen', heute);
  pruef('Bedingungssatz ist keine Zahlungsaufforderung', !r.f.zahlung, r.f.zahlung); }
// Antrag
for (const [satz, z, id] of [['Dem Antrag wird stattgegeben.', 'ja', 'T-JA'], ['Dem Antrag wird nicht stattgegeben.', 'nein', 'T-NEIN'], ['Ihrem Antrag vom 01.11.2026 wird nicht stattgegeben.', 'nein', 'T-NEIN']]) {
  const r = E.analysieren('Jobcenter Musterstadt\nMusterstadt, 10.12.2026\n\nSehr geehrte Frau Demir,\n' + satz + '\nMit freundlichen Grüßen', heute);
  pruef('Antrag „' + satz + '“', r.f.antrag && r.f.antrag.z === z, r.f.antrag);
  pruef('Muster „' + satz + '“', r.einfach[0] && r.einfach[0].muster && r.einfach[0].muster.id === id, r.einfach[0] && r.einfach[0].muster);
}
// Regel darf eine Verneinung im Platzhalter nicht verschlucken
{ const v = E.vereinfachen('Der Betrag ist nicht ⟦1⟧ unter Angabe der BG-Nummer auf folgendes Konto zu überweisen.');
  pruef('Verneinung im Platzhalter bleibt', /nicht/.test(v.x) && !/Überweisen Sie den Betrag/.test(v.x), v.x); }
// Jede vereinfachte Fassung behält die Verneinung
for (const b of D.beispielBriefe(heute)) for (const s of E.analysieren(b.text, heute).einfach) {
  const orig = b.text.length && E.analysieren(b.text, heute).text.slice(s.s, s.e);
  if (/\b(nicht|kein\w*)\b/i.test(orig)) {
    pruef('Verneinung bleibt (Regeln) ' + b.id, /\b(nicht|kein\w*|nichts|ohne)\b/i.test(s.x), s.x);
    if (s.muster) pruef('Verneinung bleibt (Muster ' + s.muster.id + ')', /\b(nicht|kein\w*|nichts|ohne)\b/i.test(s.muster.vorlagen.de), s.muster.vorlagen.de);
  }
}

// 3. Mehrere Fristen, zwei Briefarten
{ const r = E.analysieren('Jobcenter Musterstadt\nMusterstadt, 10.12.2026\n\nSehr geehrte Frau Demir,\nBitte reichen Sie die Kontoauszüge bis zum 20.12.2026 ein. Den Arbeitsvertrag senden Sie bitte bis zum 05.01.2027.\nMit freundlichen Grüßen', heute);
  pruef('mehrere Fristen erkannt', r.f.fristKandidaten && r.f.fristKandidaten.length === 2, r.f.fristKandidaten); }
{ const r = E.analysieren('Aufhebungs- und Erstattungsbescheid\nSehr geehrte Frau Demir,\nDie Leistungen sind zu erstatten. Gegen diesen Bescheid ist ein Widerspruch möglich (Rechtsbehelfsbelehrung). Diese Anhörung gibt Ihnen Gelegenheit, sich zu äußern, da Sie Leistungen zu Unrecht erhalten haben.\nMit freundlichen Grüßen', heute);
  pruef('zwei Briefarten → nachfragen', r.typ === 'unbekannt' && r.art.kandidaten.length >= 2, [r.typ, r.art.punkte, r.art.kandidaten]); }

// 3b. Störungen wie aus der Texterkennung
{ const T = JSON.parse(require('fs').readFileSync('paket/kleinkram-testfaelle.json', 'utf8'));
  for (const v of T.ocr_varianten) { const r = E.analysieren(v.text, heute), x = v.erwartet;
    pruef(v.id + ' Briefart', r.typ === x.briefart, r.typ);
    if (x.frist) pruef(v.id + ' Frist', r.f.frist && E.dmy(r.f.frist.d) === x.frist, r.f.frist && E.dmy(r.f.frist.d));
    if (x.unterlagen) pruef(v.id + ' Unterlagen', (r.f.unterlagen || []).length === x.unterlagen);
    if (x.betrag) pruef(v.id + ' Betrag', r.f.betrag && r.f.betrag.roh === x.betrag);
    if (x.betrag_unsicher_oder) pruef(v.id + ' kein falscher Betrag', !r.f.betrag || Math.round(r.f.betrag.wert * 100) === Math.round(+x.betrag_unsicher_oder.replace(/[^\d,]/g, '').replace(',', '.') * 100), r.f.betrag);
    if (x.betrag_unsicher_oder) pruef(v.id + ' als unsicher markiert', r.f.unsicher && r.f.unsicher.length > 0);
    if (v.id === 'ocr-trennung') pruef(v.id + ' Muster trotz Trennung', r.einfach.filter(s => !s.punkt).every(s => s.muster), r.einfach.filter(s => !s.punkt && !s.muster).map(s => s.x)); } }

// 3c. Leerzeilen mitten im Satz (Texterkennung): Rechtsbehelfsbelehrung darf keine Frist zum Handeln erzeugen
{ const r = E.analysieren('Jobcenter Musterstadt\nMusterstadt, 10.12.2026\n\nAblehnungsbescheid\n\nSehr geehrte Frau Demir,\n\nIhr Antrag vom 20.11.2026 wird abgelehnt.\n\nRechtsbehelfsbelehrung:\n\nGegen diesen Bescheid kann innerhalb eines Monats nach seiner Bekanntgabe\n\nWiderspruch erhoben werden.\n\nMit freundlichen Grüßen', heute);
  pruef('Leerzeile im Satz: keine erfundene Frist', !r.f.frist, r.f.frist && E.dmy(r.f.frist.d));
  pruef('Leerzeile im Satz: Widerspruchsfrist erkannt', r.f.wfrist && E.dmy(r.f.wfrist.d) === '14.01.2027', r.f.wfrist && E.dmy(r.f.wfrist.d)); }

// 3d. Runde 2: allgemeine Regeln, die aus den Testbriefen entstanden sind
{ const kopf = 'Stadt Musterstadt – Bürgerbüro\nMarktplatz 1, 99100 Musterstadt\n\nFrau Eva Muster\nWeg 1\n99100 Musterstadt\n\n';
  const r1 = E.analysieren(kopf + 'Antragsdatum: 02.10.2026\nGeburtsdatum: 14.03.1990\nDatum: 27.10.2026\n\nSehr geehrte Frau Muster,\n\nIhr Reisepass liegt zur Abholung bereit. Bitte holen Sie ihn innerhalb von drei Monaten nach Zugang dieser Benachrichtigung ab.\n\nMit freundlichen Grüßen', heute);
  pruef('Antragsdatum ist nicht das Briefdatum', r1.f.datum && E.dmy(r1.f.datum.d) === '27.10.2026', r1.f.datum && E.dmy(r1.f.datum.d));
  pruef('Abholfrist aus dem richtigen Briefdatum', r1.f.frist && E.dmy(r1.f.frist.d) === '01.02.2027', r1.f.frist && E.dmy(r1.f.frist.d));
  pruef('Briefart Abholung', r1.typ === 'abholung', r1.typ);
  const r2 = E.analysieren(kopf + 'Datum: 15.10.2026\n\nSehr geehrte Frau Muster,\n\nauf Ihren Antrag vom 12.08.2026 wird Ihre Aufenthaltserlaubnis bis zum 30.09.2027 verlängert. Bitte bringen Sie Ihren Pass, Ihr Passfoto sowie die Quittung über die bereits entrichtete Gebühr von 93,00 EUR (§ 45 AufenthV) mit.\n\nMit freundlichen Grüßen', heute);
  pruef('„bis zum … verlängert“ ist keine Frist', !r2.f.frist, r2.f.frist && E.dmy(r2.f.frist.d));
  pruef('Verlängerung = Antrag genehmigt', r2.f.antrag && r2.f.antrag.z === 'ja');
  pruef('bereits bezahlter Betrag wird nicht angezeigt', !r2.f.betrag, r2.f.betrag && r2.f.betrag.roh);
  pruef('Mitbringen: drei Teile, Komma im Betrag nicht getrennt', (r2.f.unterlagen || []).map(u => u.text).join('|') === 'Ihren Pass|Ihr Passfoto|die Quittung über die bereits entrichtete Gebühr von 93,00 EUR', (r2.f.unterlagen || []).map(u => u.text));
  const ss = E.saetze('Bitte kommen Sie in Zimmer 112. Mitzubringen sind: Pass und Foto. Das ist die 3. Mahnung.');
  pruef('Satzende nach Zimmernummer, nicht nach Ordnungszahl', ss.length === 3, ss.map(s => s.t));
  const tk = E.tokens('gemäß § 24 Abs. 2 des Bundesmeldegesetzes (BMG) und § 81 Abs. 4 Satz 1 AufenthG');
  pruef('Gesetzesnamen gehören zum Paragrafen', tk.filter(t => t.art === 'gesetz').map(t => t.roh).join('|') === '§ 24 Abs. 2 des Bundesmeldegesetzes (BMG)|§ 81 Abs. 4 Satz 1 AufenthG', tk.map(t => t.roh));
  const r3 = E.analysieren(kopf + 'Datum: 09.10.2026\n\nSehr geehrte Frau Muster,\n\nIhnen wird vorgeworfen, eine Ordnungswidrigkeit begangen zu haben. Sie erhalten Gelegenheit, sich innerhalb einer Woche nach Zugang dieses Schreibens zu äußern. Zahlen Sie bitte noch keinen Geldbetrag. Sollte ein Bußgeldbescheid erlassen werden, wird dieser gesondert mit Zahlungsaufforderung zugestellt.\n\nMit freundlichen Grüßen', heute);
  pruef('„noch keinen Betrag zahlen“ = noch nicht', r3.f.zahlung && r3.f.zahlung.z === 'nochnicht', r3.f.zahlung);
  pruef('Anhörung trotz Wort „Zahlungsaufforderung“', r3.typ === 'anhoerung', [r3.typ, r3.art.punkte]); }

// 3e. Runde 3: Tabellenbeträge, Lastschrift, gesonderter Bescheid, Nummern
{ const kopf = 'Stadt Musterstadt – Steueramt\nMarkt 1, 99100 Musterstadt\n\nHerrn Max Muster\nWeg 1\n99100 Musterstadt\n\nKassenzeichen: 004-1234-0001\nDatum: 12.11.2026\n\n';
  const r1 = E.analysieren(kopf + 'Bescheid über Grundsteuer B für das Kalenderjahr 2027\n\nSehr geehrter Herr Muster,\n\nfür das Jahr 2027 werden die Abgaben wie folgt festgesetzt.\n\nAbgabenart | Grundlage | Jahresbetrag (EUR) | Quartalsrate (EUR)\n------------------------------\nGrundsteuer B (Hebesatz 460 v. H.) | Messbetrag 112,50 EUR | 517,50 | 129,38\nMüll | 1 Gefäß | 198,00 | 49,50\nGesamtbetrag 2027 |  | 715,50 | 178,88\n\nDa uns ein SEPA-Lastschriftmandat vorliegt, werden die fälligen Vierteljahresbeträge von jeweils 178,88 EUR automatisch von Ihrem Konto eingezogen. Sie müssen nichts überweisen.\n\nMit freundlichen Grüßen', heute);
  pruef('Tabelle ohne EUR: Gesamtbetrag gefunden, Messbetrag nicht', r1.f.betrag && r1.f.betrag.wert === 715.5, r1.f.betrag);
  pruef('Rate gemerkt', r1.f.rate && r1.f.rate.wert === 178.88, r1.f.rate);
  pruef('Lastschrift erkannt, kein Widerspruch zu „nichts überweisen“', r1.f.lastschrift && r1.f.zahlung && r1.f.zahlung.z === 'ja', r1.f.zahlung);
  pruef('Grundsteuer = Steuerbescheid', r1.typ === 'steuerbescheid', r1.typ);
  pruef('Was tun: abgebucht, nicht überweisen', /Lastschrift abgebucht – nichts überweisen/.test(E.ergebnis(r1).zu_tun), E.ergebnis(r1).zu_tun);
  const r2 = E.analysieren(kopf + 'Sehr geehrter Herr Muster,\n\nhiermit bestätigen wir Ihren Termin am 18.12.2026 um 11:00 Uhr.\n\nGebühr | Betrag (EUR)\n------------------------------\nUrkunde | 24,00\nGesamtbetrag (bereits beglichen) | 24,00\n\nMit freundlichen Grüßen', heute);
  pruef('bezahlte Tabelle: kein Betrag', !r2.f.betrag, r2.f.betrag && r2.f.betrag.roh);
  const r3 = E.analysieren(kopf + 'Sehr geehrter Herr Muster,\n\nauf Ihren Bauantrag vom 01.08.2026 wird Ihnen die Baugenehmigung erteilt. Über die fällige Verwaltungsgebühr in Höhe von 245,00 EUR ergeht ein gesonderter Kostenbescheid.\n\nMit freundlichen Grüßen', heute);
  pruef('Bauantrag genehmigt', r3.f.antrag && r3.f.antrag.z === 'ja' && r3.typ === 'bewilligung', [r3.typ, r3.f.antrag]);
  pruef('gesonderter Kostenbescheid markiert', r3.f.betrag && r3.f.betrag.separat, r3.f.betrag);
  const tk = E.tokens('entsprechend der Endziffer Ihrer Kindergeldnummer jeweils zu Monatsbeginn. Kundennummer 12345 bitte angeben.');
  pruef('Nummer nur mit Ziffern', tk.filter(t => t.art === 'nummer').map(t => t.roh).join('|') === '12345', tk.map(t => t.roh));
  const ss = E.saetze('Novak, Emil (geb. 19.08.2026) | 08/2026 | 255,00');
  pruef('Tabellenzeile bleibt ein Satz', ss.length === 1, ss.map(s => s.t)); }

// 3f. Befunde des Bauchats (Kleinkram-Testbelege, Texterkennung ohne Leerzeilen, Tabellen in Spalten)
{ const r1 = E.analysieren('Universitätsstadt Tübingen\nStadtkasse\nKassenzeichen 5.0412.778899\nDatum 03.12.2026\nHerrn\nDaniel Kurz\nSchlossbergstr. 20\n72070 Tübingen\nMahnung\nSehr geehrter Herr Kurz,\nfolgende Forderung ist noch nicht beglichen:\nNr.\nForderung\nBetrag\nVerwarnungsgeld vom 12.10.2026\n1\n30,00 €\nMahngebühr\n2\n5,50€\nGesamtforderung\n35,50€\nBitte zahlen Sie bis spätestens 17.12.2026 unter Angabe des Kassenzeichens.\nIBAN DE45 3005 0000 0001 2345 60', heute);
  pruef('Mahnung aus Texterkennung: Gesamtforderung statt Einzelposten', r1.f.betrag && r1.f.betrag.wert === 35.5, r1.f.betrag);
  pruef('Mahnung aus Texterkennung: Briefart Mahnung', r1.typ === 'mahnung', [r1.typ, r1.art.punkte]);
  pruef('„noch nicht beglichen“ heißt offen, nicht „noch nicht zahlen“', r1.f.zahlung && r1.f.zahlung.z === 'ja', r1.f.zahlung);
  pruef('Anrede wird nicht an die Zeile davor gehängt', !/Mahnung Sehr geehrter/.test(r1.text));
  const r2 = E.analysieren('Elektro Brenner GmbH\nRechnung Nr. 2026-1184\nRechnungsdatum: 03.12.2026\nHerrn\nMax Muster\nGartenweg 12\n72074 Tübingen\nSehr geehrter Herr Muster,\nfür die ausgeführten Arbeiten berechnen wir:\nSteckdosen erneuert\n260,00 €\nMaterial\n150,00 €\nNettobetrag\n410,00 €\nzzgl. 19 % MwSt.\n77,90 €\nRechnungsbetrag\n487,90 €\nBitte überweisen Sie den Rechnungsbetrag bis zum 17.12.2026 auf eines unserer Konten.', heute);
  pruef('Rechnung: Rechnungsbetrag statt MwSt.', r2.f.betrag && r2.f.betrag.wert === 487.9, r2.f.betrag); }

// 3g. Runde 4: Hypothetische Beträge, Beitragsbescheid, gerichtlicher Mahnbescheid, „unter Vorlage“ nur bei Terminen
{ const kopf = 'Allgemeine Muster-Krankenkasse\nWeg 1, 99100 Musterstadt\n\nFrau Eva Muster\nWeg 2\n99100 Musterstadt\n\nDatum: 20.10.2026\n\n';
  const r1 = E.analysieren(kopf + 'Sehr geehrte Frau Muster,\n\nauf Grundlage Ihres vorgelegten Einkommensteuerbescheides werden Ihre monatlichen Beiträge zur Krankenversicherung ab dem 01.11.2026 neu festgesetzt.\n\nVersicherungszweig | Monatsbeitrag (EUR)\n------------------------------\nKrankenversicherung | 448,00\nGesamtbeitrag monatlich (fällig am 15. des Folgemonats) | 640,00\n\nSollten sich Ihre Einkünfte verringern, können Sie unter Vorlage eines neuen Bescheides eine Anpassung beantragen.\n\nMit freundlichen Grüßen', heute);
  pruef('Beitragsbescheid, nicht Steuerbescheid', r1.typ === 'beitragsbescheid', [r1.typ, r1.art.punkte]);
  pruef('Beitrag = Gesamtbeitrag', r1.f.betrag && r1.f.betrag.wert === 640, r1.f.betrag);
  pruef('„unter Vorlage“ ohne Termin ist keine Unterlage', !r1.f.unterlagen, r1.f.unterlagen);
  const r2 = E.analysieren(kopf + 'Sehr geehrte Frau Muster,\n\nmit dieser Renteninformation erhalten Sie einen Überblick. Wären Sie heute voll erwerbsgemindert, bekämen Sie eine monatliche Rente von 1.642,80 EUR. Diese Renteninformation ist rechtlich unverbindlich und ersetzt keinen Rentenbescheid.\n\nMit freundlichen Grüßen', heute);
  pruef('Renteninformation = Information', r2.typ === 'information', [r2.typ, r2.art.punkte]);
  pruef('hypothetischer Betrag wird nicht angezeigt', !r2.f.betrag, r2.f.betrag && r2.f.betrag.roh);
  const r3 = E.analysieren('Amtsgericht Musterstadt – Zentrales Mahngericht\nGerichtsstraße 1, 99100 Musterstadt\n\nHerrn Max Muster\nWeg 1\n99100 Musterstadt\n\nAntragsteller: Muster GmbH\nDatum: 23.10.2026\n\nBetreff: Mahnbescheid\n\nZustellung an Herrn Max Muster,\n\nSie werden aufgefordert, innerhalb von zwei Wochen ab Zustellung dieses Bescheides die Beträge zu begleichen oder gegen diesen Mahnbescheid Widerspruch zu erheben.\n\nGesamtforderung | | 897,60\n\nZahlungen leisten Sie bitte NICHT an das Gericht.', heute);
  pruef('Mahnbescheid erkannt', r3.typ === 'mahnbescheid', [r3.typ, r3.art.punkte]);
  pruef('Mahnbescheid: Frist aus „zwei Wochen ab Zustellung“', r3.f.frist && E.dmy(r3.f.frist.d) === '10.11.2026', r3.f.frist && E.dmy(r3.f.frist.d));
  pruef('Mahnbescheid: an die Antragstellerin zahlen', /an Muster GmbH zahlen – nicht an das Gericht/.test(E.ergebnis(r3).zu_tun), E.ergebnis(r3).zu_tun);
  pruef('Hinweis: Frist ab Zustellung', E.ergebnis(r3).hinweise.some(h => /gelben Umschlag/.test(h)));
  const r4 = E.analysieren(kopf + 'Sehr geehrte Frau Muster,\n\nbitte zahlen Sie die offene Rechnung. Andernfalls beantragen wir einen Mahnbescheid.\n\nMit freundlichen Grüßen', heute);
  pruef('Drohung mit Mahnbescheid ist kein Mahnbescheid', r4.typ !== 'mahnbescheid', r4.typ); }

// 3h. Runde 5: vor Ort bezahlt, teilweise genehmigt, Ausschlagungsfrist, Frist „bis zum Einschulungstag“
{ const kopf = 'Landkreis Musterstadt – Amt\nWeg 1, 99100 Musterstadt\n\nHerrn Max Muster\nWeg 2\n99100 Musterstadt\n\nDatum: 13.10.2026\n\n';
  const r1 = E.analysieren(kopf + 'Sehr geehrter Herr Muster,\n\nhiermit wird amtlich bescheinigt, dass Sie belehrt wurden. Für die Bescheinigung wird eine Gebühr in Höhe von 26,00 EUR festgesetzt (bar vor Ort beglichen).\n\nMit freundlichen Grüßen', heute);
  pruef('vor Ort bezahlte Gebühr ist kein Betrag', !r1.f.betrag, r1.f.betrag && r1.f.betrag.roh);
  const r2 = E.analysieren(kopf + 'Sehr geehrter Herr Muster,\n\nauf Ihren Änderungsantrag vom 16.05.2026 wird gemäß § 152 Abs. 1 SGB IX Folgendes festgestellt: Der Grad der Behinderung beträgt 50. Die Voraussetzungen für das beantragte Merkzeichen „G“ liegen derzeit nicht vor.\n\nMit freundlichen Grüßen', heute);
  pruef('Antrag teilweise genehmigt', r2.f.antrag && r2.f.antrag.z === 'teilweise', r2.f.antrag);
  const r3 = E.analysieren('Amtsgericht Musterstadt – Nachlassgericht\nWeg 1, 99100 Musterstadt\n\nFrau Eva Muster\nWeg 2\n99100 Musterstadt\n\nDatum: 13.10.2026\n\nSehr geehrte Frau Muster,\n\ndas Testament wurde eröffnet. Wollen Sie die Erbschaft ausschlagen, muss dies binnen sechs Wochen nach Kenntnis erklärt werden.\n\nMit freundlichen Grüßen', heute);
  pruef('Nachlass erkannt', r3.typ === 'nachlass', r3.typ);
  pruef('Ausschlagungsfrist: 13.10. + 4 Tage + 6 Wochen, Samstag → Montag', r3.f.frist && E.dmy(r3.f.frist.d) === '30.11.2026', r3.f.frist && E.dmy(r3.f.frist.d));
  const r4 = E.analysieren(kopf.replace('13.10.2026', '24.04.2026') + 'Sehr geehrter Herr Muster,\n\ndie Einschulung findet am Samstag, den 12.09.2026 um 09:30 Uhr in der Aula statt. Bitte legen Sie der Schulleitung spätestens bis zum Einschulungstag den Nachweis über den Masernschutz vor.\n\nMit freundlichen Grüßen', heute);
  pruef('Frist „bis zum Einschulungstag“ = Termin', r4.f.frist && E.dmy(r4.f.frist.d) === '12.09.2026', r4.f.frist && E.dmy(r4.f.frist.d)); }

// 4. Vorlagen vollständig: jede Sprache, gleiche Platzhalter
for (const [id, , v] of M.MUSTER) {
  const ph = t => (t.match(/\{\d\??\}/g) || []).map(x => x.replace('?', '')).sort().join();
  for (const l of ['de', 'tr', 'ar', 'uk', 'en']) {
    pruef(id + ' hat ' + l, !!v[l]);
    if (v[l]) pruef(id + ' Platzhalter ' + l, ph(v[l]) === ph(v.de), [ph(v[l]), ph(v.de)]);
  }
}
for (const [k, t] of Object.entries(D.TYPES)) for (const l of ['de', 'tr', 'ar', 'uk', 'en']) pruef('Briefart ' + k + ' hat ' + l, t[l] && t[l].todo.length === t.de.todo.length);
for (const k of ['achtung', 'neg', 'negTodo', 'antrag', 'welche', 'keins', 'mehrFristen', 'ungeprueft']) for (const l of ['de', 'tr', 'ar', 'uk', 'en']) pruef('UI ' + k + ' ' + l, D.UI[l][k] !== undefined);

console.log(`\n${ok} Prüfungen bestanden, ${fehl} fehlgeschlagen. Satzmuster: ${mitMuster} von ${saetze} Sätzen der Beispielbriefe haben eine geprüfte Übersetzung.`);
process.exit(fehl ? 1 : 0);
