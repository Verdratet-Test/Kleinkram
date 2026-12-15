/* Kleinkram · Startseite zum Selbst-Einrichten (wie ein Handy-Startbildschirm):
   App-Symbole und Widgets, Anpassen-Modus, feste Dringend-Zeile, Leiste links (schmal, breit oder weg).
   Die Liste FN (alle Funktionen) nutzen auch der Katalog „Alle Funktionen“ (32) und die Einführung (33). */
"use strict";

/* ---------- Symbole: Strich-Zeichnungen im 24er-Raster, eine Familie für die ganze App ---------- */
const IC={
 dash:'<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8 8.5h3v3H8zM14 8.5h2M14 11.5h2M8 15.5h8"/>',
 grid:'<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 scan:'<path d="M4 8.5A2.5 2.5 0 016.5 6h1.7l1.4-2h4.8l1.4 2h1.7A2.5 2.5 0 0120 8.5v8a2.5 2.5 0 01-2.500 2.500h-11A2.5 2.5 0 014 16.5z"/><circle cx="12" cy="12.5" r="3.3"/>',
 image:'<rect x="3.5" y="4.5" width="17" height="15" rx="2.2"/><circle cx="9" cy="10" r="1.8"/><path d="M4 17l5-4.5 4 3.500 3-2.500 4 3.500"/>',
 doc:'<path d="M7.500 3H14l4 4v12.500a1.500 1.500 0 01-1.500 1.500h-9A1.500 1.500 0 016 19.500v-15A1.500 1.500 0 017.500 3z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
 task:'<circle cx="12" cy="12" r="8.5"/><path d="M8.300 12.200l2.600 2.600 4.800-5.200"/>',
 list:'<path d="M9.500 6H20M9.500 12H20M9.500 18H20"/><path d="M3.500 6l1.300 1.300L7 5M3.500 12l1.300 1.300L7 11M3.500 18l1.300 1.300L7 17"/>',
 cal:'<rect x="3.500" y="5" width="17" height="15.500" rx="2.200"/><path d="M3.500 10h17M8 3v4M16 3v4"/>',
 calplus:'<rect x="3.500" y="5" width="17" height="15.500" rx="2.200"/><path d="M3.500 10h17M8 3v4M16 3v4M12 12.500v5M9.500 15h5"/>',
 bulb:'<path d="M9.500 18h5M10.500 21h3"/><path d="M12 3a6 6 0 00-3.600 10.800c.600.500 1 1.200 1 2V16h5.200v-.200c0-.800.400-1.500 1-2A6 6 0 0012 3z"/>',
 alarm:'<circle cx="12" cy="13" r="7"/><path d="M12 9.500V13l2.300 1.600M5 4L2.800 6M19 4l2.200 2"/>',
 mail:'<rect x="3" y="5.500" width="18" height="13" rx="2.200"/><path d="M3.800 7.200L12 13l8.200-5.800"/>',
 sign:'<path d="M4 20h4L19.500 8.500a2.100 2.100 0 00-3-3L5 17z"/><path d="M14.500 7.500l3 3M13 20h7"/>',
 id:'<rect x="3" y="5" width="18" height="14" rx="2.200"/><circle cx="8.500" cy="11" r="2"/><path d="M5.800 15.800c.600-1.400 1.500-2 2.700-2s2.100.600 2.700 2M14 10h4M14 13.500h4"/>',
 contract:'<path d="M7 3h10a1.500 1.500 0 011.500 1.500v15A1.500 1.500 0 0117 21H7a1.500 1.500 0 01-1.500-1.500v-15A1.500 1.500 0 017 3z"/><path d="M9 8h6M9 11.500h6M9 16c1-1.400 1.800-1.400 2.600 0 .600-1 1.300-1 2 0"/>',
 home:'<path d="M4 11l8-6.500 8 6.500"/><path d="M6 10v9.500h12V10"/><path d="M10 19.500v-5h4v5"/>',
 case:'<rect x="3" y="7.500" width="18" height="12" rx="2.200"/><path d="M9 7.500V6a1.500 1.500 0 011.500-1.500h3A1.500 1.500 0 0115 6v1.500M3 13h18"/>',
 plan:'<rect x="3.500" y="4.500" width="17" height="15" rx="2.200"/><path d="M3.500 9.500h17M3.500 14.500h17M9.500 4.500v15"/>',
 phone:'<rect x="7" y="2.800" width="10" height="18.400" rx="2.400"/><path d="M10.500 18h3"/>',
 trophy:'<path d="M8 4h8v5a4 4 0 01-8 0z"/><path d="M8 5.500H5a3 3 0 003 4M16 5.500h3a3 3 0 01-3 4M12 13v4M8.500 20h7M10 17h4"/>',
 review:'<path d="M4 12a8 8 0 0113.700-5.600L20 8.500"/><path d="M20 4v4.500h-4.500"/><path d="M20 12a8 8 0 01-13.700 5.600L4 15.500"/><path d="M4 20v-4.500h4.500"/>',
 percent:'<circle cx="7.500" cy="7.500" r="2.500"/><circle cx="16.500" cy="16.500" r="2.500"/><path d="M18 6L6 18"/>',
 shield:'<path d="M12 3l7 2.800v5.400c0 4.300-2.800 7.600-7 9.300-4.200-1.700-7-5-7-9.300V5.800z"/><path d="M9 12l2.200 2.200L15 10"/>',
 receipt:'<path d="M6 3h12v18l-2.500-1.600L13 21l-2.500-1.600L8 21l-2-1.600z"/><path d="M9 8h6M9 12h6"/>',
 euro:'<circle cx="12" cy="12" r="8.500"/><path d="M15.500 8.500a4.200 4.200 0 100 7M7.500 11H13M7.500 13.500H13"/>',
 repeat:'<path d="M17 3.500l3 3-3 3"/><path d="M4 11V9.500a3 3 0 013-3h13M7 20.500l-3-3 3-3"/><path d="M20 13v1.500a3 3 0 01-3 3H4"/>',
 folder:'<path d="M3 7.500A1.500 1.500 0 014.500 6H9l2 2h8.500A1.500 1.500 0 0121 9.500v8a1.500 1.500 0 01-1.500 1.500h-15A1.500 1.500 0 013 17.500z"/>',
 bell:'<path d="M6 16v-5a6 6 0 0112 0v5l1.500 2h-15z"/><path d="M10 20.500a2 2 0 004 0"/>',
 save:'<path d="M12 3v11M8 10.500l4 4 4-4"/><path d="M4.500 16v2.500A1.500 1.500 0 006 20h12a1.500 1.500 0 001.500-1.500V16"/>',
 lock:'<rect x="5" y="11" width="14" height="10" rx="2.200"/><path d="M8 11V8a4 4 0 018 0v3"/>',
 unlock:'<rect x="5" y="11" width="14" height="10" rx="2.200"/><path d="M8 11V8a4 4 0 017.800-1.200"/>',
 palette:'<path d="M12 3a9 9 0 100 18c1.400 0 2-1 1.600-2.200-.500-1.400.400-2.800 2-2.800H18a3 3 0 003-3c0-5-4-10-9-10z"/><circle cx="7.800" cy="11" r="1"/><circle cx="11" cy="7.500" r="1"/><circle cx="15.300" cy="8.500" r="1"/>',
 sliders:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
 spark:'<path d="M11 3l1.800 5.200L18 10l-5.200 1.800L11 17l-1.800-5.200L4 10l5.200-1.800z"/><path d="M18.500 16v4M16.500 18h4"/>',
 search:'<circle cx="11" cy="11" r="6.500"/><path d="M20 20l-4.300-4.300"/>',
 help:'<circle cx="12" cy="12" r="8.500"/><path d="M9.800 9.500a2.300 2.300 0 114 1.500c-.900.800-1.800 1.200-1.800 2.500M12 16.800v.200"/>',
 gift:'<rect x="4.500" y="10.500" width="15" height="9.500" rx="1.500"/><path d="M3.500 7.500h17v3h-17zM12 7.500V20M12 7.500C10.500 4 6.800 4.500 7.500 6.500c.500 1.300 3 1 4.500 1zm0 0c1.500-3.500 5.200-3 4.500-1-.500 1.300-3 1-4.500 1z"/>',
 coins:'<ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5c0 1.700 3.100 3 7 3s7-1.300 7-3V7M5 12v5c0 1.700 3.100 3 7 3s7-1.300 7-3v-5"/>',
 inbox:'<path d="M4 13l2.500-8h11L20 13v5.500a1.500 1.500 0 01-1.500 1.500h-13A1.500 1.500 0 014 18.500z"/><path d="M4 13h4.500l1 2.500h5l1-2.500H20"/>',
 stack:'<path d="M12 4l8 4-8 4-8-4z"/><path d="M4 12l8 4 8-4M4 16l8 4 8-4"/>',
 clock:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
 warn:'<path d="M12 4l9 15.500H3z"/><path d="M12 10v4.500M12 17.300v.200"/>',
 zap:'<path d="M13 3L5 13.500h6L10 21l8-10.500h-6z"/>',
 flag:'<path d="M6 21V4M6 5h11l-2 3.500 2 3.500H6"/>',
 trash:'<path d="M5 7h14M10 7V5h4v2M7 7l1 12.500h8L17 7M10 11v5M14 11v5"/>',
 left:'<path d="M15 5l-7 7 7 7"/>',
 menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
 rails:'<rect x="3.5" y="5" width="17" height="14" rx="2.2"/><path d="M8.5 5v14"/>',
 railb:'<rect x="3.5" y="5" width="17" height="14" rx="2.2"/><path d="M13 5v14M6.2 9h4M6.2 12.5h4"/>',
 railw:'<rect x="3.5" y="5" width="17" height="14" rx="2.2"/>',
 zu:'<path d="M15 6l-6 6 6 6"/><path d="M5 5v14"/>',
 right:'<path d="M9 5l7 7-7 7"/>',
 check:'<path d="M5 12.500l4.500 4.500L19 7.500"/>',
 pencil:'<path d="M4 20h4L19.500 8.500a2.100 2.100 0 00-3-3L5 17z"/><path d="M14.500 7.500l3 3"/>',
 grip:'<path d="M9 6.500v.100M15 6.500v.100M9 12v.100M15 12v.100M9 17.500v.100M15 17.500v.100" stroke-width="2.600"/>',
 gauge:'<path d="M4.500 17a8.500 8.500 0 1115 0"/><path d="M12 14l3.500-4.500"/><circle cx="12" cy="14.500" r="1.200"/>',
};
const ic=(n,s,cls)=>`<svg class="ic${cls?' '+cls:''}" width="${s||22}" height="${s||22}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]||IC.grid}</svg>`;

/* Leisten-Vorschau beim Anpassen: Beschriftung bleibt einzeilig und wird nur so weit kleiner, bis sie ganz passt */
function seDockFit(){const L=[...document.querySelectorAll('.se-l')];if(!L.length)return;L.forEach(l=>l.style.fontSize='');let f=parseFloat(getComputedStyle(L[0]).fontSize)||11;
 while(L.some(l=>l.scrollWidth>l.clientWidth+.5)&&f>7.5){f-=.5;L.forEach(l=>l.style.fontSize=f+'px')}}   /* alle gleich groß, damit die Leiste ruhig aussieht */
/* ---------- Alle Funktionen: eine Liste für App-Symbole, Katalog, Suche und die Leiste ----------
   t Name · k kurzer Name (Symbol, Leiste) · th Thema · ic Symbol · mod Funktion muss eingeschaltet sein · n Nutzen in einem Satz · b Beispiel
   s Suchwörter aus dem Alltag · tab öffnet einen Bereich (pre stellt ihn vorher ein) · open öffnet ein Fenster · lab Datei-Eingabe (Kamera) · st Stand, wenn schon benutzt */
