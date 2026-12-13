/* Startseite mit dem Finger: Tippen, lang drücken, Ziehen am Griff, Wischen, Scrollen.
   Echte Berührungen über das Chrome-Protokoll (nicht Maus).  Aufruf: node finger.js   (Server: node srv.js) */
const {chromium}=require('playwright');
const {SEED}=require('./start-daten');const {OHNE}=require('./ohne-einfuehrung');
let ok=0,bad=0;const T=(c,t,x)=>{if(c){ok++;console.log('✓ '+t)}else{bad++;console.log('✗ '+t+(x!==undefined?' → '+JSON.stringify(x):''))}};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,serviceWorkers:'block',timezoneId:'Europe/Berlin',hasTouch:true,isMobile:true});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 const c=await ctx.newCDPSession(p);
 const ts=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:Math.round(x),y:Math.round(y)}]});
 const tap=async(x,y)=>{await ts('touchStart',x,y);await p.waitForTimeout(40);await ts('touchEnd')};
 await p.goto('http://localhost:8123/');await p.waitForTimeout(500);await p.evaluate(OHNE);await p.evaluate(SEED);await p.waitForTimeout(200);
 await p.evaluate(()=>{window.__ev=[];['click','contextmenu','pointercancel'].forEach(n=>document.addEventListener(n,e=>window.__ev.push(n),true));S.start.pages[0].items=[{k:'a',id:'neu'},{k:'a',id:'kopf'},{k:'a',id:'aufgaben'},{k:'a',id:'kalender'},{k:'w',id:'routinen',sz:'g'},{k:'w',id:'topf',sz:'b'},{k:'a',id:'wecker'}];S.start.pages.push({id:'p2',name:'Geld',items:[{k:'w',id:'zahlen',sz:'g'}]});S.set.tips={start:1};save();render();window.scrollTo(0,0)});await p.waitForTimeout(150);
 const mitte=sel=>p.evaluate(s=>{const e=document.querySelector(s).getBoundingClientRect();return{x:e.x+e.width/2,y:e.y+e.height/2,t:e.top,h:e.height,w:e.width,l:e.left}},sel);
 // 1) Tippen öffnet die Funktion
 let q=await mitte('#stGrid .si-a:nth-child(3)');await tap(q.x,q.y);await p.waitForTimeout(250);
 T(await p.evaluate(()=>UI.tab==='aufgaben'),'Finger: Tippen auf das Symbol „Aufgaben“ öffnet die Aufgaben',await p.evaluate(()=>UI.tab));
 await p.evaluate(()=>go('heute'));await p.waitForTimeout(150);
 // 2) Lang drücken öffnet Anpassen, öffnet die Funktion nicht
 q=await mitte('#stGrid .si-a:nth-child(3)');await p.evaluate(()=>{window.__ev=[]});await ts('touchStart',q.x,q.y);await p.waitForTimeout(800);
 let mid=await p.evaluate(()=>({edit:UI.edit&&UI.edit.sel,tab:UI.tab}));await ts('touchEnd');await p.waitForTimeout(300);
 let r=await p.evaluate(()=>({edit:UI.edit&&UI.edit.sel,tab:UI.tab,sheet:!!document.querySelector('#sheetHost').innerHTML,ev:window.__ev}));
 T(mid.edit===2&&r.edit===2&&r.tab==='heute'&&!r.sheet,'Finger: lang drücken öffnet „Anpassen“ mit dem Symbol ausgewählt, die Funktion bleibt zu',{mid,r});
 // 3) direkt danach ein Tipp auf ein anderes Teil wird nicht verschluckt
 q=await mitte('#stGrid .si[data-wg="topf"]');await tap(q.x-40,q.y);await p.waitForTimeout(200);
 T(await p.evaluate(()=>UI.edit&&S.start.pages[0].items[UI.edit.sel]&&S.start.pages[0].items[UI.edit.sel].id==='topf'),'Finger: der nächste Tipp wählt den Spar-Topf aus (nicht verschluckt)',await p.evaluate(()=>UI.edit));
 // 4) Ziehen am Griff mit dem Finger
 let g=await mitte('#stGrid .si-a:nth-child(1) [data-grip]'),w=await mitte('#stGrid .si[data-wg="routinen"]');
 await ts('touchStart',g.x,g.y);await p.waitForTimeout(60);
 for(let k=1;k<=10;k++){await ts('touchMove',g.x+(w.x-g.x)*k/10,g.y+(w.t+w.h*.75-g.y)*k/10);await p.waitForTimeout(25)}
 for(let k=0;k<10;k++){const ww=await mitte('#stGrid .si[data-wg="routinen"]');await ts('touchMove',ww.x+(k%2?10:-10),ww.t+ww.h*.75);await p.waitForTimeout(20)}
 const sc=await p.evaluate(()=>scrollY);await ts('touchEnd');await p.waitForTimeout(350);
 r=await p.evaluate(()=>({ids:S.start.pages[0].items.map(i=>i.id),zuege:stZuege,ev:window.__ev.filter(x=>x==='pointercancel').length}));
 T(r.ids.join()==='kopf,aufgaben,kalender,routinen,neu,topf,wecker'&&r.zuege===2&&sc===0,'Finger: Ziehen am Griff setzt das Symbol hinter „Routinen“; die Seite scrollt dabei nicht mit',{r,sc});
 // 5) Fertig, dann wischen zur zweiten Seite
 await p.evaluate(()=>stDone());await p.waitForTimeout(150);
 await ts('touchStart',320,500);for(let k=1;k<=6;k++){await ts('touchMove',320-k*35,500+k);await p.waitForTimeout(16)}await ts('touchEnd');await p.waitForTimeout(250);
 T(await p.evaluate(()=>UI.pg===1&&!!document.querySelector('#stGrid .si[data-wg="zahlen"]')),'Finger: nach links wischen zeigt die Seite „Geld“',await p.evaluate(()=>UI.pg));
 await ts('touchStart',110,500);for(let k=1;k<=6;k++){await ts('touchMove',110+k*35,500+k);   /* ab v1.48 liegt links die Leiste: im Inhalt anfangen */await p.waitForTimeout(16)}await ts('touchEnd');await p.waitForTimeout(250);
 T(await p.evaluate(()=>UI.pg===0),'Finger: nach rechts wischen geht zurück auf „Start“');
 // 6) Scrollen mit dem Finger löst kein „Anpassen“ aus
 q=await mitte('#stGrid .si[data-wg="routinen"]');await ts('touchStart',q.x,q.y);for(let k=1;k<=12;k++){await ts('touchMove',q.x,q.y-k*18);await p.waitForTimeout(40)}await p.waitForTimeout(500);await ts('touchEnd');await p.waitForTimeout(200);
 T(await p.evaluate(()=>!UI.edit),'Finger: scrollen (auch langsam) öffnet „Anpassen“ nicht',await p.evaluate(()=>({edit:UI.edit,y:scrollY})));
 T(errs.length===0,'Keine Fehler in der Seite',errs);
 console.log(ok+' ok, '+bad+' Fehler');await b.close()})();
