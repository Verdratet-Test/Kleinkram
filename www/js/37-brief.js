/* Kleinkram · Brief verstehen: Oberfläche
   Ein Brief-Bildschirm mit drei Reitern (Erklärt · Original · Antworten), die Eingänge (Plus/Foto, Papier-Stapel, Ablage,
   geteilte PDF, Kachel in „Alles“) und die Ausgänge (Aufgabe als Entwurf, Rechnungs-Weg, Antwortbrief, Ablage).
   Diese Datei spricht nie direkt mit einer Engine, nur mit der Zwischenschicht (36): bvLesen(text) → Ergebnis.
   Regeln: nichts wird von allein angelegt, bezahlt oder verschickt; unsicher gelesene Zahlen werden markiert und nie
   ungefragt übernommen; alles läuft im Gerät. */
"use strict";

/* ---------- Grundlagen ---------- */
const bvDa=()=>typeof bvEngine==='function'&&mod('papier')&&!!bvEngine();   /* eine Engine ist geladen, „Rechnungen & Papierkram“ ist an */
const bvAn=()=>bvDa()&&S.set.bv!==false;                 /* … und Kleinkram darf Briefe von sich aus erkennen und die Erklärung anbieten (Alles → Allgemein) */
const bvSpr=()=>'de';                                    /* Sprache der Erklärung – bis die Sprachwahl kommt: Einfaches Deutsch */
const BV_CONF=60;                                        /* Lese-Sicherheit einer Zeile (0–100): darunter gilt eine Zahl als unsicher gelesen */
/* Briefe, bei denen die Erklärung vor der Rechnung kommt, auch wenn eine IBAN draufsteht */
const BV_AMT=['mitwirkung','einladung','anhoerung','rueckforderung','bewilligung','ablehnung','mahnung','erinnerung_steuer'];
const BV_ARTEN=['mitwirkung','einladung','anhoerung','rueckforderung','bewilligung','ablehnung','mahnung','zahlungsaufforderung','erinnerung_steuer','information','sonstiges'];
/* Kurzname der Briefart (Titel in der Ablage) und Vorschlag für die Aufgabe – beides Deutsch wie der Rest der App */
const BV_KURZ={mitwirkung:'Unterlagen nachreichen',einladung:'Einladung zum Termin',anhoerung:'Anhörung',rueckforderung:'Rückforderung',bewilligung:'Bewilligung',ablehnung:'Ablehnung',mahnung:'Mahnung',zahlungsaufforderung:'Zahlungsaufforderung',erinnerung_steuer:'Erinnerung Steuererklärung',information:'Information',sonstiges:'Brief'};
const BV_AUFGABE={mitwirkung:'Unterlagen nachreichen',einladung:'Termin wahrnehmen',anhoerung:'Anhörung beantworten',rueckforderung:'Rückforderung prüfen: Widerspruch oder zahlen',bewilligung:'Bescheid prüfen und aufheben',ablehnung:'Ablehnung prüfen, ggf. Widerspruch einlegen',mahnung:'Mahnung bezahlen',zahlungsaufforderung:'Rechnung bezahlen',erinnerung_steuer:'Steuererklärung abgeben',information:'Brief lesen und ablegen',sonstiges:'Brief prüfen'};
/* Kleinkrams eigene Beschriftungen auf dem Brief-Bildschirm (die Erklärtexte selbst kommen aus der Engine) */
const BV_T={tabs:[['erkl','Erklärt'],['orig','Original'],['antw','Antworten']],
 unsicher:'unsicher gelesen – bitte mit dem Brief vergleichen',
 hinweis:'Kleinkram erklärt nach festen Regeln – ohne KI, ohne Internet. Der Brief verlässt das Handy nicht. Das ersetzt keine Beratung: Es gilt, was im Brief steht.'};

let BV=null;   /* der offene Brief: {q: Quelle, r: Ergebnis, g: Gegenprobe, tab, sicht, frage, antw, auf, hl, art, fw, haken, taskId} */
const bvDoc=()=>BV&&BV.q.docId?S.docs.find(x=>x.id===BV.q.docId)||null:null;
const bvT=()=>BV.r.texte(bvSpr());
function bvDat(d,zeit){const x=P(d);if(zeit){const[h,m]=zeit.split(':').map(Number);x.setHours(h,m)}
 return new Intl.DateTimeFormat(bvT().loc,zeit?{weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}:{day:'numeric',month:'long',year:'numeric'}).format(x)}
const bvEur=n=>new Intl.NumberFormat(bvT().loc,{style:'currency',currency:'EUR'}).format(n);
const bvRest=d=>{const t=bvT(),n=diff(today(),d);return n>0?t.noch(n):n===0?t.heute:t.vorbei(-n)};
const bvAntworten=()=>BV.r.antworten(bvSpr(),{frist:(bvFrist()||{}).d});
/* Die Frist, die gilt: Stehen mehrere mögliche im Brief, gilt erst die, die der Nutzer gewählt hat – nie still die erste. */
function bvFrist(){const r=BV.r;if(r.fristWahl.length>1){const w=r.fristWahl.find(x=>x.d===BV.fw);return w?{d:w.d,s:w.s,e:w.e,berechnet:null}:null}return r.frist}

/* ---------- Gegenprobe: Wie sicher sind Frist, Termin, Betrag und die Aussage zum Zahlen? ----------
   Drei Quellen, unabhängig von der Engine: (1) was die Engine selbst als unsicher meldet, (2) die Lese-Sicherheit der Zeile
   aus der Texterkennung, (3) Kleinkrams Rechnungs-Leser als zweiter Leser für Betrag und Zahlungsaufforderung. */
function bvZeileUnsicher(q,roh){const L=q.ocr&&q.ocr.lines;if(!L||!roh)return false;const k=String(roh).replace(/\s+/g,'').toLowerCase();if(k.length<4)return false;
 return L.some(z=>z.conf!=null&&z.conf>=0&&z.conf<BV_CONF&&String(z.text||'').replace(/\s+/g,'').toLowerCase().includes(k))}