const THIC={alltag:'task',termine:'cal',geld:'euro',papiere:'doc',zuhause:'home',handy:'phone',app:'sliders'};   /* Symbol je Thema (Katalog, Leiste) */
const THEMEN=[['alltag','Aufgaben & Alltag'],['termine','Termine'],['geld','Geld & Rechnungen'],['papiere','Papiere & Briefe'],['zuhause','Zuhause & Vermietung'],['handy','Handy & Wecker'],['app','Kleinkram selbst']];
const nTxt=(n,ein,mehr)=>n?`${n} ${n===1?ein:mehr}`:'';
const FN=[
 {id:'neu',t:'Neu eintragen',k:'Neu',th:'alltag',ic:'plus',n:'Alles festhalten, wie du es denkst: tippen, sprechen oder ein Foto machen.',b:'„Zahnarzt Freitag 14 Uhr“ eintippen – Kleinkram macht einen Termin daraus.',s:'plus eintragen festhalten notieren aufschreiben sprechen diktieren merken',open:()=>quickSheet()},
 {id:'aufgaben',t:'Aufgaben',th:'alltag',ic:'list',tab:'aufgaben',pre:()=>{UI.auf='aufgaben'},on:()=>UI.auf==='aufgaben',n:'Alles, was zu erledigen ist – das Dringendste steht oben.',b:'Große Aufgabe antippen und in Mini-Schritte zerlegen lassen.',s:'todo to-do erledigen liste aufschieben mini-schritte pflichten',st:()=>nTxt(openTasks().length,'offen','offen'),wg:'eine'},
 {id:'aufgabe',t:'Aufgabe anlegen',k:'Aufgabe',th:'alltag',ic:'task',n:'Eine Aufgabe mit Frist, Mini-Schritten und Erinnerung anlegen.',b:'„Steuererklärung abgeben“ bis 31.7., Aufschieben kostet 25 €.',s:'neue aufgabe todo frist erinnern',open:()=>taskSheet(null)},
 {id:'fokus',t:'Nur 5 Minuten',k:'5 Minuten',th:'alltag',ic:'zap',n:'Fängt die wichtigste Aufgabe für nur fünf Minuten an – der Rest darf warten.',b:'Timer läuft, du machst nur den ersten Mini-Schritt.',s:'anfangen aufschieben prokrastinieren fokus timer motivation keine lust',open:()=>{const R=ranked();if(R[0])focusMode(R[0].id);else{toast('Gerade ist nichts offen.');quickSheet()}}},
 {id:'routinen',t:'Routinen',th:'alltag',ic:'repeat',tab:'aufgaben',pre:()=>{UI.auf='routinen'},on:()=>UI.auf==='routinen',n:'Kleine Gewohnheiten zum Abhaken: täglich, alle paar Tage oder wöchentlich.',b:'„Bett machen“, „Rechnungen prüfen“ alle 3 Tage.',s:'gewohnheit täglich abhaken serie haushalt putzen',st:()=>nTxt(S.routines.length,'Routine','Routinen'),wg:'routinen'},
 {id:'wdh',t:'Wiederkehrendes',k:'Jährliches',th:'alltag',ic:'review',tab:'aufgaben',pre:()=>{UI.auf='wdh'},on:()=>UI.auf==='wdh',n:'Was jedes Jahr wiederkommt, wird rechtzeitig von selbst zur Aufgabe.',b:'Reifenwechsel, Zähler ablesen, Steuererklärung.',s:'jährlich reifen reifenwechsel tüv steuer steuererklärung zähler wiederholen',st:()=>nTxt(S.recurring.length,'Eintrag','Einträge'),wg:'bald'},
 {id:'kopf',t:'Kopf leeren',th:'alltag',ic:'bulb',n:'Gedanken schnell loswerden und später in Ruhe sortieren.',b:'Fünf Sachen nacheinander einsprechen, Kleinkram macht Aufgaben und Termine daraus.',s:'gedanken notiz notizen idee merken brain dump sprechen',open:()=>kopfSheet(),st:()=>{const a=(S.inbox||[]).length,b=(S.notizen||[]).length;return a?`${a} zum Sortieren`:nTxt(b,'Notiz','Notizen')},wg:'kopf'},
 {id:'review',t:'Wochen-Rückblick',k:'Rückblick',th:'alltag',ic:'flag',mod:'spiel',n:'Fünf Minuten zurückschauen und bis zu drei Ziele für die nächste Woche setzen.',b:'Sonntags: Was lief gut? Drei Ziele, +20 Punkte.',s:'woche ziele wochenziele rückblick planen',open:()=>reviewSheet(),wg:'wochenziele'},
 {id:'punkte',t:'Punkte & Spar-Topf',k:'Punkte',th:'alltag',ic:'trophy',mod:'spiel',n:'Punkte und Titel für Erledigtes; der Spar-Topf zählt vermiedene Mahngebühren.',b:'Rechnung pünktlich bezahlt: 5 € Mahngebühr gespart, ab in den Topf.',s:'punkte titel level belohnung spartopf sparen motivation freizeit sperre',open:()=>motivSheet(),st:()=>`${S.points} Punkte`,wg:'topf'},

 {id:'kalender',t:'Kalender',th:'termine',ic:'cal',mod:'kalender',tab:'kalender',n:'Termine, Geburtstage und Dienste in einer Monatsübersicht.',b:'Bereiche Privat, Partner, Geschäft, Verwaltung einzeln ein- und ausblenden.',s:'termine monat übersicht geburtstag urlaub',st:()=>nTxt(S.events.length,'Termin','Termine'),wg:'termine'},
 {id:'termin',t:'Termin eintragen',k:'Termin',th:'termine',ic:'calplus',mod:'kalender',n:'Einen Termin oder Geburtstag eintragen, auch mit Wiederholung.',b:'„Geburtstag Mama 3. März“ – kommt jedes Jahr wieder, mit Alter.',s:'neuer termin geburtstag arzt wiederholen',open:()=>eventSheet(null)},
 {id:'plan',t:'Plan scannen',k:'Plan scannen',th:'termine',ic:'plan',mod:'kalender',n:'Dienst- oder Bereitschaftsplan fotografieren, deine Zeilen werden zu Terminen.',b:'Foto vom Schichtplan, Name wird erkannt, sechs Dienste landen im Kalender.',s:'dienstplan schichtplan bereitschaft rufbereitschaft schicht arbeit plan foto',open:()=>planInfoSheet()},
 {id:'export',t:'In den Handy-Kalender',k:'Kalender-Export',th:'termine',ic:'save',mod:'kalender',n:'Termine in die Kalender-App des Handys übertragen.',b:'Der Zahnarzttermin steht dann auch in Google Kalender.',s:'google kalender export ics übertragen teilen',open:()=>exportSheet()},

 {id:'scan',t:'Rechnung scannen',k:'Rechnung scannen',th:'geld',ic:'scan',mod:'papier',lab:'scanInput',n:'Rechnung fotografieren: Empfänger, IBAN, Betrag und Frist werden gelesen.',b:'Handwerkerrechnung fotografieren, GiroCode mit der Banking-App scannen, fertig.',s:'rechnung bezahlen überweisen überweisung iban girocode foto kamera mahnung beleg',st:()=>nTxt(S.docs.filter(d=>d.kind==='rechnung').length,'Rechnung','Rechnungen'),wg:'zahlen'},
 {id:'scanG',t:'Rechnung aus der Galerie',k:'Aus Galerie',th:'geld',ic:'image',mod:'papier',lab:'scanInputG',n:'Eine schon fotografierte Rechnung aus der Galerie lesen, bis zu drei Seiten.',b:'Rechnung per WhatsApp bekommen? Bild speichern und hier auswählen.',s:'galerie bild screenshot mehrere seiten whatsapp'},
 {id:'belege',t:'Belege & Rechnungen',k:'Belege',th:'geld',ic:'receipt',mod:'papier',tab:'ablage',pre:()=>{UI.abl='belege';UI.docFilter='alle'},on:()=>(UI.abl||'belege')==='belege',n:'Alle abgelegten Rechnungen und Dokumente, nach Jahr sortiert und durchsuchbar.',b:'„Stadtwerke“ suchen und die Rechnung vom März finden.',s:'ablage belege unbezahlt offen suchen ordner jahr',st:()=>nTxt(S.docs.length,'Dokument','Dokumente'),wg:'zahlen'},
 {id:'steuer',t:'Steuer-Sammler',k:'Steuer',th:'geld',ic:'percent',mod:'papier',tab:'ablage',pre:()=>{UI.abl='belege';UI.docFilter='steuer'},on:()=>false,n:'Handwerker- und Haushaltsrechnungen sammeln und die Steuerermäßigung ausrechnen.',b:'Malerrechnung 800 € Arbeitslohn: 160 € zurück vom Finanzamt.',s:'steuer steuererklärung handwerker haushaltsnah 35a finanzamt absetzen steuerpaket',st:()=>nTxt(S.docs.filter(d=>d.taxType&&d.taxType!=='none').length,'Beleg','Belege')},
 {id:'vertraege',t:'Verträge',th:'geld',ic:'contract',mod:'papier',tab:'ablage',pre:()=>{UI.abl='vertraege'},on:()=>UI.abl==='vertraege',n:'Laufzeiten und Kündigungsfristen im Blick; Kleinkram erinnert rechtzeitig.',b:'Handyvertrag: 45 Tage vor der Frist kommt „kündigen oder weiterlaufen lassen?“.',s:'vertrag kündigen kündigung frist laufzeit strom gas handy internet versicherung abo fixkosten wechseln',st:()=>nTxt((S.contracts||[]).length,'Vertrag','Verträge'),wg:'vertraege'},
 {id:'garantie',t:'Garantien',k:'Garantie',th:'geld',ic:'shield',mod:'papier',tab:'ablage',pre:()=>{UI.abl='garantie'},on:()=>false,n:'Kaufbeleg ablegen, Kleinkram meldet sich 30 Tage vor Ablauf der Garantie.',b:'Waschmaschine gekauft: Beleg fotografieren, zwei Jahre später kommt die Erinnerung.',s:'garantie gewährleistung kaufbeleg kassenbon reklamation umtausch',st:()=>nTxt((S.warranties||[]).length,'Garantie','Garantien'),wg:'fristen'},
 {id:'gewerbe',t:'Gewerbe-Kasse',k:'Gewerbe',th:'geld',ic:'case',mod:'gewerbe',tab:'gewerbe',n:'Einnahmen, Ausgaben und Belege fürs Nebengewerbe, mit Jahresübersicht.',b:'Software-Abo 12 € buchen, Beleg dranhängen, am Jahresende alles als CSV.',s:'gewerbe nebengewerbe kleinunternehmer einnahmen ausgaben buchen umsatz eür kasse selbstständig',st:()=>typeof gw==='function'?nTxt(gw().items.length,'Buchung','Buchungen'):'',wg:'gewerbe'},

 {id:'ablage',t:'Ablage',th:'papiere',ic:'folder',tab:'ablage',n:'Belege, PDFs, Verträge, Haus und Fristen an einem Ort.',b:'Alles, was früher im Ordner stand.',s:'ordner dokumente papiere ablegen archiv',needs:()=>mod('papier')||mod('haus')},
 {id:'stapel',t:'Papier-Stapel',k:'Stapel',th:'papiere',ic:'stack',mod:'papier',needs:()=>typeof stapelSheet==='function',n:'Viele Papiere erst nur abfotografieren – sortiert wird später, Blatt für Blatt.',b:'Zehn Briefe vom Küchentisch in zwei Minuten fotografiert; durchgehen kannst du sie in Ruhe.',s:'stapel papierstapel papierberg post briefe haufen sammeln später sortieren eingang mehrere fotos schnell unordnung chaos küchentisch liegengeblieben',open:()=>stapelSheet(),st:()=>{const n=(S.stapel||[]).length;return n?(n===1?'1 Blatt wartet':n+' Blätter warten'):''},wg:'eingang'},
 {id:'dokument',t:'Dokument ablegen',k:'Dokument',th:'papiere',ic:'doc',mod:'papier',n:'Brief, Bescheid oder Vertrag fotografieren und ablegen – Fristen werden erkannt.',b:'Brief vom Amt fotografieren: „Frist bis 20.1.“ wird zur Aufgabe.',s:'brief bescheid amt behörde foto ablegen frist post',open:()=>newDocSheet()},
 {id:'pdf',t:'PDF & Unterschrift',k:'PDF',th:'papiere',ic:'sign',mod:'papier',n:'PDFs lesen, Formulare ausfüllen und mit dem Finger unterschreiben.',b:'Formular vom Vermieter öffnen, ausfüllen, unterschreiben, zurückschicken.',s:'pdf unterschreiben unterschrift formular ausfüllen signieren scannen',open:()=>pdfOpen(),st:()=>nTxt((S.pdfs||[]).length,'PDF','PDFs')},
 {id:'brief',t:'Briefe schreiben',k:'Brief',th:'papiere',ic:'mail',mod:'papier',n:'Kündigung, Einspruch oder Widerspruch als fertiger Brief zum Drucken oder Teilen.',b:'Fitnessstudio kündigen: Daten eintragen, PDF passt ins Fensterkuvert.',s:'kündigen kündigung einspruch widerspruch brief schreiben steuerbescheid vorlage',open:()=>briefStart(),st:()=>nTxt((S.briefe||[]).length,'Brief','Briefe')},
 {id:'ausweise',t:'Ausweise & Fristen',k:'Ausweise',th:'papiere',ic:'id',mod:'papier',tab:'ablage',pre:()=>{UI.abl='garantie'},on:()=>UI.abl==='garantie',n:'Ablaufdaten von Ausweis, Pass, TÜV und Karten – mit Vorlauf zur Erinnerung.',b:'Personalausweis läuft im April ab: drei Monate vorher kommt die Aufgabe.',s:'ausweis perso personalausweis reisepass pass führerschein tüv hu karte krankenkasse ablauf abgelaufen',st:()=>nTxt((S.ablauf||[]).length,'Ausweis','Ausweise'),wg:'fristen'},

 {id:'haus',t:'Vermietung & Haus',k:'Haus',th:'zuhause',ic:'home',mod:'haus',tab:'ablage',pre:()=>{UI.abl='haus'},on:()=>UI.abl==='haus',n:'Mieteingänge prüfen, Zähler ablesen, Nebenkostenabrechnung erstellen.',b:'Miete Mai eingegangen? Ein Tipp. Abrechnung fürs Jahr als PDF je Mieter.',s:'miete mieter vermieten wohnung haus zähler strom wasser gas nebenkosten abrechnung nebenkostenabrechnung',st:()=>typeof objs==='function'?nTxt(objs().length,'Objekt','Objekte'):'',wg:'miete'},

 {id:'wecker',t:'Wecker mit Aufgabe',k:'Wecker',th:'handy',ic:'alarm',mod:'wecker',n:'Klingelt, bis du wirklich wach bist: rechnen, schütteln oder ein Foto im Bad.',b:'6:30 Uhr, Aufgabe „Foto vom Waschbecken“ – im Bett geht er nicht aus.',s:'wecker aufstehen wach verschlafen alarm klingeln schlummern',open:()=>weckerSheet(),st:()=>typeof wList==='function'?nTxt(wList().length,'Wecker','Wecker'):'',wg:'wecker'},
 {id:'aufraeumen',t:'Handy aufräumen',k:'Aufräumen',th:'handy',ic:'phone',mod:'handy',tab:'aufraeumen',n:'Doppelte Fotos, alte Screenshots und große Dateien finden; Fotos in Alben ordnen.',b:'Speicher voll? Serienbilder zeigen, das schärfste behalten.',s:'speicher voll fotos doppelt löschen alben ordnen screenshots download whatsapp personen',nur:'app'},

 {id:'anpassen',t:'Startseite anpassen',k:'Anpassen',th:'app',ic:'sliders',n:'Symbole und Widgets verschieben, entfernen oder neue holen.',b:'„Noch zu zahlen“ ganz nach oben, Wecker als Symbol daneben.',s:'startseite widget symbole einrichten verschieben layout leiste',open:()=>stEdit()},
 {id:'erinnerungen',t:'Erinnerungen',th:'app',ic:'bell',nur:'app',n:'Morgen-Briefing, fällige Aufgaben und Termine als Benachrichtigung.',b:'Um 7 Uhr: „Heute: Müll rausstellen, Zahnarzt 14 Uhr“.',s:'benachrichtigung erinnerung ton briefing uhr smartwatch',open:()=>remSheet(),st:()=>S.set.remind?'an':''},
 {id:'sicherung',t:'Daten & Sicherung',k:'Sicherung',th:'app',ic:'save',n:'Alles als Datei sichern und wieder einspielen, auch automatisch jede Woche.',b:'Neues Handy: Sicherungsdatei einspielen, alles ist wieder da.',s:'backup sichern sicherung wiederherstellen neues handy daten export löschen werkseinstellungen',open:()=>dataSheet(),st:()=>S.lastBackup?`zuletzt ${fmtD(S.lastBackup)}`:''},
 {id:'funktionen',t:'Funktionen ein- und ausschalten',k:'Funktionen',th:'app',ic:'grid',n:'Was du nicht brauchst, blendest du aus. Die Daten bleiben erhalten.',b:'Keine Wohnung vermietet? „Vermietung & Haus“ ausschalten.',s:'ausblenden einschalten module bereiche weniger',open:()=>modsSheet()},
 {id:'darstellung',t:'Darstellung',k:'Design',th:'app',ic:'palette',n:'Sechs Farbwelten, hell oder dunkel.',b:'„Nacht“ für abends, „Wald“ für ruhig.',s:'design farbe farben dunkel hell dark mode aussehen thema',open:()=>designSheet()},
 {id:'allgemein',t:'Allgemein',k:'Einstellungen',th:'app',ic:'lock',n:'Name, Töne, App-Sperre, Scannen und Steuersätze.',b:'App-Sperre mit Fingerabdruck einschalten.',s:'einstellungen name ton sperre fingerabdruck passwort pin texterkennung scanner steuersatz',open:()=>genSheet()},
 {id:'neues',t:'Was ist neu?',k:'Neu',th:'app',ic:'gift',n:'Was sich in Kleinkram zuletzt geändert hat, kurz erklärt.',b:'Nach einem Update nachlesen, was dazugekommen ist.',s:'neu neuigkeiten update version änderungen geändert neuerungen',open:()=>neuAlles()},
 {id:'einrichtung',t:'Einführung & Tempo',k:'Einführung',th:'app',ic:'spark',n:'Wie Kleinkram dich führt: alles in einem Rutsch einrichten oder jeden Tag ein bisschen.',b:'Tempo wechseln, die einfache Ansicht ein- oder ausschalten, Erklärungen wieder zeigen.',s:'einrichtung einführung tour hilfe neu starten anleitung tempo einfach einsteiger anfang anfänger erste schritte frage des tages erklärung langsam überfordert',open:()=>typeof tempoSheet==='function'?tempoSheet():setupStart(true),wg:'schritte'},
];
const FNI={};FN.forEach(f=>{FNI[f.id]=f});
const fnDa=f=>!!f&&(!f.nur||(f.nur==='app'&&!!CAP));                       /* gibt es die Funktion auf diesem Gerät? */
const fnAn=f=>!!f&&(!f.mod||mod(f.mod))&&(!f.needs||f.needs());            /* ist sie eingeschaltet? */
function fnOpen(id){const f=FNI[id];if(!f)return;
 if(!fnAn(f)){if(typeof fnCard==='function')fnCard(id);return}
 if(typeof introErst==='function'&&introErst(f))return;                    /* erstes Öffnen: kurze Einführung (33) */
 if(f.lab){const i=document.getElementById(f.lab);if(i){i.click();return}UI.abl='belege';go('ablage');return}
 if(f.tab){f.pre&&f.pre();go(f.tab)}else if(f.open)f.open()}
