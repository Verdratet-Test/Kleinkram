/* Kleinkram · Einführung in zwei Tempos
   „In einem Rutsch“: Thema für Thema antippen, was zutrifft – jeder Schritt lässt sich überspringen.
   „Jeden Tag ein bisschen“: mit einer einzigen Sache anfangen, einfache Startseite, höchstens eine Frage am Tag.
   Beide benutzen dieselben Bausteine: Antippen statt Eintippen (Fristen, Verträge, Gewohnheiten); halbe Einträge sind erlaubt.
   Dazu: Widgets „Frage des Tages“ und „Erste Schritte“, Erklärung beim ersten Öffnen einer Funktion, Fenster „Einführung & Tempo“.
   Es gibt keine Prozent-Anzeige und kein „unvollständig“ – was fehlt, fragt Kleinkram irgendwann nach. */
"use strict";

Object.assign(IC,{
 car:'<path d="M5 16.5h14M4 16.5v-3.2a2 2 0 01.5-1.3L6 10l1.3-3.6A2 2 0 019.200 5h5.600a2 2 0 011.900 1.400L18 10l1.500 2a2 2 0 01.500 1.300v3.200M6 10h12M6.500 16.500V18M17.500 16.500V18"/><circle cx="7.800" cy="13.300" r=".9"/><circle cx="16.200" cy="13.300" r=".9"/>',
 key:'<circle cx="8" cy="15.500" r="4"/><path d="M11 12.500l9-9M16.500 7l2.500 2.500M14 9.500l2 2"/>',
 people:'<circle cx="9" cy="8.500" r="3"/><path d="M3.500 19.500a5.500 5.500 0 0111 0"/><circle cx="17" cy="10" r="2.200"/><path d="M16.500 14.300a4.300 4.300 0 014.500 4.700"/>',
 paw:'<circle cx="7" cy="10" r="1.500"/><circle cx="10.300" cy="6.500" r="1.500"/><circle cx="13.700" cy="6.500" r="1.500"/><circle cx="17" cy="10" r="1.500"/><path d="M8.200 16.800c0-2.300 1.700-4.300 3.800-4.300s3.800 2 3.800 4.300c0 1.300-1 2.200-2.200 2.200-.700 0-1.100-.300-1.600-.300s-.900.300-1.600.300c-1.200 0-2.200-.900-2.200-2.200z"/>',
 moon:'<path d="M20 14.200A8 8 0 019.800 4a7 7 0 1010.200 10.200z"/>',
 sprout:'<path d="M12 20v-8M12 12c0-3.300-2.300-5.500-6-5.500 0 3.500 2.300 5.500 6 5.500zM12 15c0-2.800 2-5 6-5 0 3-2 5-6 5z"/>'});

/* ---------- Zustand ----------
   S.intro = { leben:{auto,miete,…}, wahl:{fr,ve,ro} (im Rutsch angetippt, noch nicht angelegt), rutsch:{step,abbr,fertig},
               fragen:{id:{a,d,n}}, frageTag, gesehen:{fnId:1}, alt (bisherige Nutzer: keine Erklärung beim ersten Öffnen), esFertig } */
let INTRO=null;   /* läuft gerade: {zurueck()} für die Zurück-Taste */
function intro(){if(!S.intro||typeof S.intro!=='object'){S.intro={};if(S.set.setupDone&&!INTRO)S.intro.alt=true}const I=S.intro;I.leben=I.leben||{};I.fragen=I.fragen||{};I.gesehen=I.gesehen||{};return I}

/* ---------- Angebote zum Antippen ---------- */
const LEBEN=[['auto','car','Auto oder Motorrad'],['miete','key','Mietwohnung'],['eigentum','home','Eigene Wohnung oder Haus'],['vermiete','coins','Ich vermiete'],
 ['gewerbe','case','Nebengewerbe'],['schicht','moon','Schicht- oder Bereitschaftsdienst'],['kinder','people','Kinder'],['tier','paw','Haustier']];
/* rec: [Titel, Bereich, alle x Monate, Vorlauf in Tagen, Stichtag MM-TT oder null, Folgekosten] · abl: Art aus ABL (braucht Monat und Jahr) */
const FRISTEN=[
 {id:'steuer',ic:'percent',t:'Steuererklärung',s:'jedes Jahr bis 31. Juli',rec:[['Steuererklärung {vorjahr} abgeben','verwaltung',12,120,'07-31',{eur:25,note:'Verspätungszuschlag je Monat (mind.)'}]]},
 {id:'perso',ic:'id',t:'Personalausweis',s:'läuft nach zehn Jahren ab',abl:'perso'},
 {id:'pass',ic:'id',t:'Reisepass',s:'für viele Reisen sechs Monate Restlaufzeit nötig',abl:'pass'},
 {id:'tuev',ic:'car',t:'TÜV / Hauptuntersuchung',s:'Monat und Jahr stehen auf der Plakette',abl:'tuev',wenn:'auto'},
 {id:'reifen',ic:'car',t:'Reifenwechsel',s:'im April und im Oktober',wenn:'auto',rec:[['Sommerreifen aufziehen','privat',12,21,'04-15'],['Winterreifen aufziehen','privat',12,21,'10-15',{eur:60,note:'Bußgeld bei Glätte ohne Winterreifen'}]]},
 {id:'kfzvers',ic:'shield',t:'Kfz-Versicherung vergleichen',s:'Stichtag zum Wechseln: 30. November',wenn:'auto',rec:[['Kfz-Versicherung vergleichen (Stichtag 30.11.)','privat',12,21,'11-30']]},
 {id:'zaehler',ic:'gauge',t:'Zähler ablesen',s:'zum Jahresende',wenn:['miete','eigentum'],rec:[['Stromzähler ablesen','verwaltung',12,10,'12-31']]},
 {id:'rauch',ic:'bell',t:'Rauchmelder testen',s:'einmal im Jahr',wenn:['miete','eigentum'],rec:[['Rauchmelder testen','privat',12,14,null]]},
 {id:'heizung',ic:'home',t:'Heizungswartung',s:'einmal im Jahr',wenn:'eigentum',rec:[['Heizungswartung beauftragen','verwaltung',12,30,null]]},
 {id:'kindpass',ic:'people',t:'Ausweis oder Pass des Kindes',s:'läuft schneller ab als bei Erwachsenen',abl:'pass',wer:'Kind',wenn:'kinder'},
 {id:'tierarzt',ic:'paw',t:'Tierarzt: Impfung und Kontrolle',s:'einmal im Jahr',wenn:'tier',rec:[['Tierarzt: Impfung und Kontrolle','privat',12,21,null]]},
 {id:'zahn',ic:'cal',t:'Zahnarzt-Kontrolle',s:'alle sechs Monate',rec:[['Zahnarzt-Kontrolle','privat',6,21,null]]},
 {id:'abos',ic:'contract',t:'Verträge und Abos durchsehen',s:'einmal im Jahr: Was brauche ich noch?',rec:[['Verträge und Abos durchsehen','verwaltung',12,14,null]]}];
/* [Art aus CT, Name, nur wenn …] */
const VERTR=[['handy','Handy'],['internet','Internet / Festnetz'],['strom','Strom'],['gas','Gas'],['versicherung','Haftpflichtversicherung'],['versicherung','Hausratversicherung'],
 ['kfz','Kfz-Versicherung','auto'],['abo','Streaming / Abo'],['fitness','Fitnessstudio'],['zeitung','Zeitung / Zeitschrift'],['kredit','Kredit / Leasing']];
/* [Titel, Rhythmus, alle x Tage, Verknüpfung] */
const ROUT=[['Bett machen','daily'],['10 Minuten aufräumen','daily'],['Post öffnen','daily',1,'docs'],['Rechnungen prüfen und ggf. überweisen','days',3,'unpaid'],
 ['Dokumente einräumen','weekly',7,'docs'],['10 Seiten lesen','daily'],['Kurz an die frische Luft','daily']];
const fristPasst=(f,L)=>!f.wenn||[].concat(f.wenn).some(k=>L&&L[k]);

/* Monat und Jahr statt eines genauen Datums: steht auf jedem Ausweis und jeder Plakette, mehr braucht die Erinnerung nicht */
function myPick(id,ym){const y0=+today().slice(0,4),[y,m]=String(ym||'').split('-');
 return`<span class="in-my"><select class="inp" data-my="${id}" data-t="m" aria-label="Monat"><option value="">Monat</option>${MON.map((n,i)=>`<option value="${pad(i+1)}"${m===pad(i+1)?' selected':''}>${n}</option>`).join('')}</select>
 <select class="inp" data-my="${id}" data-t="j" aria-label="Jahr"><option value="">Jahr</option>${Array.from({length:13},(_,i)=>y0-1+i).map(j=>`<option${+y===j?' selected':''}>${j}</option>`).join('')}</select></span>`}
