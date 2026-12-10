// Eigene Test-Dokumente: Rechnungen mit Fallen (zwei Banken, Factoring, Lastschrift, Firmenkunde …) und Seiten ohne Rechnung
const css=`body{margin:0;width:1240px;height:1754px;font-family:Arial,Helvetica,sans-serif;color:#111;background:#fff;position:relative;font-size:19px}
.h{position:absolute;left:110px;right:110px;top:70px;display:flex;justify-content:space-between;align-items:flex-start}.logo{font-size:40px;font-weight:700}.sub{font-size:16px;color:#444}
.abs{position:absolute;left:110px;top:300px;font-size:12px;color:#333;text-decoration:underline}.adr{position:absolute;left:110px;top:330px;line-height:1.45}
.meta{position:absolute;right:110px;top:300px;text-align:right;line-height:1.5;font-size:17px}.body{position:absolute;left:110px;right:110px;top:560px;line-height:1.5}
h1{font-size:28px;margin:0 0 16px}table{width:100%;border-collapse:collapse;margin:14px 0}td,th{padding:7px 4px;border-bottom:1px solid #999;text-align:left}td:last-child,th:last-child{text-align:right}
.tot td{border:0;font-weight:700}.f{position:absolute;left:110px;right:110px;bottom:60px;font-size:13px;color:#222;border-top:1px solid #777;padding-top:10px;display:flex;gap:30px;justify-content:space-between;line-height:1.45}.f div{flex:1}`;
const page=(h)=>`<!doctype html><meta charset=utf8><style>${css}</style><body>${h}</body>`;
const tab=(rows,net,ust,br,lab='Rechnungsbetrag')=>`<table><tr><th>Pos.</th><th>Leistung</th><th>Betrag</th></tr>${rows.map((r,i)=>`<tr><td>${i+1}</td><td>${r[0]}</td><td>${r[1]} €</td></tr>`).join('')}<tr class=tot><td></td><td>Nettobetrag</td><td>${net} €</td></tr><tr class=tot><td></td><td>zzgl. 19 % MwSt.</td><td>${ust} €</td></tr><tr class=tot><td></td><td>${lab}</td><td>${br} €</td></tr></table>`;
const D=[];
D.push({id:'zwei-banken',exp:{iban:['DE89370400440532013000','DE02120300000000202051'],payee:/^Elektro Brenner GmbH$/,amount:487.9},html:page(`
<div class=h><div><div class=logo>Elektro Brenner GmbH</div><div class=sub>Elektroinstallation · Kundendienst · Photovoltaik</div></div><div class=sub>Tel. 07071 55 12 30<br>info@elektro-brenner.example</div></div>
<div class=abs>Elektro Brenner GmbH · Industriestr. 4 · 72072 Tübingen</div><div class=adr>Herrn<br>Max Muster<br>Gartenweg 12<br>72074 Tübingen</div>
<div class=meta>Rechnung Nr. 2026-1184<br>Rechnungsdatum: 03.12.2026<br>Kundennummer: 40218</div>
<div class=body><h1>Rechnung</h1>Sehr geehrter Herr Muster,<br>für die ausgeführten Arbeiten berechnen wir:${tab([['Steckdosen erneuert (Arbeitszeit 4 Std.)','260,00'],['Material','150,00']],'410,00','77,90','487,90')}Bitte überweisen Sie den Rechnungsbetrag bis zum 17.12.2026 auf eines unserer Konten.</div>
<div class=f><div>Elektro Brenner GmbH<br>Industriestr. 4, 72072 Tübingen<br>Geschäftsführer: Karl Brenner</div><div>Commerzbank AG<br>IBAN DE89 3704 0044 0532 0130 00<br>BIC COBADEFFXXX</div><div>Deutsche Kreditbank AG<br>IBAN DE02 1203 0000 0000 2020 51<br>BIC BYLADEM1001</div></div>`)});
D.push({id:'factoring',exp:{iban:['DE75512108001245126199'],payee:/Rhein Factoring GmbH/,amount:1249.5},html:page(`
<div class=h><div><div class=logo>Schreinerei Holzwurm</div><div class=sub>GmbH & Co. KG · Möbel nach Maß</div></div></div>
<div class=abs>Schreinerei Holzwurm GmbH & Co. KG · Sägewerkstr. 9 · 72250 Freudenstadt</div><div class=adr>Frau<br>Erika Beispiel<br>Am Hang 3<br>72250 Freudenstadt</div>
<div class=meta>Rechnungsnummer: R-88213<br>Datum: 28.11.2026</div>
<div class=body><h1>Rechnung R-88213</h1>${tab([['Einbauschrank Eiche','1.050,00']],'1.050,00','199,50','1.249,50','Gesamtbetrag')}Zahlbar innerhalb von 14 Tagen ohne Abzug.<br><br><b>Wir haben unsere Forderungen abgetreten. Zahlungen mit schuldbefreiender Wirkung sind ausschließlich an die Rhein Factoring GmbH zu leisten: IBAN DE75 5121 0800 1245 1261 99, BIC SOGEDEFFXXX.</b></div>
<div class=f><div>Schreinerei Holzwurm GmbH & Co. KG<br>Sägewerkstr. 9, 72250 Freudenstadt</div><div>Volksbank im Kreis Freudenstadt eG<br>IBAN DE12 5001 0517 0648 4898 90</div><div>Amtsgericht Stuttgart HRA 12345<br>USt-IdNr. DE123456789</div></div>`)});
D.push({id:'lastschrift',exp:{iban:['DE45300500000001234560',''],payee:/^Stadtwerke Neckartal GmbH$/,amount:86.4,lastschrift:true,notIban:['DE44500105175407324931']},html:page(`
<div class=h><div><div class=logo>Stadtwerke Neckartal GmbH</div><div class=sub>Strom · Gas · Wasser</div></div></div>
<div class=abs>Stadtwerke Neckartal GmbH · Postfach 11 20 · 72001 Tübingen</div><div class=adr>Max Muster<br>Gartenweg 12<br>72074 Tübingen</div>
<div class=meta>Vertragskonto 300412998<br>Rechnungsnummer 7700123456<br>Datum 01.12.2026</div>
<div class=body><h1>Ihre Abschlagsrechnung Strom</h1>${tab([['Abschlag Dezember 2026','72,61']],'72,61','13,79','86,40','Zu zahlender Betrag')}Den Betrag von 86,40 € buchen wir am 15.12.2026 von Ihrem Konto DE44 5001 0517 5407 3249 31 ab (SEPA-Lastschriftmandat MNDT-300412998). Sie müssen nichts weiter tun.</div>
<div class=f><div>Stadtwerke Neckartal GmbH<br>Eisenbahnstr. 1, 72072 Tübingen</div><div>Kreissparkasse Tübingen<br>IBAN DE45 3005 0000 0001 2345 60<br>BIC WELADEDDXXX</div><div>Gläubiger-ID DE98ZZZ09999999999</div></div>`)});
D.push({id:'einzelunternehmer',exp:{iban:['DE91100000000123456789'],payee:/J(ü|u)rgen Faber/,amount:952.0},html:page(`
<div class=h><div><div class=logo>Malermeister Jürgen Faber</div><div class=sub>Innenanstrich · Fassaden · Tapezierarbeiten</div></div><div class=sub>Mobil 0170 1234567</div></div>
<div class=abs>Malermeister Jürgen Faber, Lindenallee 8, 72108 Rottenburg</div><div class=adr>Herrn<br>Daniel Kurz<br>Schlossbergstr. 20<br>72070 Tübingen</div>
<div class=meta>Rechnung 47/2026<br>Rottenburg, den 30.11.2026<br>Steuernummer 86/123/45678</div>
<div class=body><h1>Rechnung 47/2026</h1>Leistungszeitraum: 23.11.–27.11.2026${tab([['Wohnzimmer und Flur gestrichen, Lohnkosten','620,00'],['Farbe und Abdeckmaterial','180,00']],'800,00','152,00','952,00','Endbetrag')}Zahlbar bis 14.12.2026 ohne Abzug.</div>
<div class=f><div>Jürgen Faber · Malermeister<br>Lindenallee 8 · 72108 Rottenburg</div><div>Bankverbindung: Deutsche Bundesbank<br>IBAN: DE91 1000 0000 0123 4567 89</div></div>`)});
D.push({id:'firmenkunde',exp:{iban:['DE27100777770209299700'],payee:/^Baustoff Union AG$/,amount:2380.0},html:page(`
<div class=h><div><div class=logo>BAUSTOFF UNION</div><div class=sub>Baustoff Union AG · Ihr Partner am Bau</div></div></div>
<div class=abs>Baustoff Union AG · Hafenstr. 30 · 70329 Stuttgart</div><div class=adr>Firma<br>Kurz Bau GmbH<br>z. Hd. Herrn Kurz<br>Gewerbepark 5<br>72072 Tübingen</div>
<div class=meta>Rechnung 9000457<br>vom 02.12.2026<br>Ihre Bestellung: Kurz Bau GmbH / BV Mühlstraße</div>
<div class=body><h1>Rechnung</h1>Lieferung an Kurz Bau GmbH, Baustelle Mühlstraße 4:${tab([['Zement 25 kg, 80 Sack','1.200,00'],['Bewehrungsstahl','800,00']],'2.000,00','380,00','2.380,00','Rechnungsbetrag brutto')}Zahlungsziel: 30 Tage netto.</div>
<div class=f><div>Baustoff Union AG<br>Vorstand: Dr. Petra Stein<br>Sitz Stuttgart, HRB 700123</div><div>Norddeutsche Landesbank<br>IBAN DE27 1007 7777 0209 2997 00<br>BIC NORSDE51XXX</div></div>`)});
D.push({id:'abrechnungsstelle',exp:{iban:['DE02700202700010108669'],payee:/PVS S(ü|u)dwest GmbH/,amount:143.27},html:page(`
<div class=h><div><div class=logo>PVS Südwest GmbH</div><div class=sub>Privatärztliche Verrechnungsstelle</div></div></div>
<div class=abs>PVS Südwest GmbH · Postfach 10 05 · 68001 Mannheim</div><div class=adr>Herrn<br>Max Muster<br>Gartenweg 12<br>72074 Tübingen</div>
<div class=meta>Rechnungs-Nr. 5567712<br>Rechnungsdatum 24.11.2026</div>
<div class=body><h1>Rechnung für ärztliche Leistungen</h1>Im Auftrag von Dr. med. Anna Weiß, Fachärztin für Allgemeinmedizin, Tübingen, berechnen wir für die Behandlung vom 12.11.2026:<table><tr><th>GOÄ</th><th>Leistung</th><th>Betrag</th></tr><tr><td>1</td><td>Beratung</td><td>10,72 €</td></tr><tr><td>7</td><td>Untersuchung</td><td>21,45 €</td></tr><tr><td>3511</td><td>Labor</td><td>111,10 €</td></tr><tr class=tot><td></td><td>Rechnungsbetrag</td><td>143,27 €</td></tr></table>Bitte überweisen Sie den Betrag innerhalb von 30 Tagen unter Angabe der Rechnungsnummer.</div>
<div class=f><div>PVS Südwest GmbH<br>C 8, 9 · 68159 Mannheim</div><div>HypoVereinsbank<br>IBAN DE02 7002 0270 0010 1086 69<br>BIC HYVEDEMMXXX</div></div>`)});
D.push({id:'drei-banken',exp:{iban:['DE89370400440532013000','DE02120300000000202051','DE02500105170137075030'],payee:/^Autohaus Lindner GmbH$/,amount:612.85},html:page(`
<div class=h><div><div class=logo>Autohaus Lindner GmbH</div><div class=sub>Vertragshändler · Werkstatt · TÜV im Haus</div></div></div>
<div class=abs>Autohaus Lindner GmbH – Reutlinger Str. 77 – 72072 Tübingen</div><div class=adr>Daniel Kurz<br>Schlossbergstr. 20<br>72070 Tübingen</div>
<div class=meta>Rechnung W-2026-00931<br>Datum 05.12.2026<br>Kennzeichen TÜ-DK 204</div>
<div class=body><h1>Werkstattrechnung</h1>${tab([['Inspektion mit Ölwechsel','330,00'],['Bremsbeläge vorn inkl. Einbau','185,00']],'515,00','97,85','612,85','Gesamtsumme')}Zahlbar sofort ohne Abzug.<br><br>Unsere Bankverbindungen:<br>Commerzbank AG · IBAN DE89 3704 0044 0532 0130 00<br>Deutsche Kreditbank AG · IBAN DE02 1203 0000 0000 2020 51<br>ING-DiBa AG · IBAN DE02 5001 0517 0137 0750 30</div>
<div class=f><div>Autohaus Lindner GmbH, Reutlinger Str. 77, 72072 Tübingen</div><div>Geschäftsführer: Hans Lindner · Amtsgericht Stuttgart HRB 381200</div></div>`)});
D.push({id:'kunde-gmbh-absender-ohne',exp:{iban:['DE91100000000123456789'],payee:/Tobias Hahn/,amount:1785.0},html:page(`
<div class=h><div><div class=logo>Ingenieurbüro Tobias Hahn</div><div class=sub>Tragwerksplanung · Bauphysik</div></div></div>
<div class=abs>Ingenieurbüro Tobias Hahn · Wilhelmstr. 3 · 72074 Tübingen</div><div class=adr>Kurz Bau GmbH<br>Gewerbepark 5<br>72072 Tübingen</div>
<div class=meta>Rechnung 2026-031<br>Datum: 01.12.2026</div>
<div class=body><h1>Honorarrechnung</h1>Bauvorhaben: Kurz Bau GmbH, Neubau Mühlstraße${tab([['Statische Berechnung, 15 Std. à 100,00 €','1.500,00']],'1.500,00','285,00','1.785,00','Rechnungsbetrag')}Bitte überweisen Sie den Betrag bis 15.12.2026.</div>
<div class=f><div>Ingenieurbüro Tobias Hahn<br>Dipl.-Ing. Tobias Hahn</div><div>Bank: Deutsche Bundesbank<br>IBAN DE91 1000 0000 0123 4567 89</div><div>USt-IdNr. DE999888777</div></div>`)});
D.push({id:'kein-beleg-brief',exp:{iban:[''],amount:0,empty:true},html:page(`
<div class=h><div><div class=logo>Hausverwaltung Sonnenhof</div></div></div>
<div class=adr>An alle Mieter<br>Gartenweg 12<br>72074 Tübingen</div><div class=meta>Tübingen, 01.12.2026</div>
<div class=body><h1>Ablesung der Heizkostenverteiler</h1>Sehr geehrte Damen und Herren,<br><br>am Donnerstag, den 17.12.2026 werden zwischen 8 und 12 Uhr die Heizkostenverteiler in Ihrer Wohnung abgelesen. Bitte ermöglichen Sie dem Ableser den Zugang zu allen Heizkörpern.<br><br>Mit freundlichen Grüßen<br>Ihre Hausverwaltung</div>`)});
D.push({id:'leer-weiss',exp:{iban:[''],amount:0,empty:true,noPayee:true},html:page('')});
D.push({id:'leer-schatten',exp:{iban:[''],amount:0,empty:true,noPayee:true},html:`<!doctype html><meta charset=utf8><body style="margin:0;width:1240px;height:1754px;background:#5d4a3a"><div style="position:absolute;left:90px;top:120px;width:1040px;height:1500px;background:linear-gradient(120deg,#f4f2ec,#cfcbc0 70%,#a9a59a);transform:rotate(2deg);box-shadow:0 0 40px #000a"></div><canvas id=c width=1240 height=1754 style="position:absolute;inset:0"></canvas><script>const g=c.getContext('2d');let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<60000;i++){g.fillStyle='rgba(0,0,0,'+r()*.12+')';g.fillRect(r()*1240,r()*1754,1.5,1.5)}</script></body>`});
D.push({id:'leer-kariert',exp:{iban:[''],amount:0,empty:true,noPayee:true},html:`<!doctype html><meta charset=utf8><body style="margin:0;width:1240px;height:1754px;background:#fbfbf7;background-image:linear-gradient(#9fb6d8 1px,transparent 1px),linear-gradient(90deg,#9fb6d8 1px,transparent 1px);background-size:40px 40px"><svg width=1240 height=1754><path d="M200 400 C 300 300, 420 520, 560 380 S 800 420, 900 300" stroke="#223" stroke-width=4 fill=none /><circle cx=300 cy=900 r=60 stroke="#223" stroke-width=3 fill=none /></svg></body>`});
D.push({id:'nur-nummern-keine-rechnung',exp:{iban:[''],amount:0,empty:true},html:page(`<div class=body style="top:200px"><h1>Telefonliste Verein</h1>Vorstand: 07071 123456<br>Kassenwart: 0170 9876543<br>Mitgliedsnummern 10023 bis 10088<br>Nächste Sitzung: 14.01.2027 um 19:30 Uhr<br>Raum 2.04, Bürgerhaus</div>`)});

