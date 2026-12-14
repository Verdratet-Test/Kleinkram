/* Kleinkram · Brief verstehen: Oberfläche
   Ein Brief-Bildschirm mit drei Reitern (Erklärt · Original · Antworten), die Eingänge (Plus/Foto, Papier-Stapel, Ablage,
   geteilte PDF, Kachel in „Alles“) und die Ausgänge (Aufgabe als Entwurf, Rechnungs-Weg, Antwortbrief, Ablage).
   Diese Datei spricht nie direkt mit einer Engine, nur mit der Zwischenschicht (36): bvLesen(text) → Ergebnis.
   Sprache: Der Brief-Bildschirm, die Nachfrage „Das ist ein Brief“ und der Aufgaben-Entwurf erscheinen in der gewählten
   Erklärsprache – die Erklärtexte liefert die Engine, Kleinkrams eigene Beschriftungen stehen in 38-brief-texte.js (bvU).
   Der Rest der App (Ablage, Fenster „Dokument ablegen“, Rechnung) bleibt Deutsch; Antwortbriefe an das Amt sind immer Deutsch.
   Regeln: nichts wird von allein angelegt, bezahlt oder verschickt; unsicher gelesene Zahlen werden markiert und nie
   ungefragt übernommen; alles läuft im Gerät. */
"use strict";

/* ---------- Grundlagen ---------- */
const bvDa=()=>typeof bvEngine==='function'&&mod('papier')&&!!bvEngine();   /* eine Engine ist geladen, „Rechnungen & Papierkram“ ist an */
const bvAn=()=>bvDa()&&S.set.bv!==false;                 /* … und Kleinkram darf Briefe von sich aus erkennen und die Erklärung anbieten (Alles → Allgemein) */
const BV_CONF=60;                                        /* Lese-Sicherheit einer Zeile (0–100): darunter gilt eine Zahl als unsicher gelesen */
/* Briefe, bei denen die Erklärung vor der Rechnung kommt, auch wenn eine IBAN draufsteht */
const BV_AMT=['mitwirkung','einladung','anhoerung','rueckforderung','bewilligung','ablehnung','mahnung','erinnerung_steuer'];
/* Briefarten zur Auswahl, falls die Engine keine eigene Liste mitbringt (ergebnis.arten) */
const BV_ARTEN=['mitwirkung','einladung','anhoerung','rueckforderung','bewilligung','ablehnung','mahnung','zahlungsaufforderung','erinnerung_steuer','information','sonstiges'];
/* Kurzname der Briefart für die Ablage (Titel, zweite Zeile) – Deutsch wie der Rest der App */
const BV_KURZ={mitwirkung:'Unterlagen nachreichen',einladung:'Einladung zum Termin',anhoerung:'Anhörung',rueckforderung:'Rückforderung',bewilligung:'Bewilligung',ablehnung:'Ablehnung',mahnung:'Mahnung',zahlungsaufforderung:'Zahlungsaufforderung',erinnerung_steuer:'Erinnerung Steuererklärung',information:'Information',sonstiges:'Brief'};
if(typeof IC!=='undefined'&&!IC.sprache)IC.sprache='<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.6 2.5 3.9 5.5 3.9 9s-1.3 6.5-3.9 9c-2.6-2.5-3.9-5.5-3.9-9s1.3-6.5 3.9-9z"/>';

/* ---------- Sprache der Erklärung ----------
   Angeboten wird, was die Engine kann UND wofür Kleinkram eigene Beschriftungen hat (38). Gewählt wird mit einem Tipp:
   in der Einführung, beim ersten Brief (Nachfrage und Brief-Bildschirm), oben im Brief-Bildschirm und unter Alles → Allgemein. */
function bvSprachen(){let L=[];try{const E=typeof bvEngine==='function'?bvEngine():null;L=E&&typeof E.sprachen==='function'?(E.sprachen()||[]):[]}catch(e){L=[]}
 L=L.filter(l=>l&&l.id&&typeof BV_UI!=='undefined'&&BV_UI[l.id]);return L.length?L:[{id:'de',name:'Einfaches Deutsch',loc:'de-DE',rtl:false}]}
function bvSpr(){const w=S.set.bvSprache,L=bvSprachen();return w&&L.some(l=>l.id===w)?w:L.some(l=>l.id==='de')?'de':L[0].id}
/* Kleinkrams eigene Beschriftung in der Erklärsprache ({x} aus v); fehlt eine, gilt die deutsche */
function bvU(k,v,l){const T=typeof BV_UI!=='undefined'?BV_UI:{},t=(T[l||bvSpr()]||{})[k];let s=t!=null?t:(T.de||{})[k];if(s==null)return k;
 return v?String(s).replace(/\{(\w+)\}/g,(m,n)=>v[n]!=null?v[n]:m):s}
/* Aufgaben aus einem Brief (Name und Schritte) stehen in der Erklärsprache – wer Türkisch liest, soll auch die Erinnerung verstehen.
   Sollen Aufgaben immer Deutsch sein: hier 'de' zurückgeben. */
const bvAufgSpr=()=>bvSpr();
function bvAufgName(r,neg){const A=typeof BV_AUFG!=='undefined'?BV_AUFG:{},a=A[bvAufgSpr()]||A.de||{};return(neg&&a.neg)||a[r.art]||a.sonst||'Brief prüfen'}
const bvAufgTitel=(r,neg)=>bvAufgName(r,neg)+(r.absender?` (${r.absender})`:'');
let BV_NEUF=null;   /* das offene Fenster mit Sprachwahl: {tok, fn} – fn zeichnet es nach einem Sprachwechsel neu */
/* Die Auswahl als Zeile mit Knöpfen. art: wahl (Nachfrage) | start (Kachel) | brief (Brief-Bildschirm) | intro (Einführung) */
function bvSprZeile(art,tok){if(!bvDa())return'';const L=bvSprachen();if(L.length<2)return'';const a=bvSpr(),intro=art==='intro';
 return`<div class="bv-spr" data-bvsprz data-art="${art||''}"${tok?` data-tok="${tok}"`:''}><span class="small muted">${esc(bvU(intro?'sprIntro':'sprZeile'))}</span><div class="bv-spr-ch" role="group" aria-label="${esc(bvU('sprTitel'))}">${L.map(l=>`<button type="button" class="chip-btn${l.id===a?' on':''}" data-bvspr="${l.id}" aria-pressed="${l.id===a}" lang="${l.id}">${esc(l.name)}</button>`).join('')}</div>${intro&&a!=='de'?`<span class="small muted" lang="${a}">${esc(bvU('sprNote'))}</span>`:''}</div>`}
function bvSprSetzen(id,quelle){if(!bvSprachen().some(l=>l.id===id))return;const neu=id!==bvSpr();S.set.bvSprache=id;S.set.bvSprGew=1;save();
 const z=quelle&&quelle.closest?quelle.closest('[data-bvsprz]'):null,tok=z&&z.dataset.tok;
 if(BV&&$('#bvScr'))bvZeichne();
 if(tok&&BV_NEUF&&BV_NEUF.tok===tok)BV_NEUF.fn();   /* das Fenster, in dem getippt wurde, in der neuen Sprache neu zeichnen */
 else document.querySelectorAll('[data-bvsprz]').forEach(x=>{if(x.dataset.art!=='brief')x.outerHTML=bvSprZeile(x.dataset.art,x.dataset.tok)});
 const sel=$('#setBvS');if(sel)sel.value=id;
 if(neu)toast(bvU('sprGewaehlt'))}
/* Auswahl-Fenster (Knopf oben im Brief-Bildschirm) */
function bvSprSheet(){const L=bvSprachen(),a=bvSpr(),tok='s'+uid();BV_NEUF={tok,fn:()=>closeSheet()};
 sheet(`<h2>${esc(bvU('sprTitel'))}</h2><p class="muted">${esc(bvU('sprText'))}</p><div class="opt" data-bvsprz data-art="blatt" data-tok="${tok}">${L.map(l=>`<button type="button" data-bvspr="${l.id}" class="${l.id===a?'on':''}" aria-pressed="${l.id===a}" lang="${l.id}">${esc(l.name)}</button>`).join('')}</div><p class="small muted" style="margin-top:12px">${esc(bvU('sprRoh'))}</p>`)}

let BV=null;   /* der offene Brief: {q: Quelle, r: Ergebnis, g: Gegenprobe, tab, sicht, frage, antw, auf, hl, art, fw, haken, taskId} */
const bvDoc=()=>BV&&BV.q.docId?S.docs.find(x=>x.id===BV.q.docId)||null:null;
const bvT=()=>BV.r.texte(bvSpr());
function bvDat(d,zeit){const x=P(d);if(zeit){const[h,m]=zeit.split(':').map(Number);x.setHours(h,m)}
 return new Intl.DateTimeFormat(bvT().loc,zeit?{weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}:{day:'numeric',month:'long',year:'numeric'}).format(x)}