function myLesen(root,id){const q=t=>root.querySelector(`[data-my="${id}"][data-t="${t}"]`),m=q('m'),j=q('j');return m&&j&&m.value&&j.value?`${j.value}-${m.value}`:''}
/* Ausweise: erster Tag des Monats (lieber zu früh erinnern), TÜV: letzter Tag (die Plakette gilt bis Monatsende) */
function myDatum(ym,ende){if(!/^\d{4}-\d{2}$/.test(ym||''))return'';const[y,m]=ym.split('-').map(Number);return ende?iso(new Date(y,m,0)):`${y}-${pad(m)}-01`}

/* ---------- Anlegen (nie doppelt; halbe Einträge sind erlaubt) ---------- */
function einRec(title,cat,every,lead,md,cost){if(S.recurring.some(r=>r.title===title))return false;const t=today(),y=+t.slice(0,4);let next;
 if(md){next=`${y}-${md}`;if(next<t)next=`${y+1}-${md}`}else next=addMonths(t,every);
 S.recurring.push({id:uid(),title,cat,every,next,lead,cost:cost?{...cost}:null,lastGen:null});return true}
function einAbl(art,ym,wer){wer=wer||'Ich';const L=abls(),d=myDatum(ym,art==='tuev'),a=L.find(x=>x.art===art&&(x.wer||'Ich')===wer);
 if(a){if(!a.datum&&d){a.datum=d;a.lastGen=null;return true}return false}
 L.push({id:uid(),art,name:'',wer,datum:d,vorlauf:''});return true}
function einFrist(id,ym){const f=FRISTEN.find(x=>x.id===id);if(!f)return 0;let n=0;if(f.abl&&einAbl(f.abl,ym,f.wer))n++;(f.rec||[]).forEach(r=>{if(einRec(r[0],r[1],r[2],r[3],r[4],r[5]))n++});return n}
function einVertrag(i){const v=VERTR[i];if(!v)return false;const C=S.contracts=S.contracts||[];if(C.some(c=>String(c.name||'').toLowerCase()===v[1].toLowerCase()))return false;const d=CT[v[0]];
 C.push({id:uid(),name:v[1],anbieter:'',typ:v[0],betrag:0,intervall:1,beginn:'',laufzeit:d[1],modus:d[2],verl:d[3],frist:d[4],fristU:d[5],vnr:'',knr:'',notiz:'',lead:45,offen:true});return true}
function einRoutine(i){const r=ROUT[i];if(!r||S.routines.some(x=>x.title===r[0]))return false;S.routines.push({id:uid(),title:r[0],pflicht:true,days:[],freq:r[1],n:r[2]||1,wd:0,time:'',link:r[3]||null});return true}
const hatRec=re=>S.recurring.some(r=>re.test(r.title));
const hatAbl=(art,wer)=>abls().some(a=>a.art===art&&(a.wer||'Ich')===(wer||'Ich'));
const ablName=a=>(a.name||ABL[a.art][0])+(a.wer&&a.wer!=='Ich'?` (${a.wer})`:'');

/* ---------- Listen zum Antippen: dieselben Zeilen in der Einführung und in den Fenstern ---------- */
const wahlZeile=(k,id,icn,t,sub,on)=>`<button type="button" class="su-mod${on?' on':''}" data-w="${k}:${id}" aria-pressed="${on?'true':'false'}"><span class="su-ic">${ic(icn,22)}</span><span class="grow"><b>${esc(t)}</b>${sub?`<span class="small muted">${esc(sub)}</span>`:''}</span><span class="su-ck">${ICON.check}</span></button>`;
function wahlHtml(k,sel,L){
 if(k==='ve')return`<div class="su-mods">${VERTR.map((v,i)=>!v[2]||(L&&L[v[2]])||!L?wahlZeile('ve',i,'contract',v[1],CT[v[0]][0]!==v[1]?CT[v[0]][0]:'',i in sel):'').join('')}</div>`;
 if(k==='ro')return`<div class="su-mods">${ROUT.map((r,i)=>wahlZeile('ro',i,'repeat',r[0],r[1]==='daily'?'täglich':r[1]==='days'?`alle ${r[2]} Tage`:'einmal pro Woche',i in sel)).join('')}</div>`;
 const F=FRISTEN.filter(f=>(k==='ab'?!!f.abl&&!f.wer:true)&&(k==='ab'||!L||fristPasst(f,L)));
 return`<div class="su-mods">${F.map(f=>wahlZeile(k,f.id,f.ic,f.t,f.s,f.id in sel)+(f.abl&&f.id in sel?`<div class="in-my-w"><span class="small muted">${f.abl==='tuev'?'Fällig im':'Gültig bis'}</span>${myPick(f.id,sel[f.id])}<span class="small muted in-my-h">Gerade nicht zur Hand? Leer lassen – Kleinkram fragt später noch einmal.</span></div>`:'')).join('')}</div>`}
/* bindet eine Liste: Antippen schaltet um, Monat/Jahr wird sofort gemerkt; neu() zeichnet nach dem Umschalten neu */
function wahlBind(root,sel,neu){root.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{const id=b.dataset.w.split(':')[1];if(id in sel)delete sel[id];else sel[id]='';haptic(8);neu()});
 root.querySelectorAll('[data-my]').forEach(s=>s.onchange=()=>{const id=s.dataset.my;if(id in sel)sel[id]=myLesen(root,id)})}
function wahlAnlegen(k,sel){let n=0;Object.keys(sel).forEach(id=>{if(k==='ve'){if(einVertrag(+id))n++}else if(k==='ro'){if(einRoutine(+id))n++}else n+=einFrist(id,sel[id])});return n}
const WAHLTXT={fr:['Woran soll Kleinkram dich erinnern?','Antippen genügt – die üblichen Termine kennt Kleinkram schon.'],ab:['Welche Ausweise und Prüftermine?','Monat und Jahr genügen. Gespeichert wird nur das Datum, keine Nummer.'],
 ve:['Welche Verträge laufen bei dir?','Nur antippen. Beginn und Laufzeit trägst du nach, wenn du den Vertrag zur Hand hast.'],ro:['Kleine Gewohnheiten','Zwei oder drei reichen. Lieber eine Routine, die bleibt.']};
function wahlSheet(k){const sel={},L=intro().leben,hatL=Object.keys(L).some(x=>L[x]);
 sheet(`<h2>${WAHLTXT[k][0]}</h2><p class="small muted">${WAHLTXT[k][1]}</p><div id="wL"></div><div class="w-fuss"><button type="button" class="btn pri block" id="wOk" disabled>Merken</button></div>`,s=>{
  const lesen=()=>s.querySelectorAll('[data-my][data-t="m"]').forEach(x=>{const id=x.dataset.my;if(id in sel)sel[id]=myLesen(s,id)});
  const zeig=()=>{lesen();s.querySelector('#wL').innerHTML=wahlHtml(k,sel,k==='fr'&&hatL?L:null);s.querySelector('#wOk').disabled=!Object.keys(sel).length;wahlBind(s,sel,zeig)};
  zeig();
  s.querySelector('#wOk').onclick=()=>{lesen();const n=wahlAnlegen(k,sel);save();closeSheet();render();toast(n?`${n===1?'Ein Eintrag':n+' Einträge'} gemerkt`:'Das stand schon alles drin.')}})}

/* ---------- Die Einführung ---------- */
function introBack(){return!!(INTRO&&document.getElementById('setupScr')&&INTRO.zurueck())}
function introBeginn(){const I=intro();
 if(!S.set.setupDone&&I.rutsch&&I.rutsch.step&&!I.rutsch.fertig){I.rutsch.abbr=(I.rutsch.abbr||0)+1;save();return introWieder()}
 introStart({})}
/* legt an, was im Rutsch angetippt wurde; was gezeigt, aber nicht angetippt wurde, fragt Kleinkram nicht noch einmal */
function introAnwenden(){const I=intro(),W=I.wahl||{},n={fr:0,ve:0,ro:0},t=today();
 n.fr=wahlAnlegen('fr',W.fr||{});n.ve=wahlAnlegen('ve',W.ve||{});n.ro=wahlAnlegen('ro',W.ro||{});
 (I.gezeigt||[]).forEach(id=>{if(!I.fragen[id])I.fragen[id]={a:'nein',d:t}});
 I.wahl={fr:{},ve:{},ro:{}};I.gezeigt=[];return n}
function introStartseite(art){S.start=startVorlage(art);const it=S.start.pages[0].items;
 if(art==='voll'){it.unshift(stW('schritte','g'),stW('frage','b'));if(intro().leben.schicht&&mod('kalender')&&!it.some(x=>x.k==='a'&&x.id==='plan')){const i=it.findIndex(x=>x.k==='a');it.splice(i<0?it.length:i,0,stA('plan'))}}
 UI.pg=0;if(typeof neuAlleGesehen==='function')neuAlleGesehen()}
