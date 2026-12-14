/* Kleinkram · Brief verstehen: Zwischenschicht zwischen Oberfläche und Engine
   ------------------------------------------------------------------------------------------------------------
   Die Oberfläche (37-brief.js) kennt keine Engine. Sie ruft nur bvLesen(text, opt) und bekommt ein Ergebnis in
   der Form unten. Die Engine dahinter ist austauschbar: Eine andere Engine bringt einen eigenen Adapter mit und
   meldet ihn mit bvEngineMelden(kennung, adapter) an – an 37-brief.js muss dafür nichts geändert werden.
   Sind mehrere Engines geladen, entscheidet S.set.bvEngine (Alles → Allgemein), sonst gilt die erste.

   Adapter:  { name, version, da() → true, wenn die Engine geladen ist,
               sprachen() → [{id, name, loc, rtl}] – Erklärsprachen der Engine; angeboten werden die, für die Kleinkram auch
               eigene Beschriftungen hat (38-brief-texte.js). Fehlt sprachen(), gilt nur Deutsch.
               lesen(text, {heute: Date, art: Briefart}) → Ergebnis }

   Ergebnis (alle s/e sind Zeichenpositionen in ergebnis.text; jedes Datum als 'JJJJ-MM-TT'):
     text         geglätteter Brieftext
     art          mitwirkung | einladung | anhoerung | rueckforderung | bewilligung | ablehnung | mahnung |
                  zahlungsaufforderung | erinnerung_steuer | information | sonstiges
     erkannt      true, wenn die Briefart sicher erkannt ist
     artWahl      [art, …] – nicht leer: zwei Arten passen fast gleich gut, die Oberfläche fragt nach
     artGewaehlt  true, wenn die Art vorgegeben wurde (opt.art)
     arten        [art, …] – Briefarten, die die Engine auswerten kann (Auswahl „Briefart ändern“). Kann fehlen; kennt eine Engine
                  weitere Arten, als oben stehen, nennt sie sie hier – ihr Name kommt dann aus artName(art, sprache)
     treffer      [Wort, …] – woran die Art erkannt wurde
     absender, adresse, nummer {label, wert}, briefdatum, jahr
     frist        {d, s, e, berechnet} – berechnet: Rechenweg als Text, wenn die Frist nicht wörtlich im Brief steht
     fristWahl    [{d, s, e}] – mehrere mögliche Fristen: die Oberfläche lässt wählen und nimmt nie still die erste
     widerspruch  {d, s, e, berechnet, name} – Frist für Widerspruch oder Einspruch
     termin       {d, zeit 'HH:MM' | null, ort, s, e}
     betrag       {wert, roh, s, e}
     zahlung      {z: ja | nein | nochnicht | nichterneut | konflikt, s, e}
     antrag       {z: ja | nein, s, e}
     unterlagen   [{text, s, e}]          folgen  {s, e} – Abschnitt „was passiert, wenn nicht“
     unsicher     [{roh, s, e}] – Stellen, die die Engine selbst für unsicher gelesen hält (O statt 0 …)
     hinweise     [Text, …] – z. B. verworfene, unplausible Daten
     marken       [{s, e}] – Daten, Beträge, Nummern zum Hervorheben im Brieftext
     zuTun        ein Satz, was zu tun ist
     sprachen     wie adapter.sprachen()
     artName(art, sprache)          → Name der Briefart
     texte(sprache)                 → Beschriftungen (Schlüssel siehe texte() unten)
     erklaert(sprache, {frist})     → {name, warum, tun: […], wennNicht, zahlen, negiert}
     fragen(sprache)                → [{q, a: [Zeile, …], liste: […] | null, s, e}]
     woerter(sprache)               → [{wort, erkl, s, e}]
     saetze(sprache)                → [{s, e, html, art: muster | regel | punkt, kennung, sprache}]
                                      sprache = Sprache dieses Satzes: Gibt es für einen Satz keine Übersetzung, bleibt er deutsch ('de')
                                      html ist fertig maskiert; geschützte Stellen tragen die Klasse bv-tok, Geändertes <ins>
     antworten(sprache, {frist})    → [{id, name, kurz, betreff, text}] – der Antwortbrief selbst ist deutsch
   {frist} ist die vom Nutzer gewählte Frist, wenn mehrere im Brief stehen; ohne Wahl setzt die Engine dann keine einzelne Frist ein. */