function bvPruefen(r,q){const g={frist:null,fw:[],termin:null,wid:null,betrag:null,betragAnders:null,zahlung:null,zahlbar:false,inv:null};
 const zahlen=x=>x?r.marken.filter(m=>m.s>=x.s&&m.e<=x.e).map(m=>r.text.slice(m.s,m.e)):[];
 const un=x=>!x?null:r.unsicher.some(u=>u.s<x.e&&u.e>x.s)?'Eine Ziffer ist unsicher gelesen.':zahlen(x).some(t=>bvZeileUnsicher(q,t))?'Die Zeile ist unscharf gelesen.':null;
 g.frist=un(r.frist);g.fw=r.fristWahl.map(un);g.termin=un(r.termin);g.wid=un(r.widerspruch);
 if(r.betrag)g.betrag=r.unsicher.some(u=>u.s<r.betrag.e&&u.e>r.betrag.s)?'Eine Ziffer ist unsicher gelesen.':bvZeileUnsicher(q,r.betrag.roh)?'Die Zeile ist unscharf gelesen.':null;
 let inv=null;try{if(typeof parseInvoice==='function'&&(r.betrag||r.zahlung))inv=parseInvoice(q.ocr&&q.ocr.lines&&q.ocr.lines.length?q.ocr:{text:q.text})}catch(e){inv=null}
 if(inv&&!inv.keinBeleg){g.inv=inv;
  if(r.betrag&&inv.amount&&Math.abs(inv.amount-r.betrag.wert)>.005){g.betragAnders=inv.amount;g.betrag='Im Brief stehen mehrere Beträge. Kleinkrams Rechnungs-Leser findet '+eur(inv.amount)+'.'}
  const fordert=!!(inv.iban&&inv.amount&&!inv.bezahlt&&!inv.lastschrift&&!inv.guthaben);
  /* Die Engine liest „nicht zahlen“, der Rechnungs-Leser sieht eine Zahlungsaufforderung mit Bankverbindung: Dann behauptet Kleinkram nichts. */
  if(r.zahlung&&/^(nein|nochnicht|nichterneut)$/.test(r.zahlung.z)&&fordert)g.zahlung='widerspruch';
  /* Weg ins Rechnungs-Fenster: auch wenn die IBAN nicht sicher zu lesen war – dort steht sie dann rot zum Nachtragen */
  g.zahlbar=!!(r.zahlung&&r.zahlung.z==='ja'&&inv.amount&&!inv.bezahlt&&!inv.lastschrift&&!inv.guthaben&&(inv.iban||inv.ibanTry||/\bIBAN\b/i.test(q.text)))}
 return g}
/* neu auswerten (nach Art-Wahl, Textänderung, weiterer Seite) */
function bvNeu(){const r=bvLesen(BV.q.text,BV.art?{art:BV.art}:{});if(!r)return false;BV.r=r;BV.g=bvPruefen(r,BV.q);
 if(BV.fw&&!r.fristWahl.some(x=>x.d===BV.fw))BV.fw=null;return true}
/* Wird ein Brief erkannt? Für Plus/Foto und das Ablegen: nur dann bietet sich „Brief verstehen“ an – sonst bleibt es unsichtbar. */
function bvErkennen(text,immer){if(!(immer?bvDa():bvAn()))return null;const r=bvLesen(text);if(!r||!(r.erkannt||r.artWahl.length))return null;return{r,amt:r.erkannt&&BV_AMT.includes(r.art)}}
/* Was in der Ablage am Dokument steht */
function bvMetaVon(r,frist){return{art:r.art,erkannt:!!r.erkannt,absender:r.absender||'',frist:frist||null,termin:r.termin?r.termin.d:null,widerspruch:r.widerspruch?r.widerspruch.d:null,betrag:r.betrag?r.betrag.wert:null,status:'offen',haken:[],taskId:null,engine:r.engine||''}}
const bvMeta=()=>{const fr=bvFrist(),m=bvMetaVon(BV.r,fr?fr.d:null),d=bvDoc();return Object.assign(m,{status:d&&d.brief&&d.brief.status||'offen',haken:BV.haken.slice(),taskId:BV.taskId||null,artFest:BV.art||null,fristFest:BV.fw||null})};
function bvMetaAus(text){const e=bvErkennen(text);if(!e)return null;const r=e.r;return bvMetaVon(r,r.fristWahl.length>1?null:r.frist?r.frist.d:null)}
const bvTitel=r=>[r.absender,r.erkannt?BV_KURZ[r.art]:null].filter(Boolean).join(' – ');
/* Stand eines abgelegten Briefs: erledigt, wenn so markiert oder die Aufgabe dazu erledigt ist */
function bvStand(d){const m=d&&d.brief;if(!m)return null;const t=m.taskId&&S.tasks.find(x=>x.id===m.taskId);return m.status==='erledigt'||(t&&t.done)?'erledigt':'offen'}
/* Ablage-Liste: zweite Zeile und Marke */
function bvZeile(d){const m=d.brief;if(!m)return null;const st=bvStand(d),f=st==='offen'?(m.termin&&diff(today(),m.termin)>=0?m.termin:m.frist||m.widerspruch):null,k=f?diff(today(),f):null;
 return{sub:'Brief'+(m.erkannt&&BV_KURZ[m.art]?' · '+BV_KURZ[m.art]:''),chip:st==='erledigt'?'<span class="chip ok">erledigt</span>':f?`<span class="chip ${k<0?'crit':k<=3?'warn':'stamp'}">${m.termin===f?'Termin':'Frist'} ${P(f).getDate()}.${P(f).getMonth()+1}.</span>`:''}}

/* ---------- Einstieg: „Das ist ein Brief“ ---------- */
/* p: {r, text, img, ocr, stapelId, galId, pdfId, sonst(), sonstName}. Schließen ohne Wahl führt zu sonst() – es geht nichts verloren. */
function bvAnbieten(p){const r=p.r,l=bvSpr(),e=r.erklaert(l),t=r.texte(l);let weg=false;
 const wann=r.termin?`${t.termin}: ${new Intl.DateTimeFormat(t.loc,{day:'numeric',month:'long',year:'numeric'}).format(P(r.termin.d))}`:r.frist&&r.fristWahl.length<2?`${t.frist}: ${new Intl.DateTimeFormat(t.loc,{day:'numeric',month:'long',year:'numeric'}).format(P(r.frist.d))}`:'';
 sheet(`<div class="bv-ein"><span class="bv-ein-ic">${ic('bulb',30)}</span><div class="date-line">Brief erkannt</div><h2>Das ist ein Brief</h2>
  <p class="bv-ein-n">${esc(r.artWahl.length?(r.absender||'Brief vom Amt'):e.name)}</p>
  <p class="small muted">${esc([r.artWahl.length?'':r.absender,wann].filter(Boolean).join(' · '))}</p>
  <p class="muted">Kleinkram erklärt ihn in einfachen Worten: worum es geht, was zu tun ist und bis wann. Alles im Gerät, ohne Internet.</p>
  <div class="stack"><button type="button" class="btn pri block" id="bvJa">${ic('bulb',18)} Jetzt verstehen</button><button type="button" class="btn block ghost" id="bvNein">${esc(p.sonstName||'Nur ablegen')}</button></div></div>`,s=>{
  s.querySelector('#bvJa').onclick=()=>{weg=true;closeSheet();if(!bvOeffnen(p))p.sonst()};
  s.querySelector('#bvNein').onclick=()=>{weg=true;closeSheet();p.sonst()};
  sheetClose=()=>{if(!weg)setTimeout(p.sonst,0)}})}