function introStart(o){o=o||{};const I=intro(),neu=!S.set.setupDone,alt=neu&&!!(S.tasks.length||S.events.length||S.docs.length);
 const da=document.getElementById('setupScr');da&&da.remove();
 const el=document.createElement('div');el.id='setupScr';document.body.appendChild(el);
 const W=I.wahl=I.wahl||{};W.fr=W.fr||{};W.ve=W.ve||{};W.ro=W.ro||{};I.gezeigt=I.gezeigt||[];
 let pfad=o.pfad||null;const eine={art:'',text:''};
 const VOR=o.again?[]:['hallo','name','tempo'],RU=['leben','fristen'].concat(mod('papier')?['vertraege']:[],['routinen'],CAP?['erinnern']:[],o.again?[]:['design'],['fertigR']),SA=['eine','fertigS'];
 const folge=()=>VOR.concat(pfad==='sanft'?SA:pfad==='rutsch'?RU:[]);
 let id=o.step&&folge().includes(o.step)?o.step:folge()[0];
 const nWahl=()=>Object.keys(W.fr).length+Object.keys(W.ve).length+Object.keys(W.ro).length;
 const gezeigt=(...ids)=>ids.forEach(x=>{if(!I.gezeigt.includes(x))I.gezeigt.push(x)});
 const T={
  hallo:()=>`<div class="in-hero">${ic('folder',40)}</div><h1>${alt?'Kleinkram ist gewachsen':'Willkommen bei Kleinkram'}</h1><p class="muted">${alt?'Damit du dich weiter zurechtfindest, gehen wir kurz durch, was du brauchst. An deinen Daten ändert sich nichts.':'Dein Alltag, deine Termine und dein Papierkram an einem Ort. Alles bleibt auf deinem Handy.'}</p>${typeof bvSprZeile==='function'?bvSprZeile('intro'):''}`,
  name:()=>`<h1>Wie heißt du?</h1><p class="muted">Damit Kleinkram dich begrüßen kann. Geht auch ohne.</p><input class="inp" id="suN" value="${esc(S.name||'')}" placeholder="Dein Vorname" autocomplete="given-name" style="font-size:1.2rem">`,
  tempo:()=>`<h1>Wie möchtest du anfangen?</h1><p class="muted">Beides führt zum selben Ziel. Wechseln kannst du jederzeit.</p><div class="in-tempi">
   <button type="button" class="in-tempo${pfad==='rutsch'?' on':''}" data-pfad="rutsch" aria-pressed="${pfad==='rutsch'}"><span class="in-t-ic">${ic('zap',26)}</span><span class="grow"><b>In einem Rutsch</b><span class="small muted">Etwa zehn Minuten. Wir gehen Thema für Thema durch, du tippst nur an, was auf dich zutrifft. Jeder Schritt lässt sich überspringen.</span></span><span class="su-ck">${ICON.check}</span></button>
   <button type="button" class="in-tempo${pfad==='sanft'?' on':''}" data-pfad="sanft" aria-pressed="${pfad==='sanft'}"><span class="in-t-ic">${ic('sprout',26)}</span><span class="grow"><b>Jeden Tag ein bisschen</b><span class="small muted">Du fängst mit einer einzigen Sache an. Kleinkram zeigt erst nur das Nötigste und stellt höchstens eine kleine Frage am Tag.</span></span><span class="su-ck">${ICON.check}</span></button></div>`,
  leben:()=>`<h1>Was gehört zu deinem Leben?</h1><p class="muted">Tipp an, was zutrifft. Danach schlägt Kleinkram nur vor, was zu dir passt.</p><div class="in-chips">${LEBEN.map(([k,i,t])=>`<button type="button" class="in-chip${I.leben[k]?' on':''}" data-leben="${k}" aria-pressed="${!!I.leben[k]}">${ic(i,22)}<span>${t}</span></button>`).join('')}</div>`,
  fristen:()=>`<h1>${WAHLTXT.fr[0]}</h1><p class="muted">${WAHLTXT.fr[1]}</p>${wahlHtml('fr',W.fr,I.leben)}`,
  vertraege:()=>`<h1>${WAHLTXT.ve[0]}</h1><p class="muted">${WAHLTXT.ve[1]}</p>${wahlHtml('ve',W.ve,I.leben)}`,
  routinen:()=>`<h1>Kleine Gewohnheiten?</h1><p class="muted">${WAHLTXT.ro[1]}</p>${wahlHtml('ro',W.ro)}`,
  erinnern:()=>`<h1>Soll Kleinkram sich melden?</h1><p class="muted">Als Benachrichtigung auf diesem Handy. Dafür geht nichts an fremde Server.</p>
   <label class="switch"><span>Morgens ein kurzer Überblick<br><span class="small muted">Erste Aufgabe und Termine des Tages</span></span><input type="checkbox" id="inBrief" ${S.set.brief?'checked':''}></label>
   <label class="f">Uhrzeit<input class="inp" type="time" id="inBriefT" value="${esc(S.set.briefTime||'07:00')}"></label>
   <label class="switch"><span>An Termine und Fälliges erinnern</span><input type="checkbox" id="inRemind" ${S.set.remind?'checked':''}></label>
   <p class="small muted">Beim Weitergehen fragt Android einmal, ob Kleinkram Benachrichtigungen zeigen darf.</p>`,
  design:()=>`<h1>Wähl dein Design</h1><p class="muted">Kannst du jederzeit unter Alles → Darstellung wechseln.</p>${skinPicker()}`,
  fertigR:()=>{const f=Object.keys(W.fr).length,v=Object.keys(W.ve).length,r=Object.keys(W.ro).length,L=[];
   if(f)L.push(`${f===1?'eine Frist':f+' Fristen'} – Kleinkram erinnert rechtzeitig`);if(v)L.push(`${v===1?'ein Vertrag':v+' Verträge'} – Einzelheiten trägst du nach`);if(r)L.push(`${r===1?'eine Gewohnheit':r+' Gewohnheiten'} zum Abhaken`);
   return`<div class="in-hero ok">${ic('check',40)}</div><h1>Geschafft${S.name?', '+esc(S.name):''}!</h1>${L.length?`<p class="muted">Das merkt sich Kleinkram jetzt:</p><ul class="in-sum">${L.map(x=>`<li>${x}</li>`).join('')}</ul>`:'<p class="muted">Du hast alles übersprungen – völlig in Ordnung. Nichts davon ist weg, du findest es unter „Alles“.</p>'}
   <p class="muted">${o.again?'Du findest alles an seinem Platz – die Suche unter „Alles“ hilft.':'Auf deiner Startseite warten fünf kleine erste Schritte. Mehr musst du heute nicht tun.'}</p>`},
  eine:()=>`<h1>Womit fangen wir an?</h1><p class="muted">Eine einzige Sache genügt.</p><div class="opt">${[['aufgabe','Etwas, das ich vor mir herschiebe','Kleinkram hilft dir, damit anzufangen.'],mod('papier')?['rechnung','Eine Rechnung oder ein Brief, der herumliegt','Foto machen – den Rest liest Kleinkram.']:null,mod('papier')&&typeof stapelSheet==='function'?['stapel','Ein ganzer Stapel Papier','Erst nur abfotografieren – sortiert wird später, Blatt für Blatt.']:null,mod('kalender')?['termin','Ein Termin, den ich nicht vergessen darf','']:null,['nichts','Ich schaue mich erst mal um','']].filter(Boolean).map(([k,t,s])=>`<button type="button" class="${eine.art===k?'on':''}" data-eine="${k}" aria-pressed="${eine.art===k}">${t}${s?`<small>${s}</small>`:''}</button>`).join('')}</div>
   ${eine.art==='aufgabe'?`<label class="f">Was ist es?<input class="inp" id="inEine" value="${esc(eine.text)}" placeholder="z. B. Steuererklärung, Zahnarzt anrufen" autocomplete="off"></label><p class="small muted">Ein Stichwort reicht.</p>`:eine.art==='termin'?`<label class="f">Welcher Termin?<input class="inp" id="inEine" value="${esc(eine.text)}" placeholder="z. B. Zahnarzt Freitag 14 Uhr" autocomplete="off"></label><p class="small muted">Schreib ihn, wie du ihn sagen würdest.</p>`:''}`,
  fertigS:()=>`<div class="in-hero ok">${ic('sprout',40)}</div><h1>Das war’s schon${S.name?', '+esc(S.name):''}.</h1><p class="muted">Deine Startseite zeigt jetzt nur das Nötigste. Einmal am Tag stellt Kleinkram dir eine kleine Frage – so füllt sich alles nach und nach, ohne dass du dich hinsetzen musst.</p><p class="muted">Überspringen geht immer. Und wenn du mehr willst: Unter „Alles“ steht jede Funktion.</p>`};
 const wahlStufe=()=>id==='leben'?LEBEN.some(x=>I.leben[x[0]]):id==='fristen'?Object.keys(W.fr).length>0:id==='vertraege'?Object.keys(W.ve).length>0:id==='routinen'?Object.keys(W.ro).length>0:null;
 const lesen=()=>{const n=el.querySelector('#suN');if(n)S.name=n.value.trim();const e=el.querySelector('#inEine');if(e)eine.text=e.value.trim();
  el.querySelectorAll('[data-my][data-t="m"]').forEach(x=>{const k=x.dataset.my;if(k in W.fr)W.fr[k]=myLesen(el,k)})};
 const merken=()=>{if(pfad==='rutsch'&&RU.includes(id)&&!o.again){I.rutsch=I.rutsch||{};I.rutsch.step=id}save()};
 const zeichne=(oben)=>{const F=folge(),i=F.indexOf(id),teil=VOR.includes(id)?VOR:(pfad==='sanft'?SA:RU),ti=teil.indexOf(id),letzte=id==='fertigR'||id==='fertigS',w=wahlStufe(),y=el.scrollTop;
  el.innerHTML=`<div class="su-box"><div class="in-top"><div class="su-dots" aria-hidden="true">${teil.length>1&&id!=='hallo'?teil.map((_,k)=>`<i class="${k===ti?'on':k<ti?'done':''}"></i>`).join(''):''}</div>${RU.includes(id)&&!letzte&&pfad==='rutsch'?'<button type="button" class="in-spaeter" id="inSp">Später weitermachen</button>':''}</div>
   <div class="su-body">${T[id]()}</div>
   <div class="su-foot">${i>0?'<button type="button" class="btn ghost" id="suB">Zurück</button>':'<span></span>'}<button type="button" class="btn pri" id="suF" ${id==='tempo'&&!pfad?'disabled':''}>${letzte?'Los geht’s':id==='hallo'?'Starten':w===false?'Überspringen':'Weiter'}</button></div></div>`;
  el.scrollTop=oben?0:y;
  el.querySelectorAll('[data-pfad]').forEach(b=>b.onclick=()=>{lesen();pfad=b.dataset.pfad;haptic(8);zeichne()});
  el.querySelectorAll('[data-leben]').forEach(b=>b.onclick=()=>{const k=b.dataset.leben;I.leben[k]=!I.leben[k];haptic(8);zeichne()});
  el.querySelectorAll('[data-eine]').forEach(b=>b.onclick=()=>{lesen();eine.art=b.dataset.eine;zeichne();const e=el.querySelector('#inEine');e&&setTimeout(()=>e.focus(),60)});
  if(id==='fristen')wahlBind(el,W.fr,zeichne);if(id==='vertraege')wahlBind(el,W.ve,zeichne);if(id==='routinen')wahlBind(el,W.ro,zeichne);
  if(id==='design')bindSkinPicker(el);
  const n=el.querySelector('#suN');n&&oben&&setTimeout(()=>n.focus(),100);
  el.querySelector('#suF').onclick=weiter;const b=el.querySelector('#suB');b&&(b.onclick=()=>zurueck());const sp=el.querySelector('#inSp');sp&&(sp.onclick=spaeter)};
 const zurueck=()=>{const F=folge(),i=F.indexOf(id);if(i<=0)return false;lesen();id=F[i-1];merken();zeichne(true);return true};
 const stufeFertig=()=>{  /* was dieser Schritt festlegt */
  if(id==='leben'&&LEBEN.some(x=>I.leben[x[0]])){LEBEN.forEach(([k])=>{I.leben[k]=!!I.leben[k]});
   if(I.leben.vermiete)S.set.mods.haus=true;else if(neu&&!(S.objects||[]).length)S.set.mods.haus=false;if(I.leben.gewerbe)S.set.mods.gewerbe=true;
   gezeigt('auto','wohnen','vermiete','gewerbe')}
  if(id==='fristen'&&Object.keys(W.fr).length)gezeigt('steuer','perso','zahn',...(I.leben.auto?['tuev','reifen','kfzvers']:[]),...(I.leben.miete||I.leben.eigentum?['zaehler']:[]));
  if(id==='vertraege'&&Object.keys(W.ve).length)gezeigt('vertraege');
  if(id==='routinen'&&Object.keys(W.ro).length)gezeigt('routine');
  if(id==='erinnern'){const b=el.querySelector('#inBrief').checked,r=el.querySelector('#inRemind').checked;S.set.brief=b;S.set.briefTime=el.querySelector('#inBriefT').value||'07:00';S.set.remind=r;gezeigt('erinnern','brief');
   if((b||r)&&CAP){try{CapP('LocalNotifications').requestPermissions().catch(()=>{})}catch(e){}}}};
 const weiter=()=>{lesen();
  if(id==='eine'&&!eine.art){toast('Tipp eine der Möglichkeiten an.');return}
  stufeFertig();const F=folge(),i=F.indexOf(id);if(i<F.length-1){id=F[i+1];merken();zeichne(true);return}
  fertig()};
 const schluss=()=>{INTRO=null;el.remove();render();scheduleAll()};
 const fertig=()=>{const sanft=pfad==='sanft';
  if(sanft){S.set.tempo='sanft';S.set.einfach=true;if(neu&&!alt){S.set.dock=['aufgaben'];S.set.freizeit=false}
   if(eine.art==='aufgabe'&&eine.text){S.tasks.push({id:uid(),title:eine.text,cat:'privat',due:null,created:today(),postponed:0,started:false,done:null,steps:[],cost:null,bundle:'',buddy:null});pts(2,'Eingetragen statt im Kopf behalten')}
   introAnwenden();if(neu||!S.start)introStartseite('einfach');else if(!stPages().some(p=>stHat('w','frage',p)))stPages()[0].items.unshift(stW('frage','b'))}
  else{S.set.tempo='rutsch';if(neu)S.set.einfach=false;introAnwenden();I.rutsch=Object.assign(I.rutsch||{},{fertig:today(),step:''});if(neu||!S.start)introStartseite('voll')}
  S.set.setupDone=true;save();schluss();
  if(sanft&&eine.art==='rechnung')setTimeout(()=>fnOpen('scan'),250);
  if(sanft&&eine.art==='stapel')setTimeout(()=>fnOpen('stapel'),250);
  if(sanft&&eine.art==='termin'){quickSheet();if(eine.text)setTimeout(()=>{const q=$('#qIn');if(q){q.value=eine.text;q.dispatchEvent(new Event('input'))}},80)}};
 /* „Später weitermachen“: Angetipptes bleibt, die App ist sofort benutzbar; beim zweiten Mal bietet Kleinkram das langsame Tempo an */
 const spaeter=()=>{lesen();stufeFertig();introAnwenden();S.set.tempo='rutsch';if(neu)S.set.einfach=false;
  if(!o.again){I.rutsch=I.rutsch||{};I.rutsch.step=id;I.rutsch.abbr=(I.rutsch.abbr||0)+1}
  if(neu||!S.start)introStartseite('voll');S.set.setupDone=true;save();schluss();
  if(!o.again&&I.rutsch.abbr>=2)setTimeout(sanftAngebot,350);else toast(o.again?'Gemerkt. Weiter geht es jederzeit unter Alles → Einführung & Tempo.':'In Ordnung. Weiter geht es über „Erste Schritte“ auf der Startseite.')};
 INTRO={zurueck};merken();zeichne(true)}