/* Symbol oder Zeile als Knopf – bei Kamera/Galerie als <label>, damit die Datei-Auswahl (und der Dokumentenscanner) direkt aufgeht */
const fnTag=(f,cls,inner,extra)=>f.lab&&fnAn(f)&&!(typeof introNeu==='function'&&introNeu(f))?`<label class="${cls}" for="${f.lab}"${extra||''}>${inner}</label>`:`<button type="button" class="${cls}" data-act="fn" data-fn="${f.id}"${extra||''}>${inner}</button>`;
const appTile=f=>fnTag(f,'sa',`<span class="sa-ic">${ic(f.ic,26)}</span><span class="sa-l">${esc(f.k||f.t)}</span>`);

/* ---------- Widgets ---------- */
const wgRow=o=>`<div class="wgc${o.cls?' '+o.cls:''}"${o.act?` data-act="${o.act}"${o.ds||''} role="button" tabindex="0"`:''}><span class="wgc-t"><span class="wgc-l">${ic(o.ic,15)}<span>${esc(o.l)}</span></span><span class="wgc-v">${o.v}</span>${o.s?`<span class="wgc-s">${o.s}</span>`:''}</span>${o.right||''}</div>`;
const wgFn=id=>` data-fn="${id}"`;
const tageTxt=k=>k===0?'heute':k===1?'morgen':k===-1?'seit gestern':k<0?`seit ${-k} Tagen`:`in ${k} Tagen`;
function wgBdays(){const t=today(),out=[];for(let k=0;k<=14;k++){const day=addDays(t,k);S.events.filter(e=>e.kind==='geburtstag'&&occurs(e,day)).forEach(e=>out.push({e,day,k}))}return out}
function wgOffen(){return S.docs.filter(d=>d.kind==='rechnung'&&!d.paid).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'))}
function wgFristen(){const out=[];(S.ablauf||[]).forEach(a=>{if(a.datum)out.push({n:(a.name||(typeof ABL==='object'&&ABL[a.art]?ABL[a.art][0]:'Ausweis'))+(a.wer&&a.wer!=='Ich'?` (${a.wer})`:''),d:a.datum,act:'ablauf',id:a.id})});
 (S.warranties||[]).forEach(w=>{if(w.buy)out.push({n:'Garantie: '+w.name,d:wEnd(w),act:'warranty',id:w.id})});return out.sort((a,b)=>a.d.localeCompare(b.d))}
const WG={
 hinweise:{t:'Hinweise',ic:'bell',sz:['g'],auto:1,d:'Wochen-Rückblick, „Frischer Start“ und Buddy-Nachricht – zeigt sich nur, wenn etwas ansteht.',r(){const t=today(),d=new Date(),hr=d.getHours();let h='';
   if(mod('spiel')&&reviewTarget())h+=`<div class="banner"><div class="grow"><h3>Wochen-Rückblick</h3><p class="small muted">5 Minuten: zurückschauen, 3 Ziele für nächste Woche. +20 Punkte.</p></div><button class="btn sm pri" data-act="review">Los</button></div>`;
   const overdue=openTasks().filter(x=>x.due&&x.due<t);
   if(overdue.length>=3)h+=`<div class="banner"><div class="grow"><h3>${overdue.length} Sachen sind liegen geblieben</h3><p class="small muted">Passiert. Wir sortieren neu, ohne Vorwürfe.</p></div><button class="btn sm pri" data-act="restart">Frischer Start</button></div>`;
   openTasks().filter(x=>x.buddy&&x.buddy.name&&!x.started&&x.due&&x.due<=t&&(x.due<t||!x.buddy.by||`${pad(hr)}:${pad(d.getMinutes())}`>=x.buddy.by)).forEach(x=>{h+=`<div class="banner"><div class="grow"><h3>${esc(x.buddy.name)} Bescheid geben?</h3><p class="small muted">„${esc(x.title)}“ ist noch nicht angefangen.</p></div><button class="btn sm" data-act="buddy" data-id="${x.id}">Nachricht</button></div>`});
   return h?`<div class="wg-stack">${h}</div>`:''}},
 eine:{t:'Deine eine Sache',ic:'task',sz:['g','b'],d:'Die wichtigste Aufgabe, mit „Nur 5 Minuten“.',r(sz){const R=ranked();if(UI.oneIdx>=R.length)UI.oneIdx=0;const one=R[UI.oneIdx];
   if(sz!=='g'){if(!one)return wgRow({ic:'task',l:'Deine eine Sache',v:'Nichts offen',s:'Mit dem Plus kommt Neues dazu.',act:'quick'});
    return wgRow({ic:'task',l:'Deine eine Sache',v:esc(one.title),s:one.due?esc(diff(today(),one.due)<0?`seit ${fmtD(one.due)} fällig`:`fällig ${fmtD(one.due)}`):'ohne Frist',act:'task',ds:` data-id="${one.id}"`,right:`<button class="btn sm pri" data-act="focus" data-id="${one.id}">5 Min</button>`})}
   return reg('Deine eine Sache',null,one?`<div class="one" style="${cv(one.cat)}"><div class="row between"><span class="eyebrow">Nur das. Der Rest wartet.</span><span class="cat-chip" style="${cv(one.cat)}">${CATS[one.cat]||'Privat'}</span></div>
  <h2>${esc(one.title)}</h2>${one.cost&&+one.cost.eur>0&&one.due?`<p class="small lvl-${snow(one)}"><b>${SNOWTXT[snow(one)]}</b> · Aufschieben kostet ${eur(one.cost.eur)}</p>`:one.due?`<p class="small muted">fällig ${esc(fmtD(one.due))}</p>`:''}
  ${nextStep(one)?`<div class="step"><b>Jetzt:</b><span>${esc(nextStep(one).t)}</span></div>`:`<div class="step"><b>Tipp:</b><span>Zu groß? Lass sie dir in Mini-Schritte zerlegen.</span></div>`}
  <div class="task-acts"><button class="btn pri" data-act="focus" data-id="${one.id}">Nur 5 Minuten</button>${nextStep(one)?'':`<button class="btn" data-act="steps" data-id="${one.id}">Mini-Schritte</button>`}<button class="btn ghost" data-act="later" data-id="${one.id}">Nicht jetzt</button>${R.length>1?`<button class="btn ghost" data-act="other">Andere</button>`:''}</div></div>`
  :`<div class="empty">Nichts offen. Trag ein, was dich nervt, mit dem Plus unten.</div>`)}},
 kopf:{t:'Kopf leeren',ic:'bulb',sz:['b'],d:'Eingabefeld: Gedanken sofort loswerden, später sortieren.',r(){return typeof kopfCard==='function'?kopfCard():''}},
 suche:{t:'Suche',ic:'search',sz:['b'],d:'Suchfeld für alle Funktionen: „kündigen“, „Ausweis“, „Strom“.',r(){return`<button type="button" class="wg-such" data-act="alleSuche">${ic('search',19)}<span>Was willst du erledigen?</span></button>`}},
 freizeit:{t:'Freizeit-Sperre',ic:'lock',sz:['b','k'],auto:1,d:'Freizeit ist erst frei, wenn die Pflichten des Tages erledigt sind.',r(sz){if(!S.set.freizeit)return'';const F=freizeitState();const txt=F.open?'TV, Zocken, Couch. Mit gutem Gewissen.':[F.left?`${F.left} Routine${F.left>1?'n':''}`:'',F.needTask?'eine Aufgabe anfangen':''].filter(Boolean).join(' und ')+' bis zur Freigabe';
   if(sz==='k')return wgRow({ic:F.open?'unlock':'lock',l:'Freizeit',v:F.open?'frei':'noch zu',s:esc(txt),cls:F.open?'ok':''});
   return`<div class="freizeit${F.open?' open':''}"><div class="ic">${F.open?ICON.unlock:ICON.lock}</div><div class="grow"><h3>${F.open?'Freizeit ist frei':'Freizeit noch zu'}</h3><p class="small muted">${esc(txt)}</p></div></div>`}},
 wochenziele:{t:'Wochenziele',ic:'flag',mod:'spiel',sz:['g','b'],auto:1,d:'Die Ziele aus dem Wochen-Rückblick.',r(sz){const wk=weekKey(today()),G=S.tasks.filter(x=>x.weekGoal===wk&&!x.archived);if(!G.length)return'';const done=G.filter(x=>x.done).length;
   if(sz!=='g'){const nx=G.find(x=>!x.done);return wgRow({ic:'flag',l:'Wochenziele',v:`${done} von ${G.length}`,s:nx?esc(nx.title):'Alle geschafft',act:nx?'task':'fn',ds:nx?` data-id="${nx.id}"`:wgFn('aufgaben')})}
   return reg('Wochenziele',`${done}/${G.length}`,G.map(x=>`<div class="li" data-act="task" data-id="${x.id}" style="cursor:pointer"><span class="chip ${x.done?'ok':'stamp'}">${x.done?'✓':'Ziel'}</span><div class="grow"><p style="${x.done?'text-decoration:line-through;color:var(--muted)':''}">${esc(x.title)}</p></div></div>`).join(''),true)}},
 routinen:{t:'Routinen',ic:'repeat',sz:['g','b','k'],d:'Die Routinen von heute zum Abhaken.',r(sz){const t=today(),due=S.routines.filter(r=>rDue(r)),later=S.routines.filter(r=>!rDue(r)),done=due.filter(r=>r.days.includes(t)).length;
   if(sz!=='g'){const nx=due.find(r=>!r.days.includes(t));
    if(sz==='k')return wgRow({ic:'repeat',l:'Routinen',v:S.routines.length?`${done}/${due.length}`:'–',s:S.routines.length?(nx?'heute erledigt':'alles erledigt'):'noch keine',act:'fn',ds:wgFn('routinen'),cls:due.length&&!nx?'ok':''});
    return wgRow({ic:'repeat',l:'Routinen',v:S.routines.length?`${done} von ${due.length}`:'Noch keine Routinen',s:S.routines.length?(nx?esc('Als Nächstes: '+nx.title):'Für heute alles erledigt'):'Antippen und die erste anlegen',act:'fn',ds:wgFn('routinen'),right:nx?`<button class="check" data-act="rt" data-id="${nx.id}" aria-label="${esc(nx.title)} abhaken">${ICON.check}</button>`:''})}
   return reg('Routinen',`${done}/${due.length}`,S.routines.length?due.map(r=>{const on=r.days.includes(t),st=rStreak(r);return`<div class="li" data-rid="${r.id}"><button class="check${on?' on':''}" data-act="rt" data-id="${r.id}" aria-label="${esc(r.title)} abhaken">${ICON.check}</button><div class="grow"><p style="${on?'color:var(--muted)':''}">${esc(r.title)}</p>${r.freq&&r.freq!=='daily'?`<p class="small muted">${rLabel(r)}</p>`:''}</div>${on?'':rLink(r)}${st?`<span class="chip${st>=3?' stamp':''}">${ICON.flame}${st}</span>`:''}</div>`}).join('')+(later.length?`<p class="small muted" style="padding:6px 14px 8px">Später: ${later.map(r=>`${esc(r.title)} (${fmtD(rNext(r))})`).join(', ')}</p>`:'')+(allStreak()>1?`<p class="small muted" style="padding:6px 14px 8px">Alle Pflicht-Routinen ${allStreak()} Tage am Stück. Jeder weitere Tag gibt mehr Bonus.</p>`:''):`<div class="empty">Noch keine Routinen. Unter Aufgaben → Routinen anlegen.</div>`,true)}},
 zahlen:{t:'Noch zu zahlen',ic:'euro',mod:'papier',sz:['b','k','g'],d:'Summe der unbezahlten Rechnungen und die nächste Frist.',r(sz){const O=wgOffen(),sum=O.reduce((a,d)=>a+(+d.amount||0),0),nx=O.find(d=>d.due),t=today();
   const sub=O.length?`${nTxt(O.length,'Rechnung','Rechnungen')}${nx?` · nächste ${diff(t,nx.due)<0?'seit '+fmtD(nx.due)+' fällig':'bis '+fmtD(nx.due)}`:''}`:'Alles bezahlt';
   if(sz==='k')return wgRow({ic:'euro',l:'Noch zu zahlen',v:eur(sum),s:O.length?nTxt(O.length,'Rechnung','Rechnungen'):'Alles bezahlt',act:'fn',ds:wgFn('offen'),cls:O.length?'':'ok'});
   if(sz==='b')return wgRow({ic:'euro',l:'Noch zu zahlen',v:eur(sum),s:esc(sub),act:'fn',ds:wgFn('offen'),cls:O.length?'':'ok',right:`<span class="wgc-go" aria-hidden="true">${ICON.right}</span>`});
   return reg('Noch zu zahlen',O.length?eur(sum):null,O.length?O.slice(0,5).map(d=>`<div class="li" data-act="doc" data-id="${d.id}" style="cursor:pointer"><div class="grow"><p>${esc(d.title||d.payee||'Rechnung')}</p><p class="small muted">${d.due?(diff(t,d.due)<0?`seit ${fmtD(d.due)} fällig`:`bis ${fmtD(d.due)}`):'ohne Frist'}</p></div><b class="mono">${eur(d.amount)}</b></div>`).join('')+(O.length>5?`<button class="li set-row" data-act="fn" data-fn="offen"><div class="grow"><p class="small muted">${O.length-5} weitere anzeigen</p></div>${ICON.right}</button>`:''):`<div class="empty">Alles bezahlt. Neue Rechnung? Einfach fotografieren.</div>`,true)}},
 termine:{t:'Termine',ic:'cal',mod:'kalender',sz:['g','b','k'],d:'Termine von heute und morgen.',r(sz){const t=today(),m=addDays(t,1),evT=eventsOn(t),evM=eventsOn(m),d=new Date(),now=`${pad(d.getHours())}:${pad(d.getMinutes())}`;
   if(sz==='k')return wgRow({ic:'cal',l:'Termine',v:String(evT.length),s:evT.length===1?'Termin heute':'Termine heute',act:'fn',ds:wgFn('kalender')});
   if(sz==='b'){const nx=evT.find(e=>!e.time||e.time>=now),e=nx||evM[0];
    return wgRow({ic:'cal',l:'Termine',v:e?`${nx?(e.time||'Heute'):'Morgen'+(e.time?' '+e.time:'')} · ${esc(evLabel(e,nx?t:m))}`:'Heute frei',s:`${evT.length} heute · ${evM.length} morgen`,act:e?'event':'fn',ds:e?` data-id="${e.id}"`:wgFn('kalender')})}
   const evRow=(e,day)=>`<div class="li" data-act="event" data-id="${e.id}" style="cursor:pointer"><span class="time">${e.time||(e.kind==='geburtstag'?'Geb.':'ganztg.')}</span><span class="dot" style="${cv(e.cat)}"></span><div class="grow"><p>${esc(evLabel(e,day))}</p></div></div>`;
   return reg('Termine',evT.length+evM.length,(evT.length?evT.map(e=>evRow(e,t)).join(''):'<div class="li"><p class="muted small">Heute keine Termine.</p></div>')+(evM.length?`<div class="li"><p class="small" style="font-weight:700;color:var(--muted)">Morgen</p></div>`+evM.map(e=>evRow(e,m)).join(''):''),true)}},
 geburtstage:{t:'Geburtstage bald',ic:'gift',mod:'kalender',sz:['g','b'],auto:1,d:'Geburtstage der nächsten zwei Wochen.',r(sz){const B=wgBdays();if(!B.length)return'';
   if(sz!=='g')return wgRow({ic:'gift',l:'Geburtstag',v:esc(evLabel(B[0].e,B[0].day)),s:tageTxt(B[0].k)+(B.length>1?` · ${B.length-1} weitere`:''),act:'event',ds:` data-id="${B[0].e.id}"`});
   return reg('Geburtstage bald',B.length,B.map(({e,day,k})=>`<div class="li"><span class="time">${k===0?'heute':k===1?'morgen':`in ${k} T.`}</span><div class="grow"><p>${esc(evLabel(e,day))}</p></div>${k>=2&&k<=7?'<span class="chip warn">Geschenk?</span>':''}</div>`).join(''),true)}},
 bald:{t:'Kommt bald wieder',ic:'review',sz:['g','b'],auto:1,d:'Jährliches, das in den nächsten Wochen fällig wird.',r(sz){const t=today(),L=S.recurring.filter(r=>r.next&&diff(t,r.next)>=0&&diff(t,r.next)<=45).sort((a,b)=>a.next.localeCompare(b.next));if(!L.length)return'';
   if(sz!=='g')return wgRow({ic:'review',l:'Kommt bald wieder',v:esc(recTitle(L[0])),s:fmtD(L[0].next)+(L.length>1?` · ${L.length-1} weitere`:''),act:'fn',ds:wgFn('wdh')});
   return reg('Kommt bald wieder',L.length,L.map(r=>`<div class="li"><span class="dot" style="${cv(r.cat)}"></span><div class="grow"><p>${esc(recTitle(r))}</p><p class="small muted">${everyLabel(r.every)} · ${fmtD(r.next)}</p></div></div>`).join(''),true)}},
 miete:{t:'Miete prüfen',ic:'home',mod:'haus',sz:['g','b'],auto:1,d:'Offene Mieteingänge vermieteter Objekte.',r(sz){const rows=[];objs().filter(isRented).forEach(o=>rentOpen(o).forEach(r=>rows.push({o,...r})));if(!rows.length)return'';
   if(sz!=='g')return wgRow({ic:'home',l:'Miete prüfen',v:`${rows.length} offen`,s:esc(`${rows[0].o.name}: ${MON[+rows[0].m.slice(5)-1]}`),act:'fn',ds:wgFn('haus'),cls:rows.some(r=>r.st==='late')?'crit':''});
   return reg('Miete prüfen',rows.length,rows.map(r=>`<div class="li"><span class="dot" style="${cv('verwaltung')}"></span><div class="grow"><p>${esc(r.o.name)}: ${MON[+r.m.slice(5)-1]}</p><p class="small muted">${r.o.miete?eur(r.o.miete)+' · ':''}${r.st==='late'?'über 10 Tage überfällig':'fällig seit '+fmtD(rentDue(r.o,r.m))}</p></div><button class="btn sm${r.st==='late'?'':' pri'}" data-act="rentT" data-id="${r.o.id}" data-m="${r.m}">Eingegangen</button></div>`).join(''),true)}},
 fristen:{t:'Ausweise & Fristen',ic:'id',mod:'papier',sz:['b','k','g'],d:'Was als Nächstes abläuft: Ausweis, TÜV, Garantie.',r(sz){const L=wgFristen(),t=today(),nx=L.find(x=>x.d>=t)||L[L.length-1];const wann=x=>x.d<t?`abgelaufen seit ${fmtDate(x.d)}`:`läuft am ${fmtDate(x.d)} ab`;
   if(sz==='k')return wgRow({ic:'id',l:'Fristen',v:String(L.length),s:nx?esc(nx.n):'nichts eingetragen',act:'fn',ds:wgFn('ausweise')});
   if(sz==='b')return wgRow({ic:'id',l:'Ausweise & Fristen',v:nx?esc(nx.n):'Nichts eingetragen',s:nx?wann(nx):'Ausweis, TÜV, Garantie: Kleinkram erinnert rechtzeitig.',act:'fn',ds:wgFn('ausweise'),cls:nx&&nx.d<t?'crit':''});
   return reg('Ausweise & Fristen',L.length||null,L.length?L.filter(x=>x.d>=addDays(t,-60)).slice(0,5).map(x=>`<div class="li" data-act="${x.act}" data-id="${x.id}" style="cursor:pointer"><div class="grow"><p>${esc(x.n)}</p><p class="small muted">${wann(x)}</p></div>${x.d<t?'<span class="chip crit">abgelaufen</span>':diff(t,x.d)<=90?'<span class="chip warn">bald</span>':''}</div>`).join(''):`<div class="empty">Noch nichts eingetragen. Ausweis, TÜV oder Garantie anlegen – Kleinkram erinnert rechtzeitig.</div>`,true)}},
 vertraege:{t:'Verträge',ic:'contract',mod:'papier',sz:['b','k'],d:'Fixkosten im Monat und die nächste Kündigungsfrist.',r(sz){const C=(S.contracts||[]).filter(c=>!c.cancelled),t=today(),sum=C.reduce((a,c)=>a+perMonth(c),0);let nx=null;C.forEach(c=>{if(c.offen)return;const I=cInfo(c);if(I.state==='frist'&&I.deadline>=t&&(!nx||I.deadline<nx.d))nx={d:I.deadline,c}});
   if(sz==='k')return wgRow({ic:'contract',l:'Verträge',v:C.length?eur(sum):'–',s:C.length?'im Monat':'noch keine',act:'fn',ds:wgFn('vertraege')});
   return wgRow({ic:'contract',l:'Verträge',v:C.length?`${eur(sum)} im Monat`:'Noch keine Verträge',s:C.length?(nx?esc(`${nx.c.name}: kündbar bis ${fmtDate(nx.d)}`):nTxt(C.length,'Vertrag','Verträge')):'Strom, Handy, Versicherung: Fristen nie mehr verpassen.',act:'fn',ds:wgFn('vertraege'),right:`<span class="wgc-go" aria-hidden="true">${ICON.right}</span>`})}},
 wecker:{t:'Nächster Wecker',ic:'alarm',mod:'wecker',sz:['b','k'],d:'Wann der nächste Wecker klingelt.',r(sz){const nx=typeof wNextAll==='function'?wNextAll():null;
   if(sz==='k')return wgRow({ic:'alarm',l:'Wecker',v:nx?esc(wFmtNext(nx.t)):'aus',s:nx?esc(nx.w.name||wUntil(nx.t)):'kein Wecker gestellt',act:'wecker'});
   return wgRow({ic:'alarm',l:'Nächster Wecker',v:nx?esc(wFmtNext(nx.t)):'Kein Wecker gestellt',s:nx?esc([nx.w.name,wUntil(nx.t)].filter(Boolean).join(' · ')):'Antippen und einen stellen',act:'wecker',right:`<span class="wgc-go" aria-hidden="true">${ICON.right}</span>`})}},
 topf:{t:'Spar-Topf',ic:'coins',mod:'spiel',sz:['b','k'],d:'Vermiedene Mahngebühren und Strafen – das Geld gehört dir.',r(sz){const pot=potNow();
   return wgRow({ic:'coins',l:`Spar-Topf ${new Date().getFullYear()}`,v:eur(pot),s:sz==='k'?'vermiedene Kosten':'vermiedene Kosten, gehören dir',act:'motiv'})}},
 punkte:{t:'Punkte & Titel',ic:'trophy',mod:'spiel',sz:['b','k'],d:'Dein Titel und wie weit es bis zum nächsten ist.',r(sz){const L=level();
   return wgRow({ic:'trophy',l:'Punkte & Titel',v:esc(L.title),s:`${S.points} Punkte${L.next&&sz!=='k'?` · noch ${L.need} bis ${esc(L.next)}`:''}<span class="bar"><i style="width:${Math.round(L.prog*100)}%"></i></span>`,act:'motiv'})}},
 gewerbe:{t:'Gewerbe-Kasse',ic:'case',mod:'gewerbe',sz:['b','k'],d:'Gewinn des Jahres und Umsatz bis zur Kleinunternehmer-Grenze.',r(sz){if(typeof gwYear!=='function')return'';const y=new Date().getFullYear(),Y=gwYear(y),lim=gwLimit(y,Y.ein),p=Math.min(100,Math.round(Y.ein/lim.max*100));
   if(sz==='k')return wgRow({ic:'case',l:`Gewinn ${y}`,v:eur(Y.gewinn),s:`Umsatz ${eur(Y.ein)}`,act:'gwOpen'});
   return wgRow({ic:'case',l:`Gewerbe-Kasse ${y}`,v:`${eur(Y.gewinn)} Gewinn`,s:`Umsatz ${eur(Y.ein)} von ${eur(lim.max)}<span class="bar"><i style="width:${p}%"></i></span>`,act:'gwOpen',cls:p>=90?'crit':''})}},
};
FNI.offen={id:'offen',t:'Unbezahlte Rechnungen',mod:'papier',tab:'ablage',pre:()=>{UI.abl='belege';UI.docFilter='offen'}};  /* nur als Ziel der Widgets */

/* ---------- Aufbau der Startseite ----------
   S.start = { pages:[ {id, name, items:[ {k:'w'|'a', id, sz} ]} ] } · w = Widget (Größe k klein, b breit, g groß), a = App-Symbol */
const stW=(id,sz)=>({k:'w',id,sz:sz||WG[id].sz[0]});const stA=id=>({k:'a',id});
function startVorlage(art){
 if(art==='einfach'){const it=[stW('eine','g')];if(WG.frage)it.push(stW('frage','b'));if(WG.eingang&&mod('papier'))it.push(stW('eingang','b'));it.push(stA('neu'));if(mod('papier'))it.push(stA('scan'));const stp=FNI.stapel&&fnAn(FNI.stapel);if(stp)it.push(stA('stapel'));it.push(stA('kopf'));if(!stp)it.push(stA('aufgaben'));if(WG.schritte)it.push(stW('schritte','g'));return{v:1,art:'einfach',pages:[{id:uid(),name:'Start',items:it}]}}
 /* „voll“: was bisher auf „Heute“ stand, in derselben Reihenfolge – dazu eine Reihe App-Symbole und „Noch zu zahlen“ */
 const it=[stW('kopf','b')];if(S.set.freizeit&&mod('spiel'))it.push(stW('freizeit','b'));it.push(stW('hinweise','g'));if(mod('spiel'))it.push(stW('wochenziele','g'));it.push(stW('eine','g'));if(WG.eingang&&mod('papier'))it.push(stW('eingang','b'));
 ['scan','brief','pdf','wecker','termin','plan','gewerbe','aufraeumen','kopf','aufgabe','punkte'].map(id=>FNI[id]).filter(f=>fnDa(f)&&fnAn(f)).slice(0,4).forEach(f=>it.push(stA(f.id)));
 it.push(stW('routinen','g'));if(mod('papier'))it.push(stW('zahlen','b'));if(mod('haus'))it.push(stW('miete','g'));if(mod('kalender'))it.push(stW('termine','g'),stW('geburtstage','g'));it.push(stW('bald','g'));if(mod('spiel'))it.push(stW('topf','b'));
 return{v:1,art:'voll',pages:[{id:uid(),name:'Start',items:it}]}}
function stFix(){if(!S.start||!Array.isArray(S.start.pages)||!S.start.pages.length)S.start=startVorlage(S.set.tempo==='sanft'&&S.set.einfach?'einfach':'voll');
 S.start.pages.forEach(p=>{p.items=(p.items||[]).filter(it=>it&&(it.k==='a'?FNI[it.id]:WG[it.id]));p.items.forEach(it=>{if(it.k==='w'&&!WG[it.id].sz.includes(it.sz))it.sz=WG[it.id].sz[0]})});return S.start}
const stPages=()=>stFix().pages;
function stPage(){const P=stPages();if(!(UI.pg>=0&&UI.pg<P.length))UI.pg=0;return P[UI.pg]}
const stHat=(k,id,pg)=>(pg||stPage()).items.some(it=>it.k===k&&it.id===id);
function stAdd(k,id,pgi){const P=stPages(),pg=P[pgi>=0?pgi:(UI.pg||0)]||P[0];if(stHat(k,id,pg))return false;pg.items.push(k==='a'?stA(id):stW(id));save();return true}

/* ---------- Dringend: Mahnungen, Fristen, überfällige Mieten. Die Zeile steht fest oben und lässt sich nicht wegräumen. ---------- */
function dringendList(){const t=today(),out=[];
 openTasks().filter(x=>x.due&&x.due<=t).forEach(x=>{const d=x.docId?S.docs.find(q=>q.id===x.docId):null;out.push({k:'task',id:x.id,docId:d?d.id:null,t:x.title,due:x.due,w:(/^Mahnung/.test(x.title)?0:1)})});
 if(mod('haus')&&typeof objs==='function')objs().filter(isRented).forEach(o=>rentOpen(o).filter(r=>r.st==='late').forEach(r=>out.push({k:'rent',id:o.id,m:r.m,t:`Miete ${MON[+r.m.slice(5)-1]}: ${o.name}`,due:rentDue(o,r.m),w:2})));
 return out.sort((a,b)=>a.w-b.w||a.due.localeCompare(b.due))}
function dringendHtml(){const L=dringendList();if(!L.length)return'';const a=L[0],k=diff(today(),a.due);
 return`<button type="button" class="dring" data-act="dringend">${ic('warn',20)}<span class="grow"><b>Dringend</b><span class="dring-t">${esc(a.t)}${k<0?` · ${tageTxt(k)} fällig`:' · heute fällig'}</span></span>${L.length>1?`<span class="dring-n">+${L.length-1}</span>`:''}${ICON.right}</button>`}
function dringendSheet(){const L=dringendList(),t=today();if(!L.length){closeSheet();return}
 sheet(`<h2>Dringend</h2><p class="small muted">Das hat eine Frist, die heute abläuft oder schon vorbei ist. Fang mit dem Obersten an – eins nach dem anderen.</p>
 <div class="card dr-l">${L.map(x=>{const k=diff(t,x.due);const wann=k<0?`${tageTxt(k)} fällig`:'heute fällig';
  return x.k==='rent'?`<div class="dr"><div class="dr-t"><p>${esc(x.t)}</p><p class="small muted">${wann}</p></div><div class="dr-b"><button class="btn sm pri" data-act="rentT" data-id="${x.id}" data-m="${x.m}">Eingegangen</button></div></div>`
  :`<div class="dr"><div class="dr-t" data-act="task" data-id="${x.id}" role="button" tabindex="0"><p>${esc(x.t)}</p><p class="small muted">${wann}</p></div><div class="dr-b">${x.docId?`<button class="btn sm" data-act="doc" data-id="${x.docId}">Rechnung</button>`:`<button class="btn sm" data-act="focus" data-id="${x.id}">5 Min</button>`}<button class="btn sm pri" data-act="done" data-id="${x.id}">Erledigt</button></div></div>`}).join('')}</div>`)}

/* ---------- Ansicht ---------- */
function stItem(it,i,ed){const sel=ed&&ed.sel===i;
 if(it.k==='a'){const f=FNI[it.id];if(!f||!fnDa(f))return'';const an=fnAn(f);if(!an&&!ed)return'';
  return`<div class="si si-a${sel?' sel':''}${an?'':' aus'}" data-i="${i}"${ed?' data-act="seSel"':''}>${appTile(f)}${ed?stGrip():''}</div>`}
 const w=WG[it.id];if(!w)return'';const an=!w.mod||mod(w.mod);let inner='';
 if(an){try{inner=w.r(it.sz)||''}catch(e){try{console.error('Widget',it.id,e)}catch(x){}inner=''}}
 if(!inner&&!ed)return'';
 if(!inner)inner=`<div class="wg-leer">${ic(w.ic,20)}<span class="grow"><b>${esc(w.t)}</b><span class="small muted">${an?'zeigt sich, sobald etwas ansteht':'die Funktion ist ausgeschaltet'}</span></span></div>`;
 return`<div class="si si-${it.sz}${sel?' sel':''}" data-i="${i}" data-wg="${it.id}"${ed?' data-act="seSel"':''}>${inner}${ed?stGrip():''}</div>`}
const stSichtbar=it=>it.k==='a'?fnDa(FNI[it.id]):!!WG[it.id];   /* im Anpassen-Modus zu sehen? */
const stGrip=()=>`<span class="si-grip" data-grip="1" aria-hidden="true">${ic('grip',18)}</span>`;
function vStart(){const P=stPages(),pg=stPage(),ed=UI.edit||null,d=new Date(),hr=d.getHours(),t=today();
 const greet=hr<5?'Gute Nacht':hr<11?'Guten Morgen':hr<17?'Hallo':'Guten Abend';let h='';
 if(ed)h+=`<header class="top"><div class="grow"><div class="date-line">Startseite</div><h1>Anpassen</h1></div><button class="btn pri" data-act="seDone">Fertig</button></header>`;
 else h+=head(`${greet}${S.name?`, ${esc(S.name)}`:''}`,fmtD(t,true)==='heute'?`${WDL[d.getDay()]}, ${d.getDate()}. ${MON[d.getMonth()]}`:fmtD(t,true))+dringendHtml();
 if(P.length>1||ed)h+=`<div class="st-pages" role="tablist" aria-label="Seiten">${P.map((p,i)=>`<button class="chip-btn${i===UI.pg?' on':''}" data-act="stPg" data-i="${i}" role="tab" aria-selected="${i===UI.pg}">${esc(p.name||'Seite '+(i+1))}</button>`).join('')}${ed&&P.length<6?`<button class="chip-btn" data-act="sePgAdd">${ic('plus',14)} Seite</button>`:''}</div>`;
 if(ed)h+=`<div class="row se-pg"><button class="btn sm ghost" data-act="sePgRen">${ic('pencil',15)} Seite umbenennen</button>${P.length>1?`<button class="btn sm ghost danger" data-act="sePgDel">${ic('trash',15)} Seite löschen</button>`:''}</div>
  <p class="small muted se-hint">Tippe etwas an, um es zu verschieben, in der Größe zu ändern oder zu entfernen. Am Griff ${ic('grip',14)} kannst du es ziehen.</p>`;
 else if(!pg.items.some(it=>it.k==='w'&&it.id==='schritte'))h+=tip('start','Das ist deine Startseite. Ganz unten auf <b>Startseite anpassen</b> tippen – dann kannst du Symbole und Widgets verschieben, entfernen oder neue holen.');   /* mit „Erste Schritte“ steht das schon dort */
 const body=pg.items.map((it,i)=>stItem(it,i,ed)).join('');
 h+=`<div class="sg${ed?' edit':''}" id="stGrid">${body}</div>`;
 if(!body.trim())h+=`<div class="empty">${ed?'Diese Seite ist noch leer. Unten auf „Hinzufügen“ tippen.':'Diese Seite ist noch leer.'}</div>`;
 if(ed){const D=stDock();
  h+=`<button class="btn block pri" data-act="seAdd" style="margin-top:16px">${ic('plus',18)} Hinzufügen</button>
  <section class="se-sec"><h3>Leiste</h3><p class="small muted">„Start“ und „Alles“ bleiben. Dazwischen passen bis zu drei Favoriten.</p>
  <div class="se-dock"><span class="se-fix">${ic('dash',20)}<span class="se-l">Start</span></span>${[0,1,2].map(i=>{const f=FNI[D[i]];return`<button class="se-slot${f?'':' leer'}" data-act="seDock" data-i="${i}">${f?ic(f.ic,20)+`<span class="se-l">${esc(f.k||f.t)}</span>`:ic('plus',20)+'<span class="se-l">frei</span>'}</button>`}).join('')}<span class="se-fix">${ic('grid',20)}<span class="se-l">Alles</span></span></div></section>
  <button class="btn block ghost" data-act="seReset" style="margin-top:18px">Zurück zur Vorlage</button><p class="small muted" style="text-align:center;margin-top:8px">Entfernen löscht nie Daten. Alles bleibt unter „Alles“ in der Leiste.</p>${stTools(pg,ed)}`}
 else h+=`<button class="btn block ghost se-open" data-act="seEdit">${ic('sliders',18)} Startseite anpassen</button>`;
 if(mod('papier'))h+=`<input type="file" id="scanInput" accept="image/*" capture="environment" hidden><input type="file" id="scanInputG" accept="image/*" multiple hidden>`;
 return h}

/* ---------- Anpassen ---------- */
const SZN={k:'Klein',b:'Breit',g:'Groß'};
function stTools(pg,ed){const it=pg.items[ed.sel];if(!it)return`<div class="se-tools"><div class="se-tools-in"><p class="small muted grow">Nichts ausgewählt.</p><button class="btn sm pri" data-act="seDone">Fertig</button></div></div>`;
 const name=it.k==='a'?(FNI[it.id].k||FNI[it.id].t):WG[it.id].t,sz=it.k==='w'?WG[it.id].sz:[];
 return`<div class="se-tools"><div class="se-tools-in"><div class="row between"><b class="se-name">${esc(name)}</b><button class="btn sm danger" data-act="seDel">${ic('trash',16)} Entfernen</button></div>
 <div class="row"><button class="btn sm" data-act="seMove" data-n="-1" aria-label="Weiter nach vorn" ${ed.sel>0?'':'disabled'}>${ic('left',18)}</button><button class="btn sm" data-act="seMove" data-n="1" aria-label="Weiter nach hinten" ${ed.sel<pg.items.length-1?'':'disabled'}>${ic('right',18)}</button>
 ${it.k==='w'?`<div class="seg grow" role="group" aria-label="Größe">${['k','b','g'].map(z=>`<button class="${it.sz===z?'on':''}" data-act="seSize" data-z="${z}" ${sz.includes(z)?'':'disabled'}>${SZN[z]}</button>`).join('')}</div>`:'<span class="small muted grow" style="text-align:right">Symbole haben eine feste Größe.</span>'}</div></div></div>`}
function stGesehen(){if(!S.set.tips)S.set.tips={};if(!S.set.tips.start){S.set.tips.start=1;save()}}   /* wer „Anpassen“ einmal geöffnet hat, braucht den Hinweis darauf nicht mehr */
function stEdit(i){closeSheet();stGesehen();UI.edit={sel:i>=0?i:-1};if(UI.tab!=='heute')go('heute');else render();window.scrollTo(0,0)}
function stDone(){UI.edit=null;save();render()}
function stBack(){if(UI.edit&&UI.tab==='heute'){stDone();return true}return false}
function stAddSheet(){const pg=stPage();const row=(k,id,icn,t,sub)=>{const da=stHat(k,id,pg);return`<button class="li set-row${da?' da':''}" data-add="${k}:${id}" ${da?'disabled':''}><span class="set-ic">${ic(icn,20)}</span><div class="grow"><p><b>${esc(t)}</b></p><p class="small muted">${esc(sub)}</p></div><span class="add-ck">${da?ic('check',18):ic('plus',18)}</span></button>`};
 const W=Object.keys(WG).filter(id=>!WG[id].mod||mod(WG[id].mod));
 sheet(`<h2>Hinzufügen</h2><p class="small muted">Antippen legt es ans Ende der Seite „${esc(pg.name)}“. Verschieben kannst du es danach.</p>
 <h3 class="add-h">Widgets <span class="small muted">zeigen etwas an</span></h3><div class="card" style="padding:4px 0">${W.map(id=>row('w',id,WG[id].ic,WG[id].t,WG[id].d)).join('')}</div>
 ${THEMEN.map(([th,name])=>{const L=FN.filter(f=>f.th===th&&fnDa(f)&&fnAn(f));return L.length?`<h3 class="add-h">${esc(name)} <span class="small muted">Symbole</span></h3><div class="card" style="padding:4px 0">${L.map(f=>row('a',f.id,f.ic,f.t,f.n)).join('')}</div>`:''}).join('')}`,s=>{
  s.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{const[k,id]=b.dataset.add.split(':');if(stAdd(k,id)){b.disabled=true;b.classList.add('da');b.querySelector('.add-ck').innerHTML=ic('check',18);haptic(10);if(UI.edit)UI.edit.sel=stPage().items.length-1}});
  sheetClose=()=>render()})}