// ---- zweite Runde: andere Aufteilungen, an denen nicht gefeilt wurde ----
D.push({id:'rechnungsempfaenger-zeile',exp:{iban:['DE12500105170648489890'],payee:/^Sanit(ä|a)r Vogel GmbH$/,amount:357.0},html:page(`
<div class=h><div></div><div style="text-align:right"><div class=logo>Sanitär Vogel GmbH</div><div class=sub>Bäder · Heizung · Notdienst<br>Mühlweg 2 · 72116 Mössingen<br>Tel. 07473 9988</div></div></div>
<div class=adr>Kurz Bau GmbH<br>Gewerbepark 5<br>72072 Tübingen</div>
<div class=meta style="top:420px">Rechnungsempfänger: Kurz Bau GmbH<br>Rechnungsnummer: 2026/5521<br>Datum: 04.12.2026</div>
<div class=body><h1>Rechnung 2026/5521</h1>${tab([['Wasserhahn getauscht, Arbeitszeit','210,00'],['Armatur','90,00']],'300,00','57,00','357,00','Zahlbetrag')}Zahlbar binnen 10 Tagen.</div>
<div class=f><div>Sanitär Vogel GmbH · Geschäftsführer Uwe Vogel · HRB 4455 Amtsgericht Stuttgart</div><div>ING · IBAN DE12 5001 0517 0648 4898 90 · BIC INGDDEFFXXX</div></div>`)});
D.push({id:'kontoinhaber-abweichend',exp:{iban:['DE02500105170137075030'],payee:/^Brenner Service UG/,amount:119.0},html:page(`
<div class=h><div><div class=logo>Hausmeisterdienst Brenner</div><div class=sub>Winterdienst · Treppenhausreinigung</div></div></div>
<div class=abs>Hausmeisterdienst Brenner · Talstr. 6 · 72070 Tübingen</div><div class=adr>Frau<br>Erika Beispiel<br>Am Hang 3<br>72070 Tübingen</div>
<div class=meta>Rechnung 311<br>08.12.2026</div>
<div class=body><h1>Rechnung</h1>${tab([['Treppenhausreinigung November','100,00']],'100,00','19,00','119,00','Summe')}Bitte überweisen Sie den Betrag auf folgendes Konto:<br>Kontoinhaber: Brenner Service UG (haftungsbeschränkt)<br>IBAN: DE02 5001 0517 0137 0750 30<br>Verwendungszweck: Rechnung 311</div>`)});
D.push({id:'iban-umbruch',exp:{iban:['DE89370400440532013000'],payee:/Kfz-Technik Roth|Roth/,amount:238.0},html:page(`
<div class=h><div><div class=logo>Kfz-Technik Roth</div><div class=sub>Inh. Stefan Roth</div></div></div>
<div class=abs>Kfz-Technik Roth · Austr. 15 · 72072 Tübingen</div><div class=adr>Daniel Kurz<br>Schlossbergstr. 20<br>72070 Tübingen</div>
<div class=meta>Rechnung 2026-77<br>Datum 09.12.2026</div>
<div class=body><h1>Rechnung</h1>${tab([['Reifenwechsel und Einlagerung','200,00']],'200,00','38,00','238,00','Gesamt brutto')}</div>
<div class=f><div>Kfz-Technik Roth<br>Inh. Stefan Roth</div><div style="max-width:150px">Bankverbindung<br>IBAN DE89 3704 0044<br>0532 0130 00</div><div>Steuernr. 86/200/11111</div></div>`)});
D.push({id:'oesterreich',exp:{iban:['AT611904300234573201'],payee:/^Alpen Sport Handels GmbH$/,amount:249.0},html:page(`
<div class=h><div><div class=logo>ALPEN SPORT</div><div class=sub>Alpen Sport Handels GmbH · Innsbruck</div></div></div>
<div class=abs>Alpen Sport Handels GmbH, Museumstraße 1, 6020 Innsbruck, Österreich</div><div class=adr>Max Muster<br>Gartenweg 12<br>72074 Tübingen<br>Deutschland</div>
<div class=meta>Rechnung AT-2026-88012<br>Rechnungsdatum 02.12.2026</div>
<div class=body><h1>Rechnung</h1><table><tr><th>Pos.</th><th>Artikel</th><th>Betrag</th></tr><tr><td>1</td><td>Skihelm Gr. M</td><td>249,00 €</td></tr><tr class=tot><td></td><td>Gesamtbetrag inkl. 20 % USt.</td><td>249,00 €</td></tr></table>Zahlbar per Überweisung innerhalb von 14 Tagen.</div>
<div class=f><div>Alpen Sport Handels GmbH<br>FN 123456a · UID ATU12345678</div><div>Erste Bank<br>IBAN AT61 1904 3002 3457 3201<br>BIC GIBAATWWXXX</div></div>`)});
D.push({id:'erstattung-eigene-iban',exp:{iban:[''],amount:0,amountAny:true,notIban:['DE44500105175407324931'],payee:/Energie Südwest|^$/},html:page(`
<div class=h><div><div class=logo>Energie Südwest AG</div></div></div>
<div class=abs>Energie Südwest AG · Postfach 1234 · 70001 Stuttgart</div><div class=adr>Max Muster<br>Gartenweg 12<br>72074 Tübingen</div>
<div class=meta>Jahresabrechnung 2026<br>Datum 05.12.2026</div>
<div class=body><h1>Ihre Jahresabrechnung – Guthaben</h1>Aus Ihrer Jahresabrechnung ergibt sich ein Guthaben von 64,12 €.<br><br>Wir erstatten das Guthaben in den nächsten Tagen auf Ihr Konto DE44 5001 0517 5407 3249 31.</div>`)});
D.push({id:'makler-versicherung',exp:{iban:['DE75512108001245126199'],payee:/W(ü|u)rttembergische Versicherung AG/,amount:412.33},html:page(`
<div class=h><div><div class=logo>Finanzkontor Süd GmbH</div><div class=sub>Versicherungsmakler</div></div></div>
<div class=abs>Finanzkontor Süd GmbH · Marktplatz 9 · 72070 Tübingen</div><div class=adr>Herrn<br>Max Muster<br>Gartenweg 12<br>72074 Tübingen</div>
<div class=meta>Beitragsrechnung<br>Datum 01.12.2026<br>Vertrag KFZ-4471209</div>
<div class=body><h1>Beitragsrechnung Kfz-Versicherung 2027</h1>Für Ihren Vertrag bei der Württembergische Versicherung AG ist folgender Jahresbeitrag fällig:<table><tr><th>Vertrag</th><th>Zeitraum</th><th>Betrag</th></tr><tr><td>KFZ-4471209</td><td>01.01.2027 – 31.12.2027</td><td>412,33 €</td></tr><tr class=tot><td></td><td>Zu zahlender Beitrag</td><td>412,33 €</td></tr></table>Bitte überweisen Sie den Beitrag bis 28.12.2026 direkt an die Württembergische Versicherung AG, IBAN DE75 5121 0800 1245 1261 99.</div>
<div class=f><div>Finanzkontor Süd GmbH<br>Marktplatz 9, 72070 Tübingen</div><div>Registernummer D-ABCD-12345-67</div></div>`)});
D.push({id:'inkasso',exp:{iban:['DE27100777770209299700'],payee:/^Nord Inkasso GmbH$/,amount:187.45},html:page(`
<div class=h><div><div class=logo>Nord Inkasso GmbH</div><div class=sub>Forderungsmanagement</div></div></div>
<div class=abs>Nord Inkasso GmbH · Hafenallee 2 · 20457 Hamburg</div><div class=adr>Herrn<br>Daniel Kurz<br>Schlossbergstr. 20<br>72070 Tübingen</div>
<div class=meta>Aktenzeichen 2026-778123<br>Datum 03.12.2026</div>
<div class=body><h1>Letzte Mahnung</h1>Gläubiger: Fitness Park GmbH, Reutlingen<br>Wir zeigen an, dass uns die Fitness Park GmbH mit dem Einzug der Forderung beauftragt hat.<table><tr><th>Nr.</th><th>Position</th><th>Betrag</th></tr><tr><td>1</td><td>Hauptforderung der Fitness Park GmbH</td><td>119,00 €</td></tr><tr><td>2</td><td>Inkassokosten</td><td>68,45 €</td></tr><tr class=tot><td></td><td>Gesamtforderung</td><td>187,45 €</td></tr></table>Zahlen Sie den Gesamtbetrag bis 17.12.2026.</div>
<div class=f><div>Nord Inkasso GmbH<br>Geschäftsführerin: Ute Hansen</div><div>Norddeutsche Landesbank<br>IBAN DE27 1007 7777 0209 2997 00</div></div>`)});
D.push({id:'verein-ev',exp:{iban:['DE12500105170648489890'],payee:/Turnverein T(ü|u)bingen 1846 e\. ?V\./,amount:96.0},html:page(`
<div class=h><div style="margin:0 auto;text-align:center"><div class=logo>Turnverein Tübingen 1846 e.V.</div><div class=sub>Geschäftsstelle · Sportplatzweg 1 · 72072 Tübingen</div></div></div>
<div class=adr style="top:300px">Familie Muster<br>Gartenweg 12<br>72074 Tübingen</div>
<div class=meta>Mitgliedsnummer 1042<br>Tübingen, 07.12.2026</div>
<div class=body><h1>Beitragsrechnung 2027</h1>Jahresbeitrag Familie: 96,00 €<br><br>Bitte überweisen Sie den Beitrag bis 31.01.2027 auf das Vereinskonto:<br>Turnverein Tübingen 1846 e.V.<br>IBAN DE12 5001 0517 0648 4898 90<br>Verwendungszweck: Mitglied 1042, Beitrag 2027</div>`)});

