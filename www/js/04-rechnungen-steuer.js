/* Kleinkram · IBAN, GiroCode, Rechnungstext auslesen, § 35a */
"use strict";
/* ---------- Rechnungen verstehen ---------- */
/* Aufbau der IBAN je Land (amtliches IBAN-Verzeichnis, SEPA-Länder + Türkei): n = Ziffer, a = Buchstabe, c = Ziffer oder Buchstabe.
   Damit wird aus einem Wort oder Satz („… geben Sie das Vertragskonto an“) nie eine „IBAN“, nur weil die Prüfsumme zufällig passt. */
const IBANFMT={AD:'8n12c',AT:'16n',BE:'12n',BG:'4a6n8c',CH:'5n12c',CY:'8n16c',CZ:'20n',DE:'18n',DK:'14n',EE:'16n',ES:'20n',FI:'14n',FR:'10n11c2n',GB:'4a14n',GI:'4a15c',GR:'7n16c',HR:'17n',HU:'24n',IE:'4a14n',IS:'22n',IT:'1a10n12c',LI:'5n12c',LT:'16n',LU:'3n13c',LV:'4a13c',MC:'10n11c2n',MT:'4a5n18c',NL:'4a10n',NO:'11n',PL:'24n',PT:'21n',RO:'4a16c',SE:'20n',SI:'15n',SK:'20n',SM:'1a10n12c',TR:'6n16c',VA:'18n'};
const IBANMASK={},IBANLEN={};Object.keys(IBANFMT).forEach(k=>{IBANMASK[k]='nn'+IBANFMT[k].replace(/(\d+)([nac])/g,(_,n,t)=>t.repeat(+n));IBANLEN[k]=2+IBANMASK[k].length});
/* gültig = Aufbau des Landes stimmt (Länge, Ziffern/Buchstaben an der richtigen Stelle) und die Prüfziffer passt. Länder ohne Eintrag: nur Prüfziffer (für von Hand getippte IBANs). */
function ibanOK(s){s=String(s||'').replace(/\s/g,'').toUpperCase();if(!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s))return false;const mk=IBANMASK[s.slice(0,2)];
 if(mk){if(s.length!==mk.length+2)return false;for(let i=0;i<mk.length;i++){const ch=s[i+2];if(mk[i]==='n'&&!/\d/.test(ch)||mk[i]==='a'&&!/[A-Z]/.test(ch))return false}}
 const r=(s.slice(4)+s.slice(0,4)).replace(/[A-Z]/g,c=>c.charCodeAt(0)-55);let m=0;for(const ch of r)m=(m*10+ +ch)%97;return m===1}
const fmtIban=s=>(s||'').replace(/\s/g,'').toUpperCase().replace(/(.{4})/g,'$1 ').trim();
/* ---------- Rechnung auslesen ----------
   Eingabe: reiner Text ODER das Ergebnis der Texterkennung mit Lage jeder Zeile ({lines:[{text,x,y,w,h,pts}],width,height}).
   Mit Lage werden Textstücke, die auf dem Papier nebeneinander stehen, wieder zu einer Zeile zusammengesetzt
   („Gesamtbetrag …… 119,00 €“) – die Texterkennung liefert Spalten sonst getrennt. */