function stNameSheet(titel,wert,onOk){sheet(`<h2>${esc(titel)}</h2><label class="f">Name der Seite<input class="inp" id="stNm" value="${esc(wert||'')}" maxlength="18" placeholder="z. B. Geld" autofocus></label><button class="btn pri block" id="stNmOk">Speichern</button>`,s=>{const ok=()=>{const v=s.querySelector('#stNm').value.trim();if(!v){toast('Gib der Seite einen Namen.');return}closeSheet();onOk(v)};s.querySelector('#stNmOk').onclick=ok;s.querySelector('#stNm').onkeydown=e=>{if(e.key==='Enter')ok()}})}

/* ---------- Leiste links (seit v1.48): Schmal · Breit · Weg ----------
   Schmal: Symbole mit Namen darunter. Breit: aufgeklappt, mit Suche, Themen und Punkten. Weg: ganz ausgeblendet,
   unten links holen „Menü“ und „Leiste“ sie zurück. „Start“ und „Alles“ stehen fest, dazwischen bis zu drei Favoriten (S.set.dock).
   Gemerkt wird nur Schmal oder Weg (S.set.leiste); Breit ist das aufgeklappte Menü (UI.lsOffen) und klappt nach jeder Wahl wieder zu. */
function stDock(){if(!Array.isArray(S.set.dock))S.set.dock=['kalender','aufgaben','ablage'];return S.set.dock}
function stDockSheet(i){const D=stDock();const L=FN.filter(f=>fnDa(f)&&fnAn(f)&&f.id!=='neu'&&f.id!=='anpassen'&&!(D.includes(f.id)&&D[i]!==f.id));
 sheet(`<h2>Platz ${i+1} in der Leiste</h2><p class="small muted">Was soll hier stehen?</p><div class="card" style="padding:4px 0"><button class="li set-row" data-dk=""><span class="set-ic">${ic('plus',20)}</span><div class="grow"><p><b>Frei lassen</b></p></div></button>
 ${L.map(f=>`<button class="li set-row" data-dk="${f.id}"><span class="set-ic">${ic(f.ic,20)}</span><div class="grow"><p><b>${esc(f.t)}</b></p><p class="small muted">${esc(f.n)}</p></div>${D[i]===f.id?`<span class="chip stamp">jetzt</span>`:''}</button>`).join('')}</div>`,s=>{
  s.querySelectorAll('[data-dk]').forEach(b=>b.onclick=()=>{D[i]=b.dataset.dk||null;save();closeSheet();render()})})}
