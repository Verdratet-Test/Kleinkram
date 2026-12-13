/* Kleinkram · „Alle Funktionen“: der feste Ort, an dem immer alles steht – nach Themen, mit Suche.
   Jede Funktion hat eine Karte: wofür, ein Beispiel, der Stand, öffnen, auf die Startseite legen. */
"use strict";

/* Stand einer Funktion: aus (ausgeschaltet) · an (schon benutzt, mit kurzer Angabe) · neu (noch nicht benutzt) */
function fnStand(f){if(!fnAn(f))return{k:'aus',t:'aus'};let s='';try{s=f.st?f.st():''}catch(e){}return s?{k:'an',t:s}:{k:'neu',t:''}}

/* ---------- Suche: versteht Alltagswörter („kündigen“ → Briefe, Verträge) und Tippen ohne Umlaute ---------- */
const fnNorm=s=>String(s||'').toLowerCase().replace(/ä/g,'a').replace(/ö/g,'o').replace(/ü/g,'u').replace(/ß/g,'ss').replace(/ae/g,'a').replace(/oe/g,'o').replace(/ue/g,'u').replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
let FNIDX=null;
function fnSuche(q){const W=fnNorm(q).split(' ').filter(Boolean);if(!W.length)return[];
 if(!FNIDX)FNIDX=FN.map(f=>({f,t:' '+fnNorm(f.t+' '+(f.k||'')),s:' '+fnNorm(f.s),n:' '+fnNorm(f.n+' '+f.b)}));
 const out=[];FNIDX.forEach(x=>{if(!fnDa(x.f))return;let sc=0;for(const w of W){const p=' '+w;const a=x.t.includes(p)?4:x.t.includes(w)?3:x.s.includes(p)?3:x.s.includes(w)?2:x.n.includes(p)?1.5:x.n.includes(w)?1:0;if(!a)return;sc+=a}out.push({f:x.f,sc})});
 return out.sort((a,b)=>b.sc-a.sc).map(x=>x.f)}

/* ---------- Liste ---------- */
function fnRow(f){const st=fnStand(f);
 const inner=`<span class="set-ic">${ic(f.ic,20)}</span><span class="grow"><span class="fr-t"><b>${esc(f.t)}</b>${st.k==='aus'?'<span class="chip">aus</span>':st.t?`<span class="chip stamp">${esc(st.t)}</span>`:''}</span><span class="small muted">${esc(f.n)}</span></span>`;
 return`<div class="fr${st.k==='aus'?' aus':''}">${fnTag(f,'fr-m',inner)}<button type="button" class="fr-i" data-act="fnCard" data-fn="${f.id}" aria-label="Was ist „${esc(f.t)}“?">${ic('help',21)}</button></div>`}
function alleList(q){q=String(q||'').trim();
 if(q){const L=fnSuche(q);return L.length?`<div class="card fr-card">${L.map(fnRow).join('')}</div>`:`<div class="empty">Dazu finde ich keine Funktion. Versuch ein anderes Wort – oder halte es mit dem Plus einfach als Aufgabe fest.</div>`}
 /* Einfache Ansicht: zuerst nur das Wichtigste, der Rest ist einen Tipp entfernt (die Suche findet immer alles) */
 if(S.set.einfach&&!UI.alleAuf){const A=['neu','aufgaben','scan','stapel','kalender','kopf','routinen','einrichtung'].map(id=>FNI[id]).filter(f=>f&&fnDa(f)&&fnAn(f)),n=FN.filter(f=>fnDa(f)).length;
  return`<section class="fr-sec"><h2 class="fr-h">Für den Anfang</h2><div class="card fr-card">${A.map(fnRow).join('')}</div></section><button type="button" class="btn block" data-act="alleAuf" style="margin-top:16px">Alle ${n} Funktionen zeigen</button><p class="small muted" style="text-align:center;margin-top:8px">Die Suche oben findet immer alles.</p>`}
 return THEMEN.map(([th,name])=>{const L=FN.filter(f=>f.th===th&&fnDa(f));return L.length?`<section class="fr-sec" id="th-${th}"><h2 class="fr-h"><span class="fr-hi">${ic(THIC[th]||'grid',20)}</span><span class="fr-ht">${esc(name)}</span><span class="fr-hn" aria-label="${L.length} Funktionen">${L.length}</span></h2><div class="card fr-card">${L.map(fnRow).join('')}</div></section>`:''}).join('')+(S.set.einfach?`<button type="button" class="btn block ghost" data-act="tempo" style="margin-top:16px">Einfache Ansicht ändern</button>`:'')}