const toNum=s=>+String(s).replace(/[.\s' ]/g,'').replace(',','.');
const OCRDIG=s=>s.replace(/[OQD]/g,'0').replace(/[IL|]/g,'1').replace(/S/g,'5').replace(/B/g,'8').replace(/Z/g,'2').replace(/G/g,'6');
/* alle gültigen IBANs im Text (Prüfziffer muss stimmen; typische Lesefehler O→0, I→1 … werden probiert) */
const OCRALT={O:'0',Q:'0',D:'0',U:'0',I:'17',L:'1','|':'1',Z:'27',E:'3',A:'4',S:'589',G:'69',T:'7',B:'836'};
/* probiert für verlesene Stellen (S statt 5 oder 8, B statt 8, O statt 0 …) alle Möglichkeiten und gibt die zurück, deren Prüfziffer stimmt */
function ibanRepair(c){const mk=IBANMASK[c.slice(0,2)];if(!mk||c.length!==mk.length+2)return[];const rein=!/[ac]/.test(mk);
 /* Länder, deren IBAN auch Buchstaben enthält: Die Prüfziffer muss sauber als Ziffern gelesen sein und es müssen genug echte Ziffern da sein – sonst könnte ein Wort als IBAN durchgehen */
 if(!rein&&(!/^\d\d$/.test(c.slice(2,4))||(c.match(/\d/g)||[]).length<6))return[];
 if(ibanOK(c))return[c];const pos=[];for(let k=2;k<c.length;k++){const t=mk[k-2],ch=c[k];if(t==='n'){if(/\d/.test(ch))continue;if(!OCRALT[ch])return[];pos.push(k)}else if(t==='a'&&!/[A-Z]/.test(ch))return[]}
 if(!pos.length||pos.length>4)return[];const res=[];res.npos=pos.length;const rec=(k,a)=>{if(res.length>3)return;if(k===pos.length){const t=a.join('');if(ibanOK(t))res.push(t);return}for(const d of OCRALT[c[pos[k]]]){a[pos[k]]=d;rec(k+1,a)}};rec(0,c.split(''));return res}
function findIbansX(txt){const U=String(txt).toUpperCase().replace(/[​·•]/g,' ');const out=[];const re=/(?<![A-Z0-9])([A-Z0O]{2})\s?([0-9OISBZGTQDLAEU]{2})(?=[\s\dA-Z])/g;let m;
 while(m=re.exec(U)){re.lastIndex=m.index+1;let cc=m[1];if(/^[D0O][E3F]$/.test(cc)&&cc!=='DE'&&!IBANLEN[cc])cc='DE';if(!/^[A-Z]{2}$/.test(cc))continue;
  const kw=/IBAN/.test(U.slice(Math.max(0,m.index-40),m.index));let tail=U.slice(m.index+m[1].length);
  /* steht „IBAN“ davor, darf zwischen den Blöcken auch ein verlesener Punkt oder Strich stehen („2334.45“) */
  if(kw)tail=tail.replace(/([A-Z0-9])[.,:;\-](?=[A-Z0-9])/g,'$1 ');
  let rest=tail.replace(/[^A-Z0-9| ]/g,'#').split('#')[0].replace(/ /g,'');const L=IBANLEN[cc];if(!L)continue;/* nur Länder, deren IBAN-Aufbau bekannt ist */
  const lens=[L];
  for(const l of lens){let c=cc+rest.slice(0,l-2);if(c.length!==l)continue;let r=ibanRepair(c);
   /* ein Zeichen doppelt gelesen („O0“ statt „0“, „I1“ statt „1“ …): den Buchstaben streichen und neu prüfen */
   if(!r.length&&L){const full=cc+rest.slice(0,l-1);if(full.length===l+1)for(let k=2;k<full.length&&!r.length;k++){const ch=full[k],nb=(full[k-1]||'')+(full[k+1]||'');if(OCRALT[ch]&&[...OCRALT[ch]].some(dg=>nb.includes(dg))){const t=full.slice(0,k)+full.slice(k+1);if(ibanOK(t)){r=[t];c=full}}}}
   if(!r.length)continue;
   /* Schutz vor Zufallstreffern (z. B. USt-IdNr. gefolgt von einer Telefonnummer): ohne das Wort IBAN davor muss die Zahl wie eine IBAN gesetzt sein –
      am Stück oder in Viererblöcken */
   {let n=0,e=m.index;while(e<U.length&&n<c.length){if(/[A-Z0-9|]/.test(U[e]))n++;e++}const tk=U.slice(m.index,e).trim().split(/\s+/);const regel=tk.length===1||tk.slice(0,-1).every(t=>t.length===4)&&tk[tk.length-1].length<=4;
    if(!regel&&!/IBAN/.test(U.slice(Math.max(0,m.index-40),m.index)))continue}
   r.forEach(x=>{if(!out.some(o=>o.iban===x))out.push({iban:x,fixed:x!==c,amb:r.length>1||(r.npos||0)>2,at:m.index})});break}}
 return out}
/* alle eindeutig gültigen IBANs im Text (Prüfziffer muss stimmen) */
function findIbans(txt){return findIbansX(txt).filter(x=>!x.amb).map(x=>x.iban)}
const INVMON={jan:1,feb:2,mär:3,mar:3,mrz:3,apr:4,mai:5,jun:6,jul:7,aug:8,sep:9,okt:10,nov:11,dez:12};
/* alle Datumsangaben einer Zeile: 12.11.2026, 12.11.26, 12. November 2026, 2026-11-12 */
function invDates(s){const out=[];let m;const add=(d,mo,y,i,raw)=>{y=+y<100?2000+ +y:+y;if(y<2015||y>2040||mo<1||mo>12||d<1||d>31)return;out.push({iso:`${y}-${pad(+mo)}-${pad(+d)}`,i,raw})};
 const a=/(?<!\d)(\d{1,2})\s?[.,]\s?(\d{1,2})\s?[.,]\s?(\d{4}|\d{2})(?!\d)/g;while(m=a.exec(s))add(+m[1],+m[2],m[3],m.index,m[0]);
 const b=/(?<!\d)(\d{1,2})\.?\s+(Jan|Feb|Mär|Mar|Mrz|Apr|Mai|Jun|Jul|Aug|Sep|Okt|Nov|Dez)[a-zä]*\.?\s+(\d{4})/gi;while(m=b.exec(s))add(+m[1],INVMON[m[2].toLowerCase()],m[3],m.index,m[0]);
 const c=/(?<!\d)(20\d\d)-(\d{2})-(\d{2})(?!\d)/g;while(m=c.exec(s))add(+m[3],+m[2],m[1],m.index,m[0]);
 return out.sort((x,y)=>x.i-y.i)}
/* Geldbeträge einer Zeile mit Position; Datum, Prozent, Mengen und Stückpreise zählen nicht */
function invAmounts(s){const out=[];let m;const dates=[];const dr=/\d{1,2}\s?[.,]\s?\d{1,2}\s?[.,]\s?(?:\d{4}|\d{2})(?!\d)/g;while(m=dr.exec(s))dates.push([m.index,m.index+m[0].length]);
 const inDate=i=>dates.some(([a,b])=>i>=a&&i<b);
 const re=/(?<![\d.,])(-?\s?)(\d{1,3}(?:[.\s' ]\d{3})+|\d+)\s?([,.])\s?(\d{2}|-|–|—)(?![\d])/g;
 while(m=re.exec(s)){const at=m.index+m[1].length;if(inDate(at))continue;const dec=m[3],grp=m[2];if(dec==='.'&&/[.]/.test(grp))continue;if(dec==='.'&&/^(-|–|—)$/.test(m[4]))continue;
  const before=s.slice(Math.max(0,at-6),at),after=s.slice(m.index+m[0].length,m.index+m[0].length+10);
  if(/^\s?(%|v\.\s?H|Prozent)/i.test(after))continue;if(/^\s?(Std|Stk|St\.|Stück|kWh|m²|m2|m³|m3|qm|kg|km|l\b|Liter|x\b|h\b|Min|Tage?|Monate?|Pkt|Punkte)/i.test(after))continue;
  if(/^\s?(€|EUR)?\s?\/|^\s?(€|EUR)?\s?(je|pro)\b/i.test(after))continue;
  const cur=/(€|EUR|Euro)\s?-?\s?$/i.test(before)||/^\s?(€|EUR|Euro)/i.test(after);
  if(dec==='.'&&!cur)continue;
  const v=toNum(grp)+(/\d\d/.test(m[4])?+m[4]/100:0);if(!(v>0)||v>9999999)continue;out.push({v:Math.round(v*100)/100,i:at,cur,neg:/-/.test(m[1])})}
 const re2=/(?<![\d.,])(\d{1,6})\s?(€|EUR)(?![A-Za-z])/g;while(m=re2.exec(s)){if(inDate(m.index)||out.some(o=>Math.abs(o.i-m.index)<12))continue;out.push({v:+m[1],i:m.index,cur:true})}
 return out.sort((a,b)=>a.i-b.i)}
/* Zeilen wieder zusammensetzen: gleiche Höhe auf dem Blatt = eine Zeile, von links nach rechts */
function invRows(inp){if(!inp.lines||!inp.lines.length){let T=String(inp.text||'').split(/\n/).map(t=>t.trim()).filter(Boolean);const isAm=t=>invAmounts(t).length===1&&t.replace(/[\d.,\s€EUR+\-–]/gi,'').length<2,noAm=t=>!invAmounts(t).length&&/[A-Za-zÄÖÜäöü]{3}/.test(t);
  for(let i=0;i<T.length;i++){if(!isAm(T[i]))continue;let n=0;while(i+n<T.length&&isAm(T[i+n]))n++;let l=0;while(l<n&&i-1-l>=0&&noAm(T[i-1-l]))l++;if(n>=2&&l>=n){for(let k=0;k<n;k++)T[i-n+k]+='   '+T[i+k];T.splice(i,n);i-=1}else i+=n-1}
  return T.map((t,i)=>({text:t,cells:[{text:t,x:0,y:i*20,w:1000,h:16,x0:0,lw:1000,lh:16}],x:0,y:i*20,w:1000,h:16,cy:i*20+8,lh:16}))}
 let L=inp.lines.filter(l=>l.text&&l.text.trim()).map(l=>({text:l.text.trim(),x:l.x,y:l.y,w:l.w,h:l.h,pts:l.pts,conf:l.conf}));
 // Schräglage ausgleichen (Foto nicht ganz gerade): mittlere Neigung der langen Zeilen
 const ang=L.filter(l=>l.pts&&l.pts.length===8&&l.w>60).map(l=>Math.atan2(l.pts[3]-l.pts[1],l.pts[2]-l.pts[0])).sort((a,b)=>a-b);const rot=ang.length>3?ang[ang.length>>1]:0;
 const c=Math.cos(-rot),s=Math.sin(-rot);L.forEach(l=>{const mx=l.x+l.w/2,my=l.y+l.h/2;l.cx=mx*c-my*s;l.cy=mx*s+my*c;if(l.pts&&l.pts.length===8){l.lh=Math.hypot(l.pts[6]-l.pts[0],l.pts[7]-l.pts[1])||l.h;l.lw=Math.hypot(l.pts[2]-l.pts[0],l.pts[3]-l.pts[1])||l.w}else{l.lh=l.h;l.lw=l.w}l.x0=l.cx-l.lw/2});
 L.sort((a,b)=>a.cy-b.cy);const rows=[];
 L.forEach(l=>{let best=null,bd=1e9;for(let k=rows.length-1;k>=0&&k>=rows.length-6;k--){const r=rows[k];const d=Math.abs(r.cy-l.cy);/* Kästen der Texterkennung sind ungenau: ein kleines Überlappen (bis etwa ein Drittel der Zeilenhöhe) trennt nicht */const tol=Math.max(4,Math.min(r.lh,l.lh)*.35);if(d<Math.min(r.lh,l.lh)*.55&&d<bd&&!r.cells.some(q=>l.x0<q.x0+q.lw-tol&&q.x0<l.x0+l.lw-tol)){best=r;bd=d}}
  if(best){best.cells.push(l);best.cy=(best.cy*(best.cells.length-1)+l.cy)/best.cells.length;best.lh=Math.max(best.lh,l.lh)}else rows.push({cells:[l],cy:l.cy,lh:l.lh})});
 rows.forEach(r=>{r.cells.sort((a,b)=>a.x0-b.x0);
  /* Stücke, die direkt aneinanderstoßen, gehören zusammen – die Texterkennung reißt eine Zeile manchmal mitten im Wort auseinander („Neckar Ener“ + „gie GmbH“) */
  for(let i=0;i<r.cells.length-1;i++){const a=r.cells[i],b=r.cells[i+1],g=b.x0-(a.x0+a.lw),h=Math.min(a.lh,b.lh);if(g<h*.6){const kleb=g<h*.2&&/[a-zäöüß]$/.test(a.text)&&/^[a-zäöüß]/.test(b.text);const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y);a.text=a.text+(kleb?'':' ')+b.text;a.w=Math.max(a.x+a.w,b.x+b.w)-x;a.h=Math.max(a.y+a.h,b.y+b.h)-y;a.x=x;a.y=y;a.lw=b.x0+b.lw-a.x0;a.lh=Math.max(a.lh,b.lh);if(a.conf!=null&&b.conf!=null)a.conf=Math.min(a.conf,b.conf);delete a.pts;r.cells.splice(i+1,1);i--}}
  r.text=r.cells.map(q=>q.text).join('   ');const x=Math.min(...r.cells.map(q=>q.x)),y=Math.min(...r.cells.map(q=>q.y));r.x=x;r.y=y;r.w=Math.max(...r.cells.map(q=>q.x+q.w))-x;r.h=Math.max(...r.cells.map(q=>q.y+q.h))-y});
 return rows}
const INV_TOP=/(noch\s+zu\s+zahlen|zu\s+zahlen(?:der)?|zahl(?:ungs)?betrag|nachzahlung|gesamtforderung|offener\s+(?:betrag|posten|rechnungsbetrag)|offene\s+forderung|forderungsbetrag|überweisungsbetrag|zu\s+überweisen|fälliger\s+betrag|betrag\s+fällig|amount\s+due|total\s+due)/i;
const INV_STRONG=/(zu\s+zahlen|zahl(?:ungs)?betrag|rechnungs(?:end)?betrag|rechnungssumme|gesamtbetrag|gesamtsumme|gesamtforderung|endbetrag|endsumme|bruttobetrag|brutto\s?summe|summe\s+brutto|gesamt\s+brutto|brutto\s+gesamt|offener\s+(?:betrag|posten)|offene\s+forderung|forderungsbetrag|nachzahlung|überweisungsbetrag|fälliger\s+betrag|betrag\s+fällig|zu\s+überweisen|amount\s+due|total\s+due|grand\s+total|gesamtpreis|zahlen\s+sie)/i;
const INV_MED=/(gesamt|summe|brutto|betrag|total|beitrag|preis)/i;
const INV_NEG=/(netto|zwischensumme|mwst|mehrwertsteuer|umsatzsteuer|\bust\b|rabatt|skonto|abschlag|vorauszahlung|bereits\s+(?:gezahlt|bezahlt|erhalten)|gutschrift|übertrag|einzelpreis|stückpreis|steuerbetrag|zzgl|mahngebühr|mahnkosten|verzugszins|porto|versand)/i;
function parseInvoice(inp){if(typeof inp==='string')inp={text:inp};const rows=invRows(inp);const txt=rows.map(r=>r.text).join('\n');const flat=inp.text&&inp.lines?inp.text+'\n'+txt:txt;
 const out={raw:txt.slice(0,6000),alts:{amount:[],iban:[]},src:{},W:inp.width||0,H:inp.height||0};/* Fundstelle fürs Prüfen: der Ausschnitt um das Zeichen i..i+n der Zeile (mit etwas Text davor), dazu bei Tabellen die Bezeichnung links */
 const box=(r,i,n,lead)=>{if(!inp.lines||!r)return null;let off=0,cell=r.cells[0],ci=0;if(i>=0)for(let k=0;k<r.cells.length;k++){const L=r.cells[k].text.length;if(i<off+L+3||k===r.cells.length-1){cell=r.cells[k];ci=Math.max(0,i-off);break}off+=L+3}
  const cut=(c,a,b)=>{const L=Math.max(1,c.text.length);a=Math.max(0,a);b=Math.min(L,b);return{x:c.x+c.w*a/L,y:c.y,w:Math.max(c.h,c.w*(b-a)/L),h:c.h}};
  const out=[];if(i<0){out.push(cut(cell,0,46));return out}
  if(cell!==r.cells[0]&&lead!==false)out.push(cut(r.cells[0],0,30));out.push(cut(cell,ci-(lead===false?4:24),ci+(n||8)+2));return out};
 const t0=today();const hs=rows.map(r=>r.lh||r.h).sort((a,b)=>a-b);const medH=hs[hs.length>>1]||16;
 /* --- Hinweise --- */
 out.mahnung=/(?<![\wäöüß])(\d\.\s*)?(mahnung|zahlungserinnerung)(?![\wäöüß])/i.test(txt);
 out.lastschrift=/(lastschrift|abgebucht|abbuchen|abbuchung|eingezogen|einziehen|bankeinzug|sepa-?\s?mandat|von\s+ihrem\s+konto)/i.test(txt)&&!/(bitte\s+überweisen|überweisen\s+sie|keine?\s+(?:lastschrift|einzug|abbuchung))/i.test(txt);
 out.bezahlt=/(betrag\s+dankend\s+erhalten|bereits\s+(?:bezahlt|beglichen)|bezahlt\s+(?:per|mit|am)|bar\s+bezahlt|zahlung\s+erhalten|kartenzahlung|ec-?\s?karte|ec-?\s?cash|girocard|per\s+paypal|mit\s+paypal)/i.test(txt);
 out.guthaben=/(guthaben|erstatten\s+(?:wir|den|das|ihnen)|wir\s+erstatten|gutschrift\s+(?:über|in\s+höhe|auf))/i.test(txt)&&!/(nachzahlung|noch\s+zu\s+zahlen|bitte\s+überweisen|überweisen\s+sie)/i.test(txt);
 /* --- IBAN: die des Empfängers, nicht die eigene --- */
 const own=(typeof S==='object'&&S&&S.set&&S.set.me&&S.set.me.iban||'').replace(/\s/g,'').toUpperCase();const ib=[];
 const MINE=/(ihr(?:e[mnrs]?)?\s+(?:konto|iban|bankverbindung)|von\s+ihrem|auf\s+ihr\s+konto|abbuch|lastschrift|mandat|zahlungspflichtig|eingezogen|einziehen|erstatt|gutschrift\s+auf)/i;
 const NEIN=/(?<![a-zäöüß])(?:kein(?:e[mnrs]?)?|ohne|nicht\s+per|nicht\s+im)\s+(?:gültige[sn]?\s+)?(?:sepa-?\s?)?(?:lastschrift\w*|mandat\w*|einzugserm\w*|bankeinzug\w*|abbuchung\w*|einzug\w*)/gi;
 const UNSER=/(?<![a-zäöüß])(?:auf\s+unser(?:e[mnrs]?)?\s+(?:\w+\s+)?(?:konto|bankverbindung)|unser(?:e[mnrs]?)?\s+(?:konto|bankverbindung|iban)|auf\s+(?:das\s+)?(?:unten|oben|nachstehend|folgende?s?)\s*(?:genannte|angegebene|aufgeführte|stehende)?\s*konto)/i;
 const CEDE=/(schuldbefreiend|abgetreten|abtretung|factoring|ausschlie(?:ß|ss)lich\s+an|nur\s+noch\s+an|zahlbar\s+an\s+die)/i;
 const addIb=(x,r,k)=>{if(ib.some(q=>q.iban===x.iban))return;const ctx=k==null?'':[rows[k-2],rows[k-1],r].filter(Boolean).map(q=>q.text).join(' ');const near=k==null?'':(rows[k-1]?rows[k-1].text+' ':'')+r.text;
  /* „kein Lastschriftmandat“ heißt gerade nicht Abbuchung; „auf unser Konto“ / „unsere Bankverbindung“ ist eindeutig das Konto der Firma */
  const nah=near.replace(NEIN,' ');
  ib.push({iban:x.iban,row:r,k,amb:x.amb,fixed:x.fixed,wrap:x.wrap,ctx,mine:x.iban===own||MINE.test(nah)&&!UNSER.test(nah),prio:CEDE.test(ctx)?3:0})};
 rows.forEach((r,k)=>findIbansX(r.text).forEach(x=>addIb(x,r,k)));
 /* IBAN, die über einen Zeilenumbruch läuft */
 rows.forEach((r,k)=>r.cells.forEach(q=>{const tail=q.text.match(/(?<![A-Za-z0-9])([A-Z0O]{2}\s?[0-9OISBZGTQDLAEU]{2}(?:\s?[0-9A-Z]{1,4}){0,7})[\s.,;]*$/i),lab=/IBAN[\s:.]*$/i.test(q.text);if(!tail&&!lab)return;
   /* Fortsetzung: in derselben Spalte darunter (Fußzeile) oder – im Fließtext – am Anfang der nächsten Zeile */
   const cont=[];for(let n=1;n<=2&&rows[k+n];n++){const q2=rows[k+n].cells.find(c=>c.x0<q.x0+q.lw&&q.x0<c.x0+c.lw);if(q2){cont.push([q2,k+n]);break}}
   if(rows[k+1]&&q===r.cells[r.cells.length-1]&&!cont.some(c=>c[0]===rows[k+1].cells[0]))cont.push([rows[k+1].cells[0],k+1]);
   cont.forEach(([q2,kn])=>{if(lab)findIbansX(q2.text).forEach(x=>addIb(x,rows[kn],kn));else if(/^\s*[0-9OISBZ]{2}/i.test(q2.text))findIbansX(tail[1]+' '+q2.text).forEach(x=>{x.wrap=[q,q2];addIb(x,r,k)})})}));
 findIbansX(flat.replace(/\n/g,' ')).forEach(x=>addIb(x,null,null));
 const good=ib.filter(x=>!x.mine&&!x.amb).sort((a,b)=>b.prio-a.prio);const pick=good[0]||null;
 if(pick){out.iban=pick.iban;if(pick.fixed)out.ibanNote='Ein Zeichen war schlecht lesbar – die IBAN wurde über die Prüfziffer ergänzt. Bitte vergleichen';if(pick.wrap&&inp.lines)out.src.iban=pick.wrap.map(c=>({x:c.x,y:c.y,w:c.w,h:c.h}));else if(pick.row){const u=pick.row.text.toUpperCase(),at=u.indexOf(pick.iban.slice(0,4)),a2=at<0?u.search(/[A-Z0O]{2}\s?[0-9OISBZ]{2}\s?\d{4}/):at;out.src.iban=box(pick.row,Math.max(0,a2),34,false)}}else out.iban='';
 /* Stellen, an denen eine IBAN steht, die sich nicht bestätigen ließ: zum vergrößerten Nachlesen und zum Zeigen */
 if(!pick&&inp.lines){const T=[];rows.forEach((r,k)=>r.cells.forEach(q=>{const ki=q.text.search(/(?<![A-Za-z])IBAN(?![A-Za-z])/i),kw=ki>=0,ab=kw?ki+4:0;const m=q.text.slice(ab).match(/(?<![A-Za-z0-9])([A-Z0O]{2}\s?[0-9OISBZGTQDLAEU]{2}(?:\s?[0-9A-Z|]{1,4}){2,12})/i);const rw=m?m[1].replace(/\s/g,'').toUpperCase():'',dg=(rw.match(/\d/g)||[]).length;
    /* nur echte Kandidaten: das Wort IBAN in der Zelle, oder Ländercode + viele Ziffern – kein Buchstabensalat */
    if(!kw&&!(rw.length>=15&&dg>=12&&IBANLEN[rw.slice(0,2).replace(/0/g,'O').replace(/^O/,'D')]!==undefined||rw.length>=15&&dg>=12&&IBANLEN[rw.slice(0,2)]))return;if(q.conf!=null&&q.conf>=0&&q.conf<25)return;if(MINE.test((rows[k-1]?rows[k-1].text+' ':'')+r.text))return;
    const nx=rows[k+1]&&rows[k+1].cells.find(c=>c.x0<q.x0+q.lw&&q.x0<c.x0+c.lw&&/^\s*[0-9OISBZ ]{4,}/i.test(c.text));const x0=Math.min(q.x,nx?nx.x:q.x),y0=q.y,x1=Math.max(q.x+q.w,nx?nx.x+nx.w:0),y1=nx?nx.y+nx.h:q.y+q.h;
    /* lange Zeile (Fußzeile): nur das Stück mit der IBAN, damit das zweite Lesen genau dorthin zoomt */
    if(!nx&&kw&&q.text.length>44){const L=q.text.length,a=Math.max(0,ab+(m?m.index:0)-3),b=Math.min(L,a+(m?m[0].length:30)+8);T.push({x:q.x+q.w*a/L,y:q.y,w:q.w*(b-a)/L,h:q.h,lh:q.h,raw:dg>=10?rw:''});return}
    T.push({x:x0,y:y0,w:x1-x0,h:y1-y0,lh:q.h,raw:dg>=10?rw:''})}));
  if(T.length){out.ibanTry=T.slice(0,4);const t=T.find(t=>t.raw.length>=15)||T[0];if(t.raw.length>=15){out.ibanRaw=t.raw.slice(0,2)+OCRDIG(t.raw.slice(2)).slice(0,32);out.src.iban=[{x:t.x,y:t.y,w:t.w,h:t.h}];out.ibanNote=out.ibanNote||'Die IBAN war nicht sicher lesbar (Prüfziffer passt nicht). Bitte mit dem Ausschnitt vergleichen und korrigieren'}
   else{out.src.iban=[{x:t.x,y:t.y,w:t.w,h:t.h}];out.ibanNote=out.ibanNote||'Auf dem Foto steht eine IBAN, sie war aber nicht lesbar. Bitte vom Ausschnitt abtippen – oder näher und schärfer fotografieren'}}}
 out.alts.iban=ib.filter(x=>!x.mine).map(x=>x.iban);if(!pick&&ib.some(x=>x.amb&&!x.mine))out.ibanNote='Die IBAN war nicht eindeutig lesbar – bitte mit der Rechnung vergleichen und eine auswählen';
 if(good.length>1&&good[0].prio===good[1].prio)out.ibanNote=(out.ibanNote?out.ibanNote+'. ':'')+`Auf der Rechnung stehen ${good.length} Bankverbindungen – übernommen ist die erste`;
 /* --- Betrag: jede Zahl bekommt Punkte --- */
 const cand=[];rows.forEach((r,k)=>{if(findIbans(r.text).length&&!/(betrag|summe|gesamt)/i.test(r.text))return;invAmounts(r.text).forEach(a=>cand.push(Object.assign({row:r,k,sc:0},a)))});
 const scoreRow=(t)=>{let s=0;const top=INV_TOP.test(t),strong=top||INV_STRONG.test(t),neg=INV_NEG.test(t.replace(INV_TOP,'')),incl=/(inkl|incl|einschl|enthalten|enthält)/i.test(t);if(top)s+=22;else if(strong)s+=10;else if(INV_MED.test(t))s+=4;if(neg&&!(strong&&incl))s-=strong?6:8;if(/netto/i.test(t)&&!/brutto/i.test(t))s-=4;return s};
 cand.forEach(c=>{const r=c.row;const last=!invAmounts(r.text).some(a=>a.i>c.i);let s=scoreRow(r.text);if(!last&&s>0)s=Math.min(s,2);
  if(s===0&&last){const up=rows[c.k-1];if(up&&!invAmounts(up.text).length&&Math.abs(up.cy-r.cy)<medH*3.2){const u=scoreRow(up.text);if(u>0)s+=u-1}}
  if(s===0&&inp.lines){const q=r.cells.find(q=>q.text.includes(String(c.v).split('.')[0].slice(-3)))||r.cells[r.cells.length-1];for(let j=c.k-1;j>=0&&j>=c.k-3;j--){const u=rows[j];if(r.cy-u.cy>medH*6)break;const hc=u.cells.find(h=>!invAmounts(h.text).length&&h.x0<q.x0+q.lw&&q.x0<h.x0+h.lw+medH&&Math.abs((h.x0+h.lw)-(q.x0+q.lw))<Math.max(h.lw,q.lw)*1.2);if(hc){const us=scoreRow(hc.text);if(us>0){s+=us-1;break}}}}
  if(c.cur)s+=2;if((r.lh||r.h)>medH*1.18)s+=1.5;if(c.neg)s-=3;c.sc=s});
 // Rechenprobe: Netto + Steuer = Brutto  → Brutto ist der Rechnungsbetrag
 const vals=[...new Set(cand.map(c=>c.v))];const near=(a,b,t)=>Math.abs(a-b)<=t;
 const BRU=[];vals.forEach(b=>vals.forEach(n=>{if(n>=b)return;const tx=Math.round((b-n)*100)/100;if(!vals.some(v=>near(v,tx,.011)))return;if(!(near(tx,n*.19,.03)||near(tx,n*.07,.03)))return;if(!BRU.includes(b))BRU.push(b);
  cand.forEach(c=>{if(c.v===b)c.sc+=7;else if(c.v===n||near(c.v,tx,.011))c.sc-=5})}));
 /* zwei Steuersätze (7 % und 19 %, z. B. Kassenbon): Die Brutto-Teilbeträge ergeben zusammen den Betrag, der zu zahlen ist */
 if(BRU.length>=2&&BRU.length<=4){const sum=Math.round(BRU.reduce((a,b)=>a+b,0)*100)/100;const hit=cand.filter(c=>near(c.v,sum,.011)&&!BRU.includes(c.v));if(hit.length){hit.forEach(c=>c.sc+=12);cand.forEach(c=>{if(BRU.includes(c.v))c.sc-=7})}}
 const paidRow=/(abschl[aä]g|vorauszahlung|bereits\s+(?:gezahlt|bezahlt|erhalten)|anzahlung|gutschrift)/i;const bru=cand.filter(c=>INV_STRONG.test(c.row.text)&&!paidRow.test(c.row.text)),pd=cand.filter(c=>paidRow.test(c.row.text));
 bru.forEach(b=>pd.forEach(p=>{const d=Math.round((b.v-p.v)*100)/100;if(d<=0)return;const hit=cand.filter(c=>near(c.v,d,.011));if(hit.length)hit.forEach(c=>c.sc+=6);else{const tr=rows.findIndex(r=>INV_TOP.test(r.text)&&!invAmounts(r.text).length&&/\d/.test(r.text));if(tr>=0&&!out.calc){out.calc=d;cand.push({row:rows[tr],k:tr,v:d,i:0,cur:true,sc:21,calc:true})}}}));
 const maxV=Math.max(0,...cand.map(c=>c.v));cand.forEach(c=>{c.sc+=c.k/Math.max(1,rows.length)*1.5;if(c.v===maxV&&cand.length>1)c.sc+=1.2});
 cand.sort((a,b)=>b.sc-a.sc||b.v-a.v);const best=cand[0];
 if(best){out.amount=best.v;out.src.amount=best.calc?box(best.row,-1):box(best.row,best.i,10);if(best.calc)out.amountNote='Betrag war nicht sauber lesbar – aus Rechnungsbetrag minus Abschlägen errechnet';out.amountSure=best.sc>=9&&(!cand[1]||cand[1].v===best.v||best.sc-cand.find(c=>c.v!==best.v).sc>=3)}else out.amount='';
 out.alts.amount=[...new Set(cand.map(c=>c.v))].slice(0,6);
 /* --- Rechnungsdatum und Frist --- */
 const allD=[];rows.forEach((r,k)=>invDates(r.text).forEach(d=>allD.push(Object.assign({row:r,k},d))));
 const labelDate=(re)=>{for(let k=0;k<rows.length;k++){const r=rows[k];const m=r.text.match(re);if(!m)continue;const after=invDates(r.text).filter(d=>d.i>=m.index);if(after[0])return Object.assign({row:r},after[0]);
   const lc=r.cells.find(q=>re.test(q.text));for(let j=k+1;j<=k+2&&j<rows.length;j++){const n=rows[j];if(n.cy-r.cy>medH*4)break;let cs=n.cells.filter(q=>invDates(q.text).length);if(lc&&inp.lines)cs=cs.filter(q=>q.x0<lc.x0+lc.lw+medH*2&&lc.x0<q.x0+q.lw+medH*2);if(cs[0])return Object.assign({row:n},invDates(cs[0].text)[0])}}return null};
 const invD=labelDate(/(rechnungs\s?-?\s?datum|belegdatum|rechnung\s+vom|ausstellungsdatum|invoice\s+date)/i)||labelDate(/(?<![a-zäöü])datum(?![a-zäöü])/i);
 const sane=d=>d&&d>=addDays(t0,-400)&&d<=addDays(t0,400);if(invD&&sane(invD.iso))out.inv=invD.iso;
 const DUE=/(zahlbar\s+(?:bis|zum|am)|fällig(?:keit)?(?:sdatum)?\s*(?:am|bis|zum|:)?|faellig|zahlungsziel|zahlungstermin|zahlung\s+bis|zahlen\s+sie\s+bis|begleichen\s+sie[^\n]{0,40}?bis|überweisen\s+sie[^\n]{0,60}?bis|bis\s+spätestens|spätestens\s+(?:bis|zum|am)|bis\s+zum|abgebucht\s+am|abbuchung\s+(?:am|zum)|eingezogen\s+am|einzug\s+(?:am|zum)|buchen\s+wir\s+(?:am|zum)|ziehen\s+wir\s+(?:am|zum)|due\s+date)/i;
 let due=null;for(let k=0;k<rows.length&&!due;k++){const r=rows[k];const m=r.text.match(DUE);if(!m)continue;const ds=invDates(r.text).filter(d=>d.i>=m.index);if(ds[0]){due=Object.assign({row:r},ds[0]);break}
  const lc=r.cells.find(q=>DUE.test(q.text));for(let j=k+1;j<=k+2&&j<rows.length&&!due;j++){const n=rows[j];if(n.cy-r.cy>medH*4)break;let cs=n.cells.filter(q=>invDates(q.text).length);if(lc&&inp.lines)cs=cs.filter(q=>q.x0<lc.x0+lc.lw+medH*2&&lc.x0<q.x0+q.lw+medH*2);if(cs[0])due=Object.assign({row:n},invDates(cs[0].text)[0])}}
 if(due&&sane(due.iso)&&(!out.inv||due.iso>=out.inv)){out.due=due.iso;out.src.due=box(due.row,due.row.text.indexOf(due.raw),due.raw.length)}
 else{const n=txt.match(/(?:innerhalb|binnen)\s+(?:von\s+)?(\d{1,3})\s+(?:Kalender|Werk)?\s?Tagen?|Zahlungsziel\s*:?\s*(\d{1,3})\s+Tage|(\d{1,3})\s+Tage\s+(?:netto|ohne\s+Abzug|nach\s+(?:Erhalt|Rechnungs))/i);
  if(n){const d=+(n[1]||n[2]||n[3]);const r=rows.find(r=>r.text.includes(n[0].slice(0,20)));out.due=addDays(out.inv||t0,d);if(out.due<t0)out.dueNote='Frist laut Rechnung schon vorbei';if(r)out.src.due=box(r,r.text.indexOf(n[0].slice(0,20)),n[0].length)}
  else if(/(sofort\s+(?:fällig|zahlbar)|zahlbar\s+sofort|sofort\s+(?:ohne|rein\s+netto)|nach\s+erhalt)/i.test(txt)){out.due=addDays(t0,3);out.dueNote='laut Rechnung sofort fällig'}}
 /* --- Nummern: Wert steht hinter dem Stichwort, im Feld rechts daneben oder darunter --- */
 const NUMV=/[A-Z]{0,5}[-\/ ]?\d[\dA-Z\-\/.]{1,}\d/i;const numOk=t=>t&&(t[0].match(/\d/g)||[]).length>=4&&!invDates(t[0]).length?t[0].replace(/[.\-\/]$/,''):'';
 const numAfter=re=>{for(let k=0;k<rows.length;k++){const r=rows[k];const ci=r.cells.findIndex(q=>re.test(q.text));if(ci<0)continue;const q=r.cells[ci];const m=q.text.match(re);
   let v=numOk(q.text.slice(m.index+m[0].length).replace(/^[\s.:#]+/,'').match(NUMV));if(v)return v;
   if(r.cells[ci+1]){v=numOk(r.cells[ci+1].text.match(NUMV));if(v&&!/[a-zäöü]{4}/i.test(r.cells[ci+1].text.replace(v,'')))return v}
   if(inp.lines)for(let j=k+1;j<=k+2&&j<rows.length;j++){const n=rows[j];if(n.cy-r.cy>medH*4)break;const cs=n.cells.filter(c=>c.x0<q.x0+q.lw&&q.x0<c.x0+c.lw);for(const c of cs){v=numOk(c.text.match(NUMV));if(v&&!/[a-zäöü]{5}/i.test(c.text.replace(v,'')))return v}}}return''};
 const rn=numAfter(/(?:Rechnungs?|Beleg|Invoice)\s*-?\s*(?:nr|nummer|no|number)\.?/i)||numAfter(/Rechnung\s+(?:Nr\.?|Nummer)/i),kn=numAfter(/Kunden\s*-?\s*(?:nr|nummer|konto)\.?/i),vn=numAfter(/(?:Vertrags?|Versicherungs(?:schein)?|Policen?|Buchungs|Kassen|Akten|Vorgangs)\s*-?\s*(?:nr|nummer|konto|zeichen)\.?/i);
 out.ref=[rn?`Rechnung ${rn}`:'',kn?`Kundennr. ${kn}`:'',!rn&&!kn&&vn?`Nr. ${vn}`:''].filter(Boolean).join(' ');
 /* --- Empfänger --- */
 let pay='';const lines=rows.map(r=>r.text);
 /* Lage immer relativ zum bedruckten Bereich – so stimmt sie auch, wenn das Foto nicht zugeschnitten ist */
 const yTop=Math.min(...rows.map(r=>r.y)),yBot=Math.max(...rows.map(r=>r.y+(r.h||16))),xLe=Math.min(...rows.map(r=>r.x)),xRi=Math.max(...rows.map(r=>r.x+(r.w||1)));
 const rel=y=>(y-yTop)/Math.max(1,yBot-yTop),relx=x=>(x-xLe)/Math.max(1,xRi-xLe);let adrY=null;
 const GM='[G6][mn]b[Hh]';
 const LEGAL='(?:'+GM+'\\s*[&8]\\s*[Cc][Oo0]\\.?\\s*KGaA|'+GM+'\\s*[&8]\\s*[Cc][Oo0]\\.?\\s*KG|AG\\s*[&8]\\s*[Cc][Oo0]\\.?\\s*KG|g'+GM+'|'+GM+'|KGaA|AG|KG|e\\.\\s?K\\.|e\\.\\s?V\\.|UG(?:\\s*\\(haftungsbeschränkt\\))?|GbR|mbH|eG|OHG|SE|PartG(?:\\s*mb[Bß8])?|Ltd\\.?|B\\.V\\.)';
 const FIRM=new RegExp("([A-ZÄÖÜ0-9][A-Za-zÄÖÜäöüß0-9&.+'\\- ]{1,60}?\\s"+LEGAL+")(?![A-Za-zÄÖÜäöü])","g"),LEGEND=new RegExp('\\s'+LEGAL+'$'),NAMECH=/[A-Za-zÄÖÜäöü]{3}/;
 const BANK=/(bank|sparkasse|\bkasse\b|raiffeisen|diba|\bing\b|hypo|sparda|\bdkb\b|comdirect|\bn26\b)/i;
 const SAL=/^(?:(?:ihre?|frau|herrn?|firma|familie|eheleute|an|sehr|geehrte[rn]?|mit|freundlichen|grüßen|grüssen|von|absender|rechnung|mahnung|z\.\s?hd\.?)\s+)+/i;
 const CUTW=/^.*(?<![A-Za-zÄÖÜäöüß])(?:an|für|bei|durch|über|zugunsten|lieferung|bestellung|bauvorhaben|auftraggeber(?:in)?|kund(?:e|in)|rechnungsempfänger(?:in)?|leistungsempfänger(?:in)?|lieferadresse|objekt|ihre?|firma|z\.\s?hd\.?|die|den|der|das|von|absender)(?![A-Za-zÄÖÜäöüß])[\s:]*/i;
 const KCTX=/(?<![A-Za-zÄÖÜäöüß])(?:an|für|lieferung|bestellung|bauvorhaben|auftraggeber(?:in)?|kund(?:e|in)|rechnungsempfänger(?:in)?|leistungsempfänger(?:in)?|lieferadresse|objekt|ihre?|firma|z\.\s?hd\.?)(?![A-Za-zÄÖÜäöüß])/i;
 /* einheitliche Schreibweise der Rechtsform (Lesefehler ausbügeln) */
 const normL=n=>n.replace(/(?<![A-Za-z])[G6][mn]b[Hh](?![A-Za-z])/,'GmbH').replace(/(GmbH|AG)\s*[&8]\s*[Cc][Oo0]\.?\s*(KGaA|KG)/,'$1 & Co. $2').replace(/PartG\s*mb[Bß8]/,'PartG mbB');
 const clean=n=>String(n).replace(/\s+/g,' ').replace(/[\s._\-–—·•|,:;«»©®*~=]*_[\s._\-–—·•|,:;«»©®*~=]*$/,'').replace(/^[\s\-–—·•|.,:;«»©®*_~=]+|[\s\-–—·•|,:;«»©®*_~=]+$/g,'').replace(SAL,'').trim();
 const LEGI=new RegExp('\\s'+LEGAL+'$','i');const key=n=>n.replace(LEGI,'').toLowerCase().replace(/[^a-zäöüß0-9 ]/g,' ').replace(/\s+/g,' ').trim();
 const lev=(a,b)=>{if(a===b)return 0;let p=[...Array(b.length+1).keys()];for(let x=1;x<=a.length;x++){const c=[x];for(let y=1;y<=b.length;y++)c[y]=Math.min(p[y]+1,c[y-1]+1,p[y-1]+(a[x-1]===b[y-1]?0:1));p=c}return p[b.length]};
 const lev1=(a,b)=>{if(a===b)return true;const mn=Math.min(a.length,b.length),mx=mn>=8?2:1;if(Math.abs(a.length-b.length)>mx||mn<3)return false;return lev(a,b)<=mx};
 /* gleicher Name? Entweder alle Wörter des kürzeren kommen (bis auf Lesefehler) im längeren vor, oder der ganze Name weicht nur um wenige Zeichen ab */
 const same=(a,b)=>{const A=a.split(' '),B=b.split(' ');const[sh,lo]=A.length<=B.length?[A,B]:[B,A];if(sh.length>0&&sh.some(t=>t.length>=4)&&sh.every(t=>lo.some(u=>lev1(t,u))))return true;const mn=Math.min(a.length,b.length);return mn>=8&&Math.abs(a.length-b.length)<=3&&lev(a,b)<=Math.floor(mn*.2)};
 /* sieht das wie ein Name aus – oder ist es Buchstabensalat von einer schlecht lesbaren Stelle? */
 const plaus=n=>{const L=n.replace(/[^A-Za-zÄÖÜäöüß]/g,'');if(L.length<3||/(.)\1\1/i.test(L))return false;return n.split(/\s+/).every(t=>{const l=t.replace(/[^A-Za-zÄÖÜäöüß]/g,'');if(l.length<9)return true;const u=new Set(l.toLowerCase()).size,vow=(l.match(/[aeiouäöüy]/gi)||[]).length/l.length;return u>=Math.min(6,l.length*.45)&&vow>=.12&&vow<=.8})};
 /* 1. ausdrücklich genannt: Kontoinhaber / Zahlungsempfänger (ein bloßes „Empfänger“ zählt nur direkt bei der IBAN, nie „Rechnungsempfänger“) */
 const ibRows=ib.filter(x=>x.k!=null&&!x.mine).map(x=>x.k);
 rows.some((r,k)=>{const m=r.text.match(/(?<![A-Za-zÄÖÜäöüß\-])(Kontoinhaber(?:in)?|Zahlungsempfänger(?:in)?|Begünstigte[r]?|Empfänger(?:in)?)\s*:?\s+([^\n]{3,70})/i);if(!m)return false;if(/^empf/i.test(m[1])&&!ibRows.some(q=>Math.abs(q-k)<=3))return false;
  const c=clean(m[2].split(/\s{3,}| IBAN| BIC| Bank/i)[0]);if(NAMECH.test(c)&&!/^(iban|bic|bank)/i.test(c)){pay=c;return true}return false});
 /* 2a. „auf das Konto der …“, „zugunsten …“, „lautend auf …“ direkt bei der IBAN */
 if(!pay&&pick){const m=pick.ctx.match(/(?:[Kk]onto\s+(?:der|des|von)|[Zz]ugunsten(?:\s+(?:der|des|von))?|[Ll]autend\s+auf)\s+([A-ZÄÖÜ][^:;\n]{2,60}?)(?=\s*(?:[:;]|,?\s*IBAN|\s+bei\s+der|\s{3,}|$))/);if(m&&NAMECH.test(m[1])&&!BANK.test(m[1])&&plaus(m[1])){pay=clean(m[1]);out.payeeNote='So steht der Kontoinhaber auf der Rechnung'}}
 /* 2. Forderung abgetreten (Factoring): Empfänger ist, an wen laut Text gezahlt werden muss */
 if(!pay&&pick&&(pick.prio===3||/(überweis|zahl(?:en|bar|ung)|zu\s+leisten|entricht)/i.test(pick.ctx))){const m=pick.ctx.match(new RegExp("(?<![A-Za-zÄÖÜäöüß])an\\s+(?:die|den|das)?\\s*([A-ZÄÖÜ][A-Za-zÄÖÜäöüß0-9&.+'\\- ]{1,60}?\\s"+LEGAL+")(?![A-Za-zÄÖÜäöü])"));if(m){pay=clean(m[1]);out.payeeNote=pick.prio===3?'Laut Rechnung ist an diese Firma zu zahlen (Forderung abgetreten)':'Laut Rechnung ist an diese Firma zu überweisen'}}
 /* 3. sonst: alle Namen sammeln und bewerten – Briefkopf, Absenderzeile, Fußzeile zählen; der Rechnungsempfänger (Kunde) und Banken nicht */
 if(!pay){const C=[],kunde=[];const meN=(typeof S==='object'&&S&&S.set&&S.set.me&&S.set.me.name||'').trim();if(meN)kunde.push(meN);
  const STOP=/^(firma|herrn?|frau|familie|eheleute|rechnung|mahnung|kopie|original|seite|datum|absender|an|kunde|kundin)$/i;
  const NURLEG=new RegExp('^'+LEGAL+'$');
  const add=(name,sc,why,cell)=>{name=normL(clean(name));if(name.length<3||name.length>70||!NAMECH.test(name)||!plaus(name)||STOP.test(name)||NURLEG.test(name))return;const cf=cell&&cell.conf!=null&&cell.conf>=0?cell.conf:null;if(cf!=null&&cf<35)return;if(cf!=null&&cf<65)sc=sc/2;
   const k=key(name);if(!k)return;let c=C.find(c=>same(c.k,k));if(!c){c={k,vars:{},sc:0,why:[]};C.push(c)}else if(k.length>c.k.length)c.k=k;const v=c.vars[name]||(c.vars[name]={n:0,conf:0,lh:0,at:[]});if(!cell||!v.at.includes(cell)){v.n++;if(cell)v.at.push(cell)}v.conf=Math.max(v.conf,cf==null?50:cf);v.lh=Math.max(v.lh,cell&&cell.lh||0);c.sc+=sc;c.why.push(why)};
  /* Anschriftfeld: kleine Absenderzeile (Name · Straße · PLZ Ort), darunter der Kunde bis zur Zeile „PLZ Ort“ */
  const PLZROW=/^\d{5}\s+[A-ZÄÖÜ]/,SEP=/\s*[·•|«»–—]\s*|\s-\s|,\s+|\s[.:]\s|(?<=\d)[.:]\s+(?=\d{5})/;
  /* Vorspann der Absenderzeile („Bei Unzustellbarkeit zurück an:“, „Abs.:“) und eine angehängte Straße gehören nicht zum Namen */
  const ohneVor=t=>String(t).replace(/^\s*(?:(?:bei|falls|wenn)\s+unzustellbar\w*|unzustellbare?\s+sendung\w*)[^:]{0,40}:\s*/i,'').replace(/^\s*(?:absender|abs\.?|r(?:ü|u)cksend\w*(?:\s+an)?|retouren?(?:\s+an)?|zur(?:ü|u)ck\s+an)\s*:\s*/i,'');
  const ohneStr=t=>String(t).replace(/[.:;]\s+[A-ZÄÖÜ][A-Za-zäöüß.\-]*(?:[ \-][A-Za-zäöüß.]+){0,3}\s+\d{1,4}\s?[a-zA-Z]?$/,'').replace(/\s+(?:(?:Am|An|Auf|Im|In|Zum|Zur)\s+(?:de[rnm]\s+)?)?[A-ZÄÖÜ][A-Za-zäöüß\-]*(?:stra(?:ß|ss)e|str\.|weg|allee|platz|gasse|ring|damm|ufer|halde|steige?|chaussee|graben|pfad)\s+\d{1,4}\s?[a-zA-Z]?$/,'');
  /* „Inh. Peter Lang · Heizung · Lüftung“ und reine Aufzählungen („Heizung · Lüftung · Sanitär“) sind Unterzeilen, kein Firmenname */
  const INHZ=/^\s*Inh(?:aber(?:in)?)?[.:\s]/i,liste=t=>{const z=String(t).split(SEP).map(x=>x.trim()).filter(Boolean);return z.length>=3&&z.every(x=>x.split(/\s+/).length<=2)};
  const lim=inp.lines?rows.filter(r=>rel(r.y)<.5).length:Math.min(rows.length,14);let kEnd=-1;
  for(let k=0;k<lim&&kEnd<0;k++){const r=rows[k],c0=r.cells[0];if(inp.lines&&relx(c0.x)>.45)continue;if(!/\b\d{5}\s+[A-ZÄÖÜ]/.test(c0.text)||c0.text.split(SEP).length<2)continue;
   let e=-1;for(let q=k+1;q<=k+7&&q<rows.length;q++){const cq=rows[q].cells[0];if((!inp.lines||relx(cq.x)<.45)&&PLZROW.test(cq.text)&&cq.text.length<40){e=q;break}}if(e<0)continue;adrY=r.y;
   {const a0=ohneStr(ohneVor(c0.text).split(SEP)[0]);if(!/^(gesch(ä|a)ftsstelle|postanschrift|r(ü|u)cksend|absender|abs\.?|kundenservice|zentrale|verwaltung|buchhaltung|postfach)/i.test(a0.trim()))add(a0,5,'abs',c0)}for(let q=k+1;q<e;q++){const t=rows[q].cells[0].text;if(!/\d/.test(t)||new RegExp(LEGAL).test(t))kunde.push(clean(t))}kEnd=e}
  if(kEnd<0)for(let k=0;k<lim;k++){const c0=rows[k].cells[0];if(/^(herrn?|frau|firma|familie|eheleute)(\s|$)/i.test(c0.text)&&(!inp.lines||relx(c0.x)<.45)){adrY=rows[k].y;for(let q=k;q<=k+5&&q<rows.length;q++){const t=rows[q].cells[0].text;if(PLZROW.test(t))break;if(!/\d/.test(t)||new RegExp(LEGAL).test(t))kunde.push(clean(t))}break}}
  /* Briefkopf = alles über dem Anschriftfeld (ohne Anschriftfeld: das obere Sechstel); Fußzeile = das untere Achtel */
  const inKopf=q=>!!inp.lines&&(adrY!=null?q.y<adrY-(q.lh||10)*.3&&rel(q.y)<.45:rel(q.y)<.16),inFuss=q=>!!inp.lines&&rel(q.y)>.87;
  /* Firmennamen mit Rechtsform, überall im Text */
  rows.forEach(r=>r.cells.forEach(q=>{let m;FIRM.lastIndex=0;while(m=FIRM.exec(q.text)){let n=m[1];const pre=q.text.slice(0,m.index)+n;const cut=n.match(CUTW);const kc=KCTX.test(q.text.slice(Math.max(0,m.index-28),m.index)+' '+(cut?cut[0]:''));if(cut)n=n.slice(cut[0].length);
    n=clean(n);if(n.split(' ').length<2||BANK.test(n))continue;if(kc){kunde.push(n);continue}add(n,1+(inKopf(q)?2:0)+(inFuss(q)?2:0),'firma',q)}}));
  if(inp.lines){/* Briefkopf: größte Schrift über dem Anschriftfeld */
   const top=rows.flatMap(r=>r.cells).filter(q=>inKopf(q)&&NAMECH.test(q.text)&&!INHZ.test(q.text)&&!/(rechnung|invoice|mahnung|seite|datum|kunden|telefon|www\.|@|\d{5})/i.test(q.text)&&q.text.length<60).filter(q=>plaus(q.text)&&!(q.conf!=null&&q.conf>=0&&q.conf<35)).sort((a,b)=>b.lh-a.lh)[0];if(top){/* steht die Rechtsform in der Zeile direkt darunter („Blume“ / „GmbH & Co. KG“, „Keller & Partner“ / „Steuerberater PartG mbB“), gehört sie zum Namen */
    const unter=rows.flatMap(r=>r.cells).find(q=>q!==top&&q.y>top.y&&q.y-(top.y+top.h)<top.lh*1.6&&q.x0<top.x0+top.lw&&top.x0<q.x0+q.lw&&(NURLEG.test(clean(q.text))||LEGEND.test(' '+clean(q.text))&&clean(q.text).split(' ').length<=4));
    /* deutlich größte Schrift im Briefkopf – oder, wenn alles gleich groß ist, die oberste Zeile */
    const gross=top.lh>medH*1.2,erst=rows.flatMap(r=>r.cells).filter(q=>inKopf(q)&&NAMECH.test(q.text)&&plaus(q.text)&&!INHZ.test(q.text)&&!liste(q.text)&&!/(rechnung|invoice|mahnung|seite|datum|kunden|telefon|tel\.|www\.|@|\d{5})/i.test(q.text)&&q.text.length<60).sort((a,b)=>a.y-b.y)[0];
    if(gross)add(unter&&!LEGEND.test(' '+clean(top.text))?top.text+' '+clean(unter.text):top.text,3,'kopf',top);else if(erst)add(erst.text,2,'kopf-oben',erst)}
   /* Einzelunternehmen: „Inh. Vorname Nachname“ ist der Kontoinhaber, falls sonst nichts Besseres da ist */
   rows.forEach(r=>r.cells.forEach(q=>{const m=q.text.match(/(?<![A-Za-zÄÖÜäöü])Inh(?:aber(?:in)?)?\.?:?\s+((?:Dr\.\s+)?[A-ZÄÖÜ][a-zäöüß]+(?:\s+[A-ZÄÖÜ][a-zäöüß\-]+){1,2})/);if(m)add(m[1],1.5,'inhaber',q)}));
   /* Fußzeile: erster Eintrag links unten */
   const ft=rows.filter(r=>rel(r.y)>.87)[0];if(ft){const t=ft.cells[0].text.split(SEP)[0];if(!/\d/.test(t)&&!BANK.test(t)&&!/(geschäftsf|vorstand|amtsgericht|steuer|iban|www|@|seite|(?<![a-zäöü])(?:sitz|hrb|ust|bic|tel|fax)(?![a-zäöü]))/i.test(t)){const kt=key(clean(t));/* die Fußzeile bestätigt nur einen Namen, der schon anderswo steht */add(t,kt&&C.some(c=>same(c.k,kt))?2:.5,'fuss',ft.cells[0])}}}
  const kk=kunde.filter(Boolean).map(key).filter(Boolean);C.forEach(c=>{if(kk.some(k=>same(c.k,k)))c.sc-=8;c.sc+=Math.min(2,Object.values(c.vars).reduce((a,b)=>a+b.n,0)-1)});
  const best=C.filter(c=>c.sc>=1).sort((a,b)=>b.sc-a.sc)[0];
  if(best){const hasL=v=>LEGEND.test(v)?1:0,mix=v=>v!==v.toUpperCase()?1:0;const V=best.vars;/* Schreibweise: mit Rechtsform, dann die am sichersten gelesene (häufig, hohe Sicherheit, große Schrift) */
   const lf=v=>((v.match(LEGEND)||[''])[0]).trim().length,tk=v=>V[v].conf>=60?key(v).split(' ').length:0;/* vollständigste Rechtsform, dann der vollständigste Name, dann die sicherste Lesung */
   pay=Object.keys(V).sort((a,b)=>lf(b)-lf(a)||tk(b)-tk(a)||V[b].n-V[a].n||V[b].conf-V[a].conf||V[b].lh-V[a].lh||mix(b)-mix(a)||a.length-b.length)[0]}}
 /* nichts erfinden: ohne IBAN, Betrag oder Rechnungs-Wort gibt es keinen Empfänger */
 if(pay&&!out.iban&&!out.amount&&!/(rechnung|invoice|mahnung|zahlungserinnerung|quittung|beitrag|gebühr|bescheid)/i.test(txt))pay='';
 out.payee=(pay||'').slice(0,70);
 /* Fundstelle des Namens: der Ausschnitt wird im Prüf-Fenster gezeigt (am besten lesbar ist die größte Schrift) */
 if(out.payee&&inp.lines){let bq=null,bi=-1;rows.forEach(r=>r.cells.forEach(q=>{const i=q.text.indexOf(out.payee);if(i>=0&&(!bq||q.lh>bq.lh)){bq=q;bi=i}}));if(bq){const L=Math.max(1,bq.text.length);out.src.payee=[{x:bq.x+bq.w*Math.max(0,bi-1)/L,y:bq.y,w:Math.max(bq.h,bq.w*Math.min(L,out.payee.length+2)/L),h:bq.h}]}}
 /* --- Steuer --- */
 /* Nur bei Rechnungen von Betrieben raten. Bescheide vom Amt sind nie § 35a. Ganze Wortanfänge: „Denkmalerhaltung“ ist kein Maler, „elektronisch“ kein Elektriker. */
 const amtlich=/(bescheid|behörde|verwaltungsamt|finanzamt|zollamt|landratsamt|rechtsbehelfsbelehrung|bundesamt|landesamt)/i.test(txt);
 if(!amtlich){if(/\b(handwerk|elektro(?!nisch)|sanitär|heizung|maler|montage|reparatur|schornstein|dachdecker|installation|fliesen|tischler|schreiner)|(elektro|heizungs|sanitär|bad|dach|rohr)(installation|montage|reparatur)/i.test(txt))out.taxType='handwerker';
  else if(/\b(reinigung|gartenpflege|hausmeister|winterdienst|treppenhaus)|(gebäude|fenster|glas|unterhalts)reinigung/i.test(txt))out.taxType='haushalt'}
 let labor=0;const LAB=/(lohn|arbeits(?:kosten|lohn|zeit|stunde|leistung)|montage|fahrt|anfahrt)/i;const expl=rows.find(r=>LAB.test(r.text)&&/(enthalten|anteil|§\s?35\s?a|davon)/i.test(r.text)&&invAmounts(r.text).length);
 if(expl)labor=invAmounts(expl.text)[0].v;else rows.forEach(r=>{if(LAB.test(r.text)){const a=invAmounts(r.text);if(a.length)labor+=a[a.length-1].v}});if(labor)out.labor=Math.round(labor*100)/100;
 /* Ist das überhaupt eine Rechnung? Ohne IBAN, Rechnungs-Wort oder Zahl-Hinweis wird nichts ausgefüllt – auch kein Betrag aus einer Preisliste. */
 {/* Kassenbon: Bon-Nummer, Kasse, Kartenzahlung, Rückgeld */
  const BON=/(bon-?\s?nr|kassenbon|(?<![a-zäöüß])kasse\s*:?\s*\d|ec-?\s?cash|girocard|rückgeld|(?<![a-zäöüß])geg(?:eben|\.)\s|für\s+ihren\s+einkauf)/i;
  /* Kontoauszug, Depot- oder Gehaltsabrechnung: Die IBAN darauf ist die eigene, die Beträge sind Buchungen. Das ist keine Rechnung – es wird nichts ausgefüllt. */
  const AUSZ=/(kontoauszug|depotauszug|finanzstatus|umsatzübersicht|gehaltsabrechnung|entgeltabrechnung|lohnabrechnung|verdienstabrechnung|bezügemitteilung|lohnsteuerbescheinigung)/i,AUSZ2=txt.match(/(kontostand|buchungstag|valuta|(?<![a-zäöüß])saldo|(?<![a-zäöüß])umsätze|auszahlungsbetrag|steuerbrutto|sozialversicherung)/gi)||[];
  const RECHW=/(?<![a-zäöüß])(?:rechnung(?!sabschlu)|invoice|mahnung|zahlungserinnerung|liquidation|kostennote)/i;
  if((AUSZ.test(txt)||new Set(AUSZ2.map(v=>v.toLowerCase())).size>=2)&&!RECHW.test(txt)){out.keinBeleg=true;out.keinGrund='auszug';delete out.src.payee;out.iban='';out.alts.iban=[];delete out.src.iban;delete out.ibanTry;delete out.ibanRaw;delete out.ibanNote;out.lastschrift=false;out.bezahlt=false;out.guthaben=false}
  const b=out.keinBeleg?0:(out.iban?2:0)+(/(rechnung|invoice|mahnung|zahlungserinnerung|quittung|liquidation|gutschrift|abrechnung|bescheid|kassenbon|kostennote)/i.test(txt)?2:0)+(BON.test(txt)?2:0)+(/(zu\s+zahlen|zahlbar|überweis|zahlungsziel|fällig|lastschrift|abgebucht|dankend\s+erhalten|total\s+due|amount\s+due|please\s+pay|beitrag)/i.test(txt)?1:0)+(/(gesamt|summe|endbetrag|total|brutto|netto)/i.test(txt)?1:0)+(/(mwst|mehrwertsteuer|umsatzsteuer|\bust\b|\bvat\b)/i.test(txt)?1:0);
  if(b<2){out.keinBeleg=true;delete out.src.payee;out.payee='';out.amount=0;out.alts.amount=[];delete out.src.amount;delete out.due;delete out.src.due;delete out.ref;delete out.amountNote;delete out.dueNote;delete out.labor;delete out.taxType;delete out.payeeNote;out.mahnung=false}}
 return out}
const parseInvoiceText=txt=>parseInvoice({text:String(txt||'')});
function parseEPC(txt){const L=txt.split(/\r?\n/);if(L[0]!=='BCD')return null;return{bic:L[4]||'',payee:L[5]||'',iban:(L[6]||'').replace(/\s/g,''),amount:L[7]?+L[7].replace(/^EUR/,''):'',ref:L[10]||L[9]||''}}
function parseBezahlCode(txt){if(!/^bank:\/\//i.test(txt))return null;try{const u=new URL(txt.replace(/^bank:\/\//i,'https://x/'));const g=k=>u.searchParams.get(k)||'';return{payee:g('name'),iban:g('iban')||g('account'),bic:g('bic')||g('bnc'),amount:g('amount')?toNum(g('amount')):'',ref:g('reason')}}catch(e){return null}}
function epcPayload(d){const amt=(+d.amount||0).toFixed(2);return['BCD','002','1','SCT',(d.bic||'').toUpperCase(),(d.payee||'').slice(0,70),(d.iban||'').replace(/\s/g,'').toUpperCase(),+amt>0?'EUR'+amt:'','','',(d.ref||'').slice(0,140)].join('\n')}
function qrSvg(text){if(typeof qrcode!=='function')return null;try{qrcode.stringToBytes=x=>Array.from(new TextEncoder().encode(x));const q=qrcode(0,'M');q.addData(text,'Byte');q.make();return q.createSvgTag({cellSize:6,margin:4,scalable:true})}catch(e){return null}}

/* ---------- Steuer ---------- */
const TAXT={none:'Nicht steuerrelevant',handwerker:'Handwerkerleistung (§ 35a)',haushalt:'Haushaltsnahe Dienstleistung (§ 35a)',werbung:'Werbungskosten / Beruf',sonstig:'Sonstiges für die Steuer'};
function rates(y){const d={hw:{p:20,max:1200},hh:{p:20,max:4000}};return S.tax[y]?{hw:{...d.hw,...S.tax[y].hw},hh:{...d.hh,...S.tax[y].hh}}:d}
function taxYear(y){const all=S.docs.filter(d=>d.year==y),docs=all.filter(d=>!isRentedDoc(d));const vm=objs().filter(isRented).map(o=>{const ds=all.filter(d=>d.objId===o.id);return{o,ds,sum:ds.reduce((a,d)=>a+(+d.amount||0),0),rent:Object.keys(o.payments||{}).filter(m=>m.startsWith(y+'-')).length*(+o.miete||0)}}).filter(x=>x.ds.length||x.rent);const hw=docs.filter(d=>d.taxType==='handwerker').reduce((a,d)=>a+(+d.labor||0),0);const hh=docs.filter(d=>d.taxType==='haushalt').reduce((a,d)=>a+(+d.labor||0),0);const wk=docs.filter(d=>d.taxType==='werbung').reduce((a,d)=>a+(+d.amount||0),0);const R=rates(y);
 return{hw,hh,wk,hwBack:Math.min(hw*R.hw.p/100,R.hw.max),hhBack:Math.min(hh*R.hh.p/100,R.hh.max),R,vm,count:docs.filter(d=>d.taxType&&d.taxType!=='none').length+vm.reduce((a,x)=>a+x.ds.length,0)}}