const lsModus=()=>S.set.leiste==='weg'?'weg':'schmal';
function lsItems(){const D=stDock().map(id=>FNI[id]).filter(f=>f&&fnDa(f)&&fnAn(f)).slice(0,3);
 return[{go:'heute',ic:'dash',t:'Start',on:UI.tab==='heute'},...D.map(f=>({f,on:!!f.tab&&UI.tab===f.tab&&(!f.on||f.on())})),{go:'ich',ic:'grid',t:'Alles',on:UI.tab==='ich'}]}
function lsKnopf(x,cls,kurz){const t=x.f?(kurz?(x.f.k||x.f.t):x.f.t):x.t,inner=`<span class="ls-p">${ic(x.f?x.f.ic:x.ic,22)}</span><span class="ls-l">${esc(t)}</span>`,cur=` aria-current="${x.on?'page':'false'}"`;
 return x.f?fnTag(x.f,cls+(x.on?' on':''),inner,cur):`<button type="button" class="${cls}${x.on?' on':''}" data-act="go" data-to="${x.go}"${cur}>${inner}</button>`}
function lsRing(r,sw,prog){const c=r+sw/2,u=2*Math.PI*r;return`<svg class="ls-ring" viewBox="0 0 ${2*c} ${2*c}" aria-hidden="true"><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".16" stroke-width="${sw}"/><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${u.toFixed(1)}" stroke-dashoffset="${(u*(1-Math.max(0,Math.min(1,prog)))).toFixed(1)}" transform="rotate(-90 ${c} ${c})"/></svg>`}
const lsPunkte=()=>FNI.punkte&&fnDa(FNI.punkte)&&fnAn(FNI.punkte)?FNI.punkte:null;
function lsListe(){const q=String(UI.lsQ||'').trim();
 if(q){const R=fnSuche(q).slice(0,8);return R.length?`<div class="ls-list">${R.map(f=>fnTag(f,'ls-r',`<span class="ls-p">${ic(f.ic,20)}</span><span class="ls-l">${esc(f.t)}</span>`)).join('')}</div>`:`<p class="small muted ls-leer">Dazu finde ich nichts. Versuch ein anderes Wort.</p>`}
 return`<div class="ls-list">${lsItems().map(x=>lsKnopf(x,'ls-r',false)).join('')}</div><button type="button" class="ls-mini" data-act="lsPlaetze">${ic('pencil',16)} Plätze in der Leiste ändern</button>
 <p class="ls-h">Themen</p><div class="ls-list">${THEMEN.map(([th,name])=>{const k=FN.filter(f=>f.th===th&&fnDa(f)).length;return k?`<button type="button" class="ls-r" data-act="lsThema" data-th="${th}"><span class="ls-p">${ic(THIC[th]||'grid',20)}</span><span class="ls-l">${esc(name)}</span><span class="ls-n">${k}</span></button>`:''}).join('')}</div>`}