/* Nach einem Abbruch mitten im Rutsch (App geschlossen): weitermachen, langsamer angehen oder erst mal in die App */
function introWieder(){const I=intro(),da=document.getElementById('setupScr');da&&da.remove();const el=document.createElement('div');el.id='setupScr';document.body.appendChild(el);INTRO={zurueck:()=>false};
 el.innerHTML=`<div class="su-box"><div class="su-body"><div class="in-hero">${ic('spark',40)}</div><h1>Schön, dass du wieder da bist${S.name?', '+esc(S.name):''}</h1><p class="muted">Du warst mitten in der Einrichtung. Was du schon angetippt hast, ist noch da.</p>
  <div class="stack"><button type="button" class="btn pri block" id="wWeiter">Weitermachen, wo ich war</button>
  ${(I.rutsch.abbr||0)>=2?`<div class="in-angebot"><b>Oder lieber langsamer?</b><p class="small muted">Jeden Tag ein bisschen: Du fängst mit einer einzigen Sache an, und Kleinkram stellt höchstens eine kleine Frage am Tag.</p><button type="button" class="btn block" id="wSanft">Langsam angehen</button></div>`:''}
  <button type="button" class="btn block ghost" id="wSpaeter">Später – erst mal in die App</button></div></div></div>`;
 el.querySelector('#wWeiter').onclick=()=>introStart({pfad:'rutsch',step:I.rutsch.step});
 const s=el.querySelector('#wSanft');s&&(s.onclick=()=>{introAnwenden();introStart({pfad:'sanft',step:'eine'})});
 el.querySelector('#wSpaeter').onclick=()=>{introAnwenden();S.set.tempo='rutsch';S.set.einfach=false;if(!S.start)introStartseite('voll');S.set.setupDone=true;save();INTRO=null;el.remove();render();scheduleAll();toast('Weiter geht es über „Erste Schritte“ auf der Startseite.')}}
/* Ist die Startseite noch so, wie die Einführung sie angelegt hat? Nur dann darf sie ungefragt gegen die einfache getauscht werden. */
function introUnberuehrt(){try{const P=S.start.pages;if(P.length!==1)return false;const sig=L=>L.filter(i=>!(i.k==='a'&&i.id==='plan')).map(i=>i.k+i.id+(i.sz||'')).join();
  const v=startVorlage('voll').pages[0].items;v.unshift(stW('schritte','g'),stW('frage','b'));return sig(P[0].items)===sig(v)}catch(e){return false}}