"use strict";
const BV_ENGINES={};
function bvEngineMelden(id,a){if(a&&typeof a.lesen==='function'&&typeof a.da==='function')BV_ENGINES[id]=Object.assign(a,{id})}
function bvEngineListe(){return Object.values(BV_ENGINES).filter(a=>{try{return!!a.da()}catch(e){return false}})}
function bvEngine(){const L=bvEngineListe();return L.find(a=>a.id===S.set.bvEngine)||L[0]||null}
/* Einziger Zugang der Oberfläche. Liefert null, wenn keine Engine da ist, der Text zu kurz ist oder die Engine stolpert –
   dann verhält sich Kleinkram so, als gäbe es „Brief verstehen“ nicht. */
const BV_MERK=new Map();   /* die letzten Auswertungen: Derselbe Text wird beim Erkennen, Anbieten, Öffnen und Ablegen mehrmals gebraucht */
function bvLesen(text,opt){const E=bvEngine();text=String(text||'');if(!E||text.trim().length<40)return null;opt=opt||{};
 /* Schlüssel: Engine, vorgegebene Briefart, heutiger Tag, alle Brief-Einstellungen (S.set.bv…, z. B. „Zweiter Leser“) und der Text.
    Das Ergebnis wird von der Oberfläche nur gelesen, nie verändert – deshalb darf es wiederverwendet werden. */
 let key=null;try{if(!opt.heute)key=[E.id,opt.art||'',today(),Object.keys(S.set).filter(k=>/^bv/.test(k)).sort().map(k=>k+'='+S.set[k]).join(),text].join('\u0001')}catch(e){key=null}
 if(key&&BV_MERK.has(key))return BV_MERK.get(key);
 try{const r=E.lesen(text,opt);if(!r||typeof r.text!=='string')return null;r.engine=E.id;r.engineName=E.name;r.version=E.version||'';
  if(key){BV_MERK.set(key,r);if(BV_MERK.size>8)BV_MERK.delete(BV_MERK.keys().next().value)}return r}
 catch(e){try{console.error('Brief-Engine',E.id,e)}catch(x){}return null}}