function lsDrawer(){const lv=level(),pk=lsPunkte(),seg=[['schmal','Schmal','rails'],['breit','Breit','railb'],['weg','Weg','railw']];
 return`<div class="ls-scrim" data-act="lsZu" aria-hidden="true"></div><aside class="ls-dr" role="dialog" aria-modal="true" aria-label="Menü">
 <div class="ls-kopf"><button type="button" class="ls-zu" id="lsZuB" data-act="lsZu" aria-label="Menü schließen">${ic('left',22)}</button><div class="grow"><b>Kleinkram</b><span class="small muted">${S.name?'Hallo '+esc(S.name):'Alles an einem Ort'}</span></div></div>
 <p class="ls-h">Leiste</p><div class="ls-seg" role="radiogroup" aria-label="Ansicht der Leiste">${seg.map(([k,t,i])=>`<button type="button" role="radio" aria-checked="${k==='breit'}" class="${k==='breit'?'on':''}" data-act="lsModus" data-m="${k}">${ic(i,18)}${t}</button>`).join('')}</div>
 <label class="ls-such">${ic('search',20)}<span class="vh">Funktion suchen</span><input id="lsQ" type="search" placeholder="Suchen: kündigen, Strom …" autocomplete="off" enterkeyhint="search"></label>
 <div id="lsErg">${lsListe()}</div><span class="ls-sp"></span>
 ${pk?fnTag(pk,'ls-pkt',`<span class="ls-pr">${lsRing(16,4,lv.prog)}</span><span class="grow"><b>${esc(lv.title)}</b><span class="small muted">${S.points} Punkte${lv.next?' · noch '+lv.need:''}</span></span>${ic('right',18)}`):''}
 </aside>`}