// ---- dritte Runde: neue Fälle, erst gemessen, dann verbessert ----
D.push({id:'inhaber-versalien',r:3,exp:{iban:['DE12500105170648489890'],payee:/Lang Haustechnik|Peter Lang/i,amount:428.4},html:page(`
<div class=h><div style="margin:0 auto;text-align:center"><div class=logo style="letter-spacing:3px">LANG HAUSTECHNIK</div><div class=sub>Inh. Peter Lang · Heizung · Lüftung · Sanitär</div></div></div>
<div class=abs>Lang Haustechnik · Neckarhalde 14 · 72070 Tübingen</div><div class=adr>Eheleute<br>Erika und Max Muster<br>Gartenweg 12<br>72074 Tübingen</div>
<div class=meta>Rechnung Nr. 2026-0412<br>Tübingen, 07.12.2026</div>
<div class=body><h1>Rechnung</h1>${tab([['Heizungswartung, Arbeitszeit 3 Std.','270,00'],['Dichtungssatz','90,00']],'360,00','68,40','428,40','Rechnungsbetrag')}Zahlbar innerhalb von 8 Tagen rein netto.</div>
<div class=f><div>Lang Haustechnik · Inh. Peter Lang · Neckarhalde 14 · 72070 Tübingen · Bankverbindung: Volksbank Tübingen eG · IBAN DE12 5001 0517 0648 4898 90 · BIC INGDDEFFXXX · St.-Nr. 86/111/22222</div></div>`)});
D.push({id:'konzern-lastschrift-verdeckt',r:3,exp:{iban:[''],payee:/Mobilfunk Deutschland GmbH/,amount:39.99,lastschrift:true},html:page(`
<div class=h><div></div><div style="text-align:right"><div class=logo>Mobilfunk Deutschland GmbH</div><div class=sub>Kundenservice · 53171 Bonn</div></div></div>
<div class=adr>Herrn<br>Daniel Kurz<br>Schlossbergstr. 20<br>72070 Tübingen</div>
<div class=meta style="top:420px">Kundennummer 4930 1122 77<br>Rechnungsnummer 90 5544 3321<br>Rechnungsdatum 02.12.2026</div>
<div class=body><h1>Ihre Mobilfunk-Rechnung für Dezember 2026</h1><table><tr><th>Pos.</th><th>Leistung</th><th>Betrag</th></tr><tr><td>1</td><td>Tarif Smart M</td><td>33,61 €</td></tr><tr class=tot><td></td><td>Summe netto</td><td>33,61 €</td></tr><tr class=tot><td></td><td>Umsatzsteuer 19 %</td><td>6,38 €</td></tr><tr class=tot><td></td><td>Zu zahlender Betrag</td><td>39,99 €</td></tr></table>Der Rechnungsbetrag wird am 18.12.2026 von Ihrem Konto IBAN DE44 5001 0517 XXXX XXXX 31 abgebucht.</div>
<div class=f><div>Mobilfunk Deutschland GmbH · Landgrabenweg 151 · 53227 Bonn · Amtsgericht Bonn HRB 5919</div></div>`)});
D.push({id:'zahnarzt-direkt',r:3,exp:{iban:['DE02500105170137075030'],payee:/Sabine Wolf|Dr\..*Wolf/,amount:186.4},html:page(`
<div class=h><div><div class=logo>Dr. med. dent. Sabine Wolf</div><div class=sub>Zahnärztin · Praxis für Zahnheilkunde</div></div><div class=sub>Wilhelmstr. 44<br>72074 Tübingen</div></div>
<div class=abs>Praxis Dr. Wolf, Wilhelmstr. 44, 72074 Tübingen</div><div class=adr>Frau<br>Erika Beispiel<br>Am Hang 3<br>72070 Tübingen</div>
<div class=meta>Rechnungsnummer 2026/1877<br>Datum 01.12.2026</div>
<div class=body><h1>Liquidation</h1>Für die zahnärztliche Behandlung vom 24.11.2026 erlaube ich mir zu berechnen:<table><tr><th>GOZ</th><th>Leistung</th><th>Betrag</th></tr><tr><td>1040</td><td>Professionelle Zahnreinigung</td><td>126,40 €</td></tr><tr><td>0010</td><td>Eingehende Untersuchung</td><td>60,00 €</td></tr><tr class=tot><td></td><td>Gesamtbetrag</td><td>186,40 €</td></tr></table>Zahlbar innerhalb von 30 Tagen.</div>
<div class=f><div>Dr. med. dent. Sabine Wolf<br>Wilhelmstr. 44 · 72074 Tübingen</div><div>Deutsche Apotheker- und Ärztebank eG<br>IBAN DE02 5001 0517 0137 0750 30<br>BIC DAAEDEDDXXX</div></div>`)});
D.push({id:'weg-hausverwaltung',r:3,exp:{iban:['DE75512108001245126199','DE27100777770209299700'],payee:/WEG Gartenweg 12/,amount:540.0},html:page(`
<div class=h><div><div class=logo>Immo Schwarz Hausverwaltung GmbH</div><div class=sub>Verwaltung von Wohnungseigentum</div></div></div>
<div class=abs>Immo Schwarz Hausverwaltung GmbH · Karlstr. 3 · 72072 Tübingen</div><div class=adr>Herrn<br>Max Muster<br>Gartenweg 12<br>72074 Tübingen</div>
<div class=meta>Abrechnung 2026/WE 07<br>Datum 04.12.2026</div>
<div class=body><h1>Sonderumlage Dachsanierung</h1>Die Eigentümerversammlung der WEG Gartenweg 12 hat eine Sonderumlage beschlossen. Ihr Anteil:<table><tr><th>Einheit</th><th>Anteil</th><th>Betrag</th></tr><tr><td>WE 07</td><td>54/1000</td><td>540,00 €</td></tr><tr class=tot><td></td><td>Zu zahlen</td><td>540,00 €</td></tr></table>Bitte überweisen Sie den Betrag bis zum 31.12.2026 auf das Konto der WEG Gartenweg 12:<br>IBAN DE75 5121 0800 1245 1261 99</div>
<div class=f><div>Immo Schwarz Hausverwaltung GmbH<br>Karlstr. 3, 72072 Tübingen</div><div>Geschäftskonto: Norddeutsche Landesbank<br>IBAN DE27 1007 7777 0209 2997 00</div></div>`)});
D.push({id:'englisch',r:3,exp:{iban:['GB29NWBK60161331926819'],payee:/Nordic Tools Ltd/,amount:129.0},html:page(`
<div class=h><div><div class=logo>Nordic Tools Ltd.</div><div class=sub>Quality hand tools since 1952</div></div></div>
<div class=abs>Nordic Tools Ltd. · 12 Harbour Road · Leeds LS1 4AB · United Kingdom</div><div class=adr>Max Muster<br>Gartenweg 12<br>72074 Tübingen<br>Germany</div>
<div class=meta>Invoice No. INV-20261204<br>Invoice date: 04.12.2026<br>Due date: 18.12.2026</div>
<div class=body><h1>Invoice</h1><table><tr><th>Qty</th><th>Description</th><th>Amount</th></tr><tr><td>1</td><td>Ratchet set, 48 pieces</td><td>EUR 114.00</td></tr><tr><td>1</td><td>Shipping</td><td>EUR 15.00</td></tr><tr class=tot><td></td><td>Total due</td><td>EUR 129.00</td></tr></table>Please pay by bank transfer within 14 days.</div>
<div class=f><div>Nordic Tools Ltd.<br>Registered in England No. 01234567</div><div>NatWest Bank<br>IBAN GB29 NWBK 6016 1331 9268 19<br>BIC NWBKGB2L</div></div>`)});
D.push({id:'stadtkasse-mahnung',r:3,exp:{iban:['DE45300500000001234560'],payee:/Stadtkasse|Universit(ä|a)tsstadt T(ü|u)bingen/,amount:35.5},html:page(`
<div class=h><div><div class=logo>Universitätsstadt Tübingen</div><div class=sub>Stadtkasse</div></div></div>
<div class=abs>Universitätsstadt Tübingen · Stadtkasse · Am Markt 1 · 72070 Tübingen</div><div class=adr>Herrn<br>Daniel Kurz<br>Schlossbergstr. 20<br>72070 Tübingen</div>
<div class=meta>Kassenzeichen 5.0412.778899<br>Datum 03.12.2026</div>
<div class=body><h1>Mahnung</h1>Sehr geehrter Herr Kurz,<br>folgende Forderung ist noch nicht beglichen:<table><tr><th>Nr.</th><th>Forderung</th><th>Betrag</th></tr><tr><td>1</td><td>Verwarnungsgeld vom 12.10.2026</td><td>30,00 €</td></tr><tr><td>2</td><td>Mahngebühr</td><td>5,50 €</td></tr><tr class=tot><td></td><td>Gesamtforderung</td><td>35,50 €</td></tr></table>Bitte zahlen Sie bis spätestens 17.12.2026 unter Angabe des Kassenzeichens.</div>
<div class=f><div>Universitätsstadt Tübingen<br>Stadtkasse · Am Markt 1</div><div>Kreissparkasse Tübingen<br>IBAN DE45 3005 0000 0001 2345 60<br>BIC SOLADES1TUB</div></div>`)});
D.push({id:'versandhaus-ruecksendung',r:3,exp:{iban:['DE89370400440532013000'],payee:/Versandhaus Blume GmbH & Co\.? ?KG/,amount:74.9},html:page(`
<div class=h><div><div class=logo>Versandhaus Blume</div><div class=sub>GmbH & Co. KG</div></div><div class=sub>Kundenservice 0800 123 456<br>www.blume.example</div></div>
<div class=abs>Bei Unzustellbarkeit zurück an: Versandhaus Blume GmbH & Co. KG · Postfach 30 01 · 20095 Hamburg</div><div class=adr>Frau<br>Erika Beispiel<br>Am Hang 3<br>72070 Tübingen</div>
<div class=meta>Rechnung 7788990<br>Bestellnummer B-554433<br>Datum 05.12.2026</div>
<div class=body><h1>Rechnung</h1>Lieferadresse: Erika Beispiel, Am Hang 3, 72070 Tübingen<table><tr><th>Art.</th><th>Bezeichnung</th><th>Betrag</th></tr><tr><td>1</td><td>Winterjacke Gr. 40</td><td>69,95 €</td></tr><tr><td>2</td><td>Versandkosten</td><td>4,95 €</td></tr><tr class=tot><td></td><td>Rechnungsbetrag inkl. MwSt.</td><td>74,90 €</td></tr></table>Bitte überweisen Sie den Rechnungsbetrag innerhalb von 14 Tagen.</div>
<div class=f><div>Versandhaus Blume GmbH & Co. KG<br>Sitz Hamburg · HRA 99887</div><div>Commerzbank AG<br>IBAN DE89 3704 0044 0532 0130 00</div></div>`)});
D.push({id:'privatperson',r:3,exp:{iban:['DE91100000000123456789'],payee:/Peter Schmitt/,amount:250.0},html:page(`
<div class=adr style="top:120px">Peter Schmitt<br>Hauptstr. 5<br>72070 Tübingen</div>
<div class=adr style="top:330px">Max Muster<br>Gartenweg 12<br>72074 Tübingen</div>
<div class=meta>Tübingen, 06.12.2026</div>
<div class=body><h1>Rechnung</h1>Hallo Max,<br><br>für das gebrauchte Fahrrad (Trekkingrad, 28 Zoll) berechne ich dir wie besprochen 250,00 €.<br><br>Bitte überweise den Betrag auf mein Konto:<br>Kontoinhaber: Peter Schmitt<br>IBAN: DE91 1000 0000 0123 4567 89<br><br>Viele Grüße<br>Peter</div>`)});
D.push({id:'kein-beleg-speisekarte',r:3,exp:{iban:[''],amount:0,amountAny:true,empty:true,noPayee:true},html:page(`<div class=body style="top:160px"><h1>Mittagstisch diese Woche</h1>Montag: Linsen mit Spätzle 9,80 €<br>Dienstag: Maultaschen in der Brühe 8,50 €<br>Mittwoch: Schnitzel mit Kartoffelsalat 12,90 €<br>Donnerstag: Gemüsecurry 9,20 €<br>Freitag: Fischfilet mit Reis 11,50 €<br><br>Alle Preise inkl. Mehrwertsteuer. Reservierung unter 07071 445566.</div>`)});