function vAlle(){const q=UI.fnQ||'';
 let h=head('Alle Funktionen',S.name?`Hallo ${esc(S.name)}`:'Alles, was Kleinkram kann');
 h+=tip('alle','Hier steht immer alles. Antippen öffnet, das <b>Fragezeichen</b> erklärt kurz, wofür es gut ist. Was du oft brauchst, legst du von dort auf die Startseite.');
 h+=`<label class="fn-such">${ic('search',20)}<span class="vh">Funktion suchen</span><input id="fnQ" type="search" value="${esc(q)}" placeholder="Suchen: kündigen, Ausweis, Strom …" autocomplete="off" enterkeyhint="search"></label>`;
 h+=`<div id="fnList">${alleList(q)}</div>`;
 h+=`<p class="small muted" style="text-align:center;margin-top:18px">Kleinkram · alles bleibt auf diesem Gerät</p>`;
 if(mod('papier'))h+=`<input type="file" id="scanInput" accept="image/*" capture="environment" hidden><input type="file" id="scanInputG" accept="image/*" multiple hidden>`;
 return h}
document.addEventListener('input',e=>{if(e.target&&e.target.id==='fnQ'){UI.fnQ=e.target.value;const l=document.getElementById('fnList');if(l)l.innerHTML=alleList(UI.fnQ)}});

/* ---------- Karte einer Funktion ---------- */
function fnCard(id){const f=FNI[id];if(!f||!f.th)return;const st=fnStand(f),thema=(THEMEN.find(x=>x[0]===f.th)||[])[1]||'',P=stPages(),aufStart=P.some(p=>stHat('a',f.id,p)),D=stDock();
 const w=f.wg&&WG[f.wg]&&(!WG[f.wg].mod||mod(WG[f.wg].mod))?WG[f.wg]:null,wAuf=w&&P.some(p=>stHat('w',f.wg,p));
 const M=f.mod&&typeof MODS==='object'?MODS.find(m=>m[0]===f.mod):null;
 sheet(`<div class="fc-head"><span class="fc-ic">${ic(f.ic,28)}</span><div class="grow"><div class="date-line">${esc(thema)}</div><h2>${esc(f.t)}</h2></div></div>
 <p>${esc(f.n)}</p>
 <div class="fc-bsp"><b>Zum Beispiel</b><span>${esc(f.b)}</span></div>
 ${typeof einSchritte==='function'?einSchritte(f.id):''}
 <p class="small muted">${st.k==='aus'?`Gehört zu „${esc(M?M[2]:'')}“ – das ist gerade ausgeschaltet. Deine Daten dazu bleiben erhalten.`:st.k==='an'?`Schon in Benutzung: ${esc(st.t)}.`:'Noch nicht benutzt.'} Zu finden unter Alles → ${esc(thema)}${aufStart||wAuf?' und auf deiner Startseite':''}.</p>
 <div class="stack">${st.k==='aus'?`<button class="btn pri block" id="fcAn">${M?`„${esc(M[2])}“ einschalten`:'Einschalten'}</button>`:
  `${fnTag(f,'btn pri block',`${ic(f.ic,18)} Öffnen`,' id="fcGo"')}
  <button class="btn block" id="fcA" ${aufStart?'disabled':''}>${aufStart?`${ic('check',18)} Liegt als Symbol auf der Startseite`:`${ic('plus',18)} Als Symbol auf die Startseite`}</button>
  ${w?`<button class="btn block" id="fcW" ${wAuf?'disabled':''}>${wAuf?`${ic('check',18)} Widget „${esc(w.t)}“ liegt auf der Startseite`:`${ic('plus',18)} Widget „${esc(w.t)}“ auf die Startseite`}</button>`:''}
  ${f.id==='neu'||f.id==='anpassen'?'':`<button class="btn block ghost" id="fcD" ${D.includes(f.id)?'disabled':''}>${D.includes(f.id)?'Steht in der Leiste':'In die Leiste'}</button>`}
  ${M?`<button class="btn block ghost small" id="fcAus">Brauche ich nicht: „${esc(M[2])}“ ausschalten</button>`:''}`}</div>`,s=>{
  const q=k=>s.querySelector(k);
  q('#fcAn')&&(q('#fcAn').onclick=()=>{S.set.mods[f.mod]=true;save();render();toast('Eingeschaltet');fnCard(id)});
  q('#fcGo')&&q('#fcGo').tagName==='LABEL'&&q('#fcGo').addEventListener('click',()=>setTimeout(()=>{sheetClose=null;closeSheet()},50));
  q('#fcGo')&&q('#fcGo').tagName==='BUTTON'&&q('#fcGo').addEventListener('click',()=>{closeSheet()},true);
  q('#fcA')&&(q('#fcA').onclick=()=>{if(stAdd('a',f.id)){render();toast(`„${f.k||f.t}“ liegt jetzt auf der Startseite`);fnCard(id)}});
  q('#fcW')&&(q('#fcW').onclick=()=>{if(stAdd('w',f.wg)){render();toast(`Widget „${w.t}“ liegt jetzt auf der Startseite`);fnCard(id)}});
  q('#fcD')&&(q('#fcD').onclick=()=>{const i=[0,1,2].find(k=>!FNI[D[k]]);if(i!==undefined){D[i]=f.id;save();render();toast('Steht jetzt in der Leiste');fnCard(id)}else fnDockWahl(f)});
  q('#fcAus')&&(q('#fcAus').onclick=()=>{closeSheet();modsSheet()})})}
