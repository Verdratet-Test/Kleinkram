/* Einführung in zwei Tempos (33-einfuehrung.js): „In einem Rutsch“, „Jeden Tag ein bisschen“, Abbruch und Wiederaufnahme,
   Frage des Tages, Erste Schritte, Erklärung beim ersten Öffnen, halbe Einträge, bisherige Nutzer.
   Die Uhr steht fest auf dem 10.3.2026, damit Fristen nicht vom Tag des Prüflaufs abhängen.
   Aufruf: node einfuehrung.js [bilder]     (Server: node srv.js) */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const WWW=path.join(__dirname,'..','www');
const BILDER=process.argv.includes('bilder'),SHOTS=path.join(__dirname,'shots');if(BILDER)fs.mkdirSync(SHOTS,{recursive:true});
let ok=0,bad=0;const T=(c,m,x)=>{if(c){ok++;console.log('✓ '+m)}else{bad++;console.log('✗ '+m+(x!==undefined?' → '+JSON.stringify(x).slice(0,600):''))}};
const JETZT='2026-03-10T09:00:00';
(async()=>{const b=await chromium.launch();const fehler=[],fremd=[];
 /* frische Seite; opt.stand = gespeicherter Zustand eines bisherigen Nutzers, opt.app = nachgestellte App (Capacitor) */
 const seite=async(opt={})=>{const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:BILDER?2:1,serviceWorkers:'block',timezoneId:'Europe/Berlin',colorScheme:opt.dunkel?'dark':'light'});const p=await ctx.newPage();
  p.on('pageerror',e=>{if(!/nicht verfügbar/.test(e.message))fehler.push((opt.name||'')+': '+e.message)});
  p.on('request',q=>{const u=q.url();if(!u.startsWith('http://localhost:8123')&&!u.startsWith('blob:')&&!u.startsWith('data:'))fremd.push(u)});
  await p.clock.install({time:new Date(opt.zeit||JETZT)});
  if(opt.stand)await p.addInitScript(s=>{if(!localStorage.getItem('kleinkram-v1'))localStorage.setItem('kleinkram-v1',s)},JSON.stringify(opt.stand));
  if(opt.app){await p.route('**/js/01-grundlagen.js',r=>{const s=fs.readFileSync(path.join(WWW,'js/01-grundlagen.js'),'utf8');const a=s.indexOf('const CAP=(()=>'),e=s.indexOf('\n',a);if(a<0)return r.abort();r.fulfill({body:s.slice(0,a)+'const CAP=window.__CAP;'+s.slice(e),contentType:'text/javascript'})});
   await p.addInitScript(()=>{window.__perm=0;window.__CAP={Plugins:{LocalNotifications:{requestPermissions:async()=>{window.__perm++;return{display:'granted'}},checkPermissions:async()=>({display:'granted'}),schedule:async()=>({}),cancel:async()=>({}),getPending:async()=>({notifications:[]}),createChannel:async()=>({}),addListener:async()=>({remove(){}})}}}})}
  if(opt.langsam)await p.route('**/js/*.js',async r=>{await new Promise(x=>setTimeout(x,opt.langsam));r.continue()});
  await p.goto('http://localhost:8123/',{waitUntil:'load',timeout:60000});await p.waitForTimeout(700);return p};
 const shot=async(p,n)=>{if(BILDER)await p.screenshot({path:path.join(SHOTS,'ein-'+n+'.png')})};
 const txt=(p,sel)=>p.evaluate(s=>{const e=document.querySelector(s);return e?e.textContent.trim():null},sel);
 const weiter=async p=>{await p.click('#suF');await p.waitForTimeout(60)};
 const daten=p=>p.evaluate(()=>JSON.stringify([S.tasks,S.events,S.docs,S.contracts,S.recurring,S.routines,S.ablauf||[],S.objects||[]]));
 let p,r;
 try{
 // ---------- A) Neuer Nutzer: Start ----------
 p=await seite({name:'A'});
 r=await p.evaluate(()=>({scr:!!document.getElementById('setupScr'),rec:S.recurring.length,rt:S.routines.length,frz:S.set.freizeit,done:!!S.set.setupDone}));
 T(r.scr&&!r.done&&await txt(p,'#setupScr h1')==='Willkommen bei Kleinkram','Erster Start: die Einführung erscheint');
 T(r.rec===0&&r.rt===0&&r.frz===false,'Neue Nutzer starten leer: keine vorgegebenen Fristen und Routinen, Freizeit-Sperre aus',r);
 await shot(p,'01-hallo');await weiter(p);await p.fill('#suN','Erika');await weiter(p);
 T(await txt(p,'#setupScr h1')==='Wie möchtest du anfangen?'&&await p.evaluate(()=>document.querySelector('#suF').disabled),'Tempo-Frage: „Weiter“ geht erst nach einer Wahl');
 await shot(p,'02-tempo');
 T(await p.evaluate(()=>document.querySelectorAll('.in-tempo').length===2&&/In einem Rutsch/.test(document.querySelector('[data-pfad="rutsch"]').textContent)&&/Jeden Tag ein bisschen/.test(document.querySelector('[data-pfad="sanft"]').textContent)),'Zwei Tempos zur Wahl: „In einem Rutsch“ und „Jeden Tag ein bisschen“');

 // langsames Netz (jedes Modul 150 ms später): es darf nie die alte Einrichtung starten, und nie zwei
 {const q=await seite({name:'A2',langsam:150});await q.waitForTimeout(900);
  r=await q.evaluate(()=>({n:document.querySelectorAll('#setupScr').length,neu:!!document.querySelector('#setupScr .in-hero'),alt:!!document.querySelector('#setupScr .su-hero')}));
  T(r.n===1&&r.neu&&!r.alt,'Langsames Laden: genau eine Einführung, und zwar die neue',r);await q.context().close()}
 // ---------- B) In einem Rutsch ----------
 await p.click('[data-pfad="rutsch"]');await weiter(p);
 T(await txt(p,'#suF')==='Überspringen'&&!!await p.$('#inSp'),'Rutsch, Schritt „Leben“: ohne Auswahl heißt der Knopf „Überspringen“, „Später weitermachen“ ist da');
 await p.click('[data-leben="auto"]');await p.click('[data-leben="miete"]');T(await txt(p,'#suF')==='Weiter','Nach dem Antippen heißt er „Weiter“');await shot(p,'03-leben');await weiter(p);
 r=await p.evaluate(()=>[...document.querySelectorAll('#setupScr [data-w]')].map(b=>b.dataset.w.split(':')[1]));
 T(r.includes('tuev')&&r.includes('reifen')&&r.includes('zaehler')&&!r.includes('heizung')&&!r.includes('kindpass')&&!r.includes('tierarzt')&&r.includes('steuer'),'Fristen-Vorschläge passen zum Leben: mit Auto und Miete, ohne Eigentum, Kinder, Haustier',r);
 await p.click('[data-w="fr:steuer"]');await p.click('[data-w="fr:perso"]');await p.selectOption('[data-my="perso"][data-t="m"]','04');await p.selectOption('[data-my="perso"][data-t="j"]','2029');
 await p.click('[data-w="fr:tuev"]');await p.click('[data-w="fr:reifen"]');
 T(await p.evaluate(()=>S.intro.wahl.fr.perso==='2029-04'&&document.querySelector('[data-my="perso"][data-t="m"]').value==='04'&&S.intro.wahl.fr.tuev===''),'Monat und Jahr bleiben beim Weitertippen stehen; TÜV ohne Datum ist erlaubt');
 await shot(p,'04-fristen');
 r=await p.evaluate(()=>{const s=document.getElementById('setupScr'),f=s.querySelector('.su-foot').getBoundingClientRect();return{lang:s.scrollHeight>s.clientHeight+50,unten:f.bottom<=innerHeight&&f.top>innerHeight-140}});
 T(r.lang&&r.unten,'Lange Liste: „Weiter“ bleibt unten sichtbar',r);
 await weiter(p);T(await p.evaluate(()=>[...document.querySelectorAll('#setupScr [data-w] b')].some(e=>e.textContent==='Kfz-Versicherung')),'Verträge: „Kfz-Versicherung“ steht dabei, weil ein Auto angetippt ist');
 await p.click('[data-w="ve:0"]');await p.click('[data-w="ve:2"]');await p.click('[data-w="ve:6"]');await shot(p,'05-vertraege');await weiter(p);
 await p.click('[data-w="ro:0"]');await p.click('[data-w="ro:3"]');await weiter(p);
 T(await txt(p,'#setupScr h1')==='Wähl dein Design','Web-App: kein Schritt „Erinnerungen“ (gibt es nur in der App), weiter zum Design');
 await p.click('[data-skin="wald"]');T(await p.evaluate(()=>S.set.skin==='wald'&&document.documentElement.dataset.skin==='wald'),'Design wählen gilt sofort');await p.click('[data-skin="frisch"]');await weiter(p);
 r=await p.evaluate(()=>document.querySelector('#setupScr .in-sum').textContent);
 T(/4 Fristen/.test(r)&&/3 Verträge/.test(r)&&/2 Gewohnheiten/.test(r)&&await txt(p,'#suF')==='Los geht’s','Zum Schluss steht, was Kleinkram sich merkt: 4 Fristen, 3 Verträge, 2 Gewohnheiten',r);
 await shot(p,'06-fertig');await weiter(p);await p.waitForTimeout(400);
 r=await p.evaluate(()=>({scr:!!document.getElementById('setupScr'),done:S.set.setupDone,tempo:S.set.tempo,einfach:S.set.einfach,name:S.name,rec:S.recurring.map(x=>x.title+'|'+x.next),abl:(S.ablauf||[]).map(a=>a.art+'|'+a.datum),ver:S.contracts.map(c=>c.name+'|'+!!c.offen+'|'+c.beginn),rt:S.routines.map(x=>x.title+'|'+x.freq+'|'+x.link),
   start:S.start.pages[0].items.slice(0,3).map(i=>i.id),haus:mod('haus'),fertig:S.intro.rutsch&&S.intro.rutsch.fertig,tasks:S.tasks.filter(t=>t.cid||t.ablId).length,wahl:Object.keys(S.intro.wahl.fr).length}));
 T(!r.scr&&r.done&&r.tempo==='rutsch'&&r.einfach===false&&r.name==='Erika'&&r.fertig==='2026-03-10','Rutsch abgeschlossen: App ist offen, Tempo gemerkt',r);
 T(r.rec.join(';')==='Steuererklärung {vorjahr} abgeben|2026-07-31;Sommerreifen aufziehen|2026-04-15;Winterreifen aufziehen|2026-10-15','Wiederkehrendes mit den richtigen Stichtagen angelegt',r.rec);
 T(r.abl.join(';')==='perso|2029-04-01;tuev|','Ausweis mit Datum (Monatserster), TÜV als halber Eintrag ohne Datum',r.abl);
 T(r.ver.join(';')==='Handy|true|;Strom|true|;Kfz-Versicherung|true|'&&r.rt.join(';')==='Bett machen|daily|null;Rechnungen prüfen und ggf. überweisen|days|unpaid','Verträge als halbe Einträge („offen“), Routinen wie angetippt',r);
 T(r.tasks===0&&r.wahl===0,'Aus halben Einträgen entsteht keine erfundene Aufgabe (keine Kündigungsfrist ohne Beginn, kein Ablauf ohne Datum)',r);
 T(r.start.join()==='schritte,frage,kopf'&&r.haus===false,'Startseite: volle Vorlage, oben „Erste Schritte“ und „Frage des Tages“; „Vermietung“ ist aus, weil nicht angetippt',r);
 await shot(p,'07-start-rutsch');
 // dieselbe Auswahl noch einmal → nichts doppelt
 const vorher=await daten(p);
 await p.evaluate(()=>tempoSheet());await p.click('#tpRutsch');await p.waitForTimeout(150);
 T(await txt(p,'#setupScr h1')==='Was gehört zu deinem Leben?'&&!await p.$('#suB'),'„Jetzt durchgehen“ (Einführung & Tempo): startet beim ersten Thema, ohne Name und Tempo');
 await weiter(p);await p.click('[data-w="fr:steuer"]');await p.click('[data-w="fr:reifen"]');await weiter(p);await p.click('[data-w="ve:0"]');await weiter(p);await p.click('[data-w="ro:0"]');await weiter(p);await weiter(p);await p.waitForTimeout(300);
 T(await daten(p)===vorher&&!await p.$('#setupScr'),'Noch einmal dasselbe angetippt: nichts wird doppelt angelegt');
 await p.context().close();

 // ---------- C) Abbruch und Wiederaufnahme ----------
 p=await seite({name:'C'});await weiter(p);await weiter(p);await p.click('[data-pfad="rutsch"]');await weiter(p);await p.click('[data-leben="auto"]');await p.click('[data-leben="schicht"]');await weiter(p);await p.click('[data-w="fr:zahn"]');
 await p.click('#inSp');await p.waitForTimeout(300);
 r=await p.evaluate(()=>({scr:!!document.getElementById('setupScr'),done:S.set.setupDone,rec:S.recurring.map(x=>x.title),step:S.intro.rutsch.step,abbr:S.intro.rutsch.abbr,zeile:document.querySelector('.es-r.extra')&&document.querySelector('.es-r.extra').textContent,sheet:!!document.querySelector('#sheetHost').innerHTML}));
 T(await p.evaluate(()=>S.start.pages[0].items.some(i=>i.k==='a'&&i.id==='plan')),'Schichtdienst angetippt: „Plan scannen“ liegt als Symbol auf der Startseite');
 T(!r.scr&&r.done&&r.rec.join()==='Zahnarzt-Kontrolle'&&r.step==='fristen'&&r.abbr===1&&/Einrichtung fortsetzen/.test(r.zeile||'')&&!r.sheet,'„Später weitermachen“: Angetipptes ist angelegt, die App ist benutzbar, „Erste Schritte“ bietet das Fortsetzen an',r);
 await p.click('.es-r.extra');await p.waitForTimeout(200);T(await txt(p,'#setupScr h1')==='Woran soll Kleinkram dich erinnern?','„Einrichtung fortsetzen“ macht dort weiter, wo man war');
 await p.click('#inSp');await p.waitForTimeout(600);
 r=await p.evaluate(()=>({abbr:S.intro.rutsch.abbr,h:document.querySelector('#sheetHost h2')&&document.querySelector('#sheetHost h2').textContent}));
 T(r.abbr===2&&r.h==='Sollen wir es langsamer angehen?','Zweiter Abbruch: Kleinkram bietet das langsame Tempo an',r);await shot(p,'08-angebot');
 await p.click('#saJa');await p.waitForTimeout(200);
 r=await p.evaluate(()=>({tempo:S.set.tempo,einfach:S.set.einfach,start:S.start.pages[0].items.map(i=>i.id).join(),rec:S.recurring.length,nav:[...document.querySelectorAll('#nav button,#nav label')].map(e=>e.textContent.trim()).join(),weiter:!!document.querySelector('.es-r.extra')}));
 T(r.tempo==='sanft'&&r.einfach===true&&r.start==='eine,frage,eingang,neu,scan,stapel,kopf,schritte'&&r.rec===1&&r.nav==='Start,Aufgaben,Alles'&&!r.weiter,'Angenommen: langsames Tempo, einfache Startseite mit der Frage des Tages, kurze Leiste – das Angetippte bleibt',r);
 await p.context().close();
 // dasselbe Angebot, aber die Startseite ist inzwischen selbst eingerichtet: die Anordnung bleibt
 p=await seite({name:'C1'});await weiter(p);await weiter(p);await p.click('[data-pfad="rutsch"]');await weiter(p);await p.click('#inSp');await p.waitForTimeout(300);
 await p.evaluate(()=>{const I=S.start.pages[0].items;I.splice(0,I.length,{k:'w',id:'eine',sz:'g'},{k:'a',id:'wecker'},{k:'w',id:'schritte',sz:'g'});save();render()});
 await p.click('.es-r.extra');await p.waitForTimeout(200);await p.click('#inSp');await p.waitForTimeout(600);
 T(/Deine Anordnung dort bleibt/.test(await txt(p,'#sheetHost')||''),'Angebot bei selbst eingerichteter Startseite: sagt dazu, dass die Anordnung bleibt');
 await p.click('#saJa');await p.waitForTimeout(200);r=await p.evaluate(()=>({start:S.start.pages[0].items.map(i=>i.id).join(),einfach:S.set.einfach,dock:(S.set.dock||[]).join()}));
 T(r.start==='frage,eine,wecker,schritte'&&r.einfach===true&&r.dock!=='aufgaben','… und legt nur die Frage des Tages obenauf',r);await p.context().close();
 // App mitten in der Einrichtung geschlossen
 p=await seite({name:'C2'});await weiter(p);await p.fill('#suN','Mia');await weiter(p);await p.click('[data-pfad="rutsch"]');await weiter(p);await p.click('[data-leben="tier"]');await weiter(p);await p.click('[data-w="fr:tierarzt"]');await weiter(p);
 T(await txt(p,'#setupScr h1')==='Welche Verträge laufen bei dir?','(Vorbereitung: bis zum Schritt „Verträge“ gegangen)');
 await p.reload();await p.waitForTimeout(800);
 r=await p.evaluate(()=>({h:document.querySelector('#setupScr h1').textContent,abbr:S.intro.rutsch.abbr,sanft:!!document.querySelector('#wSanft'),done:!!S.set.setupDone}));
 T(/Schön, dass du wieder da bist, Mia/.test(r.h)&&r.abbr===1&&!r.sanft&&!r.done,'App geschlossen und wieder geöffnet: „Schön, dass du wieder da bist“ statt von vorn',r);await shot(p,'09-wieder');
 await p.click('#wWeiter');await p.waitForTimeout(150);T(await txt(p,'#setupScr h1')==='Welche Verträge laufen bei dir?'&&await p.evaluate(()=>'tierarzt' in S.intro.wahl.fr),'„Weitermachen“: derselbe Schritt, das Angetippte ist noch da');
 // Zurück-Taste von Android
 T(await p.evaluate(()=>onBack()===true)&&await txt(p,'#setupScr h1')==='Woran soll Kleinkram dich erinnern?','Zurück-Taste geht einen Schritt zurück (statt die App zu verlassen)');
 await p.reload();await p.waitForTimeout(800);
 r=await p.evaluate(()=>({abbr:S.intro.rutsch.abbr,sanft:!!document.querySelector('#wSanft')}));T(r.abbr===2&&r.sanft,'Zweites Mal mittendrin geschlossen: das langsame Tempo wird angeboten',r);
 await p.click('#wSanft');await p.waitForTimeout(150);T(await txt(p,'#setupScr h1')==='Womit fangen wir an?'&&await p.evaluate(()=>S.recurring.some(x=>/Tierarzt/.test(x.title))),'„Langsam angehen“: das schon Angetippte ist angelegt, weiter geht es mit einer einzigen Sache');
 await p.context().close();

 // ---------- D) Jeden Tag ein bisschen ----------
 p=await seite({name:'D'});await weiter(p);await p.fill('#suN','Jonas');await weiter(p);await p.click('[data-pfad="sanft"]');await weiter(p);
 await p.click('#suF');T(await txt(p,'#setupScr h1')==='Womit fangen wir an?','Ohne Auswahl geht es nicht weiter (eine Möglichkeit antippen)');
 await shot(p,'10-eine');await p.click('[data-eine="aufgabe"]');await p.waitForTimeout(120);await p.fill('#inEine','Steuererklärung');await weiter(p);await shot(p,'11-fertig-sanft');await weiter(p);await p.waitForTimeout(400);
 r=await p.evaluate(()=>({done:S.set.setupDone,tempo:S.set.tempo,einfach:S.set.einfach,dock:S.set.dock,start:S.start.pages[0].items.map(i=>i.id).join(),tasks:S.tasks.map(t=>t.title),nav:[...document.querySelectorAll('#nav button,#nav label')].map(e=>e.textContent.trim()),q:document.querySelector('.fq-q')&&document.querySelector('.fq-q').textContent,eine:document.querySelector('.one h2')&&document.querySelector('.one h2').textContent}));
 T(r.done&&r.tempo==='sanft'&&r.einfach&&r.tasks.join()==='Steuererklärung'&&r.eine==='Steuererklärung','Langsames Tempo: die eine Sache ist als Aufgabe angelegt und steht oben',r);
 T(r.start==='eine,frage,eingang,neu,scan,stapel,kopf,schritte'&&r.nav.join()==='Start,Aufgaben,Alles','Einfache Startseite und kurze Leiste unten (Start, Aufgaben, Alles)',r);
 T(r.q==='Hast du ein Auto oder Motorrad?','Die erste Frage des Tages steht da',r.q);await shot(p,'12-start-sanft');
 await p.click('[data-act="fqA"][data-a="ja"]');await p.waitForTimeout(150);
 r=await p.evaluate(()=>({auto:S.intro.leben.auto,box:document.querySelector('.fq').textContent,jetzt:frageJetzt()}));
 T(r.auto===true&&/Das war’s für heute/.test(r.box)&&r.jetzt===null,'Antwort mit einem Tipp; danach ist für heute Schluss (höchstens eine Frage am Tag)',r);
 await p.evaluate(()=>render());T(/Das war’s für heute/.test(await txt(p,'.fq')),'… auch nach dem Neuzeichnen der Startseite');
 // nächster Tag
 await p.clock.setSystemTime(new Date('2026-03-11T08:00:00'));await p.evaluate(()=>render());
 T(await txt(p,'.fq-q')==='Bis wann gilt dein Personalausweis?','Am nächsten Tag kommt die nächste Frage');
 await p.selectOption('.fq [data-my="fq"][data-t="m"]','08');await p.selectOption('.fq [data-my="fq"][data-t="j"]','2031');await p.evaluate(()=>render());
 T(await p.evaluate(()=>[...document.querySelectorAll('.fq [data-my="fq"]')].map(s=>s.value).join()==='08,2031'),'Angefangene Antwort bleibt stehen, auch wenn sich die Startseite neu zeichnet');
 await p.click('[data-act="fqOk"]');await p.waitForTimeout(120);T(await p.evaluate(()=>S.ablauf.length===1&&S.ablauf[0].art==='perso'&&S.ablauf[0].datum==='2031-08-01'),'Monat und Jahr genügen: Ausweis gemerkt (erster Tag des Monats)');
 // „Noch eine“ auf eigenen Wunsch
 await p.click('[data-act="fqMehr"]');await p.waitForTimeout(100);T(await txt(p,'.fq-q')==='Wann ist der nächste TÜV fällig?','„Noch eine“: wer mag, bekommt die nächste Frage gleich (TÜV, weil Auto = ja)');
 await p.click('[data-act="fqA"][data-a="skip"]');await p.waitForTimeout(100);
 T(await p.evaluate(()=>S.intro.fragen.tuev.a==='skip'&&!fragenOffen().some(f=>f.id==='tuev')),'„Heute nicht“: die Frage ist erst einmal weg');
 await p.clock.setSystemTime(new Date('2026-03-13T08:00:00'));T(await p.evaluate(()=>!fragenOffen().some(f=>f.id==='tuev')),'… nach zwei Tagen noch nicht wieder');
 await p.clock.setSystemTime(new Date('2026-03-14T08:00:00'));T(await p.evaluate(()=>fragenOffen().some(f=>f.id==='tuev')),'… nach drei Tagen kommt sie wieder');
 r=await p.evaluate(()=>{S.intro.fragen.tuev={a:'skip',d:'2026-03-01',n:3};return fragenOffen().some(f=>f.id==='tuev')});T(r===false,'Dreimal „Heute nicht“: Kleinkram fragt nicht weiter nach');
 // Mehrfachauswahl, Auswahl, halber Eintrag, Geburtstag
 const zurFrage=async id=>{await p.evaluate(id=>{const I=S.intro;I.frageTag='';FRAGEN.forEach(f=>{if(f.id!==id&&!I.fragen[f.id])I.fragen[f.id]={a:'nein',d:today(),tmp:1}});UI.fqMehr=false;UI.fq=null;go('heute')},id);await p.waitForTimeout(80)};
 const frei=()=>p.evaluate(()=>{const I=S.intro;Object.keys(I.fragen).forEach(k=>{if(I.fragen[k].tmp)delete I.fragen[k]})});
 await zurFrage('vertraege');T(await txt(p,'.fq-q')==='Welche Verträge laufen bei dir?','(Frage „Verträge“ steht an)');
 await p.click('[data-act="fqOk"]');T(await p.evaluate(()=>!(S.contracts||[]).length),'„Merken“ ohne Auswahl legt nichts an');
 await p.click('.fq [data-act="fqChip"][data-k="0"]');await p.click('.fq [data-act="fqChip"][data-k="2"]');await p.evaluate(()=>render());
 T(await p.evaluate(()=>document.querySelectorAll('.fq .chip-btn.on').length===2),'Angetippte Verträge bleiben markiert');await shot(p,'13-frage-wahl');
 await p.click('[data-act="fqOk"]');await p.waitForTimeout(100);T(await p.evaluate(()=>S.contracts.map(c=>c.name+'|'+c.offen).join()==='Handy|true,Strom|true'),'Zwei Verträge als halbe Einträge angelegt');await frei();
 await zurFrage('wohnen');await p.click('.fq [data-act="fqOpt"][data-k="miete"]');await p.waitForTimeout(100);T(await p.evaluate(()=>S.intro.leben.miete===true&&S.intro.leben.eigentum===false),'Auswahlfrage: ein Tipp genügt');await frei();
 await zurFrage('geburtstag');await p.fill('#fqName','Mama');await p.selectOption('#fqT','31');await p.selectOption('#fqM','02');await p.click('[data-act="fqOk"]');
 T(await p.evaluate(()=>!S.events.length),'Geburtstag am 31. Februar wird nicht angenommen');
 await p.selectOption('#fqT','03');await p.selectOption('#fqM','03');await p.click('[data-act="fqOk"]');await p.waitForTimeout(100);
 T(await p.evaluate(()=>S.events.length===1&&S.events[0].kind==='geburtstag'&&S.events[0].repeat==='yearly'&&S.events[0].date==='2026-03-03'&&S.events[0].title==='Mama'),'Geburtstag: Name, Tag, Monat – kommt jedes Jahr wieder');await frei();
 // halber Vertrag wird nachgefragt und lässt sich vervollständigen
 await p.evaluate(()=>{const I=S.intro;I.frageTag='';FRAGEN.forEach(f=>{if(!I.fragen[f.id])I.fragen[f.id]={a:'nein',d:today(),tmp:1}});(S.ablauf||[]).forEach(a=>{if(!a.datum)I.fragen['abl-'+a.id]={a:'nein',d:today(),tmp:1}});go('heute')});
 T(/^Handy: Hast du den Vertrag gerade zur Hand\?$/.test(await txt(p,'.fq-q')||''),'Halber Eintrag: Kleinkram fragt nach dem Handyvertrag',await txt(p,'.fq-q'));
 await p.click('[data-act="fqA"][data-a="tun"]');await p.waitForTimeout(250);
 T(await txt(p,'#sheetHost h2')==='Handy'&&/Noch ohne Frist/.test(await txt(p,'#sheetHost .banner')||''),'„Jetzt eintragen“ öffnet den Vertrag mit dem Hinweis „Noch ohne Frist“');await shot(p,'14-vertrag-offen');
 await p.fill('#cB','2025-06-01');await p.click('#cS');await p.waitForTimeout(200);
 r=await p.evaluate(()=>{const c=S.contracts.find(x=>x.name==='Handy');return{offen:!!c.offen,I:cInfo(c)}});
 T(!r.offen&&r.I.state==='frist'&&r.I.deadline==='2027-04-30','Beginn eingetragen: aus dem halben Eintrag wird ein Vertrag mit Kündigungsfrist (30.4.2027)',r);await frei();
 // letzte Frage: alles zeigen
 await p.evaluate(()=>{const I=S.intro;I.frageTag='';FRAGEN.forEach(f=>{I.fragen[f.id]=I.fragen[f.id]||{a:'nein',d:today()}});S.contracts.forEach(c=>{if(c.offen)I.fragen['ver-'+c.id]={a:'nein',d:today()}});(S.ablauf||[]).forEach(a=>{if(!a.datum)I.fragen['abl-'+a.id]={a:'nein',d:today()}});go('heute')});
 T(/Soll „Alles“ jetzt gleich jede Funktion zeigen\?/.test(await txt(p,'.fq-q')||''),'Wenn nichts mehr zu fragen ist: Angebot, die einfache Ansicht zu verlassen',await txt(p,'.fq-q'));
 await p.click('[data-act="fqA"][data-a="ja"]');await p.waitForTimeout(100);T(await p.evaluate(()=>S.set.einfach===false),'Ja → „Alles“ zeigt wieder jede Funktion');
 await p.clock.setSystemTime(new Date('2026-03-15T08:00:00'));await p.evaluate(()=>render());T(await p.evaluate(()=>!document.querySelector('.fq')),'Ist alles gefragt, verschwindet das Widget von selbst');
 await p.context().close();
 // Langsames Tempo mit „Rechnung“ und „Termin“ als erster Sache
 p=await seite({name:'D2'});await weiter(p);await weiter(p);await p.click('[data-pfad="sanft"]');await weiter(p);await p.click('[data-eine="rechnung"]');await weiter(p);await weiter(p);await p.waitForTimeout(700);
 T(await txt(p,'#sheetHost h2')==='Rechnung scannen'&&await p.evaluate(()=>{const l=document.querySelector('#einLos');return l.tagName==='LABEL'&&l.htmlFor==='scanInput'&&!!document.getElementById('scanInput')}),'Erste Sache „Rechnung“: nach der Einführung erklärt sich das Scannen in drei Schritten, der Knopf öffnet die Kamera');
 await shot(p,'15-scan-erklaerung');await p.context().close();
 p=await seite({name:'D3'});await weiter(p);await weiter(p);await p.click('[data-pfad="sanft"]');await weiter(p);await p.click('[data-eine="termin"]');await p.waitForTimeout(100);await p.fill('#inEine','Zahnarzt Freitag 14 Uhr');await weiter(p);await weiter(p);await p.waitForTimeout(500);
 T(await p.evaluate(()=>document.querySelector('#qIn')&&document.querySelector('#qIn').value==='Zahnarzt Freitag 14 Uhr'&&document.querySelector('#qT')&&/Zahnarzt/.test(document.querySelector('#qT').value)&&document.querySelector('#qH').value==='14:00'),'Erste Sache „Termin“: der Satz steht schon im Eintragen-Fenster, Datum und Uhrzeit sind erkannt');
 await p.context().close();

 // ---------- E) Erste Schritte ----------
 p=await seite({name:'E'});await weiter(p);await weiter(p);await p.click('[data-pfad="rutsch"]');await weiter(p);await weiter(p);await weiter(p);await weiter(p);await weiter(p);await weiter(p);await weiter(p);await p.waitForTimeout(400);
 r=await p.evaluate(()=>({n:document.querySelectorAll('.es-r').length,ok:document.querySelectorAll('.es-r.ok').length,done:S.set.setupDone,leer:S.recurring.length+S.routines.length+(S.contracts||[]).length,tip:!!document.querySelector('.tip')}));
 T(r.done&&r.n===5&&r.ok===0&&r.leer===0&&!r.tip,'Alles übersprungen: App ist offen, nichts angelegt, „Erste Schritte“ zeigt fünf offene Zeilen',r);await shot(p,'16-erste-schritte');
 await p.click('.es-r[data-k="fest"]');await p.waitForTimeout(200);T(!!await p.$('#qIn'),'„Halte eine Sache fest“ öffnet das Eintragen');await p.fill('#qIn','Müll rausbringen');await p.waitForTimeout(100);await p.click('#qSave');await p.waitForTimeout(200);
 T(await p.evaluate(()=>document.querySelector('.es-r[data-k="fest"]').classList.contains('ok')),'… und hakt sich danach von selbst ab');
 await p.click('.es-r[data-k="frist"]');await p.waitForTimeout(200);T(await txt(p,'#sheetHost h2')==='Woran soll Kleinkram dich erinnern?'&&await p.evaluate(()=>document.querySelector('#wOk').disabled),'„Frist“ öffnet die Liste zum Antippen; „Merken“ geht erst mit Auswahl');
 await p.click('#sheetHost [data-w="fr:pass"]');await p.waitForTimeout(80);await p.selectOption('#sheetHost [data-my="pass"][data-t="m"]','11');await p.selectOption('#sheetHost [data-my="pass"][data-t="j"]','2030');await p.click('#sheetHost [data-w="fr:zahn"]');await p.waitForTimeout(80);
 T(await p.evaluate(()=>document.querySelector('#sheetHost [data-my="pass"][data-t="m"]').value==='11'),'Im Fenster bleibt das Datum beim Weitertippen stehen');
 r=await p.evaluate(()=>{const s=document.querySelector('#sheetHost .sheet'),k=document.querySelector('#wOk').getBoundingClientRect(),q=s.getBoundingClientRect();return{lang:s.scrollHeight>s.clientHeight+40,sicht:k.bottom<=q.bottom+1&&k.top>q.top}});T(r.lang&&r.sicht,'Lange Liste im Fenster: „Merken“ bleibt sichtbar',r);
 await p.click('#wOk');await p.waitForTimeout(200);T(await p.evaluate(()=>S.ablauf.some(a=>a.art==='pass'&&a.datum==='2030-11-01')&&S.recurring.some(x=>x.title==='Zahnarzt-Kontrolle'&&x.next==='2026-09-10')&&document.querySelector('.es-r[data-k="frist"]').classList.contains('ok')),'Reisepass und Zahnarzt gemerkt; der Schritt ist abgehakt');
 await p.click('.es-r[data-k="tun"]');await p.waitForTimeout(300);T(await p.evaluate(()=>!!document.querySelector('#focusHost').innerHTML),'„Nur 5 Minuten“ startet den Fokus mit der eingetragenen Aufgabe');
 await p.evaluate(()=>{document.querySelector('#focusHost').innerHTML='';const t=S.tasks[0];t.started=true;S.docs.push({id:'d1',kind:'dokument',date:today(),year:2026,title:'Brief'});S.set.tips={start:1};save();render()});await p.waitForTimeout(200);
 r=await p.evaluate(()=>({fin:!!document.querySelector('.es-fin'),p:S.points,log:S.log.filter(l=>/Erste Schritte/.test(l.w)).length}));T(r.fin&&r.log===1,'Alle fünf geschafft: Abschluss-Kästchen und einmalig 20 Punkte',r);
 await p.evaluate(()=>render());await p.waitForTimeout(150);T(await p.evaluate(()=>S.log.filter(l=>/Erste Schritte/.test(l.w)).length===1),'… die Punkte gibt es nur einmal');
 const vE=await daten(p);await p.click('[data-act="esWeg"]');await p.waitForTimeout(100);T(await p.evaluate(()=>!S.start.pages[0].items.some(i=>i.id==='schritte'))&&await daten(p)===vE,'„Entfernen“ räumt nur das Kästchen weg, keine Daten');

 // ---------- F) Erklärung beim ersten Öffnen, Fragezeichen ----------
 r=await p.evaluate(()=>{const out=[];Object.keys(EIN).forEach(id=>{if(!FNI[id])out.push('unbekannt: '+id);else if(!EIN[id].s||EIN[id].s.length<2||EIN[id].s.length>4)out.push('Schritte: '+id)});return out});
 T(r.length===0,'Jede Erklärung gehört zu einer Funktion und hat zwei bis vier Schritte',r);
 r=await p.evaluate(()=>{const f=FNI.scan;S.docs=[];save();render();const vor=document.querySelector('#stGrid [data-fn="scan"], #stGrid label[for="scanInput"]');return{neu:introNeu(f),tag:vor&&vor.tagName}});
 T(r.neu&&r.tag==='BUTTON','Noch nie geöffnet: das Symbol „Rechnung scannen“ führt erst zur Erklärung',r);
 await p.evaluate(()=>fnOpen('vertraege'));await p.waitForTimeout(200);
 r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2').textContent,k:document.querySelector('#sheetHost .date-line').textContent,n:document.querySelectorAll('#sheetHost .ein-s li').length,b:[...document.querySelectorAll('#sheetHost .stack .btn')].map(x=>x.textContent.trim()),tab:UI.tab}));
 T(r.h==='Verträge'&&/Zum ersten Mal hier/i.test(r.k)&&r.n===3&&r.b.join('|')==='Verträge antippen|Erst mal nur ansehen'&&r.tab!=='ablage','Erstes Öffnen von „Verträge“: drei Schritte, dann „Verträge antippen“ oder „Erst mal nur ansehen“',r);await shot(p,'17-erstes-oeffnen');
 await p.click('#einLos');await p.waitForTimeout(200);T(await txt(p,'#sheetHost h2')==='Welche Verträge laufen bei dir?','Der Knopf führt zur ersten echten Eingabe (Liste zum Antippen)');await p.evaluate(()=>closeSheet());
 await p.evaluate(()=>fnOpen('vertraege'));await p.waitForTimeout(150);T(await p.evaluate(()=>UI.tab==='ablage'&&UI.abl==='vertraege'&&!document.querySelector('#sheetHost').innerHTML),'Beim zweiten Mal öffnet die Funktion direkt');
 r=await p.evaluate(()=>{const out=[];FN.forEach(f=>{if(!EIN[f.id]||!fnDa(f)||!fnAn(f))return;S.intro.gesehen={};closeSheet();try{const z=introNeu(f);fnOpen(f.id);const h=document.querySelector('#sheetHost h2');if(z&&!(h&&h.textContent===f.t&&document.querySelector('#sheetHost .ein-s')))out.push(f.id+': keine Erklärung')}catch(e){out.push(f.id+': '+e.message)}});closeSheet();go('heute');return out});
 T(r.length===0,'Jede Funktion mit Erklärung zeigt sie beim ersten Öffnen ohne Fehler',r);
 await p.evaluate(()=>go('kalender'));T(await p.evaluate(()=>document.querySelector('.h-hilfe')&&document.querySelector('.h-hilfe').dataset.fn==='kalender'),'Fragezeichen in der Kopfzeile: im Kalender');
 r=await p.evaluate(()=>{const out={};UI.auf='routinen';go('aufgaben');out.r=document.querySelector('.h-hilfe').dataset.fn;UI.auf='wdh';render();out.w=document.querySelector('.h-hilfe').dataset.fn;UI.abl='garantie';go('ablage');out.g=document.querySelector('.h-hilfe').dataset.fn;UI.abl='belege';render();out.b=document.querySelector('.h-hilfe').dataset.fn;go('heute');out.h=!!document.querySelector('.h-hilfe');go('ich');out.i=!!document.querySelector('.h-hilfe');return out});
 T(r.r==='routinen'&&r.w==='wdh'&&r.g==='ausweise'&&r.b==='belege'&&!r.h&&!r.i,'… es kennt den Bereich (Routinen, Wiederkehrend, Ausweise, Belege); auf Start und „Alles“ steht keins',r);
 await p.evaluate(()=>{UI.abl='vertraege';go('ablage')});await p.click('.h-hilfe');await p.waitForTimeout(200);T(await txt(p,'#sheetHost h2')==='Verträge'&&!!await p.$('#sheetHost .ein-s'),'Antippen öffnet die Karte mit „So geht’s“');await p.evaluate(()=>closeSheet());
 // leere Zustände erklären sich und bieten das Antippen an
 r=await p.evaluate(()=>{S.recurring=[];S.routines=[];UI.auf='wdh';go('aufgaben');const a=!!document.querySelector('.empty [data-act="inWahl"][data-k="fr"]');UI.auf='routinen';render();const b=!!document.querySelector('.empty [data-act="inWahl"][data-k="ro"]');return{a,b}});
 T(r.a&&r.b,'Leere Listen (Wiederkehrend, Routinen) erklären sich und bieten „Vorschläge antippen“ an',r);
 await p.click('.empty [data-act="inWahl"]');await p.waitForTimeout(200);await p.click('#sheetHost [data-w="ro:1"]');await p.click('#wOk');await p.waitForTimeout(150);T(await p.evaluate(()=>S.routines.length===1&&S.routines[0].title==='10 Minuten aufräumen'),'… ein Tipp, und die Routine ist da');

 // ---------- G) Einführung & Tempo ----------
 await p.evaluate(()=>{go('ich');UI.fnQ=''});await p.fill('#fnQ','tempo');await p.waitForTimeout(100);T(await p.evaluate(()=>[...document.querySelectorAll('#fnList .fr-t b')].map(e=>e.textContent)[0]==='Einführung & Tempo'),'Suche „tempo“ findet „Einführung & Tempo“');
 await p.click('.fr-m[data-fn="einrichtung"]');await p.waitForTimeout(200);T(await txt(p,'#sheetHost h2')==='Einführung & Tempo','… und öffnet das Fenster');await shot(p,'18-tempo');
 const vG=await daten(p);
 r=await p.evaluate(()=>{const q=k=>document.querySelector(k),h=id=>S.start.pages.some(pg=>pg.items.some(i=>i.k==='w'&&i.id===id));const a=h('frage');q('#tpFrage').click();const b=h('frage');q('#tpFrage').click();const c=h('frage');q('#tpEs').click();const d=h('schritte');return{a,b,c,d}});
 T(r.a&&!r.b&&r.c&&r.d&&await daten(p)===vG,'Schalter legen „Frage des Tages“ und „Erste Schritte“ auf die Startseite oder nehmen sie weg – Daten unberührt',r);
 await p.evaluate(()=>{document.querySelector('#tpEinfach').click()});T(await p.evaluate(()=>S.set.einfach===true),'Einfache Ansicht einschalten');
 await p.evaluate(()=>{closeSheet();UI.fnQ='';go('ich')});await p.waitForTimeout(100);
 r=await p.evaluate(()=>({h:[...document.querySelectorAll('.fr-h')].map(e=>e.textContent),n:document.querySelectorAll('#fnList .fr').length,k:document.querySelector('[data-act="alleAuf"]')&&document.querySelector('[data-act="alleAuf"]').textContent}));
 T(r.h.join()==='Für den Anfang'&&r.n>=5&&r.n<=8&&/Alle \d+ Funktionen zeigen/.test(r.k||''),'„Alles“ in der einfachen Ansicht: erst nur das Wichtigste, darunter „Alle … Funktionen zeigen“',r);await shot(p,'19-alles-einfach');
 await p.fill('#fnQ','kündigen');await p.waitForTimeout(100);T(await p.evaluate(()=>[...document.querySelectorAll('#fnList .fr-t b')].map(e=>e.textContent).includes('Briefe schreiben')),'Die Suche findet trotzdem alles');await p.fill('#fnQ','');await p.waitForTimeout(100);
 await p.click('[data-act="alleAuf"]');await p.waitForTimeout(100);T(await p.evaluate(()=>document.querySelectorAll('.fr-h').length>=6&&!!document.querySelector('[data-act="tempo"]')),'Ein Tipp zeigt alle Themen; unten lässt sich die einfache Ansicht ändern');
 await p.evaluate(()=>tempoSheet());await p.click('#tpVe');await p.waitForTimeout(150);T(/Startseite umstellen\?/.test(await txt(p,'#sheetHost h2')||''),'Vorlage wechseln fragt vorher nach');
 await p.click('#cOk');await p.waitForTimeout(250);T(await p.evaluate(()=>S.start.art==='einfach'&&UI.tab==='heute')&&await daten(p)===vG,'Umgestellt auf die einfache Startseite – alle Daten unverändert');
 r=await p.evaluate(()=>{tempoSheet();document.querySelector('#tpErk').click();const aus=S.intro.alt===true;S.intro.gesehen={};const z1=introNeu(FNI.wecker);document.querySelector('#tpErk').click();const z2=introNeu(FNI.wecker);closeSheet();return{aus,z1,z2}});
 T(r.aus&&!r.z1&&r.z2,'Erklärungen beim ersten Öffnen lassen sich aus- und wieder einschalten',r);

 // ---------- H) Halbe Einträge sind überall sicher ----------
 r=await p.evaluate(()=>{const out=[];S.contracts=[];S.ablauf=[];einVertrag(0);einVertrag(4);einAbl('tuev','');einAbl('perso','2027-05');S.set.mods.papier=true;save();
  const tu=(n,f)=>{try{f()}catch(e){out.push(n+': '+e.message)}};
  tu('render',()=>render());tu('Verträge',()=>{UI.abl='vertraege';go('ablage')});const chips=[...document.querySelectorAll('.chip')].filter(c=>/Beginn fehlt noch/.test(c.textContent)).length;
  tu('Fristen',()=>{UI.abl='garantie';go('ablage')});const fehlt=[...document.querySelectorAll('.chip')].filter(c=>/Datum fehlt noch/.test(c.textContent)).length;
  tu('Widgets',()=>{['vertraege','fristen','bald','zahlen'].forEach(w=>{WG[w].sz.forEach(z=>WG[w].r(z))})});
  tu('Export',()=>{exportSheet();closeSheet()});
  tu('Ablauf-Fenster',()=>{ablaufSheet(S.ablauf.find(a=>!a.datum).id)});const ern=!!document.querySelector('#aR');closeSheet();
  tu('Brief',()=>{briefSheet('kuendigung',{cid:S.contracts[0].id})});const brief=document.querySelector('#sheetHost')?document.querySelector('#sheetHost').textContent.length>50:false;closeSheet();
  for(let i=0;i<3;i++)tu('sync',()=>{syncContracts();syncAblauf()});
  return{out,chips,fehlt,ern,brief,tasks:S.tasks.filter(t=>t.cid||t.ablId).map(t=>t.title)}});
 T(r.out.length===0&&r.chips===2&&r.fehlt===1&&!r.ern&&r.brief,'Halbe Einträge: Listen, Widgets, Kalender-Export, Fenster und Kündigungsbrief laufen ohne Fehler; „Beginn fehlt noch“ / „Datum fehlt noch“ steht dran',r);
 T(r.tasks.length===0,'Keine Aufgabe aus halben Einträgen',r.tasks);
 r=await p.evaluate(()=>{const a=S.ablauf.find(x=>!x.datum);ablaufSheet(a.id);document.querySelector('#aD').value='2026-04-05';document.querySelector('#aS').click();syncAblauf();return{d:a.datum,t:S.tasks.filter(t=>t.ablId===a.id).map(t=>t.title+'|'+t.due)}});
 T(r.d==='2026-04-05'&&r.t.length===1&&/TÜV.*läuft am 5\.4\.2026 ab/.test(r.t[0])&&/\|2026-04-05$/.test(r.t[0]),'Datum nachgetragen: der TÜV wird ganz normal zur Aufgabe (Vorlauf ein Monat)',r);
 await p.context().close();

 // ---------- I) Bisherige Nutzer: nichts ändert sich ungefragt ----------
 const ALT={v:1,name:'Erika',points:215,log:[],events:[],tasks:[{id:'t1',title:'Altpapier',cat:'privat',due:null,created:'2026-01-05',postponed:0,started:false,done:null,steps:[],cost:null,bundle:'',buddy:null}],
  recurring:[{id:'r1',title:'Winterreifen aufziehen',cat:'privat',every:12,next:'2026-10-15',lead:21,cost:null,lastGen:null}],routines:[{id:'ro1',title:'Bett machen',pflicht:true,days:[],freq:'daily',n:1,wd:0,time:'',link:null}],
  contracts:[{id:'c1',name:'Strom Wohnung',anbieter:'Stadtwerke',typ:'strom',betrag:62,intervall:1,beginn:'2024-01-01',laufzeit:12,modus:'monatlich',verl:0,frist:1,fristU:'m',vnr:'',knr:'',notiz:'',lead:45}],
  allDone:[],bonusDays:[],active:[],pot:{entries:[],payouts:[],month:12},docs:[],tax:{},m2:1,m3:1,set:{sound:true,haptic:true,freizeit:true,oneThing:false,setupDone:true,gwMig:1,tips:{start:1,alle:1},neu:['start'],mods:{kalender:true,papier:true,haus:false,wecker:true,handy:true,spiel:true},dock:['kalender','aufgaben','ablage']},
  start:{v:1,art:'voll',pages:[{id:'p1',name:'Start',items:[{k:'w',id:'eine',sz:'g'},{k:'a',id:'scan'},{k:'a',id:'wecker'},{k:'w',id:'routinen',sz:'g'}]}]}};
 p=await seite({name:'I',stand:ALT});await p.waitForTimeout(1300);
 r=await p.evaluate(()=>({scr:!!document.getElementById('setupScr'),alt:S.intro&&S.intro.alt,start:S.start.pages[0].items.map(i=>i.id).join(),frz:S.set.freizeit,rt:S.routines.length,rec:S.recurring.length,neu:document.querySelector('#sheetHost h2')&&document.querySelector('#sheetHost h2').textContent,knopf:[...document.querySelectorAll('#sheetHost .stack .btn')].map(b=>b.textContent.trim()),nav:[...document.querySelectorAll('#nav button,#nav label')].map(e=>e.textContent.trim()).join()}));
 T(!r.scr&&r.alt===true&&r.start==='eine,scan,wecker,routinen'&&r.frz===true&&r.rt===1&&r.rec===1&&r.nav==='Start,Kalender,Aufgaben,Ablage,Alles','Update bei bisherigen Nutzern: keine Einführung, Startseite, Leiste, Routinen und Einstellungen unverändert',r);
 r.txt=await p.evaluate(()=>document.querySelector('#sheetHost').textContent);
 T(r.neu==='Das ist neu'&&/Einführung in deinem Tempo/.test(r.txt)&&/Papier-Stapel/.test(r.txt)&&!/Deine Startseite gehört dir/.test(r.txt),'Einmaliger Hinweis auf das Neue seit der letzten Version (Tempo und Papier-Stapel in einem Fenster)',{neu:r.neu});await shot(p,'20-update');
 await p.click('#sheetHost [data-act="tempo"]');await p.waitForTimeout(200);T(await txt(p,'#sheetHost h2')==='Einführung & Tempo'&&await p.evaluate(()=>!document.querySelector('#tpErk').checked&&!document.querySelector('#tpEinfach').checked&&!document.querySelector('#tpFrage').checked),'„Ansehen“ öffnet „Einführung & Tempo“ – alles ist aus, bis man es einschaltet');
 await p.evaluate(()=>closeSheet());
 r=await p.evaluate(()=>{fnOpen('vertraege');const a=UI.tab==='ablage'&&!document.querySelector('#sheetHost').innerHTML;go('heute');const l=document.querySelector('#stGrid label[for="scanInput"]');fnOpen('wecker');const w=document.querySelector('#sheetHost h2')?document.querySelector('#sheetHost h2').textContent:'';closeSheet();return{a,l:!!l,w}});
 T(r.a&&r.l&&!/Zum ersten Mal/.test(r.w),'Keine Erklärungen ungefragt: Funktionen öffnen wie gewohnt, „Rechnung scannen“ startet direkt die Kamera',r);
 await p.reload();await p.waitForTimeout(1300);T(await p.evaluate(()=>!document.querySelector('#sheetHost').innerHTML&&!document.getElementById('setupScr')),'Beim nächsten Start kommt der Hinweis nicht wieder');
 await p.context().close();

 // ---------- J) In der App: Schritt „Erinnerungen“ ----------
 p=await seite({name:'J',app:true});await weiter(p);await weiter(p);await p.click('[data-pfad="rutsch"]');await weiter(p);await weiter(p);await weiter(p);await weiter(p);await weiter(p);
 T(await txt(p,'#setupScr h1')==='Soll Kleinkram sich melden?','In der App gibt es den Schritt „Erinnerungen“');await shot(p,'21-erinnern');
 await p.evaluate(()=>{document.querySelector('#inBrief').click();document.querySelector('#inRemind').click();document.querySelector('#inBriefT').value='06:30'});await weiter(p);await p.waitForTimeout(150);
 r=await p.evaluate(()=>({b:S.set.brief,t:S.set.briefTime,r:S.set.remind,perm:window.__perm}));T(r.b===true&&r.t==='06:30'&&r.r===true&&r.perm===1,'Schalter und Uhrzeit sind gemerkt; Android wird genau einmal um Erlaubnis gefragt',r);
 await weiter(p);await weiter(p);await p.waitForTimeout(400);T(await p.evaluate(()=>S.set.setupDone&&!fragenOffen().some(f=>f.id==='erinnern'||f.id==='brief')),'Danach fragt die „Frage des Tages“ nicht noch einmal nach Erinnerungen');
 await p.context().close();
 // ohne Erlaubnis im Rutsch: die Frage kommt später als Frage des Tages
 p=await seite({name:'J2',app:true});await weiter(p);await weiter(p);await p.click('[data-pfad="sanft"]');await weiter(p);await p.click('[data-eine="nichts"]');await weiter(p);await weiter(p);await p.waitForTimeout(400);
 r=await p.evaluate(()=>{const I=S.intro;FRAGEN.forEach(f=>{if(f.id!=='erinnern')I.fragen[f.id]={a:'nein',d:today()}});go('heute');const q=document.querySelector('.fq-q').textContent;document.querySelector('[data-act="fqA"][data-a="ja"]').click();return{q,r:S.set.remind,perm:window.__perm}});
 T(/melden, wenn etwas fällig wird/.test(r.q)&&r.r===true&&r.perm===1,'Langsames Tempo in der App: Erinnerungen kommen als Frage des Tages (ein Tipp, dann fragt Android)',r);
 await p.context().close();

 // ---------- K) Dunkel ----------
 if(BILDER){p=await seite({name:'K',dunkel:true});await weiter(p);await weiter(p);await shot(p,'22-tempo-dunkel');await p.click('[data-pfad="rutsch"]');await weiter(p);await p.click('[data-leben="auto"]');await shot(p,'23-leben-dunkel');await weiter(p);await p.click('[data-w="fr:perso"]');await shot(p,'24-fristen-dunkel');await p.context().close()}
 T(fehler.length===0,'Keine Fehler in der Seite',fehler);
 T(fremd.length===0,'Kein Aufruf an fremde Server',fremd.slice(0,5));
 }catch(e){bad++;console.log('ABBRUCH '+(e&&e.stack||e).toString().slice(0,700))}
 console.log(ok+' ok, '+bad+' Fehler');await b.close();process.exit(bad?1:0)})();