/* ---------- Adapter für die Engine aus 35-brief-engine.js (window.BRIEF) ---------- */
bvEngineMelden('a',(()=>{
 const B=()=>window.BRIEF;
 /* interne Namen der Engine → Namen im Ergebnis */
 const ART={rueck:'rueckforderung',zahlung:'zahlungsaufforderung',erinnerung:'erinnerung_steuer',unbekannt:'sonstiges'},INTERN={};Object.keys(ART).forEach(k=>INTERN[ART[k]]=k);
 const art=t=>ART[t]||t,intern=a=>INTERN[a]||a;
 const ABS={de:'Der Absender',tr:'Gönderen',ar:'المُرسِل',uk:'Відправник',en:'The sender'};
 const lang=l=>B().LANGS.find(x=>x.id===l)||B().LANGS[0];
 const fD=(d,l,zeit)=>new Intl.DateTimeFormat(lang(l).loc,zeit?{weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}:{day:'numeric',month:'long',year:'numeric'}).format(d);
 const fE=(n,l)=>new Intl.NumberFormat(lang(l).loc,{style:'currency',currency:'EUR'}).format(n);
 const sprachen=()=>B().LANGS.map(l=>({id:l.id,name:l.name,loc:l.loc,rtl:l.dir==='rtl'}));
 function lesen(text,opt){const Bx=B(),heute=opt.heute||(()=>{const d=new Date();d.setHours(0,0,0,0);return d})();
  const r=Bx.analysieren(text,heute,opt.art?intern(opt.art):undefined),f=r.f,erg=Bx.ergebnis(r);
  const neg=!!(f.zahlung&&f.zahlung.z!=='ja');
  const U=l=>Bx.UI[lang(l).id],T=l=>Bx.TYPES[r.typ][lang(l).id];
  const rest=(n,u)=>n>0?u.left(n):n===0?u.today:u.over(-n);
  const zeit=d=>d.getHours()||d.getMinutes()?pad(d.getHours())+':'+pad(d.getMinutes()):null;
  /* Die Frist, die in Texte und Antwortbriefe eingesetzt wird: die vom Nutzer gewählte (ov.frist); stehen mehrere mögliche im Brief
     und ist keine gewählt, dann keine – in Erklärungen stehen dann alle nebeneinander, nie still die erste. */
  const mehrere=!!(f.fristKandidaten&&f.fristKandidaten.length>1);
  const fristD=ov=>ov&&ov.frist?P(ov.frist):mehrere?null:f.frist?f.frist.d:null;
  /* Fehlt ein Datum, wird „bis {frist}“ nicht zu „bis (steht nicht im Brief)“: Die Wendung fällt weg, am Satzanfang heißt es „Rechtzeitig …“ */
  const OHNE={de:[[/,\s*bis (?:zum )?\{K\}/g,''],[/(^|[.?!:–]\s+)Bis (?:zum )?\{K\}\s*/g,'$1Rechtzeitig '],[/\s+bis (?:zum )?\{K\}/g,'']],
   tr:[[/,\s*son tarih \{K\}/g,''],[/(^|[.?!:–]\s+)\{K\} tarihine kadar\s*/g,'$1Zamanında '],[/\s*\{K\} tarihine kadar/g,'']],
   ar:[[/[،,]\s*قبل \{K\}/g,''],[/\s*قبل \{K\}/g,' في الوقت المحدد']],uk:[[/,\s*до \{K\}/g,''],[/\s+до \{K\}/g,' вчасно']],en:[[/,\s*by \{K\}/g,''],[/\s+by \{K\}/g,' in time']]};
  const ohneDatum=(t,l,ov)=>{const fehlt={frist:!fristD(ov)&&!mehrere,wfrist:!f.wfrist};let s=String(t);
   for(const k of Object.keys(fehlt))if(fehlt[k])for(const[re,ers]of OHNE[lang(l).id]||[])s=s.replace(new RegExp(re.source.replace('\\{K\\}','\\{'+k+'\\}'),re.flags),ers);return s};
  /* Ohne gefundenen Betrag sagt die Antwort auf „Muss ich zahlen?“ das direkt (payOhne), statt „Betrag: (steht nicht im Brief)“ */
  const payT=b=>!f.betrag&&b.payOhne?b.payOhne:b.pay;
  const fill=(t,l,ov)=>{const miss='('+U(l).missing+')',fr=fristD(ov);
   return ohneDatum(t,l,ov).replace(/\{(\w+)\}/g,(m,k)=>k==='frist'?(fr?fD(fr,l):mehrere?f.fristKandidaten.map(x=>fD(x.d,l)).join(' / '):miss):k==='wfrist'?(f.wfrist?fD(f.wfrist.d,l):miss):k==='termin'?(f.termin?fD(f.termin.d,l,!!zeit(f.termin.d)):miss):k==='ort'?(f.ort?f.ort.text:miss):k==='betrag'?(f.betrag?fE(f.betrag.wert,l):miss):k==='jahr'?(f.jahr||miss):k==='absender'?(f.absender?f.absender.text:ABS[lang(l).id]):m)};
  /* geschützte Stellen (⟦n⟧) in der Schreibweise der Sprache einsetzen; alles andere wird maskiert */
  const tokHtml=(c,l)=>esc(c).replace(/⟦L?(\d+)⟧/g,(m,i)=>{const t=r.tk[+i];if(!t)return'';const v=t.art==='datum'?fD(t.d,l):t.art==='betrag'?fE(t.wert,l):t.art==='uhr'?pad(t.h)+':'+pad(t.min):t.roh;return`<span class="bv-tok">${esc(v)}</span>`});
  /* Satzmuster ausfüllen: {1} = erste Fundstelle, [ … ] nur, wenn die Fundstellen darin da sind, {n?} ist nur Bedingung */
  const musterHtml=(tpl,caps,l)=>{tpl=String(tpl).replace(/\[([^\]]*)\]/g,(m,seg)=>[...seg.matchAll(/\{(\d)\??\}/g)].every(x=>caps[+x[1]-1])?seg:'');return esc(tpl).replace(/\{\d\?\}/g,'').replace(/\{(\d)\}/g,(m,n)=>tokHtml(caps[n-1]||'',l))};
  return{text:r.text,art:art(r.typ),erkannt:r.typ!=='unbekannt',artWahl:(r.art.kandidaten||[]).map(art),artGewaehlt:!!r.art.gewaehlt,arten:Object.keys(Bx.TYPES).map(art).filter(a=>a!=='sonstiges').concat('sonstiges'),treffer:(r.art.treffer||[]).map(h=>h.wort),
   absender:f.absender?f.absender.text:null,adresse:f.absAdresse||null,nummer:f.nummer?{label:f.nummer.label,wert:f.nummer.wert}:null,briefdatum:f.datum?iso(f.datum.d):null,jahr:f.jahr||null,
   frist:f.frist?{d:iso(f.frist.d),s:f.frist.s,e:f.frist.e,berechnet:f.frist.calc||null}:null,
   fristWahl:(f.fristKandidaten||[]).map(k=>({d:iso(k.d),s:k.s,e:k.e})),
   widerspruch:f.wfrist?{d:iso(f.wfrist.d),s:f.wfrist.s,e:f.wfrist.e,berechnet:f.wfrist.calc||null,name:f.rechtsbehelf||'Widerspruch'}:null,
   termin:f.termin?{d:iso(f.termin.d),zeit:zeit(f.termin.d),ort:f.ort?f.ort.text:null,s:f.termin.s,e:f.termin.e}:null,
   betrag:f.betrag?{wert:f.betrag.wert,roh:f.betrag.roh,s:f.betrag.s,e:f.betrag.e}:null,
   zahlung:f.zahlung?{z:f.zahlung.z,s:f.zahlung.s,e:f.zahlung.e}:null,antrag:f.antrag?{z:f.antrag.z,s:f.antrag.s,e:f.antrag.e}:null,
   unterlagen:(f.unterlagen||[]).map(x=>({text:x.text,s:x.s,e:x.e})),folgen:f.folgen?{s:f.folgen.s,e:f.folgen.e}:null,
   unsicher:(f.unsicher||[]).map(u=>({roh:u.roh,s:u.s,e:u.e})),hinweise:(erg.hinweise||[]).slice(),
   marken:r.tk.filter(x=>/datum|betrag|uhr|nummer|iban/.test(x.art)).map(x=>({s:x.s,e:x.e})),zuTun:erg.zu_tun||'',sprachen:sprachen(),
   artName:(a,l)=>{const t=Bx.TYPES[intern(a)];return t?t[lang(l).id].name:a},
   texte(l){const u=U(l);return{rtl:lang(l).dir==='rtl',loc:lang(l).loc,warum:u.why,tun:u.todo,wennNicht:u.ifnot,fragen:u.ask,woerter:u.words,antworten:u.reply,frist:u.frist,termin:u.termin,widerspruch:u.wfrist,betrag:u.betrag,
    fehlt:u.missing,berechnet:u.calc,zeigen:u.show,heute:u.today,noch:n=>u.left(n),vorbei:n=>u.over(n),antwortSagt:u.sum,achtung:u.achtung,neg:u.neg,antrag:u.antrag,welche:u.welche,keins:u.keins,unsicher:u.unsicher,mehrFristen:u.mehrFristen,ungeprueft:u.ungeprueft}},
   erklaert(l,ov){const u=U(l),b=T(l);return{name:b.name,warum:fill(b.why,l,ov),tun:neg?u.negTodo.slice():b.todo.map(t=>fill(t,l,ov)),wennNicht:fill(b.ifNot,l,ov),zahlen:neg?u.neg[f.zahlung.z]:fill(payT(b),l,ov),negiert:neg}},
   fragen(l){const u=U(l),b=T(l),z=[],src=f.termin||f.frist||f.wfrist;
    if(f.termin)z.push(`${u.termin}: ${fD(f.termin.d,l,!!zeit(f.termin.d))} (${rest(f.terminTage,u)})`);
    if(f.fristKandidaten)z.push(u.mehrFristen+' '+f.fristKandidaten.map(k=>fD(k.d,l)).join(' · '));else if(f.frist)z.push(`${u.frist}: ${fD(f.frist.d,l)} (${rest(f.fristTage,u)})${f.frist.calc?' – '+u.calc:''}`);
    if(f.wfrist)z.push(`${u.wfrist}: ${fD(f.wfrist.d,l)} (${rest(f.wfristTage,u)}) – ${u.calc}`);
    return[{q:u.q[0],a:[fill(b.why,l)],s:null,e:null},
     neg?{q:u.q[1],a:[u.neg[f.zahlung.z]],s:f.zahlung.s,e:f.zahlung.e}:{q:u.q[1],a:[fill(payT(b),l)],s:f.betrag?f.betrag.s:null,e:f.betrag?f.betrag.e:null},
     {q:u.q[2],a:z.length?z:[u.noDate],s:src?src.s:null,e:src?src.e:null},
     {q:u.q[3],a:[fill(b.ifNot,l)],s:f.folgen?f.folgen.s:null,e:f.folgen?f.folgen.e:null},
     f.unterlagen&&f.unterlagen.length?{q:u.q[4],a:[u.docsNote],liste:f.unterlagen.map(x=>x.text),s:f.unterlagen[0].s,e:f.unterlagen[f.unterlagen.length-1].e}:{q:u.q[4],a:[u.noDocs],s:null,e:null}]},
   woerter(l){const i=Math.max(0,Bx.LANGS.findIndex(x=>x.id===lang(l).id));return r.woerter.map(w=>({wort:w.g[0],erkl:w.g[2+i]||w.g[2],s:w.s,e:w.e}))},
   saetze(l){l=lang(l).id;return r.einfach.map(s=>{
    /* Listenpunkte und Sätze ohne Satzmuster bleiben deutsch – dann stehen auch Daten und Beträge darin in deutscher Schreibweise */
    if(s.punkt)return{s:s.s,e:s.e,art:'punkt',sprache:'de',html:tokHtml(String(s.x).replace(/^\s*(?:[-•–*]|\d+[.)])\s+/,''),'de')+(s.liste&&l!=='de'&&s.liste[l]?`<span class="bv-gl" lang="${l}">${esc(s.liste[l])}</span>`:'')};
    if(s.muster&&s.muster.vorlagen&&s.muster.vorlagen[l])return{s:s.s,e:s.e,art:'muster',kennung:s.muster.id,sprache:l,html:musterHtml(s.muster.vorlagen[l],s.muster.caps||[],l)};
    return{s:s.s,e:s.e,art:'regel',sprache:'de',html:tokHtml(s.x,'de').replace(/⟪/g,'<ins>').replace(/⟫/g,'</ins>')}})},
   antworten(l,ov){l=lang(l).id;const d=Bx.dmy,fr=fristD(ov),ff={typ:r.typ,datum:f.datum?d(f.datum.d):'…',frist:fr?d(fr):'',fristNeu:fr?d(Bx.plusTage(fr,14)):'',
     termin:f.termin?d(f.termin.d)+(zeit(f.termin.d)?' um '+zeit(f.termin.d)+' Uhr':''):'',betrag:f.betrag?f.betrag.roh:'',liste:f.unterlagen?f.unterlagen.map(x=>'– '+x.text).join('\n'):'',jahr:f.jahr||'',rb:f.rechtsbehelf||'Widerspruch'};
    return(Bx.TYPES[r.typ].replies||[]).map(k=>{const R=Bx.REPLIES[k];return R?{id:k,name:R.label[l]||R.label.de,kurz:R.sum[l]||R.sum.de,betreff:R.betreff(ff),text:R.body(ff)}:null}).filter(Boolean)}}}
 return{name:'Engine A',get version(){return B()?B().version:''},da:()=>!!(window.BRIEF&&typeof BRIEF.analysieren==='function'&&BRIEF.TYPES&&BRIEF.UI),sprachen,lesen}})());
