/* Gegenprobe für „Brief verstehen“ an der fertigen Web-App (Vorgabe: die echte bei Cloudflare), mit Kleinkrams eigener Texterkennung:
   Ein Beispielbrief wird als „Handyfoto“ gezeichnet (weißes Blatt, leicht schräg, auf einem Tisch), über Plus → Galerie fotografiert,
   wirklich gelesen und ausgewertet: Einstieg → Brief-Bildschirm → Frist → Aufgabe als Entwurf → Ablegen → Ablage.
   Danach die Erklärsprache im offenen Brief wechseln (Türkisch, Englisch, zurück) und derselbe Brief über die Kachel in „Alles“
   als neuer Nutzer (mit der Erklärung beim ersten Öffnen).
   Kein Ersatz für brief.js (dort wird jeder Zweig geprüft) – das hier zeigt, dass die ausgelieferte Fassung als Ganzes läuft.
   Aufruf: node live-brief.js [Adresse]     z. B. node live-brief.js http://localhost:8123 */
const {chromium}=require('playwright');
const B=(process.argv[2]||'https://kleinkram.verdrahtet-feedback.workers.dev').replace(/\/$/,''),HOST=new URL(B).host;
let ok=0,bad=0;const T=(c,m,x)=>{if(c){ok++;console.log('✓ '+m)}else{bad++;console.log('✗ '+m+(x!==undefined?' → '+JSON.stringify(x).slice(0,700):''))}};
(async()=>{const b=await chromium.launch();const errs=[],fremd=[],fehl=[];
 const seite=async()=>{const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block',timezoneId:'Europe/Berlin',locale:'de-DE'});const p=await ctx.newPage();
  p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>{const u=new URL(r.url());if(u.protocol.startsWith('http')&&u.host!==HOST)fremd.push(u.host)});p.on('response',r=>{if(r.status()>=400)fehl.push(r.status()+' '+r.url().replace(B,''))});
  await p.goto(B+'/',{waitUntil:'load',timeout:60000});await p.waitForTimeout(1500);return p};
 /* Brief als Foto zeichnen: Text des Beispielbriefs „Mitwirkung“ aus der Engine, Daten bezogen auf heute */
 const foto=async p=>Buffer.from(await p.evaluate(()=>{const text=BRIEF.beispielBriefe((()=>{const d=new Date();d.setHours(0,0,0,0);return d})())[0].text;
   const c=document.createElement('canvas');c.width=1500;c.height=2000;const x=c.getContext('2d');x.fillStyle='#7d6650';x.fillRect(0,0,1500,2000);
   x.translate(750,1000);x.rotate(1.4*Math.PI/180);x.translate(-750,-1000);x.shadowColor='rgba(0,0,0,.35)';x.shadowBlur=30;x.fillStyle='#fdfdfb';x.fillRect(110,90,1280,1810);x.shadowBlur=0;
   x.fillStyle='#161616';x.font='29px Arial, Helvetica, sans-serif';let y=190;const maxW=1090;
   for(const zeile of text.split('\n')){if(!zeile.trim()){y+=24;continue}let akt='';for(const w of zeile.split(' ')){const t=akt?akt+' '+w:w;if(x.measureText(t).width>maxW&&akt){x.fillText(akt,200,y);y+=40;akt=w}else akt=t}x.fillText(akt,200,y);y+=40}
   return c.toDataURL('image/jpeg',.9).split(',')[1]}),'base64');
 const warteLesen=async p=>{await p.waitForFunction(()=>{const h=document.querySelector('#sheetHost h2');return !!document.querySelector('#bvScr')||!!document.querySelector('#crO')||(h&&!/Schaue mir das Foto an|Lese den Brief/.test(h.textContent))},null,{timeout:180000});
  if(await p.$('#crO')){await p.click('#crF');await p.click('#crO');await p.waitForFunction(()=>{const h=document.querySelector('#sheetHost h2');return !!document.querySelector('#bvScr')||(h&&!/Schaue mir das Foto an|Lese den Brief/.test(h.textContent))},null,{timeout:180000});return true}return false};
 try{
 // ---------- bisheriger Nutzer: Plus → Foto ----------
 let p=await seite();
 await p.evaluate(()=>{const s=document.getElementById('setupScr');s&&s.remove();if(typeof INTRO!=='undefined')INTRO=null;S.intro={alt:true};S.set.setupDone=true;S.set.neu=NEU.map(x=>x.id);save();render()});
 let r=await p.evaluate(()=>({module:document.querySelectorAll('script[src^="js/"]').length,engine:typeof BRIEF==='object'&&BRIEF.version,da:typeof bvDa==='function'&&bvDa(),kachel:!!FNI.verstehen,sprachen:typeof bvSprachen==='function'&&bvSprachen().map(l=>l.id).join(),engines:typeof bvEngineListe==='function'&&bvEngineListe().map(e=>e.id).join(),wk:typeof Wortketten==='object'&&Wortketten.version}));
 T(r.module===41&&!!r.engine&&r.da&&r.kachel&&r.sprachen==='de,tr,en'&&r.engines==='kombi,a'&&!!r.wk,'Ausgeliefert: 41 Module, Engines „kombi“ (Vorgabe, mit der Wortketten-Engine) und „a“, „Brief verstehen“ steht in „Alles“, Erklärsprachen Deutsch, Türkisch, Englisch',r);
 const bild=await foto(p);
 await p.evaluate(()=>quickSheet());await p.waitForSelector('#spGal',{state:'attached'});const t0=Date.now();await p.setInputFiles('#spGal',{name:'brief.jpg',mimeType:'image/jpeg',buffer:bild});
 const ecken=await warteLesen(p);
 r=await p.evaluate(()=>({h:(document.querySelector('#sheetHost h2')||{}).textContent,n:(document.querySelector('.bv-ein-n')||{}).textContent,z:(document.querySelector('.bv-ein .small')||{}).textContent,chips:document.querySelectorAll('#sheetHost [data-bvspr]').length}));
 console.log(`  gelesen in ${Math.round((Date.now()-t0)/1000)} s${ecken?' (Ecken-Frage: ganzes Bild übernommen)':''}`);
 T(r.h==='Das ist ein Brief'&&r.n==='Das Amt braucht noch Unterlagen'&&/Jobcenter Musterstadt/.test(r.z||'')&&/Frist: /.test(r.z||'')&&r.chips===3,'Plus → Foto eines Briefs, mit der eigenen Texterkennung gelesen: „Das ist ein Brief – jetzt verstehen?“ – beim ersten Brief mit der Sprachwahl',r);
 await p.click('#bvJa');await p.waitForSelector('#bvScr');
 r=await p.evaluate(()=>{const q=BV.r,soll=iso(BRIEF.plusTage((()=>{const d=new Date();d.setHours(0,0,0,0);return d})(),15));return{art:q.art,absender:q.absender,frist:q.frist&&q.frist.d,soll,unsicher:BV.g.frist,zeilen:BV.q.ocr&&BV.q.ocr.lines.length,conf:BV.q.ocr?Math.round(BV.q.ocr.lines.reduce((a,z)=>a+(z.conf||0),0)/BV.q.ocr.lines.length):null,unterlagen:q.unterlagen.length,fakt:document.querySelector('.bv-fakt').textContent.replace(/\s+/g,' '),haken:document.querySelectorAll('[data-bvh]').length,foto:!!BV.q.img}});
 T(r.art==='mitwirkung'&&r.absender==='Jobcenter Musterstadt'&&r.frist===r.soll&&!r.unsicher&&r.unterlagen===3&&r.haken===5&&r.foto,'Brief-Bildschirm: Art, Absender, Frist und die drei Unterlagen stimmen; die Frist gilt als sicher gelesen',r);
 await p.click('[data-bvt="orig"]');r=await p.evaluate(()=>({n:document.querySelectorAll('.bv-saetze li').length,rest:/[{}⟦⟧⟪⟫]/.test(document.querySelector('.bv-saetze').textContent)}));T(r.n>=9&&!r.rest,'Original: Satz für Satz, ohne Platzhalter-Reste',r);
 await p.click('[data-bvt="antw"]');T((await p.$$('[data-bva]')).length===2,'Antworten: zwei fertige Antwortbriefe');
 await p.click('[data-bvt="erkl"]');await p.click('#bvAuf');await p.waitForSelector('#bvaOk');r=await p.evaluate(()=>({d:document.querySelector('#bvaD').value,soll:BV.r.frist.d,tasks:S.tasks.length}));
 T(r.d===r.soll&&r.tasks===0,'„Frist als Aufgabe“: Entwurf mit dem Datum aus dem Brief, noch nichts angelegt',r);
 await p.click('#bvaOk');await p.waitForTimeout(300);await p.click('#bvAb');await p.waitForSelector('#dS');await p.click('#dS');await p.waitForTimeout(1500);
 r=await p.evaluate(async()=>{const d=S.docs[0];return{docs:S.docs.length,brief:d&&d.brief&&d.brief.art,frist:d&&d.brief&&d.brief.frist===S.tasks[0].due,bild:d&&d.hasImg&&/^data:image/.test(await IDB.get(d.id)||''),tasks:S.tasks.length,ref:S.tasks[0].docRef===d.id,offen:!!document.querySelector('#bvScr')}});
 T(r.docs===1&&r.brief==='mitwirkung'&&r.frist&&r.bild&&r.tasks===1&&r.ref&&r.offen,'Abgelegt: Dokument mit Foto, Briefart und Frist; genau eine Aufgabe, die daran hängt',r);
 // Erklärsprache oben im Brief wechseln: Türkisch (braucht die Schriften für ğ, ş, İ), dann Englisch, dann zurück
 await p.click('#bvSprB');await p.click('#sheetHost [data-bvspr="tr"]');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(600);
 r=await p.evaluate(()=>({tabs:[...document.querySelectorAll('[data-bvt]')].map(x=>x.textContent).join(),h2:document.querySelector('.bv-haupt h2').textContent,fakt:document.querySelector('.bv-fakt span').textContent,fuss:[...document.querySelectorAll('.bv-foot .btn')].map(x=>x.textContent.trim()).join('|'),lang:document.querySelector('#bvScr').lang,ext:[...document.fonts].filter(f=>/U\+0?100\b/i.test(f.unicodeRange)&&f.status==='loaded').length,aufgabe:S.tasks[0].title}));
 T(r.tabs==='Açıklama,Asıl metin,Cevap'&&r.h2==='Kurum hâlâ belge istiyor'&&r.fakt==='Son tarih'&&r.fuss==='Görevi göster|Tamamlandı olarak işaretle'&&r.lang==='tr'&&r.ext>=1,'Sprache oben im Brief auf Türkisch gestellt: Bildschirm türkisch, die Schriften für ğ, ş, İ sind von Kleinkram geladen',r);
 await p.click('#bvSprB');await p.click('#sheetHost [data-bvspr="en"]');r=await p.evaluate(()=>({tabs:[...document.querySelectorAll('[data-bvt]')].map(x=>x.textContent).join(),h2:document.querySelector('.bv-haupt h2').textContent}));
 T(r.tabs==='Explained,Original,Reply'&&r.h2==='The office still needs documents','… und auf Englisch',r);
 await p.click('#bvSprB');await p.click('#sheetHost [data-bvspr="de"]');T(await p.evaluate(()=>document.querySelector('[data-bvt]').textContent==='Erklärt'&&S.set.bvSprache==='de'),'… und zurück auf Einfaches Deutsch');
 await p.click('#bvX');await p.evaluate(()=>{UI.abl='belege';UI.docFilter='alle';UI.year=S.docs[0].year;go('ablage')});
 r=await p.evaluate(()=>{const li=document.querySelector('.li[data-act="doc"]');return li&&li.textContent.replace(/\s+/g,' ').trim()});T(/Brief · Unterlagen nachreichen/.test(r||'')&&/Frist \d+\.\d+\./.test(r||''),'In der Ablage steht der Brief mit Art und Frist',r);
 await p.context().close();
 // ---------- neuer Nutzer: Kachel in „Alles“ ----------
 p=await seite();
 r=await p.evaluate(()=>[...document.querySelectorAll('#setupScr [data-bvspr]')].map(b=>b.textContent+(b.classList.contains('on')?'*':'')).join());T(r==='Einfaches Deutsch*,Türkçe,English','Neuer Nutzer: Auf der ersten Seite der Einführung steht die Sprachwahl für Brief-Erklärungen',r);
 await p.click('#suF');await p.click('#suF');await p.click('[data-pfad="sanft"]');await p.click('#suF');await p.click('[data-eine="nichts"]');await p.click('#suF');await p.click('#suF');await p.waitForTimeout(700);
 await p.evaluate(()=>{closeSheet();fnOpen('verstehen')});await p.waitForTimeout(300);
 r=await p.evaluate(()=>({h:document.querySelector('#sheetHost h2').textContent,schritte:document.querySelectorAll('#sheetHost .ein-s li').length,los:!!document.querySelector('#einLos')}));
 T(r.h==='Brief verstehen'&&r.schritte===3&&r.los,'Neuer Nutzer: Beim ersten Öffnen erklärt sich „Brief verstehen“ in drei Schritten',r);
 await p.click('#einLos');await p.waitForSelector('#bvFG',{state:'attached'});await p.setInputFiles('#bvFG',{name:'brief.jpg',mimeType:'image/jpeg',buffer:bild});await warteLesen(p);
 r=await p.evaluate(()=>({scr:!!document.querySelector('#bvScr'),art:typeof BV==='object'&&BV&&BV.r.art,frist:typeof BV==='object'&&BV&&BV.r.frist&&!!BV.r.frist.d,h:(document.querySelector('#sheetHost h2')||{}).textContent||''}));
 T(r.scr&&r.art==='mitwirkung'&&r.frist,'Kachel → fotografieren: geht ohne Umweg in den Brief-Bildschirm',r);
 await p.context().close();
 }catch(e){bad++;console.log('✗ ABBRUCH: '+e.message.split('\n')[0])}
 T(!errs.length,'Keine Seitenfehler',errs.slice(0,4));T(!fremd.length,'Keine Abrufe bei fremden Servern',[...new Set(fremd)]);T(!fehl.length,'Kein Abruf fehlgeschlagen',fehl.slice(0,6));
 console.log(`\n${B}: ${ok} in Ordnung, ${bad} Fehler`);await b.close();process.exit(bad?1:0)})();