function sanftAngebot(){const frisch=introUnberuehrt();sheet(`<div class="fc-head"><span class="fc-ic">${ic('sprout',28)}</span><div class="grow"><div class="date-line">Kein Stress</div><h2>Sollen wir es langsamer angehen?</h2></div></div>
 <p class="muted">Statt alles auf einmal: Kleinkram stellt dir höchstens eine kleine Frage am Tag. So füllt sich alles nach und nach.</p><p class="small muted">${frisch?'Deine Startseite und „Alles“ zeigen dann nur noch das Nötigste.':'„Alles“ zeigt dann zuerst nur das Wichtigste, und die Frage des Tages kommt oben auf deine Startseite. Deine Anordnung dort bleibt, wie sie ist.'} Was du schon angetippt hast, bleibt. Zurück geht es jederzeit unter Alles → „Einführung & Tempo“.</p>
 <div class="stack"><button class="btn pri block" id="saJa">Ja, jeden Tag ein bisschen</button><button class="btn block ghost" data-act="close">Nein, ich mache später weiter</button></div>`,s=>{
 s.querySelector('#saJa').onclick=()=>{S.set.tempo='sanft';S.set.einfach=true;
  if(frisch){S.set.dock=['aufgaben'];S.start=startVorlage('einfach');UI.pg=0}else{const P=stPages();P.forEach(p=>{p.items=p.items.filter(it=>!(it.k==='w'&&it.id==='frage'))});P[0].items.unshift(stW('frage','b'))}
  save();closeSheet();go('heute');toast('Gut. Die erste Frage steht auf deiner Startseite.')}})}

/* ---------- Frage des Tages: höchstens eine am Tag, jede Antwort ein Tipp ----------
   art: jn (Ja/Nein) · my (Monat/Jahr) · wahl (mehrere antippen) · opt (eine von mehreren) · geb (Name + Tag) · tun (jetzt etwas tun) */
const FRAGEN=[
 {id:'auto',q:'Hast du ein Auto oder Motorrad?',art:'jn',wenn:I=>I.leben.auto===undefined,ja:I=>{I.leben.auto=true},nein:I=>{I.leben.auto=false}},
 {id:'perso',q:'Bis wann gilt dein Personalausweis?',h:'„Gültig bis“ steht auf der Vorderseite. Monat und Jahr genügen.',art:'my',wenn:()=>mod('papier')&&!hatAbl('perso'),ok:(I,ym)=>{einAbl('perso',ym)}},
 {id:'tuev',q:'Wann ist der nächste TÜV fällig?',h:'Monat und Jahr stehen auf der Plakette am hinteren Kennzeichen.',art:'my',wenn:I=>!!I.leben.auto&&mod('papier')&&!hatAbl('tuev'),ok:(I,ym)=>{einAbl('tuev',ym)}},
 {id:'steuer',q:'Gibst du eine Steuererklärung ab?',art:'jn',jaL:'Ja, erinnere mich',wenn:()=>!hatRec(/steuererkl/i),ja:()=>{einFrist('steuer')}},
 {id:'vertraege',q:'Welche Verträge laufen bei dir?',h:'Nur antippen. Die Einzelheiten kommen später.',art:'wahl',wenn:()=>mod('papier')&&!(S.contracts||[]).length,opt:I=>VERTR.map((v,i)=>[i,v[1],v[2]]).filter(x=>!x[2]||I.leben[x[2]]),ok:(I,K)=>{K.forEach(i=>einVertrag(+i))}},
 {id:'wohnen',q:'Wie wohnst du?',art:'opt',wenn:I=>I.leben.miete===undefined&&I.leben.eigentum===undefined,opt:()=>[['miete','Zur Miete'],['eigentum','Im Eigentum'],['x','Anders']],ok:(I,k)=>{I.leben.miete=k==='miete';I.leben.eigentum=k==='eigentum'}},
 {id:'routine',q:'Welche kleine Gewohnheit würde dir guttun?',h:'Eine reicht.',art:'wahl',wenn:()=>!S.routines.length,opt:()=>ROUT.map((r,i)=>[i,r[0]]),ok:(I,K)=>{K.forEach(i=>einRoutine(+i))}},
 {id:'rechnung',q:'Liegt bei dir eine Rechnung oder ein Brief herum?',h:'Ein Foto genügt – Kleinkram liest den Rest.',art:'tun',tunL:'Jetzt fotografieren',neinL:'Gerade nicht',wenn:()=>mod('papier')&&!S.docs.length,tun:()=>fnOpen('scan')},
 {id:'stapel',q:'Liegt bei dir ein Stapel Papier herum?',h:'Erst nur abfotografieren – sortiert wird später, Blatt für Blatt.',art:'tun',tunL:'Jetzt abfotografieren',neinL:'Gerade nicht',wenn:()=>mod('papier')&&typeof stapelSheet==='function'&&!(S.stapel||[]).length&&S.docs.length<3,tun:()=>fnOpen('stapel')},
 {id:'erinnern',q:'Soll Kleinkram sich melden, wenn etwas fällig wird?',h:'Als Benachrichtigung auf diesem Handy.',art:'jn',wenn:()=>!!CAP&&!S.set.remind,ja:()=>{S.set.remind=true;try{CapP('LocalNotifications').requestPermissions().catch(()=>{})}catch(e){}scheduleAll()}},
 {id:'reifen',q:'Soll Kleinkram dich an den Reifenwechsel erinnern?',h:'Im April und im Oktober.',art:'jn',wenn:I=>!!I.leben.auto&&!hatRec(/reifen/i),ja:()=>{einFrist('reifen')}},
 {id:'geburtstag',q:'Wessen Geburtstag darfst du nicht vergessen?',art:'geb',wenn:()=>mod('kalender')&&!S.events.some(e=>e.kind==='geburtstag'),ok:(I,g)=>{const y=+today().slice(0,4);S.events.push({id:uid(),title:g.name,date:`${y}-${g.m}-${g.t}`,end:null,time:null,cat:'privat',repeat:'yearly',kind:'geburtstag',yearKnown:false})}},
 {id:'zaehler',q:'Soll Kleinkram dich Ende Dezember ans Zählerablesen erinnern?',art:'jn',wenn:I=>!!(I.leben.miete||I.leben.eigentum)&&!hatRec(/zähler/i),ja:()=>{einFrist('zaehler')}},
 {id:'kfzvers',q:'Soll Kleinkram dich im November an den Stichtag der Kfz-Versicherung erinnern?',h:'Bis zum 30. November kannst du meist wechseln.',art:'jn',wenn:I=>!!I.leben.auto&&!hatRec(/kfz/i),ja:()=>{einFrist('kfzvers')}},
 {id:'brief',q:'Möchtest du morgens um 7 Uhr einen kurzen Überblick?',h:'Erste Aufgabe und Termine des Tages als Benachrichtigung.',art:'jn',wenn:()=>!!CAP&&!S.set.brief,ja:()=>{S.set.brief=true;S.set.briefTime=S.set.briefTime||'07:00';try{CapP('LocalNotifications').requestPermissions().catch(()=>{})}catch(e){}scheduleAll()}},
 {id:'zahn',q:'Soll Kleinkram dich alle sechs Monate an die Zahnarzt-Kontrolle erinnern?',art:'jn',wenn:()=>!hatRec(/zahnarzt/i),ja:()=>{einFrist('zahn')}},
 {id:'vermiete',q:'Vermietest du eine Wohnung oder ein Haus?',art:'jn',wenn:I=>I.leben.vermiete===undefined&&!mod('haus'),ja:I=>{I.leben.vermiete=true;S.set.mods.haus=true},nein:I=>{I.leben.vermiete=false}},
 {id:'gewerbe',q:'Hast du ein Nebengewerbe?',art:'jn',wenn:I=>I.leben.gewerbe===undefined&&!mod('gewerbe'),ja:I=>{I.leben.gewerbe=true;S.set.mods.gewerbe=true},nein:I=>{I.leben.gewerbe=false}}];