const bvKurz=d=>bvSpr()==='de'?fmtDate(d):new Intl.DateTimeFormat(bvT().loc,{day:'numeric',month:'short',year:'numeric'}).format(P(d));   /* kurzes Datum; außerhalb des Deutschen mit Monatsnamen, damit 10/12 nicht als 12. Oktober gelesen wird */
const bvEur=n=>new Intl.NumberFormat(bvT().loc,{style:'currency',currency:'EUR'}).format(n);
const bvRest=d=>{const t=bvT(),n=diff(today(),d);return n>0?t.noch(n):n===0?t.heute:t.vorbei(-n)};
const bvAntworten=()=>BV.r.antworten(bvSpr(),{frist:(bvFrist()||{}).d});
/* Die Frist, die gilt: Stehen mehrere mögliche im Brief, gilt erst die, die der Nutzer gewählt hat – nie still die erste. */
function bvFrist(){const r=BV.r;if(r.fristWahl.length>1){const w=r.fristWahl.find(x=>x.d===BV.fw);return w?{d:w.d,s:w.s,e:w.e,berechnet:null}:null}return r.frist}

/* ---------- Gegenprobe: Wie sicher sind Frist, Termin, Betrag und die Aussage zum Zahlen? ----------
   Drei Quellen, unabhängig von der Engine: (1) was die Engine selbst als unsicher meldet, (2) die Lese-Sicherheit der Zeile
   aus der Texterkennung, (3) Kleinkrams Rechnungs-Leser als zweiter Leser für Betrag und Zahlungsaufforderung.
   Im Ergebnis stehen Kennungen (ziffer | zeile | betraege); den Text dazu liefert bvGrund in der Erklärsprache. */
function bvZeileUnsicher(q,roh){const L=q.ocr&&q.ocr.lines;if(!L||!roh)return false;const k=String(roh).replace(/\s+/g,'').toLowerCase();if(k.length<4)return false;
 return L.some(z=>z.conf!=null&&z.conf>=0&&z.conf<BV_CONF&&String(z.text||'').replace(/\s+/g,'').toLowerCase().includes(k))}
function bvPruefen(r,q){const g={frist:null,fw:[],termin:null,wid:null,betrag:null,betragAnders:null,zahlung:null,zahlbar:false,inv:null};
 const zahlen=x=>x?r.marken.filter(m=>m.s>=x.s&&m.e<=x.e).map(m=>r.text.slice(m.s,m.e)):[];
 const un=x=>!x?null:r.unsicher.some(u=>u.s<x.e&&u.e>x.s)?'ziffer':zahlen(x).some(t=>bvZeileUnsicher(q,t))?'zeile':null;
 g.frist=un(r.frist);g.fw=r.fristWahl.map(un);g.termin=un(r.termin);g.wid=un(r.widerspruch);
 if(r.betrag)g.betrag=r.unsicher.some(u=>u.s<r.betrag.e&&u.e>r.betrag.s)?'ziffer':bvZeileUnsicher(q,r.betrag.roh)?'zeile':null;
 let inv=null;try{if(typeof parseInvoice==='function'&&(r.betrag||r.zahlung))inv=parseInvoice(q.ocr&&q.ocr.lines&&q.ocr.lines.length?q.ocr:{text:q.text})}catch(e){inv=null}
 if(inv&&!inv.keinBeleg){g.inv=inv;
  const fordert=!!(inv.iban&&inv.amount&&!inv.bezahlt&&!inv.lastschrift&&!inv.guthaben);
  /* Betrag gegenprüfen – nur wo gezahlt werden soll. In einem Bewilligungsbescheid findet der Rechnungs-Leser irgendeine Zahl; das wäre ein Fehlalarm. */
  if(r.betrag&&inv.amount&&(fordert||(r.zahlung&&r.zahlung.z==='ja'))&&Math.abs(inv.amount-r.betrag.wert)>.005){g.betragAnders=inv.amount;g.betrag='betraege'}
  /* Die Engine liest „nicht zahlen“, der Rechnungs-Leser sieht eine Zahlungsaufforderung mit Bankverbindung: Dann behauptet Kleinkram nichts. */
  if(r.zahlung&&/^(nein|nochnicht|nichterneut)$/.test(r.zahlung.z)&&fordert)g.zahlung='widerspruch';
  /* Weg ins Rechnungs-Fenster: auch wenn die IBAN nicht sicher zu lesen war – dort steht sie dann rot zum Nachtragen */
  g.zahlbar=!!(r.zahlung&&r.zahlung.z==='ja'&&inv.amount&&!inv.bezahlt&&!inv.lastschrift&&!inv.guthaben&&(inv.iban||inv.ibanTry||/\bIBAN\b/i.test(q.text)))}
 return g}
const bvGrund=c=>c==='betraege'?bvU('gBetraege',{b:bvEur(BV.g.betragAnders)}):c==='leser'?bvU('gLeser'):bvU(c==='zeile'?'gZeile':'gZiffer');
/* neu auswerten (nach Art-Wahl, Textänderung, weiterer Seite) */
function bvNeu(){const r=bvLesen(BV.q.text,BV.art?{art:BV.art}:{});if(!r)return false;BV.r=r;BV.g=bvPruefen(r,BV.q);
 if(BV.fw&&!r.fristWahl.some(x=>x.d===BV.fw))BV.fw=null;return true}
/* Wird ein Brief erkannt? Für Plus/Foto und das Ablegen: nur dann bietet sich „Brief verstehen“ an – sonst bleibt es unsichtbar. */
function bvErkennen(text,immer){if(!(immer?bvDa():bvAn()))return null;const r=bvLesen(text);if(!r||!(r.erkannt||r.artWahl.length))return null;return{r,amt:r.erkannt&&BV_AMT.includes(r.art)}}
/* Was in der Ablage am Dokument steht */
function bvMetaVon(r,frist,g){const un=!!(g&&((frist&&(r.fristWahl.length>1?g.fw[r.fristWahl.findIndex(x=>x.d===frist)]:g.frist))||(r.termin&&g.termin)||(!frist&&!r.termin&&r.widerspruch&&g.wid)));
 return{art:r.art,erkannt:!!r.erkannt,unsicher:un,absender:r.absender||'',frist:frist||null,termin:r.termin?r.termin.d:null,widerspruch:r.widerspruch?r.widerspruch.d:null,betrag:r.betrag?r.betrag.wert:null,status:'offen',haken:[],taskId:null,engine:r.engine||''}}
const bvMeta=()=>{const fr=bvFrist(),m=bvMetaVon(BV.r,fr?fr.d:null,BV.g),d=bvDoc();return Object.assign(m,{status:d&&d.brief&&d.brief.status||'offen',haken:BV.haken.slice(),taskId:BV.taskId||null,artFest:BV.art||null,fristFest:BV.fw||null})};
function bvMetaAus(text){const e=bvErkennen(text);if(!e)return null;const r=e.r;let g=null;try{g=bvPruefen(r,{text})}catch(x){}return bvMetaVon(r,r.fristWahl.length>1?null:r.frist?r.frist.d:null,g)}
const bvTitel=r=>[r.absender,r.erkannt?BV_KURZ[r.art]||r.artName(r.art,'de'):null].filter(Boolean).join(' – ');
/* Stand eines abgelegten Briefs: erledigt, wenn so markiert oder die Aufgabe dazu erledigt ist */
function bvStand(d){const m=d&&d.brief;if(!m)return null;const t=m.taskId&&S.tasks.find(x=>x.id===m.taskId);return m.status==='erledigt'||(t&&t.done)?'erledigt':'offen'}
/* Ablage-Liste: zweite Zeile und Marke (ein Fragezeichen am Datum heißt: unsicher gelesen oder zwei Leser lesen verschieden – am Brief prüfen) */
function bvZeile(d){const m=d.brief;if(!m)return null;const st=bvStand(d),f=st==='offen'?(m.termin&&diff(today(),m.termin)>=0?m.termin:m.frist||m.widerspruch):null,k=f?diff(today(),f):null;
 return{sub:'Brief'+(m.erkannt&&BV_KURZ[m.art]?' · '+BV_KURZ[m.art]:''),chip:st==='erledigt'?'<span class="chip ok">erledigt</span>':f?`<span class="chip ${k<0?'crit':k<=3?'warn':'stamp'}">${m.termin===f?'Termin':'Frist'} ${P(f).getDate()}.${P(f).getMonth()+1}.${m.unsicher?'?':''}</span>`:''}}

