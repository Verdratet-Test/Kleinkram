// Regressionstests mit echten Testbriefen aus dem Wettbewerb (Gemini-Briefe, erwartete Werte von Hand geprüft)
const fs = require('fs');
const D = require('./data.js'); Object.assign(global, D);
const M = require('./muster.js'); Object.assign(global, M);
const E = require('./engine.js');
const V = require('./vergleich.js');
const heute = new Date(2026, 11, 13);
const ERWARTET = {
  'runde1/01_finanzamt_einkommensteuerbescheid.txt': { absender: /Finanzamt Musterstadt/, briefdatum: '14.10.2026', briefart: 'steuerbescheid', frist: '16.11.2026', weitere_fristen: ['18.11.2026'], termin: null, betrag: '482,40 EUR', zahlung: 'ja', antrag: null },
  'runde1/02_finanzamt_erinnerung_umsatzsteuer.txt': { absender: /Finanzamt Neuberg/, briefdatum: '03.11.2026', briefart: 'erinnerung_steuer', frist: '27.11.2026', weitere_fristen: ['07.12.2026'], termin: null, betrag: null, zahlung: null, antrag: null },
  'runde1/03_jobcenter_bewilligungsbescheid_buergergeld.txt': { absender: /Jobcenter Landkreis Tannenberg/, briefdatum: '22.09.2026', briefart: 'bewilligung', frist: null, weitere_fristen: ['26.10.2026'], termin: null, betrag: '1.078,00 EUR', zahlung: null, antrag: 'ja' },
  'runde1/04_jobcenter_einladung_meldetermin.txt': { absender: /Jobcenter Stadt Lindenbach/, briefdatum: '19.10.2026', briefart: 'einladung', frist: null, weitere_fristen: ['23.11.2026'], termin: '05.11.2026 10:15', betrag: null, zahlung: null, antrag: null },
  'runde1/05_jobcenter_mitwirkungspflicht.txt': { absender: /Jobcenter Kreis Buchenwald/, briefdatum: '06.11.2026', briefart: 'mitwirkung', frist: '23.11.2026', weitere_fristen: [], termin: null, betrag: null, zahlung: null, antrag: null, unterlagen: 4 },
  'runde1/06_agentur_fuer_arbeit_alg1_bescheid.txt': { absender: /Agentur für Arbeit Musterstadt/, briefdatum: '11.08.2026', briefart: 'bewilligung', frist: null, weitere_fristen: ['15.09.2026'], termin: null, betrag: '1.436,70 EUR', zahlung: null, antrag: 'ja' },
  // Runde 2 (14.12.2026): Ordnungsamt, Ausländerbehörde, Bürgerbüro
  'runde2/07_ordnungsamt_anhoerung_bussgeld.txt': { absender: /Ordnungsamt/, briefdatum: '09.10.2026', briefart: 'anhoerung', frist: '20.10.2026', weitere_fristen: [], termin: null, betrag: null, zahlung: 'nochnicht', antrag: null },
  'runde2/08_ordnungsamt_bussgeldbescheid_parken.txt': { absender: /Landkreis Altenberg/, briefdatum: '28.10.2026', briefart: 'zahlungsaufforderung', frist: null, weitere_fristen: ['16.11.2026'], termin: null, betrag: '68,50 EUR', zahlung: 'ja', antrag: null },
  'runde2/09_auslaenderbehoerde_aufenthaltserlaubnis.txt': { absender: /Ausländerbehörde/, briefdatum: '15.10.2026', briefart: 'bewilligung', frist: null, weitere_fristen: ['19.11.2026'], termin: '27.10.2026 09:30', betrag: null, zahlung: null, antrag: 'ja', unterlagen: 3 },
  'runde2/10_auslaenderbehoerde_fiktionsbescheinigung.txt': { absender: /Landratsamt Wiesental/, briefdatum: '02.11.2026', briefart: 'einladung', frist: null, weitere_fristen: [], termin: '12.11.2026 11:00', betrag: '13,00 EUR', zahlung: null, antrag: null, unterlagen: 3 },
  'runde2/11_buergerbuero_meldebestaetigung.txt': { absender: /Bürgerbüro/, briefdatum: '05.10.2026', briefart: 'information', frist: null, weitere_fristen: [], termin: null, betrag: null, zahlung: null, antrag: null },
  'runde2/12_buergerbuero_abholung_personalausweis.txt': { absender: /Birkenfeld-West/, briefdatum: '27.10.2026', briefart: 'abholung', frist: '01.02.2027', weitere_fristen: [], termin: null, betrag: null, zahlung: null, antrag: null, unterlagen: 2 },
  // Runde 3 (14.12.2026): Standesamt, Bauamt, Grundbesitzabgaben, Kfz-Zulassung, Kfz-Steuer, Kindergeld
  'runde3/13_standesamt_eheschliessung_bestaetigung.txt': { absender: /Standesamt/, briefdatum: '16.10.2026', briefart: 'einladung', frist: null, weitere_fristen: [], termin: '18.12.2026 11:00', betrag: null, zahlung: null, antrag: null, unterlagen: 1 },
  'runde3/14_bauaufsichtsamt_baugenehmigung.txt': { absender: /Bauaufsicht/, briefdatum: '21.10.2026', briefart: 'bewilligung', frist: null, weitere_fristen: ['25.11.2026'], termin: null, betrag: '245,00 EUR', zahlung: null, antrag: 'ja' },
  'runde3/15_gemeinde_grundsteuer_abgabenbescheid.txt': { absender: /Lindenbach/, briefdatum: '12.01.2026', briefart: 'steuerbescheid', frist: null, weitere_fristen: ['16.02.2026'], termin: null, betrag: '867,20 EUR', zahlung: 'ja', antrag: null, lastschrift: true },
  'runde3/16_kfz_zulassungsstelle_versicherungsnachweis.txt': { absender: /Zulassung/, briefdatum: '04.11.2026', briefart: 'aufforderung', frist: '11.11.2026', weitere_fristen: ['08.12.2026'], termin: null, betrag: '35,80 EUR', zahlung: null, antrag: null },
  'runde3/17_hauptzollamt_kfz_steuerbescheid.txt': { absender: /Hauptzollamt/, briefdatum: '07.10.2026', briefart: 'steuerbescheid', frist: null, weitere_fristen: ['11.11.2026'], termin: null, betrag: '124,00 EUR', zahlung: 'ja', antrag: null, lastschrift: true },
  'runde3/18_familienkasse_kindergeldbescheid.txt': { absender: /Familienkasse/, briefdatum: '25.09.2026', briefart: 'bewilligung', frist: null, weitere_fristen: ['29.10.2026'], termin: null, betrag: '255,00 EUR', zahlung: null, antrag: 'ja' },
  // Runde 4 (14.12.2026): Elterngeld, Wohngeld, Renteninformation, Krankenkasse, Rundfunkbeitrag, Mahnbescheid
  'runde4/19_elterngeldstelle_bewilligungsbescheid.txt': { absender: /Elterngeldstelle/, briefdatum: '18.10.2026', briefart: 'bewilligung', frist: null, weitere_fristen: ['23.11.2026'], termin: null, betrag: ['3.302,00 EUR', '1.651,00 EUR'], zahlung: null, antrag: 'ja' },
  'runde4/20_wohngeldbehoerde_bewilligungsbescheid.txt': { absender: /Wohngeldbehörde/, briefdatum: '29.09.2026', briefart: 'bewilligung', frist: null, weitere_fristen: ['03.11.2026'], termin: null, betrag: '284,00 EUR', zahlung: null, antrag: 'ja' },
  'runde4/21_rentenversicherung_renteninformation.txt': { absender: /Rentenversicherung/, briefdatum: '01.10.2026', briefart: 'information', frist: null, weitere_fristen: [], termin: null, betrag: null, zahlung: null, antrag: null },
  'runde4/22_krankenkasse_beitragsbescheid_freiwillig.txt': { absender: /Krankenkasse/, briefdatum: '20.10.2026', briefart: 'beitragsbescheid', frist: null, weitere_fristen: ['24.11.2026'], termin: null, betrag: '640,00 EUR', zahlung: 'ja', antrag: null, unterlagen: 0 },
  'runde4/23_beitragsservice_festsetzungsbescheid.txt': { absender: /Beitragsservice/, briefdatum: '01.11.2026', briefart: ['zahlungsaufforderung', 'mahnung'], frist: '03.12.2026', weitere_fristen: ['07.12.2026'], termin: null, betrag: '118,16 EUR', zahlung: 'ja', antrag: null },
  'runde4/24_amtsgericht_mahnbescheid.txt': { absender: /Mahngericht/, briefdatum: '23.10.2026', briefart: 'mahnbescheid', frist: '10.11.2026', weitere_fristen: ['10.11.2026'], termin: null, betrag: '897,60 EUR', zahlung: 'ja', antrag: null },
  // Runde 5 (14.12.2026): Nachlassgericht, Kita-Beitrag, Gesundheitsamt, Versorgungsamt, Gewerbeamt, Schulamt
  'runde5/25_amtsgericht_nachlassgericht_testament.txt': { absender: /Nachlassgericht/, briefdatum: '13.10.2026', briefart: 'nachlass', frist: '30.11.2026', weitere_fristen: [], termin: null, betrag: ['100,00 EUR', null], zahlung: null, antrag: null },
  'runde5/26_jugendamt_elternbeitragsbescheid_kita.txt': { absender: /Jugend und Familie/, briefdatum: '28.08.2026', briefart: 'beitragsbescheid', frist: null, weitere_fristen: ['01.10.2026'], termin: null, betrag: '292,00 EUR', zahlung: 'ja', antrag: null },
  'runde5/27_gesundheitsamt_belehrung_ifsg.txt': { absender: /Gesundheitsamt/, briefdatum: '12.10.2026', briefart: 'information', frist: null, weitere_fristen: ['16.11.2026'], termin: null, betrag: null, zahlung: null, antrag: null },
  'runde5/28_versorgungsamt_gdb_feststellungsbescheid.txt': { absender: /Soziales und Versorgung/, briefdatum: '08.10.2026', briefart: 'bewilligung', frist: null, weitere_fristen: ['12.11.2026'], termin: null, betrag: null, zahlung: null, antrag: 'teilweise', unterlagen: 1 },
  'runde5/29_gewerbeamt_gewerbeanmeldung_bestaetigung.txt': { absender: /Gewerbeamt/, briefdatum: '30.10.2026', briefart: ['zahlungsaufforderung', 'information'], frist: '20.11.2026', weitere_fristen: ['03.12.2026'], termin: null, betrag: '32,00 EUR', zahlung: 'ja', antrag: null },
  'runde5/30_schulamt_grundschulplatz_bescheid.txt': { absender: /Schule und Bildung/, briefdatum: '24.04.2026', briefart: ['bewilligung', 'information'], frist: '12.09.2026', weitere_fristen: ['28.05.2026'], termin: '12.09.2026 09:30', betrag: null, zahlung: null, antrag: ['ja', null] }
};
const sum = { richtig: 0, 'lücke': 0, fehler: 0, ko: 0 };
let muster = 0, saetze = 0, prosa = 0, prosaM = 0;
for (const [datei, soll] of Object.entries(ERWARTET)) {
  const r = E.analysieren(fs.readFileSync('regression/' + datei, 'utf8'), heute), e = E.ergebnis(r);
  const p = V.bewerten(soll, e);
  if (soll.lastschrift != null) p.push({ name: 'lastschrift', s: e.lastschrift === soll.lastschrift ? 'richtig' : 'fehler', soll: soll.lastschrift, ist: e.lastschrift });
  if (soll.unterlagen != null) p.push({ name: 'unterlagen', s: (r.f.unterlagen || []).length === soll.unterlagen ? 'richtig' : 'fehler', soll: soll.unterlagen, ist: (r.f.unterlagen || []).length });
  p.forEach(x => sum[x.s]++);
  const schlecht = p.filter(x => x.s !== 'richtig');
  if (schlecht.length) console.log('  ' + datei, schlecht.map(x => `${x.s.toUpperCase()} ${x.name}: soll ${JSON.stringify(x.soll)} ist ${JSON.stringify(x.ist)}`).join(' | '));
  r.einfach.filter(s => !s.punkt).forEach(s => { saetze++; if (s.muster) muster++; if (!r.ss[s.i].tabelle) { prosa++; if (s.muster) prosaM++; } });
}
console.log(`Regression (Testbriefe): ${JSON.stringify(sum)} · Satzmuster ${muster}/${saetze} (ohne Tabellenzeilen ${prosaM}/${prosa})`);
process.exitCode = sum.fehler + sum.ko + sum['lücke'] ? 1 : 0;
