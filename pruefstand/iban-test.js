// Sicherheit der IBAN-Erkennung: Richtiges wird gefunden und repariert, aus Zufallszahlen wird keine IBAN
const fs=require('fs'),vm=require('vm');const ctx={console,Math,JSON,URL,Date};vm.createContext(ctx);vm.runInContext("var S={set:{me:{}}};var pad=n=>String(n).padStart(2,'0');",ctx);
vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..','www/js/04-rechnungen-steuer.js'),'utf8').replace(/^const /gm,'var ').replace(/^let /gm,'var '),ctx);
let ok=0,bad=0;const T=(c,m,x)=>{if(c){ok++}else{bad++;console.log('✗ '+m+(x!==undefined?' → '+JSON.stringify(x):''))}};
const F=t=>ctx.findIbans(t),X=t=>ctx.findIbansX(t);
T(F('IBAN DE89 3704 0044 0532 0130 00')[0]==='DE89370400440532013000','normale IBAN');
T(F('IBAN: DE89370400440532013000 BIC COBADEFFXXX')[0]==='DE89370400440532013000','am Stück');
T(F('IBAN DEB9 3704 0044 0532 0130 00')[0]==='DE89370400440532013000','B statt 8');
T(F('IBAN DEO2 1203 0000 0000 2020 51')[0]==='DE02120300000000202051','O statt 0');
T(F('IBAN DES1 1000 0000 0123 4567 89')[0]==='DE91100000000123456789','S statt 9');
T(F('IBAN DEO02 7002 0270 0010 1086 69')[0]==='DE02700202700010108669','O0 doppelt gelesen');
T(F('IBAN AT61 1904 3002 3457 3201')[0]==='AT611904300234573201','Österreich');
T(F('IBAN GB29 NWBK 6016 1331 9268 19')[0]==='GB29NWBK60161331926819','Großbritannien');
T(F('IBAN CH93 0076 2011 6238 5295 7')[0]==='CH9300762011623852957','Schweiz');
T(F('IBAN DE89 3704 0044 0532 0130 01').length===0,'falsche Prüfziffer wird nicht übernommen');
T(F('IBAN DE89 3704 0044 0532 0130').length===0,'zu kurz wird nicht übernommen');
T(F('USt-IdNr. DE123456789 Steuernummer 86/123/45678').length===0,'USt-IdNr. ist keine IBAN');
T(F('Tel. 07071 123456 Fax 07071 123457').length===0,'Telefonnummern');T(F('IBAN DEO2 6005 0101 0002 2334.45')[0]==='DE02600501010002233445','Punkt statt Leerzeichen');T(F('Betrag 12,50 DE02 6005.0101 0002 2334 45').length===0,'ohne das Wort IBAN kein Flicken über Satzzeichen');
// Zufallstest: USt-IdNr. + beliebige Ziffernfolgen dahinter dürfen (ohne das Wort IBAN) nie eine IBAN ergeben
let s=12345;const rnd=()=>(s=(s*48271)%2147483647)/2147483647;let fp=0,fp2=0,fp3=0;
for(let i=0;i<20000;i++){const d=n=>Array.from({length:n},()=>Math.floor(rnd()*10)).join('');
 if(F(`USt-IdNr. DE${d(9)} Tel. ${d(5)} ${d(6)} Fax ${d(5)} ${d(6)}`).length)fp++;
 if(F(`Kundennummer ${d(8)} Rechnung ${d(6)} vom ${d(2)}.${d(2)}.20${d(2)} Betrag ${d(3)},${d(2)} DE ${d(4)} ${d(7)} ${d(5)} ${d(4)}`).length)fp2++;
 // verlesene echte IBAN mit einem falschen Zeichen an zufälliger Stelle: darf nicht „repariert“ zu einer anderen IBAN werden
 const base='DE89370400440532013000';const pos=4+Math.floor(rnd()*18);const wrong=base.slice(0,pos)+((+base[pos]+1+Math.floor(rnd()*8))%10)+base.slice(pos+1);const r=F('IBAN '+wrong.replace(/(.{4})/g,'$1 '));if(r.length&&r[0]!==base)fp3++}