/* Hinweis im Fenster „Dokument ablegen“, wenn der Text nach einem Brief aussieht */
function bvBanner(text){const e=bvErkennen(text);if(!e)return'';const r=e.r;
 return`<div class="banner bv-banner"><span class="bv-ein-ic sm">${ic('bulb',20)}</span><div class="grow"><b>Das ist ein Brief</b><p class="small muted">${esc(r.artWahl.length?(r.absender||'Kleinkram kann ihn erklären.'):r.erklaert(bvSpr()).name)}</p></div><button type="button" class="btn sm pri" id="dBv">Verstehen</button></div>`}
/* Knopf am abgelegten Dokument (streng: nur, wenn es schon als Brief geführt wird oder sicher ein Brief vom Amt ist) */
function bvKnopf(d,streng){if(!bvDa()||!d||!d.raw||d.raw.trim().length<40)return'';
 if(streng&&!d.brief){const e=bvErkennen(d.raw,true);if(!e||!e.amt)return''}
 const z=bvZeile(d);return`${z?`<p class="small muted bv-zl">${esc(z.sub)} ${z.chip}</p>`:''}<button type="button" class="btn block" data-act="bvDoc" data-id="${d.id}">${ic('bulb',18)} Brief verstehen</button>`}
async function bvAusAblage(id){const d=S.docs.find(x=>x.id===id);if(!d||!d.raw)return;let img=null;try{img=d.hasImg?await IDB.get(d.id):null}catch(e){}
 if(!bvOeffnen({text:d.raw,img,docId:id}))toast('Diesen Text kann Kleinkram nicht auswerten.')}
/* nach dem Ablegen einer Rechnung, die eigentlich ein Brief vom Amt ist: Erklärung anbieten (nur als Frage) */
function bvTipp(o){if(!o||!o.raw||o.brief)return null;const e=bvErkennen(o.raw);if(!e||!e.amt)return null;
 return weiter=>{let weg=false;sheet(`<div class="bv-ein"><span class="bv-ein-ic">${ic('bulb',30)}</span><div class="date-line">Abgelegt</div><h2>Das war ein Brief vom Amt</h2><p class="bv-ein-n">${esc(e.r.erklaert(bvSpr()).name)}</p>
   <p class="muted">Soll Kleinkram ihn in einfachen Worten erklären?</p><div class="stack"><button type="button" class="btn pri block" id="bvJa">${ic('bulb',18)} Jetzt verstehen</button><button type="button" class="btn block ghost" id="bvNein">Nein, danke</button></div></div>`,s=>{
   s.querySelector('#bvJa').onclick=()=>{weg=true;closeSheet();o.brief=bvMetaVon(e.r,e.r.fristWahl.length>1?null:e.r.frist?e.r.frist.d:null);save();bvAusAblage(o.id).then(()=>{if(BV)BV.q.dann=weiter})};
   s.querySelector('#bvNein').onclick=()=>{weg=true;closeSheet();weiter()};sheetClose=()=>{if(!weg)setTimeout(weiter,0)}})}}

/* ---------- Brief-Bildschirm öffnen und schließen ---------- */
/* q: {text, img, ocr, stapelId, galId, pdfId, docId, art, dann}. Liefert false, wenn sich der Text nicht auswerten lässt. */
function bvOeffnen(q){if(!q||!q.text||typeof bvEngine!=='function'||!bvEngine())return false;
 const alt=$('#bvScr');alt&&alt.remove();const d=q.docId?S.docs.find(x=>x.id===q.docId):null,m=d&&d.brief||{};
 BV={q:{text:String(q.text),img:q.img||null,ocr:q.ocr&&q.ocr.lines?q.ocr:null,stapelId:q.stapelId||null,galId:q.galId||null,pdfId:q.pdfId||null,docId:q.docId||null,dann:q.dann||null,ausStapel:!!q.stapelId,seiten:1},
  tab:'erkl',sicht:'satz',frage:null,antw:null,auf:null,hl:null,art:m.artFest||q.art||null,fw:m.fristFest||null,haken:(m.haken||[]).slice(),taskId:m.taskId||null};
 if(BV.q.ocr)BV.q.blaetter=[BV.q.ocr];
 if(!bvNeu()){BV=null;return false}
 const el=document.createElement('div');el.className='bv';el.id='bvScr';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Brief verstehen');
 el.innerHTML=`<div class="bv-top"><button type="button" class="iconbtn" data-f="close" id="bvX" aria-label="Schließen">${ICON.x}</button><div class="grow bv-kopf"></div><button type="button" class="iconbtn" id="bvMehr" aria-label="Mehr zu diesem Brief">${ic('sliders',20)}</button></div>
  <div class="bv-tabs"><div class="seg" role="tablist">${BV_T.tabs.map(([k,n])=>`<button type="button" role="tab" data-bvt="${k}">${n}</button>`).join('')}</div></div>
  <div class="bv-scroll" id="bvC"></div><div class="bv-foot"></div>`;
 document.body.appendChild(el);bvEreignisse(el);bvZeichne();return true}
/* Schließen. Ein neuer, noch nicht abgelegter Brief wird nicht still verworfen. */
function bvZu(gleich){if(!BV)return;const q=BV.q;
 if(!gleich&&!q.docId&&!q.pdfId){sheet(`<h2>Brief noch nicht abgelegt</h2><p class="muted">${q.stapelId?'Ohne Ablegen bleibt das Blatt im Papier-Stapel.':'Ohne Ablegen sind Foto und Erklärung weg.'}</p>
   <div class="stack"><button type="button" class="btn pri block" id="bvZa">Ablegen</button><button type="button" class="btn block ghost danger" id="bvZv">${q.stapelId?'Im Stapel lassen':'Nicht ablegen'}</button></div>`,s=>{
   s.querySelector('#bvZa').onclick=()=>{closeSheet();bvAblegen()};s.querySelector('#bvZv').onclick=()=>{closeSheet();bvZu(true)}});return}
 const el=$('#bvScr');el&&el.remove();BV=null;render();
 if(q.dann)q.dann();else if(q.ausStapel&&typeof stapelSheet==='function'&&(S.stapel||[]).length)stapelSheet()}
/* Auswahl und Häkchen am abgelegten Brief festhalten */
function bvMerk(){const d=bvDoc();if(!d)return;d.brief=bvMeta();save()}