/* ---------- Einstieg: „Das ist ein Brief“ ---------- */
/* p: {r, text, img, ocr, stapelId, galId, pdfId, sonst(), sonstArt: dokument | rechnung | pdf}. Schließen ohne Wahl führt zu sonst() – es geht nichts verloren.
   Beim ersten Brief steht die Sprachwahl mit im Fenster. */
function bvAnbieten(p){const r=p.r,l=bvSpr(),e=r.erklaert(l),t=r.texte(l),tok='a'+uid();let weg=false;
 const tag=d=>new Intl.DateTimeFormat(t.loc,{day:'numeric',month:'long',year:'numeric'}).format(P(d));
 const wann=r.termin?`${t.termin}: ${tag(r.termin.d)}`:r.frist&&r.fristWahl.length<2?`${t.frist}: ${tag(r.frist.d)}`:'';
 const sonst=p.sonstArt==='rechnung'?bvU('alsRechnung'):p.sonstArt==='pdf'?bvU('pdfOeffnen'):p.sonstArt?bvU('nurAblegen'):p.sonstName||bvU('nurAblegen');
 if(!S.set.bvSprGew)p._spr=1;BV_NEUF={tok,fn:()=>bvAnbieten(p)};
 sheet(`<div class="bv-ein" lang="${l}"${t.rtl?' dir="rtl"':''}><span class="bv-ein-ic">${ic('bulb',30)}</span><div class="date-line">${esc(bvU('erkannt'))}</div><h2>${esc(bvU('dasIstBrief'))}</h2>
  <p class="bv-ein-n">${esc(r.artWahl.length?(r.absender||bvU('vomAmt')):e.name)}</p>
  <p class="small muted">${esc([r.artWahl.length?'':r.absender,wann].filter(Boolean).join(' · '))}</p>
  <p class="muted">${esc(bvU('einText'))}</p>${p._spr?bvSprZeile('wahl',tok):''}
  <div class="stack"><button type="button" class="btn pri block" id="bvJa">${ic('bulb',18)} ${esc(bvU('jetzt'))}</button><button type="button" class="btn block ghost" id="bvNein">${esc(sonst)}</button></div></div>`,s=>{
  s.querySelector('#bvJa').onclick=()=>{weg=true;closeSheet();if(!bvOeffnen(p))p.sonst()};
  s.querySelector('#bvNein').onclick=()=>{weg=true;closeSheet();p.sonst()};
  sheetClose=()=>{if(!weg)setTimeout(p.sonst,0)}})}
/* Hinweis im Fenster „Dokument ablegen“, wenn der Text nach einem Brief aussieht */
function bvBanner(text){const e=bvErkennen(text);if(!e)return'';const r=e.r,l=bvSpr();
 return`<div class="banner bv-banner" lang="${l}"><span class="bv-ein-ic sm">${ic('bulb',20)}</span><div class="grow"><b>${esc(bvU('dasIstBrief'))}</b><p class="small muted">${esc(r.artWahl.length?(r.absender||bvU('kannErklaeren')):r.erklaert(l).name)}</p></div><button type="button" class="btn sm pri" id="dBv">${esc(bvU('verstehen'))}</button></div>`}
/* Knopf am abgelegten Dokument (streng: nur, wenn es schon als Brief geführt wird oder sicher ein Brief vom Amt ist) */
function bvKnopf(d,streng){if(!bvDa()||!d||!d.raw||d.raw.trim().length<40)return'';
 if(streng&&!d.brief){const e=bvErkennen(d.raw,true);if(!e||!e.amt)return''}
 const z=bvZeile(d);return`${z?`<p class="small muted bv-zl">${esc(z.sub)} ${z.chip}</p>`:''}<button type="button" class="btn block" data-act="bvDoc" data-id="${d.id}" lang="${bvSpr()}">${ic('bulb',18)} ${esc(bvU('briefVerstehen'))}</button>`}
async function bvAusAblage(id){const d=S.docs.find(x=>x.id===id);if(!d||!d.raw)return;let img=null;try{img=d.hasImg?await IDB.get(d.id):null}catch(e){}
 if(!bvOeffnen({text:d.raw,img,docId:id}))toast(bvU('nichtAuswertbar'))}
/* nach dem Ablegen einer Rechnung, die eigentlich ein Brief vom Amt ist: Erklärung anbieten (nur als Frage) */
function bvTipp(o){if(!o||!o.raw||o.brief)return null;const e=bvErkennen(o.raw);if(!e||!e.amt)return null;
 return weiter=>{let weg=false;const l=bvSpr();sheet(`<div class="bv-ein" lang="${l}"><span class="bv-ein-ic">${ic('bulb',30)}</span><div class="date-line">${esc(bvU('abgelegtKopf'))}</div><h2>${esc(bvU('warAmt'))}</h2><p class="bv-ein-n">${esc(e.r.erklaert(l).name)}</p>
   <p class="muted">${esc(bvU('sollErklaeren'))}</p><div class="stack"><button type="button" class="btn pri block" id="bvJa">${ic('bulb',18)} ${esc(bvU('jetzt'))}</button><button type="button" class="btn block ghost" id="bvNein">${esc(bvU('neinDanke'))}</button></div></div>`,s=>{
   s.querySelector('#bvJa').onclick=()=>{weg=true;closeSheet();o.brief=bvMetaAus(o.raw)||bvMetaVon(e.r,e.r.fristWahl.length>1?null:e.r.frist?e.r.frist.d:null);save();bvAusAblage(o.id).then(()=>{if(BV)BV.q.dann=weiter})};
   s.querySelector('#bvNein').onclick=()=>{weg=true;closeSheet();weiter()};sheetClose=()=>{if(!weg)setTimeout(weiter,0)}})}}

/* ---------- Brief-Bildschirm öffnen und schließen ---------- */
/* q: {text, img, ocr, stapelId, galId, pdfId, docId, art, dann}. Liefert false, wenn sich der Text nicht auswerten lässt. */
function bvOeffnen(q){if(!q||!q.text||typeof bvEngine!=='function'||!bvEngine())return false;
 const alt=$('#bvScr');alt&&alt.remove();const d=q.docId?S.docs.find(x=>x.id===q.docId):null,m=d&&d.brief||{};
 BV={q:{text:String(q.text),img:q.img||null,ocr:q.ocr&&q.ocr.lines?q.ocr:null,stapelId:q.stapelId||null,galId:q.galId||null,pdfId:q.pdfId||null,docId:q.docId||null,dann:q.dann||null,ausStapel:!!q.stapelId,seiten:1},
  tab:'erkl',sicht:'satz',frage:null,antw:null,auf:null,hl:null,art:m.artFest||q.art||null,fw:m.fristFest||null,haken:(m.haken||[]).slice(),taskId:m.taskId||null};
 if(BV.q.ocr)BV.q.blaetter=[BV.q.ocr];
 if(!bvNeu()){BV=null;return false}
 const el=document.createElement('div');el.className='bv';el.id='bvScr';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');
 /* Beschriftungen setzt bvZeichne – sie wechseln mit der Sprache */
 el.innerHTML=`<div class="bv-top"><button type="button" class="iconbtn" data-f="close" id="bvX">${ICON.x}</button><div class="grow bv-kopf"></div>${bvSprachen().length>1?`<button type="button" class="bv-sprb" id="bvSprB">${ic('sprache',18)}<span></span></button>`:''}<button type="button" class="iconbtn" id="bvMehr">${ic('sliders',20)}</button></div>
  <div class="bv-tabs"><div class="seg" role="tablist">${['erkl','orig','antw'].map(k=>`<button type="button" role="tab" data-bvt="${k}"></button>`).join('')}</div></div>
  <div class="bv-scroll" id="bvC"></div><div class="bv-foot"></div>`;
 document.body.appendChild(el);bvEreignisse(el);bvZeichne();return true}
/* Schließen. Ein neuer, noch nicht abgelegter Brief wird nicht still verworfen. */
function bvZu(gleich){if(!BV)return;const q=BV.q;
 if(!gleich&&!q.docId&&!q.pdfId){sheet(`<h2>${esc(bvU('nichtAbgelegt'))}</h2><p class="muted">${esc(bvU(q.stapelId?'bleibtStapel':'istWeg'))}</p>
   <div class="stack"><button type="button" class="btn pri block" id="bvZa">${esc(bvU('ablegen'))}</button><button type="button" class="btn block ghost danger" id="bvZv">${esc(bvU(q.stapelId?'imStapel':'nichtAblegen'))}</button></div>`,s=>{s.lang=bvSpr();
   s.querySelector('#bvZa').onclick=()=>{closeSheet();bvAblegen()};s.querySelector('#bvZv').onclick=()=>{closeSheet();bvZu(true)}});return}
 /* Der erste Brief ist gesehen: Die Sprachwahl drängt sich danach nicht mehr auf (sie bleibt oben im Brief und unter Allgemein). */
 if(!S.set.bvSprGew&&bvSprachen().length>1){S.set.bvSprGew=1;save()}
 const el=$('#bvScr');el&&el.remove();BV=null;render();
 if(q.dann)q.dann();else if(q.ausStapel&&typeof stapelSheet==='function'&&(S.stapel||[]).length)stapelSheet()}
