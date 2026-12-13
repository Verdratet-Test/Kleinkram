// Leiste links in drei Ansichten (v1.48): Schmal · Breit · Weg – und die Kapitel in „Alles“. Prüfungen im Browser.
// Aufruf: node leiste.js [bilder]   (mit „bilder“ entstehen zusätzlich Bildschirmfotos in ./shots/)
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const BILDER=process.argv.includes('bilder');const B='http://localhost:8123';
let ok=0,bad=0;const T=(c,m,x)=>{if(c){ok++;console.log('✓ '+m)}else{bad++;console.log('✗ '+m+(x!==undefined?' → '+JSON.stringify(x).slice(0,500):''))}};
const {SEED}=require('./start-daten');const {OHNE}=require('./ohne-einfuehrung');
(async()=>{const b=await chromium.launch();
 const seite=async(opt={})=>{const ctx=await b.newContext({viewport:{width:opt.breite||390,height:844},deviceScaleFactor:2,serviceWorkers:'block',timezoneId:'Europe/Berlin',colorScheme:opt.dunkel?'dark':'light'});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.goto(B+'/');await p.waitForTimeout(500);await p.evaluate(OHNE);if(opt.seed!==false)await p.evaluate(SEED);await p.waitForTimeout(150);return p};
 const shot=async(p,n)=>{if(!BILDER)return;fs.mkdirSync(path.join(__dirname,'shots'),{recursive:true});await p.waitForTimeout(450);await p.screenshot({path:path.join(__dirname,'shots','leiste-'+n+'.png')})};
 const zustand=p=>p.evaluate(()=>{const nav=document.querySelector('.nav'),r=nav.getBoundingClientRect(),cs=getComputedStyle(nav),w=document.querySelector('#view'),wr=getComputedStyle(w);
  const firstCard=[...w.children].find(e=>e.getBoundingClientRect().width>0);
  return{modus:S.set.leiste||'schmal',offen:!!UI.lsOffen,sicht:cs.visibility!=='hidden'&&+cs.opacity>0.5&&r.right>0,links:Math.round(r.left),breite:Math.round(r.width),
   inhaltLinks:Math.round(parseFloat(wr.paddingLeft)),dr:!!document.querySelector('.ls-dr'),weg:!!document.querySelector('div.ls-weg'),body:[...document.body.classList].filter(c=>/^lm-|st-edit/.test(c)).join(' ')}});

 // ---------- A) Schmal (Standard) ----------
 let p=await seite();let z=await zustand(p);
 T(z.modus==='schmal'&&z.sicht&&z.breite===76&&z.inhaltLinks>=88&&!z.dr&&!z.weg&&z.body==='lm-schmal','Standard: schmale Leiste links, der Inhalt rückt daneben',z);
 let r=await p.evaluate(()=>[...document.querySelectorAll('#nav .ls-b')].map(e=>e.querySelector('.ls-l').textContent));
 T(r.join()==='Menü,Suchen,Start,Kalender,Aufgaben,Ablage,Alles,Punkte,Ausblenden','Schmale Leiste: Menü, Suchen, Start, drei Favoriten, Alles, Punkte, Ausblenden – jedes mit Namen',r);
 r=await p.evaluate(()=>[...document.querySelectorAll('#nav .ls-b')].filter(e=>{const q=e.getBoundingClientRect();return q.width<44||q.height<44}).map(e=>e.textContent.trim()));
 T(r.length===0,'Jeder Knopf der Leiste ist mindestens 44 × 44 Pixel groß',r);
 r=await p.evaluate(()=>({on:[...document.querySelectorAll('#nav .ls-b.on')].map(e=>e.textContent.trim()),pk:(document.querySelector('#nav .ls-pk')||{}).textContent}));
 T(r.on.join()==='Start'&&/215/.test(r.pk),'Start ist markiert; die Punkte stehen als Zahl im Ring',r);
 await shot(p,'01-schmal');
 await p.click('#nav [data-fn="kalender"]');T(await p.evaluate(()=>UI.tab==='kalender'&&document.querySelector('#nav .ls-b.on').textContent.trim()==='Kalender'),'Favorit „Kalender“ öffnet den Kalender und ist dann markiert');
 await p.click('#nav [data-to="ich"]');T(await p.evaluate(()=>UI.tab==='ich'),'„Alles“ öffnet den Katalog');

 // ---------- B) Breit: aufgeklappt ----------
 await p.click('#nav .ls-menu');await p.waitForTimeout(120);z=await zustand(p);
 r=await p.evaluate(()=>({fokus:document.activeElement&&document.activeElement.id,seg:[...document.querySelectorAll('.ls-seg button')].map(e=>e.textContent.trim()+(e.classList.contains('on')?'*':'')),
  liste:[...document.querySelectorAll('#lsErg .ls-list:first-child .ls-r')].map(e=>e.textContent.trim()+(e.classList.contains('on')?'*':'')),themen:[...document.querySelectorAll('[data-act="lsThema"]')].length,
  dr:document.querySelector('.ls-dr').getBoundingClientRect().width,klein:[...document.querySelectorAll('.ls-dr button, .ls-dr label')].filter(e=>{const q=e.getBoundingClientRect();return q.height<44&&q.height>0}).map(e=>e.textContent.trim().slice(0,20))}));
 T(z.offen&&z.dr&&z.sicht&&r.fokus==='lsZuB','„Menü“ klappt die Leiste auf; der Fokus liegt auf „Schließen“',{z,r});
 T(r.seg.join()==='Schmal,Breit*,Weg'&&r.liste.join()==='Start,Kalender,Aufgaben,Ablage,Alles*'&&r.themen===7&&r.dr>=280,'Aufgeklappt: Wahl Schmal · Breit · Weg (Breit gewählt), Favoriten mit vollem Namen, sieben Themen',r);
 T(r.klein.length===0,'Auch aufgeklappt ist jeder Knopf mindestens 44 Pixel hoch',r.klein);
 await shot(p,'02-breit');
 await p.fill('#lsQ','kündigen');r=await p.evaluate(()=>[...document.querySelectorAll('#lsErg .ls-r')].map(e=>e.textContent.trim()));
 T(r[0]==='Verträge'&&r.includes('Briefe schreiben'),'Suche im Menü: „kündigen“ → Verträge und Briefe schreiben',r);await shot(p,'03-suche');
 await p.fill('#lsQ','xyzq');T(await p.evaluate(()=>/finde ich nichts/.test(document.querySelector('#lsErg').textContent)),'Unsinn → freundlicher Hinweis');
 await p.fill('#lsQ','kündigen');await p.click('#lsErg [data-fn="vertraege"]');await p.waitForTimeout(100);z=await zustand(p);
 T(!z.offen&&!z.dr&&(await p.evaluate(()=>UI.tab==='ablage'&&UI.abl==='vertraege')),'Treffer antippen öffnet Verträge und klappt das Menü zu',z);
 await p.click('#nav .ls-menu');T(await p.evaluate(()=>document.querySelector('#lsQ').value===''),'Beim nächsten Aufklappen ist die Suche wieder leer');
 await p.click('.ls-scrim',{position:{x:360,y:400}});T(!(await zustand(p)).offen,'Tipp daneben klappt zu');
 await p.click('#nav .ls-menu');await p.keyboard.press('Escape');T(!(await zustand(p)).offen,'Esc klappt zu');
 await p.click('#nav .ls-menu');T(await p.evaluate(()=>onBack()===true&&!UI.lsOffen&&!document.querySelector('.ls-dr')),'Android-Zurück-Taste klappt zu (und schließt nicht die App)');
 await p.click('#nav .ls-menu');await p.click('#lsZuB');T(!(await zustand(p)).offen,'Pfeil oben links klappt zu');
 await p.click('#nav [data-act="lsSuche"]');await p.waitForTimeout(120);T(await p.evaluate(()=>UI.lsOffen&&document.activeElement&&document.activeElement.id==='lsQ'),'„Suchen“ in der schmalen Leiste öffnet das Menü mit dem Cursor im Suchfeld');
 await p.click('#lsZuB');
 // Themen → Kapitel in „Alles“
 await p.evaluate(()=>{S.set.einfach=true;UI.alleAuf=false;save()});
 await p.click('#nav .ls-menu');await p.click('[data-act="lsThema"][data-th="geld"]');await p.waitForTimeout(200);
 r=await p.evaluate(()=>{const h=document.getElementById('th-geld');return{tab:UI.tab,offen:UI.lsOffen,da:!!h,top:h?Math.round(h.getBoundingClientRect().top):null}});
 T(r.tab==='ich'&&!r.offen&&r.da&&r.top>=0&&r.top<120,'Thema „Geld & Rechnungen“ springt in „Alles“ genau zu diesem Kapitel – auch aus der einfachen Ansicht',r);
 await shot(p,'04-thema');await p.evaluate(()=>{S.set.einfach=false;UI.alleAuf=false;save()});
 // Plätze ändern
 await p.click('#nav .ls-menu');await p.click('[data-act="lsPlaetze"]');
 r=await p.evaluate(()=>({offen:UI.lsOffen,h:document.querySelector('#sheetHost h2').textContent,n:document.querySelectorAll('#sheetHost [data-pl]').length}));
 T(!r.offen&&r.h==='Plätze in der Leiste'&&r.n===3,'„Plätze in der Leiste ändern“ zeigt die drei Plätze (Menü klappt dabei zu)',r);
 await p.click('#sheetHost [data-pl="1"]');await p.click('#sheetHost [data-dk="wecker"]');
 r=await p.evaluate(()=>[...document.querySelectorAll('#nav [aria-current]')].map(e=>e.textContent.trim()));T(r.join()==='Start,Kalender,Wecker,Ablage,Alles','Platz 2 jetzt „Wecker“ – steht sofort in der Leiste',r);
 // Rechnung scannen als Favorit im Menü: Datei-Auswahl da und angeschlossen
 await p.evaluate(()=>{S.set.dock=['scan','aufgaben','ablage'];save();go('kalender')});await p.click('#nav .ls-menu');
 r=await p.evaluate(()=>{const l=document.querySelector('.ls-dr label[for="scanInput"]');return{l:!!l,n:document.querySelectorAll('#scanInput').length,g:document.querySelectorAll('#scanInputG').length}});
 T(r.l&&r.n===1&&r.g===1,'„Rechnung scannen“ im Menü: die Datei-Auswahl ist da, genau einmal',r);
 await p.click('.ls-dr label[for="scanInput"]',{noWaitAfter:true}).catch(()=>{});await p.waitForTimeout(80);
 T(!(await zustand(p)).offen,'Nach dem Antippen klappt das Menü zu');
 await p.evaluate(()=>{S.set.dock=['kalender','aufgaben','ablage'];save();go('heute')});

 // ---------- C) Weg ----------
 await p.click('#nav [data-act="lsModus"][data-m="weg"]');await p.waitForTimeout(450);z=await zustand(p);
 r=await p.evaluate(()=>({toast:(document.querySelector('#toastHost')||{}).textContent||'',pill:[...document.querySelectorAll('div.ls-weg button')].map(e=>e.textContent.trim()),gespeichert:JSON.parse(localStorage.getItem('kleinkram-v1')).set.leiste,
  pillPos:(()=>{const q=document.querySelector('div.ls-weg').getBoundingClientRect();return{l:Math.round(q.left),b:Math.round(innerHeight-q.bottom)}})(),
  fab:(()=>{const q=document.querySelector('#fab').getBoundingClientRect();return Math.round(q.left)})()}));
 T(z.modus==='weg'&&!z.sicht&&z.inhaltLinks<=20&&z.weg&&z.body==='lm-weg'&&r.gespeichert==='weg','„Ausblenden“: Leiste ganz weg, der Inhalt hat die volle Breite, gemerkt',{z,r});
 T(r.pill.join()==='Menü,Leiste'&&r.pillPos.l<30&&r.pillPos.b<40&&r.fab>300&&/Unten links/.test(r.toast),'Unten links stehen „Menü“ und „Leiste“ (gegenüber vom Plus); ein Hinweis sagt, wo sie sind',r);
 await shot(p,'05-weg');
 r=await p.evaluate(()=>[...document.querySelectorAll('div.ls-weg button')].filter(e=>{const q=e.getBoundingClientRect();return q.width<44||q.height<44}).length);T(r===0,'Beide Knöpfe unten links sind mindestens 44 × 44 Pixel groß');
 await p.click('div.ls-weg [data-act="lsBreit"]');await p.waitForTimeout(120);z=await zustand(p);
 T(z.offen&&z.dr&&!z.weg&&(await p.evaluate(()=>document.querySelector('.ls-seg .on').textContent.trim()==='Breit')),'Aus „Weg“: „Menü“ klappt die breite Leiste auf',z);await shot(p,'06-weg-breit');
 await p.click('#lsZuB');z=await zustand(p);T(z.modus==='weg'&&!z.offen&&z.weg&&!z.sicht,'Zuklappen führt zurück zu „Weg“',z);
 await p.click('div.ls-weg [data-m="schmal"]');await p.waitForTimeout(450);z=await zustand(p);
 T(z.modus==='schmal'&&z.sicht&&!z.weg&&z.inhaltLinks>=88,'Aus „Weg“: „Leiste“ holt direkt die schmale Leiste zurück',z);
 // Alle Wege über die Wahl im Menü
 await p.click('#nav .ls-menu');await p.click('.ls-seg [data-m="weg"]');await p.waitForTimeout(450);z=await zustand(p);T(z.modus==='weg'&&!z.offen&&z.weg,'Menü → „Weg“',z);
 await p.click('div.ls-weg [data-act="lsBreit"]');await p.click('.ls-seg [data-m="breit"]');z=await zustand(p);T(z.offen,'„Breit“ antippen, wenn es schon breit ist: bleibt offen',z);
 await p.click('.ls-seg [data-m="schmal"]');await p.waitForTimeout(450);z=await zustand(p);T(z.modus==='schmal'&&!z.offen&&z.sicht,'Menü → „Schmal“',z);
 // Neustart merkt sich „Weg“, aber nie „Breit“
 await p.click('#nav [data-act="lsModus"][data-m="weg"]');await p.click('div.ls-weg [data-act="lsBreit"]');await p.reload();await p.waitForTimeout(600);z=await zustand(p);
 T(z.modus==='weg'&&!z.offen&&z.weg&&!z.sicht,'Nach Neustart: wieder „Weg“ – das aufgeklappte Menü ist zu',z);
 // Anpassen: Leiste und Knöpfe unten links verschwinden
 await p.click('[data-act="seEdit"]');z=await zustand(p);r=await p.evaluate(()=>getComputedStyle(document.querySelector('.nav')).display);
 T(z.body.includes('st-edit')&&!z.weg&&r==='none','„Startseite anpassen“: Leiste und Knöpfe unten links sind weg',{z,r});
 await p.click('[data-act="seDone"]');z=await zustand(p);T(z.weg&&!z.body.includes('st-edit'),'Nach „Fertig“ sind die Knöpfe unten links wieder da',z);
 await p.click('div.ls-weg [data-m="schmal"]');
 T(p.errs.length===0,'Keine Fehler in der Seite (Leiste)',p.errs);

 // ---------- D) Kapitel in „Alles“ ----------
 await p.evaluate(()=>{UI.fnQ='';go('ich')});
 r=await p.evaluate(()=>[...document.querySelectorAll('#fnList .fr-sec')].map(s=>{const h=s.querySelector('.fr-h'),cs=getComputedStyle(h);return{id:s.id,t:h.querySelector('.fr-ht').textContent,n:+h.querySelector('.fr-hn').textContent,rows:s.querySelectorAll('.fr').length,ic:!!h.querySelector('.fr-hi svg'),px:parseFloat(cs.fontSize),fw:+cs.fontWeight,col:cs.color}}));
 T(r.length===7&&r.every(x=>x.id==='th-'+THEMEN_IDS[r.indexOf(x)]&&x.n===x.rows&&x.ic&&x.px>=19&&x.fw>=700),'Jedes Kapitel hat eine große Überschrift mit Symbol und Anzahl (stimmt mit der Liste überein)',r);
 r=await p.evaluate(()=>{const h=document.querySelector('.fr-h'),f=document.querySelector('.fr-m b');return{h:parseFloat(getComputedStyle(h).fontSize),f:parseFloat(getComputedStyle(f).fontSize)}});
 T(r.h>r.f*1.15,'Kapitelname ist deutlich größer als die Funktionsnamen darunter',r);
 await shot(p,'07-alles');
 await p.fill('#fnQ','Strom');T(await p.evaluate(()=>!document.querySelector('#fnList .fr-sec')&&document.querySelectorAll('#fnList .fr').length>0),'Beim Suchen stehen nur die Treffer da (ohne Kapitel)');

 // ---------- E) Neu-Hinweis für bisherige Nutzer ----------
 p=await seite();await p.evaluate(()=>{S.set.neu=NEU.map(x=>x.id).filter(x=>x!=='leiste');save();neuZeigen()});await p.waitForTimeout(300);
 r=await p.evaluate(()=>document.querySelector('#sheetHost').textContent);
 T(/Die Leiste steht jetzt links/.test(r)&&/Schmal, Breit oder Weg/.test(r),'Bisherige Nutzer bekommen einmal den Hinweis zur neuen Leiste',r.slice(0,200));await shot(p,'08-neu');
 await p.click('#sheetHost [data-act="lsBreit"]');await p.waitForTimeout(150);
 T(await p.evaluate(()=>!document.querySelector('#sheetHost').innerHTML&&UI.lsOffen&&!!document.querySelector('.ls-dr')),'Knopf „Menü öffnen“ im Hinweis schließt ihn und klappt die Leiste auf');

 // ---------- F) Schmale Handys, Designs, dunkel ----------
 for(const breite of [360,390,412]){p=await seite({breite});
  r=await p.evaluate(async()=>{const out=[];for(const t of['heute','kalender','aufgaben','ablage','ich']){go(t);await new Promise(r=>setTimeout(r,150));if(document.documentElement.scrollWidth>innerWidth+1)out.push(t+': '+document.documentElement.scrollWidth);
   const nav=document.querySelector('.nav').getBoundingClientRect();document.querySelectorAll('#view *').forEach(el=>{const q=el.getBoundingClientRect();if(q.width>0&&q.height>0&&q.left<nav.right-1&&q.right>nav.left&&q.bottom>nav.top&&q.top<nav.bottom&&getComputedStyle(el).position!=='fixed')out.push(t+' unter der Leiste: '+(el.className||el.tagName))})}return out.slice(0,6)});
  T(r.length===0,`${breite} Pixel breit: nichts ragt heraus, nichts liegt unter der Leiste (Start, Kalender, Aufgaben, Ablage, Alles)`,r)}
 for(const dunkel of [false,true]){p=await seite({dunkel});
  r=await p.evaluate(async()=>{const out=[];for(const k of ['frisch','klassik','wald','sonne','ozean','nacht']){S.set.skin=k;save();if(typeof applySkin==='function')applySkin();render();lsAuf(false);await new Promise(r=>setTimeout(r,60));
   const lum=c=>{let m=c.match(/[\d.]+/g).map(Number);if(/^color\(/.test(c))m=m.map(v=>v*255);const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2])};
   const kontrast=(el)=>{const c=getComputedStyle(el).color;let e=el,bg='';while(e&&(!bg||/rgba\(.*, 0\)|transparent/.test(bg))){const cs=getComputedStyle(e);const g=cs.backgroundImage.match(/gradient\([^,]*,\s*(rgba?\([^)]*\)|color\([^)]*\))/);bg=g?g[1]:cs.backgroundColor;e=e.parentElement}if(!bg||/, 0\)/.test(bg))return 99;const a=lum(c),b=lum(bg);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
   const texte=()=>[...document.querySelectorAll('.nav *, .ls-dr *, div.ls-weg *')].filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&e.getBoundingClientRect().width>0);
   const pruef=(wo)=>texte().forEach(e=>{const kk=kontrast(e);if(kk<4.5)out.push(k+' '+wo+': „'+e.textContent.trim().slice(0,18)+'“ '+kk.toFixed(1))});
   pruef('Menü');lsZu();pruef('schmal');S.set.leiste='weg';stNav();pruef('weg');S.set.leiste='schmal';stNav()}return out.slice(0,12)});
  T(r.length===0&&p.errs.length===0,`Sechs Designs ${dunkel?'dunkel':'hell'}: jeder Text in Leiste, Menü und unten links lesbar (Kontrast mindestens 4,5:1), keine Fehler`,{r,e:p.errs})}
 if(BILDER){p=await seite({dunkel:true});await shot(p,'09-dunkel');await p.click('#nav .ls-menu');await shot(p,'10-dunkel-breit')}

 console.log(`\n${ok} ok, ${bad} Fehler`);await b.close();process.exit(bad?1:0)})();
const THEMEN_IDS=['alltag','termine','geld','papiere','zuhause','handy','app'];
