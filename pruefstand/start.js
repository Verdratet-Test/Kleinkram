// Freie Startseite, „Alle Funktionen“, Dringend-Zeile, Leiste (v1.45, Leiste links seit v1.48 – eigene Prüfungen in leiste.js) – Prüfungen im Browser.
// Aufruf: node start.js [bilder]   (mit „bilder“ entstehen zusätzlich Bildschirmfotos in ./shots/; die Uhr steht fest auf dem 13.12.2026)
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const BILDER=process.argv.includes('bilder');const B='http://localhost:8123';const JETZT='2026-12-13T10:00:00';
let ok=0,bad=0;const T=(c,m,x)=>{if(c){ok++;console.log('✓ '+m)}else{bad++;console.log('✗ '+m+(x!==undefined?' → '+JSON.stringify(x).slice(0,500):''))}};
// Beispiel-Daten: ein Haushalt mit allem, damit jedes Widget etwas zu zeigen hat
const {SEED}=require('./start-daten');const {OHNE}=require('./ohne-einfuehrung');
(async()=>{const b=await chromium.launch();
 const seite=async(opt={})=>{const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,serviceWorkers:'block',timezoneId:'Europe/Berlin',colorScheme:opt.dunkel?'dark':'light',hasTouch:!!opt.touch});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>{if(m.type()==='error')p.errs.push('console: '+m.text())});
  await p.clock.install({time:new Date(JETZT)});   /* feste Uhr: Was „überfällig“ ist (z. B. die Miete des laufenden Monats), hängt sonst vom Tag ab, an dem die Prüfung läuft */
  await p.goto(B+'/');await p.waitForTimeout(500);await p.evaluate(OHNE);if(opt.seed!==false)await p.evaluate(SEED);await p.waitForTimeout(150);return p};
 const shot=async(p,n)=>{if(!BILDER)return;fs.mkdirSync(path.join(__dirname,'shots'),{recursive:true});await p.screenshot({path:path.join(__dirname,'shots',n+'.png'),fullPage:true})};

 // ---------- A) Startseite aus der Vorlage ----------
 let p=await seite();
 let r=await p.evaluate(()=>({tab:UI.tab,items:S.start.pages[0].items.map(i=>i.k+':'+i.id+(i.sz?'/'+i.sz:'')),sichtbar:[...document.querySelectorAll('#stGrid .si')].map(e=>e.dataset.wg||'app'),h1:document.querySelector('h1').textContent,nav:[...document.querySelectorAll('#nav [aria-current]')].map(e=>e.textContent.trim())}));
 T(r.tab==='heute'&&/Erika/.test(r.h1)&&r.items.length>=12,'Startseite steht: Begrüßung und Vorlage aus dem bisherigen „Heute“',r);
 T(['kopf','freizeit','wochenziele','eine','routinen','zahlen','miete','termine','geburtstage','bald','topf'].every(w=>r.sichtbar.includes(w))&&r.sichtbar.filter(x=>x==='app').length===4,'Alle bisherigen Abschnitte sind als Widgets da, dazu vier Symbole und „Noch zu zahlen“',r.sichtbar);
 T(JSON.stringify(r.nav)===JSON.stringify(['Start','Kalender','Aufgaben','Ablage','Alles']),'Leiste: Start · Kalender · Aufgaben · Ablage · Alles',r.nav);
 await shot(p,'01-start');
 // Dringend
 r=await p.evaluate(()=>{const d=document.querySelector('.dring');return d?d.textContent:''});
 const DL=await p.evaluate(()=>dringendList().map(x=>x.t));
 T(/Dringend/.test(r)&&/Mahnung: Elektro Brenner/.test(r)&&DL[0].startsWith('Mahnung')&&DL.some(x=>/Steuererklärung/.test(x))&&DL.filter(x=>/^Miete/.test(x)).length===2&&!DL.some(x=>/Stadtwerke|Keller/.test(x))&&r.includes('+'+(DL.length-1)),'Dringend-Zeile: Mahnung zuerst; dazu, was heute fällig oder überfällig ist (Steuererklärung, zwei Mieten) – nichts ohne Frist',DL);
 await p.click('.dring');r=await p.evaluate(()=>document.querySelector('#sheetHost').textContent);T(/Mahnung: Elektro Brenner/.test(r)&&/Steuererklärung/.test(r)&&/Miete/.test(r)&&/Eingegangen/.test(r),'Dringend-Fenster listet alle drei mit Knöpfen');await shot(p,'02-dringend');
 await p.evaluate(()=>{closeSheet();S.tasks.filter(x=>x.due&&x.due<=today()).forEach(x=>x.done=today());S.objects[0].payments={};const t=today();[0,1,2].forEach(k=>{S.objects[0].payments[addMonths(t.slice(0,8)+'01',-k).slice(0,7)]=t});save();render()});
 T(await p.evaluate(()=>!document.querySelector('.dring')),'Nichts mehr fällig → Zeile verschwindet von selbst');
 await p.evaluate(SEED);

 // ---------- B) Jedes Widget in jeder Größe, mit Daten und ohne ----------
 r=await p.evaluate(()=>{const out=[];const lauf=mit=>{Object.keys(WG).forEach(id=>WG[id].sz.forEach(sz=>{S.start={v:1,pages:[{id:'x',name:'Start',items:[{k:'w',id,sz}]}]};UI.pg=0;let err='';try{WG[id].r(sz)}catch(e){err=String(e&&e.message||e)}render();const el=document.querySelector('#stGrid .si');const b=el?el.getBoundingClientRect():null;
   if(err)out.push(id+'/'+sz+': '+err);else if(mit&&!el&&!WG[id].auto)out.push(id+'/'+sz+': leer');else if(el&&(b.width<60||b.height<30||el.scrollWidth>el.clientWidth+2))out.push(id+'/'+sz+': Maß '+Math.round(b.width)+'×'+Math.round(b.height)+' sw'+el.scrollWidth)}))};
  lauf(true);const voll=Object.keys(WG).length;
  // ohne Daten
  S.tasks=[];S.events=[];S.docs=[];S.contracts=[];S.ablauf=[];S.warranties=[];S.objects=[];S.wecker=[];S.biz.items=[];S.routines=[];S.recurring=[];S.inbox=[];S.pot.entries=[];lauf(false);return{out,voll}});
 T(r.out.length===0,`Alle ${r.voll} Widgets in allen Größen: kein Fehler, nichts ragt heraus (mit Daten und ganz ohne)`,r.out);
 await p.evaluate(SEED);

 // ---------- C) Anpassen ----------
 await p.click('[data-act="seEdit"]');
 T(await p.evaluate(()=>!!UI.edit&&document.body.classList.contains('st-edit')&&getComputedStyle(document.querySelector('.nav')).display==='none'&&!!document.querySelector('.se-tools')),'„Startseite anpassen“ öffnet den Anpassen-Modus (Leiste und Plus sind weg, Werkzeugleiste da)');
 await shot(p,'03-anpassen');
 await p.click('#stGrid .si[data-wg="routinen"]');
 r=await p.evaluate(()=>({sel:S.start.pages[0].items[UI.edit.sel].id,name:document.querySelector('.se-name').textContent,g:[...document.querySelectorAll('.se-tools [data-act="seSize"]')].map(b=>b.textContent+(b.disabled?'-':'')+(b.classList.contains('on')?'*':''))}));
 T(r.sel==='routinen'&&r.name==='Routinen'&&r.g.join()==='Klein,Breit,Groß*','Antippen wählt aus; Größen Klein · Breit · Groß stehen zur Wahl',r);await shot(p,'04-ausgewaehlt');
 await p.click('.se-tools [data-z="k"]');T(await p.evaluate(()=>S.start.pages[0].items.find(i=>i.id==='routinen').sz==='k'&&document.querySelector('#stGrid .si[data-wg="routinen"]').classList.contains('si-k')),'Größe per Tipp: Routinen ist jetzt klein (halbe Breite)');
 let vor=await p.evaluate(()=>S.start.pages[0].items.findIndex(i=>i.id==='routinen'));await p.click('.se-tools [data-n="-1"]');await p.click('.se-tools [data-n="-1"]');
 T(await p.evaluate(v=>S.start.pages[0].items.findIndex(i=>i.id==='routinen')===v-2&&UI.edit.sel===v-2,vor),'Pfeil: zwei Plätze nach vorn, Auswahl bleibt dran');
 // Ziehen am Griff
 r=await p.evaluate(()=>{const a=document.querySelector('#stGrid .si[data-wg="topf"] [data-grip]').getBoundingClientRect(),z=document.querySelector('#stGrid .si[data-wg="kopf"]').getBoundingClientRect();return{ax:a.x+a.width/2,ay:a.y+a.height/2,zx:z.x+z.width/2,zy:z.y+12,vor:S.start.pages[0].items.map(i=>i.id)}});
 await p.evaluate(()=>document.querySelector('#stGrid .si[data-wg="topf"]').scrollIntoView({block:'center'}));
 r=await p.evaluate(()=>{const a=document.querySelector('#stGrid .si[data-wg="topf"] [data-grip]').getBoundingClientRect();return{ax:a.x+a.width/2,ay:a.y+a.height/2,vor:S.start.pages[0].items.map(i=>i.id)}});
 await p.mouse.move(r.ax,r.ay);await p.mouse.down();await p.mouse.move(r.ax-30,r.ay-60,{steps:4});
 for(let k=0;k<40;k++){const y=await p.evaluate(()=>{const z=document.querySelector('#stGrid .si[data-wg="kopf"]').getBoundingClientRect();return{y:z.y+z.height/2,x:z.x+z.width/2,top:z.top}});if(y.top>100&&y.top<600){await p.mouse.move(y.x,y.y,{steps:5});break}await p.mouse.move(195,60);await p.waitForTimeout(60)}
 await p.waitForTimeout(80);await p.mouse.up();await p.waitForTimeout(420);
 let nach=await p.evaluate(()=>S.start.pages[0].items.map(i=>i.id));T(nach.indexOf('topf')<=1&&nach.length===r.vor.length&&[...nach].sort().join()===[...r.vor].sort().join(),'Ziehen am Griff: Spar-Topf liegt jetzt ganz oben, nichts ging verloren',{vor:r.vor,nach});
 // Ziehen über ungleich große Teile: kein Hin-und-her-Springen; was hier nicht zu sehen ist, bleibt erhalten
 {const merk=await p.evaluate(()=>JSON.stringify(S.start));
  await p.evaluate(()=>{S.start.pages[0].items=[{k:'a',id:'neu'},{k:'a',id:'kopf'},{k:'a',id:'aufgaben'},{k:'a',id:'kalender'},{k:'w',id:'routinen',sz:'g'},{k:'w',id:'topf',sz:'b'},{k:'a',id:'aufraeumen'},{k:'a',id:'wecker'}];UI.pg=0;UI.edit={sel:-1};save();render();window.scrollTo(0,0)});await p.waitForTimeout(200);
  T(await p.evaluate(()=>document.querySelectorAll('#stGrid .si').length===7&&!CAP),'Web-App: Symbol „Handy aufräumen“ (nur in der App) ist hier nicht zu sehen, bleibt aber im Aufbau');
  const g=await p.evaluate(()=>{const e=document.querySelector('#stGrid .si-a [data-grip]').getBoundingClientRect(),w=document.querySelector('#stGrid .si[data-wg="routinen"]').getBoundingClientRect();return{x:e.x+e.width/2,y:e.y+e.height/2,wx:w.x+w.width/2,wo:w.top+w.height*.25,wu:w.top+w.height*.75}});
  await p.mouse.move(g.x,g.y);await p.mouse.down();await p.mouse.move(g.wx,g.wo,{steps:8});await p.waitForTimeout(60);
  let o1=await p.evaluate(()=>[...document.querySelectorAll('#stGrid .si')].map(e=>e.dataset.wg||S.start.pages[0].items[+e.dataset.i].id));
  const w2=await p.evaluate(()=>{const w=document.querySelector('#stGrid .si[data-wg="routinen"]').getBoundingClientRect();return{x:w.x+w.width/2,u:w.top+w.height*.75}});
  await p.mouse.move(w2.x,w2.u,{steps:8});for(let k=0;k<24;k++){const w=await p.evaluate(()=>{const q=document.querySelector('#stGrid .si[data-wg="routinen"]').getBoundingClientRect();return{x:q.x+q.width/2,u:q.top+q.height*.75}});await p.mouse.move(w.x+(k%2?14:-14),w.u+(k%3?5:-5))}
  await p.mouse.up();await p.waitForTimeout(350);
  r=await p.evaluate(()=>({ids:S.start.pages[0].items.map(i=>i.id),zuege:stZuege,sel:UI.edit&&S.start.pages[0].items[UI.edit.sel]&&S.start.pages[0].items[UI.edit.sel].id}));
  T(o1.join()==='kopf,aufgaben,kalender,neu,routinen,topf,wecker','Ziehen: über der oberen Hälfte eines großen Widgets rückt das Symbol direkt davor',o1);
  T(r.ids.join()==='kopf,aufgaben,kalender,routinen,neu,topf,aufraeumen,wecker'&&r.zuege===2&&r.sel==='neu','Ziehen über die Mitte: Symbol liegt dahinter – genau zweimal umgesetzt, kein Hin-und-her; das unsichtbare Symbol steht noch an seinem Platz',r);
  await p.evaluate(()=>{const I=S.start.pages[0].items;UI.edit.sel=I.findIndex(i=>i.id==='wecker');render()});await p.click('.se-tools [data-n="-1"]');
  r=await p.evaluate(()=>S.start.pages[0].items.map(i=>i.id));T(r.join()==='kopf,aufgaben,kalender,routinen,neu,wecker,topf,aufraeumen','Pfeil überspringt, was hier nicht zu sehen ist: Wecker steht jetzt vor dem Spar-Topf',r);
  await p.evaluate(m=>{S.start=JSON.parse(m);UI.edit={sel:-1};save();render()},merk)}
 // Entfernen + Hinzufügen
 await p.evaluate(()=>{UI.edit.sel=S.start.pages[0].items.findIndex(i=>i.id==='bald');render()});await p.click('.se-tools [data-act="seDel"]');
 T(await p.evaluate(()=>!S.start.pages[0].items.some(i=>i.id==='bald')&&S.recurring.length>0),'Entfernen nimmt das Widget weg – die Daten (Wiederkehrendes) bleiben');
 await p.click('[data-act="seAdd"]');await shot(p,'05-hinzufuegen');
 r=await p.evaluate(()=>({w:[...document.querySelectorAll('#sheetHost [data-add^="w:"]')].map(b=>b.dataset.add.slice(2)+(b.disabled?'-':'')),a:document.querySelectorAll('#sheetHost [data-add^="a:"]').length}));
 T(r.w.includes('bald')&&r.w.includes('wecker')&&r.w.includes('routinen-')&&r.a>20,'Hinzufügen zeigt Widgets (vorhandene abgehakt) und alle Symbole nach Themen',r);
 await p.click('#sheetHost [data-add="w:wecker"]');await p.click('#sheetHost [data-add="a:haus"]');await p.click('#sheetHost [data-act="close"]');
 T(await p.evaluate(()=>{const I=S.start.pages[0].items;return I[I.length-2].id==='wecker'&&I[I.length-1].id==='haus'&&!!document.querySelector('#stGrid .si[data-wg="wecker"]')}),'Widget „Nächster Wecker“ und Symbol „Haus“ hinzugefügt');
 // Seiten
 await p.click('[data-act="sePgAdd"]');await p.fill('#stNm','Geld');await p.click('#stNmOk');
 T(await p.evaluate(()=>S.start.pages.length===2&&UI.pg===1&&S.start.pages[1].name==='Geld'&&/noch leer/.test(document.querySelector('#view').textContent)),'Neue Seite „Geld“ angelegt (leer)');
 await p.click('[data-act="seAdd"]');await p.click('#sheetHost [data-add="w:zahlen"]');await p.click('#sheetHost [data-add="w:vertraege"]');await p.click('#sheetHost [data-add="a:steuer"]');await p.click('#sheetHost [data-act="close"]');
 await p.evaluate(()=>{UI.edit.sel=0;render()});await p.click('.se-tools [data-z="g"]');
 // Leiste
 await p.click('.se-slot[data-i="1"]');await p.click('#sheetHost [data-dk="wecker"]');
 await p.click('[data-act="seDone"]');await shot(p,'06-seite-geld');
 r=await p.evaluate(()=>({nav:[...document.querySelectorAll('#nav [aria-current]')].map(e=>e.textContent.trim()),chips:[...document.querySelectorAll('.st-pages .chip-btn')].map(e=>e.textContent.trim()),edit:UI.edit,gespeichert:JSON.parse(localStorage.getItem('kleinkram-v1')).start.pages.map(x=>x.name+':'+x.items.length),dock:JSON.parse(localStorage.getItem('kleinkram-v1')).set.dock}));
 T(r.edit===null&&r.nav.join()==='Start,Kalender,Wecker,Ablage,Alles'&&r.chips.join()==='Start,Geld'&&r.gespeichert[1]==='Geld:3'&&r.dock[1]==='wecker','Fertig: Leiste zeigt jetzt „Wecker“, zwei Seiten als Reiter, alles gespeichert',r);
 await p.reload();await p.waitForTimeout(500);
 T(await p.evaluate(()=>S.start.pages.length===2&&S.start.pages[1].items.length===3&&S.set.dock[1]==='wecker'&&[...document.querySelectorAll('#nav [aria-current]')].map(e=>e.textContent.trim()).join()==='Start,Kalender,Wecker,Ablage,Alles'),'Nach Neustart der App ist alles noch so');
 await p.click('#nav [data-fn="wecker"]');T(await p.evaluate(()=>/Wecker/.test(document.querySelector('#sheetHost h2').textContent)),'Favorit „Wecker“ in der Leiste öffnet den Wecker');await p.evaluate(()=>closeSheet());
 // „Rechnung scannen“ als Favorit: die Datei-Auswahl dazu gibt es auf jeder Ansicht genau einmal
 {const merk=await p.evaluate(()=>JSON.stringify(S.set.dock));
  r=await p.evaluate(()=>{S.set.dock=['scan','aufgaben','ablage'];save();const out=[];for(const t of['heute','kalender','aufgaben','ablage','ich']){UI.abl=t==='ablage'?'vertraege':UI.abl;go(t);const l=document.querySelector('#nav label[for="scanInput"]'),n=document.querySelectorAll('#scanInput').length,g=document.querySelectorAll('#scanInputG').length,i=document.getElementById('scanInput');if(!l||n!==1||g!==1||typeof i.onchange!=='function')out.push(t+': label '+!!l+', Felder '+n+'/'+g+', gebunden '+(i&&typeof i.onchange))}return out});
  T(r.length===0,'„Rechnung scannen“ in der Leiste: auf jeder Ansicht ist die Datei-Auswahl da, genau einmal und angeschlossen',r);
  await p.evaluate(m=>{S.set.dock=JSON.parse(m);UI.abl='belege';save();go('heute')},merk)}
 // Lang drücken
 await p.evaluate(()=>{UI.pg=0;render();document.querySelector('#stGrid .si-a').scrollIntoView({block:'center'})});await p.waitForTimeout(350);r=await p.evaluate(()=>{const e=document.querySelector('#stGrid .si-a').getBoundingClientRect();return{x:e.x+e.width/2,y:e.y+20}});
 await p.mouse.move(r.x,r.y);await p.mouse.down();await p.waitForTimeout(750);await p.mouse.up();await p.waitForTimeout(150);
 r=await p.evaluate(()=>({edit:UI.edit,tab:UI.tab,pg:UI.pg,k:UI.edit&&S.start.pages[UI.pg].items[UI.edit.sel]&&S.start.pages[UI.pg].items[UI.edit.sel].k,sheet:document.querySelector('#sheetHost').textContent.slice(0,80)}));
 T(!!r.edit&&r.k==='a'&&!r.sheet,'Lang drücken auf ein Symbol öffnet „Anpassen“ mit diesem Symbol ausgewählt (und öffnet die Funktion nicht)',r);
 // Zurück zur Vorlage
 const vorher=await p.evaluate(()=>JSON.stringify([S.docs,S.tasks,S.events,S.contracts,S.recurring,S.routines,S.objects,S.wecker]));await p.click('[data-act="seReset"]');await p.click('#cOk');r=await p.evaluate(()=>({pages:S.start.pages.length,bald:S.start.pages[0].items.some(i=>i.id==='bald'),n:S.start.pages[0].items.length,daten:JSON.stringify([S.docs,S.tasks,S.events,S.contracts,S.recurring,S.routines,S.objects,S.wecker])}));T(r.pages===1&&r.bald&&r.n>=12&&r.daten===vorher,'„Zurück zur Vorlage“ baut die Seite neu auf – alle Daten unverändert',{pages:r.pages,bald:r.bald,n:r.n,gleich:r.daten===vorher});
 await p.evaluate(()=>stBack());T(await p.evaluate(()=>UI.edit===null),'Zurück-Taste beendet das Anpassen');
 T(!p.errs.length,'Keine Fehler in der Seite (Startseite und Anpassen)',p.errs);

 // ---------- D) Alle Funktionen ----------
 await p.click('#nav [data-to="ich"]');await shot(p,'07-alles');
 r=await p.evaluate(()=>({h1:document.querySelector('h1').textContent,themen:[...document.querySelectorAll('.fr-h')].map(e=>e.textContent),n:document.querySelectorAll('.fr').length,fehlt:FN.filter(f=>fnDa(f)&&!document.querySelector(`.fr [data-fn="${f.id}"],.fr label[for="${f.lab}"]`)).map(f=>f.id)}));
 T(r.h1==='Alle Funktionen'&&r.themen.length===7&&r.fehlt.length===0&&r.n>=28,'„Alles“ zeigt jede Funktion, in sieben Themen',r);
 const such=async q=>{await p.fill('#fnQ',q);return p.evaluate(()=>[...document.querySelectorAll('#fnList .fr-t b')].map(e=>e.textContent))};
 r=await such('kündigen');T(r.slice(0,2).includes('Briefe schreiben')&&r.slice(0,2).includes('Verträge'),'Suche „kündigen“ → Verträge und Briefe schreiben ganz oben',r);
 r=await such('Strom');T(r.includes('Verträge')&&r.includes('Vermietung & Haus'),'Suche „Strom“ → Verträge, Vermietung & Haus (Zähler)',r);
 r=await such('ueberweisen');T(r[0]==='Rechnung scannen','Suche ohne Umlaut („ueberweisen“) → Rechnung scannen',r);
 r=await such('perso');T(r[0]==='Ausweise & Fristen','Suche „perso“ → Ausweise & Fristen',r);
 r=await such('dunkel');T(r[0]==='Darstellung','Suche „dunkel“ → Darstellung',r);
 r=await such('xyzabc');T(r.length===0&&await p.evaluate(()=>/keine Funktion/.test(document.querySelector('#fnList').textContent)),'Unsinn → freundlicher Hinweis statt leerer Seite');
 await such('');await p.click('.fr-i[data-fn="vertraege"]');await shot(p,'08-karte');
 r=await p.evaluate(()=>document.querySelector('#sheetHost').textContent);T(/Verträge/.test(r)&&/Zum Beispiel/.test(r)&&/Schon in Benutzung: 2 Verträge/.test(r)&&/Als Symbol auf die Startseite/.test(r)&&/Widget „Verträge“ auf die Startseite/.test(r),'Karte: Nutzen, Beispiel, Stand und die Knöpfe');
 await p.click('#fcW');await p.click('#fcA');T(await p.evaluate(()=>stHat('w','vertraege',S.start.pages[0])&&stHat('a','vertraege',S.start.pages[0])&&document.querySelector('#fcA').disabled&&document.querySelector('#fcW').disabled),'Von der Karte aus: Widget und Symbol liegen auf der Startseite');
 await p.click('#fcGo');T(await p.evaluate(()=>UI.tab==='ablage'&&UI.abl==='vertraege'&&!document.querySelector('#sheetHost').innerHTML),'„Öffnen“ führt zu Ablage → Verträge');
 // Funktion aus
 await p.evaluate(()=>{S.set.mods.haus=false;save();go('heute')});T(await p.evaluate(()=>!document.querySelector('#stGrid .si[data-wg="miete"]')&&!dringendList().some(x=>x.k==='rent')),'„Vermietung & Haus“ ausgeschaltet → Widget „Miete prüfen“ ist weg');
 await p.evaluate(()=>go('ich'));await p.click('.fr [data-fn="haus"]');r=await p.evaluate(()=>document.querySelector('#sheetHost').textContent);T(/ausgeschaltet/.test(r)&&/einschalten/.test(r),'In „Alles“ steht sie als „aus“; Antippen bietet Einschalten an');
 await p.click('#fcAn');T(await p.evaluate(()=>mod('haus')&&/Öffnen/.test(document.querySelector('#sheetHost').textContent)),'Einschalten wirkt sofort');await p.evaluate(()=>closeSheet());
 // jede Funktion lässt sich öffnen
 r=await p.evaluate(async()=>{const out=[];for(const f of FN){if(!fnDa(f)||f.lab)continue;try{fnOpen(f.id);await new Promise(r=>setTimeout(r,30));const offen=!!document.querySelector('#sheetHost').innerHTML||!!document.querySelector('[data-f="close"]')||UI.tab!=='ich'||!!UI.edit||!!document.getElementById('setupScr');if(!offen)out.push(f.id+': nichts geöffnet')}catch(e){out.push(f.id+': '+(e&&e.message||e))}
   const x=document.querySelector('[data-f="close"]');x&&x.click();const su=document.getElementById('setupScr');su&&su.remove();const fh=document.getElementById('focusHost');if(fh&&fh.innerHTML){const q=fh.querySelector('button');}sheetClose=null;closeSheet();UI.edit=null;UI.tab='ich';render()}return out});
 T(r.length===0,'Jede Funktion aus der Liste lässt sich öffnen',r);
 await p.evaluate(()=>{const fh=document.getElementById('focusHost');if(fh)fh.innerHTML='';document.body.style.overflow=''});
 T(!p.errs.length,'Keine Fehler in der Seite (Alle Funktionen)',p.errs);await p.context().close();

 // ---------- E) Bisherige Nutzer: Aufbau entsteht beim ersten Start nach dem Update, Hinweis kommt einmal ----------
 p=await seite({seed:false});
 await p.evaluate(()=>{localStorage.clear();const s={v:1,name:'Daioman',points:40,log:[],events:[],tasks:[{id:'t1',title:'Alt-Aufgabe',cat:'privat',due:null,created:'2026-11-01',postponed:0,started:false,done:null,steps:[]}],recurring:[],routines:[{id:'r1',title:'Bett machen',pflicht:true,days:[],freq:'daily'}],allDone:[],bonusDays:[],active:[],pot:{entries:[],payouts:[],month:12},docs:[],tax:{},m2:1,m3:1,set:{sound:true,haptic:true,freizeit:true,oneThing:false,setupDone:true,gwMig:1,mods:{kalender:true,papier:true,haus:false,wecker:true,handy:true,spiel:true,gewerbe:true}}};localStorage.setItem('kleinkram-v1',JSON.stringify(s))});
 await p.reload();await p.waitForTimeout(1500);
 r=await p.evaluate(()=>({start:!!S.start,items:S.start?S.start.pages[0].items.map(i=>i.id):[],neu:document.querySelector('#sheetHost').textContent,setup:!!document.getElementById('setupScr')}));
 T(r.start&&r.items.includes('eine')&&r.items.includes('routinen')&&!r.items.includes('miete')&&!r.setup,'Update bei einem bisherigen Nutzer: Startseite entsteht aus seinem „Heute“ (ohne Vermietung, die aus ist)',r.items);
 T(/Deine Startseite gehört dir/.test(r.neu)&&/Alles/.test(r.neu)&&/Einführung in deinem Tempo/.test(r.neu)&&/Papier-Stapel/.test(r.neu),'Einmaliger Hinweis – mehrere Versionen übersprungen: alles Neue steht in einem Fenster (Startseite, Tempo, Papier-Stapel)');await shot(p,'09-neu');
 await p.click('#sheetHost [data-act="seEdit"]');T(await p.evaluate(()=>!!UI.edit&&!document.querySelector('#sheetHost').innerHTML),'Knopf im Hinweis führt direkt ins Anpassen');
 await p.reload();await p.waitForTimeout(1500);T(await p.evaluate(()=>!document.querySelector('#sheetHost').innerHTML),'Beim nächsten Start kommt kein Hinweis mehr');
 await p.evaluate(()=>{UI.edit=null;go('ich')});await p.click('.fr-m[data-fn="neues"]');T(await p.evaluate(()=>/Was ist neu\?/.test(document.querySelector('#sheetHost h2').textContent)&&/Startseite einrichten/.test(document.querySelector('#sheetHost').textContent)),'Zum Nachlesen: Alles → „Was ist neu?“ zeigt den Hinweis wieder');await p.evaluate(()=>closeSheet());
 // gesperrte App: der Hinweis wartet, bis entsperrt ist
 await p.evaluate(()=>{S.set.neu=[];save();const d=document.createElement('div');d.id='lockScr';document.body.appendChild(d);neuZeigen()});await p.waitForTimeout(300);
 T(await p.evaluate(()=>!document.querySelector('#sheetHost').innerHTML&&!S.set.neu.length),'App gesperrt: der Hinweis wartet (nichts als gesehen vermerkt)');
 await p.evaluate(()=>document.getElementById('lockScr').remove());await p.waitForTimeout(2800);T(await p.evaluate(()=>/Deine Startseite gehört dir/.test(document.querySelector('#sheetHost').textContent)&&S.set.neu.includes('start')),'Nach dem Entsperren kommt er');await p.evaluate(()=>closeSheet());
 T(!p.errs.length,'Keine Fehler in der Seite (bisheriger Nutzer)',p.errs);await p.context().close();

 // ---------- F) Sechs Designs, hell und dunkel ----------
 for(const dunkel of [false,true]){p=await seite({dunkel});const probleme=[];
  for(const skin of ['frisch','klassik','wald','sonne','ozean','nacht']){await p.evaluate(sk=>{S.set.skin=sk;save();applySkin();UI.edit=null;go('heute')},skin);await p.waitForTimeout(120);await shot(p,`10-${skin}-${dunkel?'dunkel':'hell'}`);
   // Kontrast grob prüfen: Text der kompakten Widgets und Symbole muss sich vom Grund abheben
   const k=await p.evaluate(()=>{const lum=c=>{const m=c.match(/[\d.]+/g).map(Number);const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2])};const bgOf=el=>{let e=el;while(e){const b=getComputedStyle(e).backgroundColor;if(b&&!/rgba\(0, 0, 0, 0\)|transparent/.test(b)&&!/color\(/.test(b))return b;e=e.parentElement}return getComputedStyle(document.body).backgroundColor};
     const out=[];document.querySelectorAll('.wgc-v,.wgc-s,.wgc-l,.sa-l,.dring-t,.se-open').forEach(el=>{const a=lum(getComputedStyle(el).color),b=lum(bgOf(el));const c=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(c<3.9)out.push(el.className+' '+c.toFixed(1))});return out});
   if(k.length)probleme.push(skin+': '+[...new Set(k)].join(', '))}
  await p.evaluate(()=>{UI.edit={sel:1};render()});await shot(p,`11-anpassen-${dunkel?'dunkel':'hell'}`);
  T(probleme.length===0&&!p.errs.length,`Sechs Designs ${dunkel?'dunkel':'hell'}: lesbar, keine Fehler`,probleme.concat(p.errs));await p.context().close()}

 // ---------- Kein Aufblitzen beim Start (v1.52) ----------
 // Jede Änderung an #view während des Ladens wird mitgeschrieben. Erlaubt ist nur die fertige Startseite – keine halbfertige Ansicht „Heute“.
 {const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});const q=await ctx.newPage();
  await q.addInitScript(()=>{window.__zuege=[];
   new MutationObserver(()=>{const v=document.getElementById('view');if(v&&v.innerHTML)window.__zuege.push({module:typeof vStart==='function'&&typeof stNav==='function'})}).observe(document,{childList:true,subtree:true})});
  await q.goto(B+'/');await q.waitForTimeout(600);
  const z=await q.evaluate(()=>window.__zuege);
  T(z.length>0&&z.every(x=>x.module),'Beim Start wird erst gezeichnet, wenn alle Module da sind (kein Aufblitzen der alten Ansicht)',z.slice(0,5));
  await ctx.close()}

 // ---------- Schmale Handys (v1.52, aus dem Handy-Test) ----------
 {const ctx=await b.newContext({viewport:{width:360,height:780},serviceWorkers:'block'});const q=await ctx.newPage();await q.goto(B+'/');await q.waitForTimeout(500);await q.evaluate(OHNE);
  let z=await q.evaluate(()=>{UI.edit={sel:-1};render();return[...document.querySelectorAll('.se-l')].map(l=>({t:l.textContent,ganz:l.scrollWidth<=l.clientWidth+1,zeilen:Math.round(l.getBoundingClientRect().height/parseFloat(getComputedStyle(l).lineHeight||12)),fs:parseFloat(getComputedStyle(l).fontSize)}))});
  T(z.length===5&&z.every(x=>x.ganz&&x.zeilen<=1&&x.fs>=9)&&new Set(z.map(x=>x.fs)).size===1,'Leisten-Vorschau beim Anpassen (360 px): jede Beschriftung ganz und einzeilig, alle gleich groß („Kalender“ statt „Kalende r“)',z);
  z=await q.evaluate(()=>{UI.edit=null;S.pdfs=[{id:'p1',name:'Scan 15.12.2026 (unterschrieben)',pages:1,size:120000,created:'2026-12-15T10:00:00',updated:'2026-12-15T10:00:00',signed:true}];save();go('ablage');UI.abl='pdf';render();
   const n=document.querySelector('[data-act="pdfItem"] .grow p');if(!n)return null;const lh=parseFloat(getComputedStyle(n).lineHeight)||18;return{h:n.getBoundingClientRect().height,lh,w:n.getBoundingClientRect().width,chip:!!document.querySelector('[data-act="pdfItem"] .li-chips .chip')}});
  T(z&&z.chip&&z.w>150&&z.h<=z.lh*2.2,'PDF-Liste (360 px): Der Name „Scan … (unterschrieben)“ hat Platz, die Marke steht darunter',z);
  await ctx.close()}

 console.log(`\n${ok} ok, ${bad} Fehler`);await b.close();process.exitCode=bad?1:0})().catch(e=>{console.log('ABBRUCH',e.message);process.exit(1)});
