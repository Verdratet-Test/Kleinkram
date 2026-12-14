/* Kleinkram · Brief verstehen: Engine „Kombi“ (Wortketten-Felder + Erklärungen der Engine A)
   ------------------------------------------------------------------------------------------------------------
   Laden NACH 35-brief-engine.js, 35w-wortketten.js (die Wortketten-Engine, window.Wortketten) und 36-brief-schicht.js.
   Meldet sich mit bvEngineMelden('kombi', …) an – Ergebnis wie im Vertrag in 36-brief-schicht.js. Dazu gehört
   39-brief-kombi-ui.js (nach 38-brief-texte.js): Texte, Sperre und Prüfstellen für die Oberfläche.

   Wer liefert was:
     Felder (Briefdatum, Briefart, Frist, weitere Fristen, Termin, Betrag, Zahlung, Antrag)  → Wortketten-Engine
       (hat im fairen Blindtest 91–150 gewonnen: 89,6 % gegen 79,8 % auf sauberem Text)
     Erklärung, Übersetzung Satz für Satz, schwierige Wörter, Fragen, Antwortbriefe, „Was tun?“  → Engine A (BRIEF)
     Zweiter Leser: Engine A liest Frist, Termin, Betrag und „Zahlen ja/nein“ selbst mit. Lesen beide verschieden,
       steht ein Hinweis „… passt nicht zusammen … bitte am Brief prüfen“ da (37-brief.js zeigt Hinweise mit „passt nicht“
       schon heute an). Mit 39-brief-kombi-ui.js gilt das Feld außerdem als unsicher und wird nicht still in eine Aufgabe
       übernommen. Abschalten: S.set.bvZweit = false.
     Sperre: keinUeberweisen = true bei Lastschrift, gerichtlichem Mahnbescheid oder einer Gebühr, für die ein eigener
       Bescheid kommt – dann bietet Kleinkram kein Überweisen an (erledigt 39-brief-kombi-ui.js).

   Zusätzlich zum Vertrag im Ergebnis:
     felder          {briefdatum, briefart, frist, weitere_fristen, termin, betrag, zahlung, antrag} – genau wie die Wortketten-Engine
     pruefen         [{feld: frist|termin|betrag|zahlung, wortketten, claude, s, e}] – wo die zwei Leser verschieden lesen
     keinUeberweisen true → kein Überweisen anbieten
     lastschrift     true → wird abgebucht, nichts überweisen
     aufgaben        [{handlung, modal, frist, text, bedingt}] – Handlungen, die die Wortketten-Engine im Brief gefunden hat */