/* ---------- Zeichnen ---------- */
function bvZeichne(){const el=$('#bvScr');if(!el||!BV)return;const r=BV.r,l=bvSpr(),fr=bvFrist(),e=r.erklaert(l,{frist:fr&&fr.d}),d=bvDoc();
 el.querySelector('.bv-kopf').innerHTML=`<span class="small muted">${esc(['Brief'+(r.briefdatum?' vom '+fmtDate(r.briefdatum):''),d?'abgelegt':''].filter(Boolean).join(' · '))}</span><b>${esc(r.absender||e.name)}</b>`;
 el.querySelectorAll('[data-bvt]').forEach(b=>{const on=b.dataset.bvt===BV.tab;b.classList.toggle('on',on);b.setAttribute('aria-selected',on?'true':'false')});
 const c=el.querySelector('#bvC'),oben=c.scrollTop,warTab=c.dataset.tab;c.dataset.tab=BV.tab+BV.sicht;
 c.innerHTML=BV.tab==='orig'?bvOrig():BV.tab==='antw'?bvAntw():bvErkl();
 el.querySelector('.bv-foot').innerHTML=bvFuss();
 const im=c.querySelector('#bvImg');if(im&&BV.q.img)im.src=BV.q.img;
 if(c.querySelector('#bvS2'))onPic(c,'bvS2',f=>bvSeite(f));
 const hl=c.querySelector('#bvHl');if(hl&&BV.hlNeu){BV.hlNeu=false;hl.scrollIntoView({block:'center'})}else c.scrollTop=warTab===c.dataset.tab?oben:0}

/* Reiter „Erklärt“ */
function bvErkl(){const r=BV.r,l=bvSpr(),t=r.texte(l),fr=bvFrist(),e=r.erklaert(l,{frist:fr&&fr.d}),g=BV.g,dir=t.rtl?' dir="rtl"':'';
 const un=x=>x?`<i class="bv-un">${ic('warn',14)} ${esc(BV_T.unsicher)}</i>`:'';
 const F=[];   /* die wichtigen Angaben: [Kennung, Name, Wert, Zusatz, unsicher?, durchgestrichen?] */
 if(r.termin)F.push(['termin',t.termin,esc(bvDat(r.termin.d,r.termin.zeit))+(r.termin.ort?`<small>${esc(r.termin.ort)}</small>`:''),bvRest(r.termin.d),g.termin]);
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
 const merk=r.hinweise.filter(h=>/unplausibel|passt nicht/i.test(h)).concat(grund?[grund+' Bitte mit dem Brief vergleichen.']:[]);
 const fragen=r.fragen(l),w=r.woerter(l),a=BV.frage!=null?fragen[BV.frage]:null;
 return`<div class="bv-in"${dir}>
  <section class="bv-haupt"><h2>${esc(e.name)}</h2>${wahl}${warn}${fakten}${fristen}${merk.length?`<div class="bv-merk">${merk.map(m=>`<p>${ic('warn',15)} ${esc(m)}</p>`).join('')}</div>`:''}</section>
  <section><h3>${esc(t.warum)}</h3><p>${esc(e.warum)}</p></section>
  <section><h3>${esc(t.tun)}</h3><ul class="bv-check">${e.tun.map((x,i)=>`<li><label><input type="checkbox" data-bvh="${i}"${BV.haken[i]?' checked':''}><span>${esc(x)}</span></label></li>`).join('')}</ul></section>
  <section><h3>${esc(t.wennNicht)}</h3><p>${esc(e.wennNicht)}</p>${r.folgen?`<button type="button" class="bv-link" data-bvz="folgen">${esc(t.zeigen)}</button>`:''}</section>
  <section><h3>${esc(t.fragen)}</h3><div class="opt bv-fragen">${fragen.map((f,i)=>`<button type="button" data-bvq="${i}" class="${BV.frage===i?'on':''}" aria-pressed="${BV.frage===i}">${esc(f.q)}</button>`).join('')}</div>
   ${a?`<div class="bv-antw" id="bvAns" role="status">${a.a.map(z=>`<p>${esc(z)}</p>`).join('')}${a.liste?`<ul lang="de" dir="ltr">${a.liste.map(z=>`<li>${esc(z)}</li>`).join('')}</ul>`:''}${a.s!=null?`<button type="button" class="bv-link" data-bvz="frage">${esc(t.zeigen)}</button>`:''}</div>`:''}</section>
  ${w.length?`<section><h3>${esc(t.woerter)}</h3><dl class="bv-woerter">${w.map((x,i)=>`<div><dt lang="de" dir="ltr">${esc(x.wort)}</dt><dd>${esc(x.erkl)} <button type="button" class="bv-link" data-bvz="w:${i}">${esc(t.zeigen)}</button></dd></div>`).join('')}</dl></section>`:''}
  </div><p class="small muted bv-hinweis">${esc(BV_T.hinweis)}</p>`}

/* Der Brieftext als Papier: Daten, Beträge und Nummern hervorgehoben, eine Stelle markiert, Unsicheres unterstrichelt */
function bvPapier(){const r=BV.r,t=r.text,hl=BV.hl,P0=new Set([0,t.length]);
 const sp=[].concat(r.marken.map(m=>({s:m.s,e:m.e,k:'tok'})),r.unsicher.map(m=>({s:m.s,e:m.e,k:'un'})),hl?[{s:hl.s,e:hl.e,k:'hl'}]:[]).filter(x=>x.s<x.e&&x.s>=0&&x.e<=t.length);
 sp.forEach(x=>{P0.add(x.s);P0.add(x.e)});const pts=[...P0].sort((a,b)=>a-b);let h='',erst=true;
 for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],in_=k=>sp.some(x=>x.k===k&&x.s<=a&&x.e>=b);let x=esc(t.slice(a,b));
  if(in_('un'))x=`<span class="bv-unz">${x}</span>`;else if(in_('tok'))x=`<span class="bv-tok">${x}</span>`;
  if(in_('hl')){x=`<mark${erst?' id="bvHl"':''}>${x}</mark>`;erst=false}h+=x}
 return h}