/* Auswahl und Häkchen am abgelegten Brief festhalten */
function bvMerk(){const d=bvDoc();if(!d)return;d.brief=bvMeta();save()}

/* ---------- Zeichnen ---------- */
function bvZeichne(){const el=$('#bvScr');if(!el||!BV)return;const r=BV.r,l=bvSpr(),t=r.texte(l),fr=bvFrist(),e=r.erklaert(l,{frist:fr&&fr.d}),d=bvDoc();
 el.setAttribute('aria-label',bvU('titel'));el.setAttribute('lang',l);el.setAttribute('dir',t.rtl?'rtl':'ltr');
 el.querySelector('#bvX').setAttribute('aria-label',bvU('zu'));el.querySelector('#bvMehr').setAttribute('aria-label',bvU('mehr'));
 const sb=el.querySelector('#bvSprB');if(sb){sb.setAttribute('aria-label',bvU('sprTitel')+': '+((bvSprachen().find(x=>x.id===l)||{}).name||l));sb.querySelector('span').textContent=l.toUpperCase()}
 el.querySelector('.bv-kopf').innerHTML=`<span class="small muted">${esc([r.briefdatum?bvU('briefVom',{d:bvKurz(r.briefdatum)}):bvU('brief'),d?bvU('abgelegt'):''].filter(Boolean).join(' · '))}</span><b${r.absender?' lang="de"':''}>${esc(r.absender||e.name)}</b>`;
 const TAB={erkl:'tabErkl',orig:'tabOrig',antw:'tabAntw'};
 el.querySelectorAll('[data-bvt]').forEach(b=>{const on=b.dataset.bvt===BV.tab;b.textContent=bvU(TAB[b.dataset.bvt]);b.classList.toggle('on',on);b.setAttribute('aria-selected',on?'true':'false')});
 const c=el.querySelector('#bvC'),oben=c.scrollTop,warTab=c.dataset.tab;c.dataset.tab=BV.tab+BV.sicht;
 c.innerHTML=BV.tab==='orig'?bvOrig():BV.tab==='antw'?bvAntw():bvErkl();
 el.querySelector('.bv-foot').innerHTML=bvFuss();
 const im=c.querySelector('#bvImg');if(im&&BV.q.img)im.src=BV.q.img;
 if(c.querySelector('#bvS2'))onPic(c,'bvS2',f=>bvSeite(f));
 const hl=c.querySelector('#bvHl');if(hl&&BV.hlNeu){BV.hlNeu=false;hl.scrollIntoView({block:'center'})}else c.scrollTop=warTab===c.dataset.tab?oben:0}

/* Reiter „Erklärt“ */
function bvErkl(){const r=BV.r,l=bvSpr(),t=r.texte(l),fr=bvFrist(),e=r.erklaert(l,{frist:fr&&fr.d}),g=BV.g;
 const un=x=>x?`<i class="bv-un">${ic('warn',14)} ${esc(bvU(x==='leser'?'unsicherLeser':'unsicher'))}</i>`:'';
 const F=[];   /* die wichtigen Angaben: [Kennung, Name, Wert, Zusatz, unsicher?, durchgestrichen?] */
 if(r.termin)F.push(['termin',t.termin,esc(bvDat(r.termin.d,r.termin.zeit))+(r.termin.ort?`<small lang="de">${esc(r.termin.ort)}</small>`:''),bvRest(r.termin.d),g.termin]);
 if(fr)F.push(['frist',t.frist,esc(bvDat(fr.d)),bvRest(fr.d)+(fr.berechnet?' · '+t.berechnet:''),r.fristWahl.length>1?g.fw[r.fristWahl.findIndex(x=>x.d===fr.d)]:g.frist]);
 if(r.widerspruch)F.push(['wid',l==='de'?t.widerspruch.replace('Widerspruch',r.widerspruch.name):t.widerspruch,esc(bvDat(r.widerspruch.d)),bvRest(r.widerspruch.d)+' · '+t.berechnet,g.wid]);
 if(r.betrag)F.push(['betrag',t.betrag,esc(bvEur(r.betrag.wert)),'',g.betrag,e.negiert&&!g.zahlung]);
 if(r.antrag)F.push(['antrag','',esc(t.antrag[r.antrag.z]),'',null]);
 const heiss=e.negiert?null:(F.find(x=>x[0]==='termin'||x[0]==='frist')||[])[0];   /* das nächste Datum fällt ins Auge */
 const fakten=F.length?`<div class="bv-fakten">${F.map(x=>`<button type="button" class="bv-fakt${x[0]===heiss?' hot':''}${x[4]?' un':''}" data-bvf="${x[0]}">${x[1]?`<span>${esc(x[1])}</span>`:''}<b${x[5]?' class="strich"':''}>${x[2]}</b>${x[3]?`<em>${esc(x[3])}</em>`:''}${un(x[4])}</button>`).join('')}</div>`:(r.fristWahl.length>1?'':`<p class="small muted">${esc(t.frist)}: ${esc(t.fehlt)}</p>`);
 const wahl=r.artWahl.length?`<div class="bv-frage"><b>${esc(t.unsicher)}.</b> ${esc(t.welche)}<div class="opt">${r.artWahl.map(a=>`<button type="button" data-bvw="${a}">${esc(r.artName(a,l))}</button>`).join('')}<button type="button" data-bvw="sonstiges">${esc(t.keins)}</button></div></div>`:'';
 const fristen=r.fristWahl.length>1?`<div class="bv-frage">${esc(t.mehrFristen)}<div class="bv-fw">${r.fristWahl.map((k,i)=>`<div><button type="button" class="chip-btn${BV.fw===k.d?' on':''}" data-bvk="${k.d}" aria-pressed="${BV.fw===k.d}">${esc(bvDat(k.d))}</button><button type="button" class="bv-link" data-bvz="fw:${i}">${esc(t.zeigen)}</button>${g.fw[i]?un(1):''}</div>`).join('')}</div></div>`:'';
 const warn=e.negiert?`<div class="bv-warn"><b>${esc(t.achtung)}:</b> ${esc(g.zahlung?t.neg.konflikt:t.neg[r.zahlung.z])} <button type="button" class="bv-link" data-bvz="zahlung">${esc(t.zeigen)}</button></div>`:'';
 const grund=[g.frist,g.termin,g.wid,g.betrag].filter(Boolean)[0];
 /* Hinweise der Engine sind deutsch (z. B. ein unplausibles Datum, „wird abgebucht“, „Frist läuft ab Zustellung“) – sie bleiben es, mit
    Sprachkennung. Nicht gezeigt wird, was die Oberfläche selbst schon zeigt: „berechnet“ an der Frist, die Fristwahl, die Frage nach der Briefart.
    Lesen zwei Leser verschieden (ergebnis.pruefen, Engine „Kombi“), baut Kleinkram den Satz außerhalb des Deutschen selbst – in der Erklärsprache. */
 const fremd=l!=='de',zwei=fremd&&Array.isArray(r.pruefen)?r.pruefen:[],feld={frist:t.frist,termin:t.termin,betrag:t.betrag,zahlung:bvU('gZahlung')};
 const hin=r.hinweise.filter(h=>!/^(Frist berechnet|mehrere mögliche Fristen|Briefart unsicher)/i.test(h)&&!(zwei.length&&/passt nicht zusammen/.test(h)));
 const spez=zwei.map(x=>`${feld[x.feld]||x.feld}: ${x.feld==='zahlung'?bvU('gZahlungSatz'):x.wortketten!=null&&x.claude!=null?bvU('gZwei',{a:x.wortketten,b:x.claude}):bvU('gEiner',{a:x.wortketten!=null?x.wortketten:x.claude})}`);
 /* Steht schon da, was die zwei Leser gelesen haben, wird der allgemeine Satz dazu nicht wiederholt */
 const genannt=spez.length>0||hin.some(h=>/passt nicht zusammen/.test(h));
 const merk=hin.map(h=>`<p lang="de">${ic('warn',15)} ${esc(h)}</p>`).concat(spez.map(z=>`<p>${ic('warn',15)} ${esc(z)}</p>`))
  .concat(grund&&!(grund==='leser'&&genannt)?[`<p>${ic('warn',15)} ${esc(bvGrund(grund))} ${esc(bvU('vergleichen'))}</p>`]:spez.length?[`<p>${esc(bvU('vergleichen'))}</p>`]:[]);
 const fragen=r.fragen(l),w=r.woerter(l),a=BV.frage!=null?fragen[BV.frage]:null;
 return`${S.set.bvSprGew?'':bvSprZeile('brief')}<div class="bv-in">
  <section class="bv-haupt"><h2>${esc(e.name)}</h2>${wahl}${warn}${fakten}${fristen}${merk.length?`<div class="bv-merk">${merk.join('')}</div>`:''}</section>
  <section><h3>${esc(t.warum)}</h3><p>${esc(e.warum)}</p></section>
  <section><h3>${esc(t.tun)}</h3><ul class="bv-check">${e.tun.map((x,i)=>`<li><label><input type="checkbox" data-bvh="${i}"${BV.haken[i]?' checked':''}><span>${esc(x)}</span></label></li>`).join('')}</ul></section>
  <section><h3>${esc(t.wennNicht)}</h3><p>${esc(e.wennNicht)}</p>${r.folgen?`<button type="button" class="bv-link" data-bvz="folgen">${esc(t.zeigen)}</button>`:''}</section>
  <section><h3>${esc(t.fragen)}</h3><div class="opt bv-fragen">${fragen.map((f,i)=>`<button type="button" data-bvq="${i}" class="${BV.frage===i?'on':''}" aria-pressed="${BV.frage===i}">${esc(f.q)}</button>`).join('')}</div>
   ${a?`<div class="bv-antw" id="bvAns" role="status">${a.a.map(z=>`<p>${esc(z)}</p>`).join('')}${a.liste?`<ul lang="de" dir="ltr">${a.liste.map(z=>`<li>${esc(z)}</li>`).join('')}</ul>`:''}${a.s!=null?`<button type="button" class="bv-link" data-bvz="frage">${esc(t.zeigen)}</button>`:''}</div>`:''}</section>
  ${w.length?`<section><h3>${esc(t.woerter)}</h3><dl class="bv-woerter">${w.map((x,i)=>`<div><dt lang="de" dir="ltr">${esc(x.wort)}</dt><dd>${esc(x.erkl)} <button type="button" class="bv-link" data-bvz="w:${i}">${esc(t.zeigen)}</button></dd></div>`).join('')}</dl></section>`:''}
  </div><p class="small muted bv-hinweis">${esc(bvU('hinweis'))}${l!=='de'&&bvU('roh')?' '+esc(bvU('roh')):''}</p>`}

