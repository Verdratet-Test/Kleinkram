/* Papier-Stapel und Vorschläge nach dem Ablegen (34-stapel.js), geprüft in einer nachgestellten App-Umgebung:
   Capacitor wird vorgetäuscht, die Texterkennung gibt die gespeicherte Lesung des jeweiligen Testfotos zurück.
   Das prüft den Ablauf (Stapel füllen, Blatt für Blatt, Abhaken erst nach dem Ablegen, Tagesgrenze, Vorschläge) – nicht die Kamera.
   Aufruf: node stapel.js [bilder]     (Server: node srv.js; Testfotos unter foto/) */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const WWW=path.join(__dirname,'..','www');
const {OHNE}=require('./ohne-einfuehrung');
const BILDER=process.argv.includes('bilder'),SHOTS=path.join(__dirname,'shots');if(BILDER)fs.mkdirSync(SHOTS,{recursive:true});
let ok=0,bad=0;const T=(c,m,x)=>{if(c){ok++;console.log('✓ '+m)}else{bad++;console.log('✗ '+m+(x!==undefined?' → '+JSON.stringify(x).slice(0,600):''))}};
const FOTO=n=>path.join(__dirname,'foto',n+'.jpg'),LESUNG=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'e2e-foto',n+'.json'),'utf8'));
const JETZT='2026-03-10T09:00:00';
let ECKEN=0;
(async()=>{const b=await chromium.launch();const fehler=[],fremd=[];
 const seite=async(opt={})=>{const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:BILDER?2:1,serviceWorkers:'block',timezoneId:'Europe/Berlin'});const p=await ctx.newPage();
  p.on('pageerror',e=>{if(!/nicht verfügbar/.test(e.message))fehler.push((opt.name||'')+': '+e.message)});
  p.on('request',q=>{const u=q.url();if(!u.startsWith('http://localhost:8123')&&!u.startsWith('blob:')&&!u.startsWith('data:'))fremd.push(u)});
  await p.clock.install({time:new Date(JETZT)});
  await p.route('**/js/01-grundlagen.js',r=>{const s=fs.readFileSync(path.join(WWW,'js/01-grundlagen.js'),'utf8');const a=s.indexOf('const CAP=(()=>'),e=s.indexOf('\n',a);if(a<0)return r.abort();r.fulfill({body:s.slice(0,a)+'const CAP=window.__CAP;'+s.slice(e),contentType:'text/javascript'})});
  await p.addInitScript(()=>{window.__g=0;window.__CAP={Plugins:{Texterkennung:{erkennen:async()=>{window.__g++;return JSON.parse(JSON.stringify(window.__zeilen||{lines:[]}))}},Scan:{begradigen:async()=>({gefunden:false})}}}});
  await p.goto('http://localhost:8123/');await p.waitForTimeout(700);if(opt.neu)return p;
  await p.evaluate(OHNE);await p.evaluate(t=>{S.set.tempo=t;S.set.tips={start:1,alle:1,ablage:1};save();go('heute')},opt.tempo||'rutsch');return p};
 const shot=async(p,n)=>{if(BILDER)await p.screenshot({path:path.join(SHOTS,'st-'+n+'.png')})};
 const txt=(p,sel)=>p.evaluate(s=>{const e=document.querySelector(s);return e?e.textContent.trim():null},sel);
 const lesung=(p,n)=>p.evaluate(z=>{window.__zeilen=z},LESUNG(n));
 const dazu=async(p,namen)=>{await p.evaluate(()=>{if(!document.getElementById('stFoto'))stapelSheet()});await p.setInputFiles('#stFotoG',namen.map(FOTO));await p.waitForFunction(n=>(S.stapel||[]).length>=n,await p.evaluate(()=>(S.stapel||[]).length)+namen.length,{timeout:20000});await p.waitForTimeout(250)};
 /* ein Blatt lesen lassen: Lesung hinterlegen, Blatt öffnen, „Kleinkram soll es lesen“, warten bis das nächste Fenster da ist */
 const lesen=async(p,name,sel)=>{await lesung(p,name);await p.evaluate(()=>{if(!document.getElementById('stFoto'))stapelSheet()});await p.click('#stNext');await p.waitForSelector('#sbLesen');await p.click('#sbLesen');
  /* wird das Blatt nicht sicher erkannt, fragt Kleinkram nach den Ecken – hier: so übernehmen */
  await p.waitForFunction(s=>!!document.querySelector(s)||!!document.querySelector('#crO'),sel,{timeout:30000});if(await p.$('#crO')){ECKEN++;await p.click('#crO')}
  await p.waitForSelector(sel,{timeout:30000});await p.waitForTimeout(200)};
 let p,r;
 try{
 // ---------- A) Stapel füllen ----------
 p=await seite({name:'A',tempo:'sanft'});
 r=await p.evaluate(()=>({fn:!!FNI.stapel&&fnAn(FNI.stapel),thema:FNI.stapel&&FNI.stapel.th,such:fnSuche('papierberg').map(f=>f.id)[0],such2:fnSuche('post sortieren').map(f=>f.id).includes('stapel'),wg:!!WG.eingang,ein:!!EIN.stapel}));
 T(r.fn&&r.thema==='papiere'&&r.such==='stapel'&&r.such2&&r.wg&&r.ein,'„Papier-Stapel“ steht unter Papiere & Briefe; die Suche findet ihn mit „papierberg“ und „post sortieren“',r);
 await p.evaluate(()=>quickSheet());T(!!await p.$('.ptile[data-act="stapel"]'),'Kachel „Papier-Stapel“ im Plus-Fenster');
 await p.click('.ptile[data-act="stapel"]');await p.waitForTimeout(200);T(await txt(p,'#sheetHost h2')==='Papier-Stapel'&&/Noch liegt nichts im Stapel/.test(await txt(p,'#stL')||''),'… öffnet den leeren Stapel');await shot(p,'01-leer');
 T(await p.evaluate(()=>{const a=document.querySelector('label[for="stFoto"]'),g=document.querySelector('#stFotoG');return!!a&&document.querySelector('#stFoto').getAttribute('capture')==='environment'&&g.multiple&&SCAN_IDS.stFoto===20&&typeof PIC_FN.stFoto==='function'}),'Kamera-Knopf, Galerie mit Mehrfachauswahl, Googles Dokumentenscanner liefert bis zu 20 Seiten als einzelne Blätter');
 await dazu(p,['r5-telekom','kein-beleg-brief','zwei-banken','r5-kassenbon']);
 r=await p.evaluate(async()=>{const L=S.stapel,src=await IDB.get('st-'+L[0].id);const im=await new Promise(z=>{const i=new Image();i.onload=()=>z(i);i.src=src});return{n:L.length,th:L.every(x=>/^data:image\/jpeg/.test(x.th)&&x.th.length<12000),d:L[0].d,gross:Math.max(im.naturalWidth,im.naturalHeight),kacheln:document.querySelectorAll('.st-blatt').length,kopf:document.querySelector('.st-kopf b').textContent}});
 T(r.n===4&&r.th&&r.d==='2026-03-10'&&r.gross>=1200&&r.gross<=2600&&r.kacheln===4&&r.kopf==='4 Blätter warten','Vier Fotos auf einmal: vier Blätter mit kleinem Vorschaubild; das Foto selbst liegt lesbar groß im Bildspeicher',r);await shot(p,'02-vier');
 T(await p.evaluate(()=>S.docs.length===0&&S.tasks.length===0),'Beim Fotografieren wird nichts gefragt und nichts angelegt');
 await p.reload();await p.waitForTimeout(800);await p.evaluate(OHNE);
 T(await p.evaluate(async()=>S.stapel.length===4&&!!(await IDB.get('st-'+S.stapel[3].id))),'Nach einem Neustart ist der Stapel noch da (auch die Fotos)');
 r=await p.evaluate(async()=>{const v=S.stapel.slice();for(let i=S.stapel.length;i<ST_MAX;i++)S.stapel.push({id:'x'+i,d:today(),th:v[0].th});const f=new File([await(await fetch('/t/foto/zwei-banken.jpg')).blob()],'x.jpg',{type:'image/jpeg'});await stapelDazu(f);const n=S.stapel.length,t=document.querySelector('.toast')?document.querySelector('.toast').textContent:'';S.stapel=v;save();return{n,t}});
 T(r.n===40&&/Der Stapel ist voll/.test(r.t),'Bei 40 Blättern ist Schluss – mit klarer Ansage, erst welche durchzugehen',r);
 r=await p.evaluate(async()=>{const f=new File([await(await fetch('/t/foto/zwei-banken.jpg')).blob()],'s.jpg',{type:'image/jpeg'});f._scan=true;await PIC_FN.stFoto([f]);const x=S.stapel[S.stapel.length-1];const d=await stapelDatei(x);const out={scan:x.scan,dscan:d._scan,marke:d._stapel===x.id,typ:d.type};stapelRaus(x.id);save();return out});
 T(r.scan===true&&r.dscan===true&&r.marke&&r.typ==='image/jpeg','Seiten vom Dokumentenscanner gelten als schon zugeschnitten (werden später nicht noch einmal beschnitten)',r);

 // ---------- B) Blatt für Blatt ----------
 await p.evaluate(()=>stapelSheet());await p.click('#stNext');await p.waitForSelector('#sbLesen');
 r=await p.evaluate(()=>({k:document.querySelector('#sheetHost .date-line').textContent,b:[...document.querySelectorAll('#sheetHost .btn')].map(x=>x.textContent.trim())}));
 T(/Blatt 1 von 4/i.test(r.k)&&r.b.join('|')==='Kleinkram soll es lesen|Kaufbeleg: Garantie merken|Nur aufheben|Später|Kann weg','Ein Blatt, eine Frage: lesen lassen, Kaufbeleg, nur aufheben, später oder weg',r);await shot(p,'03-blatt');
 const erste=await p.evaluate(()=>S.stapel[0].id);
 await p.click('#sbSp');await p.waitForTimeout(150);T(await p.evaluate(id=>S.stapel[3].id===id&&S.stapel.length===4,erste),'„Später“ legt das Blatt nach ganz unten');
 await p.evaluate(id=>{const i=S.stapel.findIndex(z=>z.id===id);S.stapel.unshift(S.stapel.splice(i,1)[0]);save();stapelBlatt(id)},erste);
 await p.click('#sbWeg');await p.waitForTimeout(150);T(/Blatt aus dem Stapel löschen\?/.test(await txt(p,'#sheetHost h2')||''),'„Kann weg“ fragt nach, bevor etwas gelöscht wird');
 await p.click('#cNo');await p.waitForTimeout(150);T(await p.evaluate(()=>S.stapel.length===4)&&!!await p.$('#sbLesen'),'Abbrechen: das Blatt bleibt, das Fenster ist wieder da');
 // lesen lassen, dann nicht ablegen → Blatt bleibt im Stapel
 await p.evaluate(()=>closeSheet());await lesen(p,'r5-telekom','#iS');
 r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2').textContent,payee:document.querySelector('#iP').value,a:document.querySelector('#iA').value,g:window.__g}));
 T(r.payee==='Netzeins Deutschland GmbH'&&r.a==='44.95'&&r.g>=1,'„Kleinkram soll es lesen“: erkennt die Rechnung und füllt Empfänger und Betrag',r);await shot(p,'04-rechnung');
 await p.click('.sheet-x');await p.waitForTimeout(250);T(/nicht abgelegt/.test(await txt(p,'#sheetHost h2')||''),'Fenster geschlossen, ohne abzulegen: Kleinkram fragt nach');
 await p.click('#cOk');await p.waitForTimeout(200);T(await p.evaluate(id=>S.stapel.length===4&&S.stapel[0].id===id&&S.docs.length===0,erste),'Verworfen: das Blatt liegt weiter im Stapel – abgehakt wird erst, was abgelegt ist');
 // lesen lassen, mit der anderen Texterkennung neu lesen, dann ablegen → genau ein Blatt weniger
 await lesen(p,'r5-telekom','#iS');
 if(await p.$('#iOcr')){await p.evaluate(()=>{S.ocrReady=true});const g0=await p.evaluate(()=>window.__g);await p.route('**/lib/tess/**',q=>q.abort());await p.evaluate(()=>document.querySelector('#iOcr').click());await p.waitForFunction(g=>window.__g>g&&!!document.querySelector('#iS'),g0,{timeout:40000});await p.waitForTimeout(300);await p.unroute('**/lib/tess/**');
  T(await p.evaluate(()=>!!document.querySelector('#iP')),'„Neu lesen“ aus der Rechnung heraus: das Fenster kommt wieder');}
 await p.click('#iS');await p.waitForTimeout(1300);
 r=await p.evaluate(()=>({stapel:S.stapel.length,docs:S.docs.map(d=>d.kind+'|'+d.payee+'|'+d.hasImg),bezahlt:S.docs[0]&&S.docs[0].paid,task:S.tasks.filter(t=>t.docId).map(t=>t.title),tag:S.stapelTag,h:document.querySelector('#sheetHost h2')&&document.querySelector('#sheetHost h2').textContent,art:document.querySelector('#vtT')&&document.querySelector('#vtT').value}));
 T(r.stapel===3&&r.docs.join()==='rechnung|Netzeins Deutschland GmbH|true'&&r.task.length===(r.bezahlt?0:1)&&r.tag.n===1,'Abgelegt: Rechnung mit Foto in der Ablage (Lastschrift, also keine Zahl-Aufgabe), genau ein Blatt weniger – auch nach „neu lesen“',r);

 // ---------- C) Vorschlag: als Vertrag merken ----------
 T(r.h==='Kommt das regelmäßig?'&&r.art==='handy','Danach der Vorschlag: „Kommt das regelmäßig?“ – Art „Handy“ ist vorgewählt',r);await shot(p,'05-vorschlag');
 await p.click('#vtJa');await p.waitForTimeout(500);
 r=await p.evaluate(()=>({c:S.contracts.map(c=>[c.name,c.anbieter,c.typ,c.betrag,!!c.offen,c.beginn].join('|')),t:S.tasks.filter(t=>t.cid).length,h:document.querySelector('#sheetHost h2')&&document.querySelector('#sheetHost h2').textContent}));
 T(r.c.join()==='Handy|Netzeins Deutschland GmbH|handy|44.95|true|'&&r.t===0,'„Als Vertrag merken“: Anbieter und Monatsbetrag stehen drin, der Beginn bleibt offen – keine erfundene Kündigungsfrist',r);
 T(r.h==='Papier-Stapel','… und es geht zurück zum Stapel',r.h);
 // Brief
 await lesen(p,'kein-beleg-brief','#dS');
 r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2').textContent,t:document.querySelector('#dT').value,bild:!document.querySelector('#dI').hidden}));
 T(r.h==='Dokument ablegen'&&r.t==='Hausverwaltung Sonnenhof'&&r.bild,'Ein Brief wird als Dokument erkannt; als Titel ist der Absender vorgeschlagen',r);
 await p.click('#dS');await p.waitForTimeout(1300);
 r=await p.evaluate(()=>({stapel:S.stapel.length,docs:S.docs.map(d=>d.kind+'|'+d.title).join(),tag:S.stapelTag.n,h:document.querySelector('#sheetHost h2')&&document.querySelector('#sheetHost h2').textContent}));
 T(r.stapel===2&&/dokument\|Hausverwaltung Sonnenhof/.test(r.docs)&&r.tag===2&&r.h==='Papier-Stapel','Abgelegt: ein Blatt weniger, kein Vorschlag (war keine Rechnung), zurück zum Stapel',r);
 // Kaufbeleg
 await p.click('#stNext');await p.waitForSelector('#sbBeleg');await p.click('#sbBeleg');await p.waitForFunction(()=>{const i=document.querySelector('#wI');return i&&!i.hidden&&i.src.length>1000},null,{timeout:20000});
 T(await txt(p,'#sheetHost h2')==='Garantie erfassen','„Kaufbeleg“: das Garantie-Fenster öffnet mit dem Foto des Blatts');await shot(p,'06-garantie');
 await p.click('#wSave');T(await p.evaluate(()=>S.stapel.length===2&&!(S.warranties||[]).length),'Ohne Namen wird nichts gespeichert – das Blatt bleibt');
 await p.fill('#wN','Kaffeemaschine');await p.click('#wSave');await p.waitForTimeout(1300);
 r=await p.evaluate(async()=>({stapel:S.stapel.length,w:S.warranties.map(w=>w.name+'|'+w.hasImg).join(),bild:!!(await IDB.get('w-'+S.warranties[0].id)),tag:S.stapelTag.n,satt:!!document.querySelector('#sheetHost .banner'),knopf:document.querySelector('#stNext')&&document.querySelector('#stNext').textContent.trim()}));
 T(r.stapel===1&&r.w==='Kaffeemaschine|true'&&r.bild,'Garantie mit Beleg-Foto gespeichert, Blatt abgehakt',r);

 // ---------- D) Tagesgrenze im langsamen Tempo ----------
 T(r.tag===3&&r.satt&&r.knopf==='Trotzdem weitermachen','Langsames Tempo: nach drei Blättern „Genug für heute“ – der Rest wartet',r);await shot(p,'07-genug');
 await p.evaluate(()=>{closeSheet();S.start=startVorlage('einfach');save();go('heute')});
 r=await p.evaluate(()=>({w:document.querySelector('[data-act="stapelAuf"]')&&document.querySelector('[data-act="stapelAuf"]').textContent,sym:!!document.querySelector('#stGrid [data-fn="stapel"]'),items:S.start.pages[0].items.map(i=>i.id).join()}));
 T(/Ein Blatt wartet/.test(r.w||'')&&/Für heute geschafft/.test(r.w||'')&&r.sym&&r.items==='eine,frage,eingang,neu,scan,stapel,kopf,schritte','Einfache Startseite: Widget „Papier-Stapel“ (ein Blatt wartet, für heute geschafft) und Symbol „Stapel“',r);await shot(p,'08-start');
 await p.click('[data-act="stapelAuf"]');await p.waitForTimeout(200);await p.click('#stNext');await p.waitForSelector('#sbAb');T(true,'„Trotzdem weitermachen“ geht – die Grenze ist ein Angebot, kein Verbot');
 await p.click('#sbAb');await p.waitForTimeout(150);await p.fill('#saT','Elektriker');await p.click('#saOk');await p.waitForTimeout(1300);
 r=await p.evaluate(async()=>{const d=S.docs.find(x=>x.title==='Elektriker');return{stapel:S.stapel.length,d:d&&d.kind+'|'+d.hasImg,bild:d&&!!(await IDB.get(d.id)),toast:document.querySelector('.toast')?document.querySelector('.toast').textContent:'',sheet:!!document.querySelector('#sheetHost').innerHTML,w:!!document.querySelector('[data-act="stapelAuf"]')}});
 T(r.stapel===0&&r.d==='dokument|true'&&r.bild&&/Stapel geschafft/.test(r.toast)&&!r.sheet&&!r.w,'„Nur aufheben“: mit Stichwort in der Ablage; der Stapel ist leer, das Widget verschwindet',r);
 await p.clock.setSystemTime(new Date('2026-03-11T08:00:00'));await dazu(p,['zwei-banken']);
 T(await p.evaluate(()=>stHeute().n===0&&!document.querySelector('#sheetHost .banner')&&/heute 0 von 3/.test(document.querySelector('.st-kopf').textContent)),'Am nächsten Tag zählt die Grenze wieder von vorn');
 // ---------- E) Vorschläge: wann ja, wann nein ----------
 await lesen(p,'zwei-banken','#iS');await p.click('#iS');await p.waitForTimeout(1400);
 T(await p.evaluate(()=>S.stapel.length===0&&!document.querySelector('#vtT')&&!document.querySelector('#gtJa')&&S.docs.some(d=>d.payee==='Elektro Brenner GmbH')),'Handwerker-Rechnung: kein Vorschlag (kein laufender Vertrag, kein Gerät)');
 await p.evaluate(()=>closeSheet());
 // dieselbe Rechnung noch einmal von Hand: Anbieter ist schon als Vertrag bekannt → kein Vorschlag
 const rechnung=(p,d)=>p.evaluate(d=>{closeSheet();invoiceSheet(Object.assign({amount:0,iban:'',ref:'',due:'',raw:''},d),null,'ocr')},d);
 await rechnung(p,{payee:'Netzeins Deutschland GmbH',amount:44.95,raw:'Mobilfunk Rechnung'});await p.click('#iS');await p.waitForTimeout(1300);
 T(await p.evaluate(()=>!document.querySelector('#vtT')&&S.contracts.length===1),'Anbieter ist schon als Vertrag gemerkt: kein zweiter Vorschlag');
 // vorgemerkter Vertrag ohne Anbieter (aus der Einführung) → „gehört das dazu?“
 await p.evaluate(()=>{einVertrag(2)});await rechnung(p,{payee:'Stadtwerke Tübingen GmbH',amount:86,raw:'Abschlag Stromlieferung Zählernummer 1ESY'});await p.click('#iS');await p.waitForTimeout(1300);
 r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2')&&document.querySelector('#sheetHost h2').textContent,t:document.querySelector('#sheetHost p').textContent,k:document.querySelector('#vtJa')&&document.querySelector('#vtJa').textContent}));
 T(r.h==='Gehört das zu deinem Vertrag?'&&/„Strom“ schon vorgemerkt/.test(r.t)&&r.k==='Eintragen','Vorgemerkter Vertrag „Strom“ ohne Anbieter: Kleinkram fragt, ob die Stadtwerke dazugehören',r);await shot(p,'09-ergaenzen');
 await p.click('#vtJa');await p.waitForTimeout(400);r=await p.evaluate(()=>S.contracts.filter(c=>c.typ==='strom').map(c=>[c.name,c.anbieter,c.betrag,!!c.offen].join('|')));
 T(r.join()==='Strom|Stadtwerke Tübingen GmbH|0|true','„Eintragen“ ergänzt den Anbieter (kein zweiter Vertrag; Abschlag wird nicht als Monatspreis geraten)',r);
 // Nein, danke → für diesen Absender nie wieder
 await rechnung(p,{payee:'Allianz Versicherungs-AG',amount:120});await p.click('#iS');await p.waitForTimeout(1300);T(await p.evaluate(()=>document.querySelector('#vtT')&&document.querySelector('#vtT').value==='versicherung'),'Versicherer: Vorschlag mit Art „Versicherung“');
 await p.click('#vtNein');await p.waitForTimeout(200);await rechnung(p,{payee:'Allianz Versicherungs-AG',amount:120});await p.click('#iS');await p.waitForTimeout(1300);
 T(await p.evaluate(()=>!document.querySelector('#vtT')&&!S.contracts.some(c=>/Allianz/.test(c.anbieter))),'„Nein, danke“: kein Vertrag, und bei diesem Absender fragt Kleinkram nicht noch einmal');
 // Art lässt sich vor dem Merken ändern; Fenster einfach schließen ist auch in Ordnung
 await rechnung(p,{payee:'Stadtwerke Reutlingen',amount:70,raw:'Jahresabrechnung Erdgas Gasverbrauch'});await p.click('#iS');await p.waitForTimeout(1300);
 T(await p.evaluate(()=>document.querySelector('#vtT').value==='gas'),'Stadtwerke mit Gas-Abrechnung: Art „Gas“ ist vorgewählt');
 await p.selectOption('#vtT','sonstig');await p.click('#vtJa');await p.waitForTimeout(300);T(await p.evaluate(()=>S.contracts.some(c=>c.typ==='sonstig'&&c.anbieter==='Stadtwerke Reutlingen'&&c.offen)),'Die Art lässt sich vor dem Merken ändern');
 await rechnung(p,{payee:'McFit GmbH',amount:24.9});await p.click('#iS');await p.waitForTimeout(1300);await p.click('.sheet-x');await p.waitForTimeout(200);
 T(await p.evaluate(()=>!document.querySelector('#sheetHost').innerHTML&&!S.contracts.some(c=>/McFit/.test(c.anbieter))),'Vorschlag einfach schließen: nichts wird angelegt');
 // bestehende Rechnung bearbeiten → kein Vorschlag
 r=await p.evaluate(async()=>{const d=S.docs.find(x=>x.payee==='McFit GmbH');d.tipp=0;docSheet(d.id);await new Promise(z=>setTimeout(z,300));document.querySelector('#iS').click();await new Promise(z=>setTimeout(z,1300));return!!document.querySelector('#vtT')});
 T(r===false,'Eine schon abgelegte Rechnung ändern löst keinen Vorschlag aus');
 // Garantie
 await rechnung(p,{payee:'MediaMarkt Tübingen',amount:499});await p.click('#iS');await p.waitForTimeout(1300);
 T(await txt(p,'#sheetHost h2')==='War da ein Gerät dabei?','Elektromarkt: „War da ein Gerät dabei?“');await shot(p,'10-garantie-vorschlag');
 await p.click('#gtJa');await p.waitForSelector('#wN');r=await p.evaluate(()=>({s:document.querySelector('#wS').value,pr:document.querySelector('#wP').value}));
 T(r.s==='MediaMarkt Tübingen'&&r.pr==='499','„Garantie merken“: Händler und Preis sind schon eingetragen',r);
 await p.fill('#wN','Fernseher');await p.click('#wSave');await p.waitForTimeout(600);T(await p.evaluate(()=>S.warranties.some(w=>w.name==='Fernseher'&&w.shop==='MediaMarkt Tübingen'&&+w.price===499)),'Garantie gespeichert');
 // abschalten und wieder einschalten
 await rechnung(p,{payee:'Vodafone GmbH',amount:39.99});await p.click('#iS');await p.waitForTimeout(1300);await p.click('#vtNie');await p.waitForTimeout(300);
 T(await p.evaluate(()=>S.set.tipps===false),'„Solche Vorschläge nicht mehr zeigen“ schaltet sie ab');
 await rechnung(p,{payee:'Telekom Deutschland GmbH',amount:44.95});await p.click('#iS');await p.waitForTimeout(1300);T(await p.evaluate(()=>!document.querySelector('#vtT')),'… dann kommt keiner mehr');
 await p.evaluate(()=>tempoSheet());T(await p.evaluate(()=>{const s=document.querySelector('#tpTipp');return!!s&&!s.checked}),'Unter „Einführung & Tempo“ steht der Schalter dafür');
 await p.evaluate(()=>{document.querySelector('#tpTipp').click();closeSheet()});await rechnung(p,{payee:'Congstar GmbH',amount:15});await p.click('#iS');await p.waitForTimeout(1300);T(await p.evaluate(()=>!!document.querySelector('#vtT')),'Eingeschaltet: Vorschläge kommen wieder');
 await p.evaluate(()=>closeSheet());

 // ---------- F) Der Stapel und alles andere stören sich nicht ----------
 await dazu(p,['r5-telekom','kein-beleg-brief']);await p.evaluate(()=>closeSheet());
 r=await p.evaluate(async()=>{const vor=S.stapel.length,d=S.docs.length;window.__zeilen=null;const f=new File([await(await fetch('/t/foto/zwei-banken.jpg')).blob()],'x.jpg',{type:'image/jpeg'});scanFile(f);for(let i=0;i<80&&!document.querySelector('#iS');i++)await new Promise(z=>setTimeout(z,250));const da=!!document.querySelector('#iS');if(da){document.querySelector('#iP').value='Test GmbH';document.querySelector('#iA').value='10';document.querySelector('#iS').click();await new Promise(z=>setTimeout(z,1200))}return{da,vor,nach:S.stapel.length,docs:S.docs.length-d}});
 T(r.da&&r.vor===2&&r.nach===2&&r.docs===1,'Eine normale Rechnung scannen, während Blätter warten: der Stapel bleibt unberührt',r);
 await p.evaluate(()=>closeSheet());
 r=await p.evaluate(async()=>{const j=JSON.parse(await fullBackup());const k=Object.keys(j._imgs).filter(x=>x.startsWith('st-'));const id=S.stapel[0].id;IDB.del('st-'+id);IDB.mem.delete('st-'+id);const weg=!(await IDB.get('st-'+id));applyBackup(JSON.stringify(j));await new Promise(z=>setTimeout(z,300));return{k:k.length,n:j.stapel.length,weg,wieder:!!(await IDB.get('st-'+id)),stapel:S.stapel.length}});
 T(r.k===2&&r.n===2&&r.weg&&r.wieder&&r.stapel===2,'Sicherung: die Fotos im Stapel sind dabei und kommen beim Einspielen zurück',r);
 r=await p.evaluate(async()=>{const x=S.stapel[0];IDB.del('st-'+x.id);IDB.mem.delete('st-'+x.id);stapelBlatt(x.id);await new Promise(z=>setTimeout(z,200));document.querySelector('#sbLesen').click();await new Promise(z=>setTimeout(z,400));const t=document.querySelector('.toast')?document.querySelector('.toast').textContent:'';return{t,offen:!!document.querySelector('#sbLesen'),n:S.stapel.length}});
 T(/nicht mehr da/.test(r.t)&&r.offen&&r.n===2,'Fehlt das Foto zu einem Blatt, sagt Kleinkram das – nichts stürzt ab',r);
 await p.click('#sbWeg');await p.click('#cOk');await p.waitForTimeout(200);T(await p.evaluate(()=>S.stapel.length===1),'… und das Blatt lässt sich aus dem Stapel nehmen');
 await p.context().close();
 // schnelles Tempo: keine Tagesgrenze
 p=await seite({name:'F2',tempo:'rutsch'});await dazu(p,['zwei-banken']);
 r=await p.evaluate(()=>{S.stapelTag={d:today(),n:7};stapelSheet();return{satt:!!document.querySelector('#sheetHost .banner'),k:document.querySelector('.st-kopf').textContent,w:WG.eingang.r('b').replace(/<[^>]+>/g,' ')}});
 T(!r.satt&&!/von 3/.test(r.k)&&/Blatt für Blatt durchgehen/.test(r.w),'Im schnellen Tempo gibt es keine Tagesgrenze',r);await p.context().close();

 // ---------- G) Einführung, Frage des Tages, Hinweis für bisherige Nutzer ----------
 p=await seite({name:'G',neu:true});await p.click('#suF');await p.click('#suF');await p.click('[data-pfad="sanft"]');await p.click('#suF');
 T(!!await p.$('[data-eine="stapel"]')&&/Ein ganzer Stapel Papier/.test(await txt(p,'[data-eine="stapel"]')||''),'Langsames Tempo: „Ein ganzer Stapel Papier“ steht als erste Sache zur Wahl');
 await p.click('[data-eine="stapel"]');await p.click('#suF');await p.click('#suF');await p.waitForTimeout(800);
 r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2')&&document.querySelector('#sheetHost h2').textContent,n:document.querySelectorAll('#sheetHost .ein-s li').length,k:document.querySelector('#einLos')&&document.querySelector('#einLos').textContent.trim(),start:S.start.pages[0].items.map(i=>i.id).join()}));
 T(r.h==='Papier-Stapel'&&r.n===3&&r.k==='Stapel öffnen'&&r.start==='eine,frage,eingang,neu,scan,stapel,kopf,schritte','Nach der Einführung erklärt sich der Stapel in drei Schritten; auf der Startseite liegt das Symbol dazu',r);await shot(p,'11-erklaerung');
 await p.click('#einLos');await p.waitForTimeout(200);T(await txt(p,'#sheetHost h2')==='Papier-Stapel'&&!!await p.$('#stFoto'),'„Stapel öffnen“ führt zum Fotografieren');await p.evaluate(()=>closeSheet());
 r=await p.evaluate(()=>{const I=S.intro;I.frageTag='';FRAGEN.forEach(f=>{if(f.id!=='stapel')I.fragen[f.id]={a:'nein',d:today()}});go('heute');const q=document.querySelector('.fq-q').textContent,k=document.querySelector('[data-act="fqA"][data-a="tun"]').textContent;document.querySelector('[data-act="fqA"][data-a="tun"]').click();return{q,k,h:document.querySelector('#sheetHost h2')&&document.querySelector('#sheetHost h2').textContent}});
 T(r.q==='Liegt bei dir ein Stapel Papier herum?'&&r.k==='Jetzt abfotografieren'&&r.h==='Papier-Stapel','Frage des Tages: „Liegt bei dir ein Stapel Papier herum?“ – ein Tipp öffnet den Stapel',r);
 await dazu(p,['zwei-banken']);await p.evaluate(()=>{closeSheet();go('heute')});
 T(await p.evaluate(()=>!!document.querySelector('.es-r[data-k="foto"]')&&document.querySelector('.es-r[data-k="foto"]').classList.contains('ok')),'Erste Schritte: ein Blatt im Stapel zählt als „fotografiert“');
 await p.evaluate(()=>{go('ich')});T(await p.evaluate(()=>[...document.querySelectorAll('#fnList .fr-t b')].map(e=>e.textContent).includes('Papier-Stapel')),'Einfache Ansicht in „Alles“: der Stapel gehört zum Anfang');
 await p.context().close();
 // bisheriger Nutzer: Hinweis
 p=await seite({name:'G2'});r=await p.evaluate(()=>{S.set.neu=NEU.map(x=>x.id).filter(x=>x!=='stapel');save();neuZeigen();   /* alles gesehen außer dem Stapel (seit v1.48 gibt es weitere Hinweise) */const h=document.querySelector('#sheetHost h2')&&document.querySelector('#sheetHost h2').textContent;const k=document.querySelector('#sheetHost .stack .btn.pri');const kt=k&&k.textContent;k&&k.click();return{h,kt,nach:document.querySelector('#sheetHost h2')&&document.querySelector('#sheetHost h2').textContent,start:S.start?S.start.pages[0].items.map(i=>i.id).join():''}});
 T(r.h==='Neu: Papier-Stapel'&&r.kt==='Stapel ansehen'&&r.nach==='Papier-Stapel','Bisherige Nutzer: einmaliger Hinweis „Neu: Papier-Stapel“, der Knopf öffnet ihn',r);
 await p.context().close();
 T(ECKEN>0,'Wird ein Blatt aus dem Stapel nicht sicher erkannt, fragt Kleinkram nach den Ecken (wie beim Rechnung-Scannen) – kam '+ECKEN+'-mal vor');
 T(fehler.length===0,'Keine Fehler in der Seite',fehler);T(fremd.length===0,'Kein Aufruf an fremde Server',fremd.slice(0,5));
 }catch(e){bad++;console.log('ABBRUCH '+(e&&e.stack||e).toString().slice(0,800))}
 console.log(ok+' ok, '+bad+' Fehler');await b.close();process.exit(bad?1:0)})();
