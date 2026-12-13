/* Gegenprobe für den Papier-Stapel an der fertigen Web-App (Vorgabe: die echte bei Cloudflare), mit Kleinkrams eigener Texterkennung:
   neuer Nutzer → „Jeden Tag ein bisschen“ → „Ein ganzer Stapel Papier“ → zwei Fotos → Blatt für Blatt lesen
   (bei der Ecken-Frage werden die vier Griffe mit der Maus auf die wahren Ecken gezogen, wie mit dem Finger) → ablegen → Vorschlag → Vertrag vorgemerkt.
   Kein Ersatz für stapel.js (dort wird jeder Zweig geprüft) – das hier zeigt nur, dass die ausgelieferte Fassung als Ganzes läuft.
   Aufruf: node live-stapel.js [Adresse]     z. B. node live-stapel.js http://localhost:8123
   Die Testfotos sind kleiner als 2600 px, liegen im Stapel also in Originalgröße – deshalb gelten die Ecken aus ecken*.json unverändert. */
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const B=(process.argv[2]||'https://kleinkram.verdrahtet-feedback.workers.dev').replace(/\/$/,''),HOST=new URL(B).host;
const FOTO=n=>path.join(__dirname,'foto',n+'.jpg');
const ECKEN=Object.assign({},...['ecken.json','ecken5.json'].map(f=>JSON.parse(fs.readFileSync(path.join(__dirname,f),'utf8'))));
let ok=0,bad=0;const T=(c,m,x)=>{if(c){ok++;console.log('✓ '+m)}else{bad++;console.log('✗ '+m+(x!==undefined?' → '+JSON.stringify(x).slice(0,700):''))}};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block',timezoneId:'Europe/Berlin'});const p=await ctx.newPage();
 const errs=[],fremd=[],fehl=[];p.on('pageerror',e=>errs.push(e.message));
 p.on('request',r=>{const u=new URL(r.url());if(u.protocol.startsWith('http')&&u.host!==HOST)fremd.push(u.host)});
 p.on('response',r=>{if(r.status()>=400)fehl.push(r.status()+' '+r.url().replace(B,''))});
 /* Ecken-Frage: Vorschlag ablesen, dann jeden Griff auf die nächste wahre Ecke ziehen */
 const ecken=async(name,W0)=>{const g=await p.evaluate(()=>{const a=document.querySelector('.crop-area'),cv=a.querySelector('canvas'),r=a.getBoundingClientRect();
   return{ox:parseFloat(cv.style.left),oy:parseFloat(cv.style.top),w:parseFloat(cv.style.width),tip:document.querySelector('.crop-tip').textContent,hs:[...a.querySelectorAll('i')].map(n=>{const q=n.getBoundingClientRect();return{l:parseFloat(n.style.left),t:parseFloat(n.style.top),cx:q.left+q.width/2,cy:q.top+q.height/2}})}});
  const sc=g.w/W0,vorschlag=g.hs.map(h=>[Math.round((h.l-g.ox)/sc),Math.round((h.t-g.oy)/sc)]),frei=g.hs.map((h,i)=>i),paare=[];
  for(const z of ECKEN[name]){let best=-1,bd=1e18;for(const i of frei){const dx=vorschlag[i][0]-z[0],dy=vorschlag[i][1]-z[1],d=dx*dx+dy*dy;if(d<bd){bd=d;best=i}}frei.splice(frei.indexOf(best),1);paare.push([best,z,Math.round(Math.sqrt(bd))])}
  for(const [i,z] of paare){const h=g.hs[i],ex=h.cx+(g.ox+z[0]*sc-h.l),ey=h.cy+(g.oy+z[1]*sc-h.t);await p.mouse.move(h.cx,h.cy);await p.mouse.down();await p.mouse.move((h.cx+ex)/2,(h.cy+ey)/2,{steps:4});await p.mouse.move(ex,ey,{steps:4});await p.mouse.up()}
  const nach=await p.evaluate(()=>[...document.querySelectorAll('.crop-area i')].map(n=>[parseFloat(n.style.left),parseFloat(n.style.top)]));
  return{hinweis:g.tip,vorschlag,abstandVorher:paare.map(x=>x[2]),gezogenAuf:nach.map(q=>[Math.round((q[0]-g.ox)/sc),Math.round((q[1]-g.oy)/sc)])}};
 const lesen=async name=>{const t0=Date.now();if(!await p.$('#stNext'))await p.evaluate(()=>stapelSheet());
  const W0=await p.evaluate(async()=>{const src=await IDB.get('st-'+S.stapel[0].id);return await new Promise(z=>{const i=new Image();i.onload=()=>z(i.naturalWidth);i.src=src})});
  await p.click('#stNext');await p.waitForSelector('#sbLesen');const kopf=await p.evaluate(()=>document.querySelector('#sheetHost .date-line').textContent);await p.click('#sbLesen');
  await p.waitForFunction(()=>!!document.querySelector('#iS')||!!document.querySelector('#dS')||!!document.querySelector('#crO'),null,{timeout:180000});let e=null;
  if(await p.$('#crO')){e=await ecken(name,W0);await p.click('#crO');await p.waitForFunction(()=>!!document.querySelector('#iS')||!!document.querySelector('#dS'),null,{timeout:180000})}
  await p.waitForTimeout(350);const r=await p.evaluate(()=>{const v=s=>{const e=document.querySelector(s);return e?e.value:null};return{h:document.querySelector('#sheetHost h2').textContent,payee:v('#iP'),betrag:v('#iA'),iban:v('#iI'),titel:v('#dT')}});
  return Object.assign({blatt:kopf,sek:Math.round((Date.now()-t0)/1000),breite:W0,ecken:e},r)};
 let r;
 await p.goto(B+'/',{waitUntil:'load',timeout:60000});await p.waitForTimeout(1500);
 r=await p.evaluate(()=>({intro:!!document.querySelector('#setupScr'),module:document.querySelectorAll('script[src^="js/"]').length,stapel:typeof stapelSheet,neu:typeof NEU!=='undefined'&&NEU.map(x=>x.id).join()}));
 T(r.intro&&r.module>=34&&r.stapel==='function'&&/stapel/.test(r.neu),'Frischer Start: Einführung erscheint, alle Module sind geladen, der Papier-Stapel ist da',r);
 await p.click('#suF');await p.click('#suF');await p.click('[data-pfad="sanft"]');await p.click('#suF');
 r=await p.evaluate(()=>[...document.querySelectorAll('[data-eine]')].map(b=>b.dataset.eine).join());T(/stapel/.test(r),'Langsames Tempo: „Ein ganzer Stapel Papier“ steht zur Wahl',r);
 await p.click('[data-eine="stapel"]');await p.click('#suF');await p.click('#suF');await p.waitForTimeout(900);
 r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2')&&document.querySelector('#sheetHost h2').textContent,schritte:document.querySelectorAll('#sheetHost .ein-s li').length,knopf:document.querySelector('#einLos')&&document.querySelector('#einLos').textContent.trim(),start:S.start.pages[0].items.map(i=>i.id).join(),tempo:S.set.tempo}));
 T(r.h==='Papier-Stapel'&&r.schritte===3&&r.knopf==='Stapel öffnen'&&r.tempo==='sanft'&&/eingang/.test(r.start)&&/stapel/.test(r.start),'Nach der Einführung: Erklärung in drei Schritten, Stapel liegt auf der Startseite',r);
 await p.click('#einLos');await p.waitForTimeout(300);
 await p.setInputFiles('#stFotoG',[FOTO('r5-telekom'),FOTO('zwei-banken')]);await p.waitForFunction(()=>(S.stapel||[]).length>=2,null,{timeout:30000});await p.waitForTimeout(400);
 r=await p.evaluate(()=>({n:S.stapel.length,kacheln:document.querySelectorAll('.st-blatt').length,kopf:document.querySelector('.st-kopf b')&&document.querySelector('.st-kopf b').textContent,docs:S.docs.length,tasks:S.tasks.length}));
 T(r.n===2&&r.kacheln===2&&r.kopf==='2 Blätter warten'&&r.docs===0&&r.tasks===0,'Zwei Fotos: zwei Blätter im Stapel, sonst ist nichts angelegt',r);
 // Blatt 1: Foto auf dem Tisch – Ecken-Frage, dann Rechnung mit Lastschrift
 r=await lesen('r5-telekom');console.log('  Blatt 1:',JSON.stringify(r));
 T(!!r.ecken&&/nicht sicher erkannt/.test(r.ecken.hinweis),'Tischfoto: Kleinkram fragt nach den Ecken, statt zu raten');
 T(r.h==='Rechnung prüfen'&&/netzeins deutschland gmbh/i.test(r.payee||'')&&r.betrag==='44.95','… mit gezogenen Ecken liest die eigene Texterkennung Empfänger und Betrag',r);
 await p.click('#iS');await p.waitForTimeout(1500);
 r=await p.evaluate(()=>({stapel:S.stapel.length,docs:S.docs.map(d=>d.kind+'|'+d.hasImg).join(),zahl:S.tasks.filter(t=>t.docId).length,tag:S.stapelTag&&S.stapelTag.n,h:document.querySelector('#sheetHost h2')&&document.querySelector('#sheetHost h2').textContent,art:document.querySelector('#vtT')&&document.querySelector('#vtT').value}));
 T(r.stapel===1&&r.docs==='rechnung|true'&&r.zahl===0&&r.tag===1,'Abgelegt: Rechnung mit Foto in der Ablage, ein Blatt weniger, keine Zahl-Aufgabe (Lastschrift)',r);
 T(r.h==='Kommt das regelmäßig?'&&r.art==='handy','Vorschlag danach: „Kommt das regelmäßig?“, Art „Handy“ vorgewählt',r);
 await p.click('#vtJa');await p.waitForTimeout(600);
 r=await p.evaluate(()=>({c:S.contracts.map(c=>[c.name,c.typ,c.betrag,!!c.offen,c.beginn||''].join('|')).join(' ; '),frist:S.tasks.filter(t=>t.cid).length,h:document.querySelector('#sheetHost h2')&&document.querySelector('#sheetHost h2').textContent}));
 T(r.c==='Handy|handy|44.95|true|'&&r.frist===0&&r.h==='Papier-Stapel','„Als Vertrag merken“: Vertrag vorgemerkt, Beginn offen, keine erfundene Kündigungsfrist – zurück zum Stapel',r);
 // Blatt 2: gerades Foto, Rechnung zum Überweisen
 r=await lesen('zwei-banken');console.log('  Blatt 2:',JSON.stringify(r));
 T(r.h==='Rechnung prüfen'&&r.payee==='Elektro Brenner GmbH'&&r.betrag==='487.9'&&(r.iban||'').replace(/\s/g,'')==='DE89370400440532013000','Zweites Blatt: Empfänger, Betrag und die richtige der zwei IBAN',r);
 await p.click('#iS');await p.waitForTimeout(1500);
 r=await p.evaluate(()=>({stapel:S.stapel.length,docs:S.docs.length,zahl:S.tasks.filter(t=>t.docId).map(t=>t.title).join(),tag:S.stapelTag&&S.stapelTag.n,vt:!!document.querySelector('#vtJa')}));
 T(r.stapel===0&&r.docs===2&&r.zahl==='Elektro Brenner GmbH bezahlen'&&r.tag===2&&!r.vt,'Abgelegt: Stapel leer, Zahl-Aufgabe angelegt, kein Vertrags-Vorschlag bei der Handwerker-Rechnung',r);
 await p.evaluate(()=>{closeSheet();go('heute')});await p.waitForTimeout(400);
 r=await p.evaluate(()=>({nav:[...document.querySelectorAll('#nav button,#nav label')].map(e=>e.textContent.trim()).join(),foto:!!document.querySelector('.es-r[data-k="foto"].ok')}));
 T(/Start,Aufgaben,Alles/.test(r.nav)&&!/Kalender|Ablage/.test(r.nav)&&r.foto,'Startseite: kurze Leiste, „Erste Schritte“ hat das Foto abgehakt',r);
 T(!errs.length,'Keine Seitenfehler',errs);T(!fremd.length,'Keine Abrufe bei fremden Servern',[...new Set(fremd)]);T(!fehl.length,'Kein Abruf fehlgeschlagen',fehl.slice(0,8));
 console.log(`\n${B}: ${ok} in Ordnung, ${bad} Fehler`);await b.close();process.exit(bad?1:0)})().catch(e=>{console.log('ABBRUCH',e.message);process.exit(1)});