/* Der Brieftext als Papier: Daten, Beträge und Nummern hervorgehoben, eine Stelle markiert, Unsicheres unterstrichelt */
function bvPapier(){const r=BV.r,t=r.text,hl=BV.hl,P0=new Set([0,t.length]);
 const sp=[].concat(r.marken.map(m=>({s:m.s,e:m.e,k:'tok'})),r.unsicher.map(m=>({s:m.s,e:m.e,k:'un'})),hl?[{s:hl.s,e:hl.e,k:'hl'}]:[]).filter(x=>x.s<x.e&&x.s>=0&&x.e<=t.length);
 sp.forEach(x=>{P0.add(x.s);P0.add(x.e)});const pts=[...P0].sort((a,b)=>a-b);let h='',erst=true;
 for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],in_=k=>sp.some(x=>x.k===k&&x.s<=a&&x.e>=b);let x=esc(t.slice(a,b));
  if(in_('un'))x=`<span class="bv-unz">${x}</span>`;else if(in_('tok'))x=`<span class="bv-tok">${x}</span>`;
  if(in_('hl')){x=`<mark${erst?' id="bvHl"':''}>${x}</mark>`;erst=false}h+=x}
 return h}
/* Reiter „Original“. In einer anderen Sprache als Deutsch sind nur Sätze mit festem Satzmuster übersetzt; die übrigen stehen
   in einfachem Deutsch da und tragen die Marke „Deutsch“ (in der Erklärsprache). */
function bvOrig(){const r=BV.r,l=bvSpr(),t=r.texte(l),S_=r.saetze(l),q=BV.q;
 const kopf=`<div class="seg bv-sicht">${[['satz','satz'],['ganz','ganz']].map(([k,n])=>`<button type="button" data-bvs="${k}" class="${BV.sicht===k?'on':''}" aria-pressed="${BV.sicht===k}">${esc(bvU(n))}</button>`).join('')}</div>`;
 if(BV.sicht==='ganz')return`${kopf}${q.img?`<details class="bv-fotobox"><summary>${esc(bvU('foto'))}${q.seiten>1?` (${esc(bvU('seiten',{n:q.seiten}))})`:''}</summary><img class="bv-foto" id="bvImg" alt="${esc(bvU('fotoAlt'))}"></details>`:''}
  <div class="bv-papier" lang="de" dir="ltr">${bvPapier()}</div>
  ${q.pdfId?'':`<div class="bv-seite"><p class="small muted">${esc(bvU('seiteFrage'))}</p>${picBtns('bvS2',esc(bvU('seiteFoto')),'',esc(bvU('galerie')))}</div>`}`;
 const n=S_.filter(x=>x.art!=='punkt').length,m=S_.filter(x=>x.art==='muster').length;
 return`${kopf}<p class="small muted">${esc(bvU(m>=n?'saetzeAlle':m?'saetze':'saetzeKeine',{m,n}))}</p>
  <ol class="bv-saetze">${S_.map((x,i)=>`<li class="${x.art==='punkt'?'p':''}"><button type="button" data-bvi="${i}" aria-expanded="${BV.auf===i}" lang="${x.sprache}" dir="${x.sprache!=='de'&&t.rtl?'rtl':'ltr'}">${x.html}${x.art==='regel'&&l!=='de'?`<span class="bv-masch" lang="${l}">${esc(bvU('sprDe'))}</span>`:''}</button>
   ${BV.auf===i?`<div class="bv-orig" lang="de" dir="ltr"><small lang="${l}">${esc(bvU('imBrief'))}</small><p>${esc(r.text.slice(x.s,x.e))}</p><button type="button" class="bv-link" data-bvz="s:${i}" lang="${l}">${esc(bvU('imGanzen'))}</button></div>`:''}</li>`).join('')}</ol>`}
/* Reiter „Antworten“ – der Brief an das Amt ist immer Deutsch; was er sagt, steht in der Erklärsprache darüber */
function bvAntw(){const r=BV.r,l=bvSpr(),t=r.texte(l),A=bvAntworten(),a=A.find(x=>x.id===BV.antw),g=BV.g,d=bvDoc();
 return`<p class="small muted">${esc(bvU('antwIntro'))}${l!=='de'&&bvU('antwDeutsch')?' '+esc(bvU('antwDeutsch')):''}</p>
  ${A.length?`<div class="opt bv-antworten">${A.map(x=>`<button type="button" data-bva="${x.id}" class="${BV.antw===x.id?'on':''}" aria-pressed="${BV.antw===x.id}">${esc(x.name)}<small>${esc(x.kurz)}</small></button>`).join('')}</div>`:`<div class="empty">${esc(bvU('antwLeer'))}</div>`}
  ${a?`<div class="bv-brief" id="bvBr"><p class="small muted">${esc(t.antwortSagt)} ${esc(a.kurz)}</p><div class="brief-pv" lang="de" dir="ltr"><p><b>${esc(a.betreff)}</b></p><p>Sehr geehrte Damen und Herren,</p>${a.text.split(/\n\s*\n/).map(p=>`<p>${esc(p).replace(/\n/g,'<br>')}</p>`).join('')}<p>Mit freundlichen Grüßen</p></div>
   <div class="row"><button type="button" class="btn pri grow" id="bvBrS">${ic('mail',18)} ${esc(bvU('alsBrief'))}</button><button type="button" class="btn grow" id="bvBrK">${esc(bvU('kopieren'))}</button></div></div>`:''}
  ${g.zahlbar&&!d?`<button type="button" class="btn block" id="bvZahl2" style="margin-top:14px">${ic('euro',18)} ${esc(bvU('ueberweisen'))}</button><p class="small muted">${esc(bvU('ueberweisenHinweis'))}</p>`:''}
  <button type="button" class="btn block ghost" id="bvFrei" style="margin-top:14px">${esc(bvU('eigener'))}</button>`}