function fragenOffen(){const I=intro(),t=today(),out=[];
 const offen=id=>{const a=I.fragen[id];return!a||(a.a==='skip'&&(a.n||1)<3&&diff(a.d,t)>=3)};
 FRAGEN.forEach(f=>{try{if(offen(f.id)&&f.wenn(I))out.push(f)}catch(e){}});
 /* halbe Einträge: was beim Antippen offen blieb, fragt Kleinkram hier nach */
 abls().forEach(a=>{if(!a.datum&&offen('abl-'+a.id))out.push({id:'abl-'+a.id,q:a.art==='tuev'?'Wann ist der nächste TÜV fällig?':`Bis wann gilt: ${ablName(a)}?`,h:a.art==='tuev'?'Monat und Jahr stehen auf der Plakette am hinteren Kennzeichen.':'Monat und Jahr genügen.',art:'my',ok:(I,ym)=>{a.datum=myDatum(ym,a.art==='tuev');a.lastGen=null}})});
 (S.contracts||[]).forEach(c=>{if(c.offen&&!c.cancelled&&offen('ver-'+c.id))out.push({id:'ver-'+c.id,q:`${c.name}: Hast du den Vertrag gerade zur Hand?`,h:'Mit Beginn und Laufzeit rechnet Kleinkram die Kündigungsfrist aus.',art:'tun',tunL:'Jetzt eintragen',neinL:'Später',tun:()=>contractSheet(c.id)})});
 if(S.set.einfach&&!out.length&&offen('alles')&&Object.keys(I.fragen).length>=4)out.push({id:'alles',q:'Du kennst dich inzwischen aus. Soll „Alles“ jetzt gleich jede Funktion zeigen?',art:'jn',jaL:'Ja, alles zeigen',neinL:'Noch nicht',ja:()=>{S.set.einfach=false}});
 return out}
function frageJetzt(){const I=intro();if(I.frageTag===today()&&!UI.fqMehr)return null;return fragenOffen()[0]||null}
function frageAntwort(a,wert){const I=intro(),f=frageJetzt();if(!f)return;const t=today(),alt=I.fragen[f.id];
 try{if(a==='ja'&&f.ja)f.ja(I);if(a==='nein'&&f.nein)f.nein(I);if(a==='ok'&&f.ok)f.ok(I,wert)}catch(e){try{console.error(e)}catch(x){}}
 I.fragen[f.id]=a==='skip'?{a:'skip',d:t,n:((alt&&alt.n)||0)+1}:{a,d:t};I.frageTag=t;UI.fqMehr=false;UI.fq=null;
 if(a!=='skip'&&a!=='nein')pts(2,'Frage des Tages beantwortet');save();render();
 if(a==='tun'&&f.tun)f.tun()}
function frageHtml(){const I=intro(),f=frageJetzt(),Q=UI.fq&&f&&UI.fq.id===f.id?UI.fq:(UI.fq=f?{id:f.id,sel:{}}:null);
 if(!f){if(I.frageTag!==today())return'';const mehr=fragenOffen().length;
  return`<section class="card fq fq-ok">${ic('check',20)}<span class="grow"><b>Das war’s für heute.</b><span class="small muted">${mehr?'Morgen kommt die nächste kleine Frage.':'Im Moment gibt es nichts mehr zu fragen.'}</span></span>${mehr?'<button type="button" class="btn sm ghost" data-act="fqMehr">Noch eine</button>':''}</section>`}
 let mitte='',knopf='';
 if(f.art==='jn')knopf=`<button type="button" class="btn pri" data-act="fqA" data-a="ja">${esc(f.jaL||'Ja')}</button><button type="button" class="btn" data-act="fqA" data-a="nein">${esc(f.neinL||'Nein')}</button>`;
 else if(f.art==='tun')knopf=`<button type="button" class="btn pri" data-act="fqA" data-a="tun">${esc(f.tunL)}</button><button type="button" class="btn" data-act="fqA" data-a="skip">${esc(f.neinL||'Heute nicht')}</button>`;
 else if(f.art==='my'){mitte=myPick('fq',Q.ym||'');knopf=`<button type="button" class="btn pri" data-act="fqOk">Merken</button>`}
 else if(f.art==='opt')mitte=`<div class="fq-chips">${f.opt(I).map(([k,l])=>`<button type="button" class="chip-btn" data-act="fqOpt" data-k="${k}">${esc(l)}</button>`).join('')}</div>`;
 else if(f.art==='wahl'){mitte=`<div class="fq-chips">${f.opt(I).map(([k,l])=>`<button type="button" class="chip-btn${Q.sel[k]?' on':''}" data-act="fqChip" data-k="${k}" aria-pressed="${!!Q.sel[k]}">${esc(l)}</button>`).join('')}</div>`;knopf=`<button type="button" class="btn pri" data-act="fqOk">Merken</button>`}
 else if(f.art==='geb'){mitte=`<input class="inp" id="fqName" placeholder="Name, z. B. Mama" value="${esc(Q.name||'')}" autocomplete="off"><span class="in-my"><select class="inp" id="fqT" aria-label="Tag"><option value="">Tag</option>${Array.from({length:31},(_,i)=>`<option value="${pad(i+1)}"${Q.t===pad(i+1)?' selected':''}>${i+1}.</option>`).join('')}</select><select class="inp" id="fqM" aria-label="Monat"><option value="">Monat</option>${MON.map((n,i)=>`<option value="${pad(i+1)}"${Q.m===pad(i+1)?' selected':''}>${n}</option>`).join('')}</select></span>`;knopf=`<button type="button" class="btn pri" data-act="fqOk">Merken</button>`}
 const nein=f.art==='jn'||f.art==='tun'||f.art==='opt'?'':`<button type="button" class="btn ghost" data-act="fqA" data-a="nein">${f.art==='my'?'Habe ich nicht':'Trifft nicht zu'}</button>`;
 return`<section class="card fq" data-fq="${f.id}"><div class="fq-k">${ic('help',15)}<span>Frage des Tages</span></div><h3 class="fq-q">${esc(f.q)}</h3>${f.h?`<p class="small muted">${esc(f.h)}</p>`:''}${mitte}
 <div class="fq-b">${knopf}${nein}${f.art==='tun'?'':'<button type="button" class="btn ghost fq-skip" data-act="fqA" data-a="skip">Heute nicht</button>'}</div></section>`}
WG.frage={t:'Frage des Tages',ic:'help',sz:['b'],auto:1,d:'Höchstens eine kleine Frage am Tag – jede Antwort ist ein Tipp, und Kleinkram füllt sich nach und nach.',r(){return frageHtml()}};

/* ---------- Erste Schritte: fünf kleine Aufgaben, die sich von selbst abhaken ---------- */
function schritteListe(){const I=intro(),L=[];
 if(S.set.tempo==='rutsch'&&I.rutsch&&I.rutsch.step&&!I.rutsch.fertig)L.push({id:'weiter',t:'Einrichtung fortsetzen',s:'Du warst mittendrin – es geht dort weiter, wo du aufgehört hast.',ok:false,extra:1});
 L.push({id:'fest',t:'Halte eine Sache fest',s:'Mit dem Plus: tippen, sprechen oder ein Foto.',ok:!!(S.tasks.length||S.events.length||(S.inbox||[]).length||(S.notizen||[]).length)},
  {id:'tun',t:'Fang etwas an – nur 5 Minuten',s:'Der Timer läuft, du machst nur den ersten kleinen Schritt.',ok:S.tasks.some(x=>x.started||x.done)||S.routines.some(r=>(r.days||[]).length>0)});
 if(mod('papier'))L.push({id:'foto',t:'Fotografiere eine Rechnung oder einen Brief',s:'Kleinkram liest Empfänger, Betrag und Frist.',ok:S.docs.length>0||(S.stapel||[]).length>0});
 else if(mod('kalender'))L.push({id:'termin',t:'Trag einen Termin ein',s:'So, wie du ihn sagen würdest.',ok:S.events.length>0});
 L.push({id:'frist',t:'Lass dich an eine Frist erinnern',s:'Ausweis, TÜV, Steuererklärung – antippen genügt.',ok:!!(abls().length||S.recurring.length||(S.contracts||[]).length)},
  {id:'start',t:'Richte dir die Startseite ein',s:'Verschieben, entfernen, Neues holen.',ok:!!(S.set.tips&&S.set.tips.start)});
 return L}
function schritteTun(id){switch(id){
 case'weiter':introStart({pfad:'rutsch',step:intro().rutsch.step,again:false});break;
 case'fest':case'termin':quickSheet();break;
 case'tun':{const R=ranked();if(R[0])focusMode(R[0].id);else{toast('Trag erst eine Sache ein – dann geht es mit fünf Minuten los.');quickSheet()}break}
 case'foto':fnOpen('scan');break;
 case'frist':wahlSheet('fr');break;
 case'start':stEdit(-1);break}}
WG.schritte={t:'Erste Schritte',ic:'flag',sz:['g'],d:'Fünf kleine Aufgaben zum Kennenlernen. Sie haken sich von selbst ab.',r(){const I=intro(),L=schritteListe(),Z=L.filter(x=>!x.extra),n=Z.filter(x=>x.ok).length;
  if(n===Z.length&&!L.some(x=>x.extra)){if(!I.esFertig){I.esFertig=today();setTimeout(()=>{pts(20,'Erste Schritte geschafft');save()},50)}
   return`<section class="card es es-fin">${ic('trophy',26)}<span class="grow"><b>Erste Schritte geschafft</b><span class="small muted">Du kennst jetzt das Wichtigste. Dieses Kästchen kannst du wegräumen.</span></span><button type="button" class="btn sm" data-act="esWeg">Entfernen</button></section>`}
  return`<section class="card es"><div class="es-h"><b>Erste Schritte</b><span class="es-p" aria-label="${n} von ${Z.length} geschafft">${Z.map(x=>`<i class="${x.ok?'on':''}"></i>`).join('')}</span></div>
  ${L.map(x=>`<button type="button" class="es-r${x.ok?' ok':''}${x.extra?' extra':''}" data-act="esGo" data-k="${x.id}"><span class="es-ck">${x.ok?ICON.check:''}</span><span class="grow"><b>${esc(x.t)}</b><span class="small muted">${esc(x.s)}</span></span>${ICON.right}</button>`).join('')}</section>`}};