/* Reiter „Original“ */
function bvOrig(){const r=BV.r,l=bvSpr(),t=r.texte(l),S_=r.saetze(l),q=BV.q;
 const kopf=`<div class="seg bv-sicht">${[['satz','Satz für Satz'],['ganz','Ganzer Brief']].map(([k,n])=>`<button type="button" data-bvs="${k}" class="${BV.sicht===k?'on':''}" aria-pressed="${BV.sicht===k}">${n}</button>`).join('')}</div>`;
 if(BV.sicht==='ganz')return`${kopf}${q.img?`<details class="bv-fotobox"><summary>Foto zeigen${q.seiten>1?` (${q.seiten} Seiten)`:''}</summary><img class="bv-foto" id="bvImg" alt="Foto des Briefs"></details>`:''}
  <div class="bv-papier" lang="de" dir="ltr">${bvPapier()}</div>
  ${q.pdfId?'':`<div class="bv-seite"><p class="small muted">Hat der Brief noch eine Seite? Die Rechtsbehelfsbelehrung mit der Widerspruchsfrist steht oft auf der letzten.</p>${picBtns('bvS2','Weitere Seite fotografieren')}</div>`}`;
 const n=S_.filter(x=>x.art!=='punkt').length,m=S_.filter(x=>x.art==='muster').length;
 return`${kopf}<p class="small muted">${l==='de'?`${m} von ${n} Sätzen stammen aus festen Satzmustern, der Rest ist nach Regeln vereinfacht. Daten, Beträge und Nummern bleiben unverändert. Antippen zeigt, was im Brief steht.`:`${m} / ${n}`}</p>
  <ol class="bv-saetze">${S_.map((x,i)=>`<li class="${x.art==='punkt'?'p':''}"><button type="button" data-bvi="${i}" aria-expanded="${BV.auf===i}"${x.sprache!=='de'&&t.rtl?' dir="rtl"':''} lang="${x.sprache}">${x.html}${x.art==='regel'&&l!=='de'?`<span class="bv-masch" lang="de" dir="ltr">${esc(t.ungeprueft)}</span>`:''}</button>
   ${BV.auf===i?`<div class="bv-orig" lang="de" dir="ltr"><small>Im Brief steht:</small><p>${esc(r.text.slice(x.s,x.e))}</p><button type="button" class="bv-link" data-bvz="s:${i}">Im ganzen Brief zeigen</button></div>`:''}</li>`).join('')}</ol>`}
/* Reiter „Antworten“ */
function bvAntw(){const r=BV.r,l=bvSpr(),t=r.texte(l),A=bvAntworten(),a=A.find(x=>x.id===BV.antw),g=BV.g,d=bvDoc();
 return`<p class="small muted">Kleinkram schreibt den Brief vor – als PDF zum Drucken, Teilen und Unterschreiben. Verschickt wird nichts von allein.</p>
  ${A.length?`<div class="opt bv-antworten"${t.rtl?' dir="rtl"':''}>${A.map(x=>`<button type="button" data-bva="${x.id}" class="${BV.antw===x.id?'on':''}" aria-pressed="${BV.antw===x.id}">${esc(x.name)}<small>${esc(x.kurz)}</small></button>`).join('')}</div>`:'<div class="empty">Für diese Art Brief gibt es keinen fertigen Antwortbrief. Unten lässt sich ein eigener schreiben.</div>'}
  ${a?`<div class="bv-brief" id="bvBr"><p class="small muted">${esc(t.antwortSagt)} ${esc(a.kurz)}</p><div class="brief-pv" lang="de" dir="ltr"><p><b>${esc(a.betreff)}</b></p><p>Sehr geehrte Damen und Herren,</p>${a.text.split(/\n\s*\n/).map(p=>`<p>${esc(p).replace(/\n/g,'<br>')}</p>`).join('')}<p>Mit freundlichen Grüßen</p></div>
   <div class="row"><button type="button" class="btn pri grow" id="bvBrS">${ic('mail',18)} Als Brief schreiben</button><button type="button" class="btn grow" id="bvBrK">Text kopieren</button></div></div>`:''}
  ${g.zahlbar&&!d?`<button type="button" class="btn block" id="bvZahl2" style="margin-top:14px">${ic('euro',18)} Überweisung vorbereiten</button><p class="small muted">Öffnet Kleinkrams Rechnungs-Fenster mit GiroCode. Überwiesen wird nie von allein.</p>`:''}
  <button type="button" class="btn block ghost" id="bvFrei" style="margin-top:14px">Eigenen Brief schreiben</button>`}
/* Knöpfe unten */
function bvFuss(){const r=BV.r,d=bvDoc(),task=BV.taskId&&S.tasks.find(x=>x.id===BV.taskId),datum=!!(r.termin||r.frist||r.widerspruch||r.fristWahl.length);
 const a=task?`<button type="button" class="btn grow" id="bvAufZ">${ic('check',18)} ${task.done?'Aufgabe erledigt':'Aufgabe ansehen'}</button>`:`<button type="button" class="btn grow" id="bvAuf">${ic('task',18)} ${datum?'Frist als Aufgabe':'Als Aufgabe'}</button>`;
 if(d)return a+(d.kind==='rechnung'?`<button type="button" class="btn pri grow" id="bvRe">${ic('euro',18)} Rechnung öffnen</button>`:`<button type="button" class="btn grow${bvStand(d)==='erledigt'?' bv-erl':' pri'}" id="bvErl" aria-pressed="${bvStand(d)==='erledigt'}">${ic('check',18)} ${bvStand(d)==='erledigt'?'Erledigt':'Als erledigt markieren'}</button>`);
 return a+(BV.g.zahlbar?`<button type="button" class="btn pri grow" id="bvZahl">${ic('euro',18)} Überweisung vorbereiten</button>`:`<button type="button" class="btn pri grow" id="bvAb">${ic('folder',18)} Ablegen</button>`)}