// ---- vierte Runde: nur gemessen (nach den Verbesserungen aus Runde 3) ----
D.push({id:'vier-spalten-fuss',r:4,exp:{iban:['DE74641500200000123456'],payee:/^Gartenbau Sommer GmbH$/,amount:1094.8},html:page(`
<div class=h><div></div><div style="text-align:right"><div class=logo>Gartenbau Sommer GmbH</div><div class=sub>Gartengestaltung · Baumpflege · Pflasterarbeiten</div></div></div>
<div class=abs>Gartenbau Sommer GmbH | Im Grund 7 | 72127 Kusterdingen</div><div class=adr>Herrn und Frau<br>Max und Erika Muster<br>Gartenweg 12<br>72074 Tübingen</div>
<div class=meta>Rechnungs-Nr.: 26-0388<br>Rechnungsdatum: 08.12.2026<br>Leistungsdatum: 01.12.2026</div>
<div class=body><h1>Rechnung 26-0388</h1>${tab([['Heckenschnitt, 8 Std. Arbeitslohn','520,00'],['Entsorgung Grünschnitt','150,00'],['Anfahrt','250,00']],'920,00','174,80','1.094,80','Rechnungsbetrag')}Zahlungsziel: 14 Tage ohne Abzug. Im Rechnungsbetrag sind 770,00 € Lohn- und Fahrtkosten enthalten (§ 35a EStG).</div>
<div class=f><div>Gartenbau Sommer GmbH<br>Im Grund 7<br>72127 Kusterdingen</div><div>Tel. 07071 778899<br>info@sommer-garten.example</div><div>Kreissparkasse Tübingen<br>IBAN DE74 6415 0020 0000 1234 56<br>BIC SOLADES1TUB</div><div>Amtsgericht Stuttgart<br>HRB 765432<br>GF: Jens Sommer</div></div>`)});
D.push({id:'kanzlei-partg',r:4,exp:{iban:['DE89370400440532013000'],payee:/Keller & Partner/,amount:452.2},html:page(`
<div class=h><div><div class=logo>Keller & Partner</div><div class=sub>Steuerberater PartG mbB</div></div><div class=sub>Uhlandstr. 2 · 72072 Tübingen<br>Telefon 07071 20 30 40</div></div>
<div class=abs>Keller & Partner Steuerberater PartG mbB · Uhlandstr. 2 · 72072 Tübingen</div><div class=adr>Herrn<br>Daniel Kurz<br>Schlossbergstr. 20<br>72070 Tübingen</div>
<div class=meta>Rechnung Nr. 2026/3311<br>Datum: 09.12.2026<br>Mandant 10455</div>
<div class=body><h1>Honorarrechnung</h1>Für unsere Tätigkeit berechnen wir nach der StBVV:<table><tr><th>Nr.</th><th>Tätigkeit</th><th>Betrag</th></tr><tr><td>1</td><td>Einkommensteuererklärung 2025</td><td>360,00 €</td></tr><tr><td>2</td><td>Auslagenpauschale</td><td>20,00 €</td></tr><tr class=tot><td></td><td>Zwischensumme netto</td><td>380,00 €</td></tr><tr class=tot><td></td><td>Umsatzsteuer 19 %</td><td>72,20 €</td></tr><tr class=tot><td></td><td>Rechnungsendbetrag</td><td>452,20 €</td></tr></table>Bitte überweisen Sie den Rechnungsendbetrag innerhalb von 10 Tagen auf unser Konto bei der Commerzbank AG, IBAN DE89 3704 0044 0532 0130 00.</div>
<div class=f><div>Keller & Partner Steuerberater PartG mbB · Sitz Tübingen · Partnerschaftsregister Stuttgart PR 720011</div></div>`)});
D.push({id:'schornsteinfeger',r:4,exp:{iban:['DE02600501010002233445'],payee:/Markus Ru(ß|ss|B)/,amount:83.3},html:page(`
<div class=h><div><div class=logo>Markus Ruß</div><div class=sub>Bevollmächtigter Bezirksschornsteinfeger · Energieberater (HWK)</div></div></div>
<div class=abs>Markus Ruß, Kaminweg 1, 72076 Tübingen</div><div class=adr>Herrn<br>Max Muster<br>Gartenweg 12<br>72074 Tübingen</div>
<div class=meta>Rechnung 2026-5512<br>Tübingen, den 02.12.2026<br>Liegenschaft: Gartenweg 12</div>
<div class=body><h1>Rechnung</h1>Für die am 30.11.2026 ausgeführten Schornsteinfegerarbeiten berechne ich:${tab([['Kehr- und Überprüfungsarbeiten','52,00'],['Abgaswegeüberprüfung','18,00']],'70,00','13,30','83,30','Rechnungsbetrag')}Der Betrag ist sofort fällig.</div>
<div class=f><div>Markus Ruß · Kaminweg 1 · 72076 Tübingen · Steuernummer 86/345/67890</div><div>Landesbank Baden-Württemberg · IBAN DE02 6005 0101 0002 2334 45</div></div>`)});
D.push({id:'shop-bezahlt-paypal',r:4,exp:{iban:['DE02120300000000202051',''],payee:/^B(ü|u)cherwelt24 GmbH$/,amount:47.8,amountAny:false},html:page(`
<div class=h><div><div class=logo>Bücherwelt24 GmbH</div><div class=sub>Ihr Online-Buchhändler</div></div></div>
<div class=abs>Bücherwelt24 GmbH · Medienallee 8 · 04109 Leipzig</div><div class=adr>Frau<br>Erika Beispiel<br>Am Hang 3<br>72070 Tübingen</div>
<div class=meta>Rechnung RE-2026-887766<br>Bestellung vom 06.12.2026<br>Kundennr. 554433</div>
<div class=body><h1>Rechnung</h1><table><tr><th>Menge</th><th>Artikel</th><th>Betrag</th></tr><tr><td>1</td><td>Gartenbuch „Stauden“</td><td>24,90 €</td></tr><tr><td>1</td><td>Kalender 2027</td><td>19,95 €</td></tr><tr><td>1</td><td>Versand</td><td>2,95 €</td></tr><tr class=tot><td></td><td>Gesamtbetrag inkl. MwSt.</td><td>47,80 €</td></tr></table><b>Bezahlt per PayPal am 06.12.2026.</b> Bitte nicht überweisen.</div>
<div class=f><div>Bücherwelt24 GmbH<br>Medienallee 8, 04109 Leipzig</div><div>Deutsche Kreditbank AG<br>IBAN DE02 1203 0000 0000 2020 51</div><div>Amtsgericht Leipzig HRB 24680</div></div>`)});
D.push({id:'zoll-bescheid',r:4,exp:{iban:['DE81590000000059001020'],payee:/Bundeskasse Trier/,amount:142.0},html:page(`
<div class=h><div><div class=logo>Hauptzollamt Stuttgart</div><div class=sub>Kraftfahrzeugsteuer</div></div></div>
<div class=abs>Hauptzollamt Stuttgart · Postfach 10 12 · 70010 Stuttgart</div><div class=adr>Herrn<br>Daniel Kurz<br>Schlossbergstr. 20<br>72070 Tübingen</div>
<div class=meta>Kraftfahrzeugsteuernummer K123.4567.8901<br>Datum: 30.11.2026<br>Kennzeichen TÜ-DK 204</div>
<div class=body><h1>Bescheid über Kraftfahrzeugsteuer</h1>Die Steuer wird für die Zeit ab 01.01.2027 festgesetzt auf jährlich 142,00 €.<br><br><b>Zu zahlen: 142,00 €</b><br>Fällig am 15.01.2027<br><br>Zahlungsempfänger: Bundeskasse Trier<br>IBAN: DE81 5900 0000 0059 0010 20<br>BIC: MARKDEF1590<br>Verwendungszweck: K123.4567.8901</div>
<div class=f><div>Hauptzollamt Stuttgart · Hackstraße 85 · 70190 Stuttgart</div></div>`)});
D.push({id:'kein-beleg-lieferschein',r:4,exp:{iban:[''],amount:0,empty:true,noPayee:true},html:page(`
<div class=h><div><div class=logo>Baustoff Union AG</div><div class=sub>Ihr Partner am Bau</div></div></div>
<div class=abs>Baustoff Union AG · Hafenstr. 30 · 70329 Stuttgart</div><div class=adr>Firma<br>Kurz Bau GmbH<br>Gewerbepark 5<br>72072 Tübingen</div>
<div class=meta>Lieferschein 4500123<br>Lieferdatum 08.12.2026</div>
<div class=body><h1>Lieferschein</h1><table><tr><th>Pos.</th><th>Artikel</th><th>Menge</th></tr><tr><td>1</td><td>Zement 25 kg</td><td>80 Sack</td></tr><tr><td>2</td><td>Bewehrungsstahl 12 mm</td><td>40 Stangen</td></tr></table>Ware erhalten: ____________________</div>`)});