/* ---------- Erklärung beim ersten Öffnen: zwei bis vier Schritte, dann die erste echte Eingabe ---------- */
const EIN={
 scan:{s:['Rechnung fotografieren. Kleinkram schneidet das Blatt zu und zieht es gerade.','Empfänger, IBAN, Betrag und Frist werden gelesen – du prüfst kurz und speicherst.','Zum Bezahlen zeigt Kleinkram einen GiroCode für deine Banking-App. Überwiesen wird nie von allein.'],los:['Jetzt fotografieren']},
 scanG:{s:['Bild aus der Galerie wählen – bis zu drei Seiten.','Kleinkram liest Empfänger, IBAN, Betrag und Frist; du prüfst kurz.','Die Rechnung liegt danach unter Ablage → Belege.'],los:['Bild auswählen']},
 dokument:{s:['Brief, Bescheid oder Vertrag fotografieren.','Kleinkram liest den Text und schlägt für erkannte Fristen eine Aufgabe vor.','Abgelegt und durchsuchbar unter Ablage → Belege.']},
 belege:{s:['Hier liegt alles, was du fotografiert und abgelegt hast – nach Jahren geordnet.','Die Suche findet auch Wörter aus dem Text der Dokumente.','„Unbezahlt“ zeigt, was noch offen ist.']},
 ablage:{s:['Die Ablage ersetzt den Ordner im Regal: Belege, PDFs, Verträge, Fristen.','Oben wechselst du zwischen den Bereichen.']},
 vertraege:{s:['Antippen, welche Verträge du hast.','Beginn und Laufzeit nachtragen, wenn du den Vertrag zur Hand hast.','45 Tage vor der Kündigungsfrist fragt Kleinkram: kündigen oder weiterlaufen lassen?'],los:['Verträge antippen',()=>wahlSheet('ve')]},
 ausweise:{s:['Antippen, was du hast: Ausweis, Reisepass, TÜV.','Monat und Jahr genügen. Gespeichert wird nur das Datum, keine Nummer.','Kleinkram erinnert so früh, dass du noch einen Termin beim Amt bekommst.'],los:['Ausweise antippen',()=>wahlSheet('ab')]},
 garantie:{s:['Kaufbeleg fotografieren, Gerät und Kaufdatum eintragen.','30 Tage vor Ablauf der Garantie meldet sich Kleinkram.','Geht etwas kaputt, hast du den Beleg sofort zur Hand.']},
 steuer:{s:['Beim Ablegen einer Rechnung angeben: Handwerker oder haushaltsnahe Dienstleistung, dazu der Arbeitslohn.','Kleinkram rechnet aus, wie viel Steuerermäßigung das voraussichtlich bringt.','Am Jahresende gibt es alle Belege als Steuer-Paket. Das ersetzt keine Steuerberatung.']},
 wdh:{s:['Antippen, was bei dir regelmäßig anfällt: Steuererklärung, Reifenwechsel, Zähler ablesen.','Wird es Zeit, macht Kleinkram von selbst eine Aufgabe daraus.','Eigenes kommt über „Eigenes anlegen“ dazu.'],los:['Vorschläge antippen',()=>wahlSheet('fr')]},
 routinen:{s:['Zwei oder drei kleine Gewohnheiten aussuchen.','Abhaken, wenn es erledigt ist – Kleinkram zählt deine Serie mit.','Lieber eine Routine, die bleibt, als fünf, die nerven.'],los:['Gewohnheiten aussuchen',()=>wahlSheet('ro')]},
 fokus:{s:['Kleinkram nimmt die wichtigste offene Aufgabe.','Der Timer läuft fünf Minuten – du machst nur den ersten kleinen Schritt.','Danach entscheidest du: weitermachen oder aufhören. Angefangen ist angefangen.']},
 kopf:{s:['Alles eintippen oder einsprechen, was dir im Kopf herumgeht – ohne zu sortieren.','Später in Ruhe: Aus jedem Gedanken wird mit einem Tipp eine Aufgabe, ein Termin oder eine Notiz.']},
 review:{s:['Einmal pro Woche fünf Minuten zurückschauen: Was lief gut?','Bis zu drei Ziele für die nächste Woche setzen.']},
 punkte:{s:['Für Erledigtes gibt es Punkte und mit der Zeit neue Titel.','Der Spar-Topf zählt, was du dir an Mahngebühren und Folgekosten erspart hast.','Nichts für dich? Unter Alles → Funktionen lässt es sich ausschalten.']},
 kalender:{s:['Termin so eintippen, wie du ihn sagen würdest: „Zahnarzt Freitag 14 Uhr“.','Geburtstage kommen jedes Jahr von selbst wieder.','Die Bereiche Privat, Partner, Geschäft und Verwaltung blendest du einzeln ein und aus.'],los:['Ersten Termin eintragen',()=>quickSheet()]},
 plan:{s:['Dienst- oder Bereitschaftsplan fotografieren.','Kleinkram sucht die Zeilen mit deinem Namen heraus.','Du prüfst die gefundenen Dienste, dann stehen sie im Kalender.']},
 export:{s:['Auswählen, was in die Kalender-App des Handys soll.','Kleinkram überträgt nur, was du auswählst – und nichts von allein.']},
 pdf:{s:['PDF auswählen und lesen.','Formularfelder ausfüllen, Text und Datum an die richtige Stelle setzen.','Mit dem Finger unterschreiben, dann speichern oder teilen.']},
 brief:{s:['Art wählen: Kündigung, Einspruch oder Widerspruch.','Deine Angaben und den Empfänger eintragen – der Text steht schon da.','Als PDF drucken oder teilen. Verschickt wird nichts von allein.']},
 haus:{s:['Wohnung oder Haus anlegen: Name, Miete und Tag der Fälligkeit.','Mieteingänge mit einem Tipp abhaken – Kleinkram zeigt, was fehlt.','Zählerstände und die Nebenkostenabrechnung kommen dazu, wenn du sie brauchst.'],los:['Erstes Objekt anlegen',()=>objSheet()]},
 gewerbe:{s:['Einnahme oder Ausgabe eintragen: Betrag, Datum, wofür.','Den Beleg dazu fotografieren und anhängen.','Kleinkram zeigt Umsatz und Gewinn im Jahr – und wie weit die Kleinunternehmer-Grenze noch weg ist.']},
 wecker:{s:['Uhrzeit und Tage wählen.','Aufgabe aussuchen: rechnen, schütteln oder ein Foto von einem bestimmten Ort.','Der Wecker hört erst auf, wenn die Aufgabe gelöst ist.']},
 aufraeumen:{s:['Kleinkram sucht doppelte Fotos, alte Screenshots und große Dateien.','Du entscheidest, was weg kann. Gelöscht wird nichts ohne deine Bestätigung.','Fotos lassen sich in Alben einsortieren.']},
 sicherung:{s:['Mit einem Tipp alle Daten als Datei sichern.','Auf Wunsch legt Kleinkram jede Woche von selbst eine Sicherung an.','Neues Handy: Datei einspielen, alles ist wieder da.']}};
const einSchritte=id=>EIN[id]?`<div class="ein-s"><b>So geht’s</b><ol>${EIN[id].s.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></div>`:'';
/* noch nie geöffnet, noch nichts drin, und der Nutzer möchte Erklärungen */
function introNeu(f){const I=intro();return!I.alt&&!!f&&!!EIN[f.id]&&!I.gesehen[f.id]&&fnStand(f).k==='neu'}
function introErst(f){if(!introNeu(f))return false;einSheet(f.id);return true}
function einSheet(id){const f=FNI[id],e=EIN[id];if(!f||!e)return;const I=intro();I.gesehen[id]=1;save();render();
 const lab=f.lab&&fnAn(f),los=e.los||[];
 sheet(`<div class="fc-head"><span class="fc-ic">${ic(f.ic,28)}</span><div class="grow"><div class="date-line">Zum ersten Mal hier</div><h2>${esc(f.t)}</h2></div></div><p>${esc(f.n)}</p>${einSchritte(id)}
 <div class="stack">${lab?`<label class="btn pri block" for="${f.lab}" id="einLos">${ic(f.ic,18)} ${esc(los[0]||'Los')}</label>`:`<button type="button" class="btn pri block" id="einLos">${esc(los[0]||'Öffnen')}</button>`}
 ${los[1]&&(f.tab||f.open)?'<button type="button" class="btn block ghost" id="einNur">Erst mal nur ansehen</button>':''}</div>
 <p class="small muted" style="text-align:center;margin-top:10px">Diese Erklärung findest du jederzeit hinter dem Fragezeichen.</p>`,s=>{
  const b=s.querySelector('#einLos');
  if(lab)b.addEventListener('click',()=>setTimeout(()=>{sheetClose=null;closeSheet()},50));
  else b.onclick=()=>{closeSheet();if(los[1])los[1]();else fnOpen(id)};
  const n=s.querySelector('#einNur');n&&(n.onclick=()=>{closeSheet();fnOpen(id)})})}