"use strict";
(()=>{
 const B=()=>window.BRIEF,W=()=>window.Wortketten;
 let wkEng=null;const wk=()=>wkEng||(wkEng=W().erstelle());
 const zweiter=()=>{try{return!(typeof S!=='undefined'&&S.set&&S.set.bvZweit===false)}catch(e){return true}};
 const ART={rueck:'rueckforderung',zahlung:'zahlungsaufforderung',erinnerung:'erinnerung_steuer',unbekannt:'sonstiges'},INTERN={};Object.keys(ART).forEach(k=>INTERN[ART[k]]=k);
 const art=t=>ART[t]||t,intern=a=>INTERN[a]||a;
 const ABS={de:'Der Absender',tr:'Gönderen',ar:'المُرسِل',uk:'Відправник',en:'The sender'};
 const lang=l=>B().LANGS.find(x=>x.id===l)||B().LANGS[0];
 const fD=(d,l,zeit)=>new Intl.DateTimeFormat(lang(l).loc,zeit?{weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}:{day:'numeric',month:'long',year:'numeric'}).format(d);
 const fE=(n,l)=>new Intl.NumberFormat(lang(l).loc,{style:'currency',currency:'EUR'}).format(n);
 const sprachen=()=>B().LANGS.map(l=>({id:l.id,name:l.name,loc:l.loc,rtl:l.dir==='rtl'}));
 function lesen(text,opt){const Bx=B(),heute=opt.heute||(()=>{const d=new Date();d.setHours(0,0,0,0);return d})();
  const r=Bx.kombi(text,heute,opt.art?intern(opt.art):undefined,{wk:wk(),gegenprobe:zweiter()}),f=r.f,erg=Bx.ergebnis(r);
  const neg=!!(f.zahlung&&f.zahlung.z!=='ja');
  const U=l=>Bx.UI[lang(l).id],T=l=>Bx.TYPES[r.typ][lang(l).id];
  const rest=(n,u)=>n>0?u.left(n):n===0?u.today:u.over(-n);
  const tage=d=>d?Bx.tageBis(d,heute):null;
  const zeit=d=>d.getHours()||d.getMinutes()?pad(d.getHours())+':'+pad(d.getMinutes()):null;
  /* Die Frist, die in Texte und Antwortbriefe eingesetzt wird: die vom Nutzer gewählte (ov.frist). Stehen mehrere mögliche im Brief
     (Engine A findet sie; die Wortketten-Engine nennt nur eine) und ist keine gewählt, dann keine – nie still die erste. */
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
  const tokHtml=(c,l)=>esc(c).replace(/⟦L?(\d+)⟧/g,(m,i)=>{const t=r.tk[+i];if(!t)return'';const v=t.art==='datum'?fD(t.d,l):t.art==='betrag'?fE(t.wert,l):t.art==='uhr'?pad(t.h)+':'+pad(t.min):t.roh;return`<span class="bv-tok">${esc(v)}</span>`});
  const musterHtml=(tpl,caps,l)=>{tpl=String(tpl).replace(/\[([^\]]*)\]/g,(m,seg)=>[...seg.matchAll(/\{(\d)\??\}/g)].every(x=>caps[+x[1]-1])?seg:'');return esc(tpl).replace(/\{\d\?\}/g,'').replace(/\{(\d)\}/g,(m,n)=>tokHtml(caps[n-1]||'',l))};
  /* Ist das überhaupt ein Brief? Die Wortketten-Engine nennt für jeden Text eine Briefart, auch für eine Speisekarte – sonst böte
     Kleinkram bei jedem Foto „Das ist ein Brief“ an. Darum: Engine A erkennt eine Art (wie bisher) oder der Text trägt
     Zeichen eines Amtsbriefs (r.amtlich: Rechtsbehelf, Bescheid, Aktenzeichen, Behörde im Kopf …). Welche Art, sagt Wortketten. */
  const istBrief=r.eigenTyp!=='unbekannt'||!!(r.art.kandidaten&&r.art.kandidaten.length)||!!r.amtlich;
  /* Zwei Briefarten passen fast gleich gut (Engine A ist unsicher): Kleinkram fragt nach, wie bisher – die Art der Wortketten-Engine zuerst */
  const wahl=(r.art.kandidaten||[]).length?[r.typ].concat(r.art.kandidaten.filter(k=>k!==r.typ)).map(art):[];
  return{text:r.text,art:art(r.typ),erkannt:istBrief&&r.typ!=='unbekannt',artWahl:wahl,artGewaehlt:!!r.art.gewaehlt,
   arten:Object.keys(Bx.TYPES).map(art).filter(a=>a!=='sonstiges').concat('sonstiges'),treffer:r.typ===r.eigenTyp?(r.art.treffer||[]).map(h=>h.wort):[],
   absender:f.absender?f.absender.text:null,adresse:f.absAdresse||null,nummer:f.nummer?{label:f.nummer.label,wert:f.nummer.wert}:null,briefdatum:f.datum?iso(f.datum.d):null,jahr:f.jahr||null,
   frist:f.frist?{d:iso(f.frist.d),s:f.frist.s,e:f.frist.e,berechnet:f.frist.calc||null}:null,fristWahl:(f.fristKandidaten||[]).map(k=>({d:iso(k.d),s:k.s,e:k.e})),
   widerspruch:f.wfrist?{d:iso(f.wfrist.d),s:f.wfrist.s,e:f.wfrist.e,berechnet:f.wfrist.calc||null,name:f.rechtsbehelf||'Widerspruch'}:null,
   termin:f.termin?{d:iso(f.termin.d),zeit:zeit(f.termin.d),ort:f.ort?f.ort.text:null,s:f.termin.s,e:f.termin.e}:null,
   betrag:f.betrag?{wert:f.betrag.wert,roh:f.betrag.roh,s:f.betrag.s,e:f.betrag.e}:null,
   zahlung:f.zahlung?{z:f.zahlung.z,s:f.zahlung.s,e:f.zahlung.e}:null,antrag:f.antrag?{z:f.antrag.z,s:f.antrag.s,e:f.antrag.e}:null,
   unterlagen:(f.unterlagen||[]).map(x=>({text:x.text,s:x.s,e:x.e})),folgen:f.folgen?{s:f.folgen.s,e:f.folgen.e}:null,
   unsicher:(f.unsicher||[]).map(u=>({roh:u.roh,s:u.s,e:u.e})),hinweise:(erg.hinweise||[]).slice(),
   marken:r.tk.filter(x=>/datum|betrag|uhr|nummer|iban/.test(x.art)).map(x=>({s:x.s,e:x.e})),zuTun:erg.zu_tun||'',sprachen:sprachen(),
   felder:r.felder,pruefen:(r.pruefen||[]).slice(),keinUeberweisen:!!erg.keinUeberweisen,lastschrift:!!erg.lastschrift,aufgaben:(r.wk.aufgaben||[]).slice(),
   artName:(a,l)=>{const t=Bx.TYPES[intern(a)];return t?t[lang(l).id].name:a},
   texte(l){const u=U(l);return{rtl:lang(l).dir==='rtl',loc:lang(l).loc,warum:u.why,tun:u.todo,wennNicht:u.ifnot,fragen:u.ask,woerter:u.words,antworten:u.reply,frist:u.frist,termin:u.termin,widerspruch:u.wfrist,betrag:u.betrag,
    fehlt:u.missing,berechnet:u.calc,zeigen:u.show,heute:u.today,noch:n=>u.left(n),vorbei:n=>u.over(n),antwortSagt:u.sum,achtung:u.achtung,neg:u.neg,antrag:u.antrag,welche:u.welche,keins:u.keins,unsicher:u.unsicher,mehrFristen:u.mehrFristen,ungeprueft:u.ungeprueft}},
   erklaert(l,ov){const u=U(l),b=T(l);return{name:b.name,warum:fill(b.why,l,ov),tun:neg?u.negTodo.slice():b.todo.map(t=>fill(t,l,ov)),wennNicht:fill(b.ifNot,l,ov),zahlen:neg?u.neg[f.zahlung.z]:fill(payT(b),l,ov),negiert:neg}},
   fragen(l){const u=U(l),b=T(l),z=[],src=f.termin||f.frist||f.wfrist;
    if(f.termin)z.push(`${u.termin}: ${fD(f.termin.d,l,!!zeit(f.termin.d))} (${rest(tage(f.termin.d),u)})`);
    if(mehrere)z.push(u.mehrFristen+' '+f.fristKandidaten.map(k=>fD(k.d,l)).join(' · '));else if(f.frist)z.push(`${u.frist}: ${fD(f.frist.d,l)} (${rest(tage(f.frist.d),u)})${f.frist.calc?' – '+u.calc:''}`);
    if(f.wfrist)z.push(`${u.wfrist}: ${fD(f.wfrist.d,l)} (${rest(tage(f.wfrist.d),u)}) – ${u.calc}`);
    return[{q:u.q[0],a:[fill(b.why,l)],s:null,e:null},
     neg?{q:u.q[1],a:[u.neg[f.zahlung.z]],s:f.zahlung.s,e:f.zahlung.e}:{q:u.q[1],a:[fill(payT(b),l)],s:f.betrag?f.betrag.s:null,e:f.betrag?f.betrag.e:null},
     {q:u.q[2],a:z.length?z:[u.noDate],s:src?src.s:null,e:src?src.e:null},
     {q:u.q[3],a:[fill(b.ifNot,l)],s:f.folgen?f.folgen.s:null,e:f.folgen?f.folgen.e:null},
     f.unterlagen&&f.unterlagen.length?{q:u.q[4],a:[u.docsNote],liste:f.unterlagen.map(x=>x.text),s:f.unterlagen[0].s,e:f.unterlagen[f.unterlagen.length-1].e}:{q:u.q[4],a:[u.noDocs],s:null,e:null}]},
   woerter(l){const i=Math.max(0,Bx.LANGS.findIndex(x=>x.id===lang(l).id));return r.woerter.map(w=>({wort:w.g[0],erkl:w.g[2+i]||w.g[2],s:w.s,e:w.e}))},
   saetze(l){l=lang(l).id;return r.einfach.map(s=>{
    if(s.punkt)return{s:s.s,e:s.e,art:'punkt',sprache:'de',html:tokHtml(String(s.x).replace(/^\s*(?:[-•–*]|\d+[.)])\s+/,''),'de')+(s.liste&&l!=='de'&&s.liste[l]?`<span class="bv-gl" lang="${l}">${esc(s.liste[l])}</span>`:'')};
    if(s.muster&&s.muster.vorlagen&&s.muster.vorlagen[l])return{s:s.s,e:s.e,art:'muster',kennung:s.muster.id,sprache:l,html:musterHtml(s.muster.vorlagen[l],s.muster.caps||[],l)};
    return{s:s.s,e:s.e,art:'regel',sprache:'de',html:tokHtml(s.x,'de').replace(/⟪/g,'<ins>').replace(/⟫/g,'</ins>')}})},
   antworten(l,ov){l=lang(l).id;const d=Bx.dmy,fr=fristD(ov),ff={typ:r.typ,datum:f.datum?d(f.datum.d):'…',frist:fr?d(fr):'',fristNeu:fr?d(Bx.plusTage(fr,14)):'',
     termin:f.termin?d(f.termin.d)+(zeit(f.termin.d)?' um '+zeit(f.termin.d)+' Uhr':''):'',betrag:f.betrag?f.betrag.roh:'',liste:f.unterlagen?f.unterlagen.map(x=>'– '+x.text).join('\n'):'',jahr:f.jahr||'',rb:f.rechtsbehelf||'Widerspruch'};
    return(Bx.TYPES[r.typ].replies||[]).map(k=>{const R=Bx.REPLIES[k];return R?{id:k,name:R.label[l]||R.label.de,kurz:R.sum[l]||R.sum.de,betreff:R.betreff(ff),text:R.body(ff)}:null}).filter(Boolean)}}}
 const kombi={name:'Kombi (Wortketten + Erklärungen)',get version(){return(B()?B().version:'')+(W()?' / Wortketten '+(W().version||''):'')},
  da:()=>!!(window.BRIEF&&typeof BRIEF.kombi==='function'&&BRIEF.TYPES&&BRIEF.UI&&window.Wortketten&&typeof Wortketten.erstelle==='function'),sprachen,lesen};
 /* Kombi wird die Vorgabe-Engine: Sie steht in der Liste vorn. Wer in „Alles → Allgemein“ eine andere gewählt hat, behält sie. */
 const alt=Object.assign({},BV_ENGINES);Object.keys(BV_ENGINES).forEach(k=>delete BV_ENGINES[k]);
 bvEngineMelden('kombi',kombi);Object.keys(alt).filter(k=>k!=='kombi').forEach(k=>BV_ENGINES[k]=alt[k]);
})();