function stNav(){const L=lsItems(),lv=level(),m=lsModus(),edit=!!UI.edit&&UI.tab==='heute',offen=!!UI.lsOffen&&!edit,pk=lsPunkte();
 const n=$('#nav');n.style.gridTemplateColumns='';
 n.innerHTML=`<button type="button" class="ls-b ls-menu" data-act="lsBreit" aria-label="Menü öffnen" aria-expanded="${offen}"><span class="ls-p">${ic('menu',22)}</span><span class="ls-l">Menü</span></button>`
  +`<button type="button" class="ls-b" data-act="lsSuche" aria-label="Suchen"><span class="ls-p">${ic('search',22)}</span><span class="ls-l">Suchen</span></button><span class="ls-tr" aria-hidden="true"></span>`
  +L.map(x=>lsKnopf(x,'ls-b',true)).join('')+'<span class="ls-sp"></span>'
  +(pk?fnTag(pk,'ls-b ls-pk',`<span class="ls-pr">${lsRing(19,4,lv.prog)}<b>${S.points}</b></span><span class="ls-l">Punkte</span>`,` aria-label="Punkte: ${S.points}, ${esc(lv.title)}"`):'')
  +`<button type="button" class="ls-b" data-act="lsModus" data-m="weg" aria-label="Leiste ausblenden"><span class="ls-p">${ic('zu',22)}</span><span class="ls-l">Ausblenden</span></button>`;
 let h=document.getElementById('lsHost');if(!h){h=document.createElement('div');h.id='lsHost';document.body.appendChild(h)}
 h.innerHTML=(m==='weg'&&!offen&&!edit?`<div class="ls-weg" role="group" aria-label="Leiste"><button type="button" data-act="lsBreit" aria-label="Menü öffnen">${ic('menu',22)}<span>Menü</span></button><button type="button" data-act="lsModus" data-m="schmal" aria-label="Schmale Leiste zeigen">${ic('rails',22)}<span>Leiste</span></button></div>`:'')+(offen?lsDrawer():'');
 if(offen){const q=h.querySelector('#lsQ');if(q)q.value=UI.lsQ||''}
 /* Liegt „Rechnung scannen“ in der Leiste oder im Menü, braucht jede Ansicht die (unsichtbare) Datei-Auswahl dazu – nicht nur Start, Ablage und „Alles“ */
 if(mod('papier')&&(L.some(x=>x.f&&x.f.lab)||offen)){if(!document.getElementById('scanInput'))n.insertAdjacentHTML('beforeend','<input type="file" id="scanInput" accept="image/*" capture="environment" hidden>');if(!document.getElementById('scanInputG'))n.insertAdjacentHTML('beforeend','<input type="file" id="scanInputG" accept="image/*" multiple hidden>')}
 const B=document.body.classList;B.toggle('lm-weg',m==='weg');B.toggle('lm-schmal',m!=='weg');B.toggle('lm-offen',offen);B.toggle('st-edit',edit)}
