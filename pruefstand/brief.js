/* „Brief verstehen“ (35 Engine, 36 Zwischenschicht, 37 Oberfläche) im Browser.
   Die Texterkennung ist nachgestellt: Sie gibt den Text zurück, den die Prüfung vorgibt (mit Lese-Sicherheit je Zeile).
   Geprüft wird die Oberfläche und ihr Anschluss an Kleinkram – nicht, wie gut die Engine Briefe versteht
   (dafür: brief-engine/engine/alles-pruefen.sh).
   Aufruf: node brief.js [bilder]     (Server: node srv.js; Uhr steht fest auf dem 13.12.2026) */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const {OHNE}=require('./ohne-einfuehrung');
const BILDER=process.argv.includes('bilder'),SHOTS=path.join(__dirname,'shots');if(BILDER)fs.mkdirSync(SHOTS,{recursive:true});
let ok=0,bad=0;const T=(c,m,x)=>{if(c){ok++;console.log('✓ '+m)}else{bad++;console.log('✗ '+m+(x!==undefined?' → '+JSON.stringify(x).slice(0,700):''))}};
const JETZT='2026-12-13T10:00:00';
const LESUNG=(ordner,n)=>JSON.parse(fs.readFileSync(path.join(__dirname,ordner,n+'.json'),'utf8'));
const VERNEINUNG='Stadtwerke Musterstadt GmbH\nKraftwerkstraße 1, 12345 Musterstadt\n\nKundennummer: SW-2026-1254\nMusterstadt, 12.12.2026\n\nZahlungserinnerung\n\nSehr geehrte Frau Demir,\n\nvielen Dank, Ihre Zahlung über 348,50 EUR ist am 09.12.2026 bei uns eingegangen. Unsere Zahlungserinnerung hat sich mit Ihrer Überweisung überschnitten.\n\nSie müssen den Betrag nicht erneut bezahlen.\n\nMit freundlichen Grüßen\nIhre Stadtwerke Musterstadt';
const ZWEI_FRISTEN='Jobcenter Musterstadt\nMusterstadt, 10.12.2026\n\nSehr geehrte Frau Demir,\nBitte reichen Sie die Kontoauszüge bis zum 20.12.2026 ein. Den Arbeitsvertrag senden Sie bitte bis zum 05.01.2027.\nMit freundlichen Grüßen';
const ZWEI_ARTEN='Aufhebungs- und Erstattungsbescheid\nSehr geehrte Frau Demir,\nDie Leistungen sind zu erstatten. Gegen diesen Bescheid ist ein Widerspruch möglich (Rechtsbehelfsbelehrung). Diese Anhörung gibt Ihnen Gelegenheit, sich zu äußern, da Sie Leistungen zu Unrecht erhalten haben.\nMit freundlichen Grüßen';
const SEITE2='Rechtsbehelfsbelehrung\nGegen diesen Bescheid können Sie innerhalb eines Monats nach Bekanntgabe Widerspruch erheben. Der Widerspruch ist schriftlich oder zur Niederschrift beim Jobcenter Musterstadt einzulegen.';
(async()=>{const b=await chromium.launch();const fehler=[],fremd=[];
 const seite=async(opt={})=>{const ctx=await b.newContext({viewport:{width:opt.breite||390,height:844},deviceScaleFactor:BILDER?2:1,serviceWorkers:'block',timezoneId:'Europe/Berlin',locale:'de-DE',colorScheme:opt.dunkel?'dark':'light',permissions:['clipboard-read','clipboard-write']});const p=await ctx.newPage();
  p.on('pageerror',e=>fehler.push((opt.name||'')+': '+e.message));
  p.on('request',q=>{const u=q.url();if(!u.startsWith('http://localhost:8123')&&!u.startsWith('blob:')&&!u.startsWith('data:'))fremd.push(u)});
  await p.clock.install({time:new Date(JETZT)});
  if(opt.ohneEngine)await p.route('**/js/35-brief-engine.js',r=>r.fulfill({body:'/* keine Engine */',contentType:'text/javascript'}));
  await p.goto('http://localhost:8123/');await p.waitForTimeout(700);if(opt.neu)return p;
  await p.evaluate(OHNE);
  /* nachgestellt: Texterkennung liefert window.__ocr, das Foto wird nicht beschnitten */
  await p.evaluate(()=>{window.__ocr={text:'',lines:[]};window.__gelesen=0;ocrFull=async()=>{window.__gelesen++;return JSON.parse(JSON.stringify(window.__ocr))};prepDoc=async f=>loadImg(f);
   window.__datei=()=>new Promise(r=>{const c=document.createElement('canvas');c.width=600;c.height=800;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,600,800);x.fillStyle='#222';for(let i=0;i<20;i++)x.fillRect(60,80+i*30,400,6);c.toBlob(bl=>r(new File([bl],'brief.jpg',{type:'image/jpeg'})),'image/jpeg',.8)});
   window.__zeilen=(text,conf)=>{window.__ocr={text,lines:text.split('\n').map((t,i)=>({text:t,x:40,y:40+i*30,w:500,h:24,block:0,conf:typeof conf==='function'?conf(t):90})),width:600,height:800,mit:'eigen'}};
   S.set.tips={start:1,alle:1,ablage:1,pdf:1};save();go('heute')});
  return p};
 const shot=async(p,n)=>{if(BILDER)await p.screenshot({path:path.join(SHOTS,'bv-'+n+'.png')})};
 const txt=(p,sel)=>p.evaluate(s=>{const e=document.querySelector(s);return e?e.textContent.replace(/\s+/g,' ').trim():null},sel);
 const brief=(p,id)=>p.evaluate(i=>BRIEF.beispielBriefe(new Date(2026,11,13)).find(x=>x.id===i).text,id);
 const offen=(p,text)=>p.evaluate(t=>{closeSheet();return bvOeffnen({text:t})},text);
 const foto=async(p,text,conf)=>{await p.evaluate(async([t,c])=>{window.__zeilen(t,c?z=>new RegExp(c).test(z)?38:92:null);smartPhoto(await window.__datei())},[text,conf||'']);await p.waitForFunction(()=>!!document.querySelector('#sheetHost h2')&&!/Schaue mir das Foto an/.test(document.querySelector('#sheetHost h2').textContent),null,{timeout:15000});await p.waitForTimeout(150)};
 const zu=async p=>{await p.evaluate(()=>{closeSheet();if(document.querySelector('#bvScr'))bvZu(true)})};
 let p,r,t;
 try{
 // ---------- A) Grundzustand: da, aber unsichtbar ----------
 p=await seite({name:'A'});const MIT=await brief(p,'mitwirkung');
 r=await p.evaluate(()=>({module:document.querySelectorAll('script[src^="js/"]').length,an:bvAn(),engine:bvEngine()&&bvEngine().id,global:Object.keys(BV_ENGINES).join(),thema:FNI.verstehen&&FNI.verstehen.th,nach:FN[FN.findIndex(f=>f.id==='stapel')+1].id,
   such:['amt','jobcenter','übersetzen','brief verstehen','bescheid erklären'].map(q=>fnSuche(q)[0]&&fnSuche(q)[0].id).join(),plus:(()=>{quickSheet();const h=document.querySelector('#sheetHost').innerHTML;closeSheet();return /bvStart|Brief verstehen/.test(h)})(),start:JSON.stringify(S.start).includes('verstehen'),dock:(S.set.dock||[]).includes('verstehen')}));
 T(r.module===37&&r.an&&r.engine==='a'&&r.global==='a','Drei neue Module geladen; die Oberfläche hat genau eine Engine („a“) über die Zwischenschicht',r);
 T(r.thema==='papiere'&&r.nach==='verstehen'&&r.such==='verstehen,verstehen,verstehen,verstehen,verstehen','„Brief verstehen“ steht in „Alles“ unter Papiere & Briefe; die Suche findet es mit amt, jobcenter, übersetzen …',r);
 T(!r.plus&&!r.start&&!r.dock,'Sonst unsichtbar: kein Platz in der Leiste, kein Widget, keine Kachel im Plus',r);
 r=await p.evaluate(()=>{const ctx={};for(const n of ['UI','W','S','FN'])ctx[n]=typeof eval(n);return{ctx,lex:['TYPES','MUSTER','LISTE','LANGS','GLOSSAR','REPLIES','ENGINE'].filter(n=>{try{eval(n);return true}catch(e){return false}})}});
 T(r.ctx.UI==='object'&&r.ctx.W==='function'&&!r.lex.length,'Die Engine legt nur BRIEF an; Kleinkrams eigene Namen (UI, W …) bleiben unberührt',r);
 {const lies=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8').replace(/am \d{1,2}\.\d{1,2}\.\d{4}\./,'am <Bautag>.');   /* alles-pruefen.sh baut neu und schreibt den Bautag in den Kopf */
  T(lies('www/js/35-brief-engine.js')===lies('brief-engine/brief-engine.js'),'Das Engine-Bündel in der App ist das gelieferte (brief-engine/brief-engine.js; nur der Bautag im Kopf darf abweichen)')}

 // ---------- B) Kachel → Text einfügen → Bildschirm ----------
 await p.evaluate(()=>fnOpen('verstehen'));await p.waitForTimeout(200);
 r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2').textContent,kam:!!document.querySelector('label[for="bvF"]'),gal:!!document.querySelector('label[for="bvFG"]'),text:!!document.querySelector('#bvTx')}));
 T(r.h==='Brief verstehen'&&r.kam&&r.gal&&r.text,'Kachel öffnet „Brief verstehen“: fotografieren, Galerie oder Text einfügen',r);await shot(p,'01-start');
 await p.evaluate(()=>{document.querySelector('#sheetHost details').open=true});await p.fill('#bvTx','zu kurz');await p.click('#bvTxGo');
 T(!await p.$('#bvScr')&&/Text des Briefs einfügen/.test(await txt(p,'.toast')||''),'Zu wenig Text: Hinweis statt leerem Bildschirm');
 await p.fill('#bvTx',MIT);await p.click('#bvTxGo');await p.waitForSelector('#bvScr');
 r=await p.evaluate(()=>({kopf:document.querySelector('.bv-kopf').textContent,tabs:[...document.querySelectorAll('[data-bvt]')].map(x=>x.textContent+(x.classList.contains('on')?'*':'')).join(),h2:document.querySelector('.bv-haupt h2').textContent,fakten:[...document.querySelectorAll('.bv-fakt')].map(x=>x.textContent.replace(/\s+/g,' ')),heiss:document.querySelectorAll('.bv-fakt.hot').length,
   h3:[...document.querySelectorAll('.bv-in h3')].map(x=>x.textContent),haken:document.querySelectorAll('[data-bvh]').length,fuss:[...document.querySelectorAll('.bv-foot .btn')].map(x=>x.textContent.trim()),sheet:document.querySelector('#sheetHost').innerHTML===''}));
 T(/Brief vom 10\.12\.2026/.test(r.kopf)&&/Jobcenter Musterstadt/.test(r.kopf)&&r.tabs==='Erklärt*,Original,Antworten'&&r.h2==='Das Amt braucht noch Unterlagen'&&r.sheet,'Brief-Bildschirm: Absender und Datum oben, drei Reiter, „Erklärt“ zuerst',r);
 T(r.fakten.length===1&&/Frist/.test(r.fakten[0])&&/28\. Dezember 2026/.test(r.fakten[0])&&/Noch 15 Tage/.test(r.fakten[0])&&r.heiss===1,'Die Frist steht groß oben, mit „Noch 15 Tage“',r.fakten);
 T(r.h3.join('|')==='Einfach erklärt|Das müssen Sie tun|Was passiert, wenn nicht?|Fragen an den Brief|Schwierige Wörter aus dem Brief'&&r.haken===5&&r.fuss.join('|')==='Frist als Aufgabe|Ablegen','Erklärt: Warum, Checkliste (5), Was passiert wenn nicht, Fragen, schwierige Wörter; unten „Frist als Aufgabe“ und „Ablegen“',r);
 T(await p.evaluate(()=>S.tasks.length===0&&S.docs.length===0),'Beim Öffnen wird nichts angelegt');await shot(p,'02-erklaert');
 await p.check('[data-bvh="1"]');await p.click('[data-bvt="orig"]');await p.click('[data-bvt="erkl"]');
 T(await p.evaluate(()=>document.querySelector('[data-bvh="1"]').checked&&!document.querySelector('[data-bvh="0"]').checked),'Ein Häkchen in der Checkliste bleibt beim Wechsel der Reiter');
 r=[];for(let i=0;i<5;i++){await p.click(`[data-bvq="${i}"]`);r.push(await txt(p,'#bvAns'))}
 T(r.every(x=>x&&x.length>20)&&/28\. Dezember 2026/.test(r[2])&&/Nein\./.test(r[1])&&/Einkommensnachweise/.test(r[4]),'Fragen an den Brief: jede der fünf Fragen bekommt eine Antwort (Frist, Zahlen, Unterlagen aus dem Brief)',r.map(x=>x&&x.slice(0,60)));
 await p.click('[data-bvq="2"]');await p.click('#bvAns [data-bvz="frage"]');await p.waitForTimeout(150);
 r=await p.evaluate(()=>({tab:BV.tab,sicht:BV.sicht,mark:[...document.querySelectorAll('.bv-papier mark')].map(m=>m.textContent).join(''),sichtbar:(()=>{const m=document.querySelector('#bvHl').getBoundingClientRect(),c=document.querySelector('#bvC').getBoundingClientRect();return m.top>=c.top&&m.bottom<=c.bottom})()}));
 T(r.tab==='orig'&&r.sicht==='ganz'&&/bis zum 28\.12\.2026 nachzureichen/.test(r.mark)&&r.sichtbar,'„Stelle im Brief zeigen“ springt in den ganzen Brief, die Stelle ist markiert und im Bild',r);await shot(p,'03-stelle');
 await p.click('[data-bvs="satz"]');
 r=await p.evaluate(()=>({n:document.querySelectorAll('.bv-saetze li').length,p:document.querySelectorAll('.bv-saetze li.p').length,note:document.querySelector('.bv-scroll p.small').textContent,strich:[...document.querySelectorAll('.bv-saetze li.p button')].some(b=>/^\s*[-•–]/.test(b.textContent)),rest:/[{}⟦⟧⟪⟫]/.test(document.querySelector('.bv-saetze').textContent)}));
 T(r.n===10&&r.p===3&&/7 von 7 Sätzen stammen aus festen Satzmustern/.test(r.note)&&!r.strich&&!r.rest,'Original, Satz für Satz: 7 Sätze und 3 Listenpunkte, keine Platzhalter-Reste, keine doppelten Aufzählungszeichen',r);
 await p.click('[data-bvi="2"]');r=await txt(p,'.bv-orig p');T(/Sie werden hiermit gebeten, folgende Unterlagen bis zum 28\.12\.2026 nachzureichen/.test(r||''),'Antippen eines Satzes zeigt darunter, was im Brief steht',r);await shot(p,'04-satz');
 await p.click('.bv-orig [data-bvz]');await p.waitForTimeout(120);
 r=await p.evaluate(()=>({mark:document.querySelector('#bvHl')&&document.querySelector('.bv-papier mark').textContent,tok:document.querySelectorAll('.bv-papier .bv-tok').length,text:document.querySelector('.bv-papier').textContent.length,roh:BV.r.text.length}));
 T(/Sie werden hiermit gebeten/.test(r.mark||'')&&r.tok>=3&&r.text===r.roh,'Ganzer Brief: vollständiger Text, Daten und Nummern hervorgehoben, der Satz markiert',r);
 await p.click('[data-bvt="antw"]');
 r=await p.evaluate(()=>[...document.querySelectorAll('[data-bva]')].map(x=>x.textContent.replace(/\s+/g,' ').trim()));
 T(r.length===2&&/Ich schicke die Unterlagen/.test(r[0])&&/Ich brauche mehr Zeit/.test(r[1]),'Antworten: zwei fertige Antworten zur Wahl',r);
 await p.click('[data-bva="verlaengern"]');r=await txt(p,'#bvBr .brief-pv');T(/Antrag auf Fristverlängerung/.test(r||'')&&/11\.01\.2027/.test(r||'')&&/Sehr geehrte Damen und Herren/.test(r||''),'… mit Vorschau des deutschen Briefs (Fristverlängerung bis 11.01.2027)',r&&r.slice(0,120));await shot(p,'05-antwort');
 await p.click('#bvBrK');await p.waitForTimeout(200);r=await p.evaluate(()=>navigator.clipboard.readText().catch(()=>''));T(/Antrag auf Fristverlängerung/.test(r)&&/Mit freundlichen Grüßen/.test(r),'„Text kopieren“ legt den Brief in die Zwischenablage');
 await p.click('#bvBrS');await p.waitForSelector('#bAn');
 r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2').textContent,an:document.querySelector('#bAn').value,be:document.querySelector('#bBs').value,tx:document.querySelector('#bBg').value,ref:document.querySelector('#sheetHost').textContent.match(/BG-Nummer[^·]*/)}));
 T(r.h==='Freier Brief'&&/^Jobcenter Musterstadt/.test(r.an)&&r.be==='Antrag auf Fristverlängerung'&&/Ich bitte höflich um Verlängerung/.test(r.tx)&&!/Sehr geehrte/.test(r.tx),'„Als Brief schreiben“ öffnet „Brief schreiben“ – Empfänger, Betreff und Text sind eingetragen',r);
 await p.evaluate(()=>{document.querySelector('#sheetHost details').open=true});await p.fill('#meN','Ayşe Demir');await p.fill('#meS','Gartenweg 12');await p.fill('#meO','12345 Musterstadt');await p.click('#bGo');await p.waitForSelector('#boS');
 r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2').textContent,pv:document.querySelector('.brief-pv').textContent.replace(/\s+/g,' '),n:(S.briefe||[]).length,abs:S.briefe[0].L.absaetze.length,ref:JSON.stringify(S.briefe[0].L.ref||[]),unter:!!document.querySelector('#boU'),pdf:String.fromCharCode(...pdfLetter(S.briefe[0].L).slice(0,5))}));
 T(r.h==='Brief ist fertig'&&/Antrag auf Fristverlängerung/.test(r.pv)&&r.n===1&&r.abs===3&&r.unter&&r.pdf==='%PDF-','Daraus wird ein PDF nach DIN 5008 (drei Absätze), von dort geht es zu „Unterschreiben“',r);
 T(await p.evaluate(()=>!!document.querySelector('#bvScr')),'Der Brief-Bildschirm bleibt dahinter offen');
 await p.evaluate(()=>closeSheet());
 // Schließen ohne Ablegen
 await p.click('#bvX');r=await txt(p,'#sheetHost h2');T(r==='Brief noch nicht abgelegt','Schließen: Ein neuer Brief wird nicht still verworfen – Kleinkram fragt nach',r);
 await p.click('#bvZv');T(await p.evaluate(()=>!document.querySelector('#bvScr')&&S.docs.length===0&&BV===null),'„Nicht ablegen“: Bildschirm zu, nichts gespeichert');

 // ---------- C) Frist → Aufgabe als Entwurf ----------
 await offen(p,MIT);await p.click('#bvAuf');await p.waitForSelector('#bvaOk');
 r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2').textContent,t:document.querySelector('#bvaT').value,d:document.querySelector('#bvaD').value,q:document.querySelector('#sheetHost').textContent,schritte:document.querySelectorAll('.bv-schritte li').length,tasks:S.tasks.length}));
 T(r.h==='Aufgabe – bitte prüfen'&&r.t==='Unterlagen nachreichen (Jobcenter Musterstadt)'&&r.d==='2026-12-28'&&/Frist im Brief: „Sie werden hiermit gebeten/.test(r.q)&&r.schritte===5&&r.tasks===0,'„Frist als Aufgabe“ zeigt einen Entwurf (Name, Datum, Fundstelle, 5 Schritte) – noch ist nichts angelegt',r);await shot(p,'06-entwurf');
 await p.click('#bvaOk');await p.waitForTimeout(250);
 r=await p.evaluate(()=>({t:S.tasks.map(x=>[x.title,x.due,x.cat,x.steps.length,x.brief].join('|')),fuss:[...document.querySelectorAll('.bv-foot .btn')].map(x=>x.textContent.trim()).join('|'),toast:(document.querySelector('.toast')||{}).textContent,id:BV.taskId===S.tasks[0].id}));
 T(r.t.join()==='Unterlagen nachreichen (Jobcenter Musterstadt)|2026-12-28|verwaltung|5|1'&&r.fuss==='Aufgabe ansehen|Ablegen'&&/fällig 28\.12\.2026/.test(r.toast||'')&&r.id,'Nach „Stimmt so“ gibt es genau eine Aufgabe mit Frist und den fünf Schritten',r);
 await p.click('#bvAufZ');r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2').textContent,t:document.querySelector('#tT')&&document.querySelector('#tT').value}));T(r.h==='Aufgabe'&&/Unterlagen nachreichen/.test(r.t||''),'„Aufgabe ansehen“ öffnet sie',r);await p.evaluate(()=>closeSheet());

 // ---------- D) Ablegen, Ablage, wieder öffnen ----------
 await p.click('#bvAb');await p.waitForSelector('#dS');
 r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2').textContent,t:document.querySelector('#dT').value,dl:document.querySelector('#dDl').textContent.trim(),banner:!!document.querySelector('.bv-banner')}));
 T(r.h==='Dokument ablegen'&&r.t==='Jobcenter Musterstadt – Unterlagen nachreichen'&&r.dl===''&&!r.banner,'„Ablegen“ öffnet das gewohnte Fenster mit Titelvorschlag; die Aufgabe gibt es schon, also kein zweiter Frist-Vorschlag',r);
 await p.click('#dS');await p.waitForTimeout(1300);
 r=await p.evaluate(()=>{const d=S.docs[0];return{n:S.docs.length,kind:d.kind,brief:d.brief&&[d.brief.art,d.brief.frist,d.brief.status,d.brief.taskId===S.tasks[0].id,d.brief.haken.join('')].join('|'),raw:d.raw.length>500,ref:S.tasks[0].docRef===d.id,tasks:S.tasks.length,scr:!!document.querySelector('#bvScr'),kopf:document.querySelector('.bv-kopf').textContent,fuss:[...document.querySelectorAll('.bv-foot .btn')].map(x=>x.textContent.trim()).join('|')}});
 T(r.n===1&&r.kind==='dokument'&&r.brief==='mitwirkung|2026-12-28|offen|true|'&&r.raw&&r.ref&&r.tasks===1,'Abgelegt: ein Dokument mit Briefart, Frist und Stand; die Aufgabe hängt daran; keine doppelte Aufgabe',r);
 T(r.scr&&/abgelegt/.test(r.kopf)&&r.fuss==='Aufgabe ansehen|Als erledigt markieren','Der Brief-Bildschirm bleibt offen und zeigt „abgelegt“',r);
 await p.check('[data-bvh="0"]');await p.click('#bvX');
 T(await p.evaluate(()=>!document.querySelector('#bvScr')&&document.querySelector('#sheetHost').innerHTML===''),'Ein abgelegter Brief schließt ohne Nachfrage');
 await p.evaluate(()=>{UI.abl='belege';UI.year=2026;UI.docFilter='alle';go('ablage')});
 r=await p.evaluate(()=>{const li=document.querySelector('.li[data-act="doc"]');return li&&li.textContent.replace(/\s+/g,' ').trim()});
 T(/Brief · Unterlagen nachreichen/.test(r||'')&&/Frist 28\.12\./.test(r||''),'Ablage: Der Brief steht mit Art und Frist in der Liste',r);await shot(p,'07-ablage');
 await p.click('.li[data-act="doc"]');await p.waitForSelector('[data-act="bvDoc"]');await p.click('[data-act="bvDoc"]');await p.waitForSelector('#bvScr');
 r=await p.evaluate(()=>({h0:document.querySelector('[data-bvh="0"]').checked,h1:document.querySelector('[data-bvh="1"]').checked,id:BV.q.docId===S.docs[0].id,fuss:[...document.querySelectorAll('.bv-foot .btn')].map(x=>x.textContent.trim()).join('|')}));
 T(r.h0&&!r.h1&&r.id&&r.fuss==='Aufgabe ansehen|Als erledigt markieren','Ablage → Dokument → „Brief verstehen“ öffnet ihn wieder; das Häkchen ist noch da',r);
 const pkt=await p.evaluate(()=>S.points);await p.click('#bvErl');
 r=await p.evaluate(()=>({st:S.docs[0].brief.status,pkt:S.points,knopf:document.querySelector('#bvErl').textContent.trim()}));T(r.st==='erledigt'&&r.pkt>pkt&&r.knopf==='Erledigt','„Als erledigt markieren“ setzt den Stand (und gibt Punkte)',r);
 await p.click('#bvX');r=await p.evaluate(()=>{go('ablage');const li=document.querySelector('.li[data-act="doc"]');return li.textContent.replace(/\s+/g,' ')});T(/erledigt/.test(r)&&!/Frist 28/.test(r),'In der Ablage steht jetzt „erledigt“',r);
 await p.context().close();
 // Ablegen ohne vorher angelegte Aufgabe: die Frist kommt als Vorschlag mit
 p=await seite({name:'D2'});await offen(p,MIT);await p.click('#bvAb');await p.waitForSelector('#dS');
 r=await p.evaluate(()=>({h:document.querySelector('#dDl h3')&&document.querySelector('#dDl h3').textContent,an:document.querySelector('[data-dl="0"]').checked,d:document.querySelector('[data-dld="0"]').value,k:document.querySelector('#dDl b').textContent}));
 T(r.h==='Frist als Aufgabe'&&r.an&&r.d==='2026-12-28'&&r.k==='Unterlagen nachreichen','Ablegen ohne Aufgabe: Die Frist steht als Vorschlag im Ablege-Fenster (angehakt, änderbar)',r);
 await p.click('#dS');await p.waitForTimeout(1300);
 r=await p.evaluate(()=>({t:S.tasks.map(x=>[x.title,x.due,x.steps.length,x.docRef===S.docs[0].id].join('|')),link:S.docs[0].brief.taskId===S.tasks[0].id,fuss:[...document.querySelectorAll('.bv-foot .btn')].map(x=>x.textContent.trim()).join('|')}));
 T(r.t.join()==='Unterlagen nachreichen (Jobcenter Musterstadt)|2026-12-28|5|true'&&r.link&&r.fuss==='Aufgabe ansehen|Als erledigt markieren','… und wird beim Ablegen zur Aufgabe mit den Schritten aus der Erklärung',r);
 await zu(p);

 // ---------- E) Foto: Plus, Ablage, Papier-Stapel ----------
 await p.evaluate(()=>{S.docs=[];S.tasks=[];save()});
 await foto(p,MIT);
 r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2').textContent,n:document.querySelector('.bv-ein-n').textContent,z:document.querySelector('.bv-ein .small').textContent,k:[...document.querySelectorAll('.bv-ein .btn')].map(x=>x.textContent.trim()).join('|')}));
 T(r.h==='Das ist ein Brief'&&r.n==='Das Amt braucht noch Unterlagen'&&/Jobcenter Musterstadt · Frist: 28\. Dezember 2026/.test(r.z)&&r.k==='Jetzt verstehen|Nur ablegen','Plus → Foto: Bei einem Brief fragt Kleinkram „Das ist ein Brief – jetzt verstehen?“',r);await shot(p,'08-einstieg');
 await p.click('#bvJa');await p.waitForSelector('#bvScr');await p.click('[data-bvt="orig"]');await p.click('[data-bvs="ganz"]');
 r=await p.evaluate(()=>({foto:!!document.querySelector('.bv-fotobox'),img:(document.querySelector('#bvImg')||{}).src||'',seite:!!document.querySelector('label[for="bvS2"]')}));
 T(r.foto&&/^data:image\/jpeg/.test(r.img)&&r.seite,'„Jetzt verstehen“: Bildschirm mit dem Foto; im ganzen Brief lässt sich eine weitere Seite fotografieren',{foto:r.foto,seite:r.seite});
 // weitere Seite
 await p.evaluate(async t=>{window.__zeilen(t);await bvSeite(await window.__datei())},SEITE2);
 r=await p.evaluate(()=>({seiten:BV.q.seiten,text:/Rechtsbehelfsbelehrung/.test(BV.r.text)&&/Einkommensnachweise/.test(BV.r.text),wid:BV.r.widerspruch&&BV.r.widerspruch.d,frist:BV.r.frist&&BV.r.frist.d,zeilen:BV.q.ocr&&BV.q.ocr.lines.length}));
 T(r.seiten===2&&r.text&&r.wid==='2027-01-14'&&r.frist==='2026-12-28','Weitere Seite: Text kommt dazu und wird neu ausgewertet – die Widerspruchsfrist von Seite 2 ist da (berechnet: 14.01.2027), die Frist bleibt',r);
 await p.click('[data-bvt="erkl"]');r=await p.evaluate(()=>[...document.querySelectorAll('.bv-fakt')].map(x=>x.textContent.replace(/\s+/g,' ')));T(r.length===2&&/Widerspruch bis.*14\. Januar 2027.*berechnet/.test(r[1]),'… und steht als „Widerspruch bis“ bei den Angaben, mit dem Hinweis „berechnet“',r);
 await zu(p);
 // Schließen des Einstiegs führt auf den alten Weg
 await foto(p,MIT);await p.click('.sheet-x');await p.waitForTimeout(250);
 r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2').textContent,banner:!!document.querySelector('.bv-banner'),dl:!!document.querySelector('[data-dl="0"]'),t:document.querySelector('#dT').value}));
 T(r.h==='Dokument ablegen'&&r.banner&&r.dl,'Einstieg weggewischt: Es geht nichts verloren – das gewohnte Ablege-Fenster kommt, mit Hinweis „Das ist ein Brief“',r);await shot(p,'09-banner');
 await p.click('#dBv');await p.waitForSelector('#bvScr');T(await p.evaluate(()=>!!BV.q.img&&document.querySelector('#sheetHost').innerHTML===''),'Der Hinweis im Ablege-Fenster führt ebenfalls zur Erklärung (mit Foto)');await zu(p);
 await foto(p,MIT);await p.click('#bvNein');await p.waitForSelector('#dS');await p.click('#dS');await p.waitForTimeout(1300);
 r=await p.evaluate(()=>({d:S.docs.map(d=>[d.kind,d.hasImg,d.brief&&d.brief.art,d.brief&&d.brief.frist].join('|')),t:S.tasks.map(x=>x.due).join()}));
 T(r.d.join()==='dokument|true|mitwirkung|2026-12-28'&&r.t==='2026-12-28','„Nur ablegen“: wie bisher (Dokument, Frist als Aufgabe) – und der Brief ist in der Ablage als solcher gekennzeichnet',r);
 // Rechnung, Nicht-Brief: alles wie bisher
 const RE=LESUNG('img','zwei-banken'),KB=LESUNG('img','kein-beleg-brief'),SP=LESUNG('img','kein-beleg-speisekarte');
 await p.evaluate(o=>{window.__ocr=o;return window.__datei().then(smartPhoto)},RE);await p.waitForSelector('#iS');
 r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2').textContent,p:document.querySelector('#iP').value,a:document.querySelector('#iA').value,bv:/Brief verstehen|Das ist ein Brief/.test(document.querySelector('#sheetHost').textContent)}));
 T(r.h==='Rechnung prüfen'&&r.p==='Elektro Brenner GmbH'&&r.a==='487.9'&&!r.bv,'Eine gewöhnliche Rechnung geht wie bisher direkt ins Rechnungs-Fenster – kein Brief-Hinweis',r);await p.evaluate(()=>{sheetClose=null;closeSheet()});
 for(const [o,n] of [[KB,'Brief der Hausverwaltung'],[SP,'Speisekarte']]){await p.evaluate(x=>{window.__ocr=x;return window.__datei().then(smartPhoto)},o);await p.waitForSelector('#dS');
  r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2').textContent,bv:!!document.querySelector('.bv-banner')}));T(r.h==='Dokument ablegen'&&!r.bv,`Nicht sicher als Brief vom Amt erkannt (${n}): unverändert „Dokument ablegen“, kein Hinweis`,r);await p.evaluate(()=>closeSheet())}
 // Brief vom Amt mit Bankverbindung: Erklärung zuerst, die Rechnung bleibt eine Wahl
 const MAHN=(await brief(p,'mahnung')).replace('DE00 9876 5432 0000 3333 44','DE89 3704 0044 0532 0130 00');   /* die Beispiel-IBAN der Engine hat absichtlich eine falsche Prüfziffer */
 await foto(p,MAHN);r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2').textContent,k:[...document.querySelectorAll('.bv-ein .btn')].map(x=>x.textContent.trim()).join('|')}));
 T(r.h==='Das ist ein Brief'&&r.k==='Jetzt verstehen|Als Rechnung ablegen','Mahnung vom Finanzamt (mit IBAN): Erst wird die Erklärung angeboten, daneben „Als Rechnung ablegen“',r);
 await p.click('#bvNein');await p.waitForSelector('#iS');T(await txt(p,'#sheetHost h2')==='Rechnung prüfen','„Als Rechnung ablegen“ führt ins gewohnte Rechnungs-Fenster');await p.evaluate(()=>{sheetClose=null;closeSheet()});
 await foto(p,MAHN);await p.click('#bvJa');await p.waitForSelector('#bvScr');
 r=await p.evaluate(()=>({fakten:[...document.querySelectorAll('.bv-fakt')].map(x=>x.textContent.replace(/\s+/g,' ')),fuss:[...document.querySelectorAll('.bv-foot .btn')].map(x=>x.textContent.trim()).join('|'),zahlbar:BV.g.zahlbar,inv:BV.g.inv&&[BV.g.inv.iban,BV.g.inv.amount].join('|')}));
 T(r.zahlbar&&r.fuss==='Frist als Aufgabe|Überweisung vorbereiten'&&r.fakten.some(x=>/1\.252,00/.test(x)),'Im Brief-Bildschirm der Mahnung heißt der Hauptknopf „Überweisung vorbereiten“',r);await shot(p,'10-mahnung');
 const vorher=await p.evaluate(()=>S.docs.length);await p.click('#bvZahl');await p.waitForSelector('#iS');
 r=await p.evaluate(()=>({scr:!!document.querySelector('#bvScr'),h:document.querySelector('#sheetHost h2').textContent,iban:document.querySelector('#iI').value.replace(/\s/g,''),a:document.querySelector('#iA').value,docs:S.docs.length}));
 T(!r.scr&&r.h==='Rechnung prüfen'&&/^DE\d{20}$/.test(r.iban)&&r.a==='1252'&&r.docs===vorher,'… und führt in Kleinkrams Rechnungs-Fenster (IBAN und Betrag vom Rechnungs-Leser); überwiesen oder angelegt ist nichts',r);
 await p.click('#iS');await p.waitForTimeout(1600);
 r=await p.evaluate(()=>{const d=S.docs[S.docs.length-1];return{kind:d.kind,brief:d.brief&&d.brief.art,zahl:S.tasks.filter(x=>x.docId===d.id).length,sheet:(document.querySelector('#sheetHost h2')||{}).textContent||''}});
 T(r.kind==='rechnung'&&r.brief==='mahnung'&&r.zahl===1&&!/Brief vom Amt/.test(r.sheet),'Abgelegt als Rechnung mit Zahl-Aufgabe; die Briefdaten hängen daran (kein zweites Angebot)',r);
 await p.evaluate(()=>{closeSheet();docSheet(S.docs[S.docs.length-1].id)});await p.waitForSelector('#iS');
 T(!!await p.$('#sheetHost [data-act="bvDoc"]'),'An der abgelegten Rechnung gibt es den Knopf „Brief verstehen“');
 await p.click('#sheetHost [data-act="bvDoc"]');await p.waitForSelector('#bvScr');r=await p.evaluate(()=>[...document.querySelectorAll('.bv-foot .btn')].map(x=>x.textContent.trim()).join('|'));T(r==='Frist als Aufgabe|Rechnung öffnen','… dort führt „Rechnung öffnen“ zurück zur Rechnung',r);
 await p.click('#bvRe');await p.waitForSelector('#iS');T(await p.evaluate(()=>!document.querySelector('#bvScr')),'„Rechnung öffnen“ schließt den Brief-Bildschirm und zeigt die Rechnung');await p.evaluate(()=>{sheetClose=null;closeSheet()});
 // Nach dem Ablegen einer Rechnung, die ein Brief vom Amt ist: Angebot als Frage
 await p.evaluate(()=>{S.docs=[];S.tasks=[];save()});await foto(p,MAHN);await p.click('#bvNein');await p.waitForSelector('#iS');await p.click('#iS');await p.waitForFunction(()=>/Brief vom Amt/.test((document.querySelector('#sheetHost h2')||{}).textContent||''),null,{timeout:6000}).catch(()=>{});
 r=await txt(p,'#sheetHost h2');T(r==='Das war ein Brief vom Amt','Mahnung als Rechnung abgelegt: Danach fragt Kleinkram einmal, ob es den Brief erklären soll',r);
 await p.click('#bvNein');await p.waitForTimeout(200);T(await p.evaluate(()=>!document.querySelector('#bvScr')&&document.querySelector('#sheetHost').innerHTML===''),'„Nein, danke“ lässt es dabei');
 // Papier-Stapel
 await p.evaluate(async t=>{S.docs=[];S.tasks=[];S.stapel=[];save();window.__zeilen(t);await stapelDazu(await window.__datei());await stapelDazu(await window.__datei());stapelSheet()},MIT);
 await p.click('#stNext');await p.waitForSelector('#sbLesen');await p.click('#sbLesen');await p.waitForFunction(()=>/Das ist ein Brief/.test((document.querySelector('#sheetHost h2')||{}).textContent||''),null,{timeout:15000});
 await p.click('#bvJa');await p.waitForSelector('#bvScr');T(await p.evaluate(()=>!!BV.q.stapelId&&S.stapel.length===2),'Papier-Stapel → „Kleinkram soll es lesen“: Bei einem Brief kommt derselbe Einstieg; das Blatt liegt noch im Stapel');
 await p.click('#bvX');r=await txt(p,'#sheetHost');T(/bleibt das Blatt im Papier-Stapel/.test(r||'')&&/Im Stapel lassen/.test(r||''),'Schließen ohne Ablegen: Hinweis, dass das Blatt im Stapel bleibt',r&&r.slice(0,120));
 await p.click('#bvZv');await p.waitForTimeout(250);T(await p.evaluate(()=>S.stapel.length===2&&S.docs.length===0&&/Papier-Stapel/.test((document.querySelector('#sheetHost h2')||{}).textContent||'')),'„Im Stapel lassen“: nichts abgehakt, zurück beim Stapel');
 await p.click('#stNext');await p.waitForSelector('#sbLesen');await p.click('#sbLesen');await p.waitForFunction(()=>/Das ist ein Brief/.test((document.querySelector('#sheetHost h2')||{}).textContent||''),null,{timeout:15000});await p.click('#bvJa');await p.waitForSelector('#bvScr');
 await p.click('#bvAb');await p.waitForSelector('#dS');await p.click('#dS');await p.waitForTimeout(1500);
 r=await p.evaluate(()=>({stapel:S.stapel.length,docs:S.docs.length,img:S.docs[0].hasImg,scr:!!document.querySelector('#bvScr'),sheet:document.querySelector('#sheetHost').innerHTML===''}));
 T(r.stapel===1&&r.docs===1&&r.img&&r.scr&&r.sheet,'Abgelegt aus dem Stapel: genau ein Blatt weniger, der Brief-Bildschirm bleibt offen (der Stapel drängt sich nicht davor)',r);
 await p.click('#bvX');await p.waitForTimeout(250);T(/Papier-Stapel/.test(await txt(p,'#sheetHost h2')||''),'Nach dem Schließen geht es beim Stapel weiter');await p.evaluate(()=>closeSheet());
 // abgeschaltet
 await p.evaluate(()=>{S.set.bv=false;save();render()});await foto(p,MIT);
 r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2').textContent,banner:!!document.querySelector('.bv-banner'),an:fnAn(FNI.verstehen),such:fnSuche('jobcenter').length}));
 T(r.h==='Dokument ablegen'&&!r.banner&&r.an&&r.such===1,'Unter Alles → Allgemein abgeschaltet: Kleinkram fragt nicht mehr von sich aus (kein Einstieg, kein Hinweis) – die Kachel in „Alles“ bleibt',r);
 await p.click('#dS');await p.waitForTimeout(1200);T(await p.evaluate(()=>{const d=S.docs[S.docs.length-1];return!d.brief}),'… und beim Ablegen wird dann auch nichts als Brief gekennzeichnet');
 await p.evaluate(()=>{closeSheet();S.set.bv=true;save()});
 await p.context().close();

 // ---------- F) Unsicher gelesene Zahlen ----------
 p=await seite({name:'F'});
 await foto(p,MIT,'28\\.12\\.2026');await p.click('#bvJa');await p.waitForSelector('#bvScr');
 r=await p.evaluate(()=>({un:document.querySelector('.bv-fakt').classList.contains('un'),t:document.querySelector('.bv-fakt').textContent,merk:(document.querySelector('.bv-merk')||{}).textContent||'',g:BV.g.frist}));
 T(r.un&&/unsicher gelesen/.test(r.t)&&/unscharf gelesen/.test(r.merk),'Die Zeile mit der Frist war unscharf (Lese-Sicherheit 38): Die Frist ist als unsicher markiert',r);await shot(p,'11-unsicher');
 await p.click('#bvAuf');await p.waitForSelector('#bvaOk');r=await p.evaluate(()=>({d:document.querySelector('#bvaD').value,k:(document.querySelector('#sheetHost [data-d]')||{}).textContent,w:/unsicher gelesen/.test(document.querySelector('#sheetHost').textContent)}));
 T(r.d===''&&r.k==='28.12.2026 übernehmen'&&r.w,'Im Aufgaben-Entwurf ist das Datum dann NICHT vorbelegt; es lässt sich nach dem Vergleichen mit einem Tipp übernehmen',r);
 await p.click('#sheetHost [data-d]');T(await p.evaluate(()=>document.querySelector('#bvaD').value)==='2026-12-28','… ein Tipp trägt es ein');await p.evaluate(()=>closeSheet());
 await p.click('#bvAb');await p.waitForSelector('#dS');r=await p.evaluate(()=>({an:document.querySelector('[data-dl="0"]').checked,t:document.querySelector('#dDl').textContent}));T(!r.an&&/Datum unsicher gelesen/.test(r.t),'Auch beim Ablegen ist der Frist-Vorschlag dann nicht angehakt',r);await p.evaluate(()=>closeSheet());await zu(p);
 await offen(p,MIT.replace('28.12.2026','28.12.2O26'));
 r=await p.evaluate(()=>({f:BV.r.frist&&BV.r.frist.d,un:BV.r.unsicher.length,g:BV.g.frist,cls:document.querySelector('.bv-fakt').classList.contains('un')}));
 T(r.f==='2026-12-28'&&r.un>=1&&/Ziffer/.test(r.g||'')&&r.cls,'„28.12.2O26“ (O statt 0): gelesen als 28.12.2026, aber als unsicher markiert',r);
 await p.click('[data-bvt="orig"]');await p.click('[data-bvs="ganz"]');T(await p.evaluate(()=>!!document.querySelector('.bv-papier .bv-unz')),'Im Brieftext ist die unsichere Stelle unterstrichelt');await zu(p);

 // ---------- G) Verneinung und Gegenprobe ----------
 await offen(p,VERNEINUNG);
 r=await p.evaluate(()=>({warn:(document.querySelector('.bv-warn')||{}).textContent||'',strich:!!document.querySelector('.bv-fakt .strich'),fuss:[...document.querySelectorAll('.bv-foot .btn')].map(x=>x.textContent.trim()).join('|'),tun:document.querySelector('.bv-check').textContent,zahlbar:BV.g.zahlbar}));
 T(/Achtung/.test(r.warn)&&/nicht noch einmal bezahlen/.test(r.warn)&&r.strich&&!r.zahlbar&&!/Überweisung/.test(r.fuss)&&/Nichts überweisen/.test(r.tun),'„Sie müssen den Betrag nicht erneut bezahlen“: Warnung oben, Betrag durchgestrichen, kein Knopf zum Überweisen',r);await shot(p,'12-verneinung');
 await p.click('.bv-warn [data-bvz]');await p.waitForTimeout(100);T(/nicht erneut bezahlen/.test(await txt(p,'.bv-papier mark')||''),'Die Warnung zeigt auf den Satz im Brief');
 await p.click('[data-bvt="erkl"]');await p.click('#bvAuf');await p.waitForSelector('#bvaOk');T(/laut Brief nicht zahlen/.test(await p.evaluate(()=>document.querySelector('#bvaT').value)),'Die Aufgabe hieße dann „Brief prüfen – laut Brief nicht zahlen“');await p.evaluate(()=>closeSheet());await zu(p);
 /* Die Engine liest aus dieser Mahnung „noch nicht zahlen“ (Tabellenzeilen laufen in einen Satz). Kleinkrams Rechnungs-Leser
    sieht eine Zahlungsaufforderung mit Bankverbindung – dann behauptet die Oberfläche nichts, sondern zeigt den Widerspruch. */
 const SM=LESUNG('e2e-foto','stadtkasse-mahnung');
 await p.evaluate(o=>{closeSheet();bvOeffnen({text:o.text,ocr:o})},SM);
 r=await p.evaluate(()=>({engine:BV.r.zahlung&&BV.r.zahlung.z,g:BV.g.zahlung,warn:(document.querySelector('.bv-warn')||{}).textContent||'',strich:!!document.querySelector('.bv-fakt .strich'),merk:(document.querySelector('.bv-merk')||{}).textContent||'',fuss:[...document.querySelectorAll('.bv-foot .btn')].map(x=>x.textContent.trim()).join('|')}));
 if(r.engine==='ja')T(!r.warn,'Mahnung der Stadtkasse: Die Engine liest „zahlen“ – keine Warnung',r);
 else T(r.g==='widerspruch'&&/an einer Stelle/.test(r.warn)&&!/noch nicht bezahlen\./.test(r.warn)&&!r.strich&&!/Überweisung vorbereiten/.test(r.fuss),'Gegenprobe: Engine liest „noch nicht zahlen“, der Rechnungs-Leser eine Forderung mit IBAN → Kleinkram behauptet nichts und bittet, selbst zu lesen',r);
 T(/35,50/.test(r.merk),'… und beim Betrag steht, dass der Rechnungs-Leser 35,50 € findet (die Engine: 30,00 €)',r.merk);await shot(p,'13-gegenprobe');await zu(p);
 await offen(p,LESUNG('img','zwei-banken').text);r=await p.evaluate(()=>({b:BV.r.betrag&&BV.r.betrag.wert,anders:BV.g.betragAnders,un:[...document.querySelectorAll('.bv-fakt.un')].map(x=>x.textContent).join(' '),merk:(document.querySelector('.bv-merk')||{}).textContent||''}));
 if(r.b===487.9)T(!r.anders,'Handwerker-Rechnung: Engine und Rechnungs-Leser sind sich beim Betrag einig',r);else T(r.anders===487.9&&/unsicher gelesen/.test(r.un)&&/487,90/.test(r.merk),'Handwerker-Rechnung: Die Engine nimmt den Steuerbetrag, der Rechnungs-Leser 487,90 € → Betrag als unsicher markiert, beide Zahlen sichtbar',r);await zu(p);

 // ---------- H) Mehrere Fristen, unklare Briefart, Mehr-Menü ----------
 await offen(p,ZWEI_FRISTEN);
 r=await p.evaluate(()=>({fakt:[...document.querySelectorAll('.bv-fakt')].map(x=>x.dataset.bvf).join(),wahl:[...document.querySelectorAll('[data-bvk]')].map(x=>x.textContent).join('|'),frage:document.querySelector('.bv-frage').textContent,tun:document.querySelector('.bv-check').textContent,antwort:BV.r.antworten('de',{}).map(a=>a.text).join(' ')}));
 T(!/frist/.test(r.fakt)&&r.wahl==='20. Dezember 2026|5. Januar 2027'&&/mehrere mögliche Fristen/.test(r.frage),'Zwei Fristen im Brief: Kleinkram nimmt nicht still die erste, sondern lässt wählen',r);
 T(/20\. Dezember 2026 \/ 5\. Januar 2027/.test(r.tun)&&!/20\.12\.2026/.test(r.antwort),'… auch die Checkliste nennt beide, und der Antwortbrief setzt ohne Wahl keine der beiden ein',r);await shot(p,'14-zwei-fristen');
 await p.click('#bvAuf');await p.waitForSelector('#bvaOk');r=await p.evaluate(()=>({d:document.querySelector('#bvaD').value,k:[...document.querySelectorAll('#sheetHost [data-d]')].map(x=>x.dataset.d).join()}));T(r.d===''&&r.k==='2026-12-20,2027-01-05','Ohne Wahl ist auch im Aufgaben-Entwurf kein Datum vorbelegt – beide stehen zur Wahl',r);await p.evaluate(()=>closeSheet());
 await p.click('[data-bvk="2027-01-05"]');r=await p.evaluate(()=>({f:[...document.querySelectorAll('.bv-fakt')].map(x=>x.textContent.replace(/\s+/g,' ')).join(' '),tun:document.querySelector('.bv-check').textContent}));
 T(/Frist.*5\. Januar 2027/.test(r.f)&&/5\. Januar 2027/.test(r.tun)&&!/20\. Dezember/.test(r.tun),'Nach der Wahl steht die gewählte Frist oben und in der Checkliste',r);
 await p.click('[data-bvz="fw:0"]');await p.waitForTimeout(100);T(/20\.12\.2026/.test(await p.evaluate(()=>[...document.querySelectorAll('.bv-papier mark')].map(m=>m.textContent).join(''))),'„Stelle im Brief zeigen“ neben jeder der Fristen');await zu(p);
 await offen(p,ZWEI_ARTEN);r=await p.evaluate(()=>({frage:document.querySelector('.bv-frage').textContent,opt:[...document.querySelectorAll('[data-bvw]')].map(x=>x.dataset.bvw).join(),h2:document.querySelector('.bv-haupt h2').textContent}));
 T(/Kleinkram ist nicht sicher/.test(r.frage)&&/rueckforderung/.test(r.opt)&&/anhoerung/.test(r.opt)&&/sonstiges$/.test(r.opt),'Zwei Briefarten passen fast gleich gut: Kleinkram fragt „Welche Art Brief ist das?“',r);
 await p.click('[data-bvw="anhoerung"]');r=await p.evaluate(()=>({h2:document.querySelector('.bv-haupt h2').textContent,frage:!!document.querySelector('.bv-frage'),g:BV.r.artGewaehlt,art:BV.r.art}));T(r.art==='anhoerung'&&r.g&&!r.frage&&/Anhörung/.test(r.h2),'Nach der Antwort wird der Brief als Anhörung erklärt',r);
 await p.click('#bvMehr');await p.click('#bvmA');r=await p.evaluate(()=>document.querySelectorAll('#sheetHost [data-a]').length);await p.click('#sheetHost [data-a="einladung"]');
 T(r===11&&await p.evaluate(()=>BV.r.art==='einladung'&&/Termin/.test(document.querySelector('.bv-haupt h2').textContent)),'Mehr → „Briefart ändern“: elf Arten zur Wahl, die Erklärung wechselt');await zu(p);
 await offen(p,MIT);await p.click('#bvMehr');await p.click('#bvmT');await p.fill('#bvTxt',MIT.replace('28.12.2026','30.12.2026'));await p.click('#bvTxtOk');
 T(await p.evaluate(()=>BV.r.frist.d==='2026-12-30'&&/30\. Dezember 2026/.test(document.querySelector('.bv-fakt').textContent)),'Mehr → „Text korrigieren“: Nach der Änderung wertet Kleinkram neu aus (Frist jetzt 30.12.)');await zu(p);

 // ---------- I) PDF mit Textebene ----------
 r=await p.evaluate(async t=>{S.set.me={name:'Jobcenter Musterstadt',strasse:'Beispielallee 10',ort:'12345 Musterstadt',tel:'',mail:'',iban:''};
  const abs=t.split(/\n\s*\n/).slice(3).map(x=>x.trim()).filter(Boolean);const bytes=pdfLetter({an:'Frau\nAyşe Demir\nGartenweg 12\n12345 Musterstadt',datum:'2026-12-10',betreff:'Mitwirkungspflichten – Aufforderung zur Mitwirkung nach §§ 60 ff. SGB I',anrede:'Sehr geehrte Frau Demir,',absaetze:abs,anlagen:[]});
  const it=await pdfStore(bytes,'Jobcenter-Brief','geteilt');const text=await bvPdfText(it.id);pdfItemSheet(it.id);const knopf=!!document.querySelector('#sheetHost [data-act="bvPdf"]');closeSheet();
  return{id:it.id,len:text.length,frist:/28\.12\.2026/.test(text),knopf,erk:!!bvErkennen(text),probe:text.slice(0,200)}},MIT);
 T(r.len>400&&r.frist&&r.knopf,'PDF mit Textebene: Kleinkram liest den Text ohne Texterkennung; am PDF gibt es „Brief verstehen“',r);
 const pdfId=r.id;
 r=await p.evaluate(async id=>{let sonst=0;const gezeigt=await bvPdfAngebot(id,()=>{sonst++});return{gezeigt,h:(document.querySelector('#sheetHost h2')||{}).textContent,k:[...document.querySelectorAll('.bv-ein .btn')].map(x=>x.textContent.trim()).join('|')}},pdfId);
 T(r.gezeigt&&r.h==='Das ist ein Brief'&&r.k==='Jetzt verstehen|PDF öffnen','Geteilte PDF mit einem Brief: derselbe Einstieg, daneben „PDF öffnen“',r);
 await p.click('#bvJa');await p.waitForSelector('#bvScr');r=await p.evaluate(()=>({pdf:!!BV.q.pdfId,frist:BV.r.frist&&BV.r.frist.d,art:BV.r.art}));T(r.pdf&&r.frist==='2026-12-28','… die Erklärung kommt aus dem PDF-Text (Frist 28.12.2026)',r);
 await p.click('#bvX');T(await p.evaluate(()=>!document.querySelector('#bvScr')&&document.querySelector('#sheetHost').innerHTML===''),'Ein Brief aus einer PDF schließt ohne Nachfrage (die PDF liegt ja schon in der Ablage)');

 // ---------- J) Engine austauschen ----------
 r=await p.evaluate(text=>{const lesen=t=>({text:t,art:'einladung',erkannt:true,artWahl:[],artGewaehlt:false,treffer:['Probe'],absender:'Probe-Amt',adresse:null,nummer:null,briefdatum:'2026-12-01',jahr:null,
    frist:{d:'2026-12-24',s:0,e:10,berechnet:null},fristWahl:[],widerspruch:null,termin:null,betrag:null,zahlung:null,antrag:null,unterlagen:[],folgen:null,unsicher:[],hinweise:[],marken:[],zuTun:'x',sprachen:[{id:'de',name:'Deutsch',loc:'de-DE',rtl:false}],
    artName:a=>'Art '+a,texte:()=>({rtl:false,loc:'de-DE',warum:'WARUM',tun:'TUN',wennNicht:'SONST',fragen:'FRAGEN',woerter:'WÖRTER',antworten:'ANTWORTEN',frist:'Frist',termin:'Termin',widerspruch:'Widerspruch bis',betrag:'Betrag',fehlt:'fehlt',berechnet:'berechnet',zeigen:'zeigen',heute:'Heute',noch:n=>'Noch '+n,vorbei:n=>'Vorbei '+n,antwortSagt:'sagt:',achtung:'Achtung',neg:{},antrag:{},welche:'?',keins:'keins',unsicher:'unsicher',mehrFristen:'mehrere',ungeprueft:'ungeprüft'}),
    erklaert:()=>({name:'Erklärung der Probe-Engine',warum:'Weil.',tun:['Eins','Zwei'],wennNicht:'Dann.',zahlen:'Nein.',negiert:false}),fragen:()=>[{q:'Frage?',a:['Antwort.'],s:null,e:null}],woerter:()=>[],
    saetze:()=>[{s:0,e:10,html:'Ein Satz der Probe-Engine.',art:'regel',sprache:'de'}],antworten:()=>[{id:'x',name:'Probe-Antwort',kurz:'kurz',betreff:'Betreff',text:'Text.'}]});
   bvEngineMelden('probe',{name:'Probe-Engine',version:'9.9',da:()=>true,sprachen:()=>[{id:'de',name:'Deutsch',loc:'de-DE',rtl:false}],lesen});
   const liste=bvEngineListe().map(e=>e.id).join();S.set.bvEngine='probe';save();closeSheet();const offen=bvOeffnen({text});
   return{liste,offen,h2:document.querySelector('.bv-haupt h2').textContent,kopf:document.querySelector('.bv-kopf b').textContent,fakt:document.querySelector('.bv-fakt').textContent,h3:[...document.querySelectorAll('.bv-in h3')].map(x=>x.textContent).join('|'),engine:BV.r.engine}},MIT);
 T(r.liste==='a,probe'&&r.offen&&r.h2==='Erklärung der Probe-Engine'&&r.kopf==='Probe-Amt'&&/24\. Dezember 2026/.test(r.fakt)&&r.h3==='WARUM|TUN|SONST|FRAGEN'&&r.engine==='probe','Engine getauscht: Eine zweite, völlig andere Engine meldet sich an – derselbe Bildschirm zeigt ihre Ergebnisse, ohne Änderung an der Oberfläche',r);
 await p.click('[data-bvt="orig"]');await p.click('[data-bvt="antw"]');await p.click('[data-bva="x"]');T(/Betreff/.test(await txt(p,'#bvBr')||''),'… auch Original und Antworten laufen mit ihr');await zu(p);
  r=await p.evaluate(()=>{const f=FN.find(x=>/Allgemein/.test(x.t));if(f&&f.open)f.open();const s=document.querySelector('#setBvE');const out={da:!!s,opt:s?[...s.options].map(o=>o.value).join():''};if(s){s.value='a';s.dispatchEvent(new Event('change',{bubbles:true}))}out.jetzt=S.set.bvEngine;out.schalter=!!document.querySelector('[data-set="bv"]');closeSheet();return out});
 T(r.da&&r.opt==='a,probe'&&r.jetzt==='a'&&r.schalter,'Sind zwei Engines geladen, lässt sich unter Alles → Allgemein wählen, welche auswertet; dort steht auch der Schalter zum Abschalten',r);
 await p.context().close();
 // ganz ohne Engine
 p=await seite({name:'J2',ohneEngine:true});
 r=await p.evaluate(()=>({brief:typeof BRIEF,an:bvAn(),da:!!FNI.verstehen||!!EIN.verstehen||NEU.some(n=>n.id==='verstehen'),erk:bvErkennen('x'.repeat(100)),lesen:bvLesen('x'.repeat(100)),offen:bvOeffnen({text:'x'.repeat(100)})}));
 T(r.brief==='undefined'&&!r.an&&!r.da&&r.erk===null&&r.lesen===null&&r.offen===false,'Ohne Engine-Datei: „Brief verstehen“ ist einfach nicht da (keine Kachel, kein Einstieg), nichts bricht',r);
 await foto(p,MIT);T(await txt(p,'#sheetHost h2')==='Dokument ablegen'&&!await p.$('.bv-banner'),'… ein fotografierter Brief landet dann wie früher bei „Dokument ablegen“');
 await p.evaluate(()=>closeSheet());await p.evaluate(()=>{go('ich');go('ablage');go('heute')});await p.context().close();

 // ---------- K) Zurück-Taste, Breiten, Designs ----------
 p=await seite({name:'K'});const RUECK=await brief(p,'rueck'),EINL=await brief(p,'einladung');
 await offen(p,RUECK);await p.click('#bvAuf');await p.waitForSelector('#bvaOk');
 r=[];r.push(await p.evaluate(()=>onBack()&&!!document.querySelector('#bvScr')&&document.querySelector('#sheetHost').innerHTML===''));
 r.push(await p.evaluate(()=>onBack()&&/noch nicht abgelegt/.test(document.querySelector('#sheetHost h2').textContent)));
 r.push(await p.evaluate(()=>onBack()&&!!document.querySelector('#bvScr')));
 T(r.every(Boolean),'Zurück-Taste: schließt erst das Fenster, dann fragt der Brief-Bildschirm nach; noch einmal Zurück bleibt beim Brief',r);await zu(p);
 for(const breite of [360,412]){await p.setViewportSize({width:breite,height:780});const aus=[];
  for(const [name,text] of [['Mitwirkung',MIT],['Rückforderung',RUECK],['Einladung',EINL]]){await offen(p,text);
   for(const tab of ['erkl','orig','antw']){await p.click(`[data-bvt="${tab}"]`);if(tab==='orig'){await p.click('[data-bvi="0"]');}if(tab==='antw'){const a=await p.$('[data-bva]');a&&await a.click()}
    const x=await p.evaluate(()=>{const c=document.querySelector('#bvC'),w=innerWidth,out=[];if(c.scrollWidth>c.clientWidth+1)out.push('Inhalt breiter als der Bildschirm');
      document.querySelectorAll('#bvScr *').forEach(e=>{const q=e.getBoundingClientRect();if(q.width>0&&(q.right>w+1||q.left<-1)&&!e.closest('.brief-pv'))out.push(e.className+' ragt heraus')});
      document.querySelectorAll('#bvScr button,#bvScr label.btn,#bvScr [data-bvh]').forEach(e=>{const q=(e.matches('[data-bvh]')?e.closest('label'):e).getBoundingClientRect();if(q.height>0&&q.height<36)out.push('zu klein: '+(e.textContent||e.dataset.bvh).trim().slice(0,20)+' '+Math.round(q.height))});return out.slice(0,4)});
    if(x.length)aus.push(name+'/'+tab+': '+x.join('; '))}
   if(BILDER&&breite===360&&name==='Rückforderung'){await p.click('[data-bvt="erkl"]');await shot(p,'15-rueck-360')}await zu(p)}
  T(aus.length===0,`${breite} Pixel breit: nichts ragt heraus, alle Knöpfe sind mindestens 36 px hoch (drei Briefe, alle Reiter)`,aus)}
 await p.context().close();
 /* Gemessen wird alles, was „Brief verstehen“ selbst mitbringt. Zwei Bausteine, die überall in der App gleich aussehen, sind ausgenommen:
    der Hauptknopf (.btn.pri) und der gewählte Reiter (.seg .on) – im Design „Sonne“ liegen sie bei 4,3 bzw. 3,7 (bestehendes Design). */
 for(const dunkel of [false,true]){p=await seite({name:'K'+(dunkel?'d':'h'),dunkel});const texte=[MIT.replace('28.12.2026','28.12.2O26'),VERNEINUNG,ZWEI_FRISTEN];
  r=await p.evaluate(async([texte])=>{const out=[];
   const lum=c=>{let m=c.match(/[\d.]+/g).map(Number);if(/^color\(/.test(c))m=m.map(v=>v*255);const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2])};
   const kontrast=el=>{const c=getComputedStyle(el).color;let e=el,bg='';while(e&&(!bg||/rgba\(.*, 0\)|transparent/.test(bg))){const cs=getComputedStyle(e);const g=cs.backgroundImage.match(/gradient\([^,]*,\s*(rgba?\([^)]*\)|color\([^)]*\))/);bg=g?g[1]:cs.backgroundColor;e=e.parentElement}if(!bg||/, 0\)/.test(bg))return 99;const a=lum(c),b=lum(bg);return(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
   const pruef=(k,wo)=>[...document.querySelectorAll('#bvScr *, #sheetHost .bv-ein *')].filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&e.getBoundingClientRect().width>0&&!e.closest('.brief-pv')&&!e.closest('.btn.pri,.seg button.on')).forEach(e=>{const kk=kontrast(e);if(kk<4.5)out.push(k+' '+wo+': „'+e.textContent.trim().slice(0,22)+'“ '+kk.toFixed(1))});
   for(const k of ['frisch','klassik','wald','sonne','ozean','nacht']){S.set.skin=k;save();if(typeof applySkin==='function')applySkin();
    for(let i=0;i<texte.length;i++){closeSheet();bvOeffnen({text:texte[i]});await new Promise(r=>setTimeout(r,40));pruef(k,'Erklärt '+i);document.querySelector('[data-bvq="1"]').click();pruef(k,'Frage '+i);
     document.querySelector('[data-bvt="orig"]').click();document.querySelector('[data-bvi="0"]').click();pruef(k,'Satz '+i);document.querySelector('[data-bvs="ganz"]').click();BV.hl={s:10,e:60};bvZeichne();pruef(k,'Brief '+i);
     document.querySelector('[data-bvt="antw"]').click();const a=document.querySelector('[data-bva]');a&&a.click();pruef(k,'Antworten '+i);bvZu(true)}
    const e=bvErkennen(texte[0]);bvAnbieten({r:e.r,text:texte[0],sonst:()=>{},sonstName:'Nur ablegen'});pruef(k,'Einstieg');sheetClose=null;closeSheet()}
   return[...new Set(out)].slice(0,14)},[texte]);
  T(r.length===0,`Sechs Designs ${dunkel?'dunkel':'hell'}: jeder Text auf dem Brief-Bildschirm und im Einstieg ist lesbar (Kontrast mindestens 4,5:1)`,r);await p.context().close()}

 // ---------- L) Neue und bisherige Nutzer ----------
 p=await seite({name:'L'});
 r=await p.evaluate(()=>{S.set.neu=NEU.map(x=>x.id).filter(x=>x!=='verstehen');save();neuZeigen();const h=document.querySelector('#sheetHost h2').textContent,k=(document.querySelector('#sheetHost [data-act="bvStart"]')||{}).textContent;return{h,k,ids:NEU.map(x=>x.id).join()}});
 T(r.h==='Neu: Brief verstehen'&&r.k==='Ausprobieren','Bisherige Nutzer bekommen einmal den Hinweis „Neu: Brief verstehen“',r);
 await p.click('#sheetHost [data-act="bvStart"]');await p.waitForTimeout(250);T(await txt(p,'#sheetHost h2')==='Brief verstehen','„Ausprobieren“ öffnet es');await p.evaluate(()=>closeSheet());
 r=await p.evaluate(()=>({ein:!!EIN.verstehen&&EIN.verstehen.s.length,frage:FRAGEN.some(f=>f.id==='amtbrief'||/vom Amt/.test(f.q)),anfang:(()=>{S.set.einfach=true;UI.alleAuf=false;const h=alleList('');S.set.einfach=false;return /Brief verstehen/.test(h)})()}));
 T(r.ein===3&&!r.frage&&!r.anfang,'Erklärung beim ersten Öffnen (drei Schritte); bewusst keine „Frage des Tages“ und nicht in „Für den Anfang“ – unsichtbar, bis ein Brief erkannt wird',r);
 await p.context().close();
 }catch(e){bad++;console.log('✗ ABBRUCH: '+e.message.split('\n')[0]);try{console.log('   Fenster:',await txt(p,'#sheetHost h2'),'| Bildschirm:',await p.evaluate(()=>!!document.querySelector('#bvScr')))}catch(x){}}
 T(fehler.length===0,'Keine Seitenfehler',fehler.slice(0,5));T(fremd.length===0,'Keine Abrufe bei fremden Servern',[...new Set(fremd)].slice(0,5));
 console.log(`\n${ok} bestanden, ${bad} fehlgeschlagen`);await b.close();process.exit(bad?1:0)})();