function fnDockWahl(f){const D=stDock();sheet(`<h2>Die Leiste ist voll</h2><p class="small muted">Welchen Platz soll „${esc(f.k||f.t)}“ bekommen?</p><div class="stack">${[0,1,2].map(i=>`<button class="btn block" data-dw="${i}">${ic(FNI[D[i]].ic,18)} statt „${esc(FNI[D[i]].k||FNI[D[i]].t)}“</button>`).join('')}<button class="btn block ghost" data-act="close">Abbrechen</button></div>`,s=>{
 s.querySelectorAll('[data-dw]').forEach(b=>b.onclick=()=>{D[+b.dataset.dw]=f.id;save();closeSheet();render();toast('Steht jetzt in der Leiste')})})}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="fnCard"]');if(el)fnCard(el.dataset.fn)});

/* ---------- Neu in dieser Version: einmal zeigen, wenn sich etwas Wichtiges geändert hat ---------- */
const NEU=[{id:'start',t:'Neu: Deine Startseite gehört dir',p:['<b>Startseite einrichten:</b> Symbole und Widgets verschieben, entfernen oder neue holen – ganz unten auf „Startseite anpassen“ oder lang drücken. Deine bisherige Seite ist die Vorlage.','<b>„Mehr“ heißt jetzt „Alles“:</b> Dort steht jede Funktion, mit Suche und kurzer Erklärung.','<b>Dringend:</b> Was eine Frist hat und fällig ist, steht in einer Zeile ganz oben.','<b>Leiste unten:</b> Die mittleren Plätze belegst du selbst.'],go:['seEdit','Startseite anpassen']},
 {id:'tempo',t:'Neu: Einführung in deinem Tempo',p:['<b>Zwei Tempos:</b> Alles „in einem Rutsch“ einrichten – oder „jeden Tag ein bisschen“, mit höchstens einer kleinen Frage am Tag.','<b>Antippen statt eintippen:</b> Fristen, Verträge und Gewohnheiten wählst du aus Listen. Fehlt noch etwas, fragt Kleinkram später nach.','<b>Fragezeichen oben:</b> Es erklärt in jedem Bereich, was du dort tun kannst.','Bei dir ändert sich nichts von allein. Einschalten kannst du alles unter Alles → „Einführung & Tempo“.'],go:['tempo','Ansehen']},
 {id:'stapel',t:'Neu: Papier-Stapel',p:['<b>Erst fotografieren, später sortieren:</b> Leg alle Papiere nacheinander vor die Kamera – ohne etwas einzutippen. Durchgehen kannst du sie Blatt für Blatt, wann du magst.','<b>Kleinkram liest jedes Blatt</b> und erkennt Rechnung, Brief oder Dienstplan. Du prüfst und bestätigst.','<b>Vorschläge nach dem Scannen:</b> Nach einer Rechnung fragt Kleinkram, ob es sie als Vertrag oder die Garantie merken soll. Immer nur als Frage.'],go:['stapel','Stapel ansehen']},
 {id:'leiste',t:'Neu: Die Leiste steht jetzt links',p:['<b>Drei Ansichten:</b> schmal mit Namen unter jedem Symbol, breit mit Suche und allen Themen – oder ganz weg, dann hat der Inhalt die volle Breite.','<b>Umschalten:</b> „Menü“ klappt die Leiste auf, dort wählst du Schmal, Breit oder Weg. „Ausblenden“ unten in der Leiste schiebt sie weg, unten links holst du sie zurück.','<b>Deine Favoriten</b> stehen weiter zwischen „Start“ und „Alles“.','<b>In „Alles“</b> haben die Themen jetzt deutliche Überschriften.'],go:['lsBreit','Menü öffnen']}];