/* ---------- Bedienung ---------- */
function bvZeig(s,e){if(s==null)return;BV.tab='orig';BV.sicht='ganz';BV.hl={s,e};BV.hlNeu=true;bvZeichne()}
function bvEreignisse(el){
 el.addEventListener('change',ev=>{const h=ev.target.closest('[data-bvh]');if(h){BV.haken[+h.dataset.bvh]=h.checked;bvMerk()}});
 el.addEventListener('click',ev=>{const T=s=>ev.target.closest(s);if(!BV)return;const r=BV.r;let b;
  if(T('#bvX')){bvZu();return}
  if(T('#bvMehr')){bvMenue();return}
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
function bvKopieren(t){const ok=()=>toast('Text kopiert.');try{navigator.clipboard.writeText(t).then(ok,()=>toast('Kopieren ging hier nicht.'))}catch(e){toast('Kopieren ging hier nicht.')}}

/* Mehr: Briefart ändern, Text korrigieren, nur ablegen */
function bvMenue(){const r=BV.r,l=bvSpr(),d=bvDoc();
 sheet(`<h2>Mehr zu diesem Brief</h2><div class="stack">
  <button type="button" class="btn block" id="bvmA">Briefart ändern</button>
  <button type="button" class="btn block" id="bvmT">Text korrigieren</button>
  ${!d&&BV.g.zahlbar?'<button type="button" class="btn block" id="bvmD">Nur als Dokument ablegen</button>':''}</div>
  <p class="small muted" style="margin-top:14px">Erkannt als „${esc(BV_KURZ[r.art]||r.art)}“${r.treffer.length?' an: '+esc(r.treffer.slice(0,6).join(', ')):''}. Ausgewertet nach festen Regeln im Gerät (${esc(r.engineName||'')} ${esc(r.version||'')}).</p>`,s=>{
  s.querySelector('#bvmA').onclick=()=>sheet(`<h2>Welche Art Brief ist das?</h2><div class="opt">${BV_ARTEN.map(a=>`<button type="button" data-a="${a}" class="${r.art===a?'on':''}">${esc(a==='sonstiges'?'Etwas anderes':r.artName(a,l))}</button>`).join('')}</div>`,x=>x.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{closeSheet();BV.art=b.dataset.a;BV.frage=null;BV.antw=null;if(bvNeu()){bvMerk();bvZeichne()}}));
  s.querySelector('#bvmT').onclick=()=>sheet(`<h2>Text korrigieren</h2><p class="small muted">Hat die Texterkennung sich verlesen? Hier lässt sich der Text ändern. Danach wertet Kleinkram neu aus.</p><textarea class="inp mono" id="bvTxt" rows="14" style="font-size:.8rem">${esc(BV.q.text)}</textarea><div class="sheet-foot"><button type="button" class="btn pri block" id="bvTxtOk">Neu auswerten</button></div>`,x=>x.querySelector('#bvTxtOk').onclick=()=>{const v=x.querySelector('#bvTxt').value;if(v.trim().length<40){toast('Das ist zu wenig Text.');return}const alt=BV.q.text;BV.q.text=v;BV.q.ocr=null;BV.q.blaetter=null;
   if(!bvNeu()){BV.q.text=alt;bvNeu();toast('Diesen Text kann Kleinkram nicht auswerten.');return}const dd=bvDoc();if(dd){dd.raw=v.slice(0,12000);bvMerk()}closeSheet();BV.hl=null;bvZeichne()});
  const dk=s.querySelector('#bvmD');dk&&(dk.onclick=()=>{closeSheet();bvAblegen()})})}

/* ---------- Ausgänge ---------- */
/* Frist → Aufgabe, als Entwurf: Der Nutzer sieht alles und bestätigt. Unsichere Daten werden nicht vorbelegt. */
function bvAufgabe(){const r=BV.r,g=BV.g,e=r.erklaert('de',{frist:(bvFrist()||{}).d}),fr=bvFrist();
 const x=r.termin?{d:r.termin.d,un:g.termin,was:'Termin',s:r.termin.s,e:r.termin.e}:fr?{d:fr.d,un:r.fristWahl.length>1?g.fw[r.fristWahl.findIndex(k=>k.d===fr.d)]:g.frist,was:'Frist',s:fr.s,e:fr.e}:r.widerspruch?{d:r.widerspruch.d,un:g.wid,was:r.widerspruch.name+'sfrist',s:null,e:null}:null;
 const titel=(e.negiert?'Brief prüfen – laut Brief nicht zahlen':BV_AUFGABE[r.art]||'Brief prüfen')+(r.absender?` (${r.absender})`:'');
 const wahl=!x&&r.fristWahl.length>1?r.fristWahl:[];
 const zahl=!e.negiert&&r.betrag&&/mahnung|zahlungsaufforderung|rueckforderung/.test(r.art);
 sheet(`<h2>Aufgabe – bitte prüfen</h2><p class="small muted">Das ist ein Entwurf. Angelegt wird erst nach der Bestätigung unten.</p>
  <label class="f">Was?<input class="inp" id="bvaT" value="${esc(titel)}"></label>
  <label class="f">Fällig am<input class="inp" type="date" id="bvaD" value="${x&&!x.un?x.d:''}"></label>
  ${x&&x.un?`<div class="bv-merk"><p>${ic('warn',15)} Das Datum ist unsicher gelesen. Bitte mit dem Brief vergleichen und selbst eintragen.</p><button type="button" class="chip-btn" data-d="${x.d}">${fmtDate(x.d)} übernehmen</button></div>`:''}
  ${wahl.length?`<div class="bv-merk"><p>${ic('warn',15)} Im Brief stehen mehrere mögliche Fristen. Welche gilt?</p><div class="row">${wahl.map(k=>`<button type="button" class="chip-btn" data-d="${k.d}">${fmtDate(k.d)}</button>`).join('')}</div></div>`:''}
  ${x&&x.s!=null?`<p class="small muted">${esc(x.was)} im Brief: „${esc(r.text.slice(x.s,x.e).replace(/\s+/g,' ').slice(0,160))}“</p>`:x&&!x.un?`<p class="small muted">${esc(x.was)} berechnet. Feiertage bitte selbst prüfen.</p>`:''}
  ${zahl?`<p class="small muted">Betrag laut Brief: ${eur(r.betrag.wert)}${g.betrag?' (unsicher – bitte vergleichen)':''}. Kleinkram überweist nichts.</p>`:''}
  <details><summary>Schritte (${e.tun.length})</summary><ul class="bv-schritte">${e.tun.map(s=>`<li>${esc(s)}</li>`).join('')}</ul></details>
  <div class="sheet-foot"><button type="button" class="btn pri block" id="bvaOk">Stimmt so – Aufgabe anlegen</button></div>`,s=>{
  s.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{s.querySelector('#bvaD').value=b.dataset.d});
  s.querySelector('#bvaOk').onclick=()=>{const t=s.querySelector('#bvaT').value.trim(),due=s.querySelector('#bvaD').value||null;if(!t){toast('Die Aufgabe braucht einen Namen.');return}
   const d=bvDoc(),task={id:uid(),title:t,cat:'verwaltung',due,created:today(),postponed:0,started:false,done:null,steps:e.tun.map(z=>({t:z,done:false})),cost:null,bundle:'',buddy:null,brief:1};if(d)task.docRef=d.id;
   S.tasks.push(task);BV.taskId=task.id;bvMerk();save();closeSheet();render();bvZeichne();toast(due?`Aufgabe angelegt, fällig ${fmtDate(due)}.`:'Aufgabe angelegt, ohne Datum.')}})}
/* Ablegen über das normale Fenster „Dokument ablegen“ – mit Titelvorschlag, Foto und Text; die Briefdaten wandern mit */
function bvAblegen(){const q=BV.q,r=BV.r;if(q.docId)return;const fr=bvFrist(),x=r.termin||fr||r.widerspruch,e=r.erklaert('de',{frist:fr&&fr.d});
 const un=r.termin?BV.g.termin:fr?BV.g.frist:BV.g.wid;
 newDocSheet({img:q.img,text:q.text,title:bvTitel(r)||guessDocTitle(q.text),stapelId:q.stapelId,galId:q.galId,pdfId:q.pdfId,brief:bvMeta(),
  /* noch keine Aufgabe angelegt: die Frist als Vorschlag mit ins Ablege-Fenster – abwählbar, bei unsicherem Datum nicht vorgewählt */
  briefFrist:!BV.taskId&&x?{kind:BV_AUFGABE[r.art]||'Brief prüfen',titel:(BV_AUFGABE[r.art]||'Brief prüfen')+(r.absender?` (${r.absender})`:''),date:x.d,off:!!un,calc:un?'Datum unsicher gelesen':r.termin?'Termin aus dem Brief':'Frist aus dem Brief',ctx:x.s!=null?r.text.slice(x.s,x.e).replace(/\s+/g,' '):'berechnet',steps:e.tun.map(z=>({t:z,done:false})),bv:1}:null,
  dann:o=>{if(!BV)return;BV.q.docId=o.id;if(q.stapelId)BV.q.ausStapel=true;BV.q.stapelId=null;if(o.brief&&o.brief.taskId)BV.taskId=o.brief.taskId;
   const t=BV.taskId&&S.tasks.find(z=>z.id===BV.taskId);if(t&&!t.docRef)t.docRef=o.id;bvMerk();bvZeichne()}})}
/* Zahlungsaufforderung mit IBAN → Kleinkrams Rechnungs-Fenster (GiroCode, Ablegen). Keine eigene Zahlungslogik. */
function bvZahlen(){const q=BV.q,inv=BV.g.inv;if(!inv){toast('Im Brief steht keine Zahlung, die Kleinkram sicher lesen kann.');return}
 const d=Object.assign({},inv,{brief:bvMeta()});if(q.stapelId)d.stapelId=q.stapelId;const img=q.img;bvZu(true);invoiceSheet(d,img,'ocr')}
/* Antwort → „Brief schreiben“ (DIN 5008), von dort weiter zu „PDF & Unterschrift“ */
function bvAntwortBrief(){const r=BV.r,a=bvAntworten().find(x=>x.id===BV.antw);if(!a||typeof briefSheet!=='function')return;
 briefSheet('frei',{an:[r.absender,r.adresse].filter(Boolean).join('\n'),betreff:a.betreff,text:a.text,ref:r.nummer?[[r.nummer.label,r.nummer.wert]]:[]})}
/* weitere Seite desselben Briefs: lesen, anhängen, neu auswerten */
async function bvSeite(file){if(!BV)return;const q=BV.q;let im;try{im=await prepDoc(file,{ask:true})}catch(e){toast('Das Bild ließ sich nicht öffnen.');return}if(!im||!BV)return;
 toast('Lese die Seite …');let res=null;try{res=await ocrFull(im)}catch(e){}
 if(!BV)return;if(!res||!String(res.text||'').trim()){toast('Auf der Seite wurde kein Text erkannt.');return}
 q.text=q.text+'\n\n'+res.text;if(q.blaetter&&res.lines){q.blaetter.push(res);try{q.ocr=ocrJoin(q.blaetter)}catch(e){q.ocr=null}}else q.ocr=null;
 try{const a=await loadImgSrc(q.img),b=await loadImgSrc(canvasOf(im,1400).toDataURL('image/jpeg',.72));q.img=stackImg([a,b],1100)}catch(e){}
 q.seiten++;bvNeu();const d=bvDoc();if(d){d.raw=q.text.slice(0,12000);if(q.img){try{await IDB.put(d.id,q.img);d.hasImg=true}catch(e){}}bvMerk()}
 bvZeichne();toast(`Seite ${q.seiten} ist dazugekommen.`)}

/* ---------- Eingang über „Alles“: Brief verstehen ---------- */
function bvStart(){const L=S.docs.filter(d=>d.brief).sort((a,b)=>(b.date||'').localeCompare(a.date||'')).slice(0,5);
 sheet(`<div class="fc-head"><span class="fc-ic">${ic('bulb',28)}</span><div class="grow"><div class="date-line">Papiere & Briefe</div><h2>Brief verstehen</h2></div></div>
  <p class="muted">Brief vom Amt, von der Kasse oder vom Vermieter fotografieren. Kleinkram erklärt ihn in einfachen Worten, zeigt die Frist und was zu tun ist.</p>
  ${picBtns('bvF','Brief fotografieren','pri')}
  <details style="margin-top:10px"><summary>Text einfügen statt Foto</summary><textarea class="inp" id="bvTx" rows="6" placeholder="Text des Briefs einfügen"></textarea><button type="button" class="btn block" id="bvTxGo" style="margin-top:8px">Erklären</button></details>
  ${L.length?`<h3 style="margin-top:16px">Zuletzt</h3><div class="card" style="padding:4px 0">${L.map(d=>{const z=bvZeile(d);return`<div class="li" data-act="bvDoc" data-id="${d.id}" style="cursor:pointer"><div class="grow"><p>${esc(d.title||'Brief')}</p><p class="small muted">${esc(z.sub)}</p></div>${z.chip}</div>`}).join('')}</div>`:''}
  <p class="small muted" style="margin-top:14px">Alles läuft im Gerät – ohne Internet, ohne KI. Der Brief verlässt das Handy nicht.</p>`,s=>{
  onPic(s,'bvF',f=>{closeSheet();bvFoto(f)});
  s.querySelector('#bvTxGo').onclick=()=>{const v=s.querySelector('#bvTx').value;if(v.trim().length<40){toast('Bitte den Text des Briefs einfügen.');return}closeSheet();if(!bvOeffnen({text:v}))toast('Diesen Text kann Kleinkram nicht auswerten.')}})}
/* Foto → aufbereiten → lesen → Brief-Bildschirm (ohne Umweg über die Rechnungs-Erkennung: Wer hier fotografiert, will die Erklärung) */
async function bvFoto(file){let im;try{im=await prepDoc(file,{ask:true})}catch(e){toast('Das Bild ließ sich nicht öffnen.');return}
 if(!im){toast('Das Bild ließ sich nicht öffnen.');return}const img=canvasOf(im,1400).toDataURL('image/jpeg',.72);let stop=false;LASTSCAN={ims:[im],img};
 sheet(`<h2>Lese den Brief …</h2><p class="muted" id="oM">Erkenne den Text …</p><span class="bar" style="width:100%"><i id="oB" style="width:8%"></i></span><button type="button" class="btn ghost" id="oX">Abbrechen</button>`,s=>s.querySelector('#oX').onclick=()=>{stop=true;closeSheet()});
 let res={text:'',lines:[]};try{res=await ocrFull(im,(msg,pr)=>{const m=$('#oM'),b=$('#oB');if(m)m.textContent=msg;if(b)b.style.width=Math.max(8,Math.round(pr*100))+'%'})}catch(e){}
 if(stop)return;closeSheet();const text=res.text||'';
 if(text.trim().length<40){toast('Kaum Text erkannt. Bitte bei gutem Licht noch einmal fotografieren.');return}
 if(!bvOeffnen({text,img,ocr:res,stapelId:file._stapel||null}))newDocSheet({img,text,title:guessDocTitle(text),stapelId:file._stapel||null})}

/* ---------- PDF mit Textebene (z. B. per „Teilen → Kleinkram“) ---------- */
async function bvPdfText(id){try{const b=await pdfLoadBytes(id);if(!b)return'';const J=await pdfJs(),d=await J.getDocument(pdfOpts(b.slice())).promise,out=[];
  for(let i=1;i<=Math.min(d.numPages,8);i++){const pg=await d.getPage(i),tc=await pg.getTextContent();let z='',y=null;
   for(const it of tc.items){const yy=it.transform?Math.round(it.transform[5]):null;if(z&&y!=null&&yy!=null&&Math.abs(yy-y)>2&&!z.endsWith('\n'))z+='\n';else if(z&&!/\s$/.test(z)&&it.str&&!/^\s/.test(it.str))z+=' ';z+=it.str;if(it.hasEOL&&!z.endsWith('\n'))z+='\n';if(yy!=null)y=yy}
   out.push(z.replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim())}
  try{d.destroy()}catch(e){}return out.filter(Boolean).join('\n\n')}catch(e){return''}}
async function bvPdf(id){const t=await bvPdfText(id);if(t.trim().length<40){toast('Diese PDF enthält keinen lesbaren Text (z. B. ein Scan). Fotografiere den Brief stattdessen.');return false}
 const d=S.docs.find(x=>x.pdfId===id&&x.brief);if(d){bvAusAblage(d.id);return true}
 if(!bvOeffnen({text:t,pdfId:id})){toast('Diesen Text kann Kleinkram nicht auswerten.');return false}return true}
/* frisch geteilte PDF: nur wenn sicher ein Brief drinsteht, die Erklärung anbieten. Liefert true, wenn das Angebot gezeigt wird. */
async function bvPdfAngebot(id,sonst){if(!bvAn())return false;const t=await bvPdfText(id),e=bvErkennen(t);if(!e)return false;
 bvAnbieten({r:e.r,text:t,pdfId:id,sonst,sonstName:'PDF öffnen'});return true}

/* ---------- Anmelden: Katalog, Erklärung beim ersten Öffnen, Neu-Hinweis, Klicks ----------
   Bewusst nicht in „Für den Anfang“, nicht als Widget, nicht als Frage des Tages: „Brief verstehen“ bleibt unsichtbar, bis ein Brief erkannt wird. */
/* Nur wenn eine Engine geladen ist (Engines melden sich vor dieser Datei an) – ohne Engine gibt es „Brief verstehen“ schlicht nicht. */
const BV_DABEI=typeof bvEngineListe==='function'&&bvEngineListe().length>0;
if(BV_DABEI&&typeof FN!=='undefined'&&typeof FNI!=='undefined'&&!FNI.verstehen){
 const f={id:'verstehen',t:'Brief verstehen',k:'Brief verstehen',th:'papiere',ic:'bulb',mod:'papier',needs:()=>bvDa(),
  n:'Brief vom Amt fotografieren: Kleinkram erklärt ihn in einfachen Worten, zeigt die Frist und was zu tun ist.',
  b:'Brief vom Jobcenter fotografieren – du siehst sofort: Unterlagen bis zum 28. schicken, sonst gibt es kein Geld.',
  s:'amt jobcenter brief briefe verstehen erklären erklärung übersetzen übersetzung behörde behördenbrief bescheid amtsdeutsch einfache sprache leichte frist mahnung finanzamt familienkasse krankenkasse rentenversicherung ausländerbehörde post schreiben anhörung widerspruch einladung was steht da was muss ich tun türkisch arabisch ukrainisch englisch',
  open:()=>bvStart(),st:()=>nTxt(S.docs.filter(d=>d.brief).length,'Brief','Briefe')};
 const i=FN.findIndex(x=>x.id==='stapel');FN.splice(i<0?FN.length:i+1,0,f);FNI.verstehen=f;try{FNIDX=null}catch(e){}}
if(BV_DABEI&&typeof EIN!=='undefined'&&!EIN.verstehen)EIN.verstehen={s:['Brief fotografieren oder den Text einfügen. Kleinkram liest ihn im Gerät.','Du siehst in einfachen Worten: Warum kommt der Brief, was ist zu tun, bis wann – und was passiert sonst.','Die Frist wird auf Wunsch zur Aufgabe, und für die Antwort gibt es fertige Briefe. Nichts geschieht von allein.'],los:['Los']};
if(BV_DABEI&&typeof NEU!=='undefined'&&!NEU.some(n=>n.id==='verstehen'))NEU.push({id:'verstehen',t:'Neu: Brief verstehen',p:['<b>Brief vom Amt fotografieren:</b> Kleinkram erklärt ihn in einfachen Worten – warum er kommt, was zu tun ist, bis wann, und was sonst passiert.','<b>Fällt von selbst auf:</b> Erkennt Kleinkram beim Fotografieren einen Brief, bietet es die Erklärung an. Sonst bleibt alles wie bisher.','<b>Frist und Antwort:</b> Die Frist wird auf Wunsch zur Aufgabe, für die Antwort gibt es fertige Briefe zum Unterschreiben.','<b>Alles im Gerät:</b> feste Regeln, keine KI, kein Internet. Soll Kleinkram nicht von sich aus fragen: Alles → Allgemein.'],go:['bvStart','Ausprobieren']});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
 if(a==='bvStart'){closeSheet();fnOpen('verstehen')}
 else if(a==='bvDoc'){e.stopPropagation();closeSheet();bvAusAblage(el.dataset.id)}
 else if(a==='bvPdf'){e.stopPropagation();closeSheet();bvPdf(el.dataset.id)}});
document.addEventListener('change',e=>{const t=e.target;if(t&&t.id==='setBvE'){S.set.bvEngine=t.value;save();const E=bvEngine();toast('Briefe wertet jetzt '+(E?E.name:'keine Engine')+' aus')}});