/* ---------- Runde 5: neue Belege, Soll steht fest, bevor sie das erste Mal gelesen werden (Empfänger muss GENAU stimmen) ---------- */
D.push({id:'r5-logo-bild',r:5,exp:{iban:['DE29641500200004711008','DE10641901100081234005'],payee:/^Schreinerei Bauer GmbH$/,amount:1368.5},html:page(`
<div style="position:absolute;left:110px;top:60px;width:150px;height:150px;background:#7a4b2a;border-radius:16px"></div><div style="position:absolute;left:150px;top:100px;width:70px;height:70px;border-radius:50%;background:#e9d8b8"></div>
<div style="position:absolute;right:110px;top:70px;text-align:right;font-size:15px;line-height:1.5;color:#333">Telefon 07073 91 82 0<br>werkstatt@schreinerei-bauer.example<br>www.schreinerei-bauer.example</div>
<div class=abs>Schreinerei Bauer GmbH, Wiesenstr. 21, 72119 Ammerbuch</div><div class=adr>Frau<br>Erika Muster<br>Gartenweg 12<br>72074 Tübingen</div>
<div class=meta>Rechnung Nr. R-2026-311<br>Datum: 04.12.2026<br>Kundennr.: 10077</div>
<div class=body><h1>Rechnung</h1>${tab([['Einbauschrank nach Maß, Eiche furniert','950,00'],['Montage vor Ort, 4 Std.','200,00']],'1.150,00','218,50','1.368,50')}Zahlbar innerhalb von 14 Tagen ohne Abzug. Vielen Dank für Ihren Auftrag.</div>
<div class=f><div>Schreinerei Bauer GmbH<br>Wiesenstr. 21<br>72119 Ammerbuch</div><div>Geschäftsführer: Thomas Bauer<br>Amtsgericht Stuttgart HRB 712345<br>USt-IdNr. DE812345678</div><div>Kreissparkasse Tübingen<br>IBAN DE29 6415 0020 0004 7110 08<br>Volksbank Ammerbuch eG<br>IBAN DE10 6419 0110 0081 2340 05</div></div>`)});
D.push({id:'r5-telekom',r:5,exp:{iban:[''],lastschrift:true,payee:/^NetzEins Deutschland GmbH$/,amount:44.95},html:page(`
<div style="position:absolute;right:110px;top:60px;text-align:right"><div style="font-size:54px;font-weight:800;color:#c2006b;letter-spacing:-1px">NetzEins</div><div style="font-size:14px;color:#555">Mobilfunk · Internet · Festnetz</div></div>
<div class=abs>NetzEins Deutschland GmbH · Postfach 12 34 · 53171 Bonn</div><div class=adr>Herrn<br>Max Muster<br>Gartenweg 12<br>72074 Tübingen</div>
<div class=meta style="top:330px">Kundennummer 4 711 008 15<br>Rechnungsnummer 902 118 447 3<br>Rechnungsdatum 08.12.2026</div>
<div class=body><h1>Ihre Rechnung für Dezember 2026</h1><table><tr><th>Leistung</th><th>Betrag</th></tr><tr><td>Tarif AllNet M, 01.12.–31.12.2026</td><td>33,57 €</td></tr><tr><td>Geräte-Rate 14 von 24</td><td>4,20 €</td></tr><tr class=tot><td>Summe netto</td><td>37,77 €</td></tr><tr class=tot><td>Umsatzsteuer 19 %</td><td>7,18 €</td></tr><tr class=tot><td>Rechnungsbetrag</td><td>44,95 €</td></tr></table>
Der Rechnungsbetrag wird am 18.12.2026 von Ihrem Konto DE** **** **** **** **40 98 abgebucht. Sie müssen nichts weiter tun.</div>
<div class=f><div>NetzEins Deutschland GmbH · Sitz der Gesellschaft: Bonn · Amtsgericht Bonn HRB 5555 · Geschäftsführung: Carla Dietrich, Jens Albers · USt-IdNr. DE123456789 · Gläubiger-ID DE98ZZZ00000012345</div></div>`)});
D.push({id:'r5-praxis',r:5,exp:{iban:['DE32300606010002468135'],payee:/^Dres\. Vogel & Reiter GbR$/,amount:96.53},html:page(`
<div style="position:absolute;left:110px;right:110px;top:70px;text-align:center"><div style="font-family:Georgia,serif;font-size:30px">Dr. med. Anna Vogel &amp; Dr. med. Jonas Reiter</div><div style="font-size:16px;color:#444;margin-top:6px">Fachärzte für Innere Medizin · Gemeinschaftspraxis</div></div>
<div class=abs>Praxis Dres. Vogel &amp; Reiter · Marktplatz 3 · 72070 Tübingen</div><div class=adr>Herrn<br>Max Muster<br>Gartenweg 12<br>72074 Tübingen</div>
<div class=meta>Liquidation Nr. 26-04418<br>Tübingen, 02.12.2026<br>Behandlung vom 24.11.2026</div>
<div class=body><h1>Liquidation</h1>Für meine ärztlichen Bemühungen erlaube ich mir, gemäß der Gebührenordnung für Ärzte (GOÄ) zu berechnen:<table><tr><th>Ziffer</th><th>Leistung</th><th>Faktor</th><th>Betrag</th></tr><tr><td>1</td><td>Beratung</td><td>2,3</td><td>10,72 €</td></tr><tr><td>7</td><td>Vollständige körperliche Untersuchung</td><td>2,3</td><td>21,45 €</td></tr><tr><td>651</td><td>EKG in Ruhe</td><td>1,8</td><td>26,54 €</td></tr><tr><td>3550</td><td>Blutbild</td><td>1,15</td><td>4,02 €</td></tr><tr><td>410</td><td>Ultraschall eines Organs</td><td>2,3</td><td>33,80 €</td></tr><tr class=tot><td></td><td>Gesamtbetrag</td><td></td><td>96,53 €</td></tr></table>Bitte überweisen Sie den Betrag innerhalb von 30 Tagen auf das unten genannte Konto. Heilbehandlungen sind nach § 4 Nr. 14 UStG umsatzsteuerfrei.</div>
<div class=f><div>Bankverbindung: Deutsche Apotheker- und Ärztebank · IBAN DE32 3006 0601 0002 4681 35 · BIC DAAEDEDDXXX · Kontoinhaber: Dres. Vogel &amp; Reiter GbR</div></div>`)});
D.push({id:'r5-kunden-iban',r:5,exp:{iban:['DE96600501010001188227'],notIban:['DE04600501017400112233'],payee:/^Neckar Energie GmbH$/,amount:212.4},html:page(`
<div class=h><div><div class=logo style="color:#0a5c8a">Neckar Energie</div><div class=sub>Strom · Gas · Wärme</div></div><div class=sub style="text-align:right">Kundenservice 07071 400 500<br>service@neckar-energie.example</div></div>
<div class=abs>Neckar Energie GmbH · Eisenbahnstr. 6 · 72072 Tübingen</div><div class=adr>Frau<br>Erika Muster<br>Gartenweg 12<br>72074 Tübingen</div>
<div class=meta>Schlussrechnung 55-2026-00812<br>Datum 05.12.2026<br>Vertragskonto 300 441 207</div>
<div class=body><h1>Schlussrechnung Strom</h1><table><tr><th>Position</th><th>Betrag</th></tr><tr><td>Verbrauch 01.01.–30.11.2026: 2.840 kWh</td><td>1.022,40 €</td></tr><tr><td>Grundpreis 11 Monate</td><td>132,00 €</td></tr><tr><td>abzüglich gezahlter Abschläge</td><td>-942,00 €</td></tr><tr class=tot><td>Noch zu zahlen</td><td>212,40 €</td></tr></table>
<div style="border:1px solid #888;padding:10px 14px;margin:14px 0;font-size:16px">Ihre bei uns hinterlegte Bankverbindung für Erstattungen:<br>Erika Muster · IBAN DE04 6005 0101 7400 1122 33</div>
Da uns kein Lastschriftmandat vorliegt, überweisen Sie bitte den Betrag von 212,40 € bis zum 28.12.2026 auf unser Konto bei der Landesbank Baden-Württemberg, IBAN DE96 6005 0101 0001 1882 27. Bitte geben Sie das Vertragskonto an.</div>
<div class=f><div>Neckar Energie GmbH · Sitz Tübingen · Amtsgericht Stuttgart HRB 380011 · Geschäftsführer: Dr. Ralf Simon</div></div>`)});
D.push({id:'r5-finanzamt',r:5,exp:{iban:['DE40640000000064001507','DE92600501010001054633'],payee:/^Finanzamt Tübingen$/,amount:312},html:page(`
<div style="position:absolute;left:110px;top:70px;font-size:30px;font-weight:700">Finanzamt Tübingen</div>
<div style="position:absolute;right:110px;top:70px;text-align:right;font-size:15px;line-height:1.5">Steinlachallee 6–8<br>72072 Tübingen<br>Telefon 07071 757-0<br>Zimmer 214, Frau Sommer</div>
<div class=abs>Finanzamt Tübingen · Postfach 15 20 · 72005 Tübingen</div><div class=adr>Herrn und Frau<br>Max und Erika Muster<br>Gartenweg 12<br>72074 Tübingen</div>
<div class=meta style="top:330px">Steuernummer 86/123/45678<br>Datum 07.12.2026</div>
<div class=body><h1>Bescheid für 2025 über Einkommensteuer</h1>Festgesetzt werden:<table><tr><th>Steuerart</th><th>festgesetzt</th><th>bereits getilgt</th><th>Rest</th></tr><tr><td>Einkommensteuer</td><td>6.412,00 €</td><td>6.118,00 €</td><td>294,00 €</td></tr><tr><td>Solidaritätszuschlag</td><td>0,00 €</td><td>0,00 €</td><td>0,00 €</td></tr><tr><td>Kirchensteuer ev.</td><td>18,00 €</td><td>0,00 €</td><td>18,00 €</td></tr></table><b>Bitte zahlen Sie spätestens am 11.01.2027: 312,00 €</b><br><br>Bei Zahlung bitte die Steuernummer angeben. Dieser Bescheid ist nach § 164 AO vorläufig. Rechtsbehelfsbelehrung: Gegen diesen Bescheid ist der Einspruch gegeben.</div>
<div class=f><div>Konten der Finanzkasse:<br>Deutsche Bundesbank Filiale Reutlingen · IBAN DE40 6400 0000 0064 0015 07 · BIC MARKDEF1640<br>Landesbank Baden-Württemberg · IBAN DE92 6005 0101 0001 0546 33 · BIC SOLADEST600</div></div>`)});
D.push({id:'r5-skonto',r:5,exp:{iban:['DE10640901000330044002'],payee:/^Holzland Becker KG$/,amount:1190},html:page(`
<div class=h><div><div class=logo>Holzland Becker KG</div><div class=sub>Holz · Platten · Türen · Böden</div></div><div class=sub style="text-align:right">Gewerbestr. 18 · 72108 Rottenburg<br>Tel. 07472 98 76 0</div></div>
<div class=abs>Holzland Becker KG · Gewerbestr. 18 · 72108 Rottenburg</div><div class=adr>Herrn<br>Max Muster<br>Gartenweg 12<br>72074 Tübingen</div>
<div class=meta>Rechnung 2026/8841<br>Rechnungsdatum 10.12.2026<br>Lieferschein 2026/5530</div>
<div class=body><h1>Rechnung</h1>${tab([['Eiche Landhausdiele 14 mm, 24 m²','880,00'],['Sockelleisten Eiche, 30 lfm','120,00']],'1.000,00','190,00','1.190,00')}Zahlbar bis 20.12.2026 abzüglich 2 % Skonto (23,80 €) = 1.166,20 €, bis 09.01.2027 ohne Abzug.</div>
<div class=f><div>Holzland Becker KG · Komplementär: Rainer Becker · Amtsgericht Stuttgart HRA 220134</div><div>Volksbank Herrenberg-Rottenburg · IBAN DE10 6409 0100 0330 0440 02 · BIC GENODES1VBH</div></div>`)});
D.push({id:'r5-gbr',r:5,exp:{iban:['DE28641901100055667003'],payee:/^Müller & Sohn GbR$/,amount:654.5},html:page(`
<div style="position:absolute;left:110px;top:60px"><div style="font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:46px">Müller &amp; Sohn GbR</div><div style="font-size:16px;color:#3a6b2a;margin-top:4px">Garten- und Landschaftsbau seit 1998</div></div>
<div class=abs>Müller &amp; Sohn GbR | Talstraße 9 | 72127 Kusterdingen</div><div class=adr>Familie<br>Muster<br>Gartenweg 12<br>72074 Tübingen</div>
<div class=meta>Rechnung Nr. 112/26<br>Kusterdingen, 01.12.2026<br>Leistungszeitraum: November 2026</div>
<div class=body><h1>Rechnung</h1>${tab([['Heckenschnitt Thuja, 18 m, inkl. Entsorgung','420,00'],['Rasen vertikutieren und nachsäen, 90 m²','130,00']],'550,00','104,50','654,50')}Der Rechnungsbetrag ist sofort fällig. Im Betrag sind 480,00 € Arbeitskosten enthalten (§ 35a EStG).</div>
<div class=f><div>Gesellschafter: Hans Müller, Fritz Müller · Steuernummer 86/456/78901</div><div>Bank: VR Bank Tübingen eG · IBAN DE28 6419 0110 0055 6670 03 · BIC GENODES1STW</div></div>`)});
D.push({id:'r5-kontoauszug',r:5,exp:{iban:[''],amount:0,empty:true,noPayee:true},html:page(`
<div style="position:absolute;left:110px;top:70px;font-size:34px;font-weight:700;color:#d40000">Kreissparkasse Tübingen</div>
<div class=adr style="top:200px">Herrn<br>Max Muster<br>Gartenweg 12<br>72074 Tübingen</div>
<div class=meta style="top:200px">Kontoauszug Nr. 11/2026<br>Blatt 1 von 1<br>erstellt am 30.11.2026</div>
<div class=body style="top:400px"><h1>Kontoauszug</h1>Kontoinhaber: Max Muster<br>IBAN: DE96 6415 0020 0001 2340 98 · BIC: SOLADES1TUB<table><tr><th>Buchungstag</th><th>Verwendungszweck</th><th>Betrag</th></tr><tr><td>03.11.</td><td>Stadtwerke Tübingen GmbH, Abschlag Strom</td><td>-86,40 €</td></tr><tr><td>05.11.</td><td>Miete Gartenweg 12</td><td>-780,00 €</td></tr><tr><td>14.11.</td><td>Kartenzahlung REWE Markt</td><td>-23,47 €</td></tr><tr><td>27.11.</td><td>Gehalt November</td><td>2.850,00 €</td></tr><tr class=tot><td></td><td>Alter Kontostand</td><td>412,18 €</td></tr><tr class=tot><td></td><td>Neuer Kontostand</td><td>2.372,31 €</td></tr></table>Bitte prüfen Sie den Kontoauszug. Einwendungen sind innerhalb von sechs Wochen zu erheben.</div>
<div class=f><div>Kreissparkasse Tübingen · Anstalt des öffentlichen Rechts · Mühlbachäckerstr. 2 · 72072 Tübingen</div></div>`)});
D.push({id:'r5-durchscheinend',r:5,exp:{iban:[''],amount:0,empty:true,noPayee:true},html:page(`
<div style="position:absolute;left:110px;right:110px;top:300px;transform:scaleX(-1);color:#eeeeee;font-size:19px;line-height:1.5">Rechnung Nr. 2026-1184<br>Für unsere Leistungen berechnen wir Ihnen 487,90 €.<br>Bitte überweisen Sie den Betrag bis zum 17.12.2026.<br>IBAN DE89 3704 0044 0532 0130 00</div>`)});
D.push({id:'r5-kassenbon',r:5,exp:{iban:[''],payee:/^REWE Markt GmbH$/,amount:23.47},html:page(`
<div style="position:absolute;left:410px;top:120px;width:420px;font-family:'Courier New',monospace;font-size:20px;line-height:1.35;text-align:center">
<div style="font-size:26px;font-weight:700">REWE Markt GmbH</div>Europaplatz 2<br>72072 Tübingen<br>UID Nr.: DE812706034<br><br>
<div style="text-align:left">Vollmilch 3,5 %<span style="float:right">1,19 B</span><br>Butter 250 g<span style="float:right">2,29 B</span><br>Vollkornbrot<span style="float:right">2,49 B</span><br>Katzenfutter 12er<span style="float:right">8,99 B</span><br>Kaffee 500 g<span style="float:right">6,49 B</span><br>Spülmittel<span style="float:right">2,02 A</span><br>--------------------------------<br><b>SUMME EUR<span style="float:right">23,47</span></b><br>Geg. EC-Cash EUR<span style="float:right">23,47</span><br><br>Steuer %  Netto  Steuer  Brutto<br>A= 19,0%  1,70  0,32  2,02<br>B= 7,0%  20,05  1,40  21,45<br><br></div>10.12.2026 17:42 Bon-Nr.: 4471<br>Markt: 0815 Kasse: 3 Bed.: 121212<br>Vielen Dank für Ihren Einkauf!</div>`)});
D.push({id:'r5-tisch',r:5,exp:{iban:[''],amount:0,empty:true,noPayee:true},html:page(`
<div style="position:absolute;inset:0;background:repeating-linear-gradient(92deg,#6b4a2e 0 14px,#74512f 14px 31px,#5f4126 31px 52px,#7a5633 52px 60px)"></div>`)});
module.exports=D;