function lsZu(){if(!UI.lsOffen)return;UI.lsOffen=false;UI.lsQ='';stNav();const b=document.querySelector('.nav .ls-menu');if(b&&lsModus()==='schmal')try{b.focus({preventScroll:true})}catch(e){}}
function lsAuf(suche){UI.lsOffen=true;UI.lsQ='';stNav();setTimeout(()=>{const q=document.getElementById(suche?'lsQ':'lsZuB');if(q)try{q.focus({preventScroll:true})}catch(e){}},60)}
function lsSetz(m){if(m==='breit'){if(!UI.lsOffen)lsAuf();return}const vor=lsModus();S.set.leiste=m;UI.lsOffen=false;UI.lsQ='';save();stNav();if(m==='weg'&&vor!=='weg')toast('Leiste ausgeblendet. Unten links holst du sie zurück.')}
function lsPlaetze(){const D=stDock();sheet(`<h2>Plätze in der Leiste</h2><p class="small muted">„Start“ und „Alles“ bleiben. Dazwischen passen bis zu drei Favoriten.</p><div class="card" style="padding:4px 0">${[0,1,2].map(i=>{const f=FNI[D[i]];return`<button class="li set-row" data-pl="${i}"><span class="set-ic">${ic(f?f.ic:'plus',20)}</span><div class="grow"><p><b>Platz ${i+1}</b></p><p class="small muted">${f?esc(f.t):'frei'}</p></div>${ic('right',18)}</button>`}).join('')}</div>`,s=>{
 s.querySelectorAll('[data-pl]').forEach(b=>b.onclick=()=>stDockSheet(+b.dataset.pl))})}
document.addEventListener('input',e=>{if(e.target&&e.target.id==='lsQ'){UI.lsQ=e.target.value;const l=document.getElementById('lsErg');if(l)l.innerHTML=lsListe()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&UI.lsOffen&&!$('#sheetHost').innerHTML){e.preventDefault();lsZu()}});
/* Eine Wahl im aufgeklappten Menü klappt es wieder zu (Datei-Auswahl erst nach dem Öffnen des Dialogs) */
document.addEventListener('click',e=>{if(!UI.lsOffen||!e.target.closest)return;const el=e.target.closest('.ls-dr [data-act], .ls-dr label[for]');if(!el)return;const a=el.dataset.act;if(a==='lsModus'||a==='lsZu'||a==='lsThema')return;
 if(el.tagName==='LABEL')setTimeout(lsZu,0);else lsZu()});

/* ---------- Bedienung ---------- */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;const pg=()=>stPage(),ed=UI.edit;
 switch(a){
 case'fn':fnOpen(el.dataset.fn);break;
 case'dringend':dringendSheet();break;
 case'alleSuche':UI.fnQ='';go('ich');setTimeout(()=>{const q=document.getElementById('fnQ');q&&q.focus()},80);break;
 case'stPg':UI.pg=+el.dataset.i;if(ed)ed.sel=-1;render();window.scrollTo(0,0);break;
 case'seEdit':stEdit(-1);break;
 case'seDone':stDone();break;
 case'seSel':if(ed){const i=+el.dataset.i;ed.sel=ed.sel===i?-1:i;render()}break;
 case'seMove':if(ed){const I=pg().items,i=ed.sel,n=+el.dataset.n<0?-1:1;let j=i+n;while(I[j]&&!stSichtbar(I[j]))j+=n;   /* was hier nicht zu sehen ist, wird übersprungen */
  if(I[i]&&I[j]){const it=I.splice(i,1)[0];I.splice(j,0,it);ed.sel=j;save();render();const q=document.querySelector(`#stGrid [data-i="${j}"]`);q&&q.scrollIntoView({block:'nearest',behavior:'smooth'})}}break;
 case'seSize':if(ed){const it=pg().items[ed.sel];if(it&&it.k==='w'&&WG[it.id].sz.includes(el.dataset.z)){it.sz=el.dataset.z;save();render()}}break;
 case'seDel':if(ed){const I=pg().items;if(I[ed.sel]){I.splice(ed.sel,1);ed.sel=-1;save();render();toast(UI.seDelTipp?'Entfernt.':'Entfernt. Du findest es weiter unter „Alles“ in der Leiste.');UI.seDelTipp=1}}break;
 case'seAdd':stAddSheet();break;
 case'seReset':confirmSheet('Zurück zur Vorlage?','Alle Seiten der Startseite werden neu aufgebaut. Deine Daten bleiben, wie sie sind.','Zurücksetzen',()=>{S.start=startVorlage(S.set.einfach?'einfach':'voll');UI.pg=0;if(UI.edit)UI.edit.sel=-1;save();render();toast('Startseite ist wieder wie am Anfang')});break;
 case'sePgAdd':stNameSheet('Neue Seite','',v=>{stPages().push({id:uid(),name:v,items:[]});UI.pg=stPages().length-1;if(UI.edit)UI.edit.sel=-1;save();render()});break;
 case'sePgRen':stNameSheet('Seite umbenennen',pg().name,v=>{pg().name=v;save();render()});break;
 case'sePgDel':confirmSheet(`Seite „${pg().name}“ löschen?`,'Nur die Seite verschwindet. Deine Daten und alle Funktionen bleiben.','Seite löschen',()=>{stPages().splice(UI.pg,1);UI.pg=Math.max(0,UI.pg-1);if(UI.edit)UI.edit.sel=-1;save();render()},true);break;
 case'seDock':stDockSheet(+el.dataset.i);break;
 case'lsBreit':if($('#sheetHost').innerHTML)closeSheet();lsAuf(false);break;
 case'lsSuche':lsAuf(true);break;
 case'lsZu':lsZu();break;
 case'lsModus':lsSetz(el.dataset.m);break;
 case'lsPlaetze':lsPlaetze();break;
 case'lsThema':{const th=el.dataset.th;UI.lsOffen=false;UI.lsQ='';UI.fnQ='';UI.alleAuf=true;go('ich');setTimeout(()=>{const z=document.getElementById('th-'+th);if(z)z.scrollIntoView({block:'start'})},40);break}}});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.matches&&e.target.matches('[role="button"][data-act]')){e.preventDefault();e.target.click()}});

/* Lang drücken auf der Startseite öffnet „Anpassen“ – wie beim Handy */
let stLP=null,stLPda=false,stSwallow=0;   /* stSwallow: Zeitpunkt, ab dem der direkt folgende Klick (vom Loslassen) verschluckt wird */
document.addEventListener('pointerdown',e=>{stSwallow=0;stLPda=false;   /* neuer Fingerdruck: ein Klick ab jetzt gehört zu ihm und wird nicht mehr verschluckt */
 if(UI.tab!=='heute'||UI.edit||!e.target.closest)return;const si=e.target.closest('#stGrid .si');if(!si||e.target.closest('input,textarea'))return;const x=e.clientX,y=e.clientY,i=+si.dataset.i;
 stLP={x,y,t:setTimeout(()=>{stLP=null;stLPda=true;haptic(18);stGesehen();UI.edit={sel:i};render()},560)}},true);
const stLPx=()=>{if(stLP){clearTimeout(stLP.t);stLP=null}};
document.addEventListener('pointermove',e=>{if(stLP&&(Math.abs(e.clientX-stLP.x)>9||Math.abs(e.clientY-stLP.y)>9))stLPx()},true);
['pointerup','pointercancel'].forEach(n=>document.addEventListener(n,()=>{stLPx();if(stLPda){stLPda=false;stSwallow=Date.now()}},true));
document.addEventListener('scroll',stLPx,true);
document.addEventListener('click',e=>{if(stSwallow&&Date.now()-stSwallow<350){stSwallow=0;e.preventDefault();e.stopPropagation()}},true);
document.addEventListener('contextmenu',e=>{if(UI.tab==='heute'&&e.target.closest&&e.target.closest('#stGrid'))e.preventDefault()});

/* Ziehen am Griff: das Teil wandert mit, die anderen rücken auf */
let stDrag=null;
document.addEventListener('pointerdown',e=>{if(!UI.edit||!e.target.closest)return;const g=e.target.closest('[data-grip]');if(!g)return;const si=g.closest('.si');if(!si)return;e.preventDefault();
 stDrag={el:si,id:e.pointerId,scroll:0,n:0};si.classList.add('zieh');try{g.setPointerCapture(e.pointerId)}catch(x){}});
document.addEventListener('pointermove',e=>{if(!stDrag||e.pointerId!==stDrag.id)return;e.preventDefault();const el=stDrag.el,grid=el.parentElement;
 const o=document.elementFromPoint(e.clientX,e.clientY);const over=o&&o.closest?o.closest('#stGrid .si'):null;
 if(over&&over!==el){const r=over.getBoundingClientRect(),g=grid.getBoundingClientRect();
  /* Erst umsetzen, wenn der Finger die Mitte des anderen Teils überschritten hat – sonst springt es bei ungleich großen Teilen hin und her.
     Breite Teile: Mitte von oben nach unten; Symbole und kleine Widgets: Mitte von links nach rechts. */
  const hinten=r.width>g.width*.6?e.clientY>r.top+r.height/2:e.clientX>r.left+r.width/2,ziel=hinten?over.nextElementSibling:over;   /* das gezogene Teil soll direkt vor „ziel“ stehen */
  if(ziel!==el&&el.nextElementSibling!==ziel){const K=[...grid.children],a=K.indexOf(el),z=ziel?K.indexOf(ziel):K.length;
   /* Die anderen rücken, das gezogene Teil selbst bleibt im Dokument – so behält der Finger den Griff */
   if(a<z)for(let k=a+1;k<z;k++)grid.insertBefore(K[k],el);else{const ref=el.nextElementSibling;for(let k=z;k<a;k++)grid.insertBefore(K[k],ref)}
   stDrag.n++}}
 stDrag.scroll=e.clientY<90?-14:e.clientY>innerHeight-150?14:0;if(stDrag.scroll&&!stDrag.tm)stDrag.tm=setInterval(()=>{if(stDrag&&stDrag.scroll)scrollBy(0,stDrag.scroll)},16)},{passive:false});
let stZuege=0;   /* wie oft beim letzten Ziehen umgesetzt wurde (für den Prüfstand) */
const stDrop=e=>{if(!stDrag||(e.pointerId!==undefined&&e.pointerId!==stDrag.id))return;const el=stDrag.el,grid=el.parentElement;clearInterval(stDrag.tm);stZuege=stDrag.n;stDrag=null;el.classList.remove('zieh');
 const pg=stPage(),alt=pg.items,order=[...grid.children].map(c=>+c.dataset.i).filter(i=>alt[i]),da=new Set(order);
 if(da.size===order.length){const neu=order.map(i=>alt[i]);
  /* Was hier nicht zu sehen ist (die Funktion gibt es auf diesem Gerät nicht), bleibt hinter seinem bisherigen Vorgänger stehen */
  alt.forEach((it,i)=>{if(da.has(i))return;const v=i>0?neu.indexOf(alt[i-1]):-1;neu.splice(v+1,0,it)});
  if(neu.length===alt.length){const sel=alt[+el.dataset.i];pg.items=neu;if(UI.edit)UI.edit.sel=neu.indexOf(sel);save()}}
 stSwallow=Date.now();render()};
document.addEventListener('pointerup',stDrop);document.addEventListener('pointercancel',stDrop);

/* Wischen wechselt die Seite */
let stSw=null;
document.addEventListener('touchstart',e=>{stSw=null;if(UI.tab!=='heute'||UI.edit||stPages().length<2||$('#sheetHost').innerHTML||!e.target.closest||!e.target.closest('#view')||e.target.closest('input,textarea'))return;const t=e.touches[0];stSw={x:t.clientX,y:t.clientY,t:Date.now()}},{passive:true});
document.addEventListener('touchend',e=>{if(!stSw)return;const t=e.changedTouches[0],dx=t.clientX-stSw.x,dy=t.clientY-stSw.y,dt=Date.now()-stSw.t;stSw=null;if(Math.abs(dx)<70||Math.abs(dy)>45||dt>650)return;const n=stPages().length,p=(UI.pg||0)+(dx<0?1:-1);if(p<0||p>=n)return;stLPx();UI.pg=p;render();window.scrollTo(0,0)},{passive:true});

/* ---------- Start: Aufbau anlegen (bisherige Nutzer bekommen ihr „Heute“ als Vorlage) ---------- */
if(S.set.setupDone&&!S.start){S.start=startVorlage('voll');try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