/* ---------- Fragezeichen in der Kopfzeile: erklärt den Bereich, in dem man gerade ist ---------- */
function hilfeId(){switch(UI.tab){case'kalender':return'kalender';case'aufgaben':return UI.auf==='routinen'?'routinen':UI.auf==='wdh'?'wdh':'aufgaben';
 case'ablage':{const a=UI.abl||'belege';return a==='pdf'?'pdf':a==='vertraege'?'vertraege':a==='haus'?'haus':a==='garantie'?'ausweise':'belege'}
 case'gewerbe':return'gewerbe';case'aufraeumen':return'aufraeumen'}return''}

/* ---------- Einführung & Tempo: jederzeit wechseln ---------- */
function tempoSheet(){const I=intro(),P=stPages(),hat=id=>P.some(p=>stHat('w',id,p)),weg=id=>P.forEach(p=>{p.items=p.items.filter(it=>!(it.k==='w'&&it.id===id))});
 const offen=S.set.tempo==='rutsch'&&I.rutsch&&I.rutsch.step&&!I.rutsch.fertig;
 sheet(`<div class="fc-head"><span class="fc-ic">${ic('spark',28)}</span><div class="grow"><div class="date-line">Kleinkram selbst</div><h2>Einführung & Tempo</h2></div></div>
 <p class="small muted">Du bestimmst, wie schnell es geht. Alles hier lässt sich jederzeit ändern – an deinen Daten ändert sich dabei nichts.</p>
 <div class="in-tempi">
  <div class="in-tempo flach"><span class="in-t-ic">${ic('zap',24)}</span><span class="grow"><b>In einem Rutsch</b><span class="small muted">Thema für Thema antippen, was auf dich zutrifft: Fristen, Verträge, Gewohnheiten. Etwa zehn Minuten, jeder Schritt lässt sich überspringen.</span><button type="button" class="btn sm pri" id="tpRutsch">${offen?'Einrichtung fortsetzen':'Jetzt durchgehen'}</button></span></div>
  <div class="in-tempo flach"><span class="in-t-ic">${ic('sprout',24)}</span><span class="grow"><b>Jeden Tag ein bisschen</b><span class="small muted">Höchstens eine kleine Frage am Tag – so füllt sich Kleinkram nach und nach.</span>
   <label class="switch"><span>Frage des Tages auf der Startseite</span><input type="checkbox" id="tpFrage" ${hat('frage')?'checked':''}></label></span></div></div>
 <label class="switch"><span>Einfache Ansicht<br><span class="small muted">„Alles“ zeigt zuerst nur das Wichtigste. Der Rest ist einen Tipp entfernt.</span></span><input type="checkbox" id="tpEinfach" ${S.set.einfach?'checked':''}></label>
 <label class="switch"><span>Erste Schritte auf der Startseite<br><span class="small muted">Fünf kleine Aufgaben zum Kennenlernen.</span></span><input type="checkbox" id="tpEs" ${hat('schritte')?'checked':''}></label>
 <label class="switch"><span>Erklärung beim ersten Öffnen<br><span class="small muted">Jede Funktion stellt sich einmal kurz vor.</span></span><input type="checkbox" id="tpErk" ${I.alt?'':'checked'}></label>
 ${mod('papier')?`<label class="switch"><span>Vorschläge nach dem Scannen<br><span class="small muted">Nach einer Rechnung: als Vertrag merken? Garantie merken? Immer nur als Frage.</span></span><input type="checkbox" id="tpTipp" ${S.set.tipps!==false?'checked':''}></label>`:''}
 <div class="row" style="margin-top:8px"><button type="button" class="btn sm grow" id="tpVe">Einfache Startseite</button><button type="button" class="btn sm grow" id="tpVv">Volle Startseite</button></div>
 <p class="small muted">Die beiden Knöpfe ersetzen die Anordnung deiner Startseite durch eine Vorlage. Kleinkram fragt vorher nach.</p>`,s=>{
  const q=k=>s.querySelector(k);
  q('#tpRutsch').onclick=()=>{closeSheet();introStart(offen?{pfad:'rutsch',step:I.rutsch.step}:{pfad:'rutsch',again:true})};
  q('#tpFrage').onchange=e=>{if(e.target.checked){if(!hat('frage'))P[0].items.unshift(stW('frage','b'));S.set.tempo='sanft'}else weg('frage');save();render()};
  q('#tpEinfach').onchange=e=>{S.set.einfach=e.target.checked;UI.alleAuf=false;save();render()};
  q('#tpEs').onchange=e=>{if(e.target.checked){if(!hat('schritte'))P[0].items.unshift(stW('schritte','g'))}else weg('schritte');save();render()};
  q('#tpErk').onchange=e=>{I.alt=!e.target.checked;if(e.target.checked)I.gesehen={};save();render()};
  q('#tpTipp')&&(q('#tpTipp').onchange=e=>{S.set.tipps=e.target.checked;if(e.target.checked)S.tippNein=[];save()});
  const vorl=art=>confirmSheet('Startseite umstellen?',`Deine jetzige Anordnung wird durch die ${art==='einfach'?'einfache':'volle'} Vorlage ersetzt. Daten gehen dabei nicht verloren.`,'Umstellen',()=>{const fr=hat('frage'),es=hat('schritte');S.start=startVorlage(art);const it=S.start.pages[0].items;
   if(art==='voll'){if(fr)it.unshift(stW('frage','b'));if(es)it.unshift(stW('schritte','g'))}UI.pg=0;save();closeSheet();go('heute');toast('Startseite umgestellt')});
  q('#tpVe').onclick=()=>vorl('einfach');q('#tpVv').onclick=()=>vorl('voll')})}

/* ---------- Tippen ---------- */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
 switch(a){
  case'inWahl':wahlSheet(el.dataset.k);break;
  case'tempo':tempoSheet();break;
  case'alleAuf':UI.alleAuf=true;render();break;
  case'esGo':schritteTun(el.dataset.k);break;
  case'esWeg':stPages().forEach(p=>{p.items=p.items.filter(it=>!(it.k==='w'&&it.id==='schritte'))});save();render();toast('Entfernt. Zurückholen geht über „Hinzufügen“.');break;
  case'fqMehr':UI.fqMehr=true;render();break;
  case'fqA':frageAntwort(el.dataset.a);break;
  case'fqOpt':frageAntwort('ok',el.dataset.k);break;
  case'fqChip':{if(!UI.fq)break;const k=el.dataset.k;if(UI.fq.sel[k])delete UI.fq.sel[k];else UI.fq.sel[k]=1;el.classList.toggle('on',!!UI.fq.sel[k]);el.setAttribute('aria-pressed',!!UI.fq.sel[k]);haptic(8);break}
  case'fqOk':{const f=frageJetzt(),box=el.closest('.fq');if(!f||!box)break;
   if(f.art==='my'){const ym=myLesen(box,'fq');if(!ym){toast('Wähl Monat und Jahr – oder tipp auf „Heute nicht“.');break}frageAntwort('ok',ym)}
   else if(f.art==='wahl'){const K=Object.keys((UI.fq&&UI.fq.sel)||{});if(!K.length){toast('Tipp an, was zutrifft – oder auf „Trifft nicht zu“.');break}frageAntwort('ok',K)}
   else if(f.art==='geb'){const n=box.querySelector('#fqName').value.trim(),t=box.querySelector('#fqT').value,m=box.querySelector('#fqM').value;if(!n||!t||!m){toast('Name, Tag und Monat fehlen noch.');break}if(+t>new Date(2024,+m,0).getDate()){toast('Den Tag gibt es in dem Monat nicht.');break}frageAntwort('ok',{name:n,t,m})}
   break}}});
/* Eingaben in der Frage des Tages merken – die Startseite zeichnet sich zwischendurch neu */
const fqMerk=e=>{const t=e.target;if(!UI.fq||!t||!t.closest||!t.closest('.fq'))return;if(t.id==='fqName')UI.fq.name=t.value;else if(t.id==='fqT')UI.fq.t=t.value;else if(t.id==='fqM')UI.fq.m=t.value;else if(t.dataset&&t.dataset.my==='fq')UI.fq.ym=myLesen(t.closest('.fq'),'fq')||''};
document.addEventListener('input',fqMerk);document.addEventListener('change',fqMerk);

/* Bisherige Nutzer: nichts ändert sich ungefragt. Keine Erklärungen beim ersten Öffnen, kein Tempo – beides lässt sich unter „Einführung & Tempo“ einschalten. */
if(S.set.setupDone&&!S.intro){intro().alt=true;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