/* Knöpfe unten */
function bvFuss(){const r=BV.r,d=bvDoc(),task=BV.taskId&&S.tasks.find(x=>x.id===BV.taskId),datum=!!(r.termin||r.frist||r.widerspruch||r.fristWahl.length);
 const a=task?`<button type="button" class="btn grow" id="bvAufZ">${ic('check',18)} ${esc(bvU(task.done?'aufgErledigt':'aufgAnsehen'))}</button>`:`<button type="button" class="btn grow" id="bvAuf">${ic('task',18)} ${esc(bvU(datum?'fristAufg':'alsAufg'))}</button>`;
 if(d)return a+(d.kind==='rechnung'?`<button type="button" class="btn pri grow" id="bvRe">${ic('euro',18)} ${esc(bvU('rechnung'))}</button>`:`<button type="button" class="btn grow${bvStand(d)==='erledigt'?' bv-erl':' pri'}" id="bvErl" aria-pressed="${bvStand(d)==='erledigt'}">${ic('check',18)} ${esc(bvU(bvStand(d)==='erledigt'?'erledigt':'alsErledigt'))}</button>`);
 return a+(BV.g.zahlbar?`<button type="button" class="btn pri grow" id="bvZahl">${ic('euro',18)} ${esc(bvU('ueberweisen'))}</button>`:`<button type="button" class="btn pri grow" id="bvAb">${ic('folder',18)} ${esc(bvU('ablegen'))}</button>`)}

/* ---------- Bedienung ---------- */
function bvZeig(s,e){if(s==null)return;BV.tab='orig';BV.sicht='ganz';BV.hl={s,e};BV.hlNeu=true;bvZeichne()}
function bvEreignisse(el){
 el.addEventListener('change',ev=>{const h=ev.target.closest('[data-bvh]');if(h){BV.haken[+h.dataset.bvh]=h.checked;bvMerk()}});
 el.addEventListener('click',ev=>{const T=s=>ev.target.closest(s);if(!BV)return;const r=BV.r;let b;
  if(T('#bvX')){bvZu();return}
  if(T('#bvMehr')){bvMenue();return}
  if(T('#bvSprB')){bvSprSheet();return}
  if((b=T('[data-bvt]'))){BV.tab=b.dataset.bvt;bvZeichne();return}
  if((b=T('[data-bvs]'))){BV.sicht=b.dataset.bvs;bvZeichne();return}
  if((b=T('[data-bvw]'))){BV.art=b.dataset.bvw;BV.frage=null;BV.antw=null;if(bvNeu()){bvMerk();bvZeichne()}return}
  if((b=T('[data-bvk]'))){BV.fw=BV.fw===b.dataset.bvk?null:b.dataset.bvk;bvMerk();bvZeichne();return}
  if((b=T('[data-bvq]'))){BV.frage=BV.frage===+b.dataset.bvq?null:+b.dataset.bvq;bvZeichne();const a=$('#bvAns');a&&a.scrollIntoView({block:'nearest'});return}
  if((b=T('[data-bvi]'))){BV.auf=BV.auf===+b.dataset.bvi?null:+b.dataset.bvi;bvZeichne();return}
  if((b=T('[data-bva]'))){BV.antw=BV.antw===b.dataset.bva?null:b.dataset.bva;bvZeichne();const a=$('#bvBr');a&&a.scrollIntoView({block:'nearest'});return}
  if((b=T('[data-bvf]'))){const k=b.dataset.bvf,x=k==='termin'?r.termin:k==='frist'?bvFrist():k==='wid'?r.widerspruch:k==='betrag'?r.betrag:r.antrag;if(x)bvZeig(x.s,x.e);return}
  if((b=T('[data-bvz]'))){const k=b.dataset.bvz,l=bvSpr();let x=null;
   if(k==='folgen')x=r.folgen;else if(k==='zahlung')x=r.zahlung;else if(k==='frage')x=r.fragen(l)[BV.frage];
   else if(k.startsWith('fw:'))x=r.fristWahl[+k.slice(3)];else if(k.startsWith('w:'))x=r.woerter(l)[+k.slice(2)];else if(k.startsWith('s:'))x=r.saetze(l)[+k.slice(2)];
   if(x)bvZeig(x.s,x.e);return}
  if(T('#bvAuf')){bvAufgabe();return}
  if(T('#bvAufZ')){if(typeof taskSheet==='function')taskSheet(BV.taskId);return}
  if(T('#bvAb')){bvAblegen();return}
  if(T('#bvZahl')||T('#bvZahl2')){bvZahlen();return}
  if(T('#bvRe')){const id=BV.q.docId;bvZu(true);docSheet(id);return}
  if(T('#bvErl')){const d=bvDoc();if(d){const neu=bvStand(d)==='erledigt'?'offen':'erledigt';d.brief=Object.assign(bvMeta(),{status:neu});save();if(neu==='erledigt')pts(5,'Brief erledigt');render();bvZeichne()}return}
  if(T('#bvBrS')){bvAntwortBrief();return}
  if(T('#bvBrK')){const a=bvAntworten().find(x=>x.id===BV.antw);if(a)bvKopieren(`${a.betreff}\n\nSehr geehrte Damen und Herren,\n\n${a.text}\n\nMit freundlichen Grüßen`);return}
  if(T('#bvFrei')){if(typeof briefStart==='function')briefStart();return}})}
function bvKopieren(t){const ok=()=>toast(bvU('kopiert')),nein=()=>toast(bvU('kopierFehler'));try{navigator.clipboard.writeText(t).then(ok,nein)}catch(e){nein()}}

/* Mehr: Briefart ändern, Text korrigieren, nur ablegen */
function bvMenue(){const r=BV.r,l=bvSpr(),t=r.texte(l),d=bvDoc(),arten=r.arten&&r.arten.length?r.arten:BV_ARTEN;
 const name=a=>a==='sonstiges'?bvU('etwasAnderes'):r.artName(a,l),als=l==='de'&&BV_KURZ[r.art]?BV_KURZ[r.art]:r.artName(r.art,l);
 sheet(`<h2>${esc(bvU('mehr'))}</h2><div class="stack">
  <button type="button" class="btn block" id="bvmA">${esc(bvU('artAendern'))}</button>
  <button type="button" class="btn block" id="bvmT">${esc(bvU('textKorr'))}</button>
  ${!d&&BV.g.zahlbar?`<button type="button" class="btn block" id="bvmD">${esc(bvU('nurDok'))}</button>`:''}</div>
  <p class="small muted" style="margin-top:14px">${esc(bvU('erkanntAls',{a:als}))}${r.treffer.length?esc(bvU('an',{w:r.treffer.slice(0,6).join(', ')})):''}. ${esc(bvU('ausgewertet',{e:[r.engineName,r.version].filter(Boolean).join(' ')}))}</p>`,s=>{s.lang=l;
  s.querySelector('#bvmA').onclick=()=>sheet(`<h2>${esc(t.welche)}</h2><div class="opt">${arten.map(a=>`<button type="button" data-a="${a}" class="${r.art===a?'on':''}">${esc(name(a))}</button>`).join('')}</div>`,x=>{x.lang=l;x.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{closeSheet();BV.art=b.dataset.a;BV.frage=null;BV.antw=null;if(bvNeu()){bvMerk();bvZeichne()}})});
  s.querySelector('#bvmT').onclick=()=>sheet(`<h2>${esc(bvU('textKorr'))}</h2><p class="small muted">${esc(bvU('textKorrHinweis'))}</p><textarea class="inp mono" id="bvTxt" rows="14" style="font-size:.8rem" lang="de">${esc(BV.q.text)}</textarea><div class="sheet-foot"><button type="button" class="btn pri block" id="bvTxtOk">${esc(bvU('neuAuswerten'))}</button></div>`,x=>{x.lang=l;x.querySelector('#bvTxtOk').onclick=()=>{const v=x.querySelector('#bvTxt').value;if(v.trim().length<40){toast(bvU('zuWenig'));return}const alt=BV.q.text;BV.q.text=v;BV.q.ocr=null;BV.q.blaetter=null;
   if(!bvNeu()){BV.q.text=alt;bvNeu();toast(bvU('nichtAuswertbar'));return}const dd=bvDoc();if(dd){dd.raw=v.slice(0,12000);bvMerk()}closeSheet();BV.hl=null;bvZeichne()}});
  const dk=s.querySelector('#bvmD');dk&&(dk.onclick=()=>{closeSheet();bvAblegen()})})}