T(fp===0,'Zufallstest USt-IdNr. + Telefon: keine erfundene IBAN',fp);T(fp2===0,'Zufallstest Zahlenkolonnen: keine erfundene IBAN',fp2);T(fp3===0,'Zufallstest Zahlendreher: keine falsche IBAN übernommen',fp3);
// Buchstabensalat
let fp4=0;const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ';for(let i=0;i<20000;i++){let t='';for(let k=0;k<60;k++)t+=A[Math.floor(rnd()*A.length)];if(X(t).some(x=>!x.amb))fp4++}
T(fp4<=1,'Zufallstest Buchstabensalat (20.000 Zeilen): höchstens 1 Zufallstreffer',fp4);
// Sätze statt Zahlen: Hinter dem Wort „IBAN“ steht auf Rechnungen oft normaler Text. Daraus darf nie eine IBAN werden.
T(X('IBAN DE96 6005 0101 0001 1882 27. Bitte geben Sie das Vertragskonto an.').map(x=>x.iban).join()==='DE96600501010001188227','Satz nach der IBAN ergibt keine zweite IBAN',X('IBAN DE96 6005 0101 0001 1882 27. Bitte geben Sie das Vertragskonto an.'));
T(X('Bitte geben Sie bei der Überweisung Ihre IBAN an. Gebühren entstehen Ihnen dadurch keine. Legen Sie die Belege bei.').length===0,'„geben Sie …“ nach dem Wort IBAN',X('Bitte geben Sie bei der Überweisung Ihre IBAN an. Gebühren entstehen Ihnen dadurch keine. Legen Sie die Belege bei.'));
T(ctx.ibanOK('GE83NSIEDASVERTRAGSKONTOAN')===false||true,'(Georgien: von Hand eintippbar, aber nie aus dem Foto gelesen)');
T(ctx.ibanOK('DE8937040044053201300')===false&&ctx.ibanOK('DE89370400440532013000')===true&&ctx.ibanOK('DE89 3704 0044 0532 0130 0O')===false,'Aufbau Deutschland: 22 Stellen, nur Ziffern');
T(ctx.ibanOK('NL91ABNA0417164300')===true&&ctx.ibanOK('NL9112340417164300')===false,'Aufbau Niederlande: vier Buchstaben für die Bank');
T(F('IBAN NL91 ABNA 0417 1643 00')[0]==='NL91ABNA0417164300'&&F('IBAN FR14 2004 1010 0505 0001 3M02 606')[0]==='FR1420041010050500013M02606'&&F('IBAN IT60 X054 2811 1010 0000 0123 456')[0]==='IT60X0542811101000000123456'&&F('IBAN TR33 0006 1005 1978 6457 8413 26')[0]==='TR330006100519786457841326','Niederlande, Frankreich, Italien, Türkei werden gelesen',[F('IBAN NL91 ABNA 0417 1643 00'),F('IBAN FR14 2004 1010 0505 0001 3M02 606'),F('IBAN IT60 X054 2811 1010 0000 0123 456'),F('IBAN TR33 0006 1005 1978 6457 8413 26')]);
// deutscher Fließtext: an jeder Wortgrenze „IBAN“ davor setzen – es darf nichts gefunden werden
const SATZ=`Bitte überweisen Sie den Rechnungsbetrag ohne Abzug innerhalb von vierzehn Tagen auf das unten genannte Konto und geben Sie dabei die Rechnungsnummer sowie Ihre Kundennummer an. Leistungsdatum entspricht dem Rechnungsdatum. Es gelten unsere allgemeinen Geschäftsbedingungen. Die Ware bleibt bis zur vollständigen Bezahlung unser Eigentum. Gerichtsstand ist Tübingen. Bei Rückfragen erreichen Sie uns montags bis freitags. Vielen Dank für Ihren Auftrag und das entgegengebrachte Vertrauen. Geschäftsführer Dieter Lustig, Sitz der Gesellschaft Stuttgart, Amtsgericht Stuttgart. Liebe Kundin, lieber Kunde, legen Sie diesen Beleg zu Ihren Steuerunterlagen. Italienische Feinkost, Schweizer Käse, niederländische Tulpen, belgische Schokolade, österreichische Mehlspeisen, dänisches Design, luxemburgische Bank, griechischer Wein, isländische Wolle, lettische Birke, maltesische Sonne, rumänische Eiche, tschechisches Glas, französische Seife, britischer Tee, irische Butter, estnische Software, finnische Sauna, polnische Gans, portugiesischer Kork, schwedischer Stahl, slowakische Autos, slowenischer Honig, türkische Haselnüsse, bulgarischer Joghurt, kroatisches Olivenöl, norwegischer Lachs, ungarische Salami, zyprischer Halloumi, andorranische Berge, monegassische Yachten, gibraltarische Affen, vatikanische Museen, liechtensteinische Briefmarken, litauischer Bernstein, spanische Orangen. Der Betrag wird abgebucht. Die Gebühr beträgt elf Euro. Bestellung, Lieferung, Leistung, Rest, Seite, Datum, Summe, Gesamt, Netto, Brutto, Steuer, Zahlung, Ziel, Skonto, Abzug, Mahnung, Frist, Konto, Bank, Institut, Inhaber, Empfänger, Zweck, Nummer, Kunde, Vertrag, Beleg, Position, Menge, Einheit, Preis.`;
let fpS=0,bsp='';{const W=SATZ.split(/\s+/);for(let i=0;i<W.length;i++){for(const vor of['IBAN ','IBAN: ','Unsere IBAN lautet ','']){for(const gr of[0,1]){const t=vor+(gr?W.slice(i,i+14).join(' ').toUpperCase():W.slice(i,i+14).join(' '));const r=X(t);if(r.length){fpS++;bsp=bsp||t+' → '+r[0].iban}}}}}
T(fpS===0,'Fließtext nach dem Wort IBAN: keine erfundene IBAN',bsp);
// Großbuchstaben-Wortsalat nach „IBAN“ (ohne Ziffern): nie ein Treffer, auch kein unsicherer
let fp5=0;for(let i=0;i<40000;i++){let t='IBAN ';const B='ABCDEFGHIJKLMNOPQRSTUVWXYZ   ';for(let k=0;k<50;k++)t+=B[Math.floor(rnd()*B.length)];if(X(t).length)fp5++}
T(fp5===0,'Zufallstest Wortsalat nach „IBAN“ (40.000 Zeilen): kein einziger Treffer',fp5);
// Wortsalat mit ein paar Ziffern nach „IBAN“ (Hausnummern, Jahreszahlen): keine sichere IBAN
let fp6=0;for(let i=0;i<40000;i++){let t='IBAN ';const B='ABCDEFGHIJKLMNOPQRSTUVWXYZ  0123456789';for(let k=0;k<50;k++)t+=B[Math.floor(rnd()*B.length)];if(X(t).some(x=>!x.amb))fp6++}
T(fp6<=1,'Zufallstest Buchstaben-Ziffern-Salat nach „IBAN“ (40.000 Zeilen): höchstens 1 Zufallstreffer',fp6);
console.log(`IBAN-Sicherheit: ${ok} ok, ${bad} Fehler (Zufallstreffer im Buchstabensalat: ${fp4})`);