const neuListe=n=>`<ul class="neu-l">${n.p.map(x=>`<li>${x}</li>`).join('')}</ul>`;
/* Einmal nach einem Update. Solange die App gesperrt ist, wartet der Hinweis; nachlesen lässt er sich unter Alles → „Was ist neu?“ */
function neuZeigen(){if(!S.set.setupDone||document.getElementById('setupScr')||document.getElementById('weckerScr'))return;
 if(document.getElementById('lockScr')||$('#sheetHost').innerHTML){setTimeout(neuZeigen,2500);return}
 S.set.neu=S.set.neu||[];const U=NEU.filter(x=>!S.set.neu.includes(x.id));if(!U.length)return;U.forEach(x=>S.set.neu.push(x.id));save();
 const fuss='<p class="small muted" style="text-align:center;margin-top:10px">Zum Nachlesen: Alles → „Was ist neu?“</p>';
 /* mehrere Versionen übersprungen: alles Neue in einem Fenster statt bei jedem Start ein weiteres */
 if(U.length>1){sheet(`<div class="fc-head"><span class="fc-ic">${ic('gift',28)}</span><div class="grow"><div class="date-line">Kleinkram hat sich geändert</div><h2>Das ist neu</h2></div></div>${U.slice().reverse().map(n=>`<h3 class="neu-h">${n.t.replace(/^Neu: /,'')}</h3>${neuListe(n)}${n.go?`<button class="btn sm neu-go" data-act="${n.go[0]}">${n.go[1]}</button>`:''}`).join('')}<button class="btn block ghost" data-act="close" style="margin-top:16px">Später ansehen</button>${fuss}`);return}
 const n=U[0];
 sheet(`<div class="fc-head"><span class="fc-ic">${ic('gift',28)}</span><div class="grow"><div class="date-line">Kleinkram hat sich geändert</div><h2>${n.t}</h2></div></div>${neuListe(n)}<div class="stack">${n.go?`<button class="btn pri block" data-act="${n.go[0]}">${n.go[1]}</button>`:''}<button class="btn block ghost" data-act="close">Später ansehen</button></div>${fuss}`)}
function neuAlles(){sheet(`<div class="fc-head"><span class="fc-ic">${ic('gift',28)}</span><div class="grow"><div class="date-line">Kleinkram</div><h2>Was ist neu?</h2></div></div>${[...NEU].reverse().map(n=>`<h3 class="neu-h">${n.t.replace(/^Neu: /,'')}</h3>${neuListe(n)}`).join('')}<button class="btn block" data-act="close">Schließen</button>`)}
const neuAlleGesehen=()=>{S.set.neu=NEU.map(x=>x.id)};
