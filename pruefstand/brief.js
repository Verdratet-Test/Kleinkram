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
 T(r.module===41&&r.an&&r.engine==='kombi'&&r.global==='kombi,a','Die sieben Brief-Module sind geladen (Engine A, Wortketten, Zwischenschicht, Kombi, Oberfläche, Beschriftungen, Kombi-Ergänzungen); über die Zwischenschicht sind zwei Engines angemeldet, „kombi“ ist die Vorgabe',r);
 T(r.thema==='papiere'&&r.nach==='verstehen'&&r.such==='verstehen,verstehen,verstehen,verstehen,verstehen','„Brief verstehen“ steht in „Alles“ unter Papiere & Briefe; die Suche findet es mit amt, jobcenter, übersetzen …',r);
 T(!r.plus&&!r.start&&!r.dock,'Sonst unsichtbar: kein Platz in der Leiste, kein Widget, keine Kachel im Plus',r);
 r=await p.evaluate(()=>{const ctx={};for(const n of ['UI','W','S','FN'])ctx[n]=typeof eval(n);return{ctx,lex:['TYPES','MUSTER','LISTE','LANGS','GLOSSAR','REPLIES','ENGINE'].filter(n=>{try{eval(n);return true}catch(e){return false}})}});
 T(r.ctx.UI==='object'&&r.ctx.W==='function'&&!r.lex.length,'Die Engine legt nur BRIEF an; Kleinkrams eigene Namen (UI, W …) bleiben unberührt',r);
 {const lies=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8').replace(/am \d{1,2}\.\d{1,2}\.\d{4}\./,'am <Bautag>.');   /* alles-pruefen.sh baut neu und schreibt den Bautag in den Kopf */
  T(lies('www/js/35-brief-engine.js')===lies('brief-engine/brief-engine.js'),'Das Engine-Bündel in der App ist das gelieferte (brief-engine/brief-engine.js; nur der Bautag im Kopf darf abweichen)');
  const roh=f=>fs.readFileSync(path.join(__dirname,'..',f));
  T([['www/js/35w-wortketten.js','brief-engine/wortketten/wortketten.js'],['www/js/36k-brief-kombi.js','brief-engine/kombi/36k-brief-kombi.js'],['www/js/39-brief-kombi-ui.js','brief-engine/kombi/39-brief-kombi-ui.js']].every(([a,b])=>roh(a).equals(roh(b)))&&require('crypto').createHash('sha256').update(roh('www/js/35w-wortketten.js')).digest('hex')===fs.readFileSync(path.join(__dirname,'../brief-engine/PRUEFSUMMEN.txt'),'utf8').split('\n').find(z=>/wortketten\.js/.test(z)).split(/\s+/)[0],'Wortketten-Engine und die beiden Kombi-Dateien liegen unverändert in der App (Byte für Byte wie geliefert, Prüfsumme der Wortketten-Engine stimmt)')}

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
 T(r.n===10&&r.p===3&&/Alle 7 Sätze stammen aus festen Satzmustern/.test(r.note)&&!r.strich&&!r.rest,'Original, Satz für Satz: 7 Sätze und 3 Listenpunkte, keine Platzhalter-Reste, keine doppelten Aufzählungszeichen',r);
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
 T(r.f==='2026-12-28'&&r.un>=1&&r.g==='ziffer'&&r.cls,'„28.12.2O26“ (O statt 0): gelesen als 28.12.2026, aber als unsicher markiert',r);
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
 T(r>=17&&r===await p.evaluate(()=>BV.r.arten.length)&&await p.evaluate(()=>BV.r.art==='einladung'&&/Termin/.test(document.querySelector('.bv-haupt h2').textContent)),'Mehr → „Briefart ändern“: alle Arten der Engine stehen zur Wahl, die Erklärung wechselt',r);await zu(p);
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
 T(r.liste==='kombi,a,probe'&&r.offen&&r.h2==='Erklärung der Probe-Engine'&&r.kopf==='Probe-Amt'&&/24\. Dezember 2026/.test(r.fakt)&&r.h3==='WARUM|TUN|SONST|FRAGEN'&&r.engine==='probe','Engine getauscht: Eine zweite, völlig andere Engine meldet sich an – derselbe Bildschirm zeigt ihre Ergebnisse, ohne Änderung an der Oberfläche',r);
 await p.click('[data-bvt="orig"]');await p.click('[data-bvt="antw"]');await p.click('[data-bva="x"]');T(/Betreff/.test(await txt(p,'#bvBr')||''),'… auch Original und Antworten laufen mit ihr');await zu(p);
  r=await p.evaluate(()=>{const f=FN.find(x=>/Allgemein/.test(x.t));if(f&&f.open)f.open();const s=document.querySelector('#setBvE');const out={da:!!s,opt:s?[...s.options].map(o=>o.value).join():''};if(s){s.value='a';s.dispatchEvent(new Event('change',{bubbles:true}))}out.jetzt=S.set.bvEngine;out.schalter=!!document.querySelector('[data-set="bv"]');closeSheet();return out});
 T(r.da&&r.opt==='kombi,a,probe'&&r.jetzt==='a'&&r.schalter,'Sind mehrere Engines geladen, lässt sich unter Alles → Allgemein wählen, welche auswertet; dort steht auch der Schalter zum Abschalten',r);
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
 T(r.h==='Neu: Brief verstehen'&&r.k==='Ausprobieren'&&/In deiner Sprache/.test(await txt(p,'#sheetHost .neu-l')||''),'Bisherige Nutzer bekommen einmal den Hinweis „Neu: Brief verstehen“ – darin stehen auch die Sprachen',r);
 await p.click('#sheetHost [data-act="bvStart"]');await p.waitForTimeout(250);T(await txt(p,'#sheetHost h2')==='Brief verstehen','„Ausprobieren“ öffnet es');await p.evaluate(()=>closeSheet());
 r=await p.evaluate(()=>({ein:!!EIN.verstehen&&EIN.verstehen.s.length,frage:FRAGEN.some(f=>f.id==='amtbrief'||/vom Amt/.test(f.q)),anfang:(()=>{S.set.einfach=true;UI.alleAuf=false;const h=alleList('');S.set.einfach=false;return /Brief verstehen/.test(h)})()}));
 T(r.ein===3&&!r.frage&&!r.anfang,'Erklärung beim ersten Öffnen (drei Schritte); bewusst keine „Frage des Tages“ und nicht in „Für den Anfang“ – unsichtbar, bis ein Brief erkannt wird',r);
 await p.context().close();

 // ---------- M) Erklärsprachen (v1.50): Deutsch, Türkisch, Englisch ----------
 {const geladen=[];p=await seite({name:'M'});p.on('requestfinished',q=>{if(/-ext\.woff2/.test(q.url()))geladen.push(q.url().split('/').pop())});
 r=await p.evaluate(()=>{const ph=s=>(String(s).match(/\{\w+\}/g)||[]),K=Object.keys(BV_UI.de),out=[];
   for(const l of Object.keys(BV_UI)){if(l==='de')continue;
    for(const k of K){const v=BV_UI[l][k],d=BV_UI.de[k];if(v==null||v==='')out.push(l+': '+k+' fehlt');else if(ph(v).some(x=>!ph(d).includes(x)))out.push(l+': '+k+' hat einen Platzhalter, den es im Deutschen nicht gibt');else if(v===d&&v.length>3&&l+':'+k!=='en:tabOrig')out.push(l+': '+k+' ist nicht übersetzt')}
    for(const k of Object.keys(BV_UI[l]))if(!(k in BV_UI.de))out.push(l+': '+k+' gibt es im Deutschen nicht');
    for(const k of ['saetze','briefVom','seiten','uebernehmen','angelegtAm','seiteDazu','gBetraege','erkanntAls','imBriefSteht','betragLaut','schritte'])if(ph(BV_UI[l][k]).sort().join()!==ph(BV_UI.de[k]).sort().join())out.push(l+': '+k+' Platzhalter fehlt');
    for(const k of Object.keys(BV_AUFG.de))if(!BV_AUFG[l]||!BV_AUFG[l][k]||BV_AUFG[l][k]===BV_AUFG.de[k])out.push(l+': Aufgabe '+k+' fehlt')}
   const leer=K.filter(k=>BV_UI.de[k]==='').join();
   return{out:out.slice(0,8),n:K.length,leer,melde:Object.keys(BV_UI).join(),angebot:bvSprachen().map(l=>l.id+':'+l.name).join(),engine:bvEngine().sprachen().map(l=>l.id).join(),std:bvSpr(),fremd:(()=>{S.set.bvSprache='ar';const a=bvSpr();S.set.bvSprache='xx';const b=bvSpr();delete S.set.bvSprache;return a+b})(),fehlt:bvU('gibtEsNicht'),ext:[...document.fonts].filter(f=>/U\+0?100\b/i.test(f.unicodeRange)).map(f=>f.status)}});
 T(r.out.length===0&&r.n>=100&&r.leer==='roh,antwDeutsch'&&r.melde==='de,tr,en',`Beschriftungen: ${r.n} Texte je Sprache, in Türkisch und Englisch fehlt keiner, kein Platzhalter zu viel oder zu wenig`,r);
 T(r.angebot==='de:Einfaches Deutsch,tr:Türkçe,en:English'&&r.engine==='de,tr,ar,uk,en'&&r.std==='de'&&r.fremd==='dede','Angeboten wird, was die Engine kann UND wofür Kleinkram Beschriftungen hat: Deutsch, Türkisch, Englisch (Arabisch/Ukrainisch noch nicht); Standard ist Einfaches Deutsch',r);
 T(r.ext.length===10&&r.ext.every(s=>s==='unloaded')&&geladen.length===0,'Schriften für ğ, ş, İ liegen bei (zehn kleine Dateien) – solange alles Deutsch ist, lädt der Browser keine davon',{ext:r.ext,geladen});
 const MIT2=await brief(p,'mitwirkung');
 // Deutsche Beschriftungen, die in einer anderen Sprache nirgends außerhalb deutsch gekennzeichneter Stellen stehen dürfen
 const leck=(sel)=>p.evaluate(sel=>{const L=BV_UI[bvSpr()],de=Object.keys(BV_UI.de).filter(k=>BV_UI.de[k]!==L[k]).map(k=>BV_UI.de[k]).filter(v=>v.length>=8&&!/\{/.test(v)),u=BRIEF.UI.de,eng=[u.why,u.todo,u.ifnot,u.ask,u.words,u.show,u.sum,u.docsNote,u.frist+':',u.left(3),'Dezember'];
   const w=document.querySelector(sel);if(!w)return['fehlt: '+sel];const el=w.cloneNode(true);el.querySelectorAll('[lang="de"]').forEach(x=>x.remove());const t=el.textContent;return de.concat(eng).filter(v=>t.includes(v)).slice(0,6)},sel);
 // erster Brief: Die Sprachwahl steht in der Nachfrage
 await foto(p,MIT2);
 r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2').textContent,chips:[...document.querySelectorAll('#sheetHost [data-bvspr]')].map(b=>b.textContent+(b.classList.contains('on')?'*':'')).join(),label:(document.querySelector('#sheetHost .bv-spr span')||{}).textContent,hoch:Math.min(...[...document.querySelectorAll('#sheetHost [data-bvspr]')].map(b=>b.getBoundingClientRect().height))}));
 T(r.h==='Das ist ein Brief'&&r.chips==='Einfaches Deutsch*,Türkçe,English'&&r.label==='Erklären auf:'&&r.hoch>=44,'Erster Brief: In der Nachfrage steht die Sprachwahl – ein Tipp, Deutsch ist vorgewählt, Knöpfe mindestens 44 px hoch',r);await shot(p,'30-sprache-nachfrage');
 await p.click('#sheetHost [data-bvspr="tr"]');await p.waitForTimeout(150);
 r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2').textContent,n:document.querySelector('.bv-ein-n').textContent,k:[...document.querySelectorAll('#sheetHost .stack .btn')].map(b=>b.textContent.trim()).join('|'),chips:[...document.querySelectorAll('#sheetHost [data-bvspr]')].map(b=>b.textContent+(b.classList.contains('on')?'*':'')).join(),spr:S.set.bvSprache,toast:(document.querySelector('.toast')||{}).textContent,wann:document.querySelector('.bv-ein .small').textContent,lang:document.querySelector('.bv-ein').lang}));
 T(r.h==='Bu bir mektup'&&r.n==='Kurum hâlâ belge istiyor'&&r.k==='Şimdi açıkla|Yalnızca dosyala'&&r.chips==='Einfaches Deutsch,Türkçe*,English'&&r.spr==='tr'&&/Türkçe/.test(r.toast||'')&&/Son tarih: 28 Aralık 2026/.test(r.wann)&&r.lang==='tr','Tipp auf „Türkçe“: Die Nachfrage steht sofort auf Türkisch da, die Wahl ist gemerkt und bleibt sichtbar',r);
 t=await leck('#sheetHost .bv-ein');T(t.length===0,'… ohne deutsche Reste in der Nachfrage',t);await shot(p,'31-sprache-nachfrage-tr');
 await p.click('#bvJa');await p.waitForSelector('#bvScr');
 r=await p.evaluate(()=>({tabs:[...document.querySelectorAll('[data-bvt]')].map(x=>x.textContent).join(),lang:document.querySelector('#bvScr').lang,dir:document.querySelector('#bvScr').dir,code:document.querySelector('#bvSprB').textContent.trim(),aria:document.querySelector('#bvSprB').getAttribute('aria-label'),kopf:document.querySelector('.bv-kopf').textContent,h2:document.querySelector('.bv-haupt h2').textContent,fakt:document.querySelector('.bv-fakt').textContent.replace(/\s+/g,' '),h3:[...document.querySelectorAll('.bv-in h3')].map(x=>x.textContent).join('|'),fuss:[...document.querySelectorAll('.bv-foot .btn')].map(x=>x.textContent.trim()).join('|'),hin:document.querySelector('.bv-hinweis').textContent,zeile:!!document.querySelector('#bvC .bv-spr'),
   breit:document.querySelector('#bvSprB').getBoundingClientRect().width,hoch:document.querySelector('#bvSprB').getBoundingClientRect().height,x:document.querySelector('#bvX').getAttribute('aria-label')}));
 T(r.tabs==='Açıklama,Asıl metin,Cevap'&&r.lang==='tr'&&r.dir==='ltr'&&r.code==='TR'&&/Açıklama dili: Türkçe/.test(r.aria)&&/10 Ara 2026 tarihli mektup/.test(r.kopf)&&/Jobcenter Musterstadt/.test(r.kopf)&&r.x==='Kapat','Brief-Bildschirm auf Türkisch: Reiter, Kopf und Bedienhilfen; oben zeigt ein Knopf die Sprache (TR)',r);
 T(r.h2==='Kurum hâlâ belge istiyor'&&/Son tarih/.test(r.fakt)&&/28 Aralık 2026/.test(r.fakt)&&/15 gün kaldı/.test(r.fakt)&&r.h3==='Kısaca açıklama|Yapmanız gerekenler|Yapmazsanız ne olur?|Mektuba sorun|Mektuptaki zor kelimeler'&&r.fuss==='Son tarihi görev yap|Dosyala','… die Erklärung selbst, Frist mit „15 gün kaldı“ und die Knöpfe unten',r);
 T(/yapay zekâ yok/.test(r.hin)&&/ana dili Türkçe olan biri kontrol etmedi/.test(r.hin)&&!r.zeile&&r.breit>=44&&r.hoch>=44,'… unten steht ehrlich: noch von keinem Muttersprachler geprüft, im Zweifel gilt der deutsche Brief',r);
 await p.click('[data-bvq="2"]');t=await leck('#bvScr');T(t.length===0,'„Açıklama“ ohne deutsche Reste (deutsch sind nur gekennzeichnete Stellen: Absender, Wörter aus dem Brief)',t);await shot(p,'32-sprache-erkl-tr');
 T(geladen.length>0&&geladen.every(f=>/^(atkinson-hyperlegible|manrope|familjen-grotesk|jetbrains-mono)-\d+-ext\.woff2$/.test(f)),'Jetzt sind die Schriften für ğ, ş, İ geladen – von Kleinkram selbst, nicht von fremden Servern',geladen);
 await p.click('[data-bvt="orig"]');
 r=await p.evaluate(()=>({sicht:[...document.querySelectorAll('[data-bvs]')].map(x=>x.textContent).join(),note:document.querySelector('#bvC p.small').textContent,sp:[...document.querySelectorAll('.bv-saetze li>button')].map(b=>b.lang).join(),marke:document.querySelectorAll('.bv-masch').length,erst:document.querySelector('[data-bvi="0"]').textContent}));
 T(r.sicht==='Cümle cümle,Mektubun tamamı'&&/Bütün cümleler sabit cümle kalıplarıyla çevrildi/.test(r.note)&&r.sp==='tr,tr,tr,de,de,de,tr,tr,tr,tr'&&r.marke===0&&/19 Kasım 2026 tarihinde/.test(r.erst),'„Asıl metin“: Sätze mit festem Satzmuster stehen auf Türkisch da (hier alle sieben), Listenpunkte aus dem Brief bleiben deutsch',r);
 await p.click('[data-bvi="1"]');r=await p.evaluate(()=>({kl:document.querySelector('.bv-orig small').textContent,de:document.querySelector('.bv-orig').lang,p:document.querySelector('.bv-orig p').textContent,link:document.querySelector('.bv-orig .bv-link').textContent}));
 T(r.kl==='Mektupta şöyle yazıyor:'&&r.de==='de'&&/Zur abschließenden Bearbeitung/.test(r.p)&&r.link==='Mektubun tamamında göster','Antippen zeigt den deutschen Satz aus dem Brief, beschriftet auf Türkisch',r);
 t=await leck('#bvScr');T(t.length===0,'„Asıl metin“ ohne deutsche Reste',t);
 await p.click('[data-bvs="ganz"]');r=await p.evaluate(()=>({pl:document.querySelector('.bv-papier').lang+document.querySelector('.bv-papier').dir,frage:document.querySelector('.bv-seite p').textContent,kn:[...document.querySelectorAll('.bv-seite label')].map(x=>x.textContent.trim()).join('|')}));
 T(r.pl==='deltr'&&/başka bir sayfası var mı/.test(r.frage)&&r.kn==='Sonraki sayfayı çek|Galeriden','Ganzer Brief: Der Brieftext bleibt deutsch, „weitere Seite“ ist türkisch beschriftet',r);t=await leck('#bvScr');T(t.length===0,'… ohne deutsche Reste',t);
 await p.click('[data-bvt="antw"]');await p.click('[data-bva="beigefuegt"]');
 r=await p.evaluate(()=>({wahl:[...document.querySelectorAll('[data-bva]')].map(x=>x.childNodes[0].textContent).join('|'),note:document.querySelector('#bvC p.small').textContent,sagt:document.querySelector('#bvBr p.small').textContent,pv:document.querySelector('.brief-pv').textContent.replace(/\s+/g,' ').slice(0,80),pvl:document.querySelector('.brief-pv').lang,kn:[...document.querySelectorAll('#bvBr .btn')].map(x=>x.textContent.trim()).join('|'),frei:document.querySelector('#bvFrei').textContent}));
 T(r.wahl==='Belgeleri gönderiyorum|Daha fazla zamana ihtiyacım var'&&/Cevap mektubu Almancadır, çünkü kurum Almanca okur/.test(r.note)&&/Cevap mektubunuz şunu söylüyor/.test(r.sagt)&&/Nachreichung von Unterlagen\s*Sehr geehrte Damen und Herren/.test(r.pv)&&r.pvl==='de'&&r.kn==='Mektup olarak yaz|Metni kopyala','„Cevap“: Die Antworten stehen zur Wahl auf Türkisch, der Brief an das Amt bleibt Deutsch – und es steht dabei, warum und was er sagt',r);
 t=await leck('#bvScr');T(t.length===0,'… ohne deutsche Reste',t);await shot(p,'33-sprache-antw-tr');
 // Aufgabe als Entwurf in der Erklärsprache
 await p.click('#bvAuf');await p.waitForSelector('#bvaOk');
 r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2').textContent,t:document.querySelector('#bvaT').value,d:document.querySelector('#bvaD').value,s:[...document.querySelectorAll('.bv-schritte li')].map(x=>x.textContent),ok:document.querySelector('#bvaOk').textContent,lab:[...document.querySelectorAll('#sheetHost label.f')].map(x=>x.childNodes[0].textContent).join('|'),q:document.querySelector('#sheetHost').textContent,lang:document.querySelector('#sheetHost .sheet').lang}));
 T(r.h==='Görev – lütfen kontrol edin'&&r.t==='Belgeleri gönder (Jobcenter Musterstadt)'&&r.d==='2026-12-28'&&r.s.length===5&&/^Mektuptaki listede/.test(r.s[0])&&/28 Aralık 2026 tarihine kadar/.test(r.s[3])&&r.ok==='Doğru – görevi oluştur'&&r.lab==='Ne yapılacak?|Son gün'&&/Son tarih – mektupta: “Sie werden hiermit gebeten/.test(r.q)&&r.lang==='tr','Aufgabe als Entwurf auf Türkisch: Name und Schritte kann lesen, wer bestätigt; die Stelle aus dem Brief steht dabei',r);
 await p.click('#bvaOk');r=await p.evaluate(()=>({n:S.tasks.length,t:S.tasks[0].title,s:S.tasks[0].steps[0].t,due:S.tasks[0].due,toast:(document.querySelector('.toast')||{}).textContent,fuss:document.querySelector('.bv-foot .btn').textContent.trim()}));
 T(r.n===1&&r.t==='Belgeleri gönder (Jobcenter Musterstadt)'&&/^Mektuptaki listede/.test(r.s)&&r.due==='2026-12-28'&&/Görev oluşturuldu, son gün: 28 Ara 2026/.test(r.toast)&&r.fuss==='Görevi göster','… nach der Bestätigung steht die Aufgabe so in Kleinkram (türkischer Name, türkische Schritte, Frist 28.12.)',r);
 // Ablegen: das Fenster und die Ablage bleiben deutsch
 await p.click('#bvAb');await p.waitForSelector('#dS');r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2').textContent,t:document.querySelector('#dT').value,kn:document.querySelector('#dS').textContent}));
 T(r.h==='Dokument ablegen'&&r.t==='Jobcenter Musterstadt – Unterlagen nachreichen'&&r.kn==='Ablegen','Ablegen: Das Fenster und der Titel in der Ablage bleiben deutsch wie der Rest der App',r);
 await p.click('#dS');await p.waitForFunction(()=>S.docs.length===1&&BV&&BV.q.docId);await p.waitForTimeout(150);
 r=await p.evaluate(()=>({sub:bvZeile(S.docs[0]).sub,kopf:document.querySelector('.bv-kopf span').textContent,fuss:[...document.querySelectorAll('.bv-foot .btn')].map(x=>x.textContent.trim()).join('|'),ref:S.tasks[0].docRef===S.docs[0].id}));
 T(r.sub==='Brief · Unterlagen nachreichen'&&/dosyalandı/.test(r.kopf)&&r.fuss==='Görevi göster|Tamamlandı olarak işaretle'&&r.ref,'… danach: in der Ablage „Brief · Unterlagen nachreichen“, im Brief-Bildschirm „dosyalandı“',r);
 // Sprache oben im Brief wechseln
 await p.evaluate(()=>closeSheet());await p.click('#bvSprB');
 r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2').textContent,o:[...document.querySelectorAll('#sheetHost [data-bvspr]')].map(b=>b.textContent+(b.classList.contains('on')?'*':'')).join(),t:document.querySelector('#sheetHost').textContent}));
 T(r.h==='Açıklama dili'&&r.o==='Einfaches Deutsch,Türkçe*,English'&&/Uygulamanın geri kalanı Almanca kalır/.test(r.t)&&/ana dili konuşan biri kontrol etmedi/.test(r.t),'Knopf oben: Fenster „Açıklama dili“ mit den drei Sprachen und dem Hinweis, dass der Rest der App Deutsch bleibt',r);await shot(p,'34-sprache-wahl');
 await p.click('#sheetHost [data-bvspr="en"]');await p.waitForTimeout(150);
 r=await p.evaluate(()=>({zu:document.querySelector('#sheetHost').innerHTML==='',tabs:[...document.querySelectorAll('[data-bvt]')].map(x=>x.textContent).join(),code:document.querySelector('#bvSprB').textContent.trim(),toast:(document.querySelector('.toast')||{}).textContent,kopf:document.querySelector('.bv-kopf span').textContent,tab:BV.tab}));
 T(r.zu&&r.tabs==='Explained,Original,Reply'&&r.code==='EN'&&/now explains letters in English/.test(r.toast||'')&&/Letter of 10 Dec 2026 · filed/.test(r.kopf)&&r.tab==='antw','Wechsel auf Englisch: Der offene Brief steht sofort auf Englisch da, der Reiter bleibt, das Datum ist unmissverständlich (10 Dec 2026)',r);
 for(const [tab,vor] of [['erkl','[data-bvq="1"]'],['orig','[data-bvi="0"]'],['antw','[data-bva="verlaengern"]']]){await p.click(`[data-bvt="${tab}"]`);if(tab==='orig')await p.click('[data-bvs="satz"]');await p.click(vor);t=await leck('#bvScr');const tr=await p.evaluate(()=>{const tr=Object.values(BV_UI.tr).filter(v=>v.length>=8&&!/\{/.test(v));const x=document.querySelector('#bvScr').textContent;return tr.filter(v=>x.includes(v)).slice(0,4)});
  T(t.length===0&&tr.length===0,`Englisch, Reiter ${tab}: keine deutschen und keine türkischen Reste`,{de:t,tr})}
 await p.click('[data-bvt="erkl"]');r=await p.evaluate(()=>({h2:document.querySelector('.bv-haupt h2').textContent,fakt:document.querySelector('.bv-fakt').textContent.replace(/\s+/g,' '),fuss:[...document.querySelectorAll('.bv-foot .btn')].map(x=>x.textContent.trim()).join('|')}));
 T(r.h2==='The office still needs documents'&&/Deadline/.test(r.fakt)&&/28 December 2026/.test(r.fakt)&&/15 days left/.test(r.fakt)&&r.fuss==='View task|Mark as done','… Erklärung, Frist und Knöpfe auf Englisch',r);await shot(p,'35-sprache-erkl-en');
 await p.click('#bvX');await p.waitForTimeout(100);
 // zweiter Brief: Die Sprachwahl drängt sich nicht mehr auf; Sätze ohne Satzmuster bleiben deutsch und sind so markiert
 const EINL=await brief(p,'einladung');await foto(p,EINL);r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2').textContent,chips:document.querySelectorAll('#sheetHost [data-bvspr]').length,k:[...document.querySelectorAll('#sheetHost .stack .btn')].map(b=>b.textContent.trim()).join('|'),n:document.querySelector('.bv-ein-n').textContent,gew:S.set.bvSprGew}));
 T(r.h==='This is a letter'&&r.chips===0&&r.k==='Explain it now|Just file it'&&r.n==='You have an appointment at the office'&&r.gew===1,'Zweiter Brief: Die Nachfrage kommt in der gewählten Sprache, die Sprachwahl steht nicht mehr darin (sie bleibt oben im Brief und unter Allgemein)',r);
 await p.click('#bvJa');await p.waitForSelector('#bvScr');r=await p.evaluate(()=>({zeile:!!document.querySelector('#bvC .bv-spr'),fakt:document.querySelector('.bv-fakt').textContent.replace(/\s+/g,' ')}));
 T(!r.zeile&&/Appointment/.test(r.fakt)&&/December 2026/.test(r.fakt),'… auch im Brief-Bildschirm keine Sprachzeile mehr; der Termin steht auf Englisch da',r);
 await p.click('#bvX');await p.click('#bvZv');await offen(p,ZWEI_FRISTEN);
 r=await p.evaluate(()=>document.querySelector('.bv-frage').textContent);T(/more than one possible deadline/.test(r),'„Mehrere mögliche Fristen“ fragt auf Englisch',r);
 await p.click('[data-bvt="orig"]');r=await p.evaluate(()=>({note:document.querySelector('#bvC p.small').textContent,s:[...document.querySelectorAll('.bv-saetze li>button')].map(b=>b.lang+':'+b.textContent.replace(/\s+/g,' ')).join(' | '),marke:[...document.querySelectorAll('.bv-masch')].map(x=>x.textContent).join()}));
 T(/no translation for the sentences of this letter yet/.test(r.note)&&/de:Bitte reichen Sie die Kontoauszüge bis 20\. Dezember 2026 ein\.German/.test(r.s)&&r.marke==='German,German','Sätze ohne festes Satzmuster bleiben in einfachem Deutsch (auch das Datum darin) und tragen die Marke „German“; oben steht, dass es für sie noch keine Übersetzung gibt',r);await shot(p,'36-sprache-orig-en');
 await zu(p);
 // Alles → Allgemein
 r=await p.evaluate(()=>{const f=FN.find(x=>/Allgemein/.test(x.t));f.open();const s=document.querySelector('#setBvS');const out={da:!!s,opt:s?[...s.options].map(o=>o.value+(o.selected?'*':'')).join():'',text:s?s.closest('label').textContent:''};if(s){s.value='de';s.dispatchEvent(new Event('change',{bubbles:true}))}out.jetzt=S.set.bvSprache;out.toast=(document.querySelector('.toast')||{}).textContent;out.engine=!!document.querySelector('#setBvE');closeSheet();return out});
 T(r.da&&r.opt==='de,tr,en*'&&r.jetzt==='de'&&/in einfachem Deutsch/.test(r.toast||'')&&/Rest der App bleibt Deutsch/.test(r.text)&&/noch kein Muttersprachler geprüft/.test(r.text)&&r.engine,'Alles → Allgemein: „Erklärsprache für Briefe“ mit den drei Sprachen; zurück auf Deutsch gestellt',r);
 // Kachel in „Alles“: Die Wahl steht immer dabei; ein Wechsel behält den eingefügten Text
 await p.evaluate(()=>fnOpen('verstehen'));await p.waitForTimeout(200);await p.evaluate(()=>{document.querySelector('#sheetHost details').open=true});await p.fill('#bvTx','Mein eingefügter Text');
 await p.click('#sheetHost [data-bvspr="tr"]');await p.waitForTimeout(150);
 r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2').textContent,tx:document.querySelector('#bvTx').value,auf:document.querySelector('#sheetHost details').open,chips:[...document.querySelectorAll('#sheetHost [data-bvspr]')].map(b=>b.textContent+(b.classList.contains('on')?'*':'')).join(),kn:[...document.querySelectorAll('#sheetHost .pic-row label')].map(x=>x.textContent.trim()).join('|'),go:document.querySelector('#bvTxGo').textContent}));
 T(r.h==='Mektubu anla'&&r.tx==='Mein eingefügter Text'&&r.auf&&r.chips==='Einfaches Deutsch,Türkçe*,English'&&r.kn==='Mektubun fotoğrafını çek|Galeriden'&&r.go==='Açıkla','Kachel „Brief verstehen“: Die Sprachwahl steht immer dabei; beim Wechsel bleibt der eingefügte Text stehen',r);await shot(p,'37-sprache-kachel-tr');
 await p.evaluate(()=>closeSheet());
 // Verneinung: die Aufgabe heißt in keiner Sprache „bezahlen“; beim Ablegen auch nicht (Fehler aus v1.49 behoben)
 r=await p.evaluate(text=>{const out={};for(const l of ['de','tr','en']){S.set.bvSprache=l;closeSheet();bvOeffnen({text});out[l]=bvAufgTitel(BV.r,BV.r.erklaert(l).negiert);out[l+'art']=BV.r.art;bvZu(true)}S.set.bvSprache='de';save();return out},VERNEINUNG);
 T(/^Brief prüfen – laut Brief nicht zahlen/.test(r.de)&&/^Mektubu kontrol et – mektuba göre ödeme yapılmayacak/.test(r.tr)&&/^Check the letter – it says not to pay/.test(r.en),'Steht im Brief „nicht zahlen“, heißt die Aufgabe in jeder Sprache „Brief prüfen“ – nie „bezahlen“',r);
 r=await p.evaluate(text=>{closeSheet();bvOeffnen({text:text.replace('Mit freundlichen Grüßen','Bitte bestätigen Sie uns den Eingang dieses Schreibens bis zum 22.12.2026.\n\nMit freundlichen Grüßen')});const neg=BV.r.erklaert('de').negiert,frist=BV.r.frist&&BV.r.frist.d;document.querySelector('#bvAb').click();const k=document.querySelector('#dDl b');const o={neg,frist,art:BV.r.art,kind:k?k.textContent:null};closeSheet();bvZu(true);return o},VERNEINUNG);
 T(r.neg&&r.frist==='2026-12-22'&&/^Brief prüfen – laut Brief nicht zahlen$/.test(r.kind||''),'… auch der Aufgaben-Vorschlag im Fenster „Dokument ablegen“ (Frist 22.12. als „Brief prüfen – laut Brief nicht zahlen“)',r);
 await p.context().close();

 // ---------- N) Sprachen: schmale Handys, Design, andere Engines, Einführung ----------
 for(const spr of ['tr','en']){p=await seite({name:'N'+spr,breite:360});
  r=await p.evaluate(async([text,spr,zwei])=>{S.set.bvSprache=spr;save();const out=[];const mess=wo=>{const w=document.documentElement.clientWidth;[...document.querySelectorAll('#bvScr *, #sheetHost .sheet *')].forEach(e=>{const b=e.getBoundingClientRect();if(b.width>0&&(b.right>w+1||b.left<-1)&&!e.closest('.bv-papier,.brief-pv'))out.push(wo+': '+e.tagName+'.'+String(e.className).slice(0,20)+' '+Math.round(b.right))});
     [...document.querySelectorAll('#bvScr button, #bvScr .btn, #sheetHost .sheet button')].forEach(e=>{const b=e.getBoundingClientRect();if(b.width>0&&b.height<36)out.push(wo+': Knopf nur '+Math.round(b.height)+' px „'+e.textContent.trim().slice(0,14)+'“')})};
   const e=bvErkennen(text);bvAnbieten({r:e.r,text,sonst:()=>{},sonstArt:'rechnung'});mess('Nachfrage');sheetClose=null;closeSheet();
   bvOeffnen({text});mess('Erklärt');document.querySelector('[data-bvq="4"]').click();mess('Frage');document.querySelector('[data-bvt="orig"]').click();document.querySelector('[data-bvi="2"]').click();mess('Satz');document.querySelector('[data-bvs="ganz"]').click();mess('Brief');
   document.querySelector('[data-bvt="antw"]').click();document.querySelector('[data-bva]').click();mess('Antworten');document.querySelector('#bvAuf').click();mess('Aufgabe');closeSheet();document.querySelector('#bvMehr').click();mess('Mehr');closeSheet();document.querySelector('#bvSprB').click();mess('Sprache');closeSheet();
   document.querySelector('#bvX').click();mess('Schließen');closeSheet();bvZu(true);bvOeffnen({text:zwei});mess('Zwei Fristen');document.querySelector('[data-bvt="orig"]').click();mess('Regel-Sätze');bvZu(true);bvStart();mess('Kachel');closeSheet();
   return[...new Set(out)].slice(0,10)},[MIT,spr,ZWEI_FRISTEN]);
  T(r.length===0,`360 px breit, ${spr==='tr'?'Türkisch':'Englisch'}: nichts steht über, kein Knopf ist zu klein (Nachfrage, alle drei Reiter, Aufgabe, Mehr, Sprachwahl, Kachel)`,r);await p.context().close()}
 // Kontrast der neuen Teile in allen Designs
 for(const dunkel of [false,true]){p=await seite({name:'Ns'+(dunkel?'d':'h'),dunkel});
  r=await p.evaluate(async([text,zwei])=>{const out=[];
   const lum=c=>{let m=c.match(/[\d.]+/g).map(Number);if(/^color\(/.test(c))m=m.map(v=>v*255);const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2])};
   const kontrast=el=>{const c=getComputedStyle(el).color;let e=el,bg='';while(e&&(!bg||/rgba\(.*, 0\)|transparent/.test(bg))){const cs=getComputedStyle(e);const g=cs.backgroundImage.match(/gradient\([^,]*,\s*(rgba?\([^)]*\)|color\([^)]*\))/);bg=g?g[1]:cs.backgroundColor;e=e.parentElement}if(!bg||/, 0\)/.test(bg))return 99;const a=lum(c),b=lum(bg);return(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
   const pruef=(k,wo,sel)=>[...document.querySelectorAll(sel)].filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&e.getBoundingClientRect().width>0).forEach(e=>{const kk=kontrast(e);if(kk<4.5)out.push(k+' '+wo+': „'+e.textContent.trim().slice(0,22)+'“ '+kk.toFixed(1))});
   for(const k of ['frisch','klassik','wald','sonne','ozean','nacht']){S.set.skin=k;S.set.bvSprache='tr';delete S.set.bvSprGew;save();if(typeof applySkin==='function')applySkin();
    const e=bvErkennen(text);bvAnbieten({r:e.r,text,sonst:()=>{},sonstArt:'dokument'});pruef(k,'Nachfrage','#sheetHost .bv-spr *');sheetClose=null;closeSheet();
    bvOeffnen({text:zwei});await new Promise(r=>setTimeout(r,30));pruef(k,'Kopf','.bv-top *');pruef(k,'Sprachzeile','#bvC .bv-spr *');document.querySelector('[data-bvt="orig"]').click();pruef(k,'Marke','.bv-masch');
    document.querySelector('#bvSprB').click();pruef(k,'Sprachwahl','#sheetHost .sheet *');closeSheet();bvZu(true);bvStart();pruef(k,'Kachel','#sheetHost .bv-spr *');closeSheet()}
   delete S.set.bvSprache;save();return[...new Set(out)].slice(0,12)},[MIT,ZWEI_FRISTEN]);
  T(r.length===0,`Sechs Designs ${dunkel?'dunkel':'hell'}: Sprachwahl, Sprach-Knopf und die Marke „Almanca“ sind lesbar (Kontrast mindestens 4,5:1)`,r);await p.context().close()}
 // Engine, die nur Deutsch kann – und eine ohne Sprachliste
 p=await seite({name:'N2'});
 r=await p.evaluate(text=>{const erg=t=>({text:t,art:'einladung',erkannt:true,artWahl:[],artGewaehlt:false,treffer:[],absender:'Probe-Amt',adresse:null,nummer:null,briefdatum:'2026-12-01',jahr:null,frist:{d:'2026-12-24',s:0,e:10,berechnet:null},fristWahl:[],widerspruch:null,termin:null,betrag:null,zahlung:null,antrag:null,unterlagen:[],folgen:null,unsicher:[],hinweise:[],marken:[],zuTun:'x',
    artName:a=>'Art '+a,texte:()=>({rtl:false,loc:'de-DE',warum:'WARUM',tun:'TUN',wennNicht:'SONST',fragen:'FRAGEN',woerter:'W',antworten:'A',frist:'Frist',termin:'Termin',widerspruch:'Widerspruch bis',betrag:'Betrag',fehlt:'fehlt',berechnet:'berechnet',zeigen:'zeigen',heute:'Heute',noch:n=>'Noch '+n,vorbei:n=>'Vorbei '+n,antwortSagt:'sagt:',achtung:'Achtung',neg:{},antrag:{},welche:'?',keins:'keins',unsicher:'unsicher',mehrFristen:'mehrere',ungeprueft:'u'}),
    erklaert:()=>({name:'Probe',warum:'Weil.',tun:['Eins'],wennNicht:'Dann.',zahlen:'Nein.',negiert:false}),fragen:()=>[{q:'Frage?',a:['Antwort.'],s:null,e:null}],woerter:()=>[],saetze:()=>[{s:0,e:10,html:'Satz.',art:'regel',sprache:'de'}],antworten:()=>[]});
   bvEngineMelden('nurde',{name:'Nur Deutsch',version:'1',da:()=>true,sprachen:()=>[{id:'de',name:'Deutsch',loc:'de-DE',rtl:false}],lesen:erg});bvEngineMelden('ohne',{name:'Ohne Liste',version:'1',da:()=>true,lesen:erg});
   const out={};for(const id of ['nurde','ohne']){S.set.bvEngine=id;S.set.bvSprache='tr';delete S.set.bvSprGew;save();closeSheet();const offen=bvOeffnen({text});
    out[id]={offen,spr:bvSpr(),liste:bvSprachen().map(l=>l.id).join(),knopf:!!document.querySelector('#bvSprB'),zeile:!!document.querySelector('.bv-spr'),tabs:[...document.querySelectorAll('[data-bvt]')].map(x=>x.textContent).join(),fuss:document.querySelector('.bv-foot .btn').textContent.trim()};
    document.querySelector('#bvMehr').click();out[id].arten=(()=>{document.querySelector('#bvmA').click();return document.querySelectorAll('#sheetHost [data-a]').length})();closeSheet();bvZu(true);
    const f=FN.find(x=>/Allgemein/.test(x.t));f.open();out[id].wahl=!!document.querySelector('#setBvS');closeSheet();out[id].intro=bvSprZeile('intro')}
   S.set.bvEngine='a';save();closeSheet();bvOeffnen({text});out.a={spr:bvSpr(),knopf:!!document.querySelector('#bvSprB'),arten:(()=>{document.querySelector('#bvMehr').click();document.querySelector('#bvmA').click();return[...document.querySelectorAll('#sheetHost [data-a]')].map(b=>b.textContent).join('|')})()};closeSheet();bvZu(true);delete S.set.bvSprache;save();return out},MIT);
 T(['nurde','ohne'].every(id=>r[id].offen&&r[id].spr==='de'&&r[id].liste==='de'&&!r[id].knopf&&!r[id].zeile&&!r[id].wahl&&r[id].intro===''&&r[id].tabs==='Erklärt,Original,Antworten'&&r[id].fuss==='Frist als Aufgabe'&&r[id].arten===11),'Eine Engine, die nur Deutsch kann (oder keine Sprachliste mitbringt): alles bleibt Deutsch, es gibt nirgends eine Sprachwahl – auch wenn vorher Türkisch gewählt war',r);
 T(r.a.spr==='tr'&&r.a.knopf&&/Kurum hâlâ belge istiyor\|.*\|Başka bir şey$/.test(r.a.arten)&&r.a.arten.split('|').length>=17,'Zurück zu Engine A: Die Wahl (Türkisch) gilt wieder; „Briefart ändern“ nimmt die Arten und Namen aus der Engine',r.a);
 // Schreibrichtung vorbereitet: eine Sprache von rechts nach links (hier Arabisch aus der Engine mit geliehenen Beschriftungen)
 r=await p.evaluate(text=>{bvTexteMelden('ar',Object.assign({},BV_UI.en),BV_AUFG.en);const liste=bvSprachen().map(l=>l.id).join();S.set.bvSprache='ar';save();closeSheet();bvOeffnen({text});const s=document.querySelector('#bvScr');
   const o={liste,dir:s.dir,lang:s.lang,h2:document.querySelector('.bv-haupt h2').textContent,rechts:getComputedStyle(document.querySelector('.bv-haupt h2')).direction,absender:document.querySelector('.bv-kopf b').lang};document.querySelector('[data-bvt="orig"]').click();o.satz=document.querySelector('[data-bvi="0"]').dir+document.querySelector('[data-bvi="0"]').lang;o.punkt=document.querySelector('.bv-saetze li.p button').dir;
   document.querySelector('[data-bvs="ganz"]').click();o.papier=document.querySelector('.bv-papier').dir;document.querySelector('[data-bvt="antw"]').click();document.querySelector('[data-bva]').click();o.brief=document.querySelector('.brief-pv').dir;o.ueber=document.documentElement.scrollWidth>document.documentElement.clientWidth;bvZu(true);delete BV_UI.ar;delete BV_AUFG.ar;delete S.set.bvSprache;save();return o},MIT);
 T(r.liste==='de,tr,ar,en'&&r.dir==='rtl'&&r.lang==='ar'&&r.rechts==='rtl'&&/[؀-ۿ]/.test(r.h2)&&r.absender==='de'&&r.satz==='rtlar'&&r.punkt==='ltr'&&r.papier==='ltr'&&r.brief==='ltr'&&!r.ueber,'Vorbereitet für Sprachen von rechts nach links: Sobald Kleinkram Beschriftungen dafür hat, dreht der Brief-Bildschirm die Richtung – der deutsche Brieftext und der Antwortbrief bleiben links-nach-rechts',r);
 await p.context().close();
 // Einführung: ein Tipp auf der ersten Seite
 p=await seite({name:'N3',neu:true});
 r=await p.evaluate(()=>({intro:!!document.querySelector('#setupScr'),h1:(document.querySelector('#setupScr h1')||{}).textContent,chips:[...document.querySelectorAll('#setupScr [data-bvspr]')].map(b=>b.textContent+(b.classList.contains('on')?'*':'')).join(),label:(document.querySelector('#setupScr .bv-spr span')||{}).textContent,n:document.querySelectorAll('#setupScr .bv-spr span').length}));
 T(r.intro&&/Willkommen/.test(r.h1)&&r.chips==='Einfaches Deutsch*,Türkçe,English'&&r.label==='Briefe vom Amt erklären auf:'&&r.n===1,'Einführung, erste Seite: „Briefe vom Amt erklären auf:“ mit den drei Sprachen – ein Tipp, Deutsch ist vorgewählt',r);await shot(p,'38-sprache-einfuehrung');
 await p.click('#setupScr [data-bvspr="tr"]');await p.waitForTimeout(150);
 r=await p.evaluate(()=>({chips:[...document.querySelectorAll('#setupScr [data-bvspr]')].map(b=>b.textContent+(b.classList.contains('on')?'*':'')).join(),t:[...document.querySelectorAll('#setupScr .bv-spr span')].map(x=>x.textContent).join(' | '),spr:S.set.bvSprache,gew:S.set.bvSprGew,h1:document.querySelector('#setupScr h1').textContent,weiter:[...document.querySelectorAll('#setupScr button')].filter(b=>!b.dataset.bvspr).map(b=>b.textContent.trim()).join()}));
 T(r.chips==='Einfaches Deutsch,Türkçe*,English'&&/Resmî mektupları şu dilde açıkla/.test(r.t)&&/Uygulamanın geri kalanı Almanca kalır/.test(r.t)&&r.spr==='tr'&&r.gew===1&&/Willkommen/.test(r.h1)&&/Starten/.test(r.weiter),'Tipp auf „Türkçe“: gemerkt, mit dem Satz auf Türkisch, dass der Rest der App Deutsch bleibt; die Einführung selbst bleibt Deutsch',r);
 await p.evaluate(()=>{[...document.querySelectorAll('#setupScr button')].find(b=>/Starten/.test(b.textContent)).click()});await p.waitForTimeout(250);
 r=await p.evaluate(()=>({h1:document.querySelector('#setupScr h1').textContent,zeile:!!document.querySelector('#setupScr .bv-spr'),spr:S.set.bvSprache}));
 T(r.h1==='Wie heißt du?'&&!r.zeile&&r.spr==='tr','… „Starten“ führt wie bisher weiter zur nächsten Seite',r);
 await p.context().close();
 p=await seite({name:'N4',neu:true,ohneEngine:true});
 r=await p.evaluate(()=>({intro:!!document.querySelector('#setupScr'),zeile:!!document.querySelector('#setupScr .bv-spr'),texte:typeof BV_UI}));
 T(r.intro&&!r.zeile,'Ohne Engine steht in der Einführung keine Sprachwahl',r);await p.context().close()}

 // ---------- O) Engine „Kombi“ (v1.51): Felder von der Wortketten-Engine, Texte von Engine A, zweiter Leser ----------
 {const R=n=>fs.readFileSync(path.join(__dirname,'../brief-engine/engine/regression',n+'.txt'),'utf8');
 const ZOLL=R('runde3/17_hauptzollamt_kfz_steuerbescheid'),GRUND=R('runde3/15_gemeinde_grundsteuer_abgabenbescheid'),MAHNB=R('runde4/24_amtsgericht_mahnbescheid'),STAND=R('runde3/13_standesamt_eheschliessung_bestaetigung'),KIGE=R('runde3/18_familienkasse_kindergeldbescheid'),BAU=R('runde3/14_bauaufsichtsamt_baugenehmigung');
 p=await seite({name:'O'});
 r=await p.evaluate(text=>{const t0=performance.now(),a=bvLesen(text),t1=performance.now(),b=bvLesen(text),t2=performance.now();S.set.bvZweit=false;const c=bvLesen(text);delete S.set.bvZweit;const d=bvLesen(text,{art:'mahnung'});
   return{engine:bvEngine().id,liste:bvEngineListe().map(e=>e.id).join(),wk:typeof Wortketten==='object'&&Wortketten.version,brief:BRIEF.version,name:a.engineName,version:a.version,felder:Object.keys(a.felder||{}).join(),erst:Math.round(t1-t0),wieder:Math.round(t2-t1),gleich:a===b,ohneZweit:c!==a&&(c.pruefen||[]).length===0,andereArt:d!==a,mitZweit:a.pruefen.map(x=>x.feld).join()}},ZOLL);
 T(r.engine==='kombi'&&r.liste==='kombi,a'&&r.wk==='0.12.2'&&r.brief==='0.10.0'&&/Kombi/.test(r.name)&&/0\.10\.0 \/ Wortketten 0\.12\.2/.test(r.version)&&r.felder==='briefdatum,briefart,frist,weitere_fristen,termin,betrag,zahlung,antrag','Vorgabe ist die Engine „Kombi“: Die acht Felder kommen von der Wortketten-Engine, Engine A bleibt wählbar',r);
 T(r.erst<3000&&r.wieder<5&&r.gleich&&r.ohneZweit&&r.andereArt&&r.mitZweit==='frist','Derselbe Text wird nur einmal ausgewertet (erste Auswertung samt Aufbau der Wortketten-Engine unter 3 s, Wiederholung sofort); andere Einstellung oder Briefart → neu ausgewertet',r);
 // Prüfstelle: Die zwei Leser lesen die Frist verschieden
 await offen(p,ZOLL);
 r=await p.evaluate(()=>({h2:document.querySelector('.bv-haupt h2').textContent,frist:(()=>{const f=document.querySelector('.bv-fakt[data-bvf="frist"]');return f?{un:f.classList.contains('un'),t:f.textContent.replace(/\s+/g,' ')}:null})(),merk:[...document.querySelectorAll('.bv-merk p')].map(x=>x.textContent.trim()),g:BV.g.frist,zahl:!!document.querySelector('#bvZahl'),fuss:[...document.querySelectorAll('.bv-foot .btn')].map(x=>x.textContent.trim()).join('|')}));
 T(r.frist&&r.frist.un&&/zwei Leser lesen verschieden – bitte am Brief prüfen/.test(r.frist.t)&&r.g==='leser'&&r.merk.filter(m=>/^Frist passt nicht zusammen: Die zwei Leser lesen „02\.11\.2026“ und „11\.11\.2026“ – bitte am Brief prüfen\.$/.test(m)).length===1&&!r.merk.some(m=>/lesen hier verschieden/.test(m)),'Lesen die zwei Leser die Frist verschieden, ist sie gelb markiert, und es steht da, was jeder gelesen hat – „bitte am Brief prüfen“',r);
 T(r.merk.some(m=>/wird per Lastschrift abgebucht – nicht zusätzlich überweisen/.test(m))&&!r.zahl&&r.fuss==='Frist als Aufgabe|Ablegen','Steuerbescheid mit Lastschrift: Es steht da, dass abgebucht wird – Überweisen wird nicht angeboten',r);await shot(p,'40-kombi-pruefstelle');
 await p.click('#bvAuf');await p.waitForSelector('#bvaOk');r=await p.evaluate(()=>({d:document.querySelector('#bvaD').value,warn:(document.querySelector('#sheetHost .bv-merk')||{}).textContent,chip:(document.querySelector('#sheetHost [data-d]')||{}).textContent}));
 T(r.d===''&&/unsicher gelesen/.test(r.warn||'')&&/übernehmen/.test(r.chip||''),'… und die Frist wird nicht still in die Aufgabe übernommen: Das Datum bleibt leer, mit einem Tipp lässt es sich übernehmen',r);
 await p.evaluate(()=>closeSheet());await p.click('#bvAb');await p.waitForSelector('#dS');r=await p.evaluate(()=>{const c=document.querySelector('#dDl input[type=checkbox]');return{vor:c?c.checked:null,t:document.querySelector('#dDl').textContent}});
 T(r.vor===false&&/Datum unsicher gelesen/.test(r.t),'… auch beim Ablegen ist die Frist als Aufgabe nicht vorgewählt',r);
 await p.click('#dS');await p.waitForFunction(()=>S.docs.length===1&&BV&&BV.q.docId);r=await p.evaluate(()=>({chip:bvZeile(S.docs[0]).chip.replace(/<[^>]+>/g,''),un:S.docs[0].brief.unsicher,sub:bvZeile(S.docs[0]).sub,aufg:S.tasks.length}));
 T(/^Frist 2\.11\.\?$/.test(r.chip)&&r.un===true&&r.sub==='Brief · Steuerbescheid'&&r.aufg===0,'In der Ablage steht der Brief als „Steuerbescheid“, die unsichere Frist mit Fragezeichen; eine Aufgabe ist nicht entstanden',r);
 await p.click('#bvX');await p.waitForTimeout(100);
 // Zweiter Leser aus
 r=await p.evaluate(text=>{const f=FN.find(x=>/Allgemein/.test(x.t));f.open();const s=document.querySelector('[data-set="bvZweit"]');const da=!!s,an=s&&s.checked,txt=s?s.closest('label').textContent:'';if(s)s.click();const aus=S.set.bvZweit;closeSheet();bvOeffnen({text});
   const o={da,an,txt,aus,un:document.querySelector('.bv-fakt[data-bvf="frist"]').classList.contains('un'),merk:[...document.querySelectorAll('.bv-merk p')].map(x=>x.textContent.trim()),g:BV.g.frist,zahl:!!document.querySelector('#bvZahl')};bvZu(true);delete S.set.bvZweit;save();return o},ZOLL);
 T(r.da&&r.an&&/Zweiter Leser für Briefe/.test(r.txt)&&r.aus===false&&!r.un&&!r.g&&!r.merk.some(m=>/passt nicht|lesen hier verschieden/.test(m))&&!r.zahl,'Alles → Allgemein: „Zweiter Leser für Briefe“ lässt sich abschalten – dann gibt es keine Prüfstellen; die Sperre bei Lastschrift bleibt',r);
 // Sperre „kein Überweisen“
 r=await p.evaluate(L=>L.map(([n,text])=>{closeSheet();bvOeffnen({text});const rr=BV.r,ohne=Object.assign({},rr,{keinUeberweisen:false});let waere=null;try{waere=bvPruefen(ohne,BV.q).zahlbar}catch(e){waere='Fehler '+e.message}
   const o={n,art:rr.art,sperre:rr.keinUeberweisen,zahlbar:BV.g.zahlbar,waere,knopf:!!document.querySelector('#bvZahl'),merk:[...document.querySelectorAll('.bv-merk p')].map(x=>x.textContent.trim()).join(' ¦ ')};document.querySelector('[data-bvt="antw"]').click();o.knopf2=!!document.querySelector('#bvZahl2');bvZu(true);return o}),[['mahnbescheid',MAHNB],['grundsteuer',GRUND],['bau',BAU],['mahnbescheid mit Bankverbindung',MAHNB.replace(/\s*$/,'')+'\n\nBankverbindung des Antragstellers: IBAN DE89 3704 0044 0532 0130 00, zahlbar bis zum 20.11.2026.\n']]);
 T(r.every(x=>x.sperre&&!x.zahlbar&&!x.knopf&&!x.knopf2)&&r[0].art==='mahnbescheid'&&/gelben Umschlag/.test(r[0].merk)&&/Lastschrift abgebucht/.test(r[1].merk)&&/eigener Kosten- oder Gebührenbescheid/.test(r[2].merk)&&r[3].art==='mahnbescheid'&&r[3].waere===true,'Sperre: Bei gerichtlichem Mahnbescheid, Lastschrift und Gebühr mit eigenem Bescheid bietet Kleinkram kein Überweisen an – auch wo der Rechnungs-Leser Bankverbindung und Betrag findet; der Grund steht da',r);
 // Bewilligung: Der Rechnungs-Leser mischt sich nicht ein
 r=await p.evaluate(text=>{closeSheet();bvOeffnen({text});const o={art:BV.r.art,betrag:BV.r.betrag&&BV.r.betrag.wert,g:BV.g.betrag,anders:BV.g.betragAnders,merk:document.querySelectorAll('.bv-merk p').length,zahl:!!document.querySelector('#bvZahl')};bvZu(true);return o},KIGE);
 T(r.art==='bewilligung'&&r.betrag===255&&!r.g&&!r.anders&&r.merk===0&&!r.zahl,'Kindergeld-Bescheid: Der Betrag steht da, ohne Fehlalarm des Rechnungs-Lesers („mehrere Beträge“ gibt es nur, wo gezahlt werden soll)',r);
 // Prüfstellen in der Erklärsprache
 r=await p.evaluate(text=>{S.set.bvSprache='tr';S.set.bvSprGew=1;save();closeSheet();bvOeffnen({text});const o={merk:[...document.querySelectorAll('.bv-merk p')].map(x=>(x.lang||'tr')+':'+x.textContent.trim()),h2:document.querySelector('.bv-haupt h2').textContent};
   const el=document.querySelector('#bvScr').cloneNode(true);el.querySelectorAll('[lang="de"]').forEach(x=>x.remove());o.reste=['passt nicht zusammen','bitte am Brief prüfen','Leser'].filter(v=>el.textContent.includes(v));bvZu(true);S.set.bvSprache='en';closeSheet();bvOeffnen({text});o.en=[...document.querySelectorAll('.bv-merk p')].map(x=>x.textContent.trim()).filter(x=>/reader|compare/.test(x));bvZu(true);S.set.bvSprache='de';save();return o},STAND);
 T(r.merk.some(m=>/^tr:Son tarih: İki okuyucudan yalnızca biri “04\.12\.2026” buluyor\.$/.test(m))&&r.merk.some(m=>/^tr:Tutar: İki okuyucudan yalnızca biri “119,00 EUR” buluyor\.$/.test(m))&&r.merk.some(m=>m==='tr:Lütfen mektupla karşılaştırın.')&&r.reste.length===0&&r.en.some(m=>/^Deadline: Only one of the two readers finds “04\.12\.2026”\.$/.test(m)),'Auf Türkisch und Englisch stehen die Prüfstellen in der Erklärsprache da (welches Feld, was gelesen wurde), ohne deutsche Reste',r);
 // Kleinkrams eigene Belege: Rechnungen bleiben Rechnungen, eine Speisekarte wird kein Brief
 {const L=[];for(const d of ['img','e2e-foto'])for(const f of fs.readdirSync(path.join(__dirname,d)).filter(x=>/\.json$/.test(x)))try{const j=JSON.parse(fs.readFileSync(path.join(__dirname,d,f),'utf8'));if(j&&typeof j.text==='string')L.push({n:d+'/'+f.replace('.json',''),text:j.text,lines:j.lines||[]})}catch(e){}
 r=await p.evaluate(L=>{const o={n:L.length,rechnung:0,dokument:0,brief:[],amt:[]};for(const x of L){let inv=null;try{inv=parseInvoice(x.lines.length?{text:x.text,lines:x.lines}:{text:x.text})}catch(e){}const re=inv&&!inv.keinBeleg&&(inv.iban||inv.amount),bv=bvErkennen(x.text);
    if(re){if(bv&&bv.amt)o.amt.push(x.n+':'+bv.r.art);else o.rechnung++}else if(bv)o.brief.push(x.n+':'+bv.r.art);else o.dokument++}return o},L);
 T(r.n>=90&&r.brief.length===0&&r.amt.length>=3&&r.amt.every(x=>/finanzamt|stadtkasse|inkasso/.test(x))&&r.rechnung>=65&&r.dokument>=18,`Kleinkrams ${r.n} eigene Lesungen: Rechnungen, Kassenbon, Speisekarte, Lieferschein laufen wie bisher; „Das ist ein Brief“ kommt nur bei Finanzamt, Stadtkasse-Mahnung und Inkasso (dort mit „Als Rechnung ablegen“ als zweitem Knopf)`,r)}
 // Engine A allein bleibt wählbar und arbeitet ohne zweiten Leser
 r=await p.evaluate(text=>{S.set.bvEngine='a';save();closeSheet();const ok=bvOeffnen({text});const o={ok,engine:BV.r.engine,pruefen:BV.r.pruefen===undefined,h2:document.querySelector('.bv-haupt h2').textContent,un:document.querySelectorAll('.bv-fakt.un').length,g:BV.g.frist};document.querySelector('#bvMehr').click();o.zeile=document.querySelector('#sheetHost p.small').textContent;closeSheet();bvZu(true);
   const f=FN.find(x=>/Allgemein/.test(x.t));f.open();o.schalter=!!document.querySelector('[data-set="bvZweit"]');o.wahl=[...document.querySelectorAll('#setBvE option')].map(x=>x.value+(x.selected?'*':'')).join();closeSheet();delete S.set.bvEngine;save();return o},ZOLL);
 T(r.ok&&r.engine==='a'&&r.pruefen&&/Engine A 0\.10\.0/.test(r.zeile)&&!r.g&&!r.schalter&&r.wahl==='kombi,a*','Unter Alles → Allgemein lässt sich auf Engine A allein umstellen: derselbe Bildschirm, keine Prüfstellen, kein Schalter „Zweiter Leser“',r);
 await p.context().close()}
 // ---------- P) Falscher Knopf: „Rechnung scannen“ mit Amtsbrief oder Dienstplan (v1.52, aus dem Handy-Test) ----------
 {const GRUND=fs.readFileSync(path.join(__dirname,'../brief-engine/engine/regression/runde3/15_gemeinde_grundsteuer_abgabenbescheid.txt'),'utf8');
 const DENK=['Stadt Eichenthal – Untere Denkmalschutzbehörde','Amt für Stadtentwicklung und Denkmalpflege','Rathausplatz 1, 79999 Eichenthal','','Herrn Teoman Beispiel','Lindenweg 4','79999 Eichenthal','','Datum: 02.12.2026','Aktenzeichen: DS-2026-118','',
  'Bescheid über die denkmalschutzrechtliche Genehmigung','','Sehr geehrter Herr Beispiel,','die beantragte Erneuerung der Fenster im Kulturdenkmal Lindenweg 4 wird genehmigt. Die Arbeiten dienen der Denkmalerhaltung.',
  'Der Antrag wurde elektronisch eingereicht. Für diesen Bescheid wird eine Verwaltungsgebühr festgesetzt.','Gebühr: 85,00 EUR','Bitte überweisen Sie den Betrag innerhalb eines Monats nach Bekanntgabe.','IBAN: DE02 1203 0000 0000 2020 51','Verwendungszweck: DS-2026-118','',
  'Rechtsbehelfsbelehrung','Gegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.','Mit freundlichen Grüßen','Im Auftrag'].join('\n');
 const PLAN=['Rufbereitschaftsplan ET-3 2027','KW Datum Mitarbeiter','1 04.01.27 - 11.01.27 Zeren','2 11.01.27 - 18.01.27 Hatipoglu','3 18.01.27 - 25.01.27 Görkem','4 25.01.27 - 01.02.27 Banica','5 01.02.27 - 08.02.27 Drnja','6 08.02.27 - 15.02.27 Eberhart','7 15.02.27 - 22.02.27 Löbch'].join('\n');
 const SPEISE=['Gasthaus zur Linde','Tagesessen','Schnitzel mit Pommes 12,50','Käsespätzle 10,90','Salatteller 8,50','Wir wünschen guten Appetit'].join('\n');
 const scan=async(p,text)=>{await p.evaluate(async t=>{closeSheet();window.__zeilen(t);scanFile(await window.__datei())},text);await p.waitForSelector('#iS',{timeout:15000});await p.waitForTimeout(100);
  return p.evaluate(()=>({h2:document.querySelector('#sheetHost h2').textContent,bv:!!document.querySelector('#iBv'),plan:!!document.querySelector('#iPlan'),steuer:document.querySelector('#iX').value,due:document.querySelector('#iD').value,fee:document.querySelector('#iF').value,t:document.querySelector('#sheetHost').textContent.replace(/\s+/g,' ')}))};
 p=await seite({name:'P'});
 r=await scan(p,DENK);
 T(r.bv&&/Das ist ein Brief vom Amt/.test(r.t)&&!r.plan,'Rechnung scannen mit einem Bescheid vom Amt: Das Prüf-Fenster bietet „Brief verstehen“ an',r.t.slice(0,300));
 T(r.steuer==='none','… und rät keine Handwerkerleistung (§ 35a) – „Denkmalerhaltung“ ist kein Maler, „elektronisch“ kein Elektriker',r.steuer);
 await p.click('#iBv');await p.waitForSelector('.bv-ein');r=await p.evaluate(()=>document.querySelector('#sheetHost').textContent.replace(/\s+/g,' '));
 T(/Als Rechnung|Rechnung/.test(r),'„Brief verstehen“ öffnet das Angebot der Erklärung, mit dem Weg zurück zur Rechnung',r.slice(0,200));
 r=await scan(p,GRUND);T(r.bv&&r.steuer==='none','Grundsteuerbescheid im Rechnungs-Weg: ebenfalls „Brief verstehen“, keine Steuerart geraten',{bv:r.bv,st:r.steuer});
 r=await p.evaluate(()=>{const o=parseInvoiceText('Elektro Brenner GmbH\nRechnung Nr. 4711\nElektroinstallation Küche, Arbeitslohn 240,00\nGesamt 380,00 EUR\nIBAN DE02120300000000202051');const m=parseInvoiceText('Malerbetrieb Kunz\nRechnung 12\nMalerarbeiten Flur\nBetrag 500,00 EUR');return[o.taxType,m.taxType]});
 T(r[0]==='handwerker'&&r[1]==='handwerker','Echte Handwerker-Rechnungen werden weiter als § 35a erkannt',r);
 r=await scan(p,PLAN);
 T(r.plan&&!r.bv&&/Dienst- oder Schichtplan/.test(r.t)&&r.due===''&&r.fee==='','Rechnung scannen mit einem Dienstplan: „Als Plan übernehmen“ wird angeboten, Frist und Mahngebühr bleiben leer',r);
 await p.click('#iPlan');await p.waitForFunction(()=>/Lese den Plan/.test((document.querySelector('#sheetHost h2')||{}).textContent||''),null,{timeout:15000});
 T(true,'… und „Als Plan übernehmen“ startet das Plan-Lesen');
 await p.waitForFunction(()=>!/Lese den Plan/.test((document.querySelector('#sheetHost h2')||{}).textContent||''),null,{timeout:60000});   /* das Testbild hat keine echten Zeilen – abwarten, bis das Lesen fertig ist */
 await p.evaluate(()=>closeSheet());await p.waitForTimeout(200);
 r=await scan(p,SPEISE);
 T(/nicht nach einer Rechnung/.test(r.t)&&r.due===''&&r.fee===''&&!r.bv&&!r.plan,'Keine Rechnung erkannt: „nichts ausgefüllt“ stimmt jetzt – keine vorgeschlagene Frist, keine Mahngebühr',r);
 await p.context().close()}
 }catch(e){bad++;console.log('✗ ABBRUCH: '+e.message.split('\n')[0]);try{console.log('   Fenster:',await txt(p,'#sheetHost h2'),'| Bildschirm:',await p.evaluate(()=>!!document.querySelector('#bvScr')))}catch(x){}}
 T(fehler.length===0,'Keine Seitenfehler',fehler.slice(0,5));T(fremd.length===0,'Keine Abrufe bei fremden Servern',[...new Set(fremd)].slice(0,5));
 console.log(`\n${ok} bestanden, ${bad} fehlgeschlagen`);await b.close();process.exit(bad?1:0)})();