/* ---------- Ausgänge ---------- */
/* Frist → Aufgabe, als Entwurf: Der Nutzer sieht alles und bestätigt. Unsichere Daten werden nicht vorbelegt. */
function bvAufgabe(){const r=BV.r,g=BV.g,l=bvSpr(),t=r.texte(l),fr=bvFrist(),e=r.erklaert(bvAufgSpr(),{frist:fr&&fr.d});
 const x=r.termin?{d:r.termin.d,un:g.termin,was:t.termin,s:r.termin.s,e:r.termin.e}:fr?{d:fr.d,un:r.fristWahl.length>1?g.fw[r.fristWahl.findIndex(k=>k.d===fr.d)]:g.frist,was:t.frist,s:fr.s,e:fr.e}:r.widerspruch?{d:r.widerspruch.d,un:g.wid,was:l==='de'?r.widerspruch.name+'sfrist':t.widerspruch,s:null,e:null}:null;
 const wahl=!x&&r.fristWahl.length>1?r.fristWahl:[];
 const zahl=!e.negiert&&r.betrag&&/mahnung|zahlungsaufforderung|rueckforderung/.test(r.art);
 sheet(`<h2>${esc(bvU('aufgTitel'))}</h2><p class="small muted">${esc(bvU('aufgEntwurf'))}</p>
  <label class="f">${esc(bvU('was'))}<input class="inp" id="bvaT" value="${esc(bvAufgTitel(r,e.negiert))}"></label>
  <label class="f">${esc(bvU('faellig'))}<input class="inp" type="date" id="bvaD" value="${x&&!x.un?x.d:''}"></label>
  ${x&&x.un?`<div class="bv-merk"><p>${ic('warn',15)} ${esc(bvU('datumUnsicher'))}</p><button type="button" class="chip-btn" data-d="${x.d}">${esc(bvU('uebernehmen',{d:bvKurz(x.d)}))}</button></div>`:''}
  ${wahl.length?`<div class="bv-merk"><p>${ic('warn',15)} ${esc(bvU('mehrFristenAufg'))}</p><div class="row">${wahl.map(k=>`<button type="button" class="chip-btn" data-d="${k.d}">${esc(bvKurz(k.d))}</button>`).join('')}</div></div>`:''}
  ${x&&x.s!=null?`<p class="small muted">${esc(bvU('imBriefSteht',{w:x.was,t:r.text.slice(x.s,x.e).replace(/\s+/g,' ').slice(0,160)}))}</p>`:x&&!x.un?`<p class="small muted">${esc(bvU('berechnet',{w:x.was}))}</p>`:''}
  ${zahl?`<p class="small muted">${esc(bvU('betragLaut',{b:bvEur(r.betrag.wert)}))}${g.betrag?esc(bvU('betragUnsicher')):''}. ${esc(bvU('ueberweistNichts'))}</p>`:''}
  <details><summary>${esc(bvU('schritte',{n:e.tun.length}))}</summary><ul class="bv-schritte">${e.tun.map(s=>`<li>${esc(s)}</li>`).join('')}</ul></details>
  <div class="sheet-foot"><button type="button" class="btn pri block" id="bvaOk">${esc(bvU('aufgOk'))}</button></div>`,s=>{s.lang=l;
  s.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{s.querySelector('#bvaD').value=b.dataset.d});
  s.querySelector('#bvaOk').onclick=()=>{const ti=s.querySelector('#bvaT').value.trim(),due=s.querySelector('#bvaD').value||null;if(!ti){toast(bvU('brauchtNamen'));return}
   const d=bvDoc(),task={id:uid(),title:ti,cat:'verwaltung',due,created:today(),postponed:0,started:false,done:null,steps:e.tun.map(z=>({t:z,done:false})),cost:null,bundle:'',buddy:null,brief:1};if(d)task.docRef=d.id;
   S.tasks.push(task);BV.taskId=task.id;bvMerk();save();closeSheet();render();bvZeichne();toast(due?bvU('angelegtAm',{d:bvKurz(due)}):bvU('angelegtOhne'))}})}
/* Ablegen über das normale Fenster „Dokument ablegen“ (deutsch wie die Ablage) – mit Titelvorschlag, Foto und Text; die Briefdaten wandern mit */
function bvAblegen(){const q=BV.q,r=BV.r;if(q.docId)return;const fr=bvFrist(),x=r.termin||fr||r.widerspruch,e=r.erklaert(bvAufgSpr(),{frist:fr&&fr.d});
 const un=r.termin?BV.g.termin:fr?BV.g.frist:BV.g.wid;
 newDocSheet({img:q.img,text:q.text,title:bvTitel(r)||guessDocTitle(q.text),stapelId:q.stapelId,galId:q.galId,pdfId:q.pdfId,brief:bvMeta(),
  /* noch keine Aufgabe angelegt: die Frist als Vorschlag mit ins Ablege-Fenster – abwählbar, bei unsicherem Datum nicht vorgewählt */
  briefFrist:!BV.taskId&&x?{kind:bvAufgName(r,e.negiert),titel:bvAufgTitel(r,e.negiert),date:x.d,off:!!un,calc:un?'Datum unsicher gelesen':r.termin?'Termin aus dem Brief':'Frist aus dem Brief',ctx:x.s!=null?r.text.slice(x.s,x.e).replace(/\s+/g,' '):'berechnet',steps:e.tun.map(z=>({t:z,done:false})),bv:1}:null,
  dann:o=>{if(!BV)return;BV.q.docId=o.id;if(q.stapelId)BV.q.ausStapel=true;BV.q.stapelId=null;if(o.brief&&o.brief.taskId)BV.taskId=o.brief.taskId;
   const t=BV.taskId&&S.tasks.find(z=>z.id===BV.taskId);if(t&&!t.docRef)t.docRef=o.id;bvMerk();bvZeichne()}})}
/* Zahlungsaufforderung mit IBAN → Kleinkrams Rechnungs-Fenster (GiroCode, Ablegen). Keine eigene Zahlungslogik. */
function bvZahlen(){const q=BV.q,inv=BV.g.inv;if(!inv){toast(bvU('keineZahlung'));return}
 const d=Object.assign({},inv,{brief:bvMeta()});if(q.stapelId)d.stapelId=q.stapelId;const img=q.img;bvZu(true);invoiceSheet(d,img,'ocr')}
/* Antwort → „Brief schreiben“ (DIN 5008), von dort weiter zu „PDF & Unterschrift“ */
function bvAntwortBrief(){const r=BV.r,a=bvAntworten().find(x=>x.id===BV.antw);if(!a||typeof briefSheet!=='function')return;
 briefSheet('frei',{an:[r.absender,r.adresse].filter(Boolean).join('\n'),betreff:a.betreff,text:a.text,ref:r.nummer?[[r.nummer.label,r.nummer.wert]]:[]})}
/* weitere Seite desselben Briefs: lesen, anhängen, neu auswerten */
async function bvSeite(file){if(!BV)return;const q=BV.q;let im;try{im=await prepDoc(file,{ask:true})}catch(e){toast(bvU('bildFehler'));return}if(!im||!BV)return;
 toast(bvU('leseSeite'));let res=null;try{res=await ocrFull(im)}catch(e){}
 if(!BV)return;if(!res||!String(res.text||'').trim()){toast(bvU('keinTextSeite'));return}
 q.text=q.text+'\n\n'+res.text;if(q.blaetter&&res.lines){q.blaetter.push(res);try{q.ocr=ocrJoin(q.blaetter)}catch(e){q.ocr=null}}else q.ocr=null;
 try{const a=await loadImgSrc(q.img),b=await loadImgSrc(canvasOf(im,1400).toDataURL('image/jpeg',.72));q.img=stackImg([a,b],1100)}catch(e){}
 q.seiten++;bvNeu();const d=bvDoc();if(d){d.raw=q.text.slice(0,12000);if(q.img){try{await IDB.put(d.id,q.img);d.hasImg=true}catch(e){}}bvMerk()}
 bvZeichne();toast(bvU('seiteDazu',{n:q.seiten}))}

/* ---------- Eingang über „Alles“: Brief verstehen ---------- */
function bvStart(text,offen){const L=S.docs.filter(d=>d.brief).sort((a,b)=>(b.date||'').localeCompare(a.date||'')).slice(0,5),l=bvSpr(),tok='k'+uid();
 BV_NEUF={tok,fn:()=>{const s=$('#sheetHost'),tx=s&&s.querySelector('#bvTx'),de=s&&s.querySelector('details');bvStart(tx?tx.value:'',!!(de&&de.open))}};
 sheet(`<div class="fc-head"><span class="fc-ic">${ic('bulb',28)}</span><div class="grow"><div class="date-line">${esc(bvU('papiere'))}</div><h2>${esc(bvU('titel'))}</h2></div></div>
  <p class="muted">${esc(bvU('startText'))}</p>${bvSprZeile('start',tok)}
  ${picBtns('bvF',esc(bvU('fotografieren')),'pri',esc(bvU('galerie')))}
  <details style="margin-top:10px"${offen?' open':''}><summary>${esc(bvU('textStatt'))}</summary><textarea class="inp" id="bvTx" rows="6" placeholder="${esc(bvU('textPlatz'))}" lang="de">${esc(text||'')}</textarea><button type="button" class="btn block" id="bvTxGo" style="margin-top:8px">${esc(bvU('erklaeren'))}</button></details>
  ${L.length?`<h3 style="margin-top:16px">${esc(bvU('zuletzt'))}</h3><div class="card" style="padding:4px 0" lang="de">${L.map(d=>{const z=bvZeile(d);return`<div class="li" data-act="bvDoc" data-id="${d.id}" style="cursor:pointer"><div class="grow"><p>${esc(d.title||'Brief')}</p><p class="small muted">${esc(z.sub)}</p></div>${z.chip}</div>`}).join('')}</div>`:''}
  <p class="small muted" style="margin-top:14px">${esc(bvU('lokal'))}</p>`,s=>{s.lang=l;
  onPic(s,'bvF',f=>{closeSheet();bvFoto(f)});
  s.querySelector('#bvTxGo').onclick=()=>{const v=s.querySelector('#bvTx').value;if(v.trim().length<40){toast(bvU('bitteText'));return}closeSheet();if(!bvOeffnen({text:v}))toast(bvU('nichtAuswertbar'))}})}
/* Foto → aufbereiten → lesen → Brief-Bildschirm (ohne Umweg über die Rechnungs-Erkennung: Wer hier fotografiert, will die Erklärung) */
async function bvFoto(file){let im;try{im=await prepDoc(file,{ask:true})}catch(e){toast(bvU('bildFehler'));return}
 if(!im){toast(bvU('bildFehler'));return}const img=canvasOf(im,1400).toDataURL('image/jpeg',.72),de=bvSpr()==='de';let stop=false;LASTSCAN={ims:[im],img};
 sheet(`<h2>${esc(bvU('lese'))}</h2><p class="muted" id="oM">${esc(bvU('erkenne'))}</p><span class="bar" style="width:100%"><i id="oB" style="width:8%"></i></span><button type="button" class="btn ghost" id="oX">${esc(bvU('abbrechen'))}</button>`,s=>s.querySelector('#oX').onclick=()=>{stop=true;closeSheet()});
 /* die Fortschritts-Meldungen der Texterkennung sind deutsch – in einer anderen Sprache bleibt die eigene Zeile stehen */
 let res={text:'',lines:[]};try{res=await ocrFull(im,(msg,pr)=>{const m=$('#oM'),b=$('#oB');if(m&&de)m.textContent=msg;if(b)b.style.width=Math.max(8,Math.round(pr*100))+'%'})}catch(e){}
 if(stop)return;closeSheet();const text=res.text||'';
 if(text.trim().length<40){toast(bvU('kaumText'));return}
 if(!bvOeffnen({text,img,ocr:res,stapelId:file._stapel||null}))newDocSheet({img,text,title:guessDocTitle(text),stapelId:file._stapel||null})}

/* ---------- PDF mit Textebene (z. B. per „Teilen → Kleinkram“) ---------- */
async function bvPdfText(id){try{const b=await pdfLoadBytes(id);if(!b)return'';const J=await pdfJs(),d=await J.getDocument(pdfOpts(b.slice())).promise,out=[];
  for(let i=1;i<=Math.min(d.numPages,8);i++){const pg=await d.getPage(i),tc=await pg.getTextContent();let z='',y=null;
   for(const it of tc.items){const yy=it.transform?Math.round(it.transform[5]):null;if(z&&y!=null&&yy!=null&&Math.abs(yy-y)>2&&!z.endsWith('\n'))z+='\n';else if(z&&!/\s$/.test(z)&&it.str&&!/^\s/.test(it.str))z+=' ';z+=it.str;if(it.hasEOL&&!z.endsWith('\n'))z+='\n';if(yy!=null)y=yy}
   out.push(z.replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim())}
  try{d.destroy()}catch(e){}return out.filter(Boolean).join('\n\n')}catch(e){return''}}
async function bvPdf(id){const t=await bvPdfText(id);if(t.trim().length<40){toast(bvU('pdfOhneText'));return false}
 const d=S.docs.find(x=>x.pdfId===id&&x.brief);if(d){bvAusAblage(d.id);return true}
 if(!bvOeffnen({text:t,pdfId:id})){toast(bvU('nichtAuswertbar'));return false}return true}
/* frisch geteilte PDF: nur wenn sicher ein Brief drinsteht, die Erklärung anbieten. Liefert true, wenn das Angebot gezeigt wird. */
async function bvPdfAngebot(id,sonst){if(!bvAn())return false;const t=await bvPdfText(id),e=bvErkennen(t);if(!e)return false;
 bvAnbieten({r:e.r,text:t,pdfId:id,sonst,sonstArt:'pdf'});return true}

/* ---------- Anmelden: Katalog, Erklärung beim ersten Öffnen, Neu-Hinweis, Klicks ----------
   Bewusst nicht in „Für den Anfang“, nicht als Widget, nicht als Frage des Tages: „Brief verstehen“ bleibt unsichtbar, bis ein Brief erkannt wird. */
/* Nur wenn eine Engine geladen ist (Engines melden sich vor dieser Datei an) – ohne Engine gibt es „Brief verstehen“ schlicht nicht. */
const BV_DABEI=typeof bvEngineListe==='function'&&bvEngineListe().length>0;
if(BV_DABEI&&typeof FN!=='undefined'&&typeof FNI!=='undefined'&&!FNI.verstehen){
 const f={id:'verstehen',t:'Brief verstehen',k:'Brief verstehen',th:'papiere',ic:'bulb',mod:'papier',needs:()=>bvDa(),
  n:'Brief vom Amt fotografieren: Kleinkram erklärt ihn in einfachen Worten, zeigt die Frist und was zu tun ist.',
  b:'Brief vom Jobcenter fotografieren – du siehst sofort: Unterlagen bis zum 28. schicken, sonst gibt es kein Geld.',
  s:'amt jobcenter brief briefe verstehen erklären erklärung übersetzen übersetzung behörde behördenbrief bescheid amtsdeutsch einfache sprache leichte frist mahnung finanzamt familienkasse krankenkasse rentenversicherung ausländerbehörde post schreiben anhörung widerspruch einladung was steht da was muss ich tun türkisch türkçe englisch english erklärsprache',
  open:()=>bvStart(),st:()=>nTxt(S.docs.filter(d=>d.brief).length,'Brief','Briefe')};
 const i=FN.findIndex(x=>x.id==='stapel');FN.splice(i<0?FN.length:i+1,0,f);FNI.verstehen=f;try{FNIDX=null}catch(e){}}
if(BV_DABEI&&typeof EIN!=='undefined'&&!EIN.verstehen)EIN.verstehen={s:['Brief fotografieren oder den Text einfügen. Kleinkram liest ihn im Gerät.','Du siehst in einfachen Worten: Warum kommt der Brief, was ist zu tun, bis wann – und was passiert sonst.','Die Frist wird auf Wunsch zur Aufgabe, und für die Antwort gibt es fertige Briefe. Nichts geschieht von allein.'],los:['Los']};
if(BV_DABEI&&typeof NEU!=='undefined'&&!NEU.some(n=>n.id==='verstehen'))NEU.push({id:'verstehen',t:'Neu: Brief verstehen',p:['<b>Brief vom Amt fotografieren:</b> Kleinkram erklärt ihn in einfachen Worten – warum er kommt, was zu tun ist, bis wann, und was sonst passiert.','<b>Fällt von selbst auf:</b> Erkennt Kleinkram beim Fotografieren einen Brief, bietet es die Erklärung an. Sonst bleibt alles wie bisher.','<b>Frist und Antwort:</b> Die Frist wird auf Wunsch zur Aufgabe, für die Antwort gibt es fertige Briefe zum Unterschreiben.','<b>Alles im Gerät:</b> feste Regeln, keine KI, kein Internet. Soll Kleinkram nicht von sich aus fragen: Alles → Allgemein.'],go:['bvStart','Ausprobieren']});
document.addEventListener('click',e=>{const s=e.target.closest&&e.target.closest('[data-bvspr]');if(s){bvSprSetzen(s.dataset.bvspr,s);return}
 const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
 if(a==='bvStart'){closeSheet();fnOpen('verstehen')}
 else if(a==='bvDoc'){e.stopPropagation();closeSheet();bvAusAblage(el.dataset.id)}
 else if(a==='bvPdf'){e.stopPropagation();closeSheet();bvPdf(el.dataset.id)}});
document.addEventListener('change',e=>{const t=e.target;if(!t)return;
 if(t.id==='setBvE'){S.set.bvEngine=t.value;save();const E=bvEngine();toast('Briefe wertet jetzt '+(E?E.name:'keine Engine')+' aus')}
 else if(t.id==='setBvS')bvSprSetzen(t.value,t)});
