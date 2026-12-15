/* Kleinkram · Foto-Scanner, Texterkennung, Spar-Topf, Sicherung */
"use strict";
/* ---------- Scanner ---------- */
function loadImg(file){return new Promise((res,rej)=>{const u=URL.createObjectURL(file);const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=u})}
const loadImgSrc=src=>new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=src});
/* Dokumentfoto vorbereiten. In der App: Blatt im Foto finden und gerade ziehen (OpenCV) – außer das Bild kommt schon fertig aus dem Dokumentenscanner. */
async function prepDoc(file,opt){let im=await loadImg(file);if(file._scan||S.set.aufbereiten===false||typeof docFind!=='function')return im;const src=im;let f=null;
 /* in der App zuerst mit OpenCV suchen, sonst (und im Browser) mit der eigenen Erkennung */
 if(CAP&&S.set.gerade!==false){try{const r=await CapP('Scan').begradigen({image:canvasOf(im,3000).toDataURL('image/jpeg',.92).split(',')[1]});if(r&&r.gefunden&&r.image){im=await loadImgSrc('data:image/jpeg;base64,'+r.image);f={quad:null,sure:true,nativ:true}}}catch(e){}}
 if(!f){try{f=docFind(im)}catch(e){return im}}
 if(!f.sure&&opt&&opt.ask){const r=await cropSheet(im,f.full?null:f.quad,'Das Blatt wurde nicht sicher erkannt. Zieh die vier Ecken auf die Ecken des Blatts.');if(r){im=r.im;f={quad:r.quad,sure:true}}}
 /* nicht sicher erkannt und nicht gefragt: nur aufbereiten (ohne Zuschnitt), wenn das ganze Bild nach Papier aussieht – sonst bleibt das Foto, wie es ist */
 if(!f.sure){if(!f.doc)return im;f={quad:null,sure:true}}
 try{const cv=docFlat(im,f.quad);const out=await loadImgSrc(cv.toDataURL('image/jpeg',.9));out._gerade=true;out._src=src;out._quad=f.nativ?null:f.quad;return out}catch(e){return im}}
/* mehrere Seiten untereinander zu einem Vorschaubild */
function stackImg(ims,w){if(ims.length===1)return canvasOf(ims[0],1800).toDataURL('image/jpeg',.8);const hs=ims.map(im=>Math.round(im.naturalHeight*w/im.naturalWidth));const c=document.createElement('canvas');c.width=w;c.height=hs.reduce((a,b)=>a+b,0);const x=c.getContext('2d');let y=0;ims.forEach((im,i)=>{x.drawImage(im,0,y,w,hs[i]);y+=hs[i]});return c.toDataURL('image/jpeg',.7)}
/* Überweisungs-Code (GiroCode / BezahlCode) im Bild – in der App mit Googles Code-Leser, sonst im Browser */
async function readPay(im){const tryAll=L=>{for(const q of L){const p=parseEPC(q)||parseBezahlCode(q);if(p)return p}return null};
 if(CAP){try{const r=await CapP('Scan').codes({image:canvasOf(im,2400).toDataURL('image/jpeg',.92).split(',')[1]});const p=tryAll(r.codes||[]);if(p)return p}catch(e){}}
 const q=await readQR(im);return q?tryAll([q]):null}
function canvasOf(im,max){const s=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*s);c.height=Math.round(im.naturalHeight*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c}
async function readQR(im){try{if('BarcodeDetector' in window){const bd=new BarcodeDetector({formats:['qr_code']});const r=await bd.detect(im);if(r&&r[0])return r[0].rawValue}}catch(e){}
 if(typeof jsQR==='function'){for(const m of[1600,1100,800]){const c=canvasOf(im,m);const d=c.getContext('2d').getImageData(0,0,c.width,c.height);const q=jsQR(d.data,c.width,c.height,{inversionAttempts:'attemptBoth'});if(q&&q.data)return q.data}}return null}
let TESS=null;
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
/* Bild für die Texterkennung im Browser: Graustufen; der Kontrast wird nur gespreizt, wenn wirklich Dunkles (Schrift) da ist.
   Ein leeres Blatt bleibt so leer – sonst würde aus Papierkorn „Text“. Von docFlat aufbereitete Bilder sind schon fertig. */
function prepCanvas(im){const c=canvasOf(im,2400),x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height),a=d.data;const g=new Uint8Array(a.length/4),hist=new Uint32Array(256);
 for(let i=0,j=0;i<a.length;i+=4,j++){const v=(a[i]*77+a[i+1]*150+a[i+2]*29)>>8;g[j]=v;hist[v]++}
 let lo=0,hi=255,acc=0;const n=g.length;for(;lo<255;lo++){acc+=hist[lo];if(acc>n*.005)break}acc=0;for(;hi>0;hi--){acc+=hist[hi];if(acc>n*.05)break}
 const stretch=!im._gerade&&hi-lo>70,k=stretch?255/(hi-lo):1,off=stretch?lo:0;
 for(let i=0,j=0;i<a.length;i+=4,j++){const v=Math.max(0,Math.min(255,(g[j]-off)*k));a[i]=a[i+1]=a[i+2]=v}x.putImageData(d,0,0);return c}
/* Ist auf dem (schon grauen) Bild überhaupt etwas Dunkles – Schrift, Linien? Verglichen wird jede Stelle mit ihrer Umgebung. */
function bildLeer(cv){const k=Math.min(1,900/Math.max(cv.width,cv.height)),w=Math.max(8,Math.round(cv.width*k)),h=Math.max(8,Math.round(cv.height*k));const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(cv,0,0,w,h);const d=x.getImageData(0,0,w,h).data;
 const B=30,gw=Math.ceil(w/B),gh=Math.ceil(h/B),sum=new Float64Array(gw*gh),cnt=new Uint32Array(gw*gh);for(let y=0;y<h;y++)for(let xx=0;xx<w;xx++){const i=((y/B)|0)*gw+((xx/B)|0);sum[i]+=d[(y*w+xx)*4];cnt[i]++}
 let dark=0;for(let y=0;y<h;y++)for(let xx=0;xx<w;xx++){const i=((y/B)|0)*gw+((xx/B)|0);if(d[(y*w+xx)*4]<sum[i]/cnt[i]-38)dark++}return dark<w*h*.00012}
const OCRMSG={'loading tesseract core':'Lade Texterkennung …','initializing tesseract':'Starte Texterkennung …','loading language traineddata':'Lade deutsches Wörterbuch …','initializing api':'Starte Texterkennung …','recognizing text':'Lese den Text …'};
let TESSPROG=null;
/* Eigene Texterkennung (Tesseract): liegt bei Kleinkram selbst unter lib/tess (Web-App und App) – nichts wird von fremden Servern geladen */
async function tessWorker(onProg){TESSPROG=onProg||null;const base=new URL('lib/tess/',location.href).href;if(!window.Tesseract)await loadScript(base+'tesseract.min.js');
 const logger=m=>TESSPROG&&TESSPROG(OCRMSG[m.status]||'Arbeite …',m.progress||0);
 if(!TESS)TESS=await Tesseract.createWorker('deu',1,{logger,workerPath:base+'worker.min.js',corePath:base,langPath:base,gzip:false/* das Wörterbuch liegt entpackt bei (deu.traineddata) – Android packt .gz-Dateien beim Bau von selbst aus */});
 return TESS}
/* Auf dem Handy: Texterkennung von Google (ML Kit) im Gerät, ohne Internet */
async function nativeOCR(cv){const r=await CapP('Texterkennung').erkennen({image:cv.toDataURL('image/jpeg',.92).split(',')[1]});return r}
/* Welche Texterkennung liest? In der App wählbar (Mehr → Allgemein): Googles (im Gerät eingebaut) oder Kleinkrams eigene (liegt bei der App).
   Beide laufen im Gerät, ohne Internet. Im Browser gibt es nur die eigene. OCRMIT erzwingt eine von beiden – nur fürs Vergleichen im Prüf-Fenster. */
let OCRMIT=null;
const ocrWahl=()=>!CAP?'eigen':(OCRMIT||(S.set.ocr==='eigen'?'eigen':'google'));
const ocrName=m=>m==='google'?'Googles Texterkennung':'Kleinkrams eigener Texterkennung';
/* die eigene darf in der App nicht endlos hängen: nach zwei Minuten wird sie beendet (dann liest die andere) */
const ocrFrist=(pr,ms)=>new Promise((res,rej)=>{const t=setTimeout(()=>{try{TESS&&TESS.terminate()}catch(e){}TESS=null;rej(new Error('Texterkennung hat zu lange gebraucht'))},ms);pr.then(v=>{clearTimeout(t);res(v)},e=>{clearTimeout(t);rej(e)})});
/* Texterkennung mit Lage jeder Zeile: {text, lines:[{text,x,y,w,h,pts,block,conf}], width, height, mit:'google'|'eigen'} */
async function ocrGoogle(im,onProg){onProg&&onProg('Lese den Text …',.5);const r=await nativeOCR(canvasOf(im,2600));const L=r.lines||[];const by={};L.forEach(l=>(by[l.block]=by[l.block]||[]).push(l.text));const tx=Object.keys(by).map(k=>by[k].join('\n')).join('\n');
 /* findet sie nichts, steht nichts Lesbares auf dem Foto */
 const da=!!tx.trim();return{text:da?tx:'',lines:da?L:[],width:r.width||0,height:r.height||0,leer:!da,mit:'google'}}
async function ocrEigen(im,onProg){
 const cv=prepCanvas(im);
 /* leeres Blatt (keine dunklen Stellen): gar nicht erst lesen – sonst sucht die Texterkennung minutenlang im Papierkorn und „findet“ Buchstabensalat */
 if(bildLeer(cv))return{text:'',lines:[],width:cv.width,height:cv.height,leer:true,mit:'eigen'};
 await tessWorker(onProg);
 const r=await TESS.recognize(cv);if(!S.ocrReady){S.ocrReady=true;save()}
 /* Zeilen an großen Lücken teilen (Spalten, Tabellen) – so kommen sie auch vom Handy-Leser */
 const L=[];((r.data&&r.data.lines)||[]).forEach((l,i)=>{if(!l.bbox||!l.text||!l.text.trim())return;const ws=(l.words||[]).filter(w=>w.bbox&&w.text&&w.text.trim());
  const mk=W=>{const x0=Math.min(...W.map(w=>w.bbox.x0)),y0=Math.min(...W.map(w=>w.bbox.y0)),x1=Math.max(...W.map(w=>w.bbox.x1)),y1=Math.max(...W.map(w=>w.bbox.y1));L.push({text:W.map(w=>w.text).join(' ').trim(),x:x0,y:y0,w:x1-x0,h:y1-y0,block:i,conf:Math.round(W.reduce((a,w)=>a+(w.confidence||0),0)/W.length)})};
  if(!ws.length){L.push({text:l.text.trim(),x:l.bbox.x0,y:l.bbox.y0,w:l.bbox.x1-l.bbox.x0,h:l.bbox.y1-l.bbox.y0,block:i,conf:Math.round(l.confidence||0)});return}
  let cur=[ws[0]];for(let k=1;k<ws.length;k++){const gap=ws[k].bbox.x0-ws[k-1].bbox.x1,hh=Math.max(ws[k].bbox.y1-ws[k].bbox.y0,ws[k-1].bbox.y1-ws[k-1].bbox.y0);if(gap>hh*2.2){mk(cur);cur=[ws[k]]}else cur.push(ws[k])}mk(cur)});
 return{text:(r.data&&r.data.text)||'',lines:L,width:cv.width,height:cv.height,mit:'eigen'}}
async function ocrFull(im,onProg){if(!CAP)return ocrEigen(im,onProg);
 const erst=ocrWahl(),lesen=m=>m==='google'?ocrGoogle(im,onProg):ocrFrist(ocrEigen(im,onProg),120000);
 /* fällt die gewählte aus, liest die andere – das Scannen geht nie ganz verloren */
 try{return await lesen(erst)}catch(e){const r=await lesen(erst==='google'?'eigen':'google');r.ersatz=true;return r}}
async function ocr(im,onProg){return(await ocrFull(im,onProg)).text}
/* mehrere Seiten zu einem Blatt zusammenlegen (Seite 2 unter Seite 1) */
function ocrJoin(pages){if(pages.length===1)return pages[0];const W=pages[0].width||1;let yo=0,bo=0;const lines=[],tx=[];pages.forEach(p=>{const k=W/(p.width||W);(p.lines||[]).forEach(l=>lines.push(Object.assign({},l,{x:l.x*k,y:l.y*k+yo,w:l.w*k,h:l.h*k,block:(l.block||0)+bo,pts:l.pts?l.pts.map((v,i)=>i%2?v*k+yo:v*k):undefined})));yo+=(p.height||0)*k;bo+=1000;tx.push(p.text)});return{text:tx.join('\n'),lines,width:W,height:yo}}
/* der letzte Scan: die aufbereiteten Seiten und das Vorschaubild dazu. Das Prüf-Fenster bietet „Zuschnitt ändern“ und „neu lesen“ nur an,
   wenn es genau dieses Bild zeigt – sonst würde es das Foto eines früheren Scans noch einmal lesen. */
let LASTSCAN=null;
/* Zweites Lesen: Stand auf dem Blatt eine IBAN, die sich nicht bestätigen ließ, wird nur diese Stelle stark vergrößert noch einmal gelesen.
   Übernommen wird ausschließlich eine IBAN mit stimmender Prüfziffer. */
async function ibanNachlesen(d,pages,ims){if(d.iban||!d.ibanTry||!d.ibanTry.length||!pages.length)return d;const W=pages[0].width||1;
 for(const t of d.ibanTry){try{let yo=0,pi=-1,k=1;for(let i=0;i<pages.length;i++){k=W/(pages[i].width||W);const hh=(pages[i].height||0)*k;if(t.y>=yo&&t.y<yo+hh){pi=i;break}yo+=hh}if(pi<0||!ims[pi])continue;
   const im=ims[pi],f=(im.naturalWidth||im.width)/(pages[pi].width||W),lh=Math.max(6,t.lh/k*f),mx=lh*1.2,my=lh*.7;
   const sx=Math.max(0,t.x/k*f-mx),sy=Math.max(0,(t.y-yo)/k*f-my),sw=Math.min((im.naturalWidth||im.width)-sx,t.w/k*f+2*mx),sh=Math.min((im.naturalHeight||im.height)-sy,t.h/k*f+2*my);if(sw<20||sh<8)continue;
   const z0=Math.max(1,Math.min(4,60/lh)),pad=40;/* erst passend vergrößert, dann – wenn das nicht reicht – noch einmal stark */
   for(const z of(z0<2.6?[z0,3.2]:[z0])){const c=document.createElement('canvas');c.width=Math.round(sw*z)+2*pad;c.height=Math.round(sh*z)+2*pad;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';x.drawImage(im,sx,sy,sw,sh,pad,pad,Math.round(sw*z),Math.round(sh*z));
   const r=await ocrFull(await loadImgSrc(c.toDataURL('image/png')));const hit=findIbansX(String(r.text||'').replace(/\n/g,' ')).concat(findIbansX((r.lines||[]).map(l=>l.text).join(' '))).find(q=>!q.amb);
   if(hit){d.iban=hit.iban;d.src.iban=[{x:t.x,y:t.y,w:t.w,h:t.h}];d.alts.iban=[hit.iban].concat((d.alts.iban||[]).filter(v=>v!==hit.iban));delete d.ibanRaw;d.ibanNote='Die IBAN war klein gedruckt und wurde beim zweiten, vergrößerten Lesen erkannt. Bitte kurz vergleichen';return d}}}catch(e){}}
 return d}
async function scanFile(file,ready){const files=(Array.isArray(file)?file:[file]).filter(Boolean);if(!ready)toast(files.length>1?`Bereite ${files.length} Seiten auf …`:'Bereite das Foto auf …');const ims=ready||[];
 if(!ready)for(const f of files){try{ims.push(await prepDoc(f,{ask:true}))}catch(e){}}if(!ims.length){toast('Das Bild ließ sich nicht öffnen.');return}
 const img=stackImg(ims,1400);LASTSCAN={ims,img};let data={},how='',qr=null;
 /* kommt das Foto aus dem Papier-Stapel (34), wandert die Marke mit – auch durch „neu lesen“ und „Zuschnitt ändern“ */
 const sid=(files[0]&&files[0]._stapel)||(ims[0]&&(ims[0]._stapel||(ims[0]._src&&ims[0]._src._stapel)))||null;if(sid)ims.forEach(i=>{i._stapel=sid;if(i._src)i._src._stapel=sid});const mark=x=>{if(sid&&x)x.stapelId=sid;return x};
 for(const im of ims){try{qr=await readPay(im)}catch(e){}if(qr)break}
 if(qr&&!CAP){data=qr;how='qr'}
 let gelesen=null;
 if(!how&&(CAP||navigator.onLine!==false||S.ocrReady)){let stop=false;
  sheet(`<h2>Lese die Rechnung …</h2><p class="muted" id="oM">Starte Texterkennung …</p><span class="bar" style="width:100%"><i id="oB" style="width:3%"></i></span><p class="small muted">${CAP||S.ocrReady?'Dauert ein paar Sekunden.':'Beim ersten Mal lädt Kleinkram seine Texterkennung nach (etwa 5 MB, von Kleinkram selbst, nicht von Dritten). Danach geht es auch offline. Das Foto bleibt auf deinem Gerät.'}</p><button class="btn ghost" id="oX">Überspringen und selbst eintippen</button>`,s=>s.querySelector('#oX').onclick=()=>{stop=true;closeSheet();invoiceSheet(mark(qr||data),img,qr?'qr':'')});
  try{const pages=[];for(let i=0;i<ims.length;i++){pages.push(await ocrFull(ims[i],(msg,pr)=>{const m=$('#oM'),b=$('#oB');if(m)m.textContent=ims.length>1?`Seite ${i+1} von ${ims.length}: ${msg}`:msg;if(b)b.style.width=Math.max(3,Math.round((i+pr)/ims.length*100))+'%'}));if(stop)return}
   gelesen={ocrMit:pages[0].mit,ocrErsatz:pages.some(q=>q.ersatz)};const alle=ocrJoin(pages);const d2=parseInvoice(alle);await ibanNachlesen(d2,pages,ims);
   /* Falscher Knopf erwischt? Dienstplan oder Brief vom Amt werden erkannt und im Prüf-Fenster angeboten – Kleinkram springt nicht ungefragt woandershin. */
   const tx=alle.text||'';const dat=typeof plDates==='function'?tx.split('\n').filter(l=>plDates(l).length).length:0;
   if(dat>=5&&!d2.iban&&ims.length===1)gelesen.planBild=ims[0];
   const bv=typeof bvErkennen==='function'?bvErkennen(tx):null;if(bv&&bv.amt&&!gelesen.planBild)gelesen.amtBrief={r:bv.r,text:tx,ocr:alle};
   if(qr){data=Object.assign({},d2,qr,{alts:{amount:[],iban:[]},src:{due:d2.src.due},amountSure:true});['payee','ref','bic'].forEach(k=>{if(!qr[k]&&d2[k])data[k]=d2[k]});how='qr'}
   else if(d2.iban||d2.amount||d2.payee){data=d2;how='ocr'}else if(d2.keinBeleg&&String(d2.raw||'').replace(/\s/g,'').length>30){data={raw:d2.raw,keinGrund:d2.keinGrund};how='keinbeleg'}else how='ocrfail'}catch(e){if(stop)return;if(qr){data=qr;how='qr'}else how='ocrerr'}
  closeSheet()}
 else if(qr){data=qr;how='qr'}
 if(gelesen)Object.assign(data,gelesen);
 invoiceSheet(mark(data),img,how==='ocrfail'||how==='ocrerr'||how==='keinbeleg'?'':how,undefined,how)}
function pasteSheet(){sheet(`<h2>Rechnungstext einfügen</h2><p class="small muted">Öffne das Foto in Google Lens oder der Galerie, wähle „Text kopieren“ und füg ihn hier ein. Kleinkram sucht IBAN, Betrag, Rechnungsnummer und Frist heraus.</p><textarea class="inp" id="pT" style="min-height:180px" placeholder="Text hier einfügen" autofocus></textarea><button class="btn pri block" id="pGo">Auslesen</button>`,s=>s.querySelector('#pGo').onclick=()=>{const tx=val('pT');if(!tx){toast('Erst Text einfügen.');return}const d=parseInvoiceText(tx);closeSheet();invoiceSheet(d,null,'paste')})}
function invoiceSheet(d,img,how,existing,why){const doc=existing||{};
 /* nur in der App: mit der anderen Texterkennung noch einmal lesen (zum Vergleichen) */
 const scan=!existing&&img&&LASTSCAN&&LASTSCAN.img===img&&LASTSCAN.ims.length?LASTSCAN:null;
 const ocrAnd=CAP&&scan&&(d.ocrMit||why==='ocrfail'||why==='ocrerr')?((d.ocrMit||ocrWahl())==='google'?'eigen':'google'):'';const ocrBtn=ocrAnd?`<button class="btn sm" id="iOcr">Mit ${ocrName(ocrAnd)} neu lesen</button>`:'';
const v=(k,dd)=>esc(d[k]??doc[k]??dd??'');const y=new Date().getFullYear();
 /* „nichts ausgefüllt“ heißt auch keine vorgeschlagene Frist und keine Mahngebühr */
 const leer=!existing&&(why==='keinbeleg'||!!d.planBild||(!!d.amtBrief&&!d.iban&&!d.amount));
 const alts=!existing&&d.alts||{amount:[],iban:[]};if(!existing&&(d.bezahlt||d.lastschrift||d.guthaben)&&d.paid===undefined)d.paid=true;
 const mahn=(d.mahnung&&!existing?'<span class="chip crit">Das ist eine Mahnung. Schnell zahlen.</span>':'')+(!existing&&d.lastschrift?'<span class="chip warn">Wird laut Rechnung abgebucht – nicht doppelt überweisen. „Schon bezahlt“ ist angehakt.</span>':!existing&&d.guthaben?'<span class="chip ok">Das ist ein Guthaben – es ist nichts zu überweisen.</span>':!existing&&d.bezahlt?'<span class="chip ok">Laut Rechnung schon bezahlt. „Schon bezahlt“ ist angehakt.</span>':'');
 const srcBox=k=>!existing&&img&&d.src&&d.src[k]&&d.src[k].length&&d.W?`<div class="src-wrap"><span class="small muted">So steht es auf dem Foto:</span><canvas class="src-crop" data-src="${k}" aria-label="Ausschnitt aus dem Foto"></canvas></div>`:'';
 const amAlt=alts.amount.filter(v=>v!==d.amount).slice(0,5);const ibAlt=alts.iban.filter(v=>v!==d.iban).slice(0,3);
 const info=mahn+(how==='qr'?'<span class="chip ok">GiroCode auf der Rechnung erkannt</span>':how==='ocr'?'<span class="chip stamp">Text erkannt. Bitte jede Zahl prüfen.</span>':how==='text'||how==='paste'?'<span class="chip stamp">Aus dem Text gelesen. Bitte prüfen.</span>':existing?'':'<span class="chip warn">Kein Code gefunden</span>');
 const umleit=existing?'':d.planBild?`<div class="giro-save"><p class="small"><b>Das sieht aus wie ein Dienst- oder Schichtplan</b>, nicht wie eine Rechnung. Kleinkram kann deine Zeilen heraussuchen und als Termine eintragen.</p><button class="btn sm pri" id="iPlan">Als Plan übernehmen</button></div>`:d.amtBrief?`<div class="giro-save"><p class="small"><b>Das ist ein Brief vom Amt</b> (${esc(d.amtBrief.r.art||'Bescheid')}). Kleinkram kann ihn in einfachen Worten erklären: worum es geht, was zu tun ist und bis wann.</p><button class="btn sm pri" id="iBv">Brief verstehen</button></div>`:'';
 sheet(`<h2>${existing?'Rechnung':'Rechnung prüfen'}</h2>${info}${umleit}
 ${why==='keinbeleg'&&!existing?`<div class="giro-save"><p class="small">${d.keinGrund==='auszug'?'<b>Das ist ein Kontoauszug oder eine Gehaltsabrechnung, keine Rechnung.</b> Die IBAN darauf ist deine eigene. Kleinkram hat deshalb nichts ausgefüllt.':'<b>Das sieht nicht nach einer Rechnung aus.</b> Auf dem Foto steht Text, aber keine IBAN, kein Rechnungsbetrag und kein Zahl-Hinweis. Kleinkram hat deshalb nichts ausgefüllt, statt etwas zu raten.'}</p>${img?'<button class="btn sm" id="iAsDoc">Als Dokument ablegen</button>':''}</div>`:''}
 ${!how&&!existing&&why!=='keinbeleg'?`<p class="small muted">${why==='ocrerr'?(CAP?'Die Texterkennung ging gerade nicht.':'Die Texterkennung konnte nicht geladen werden. Im Browser braucht sie beim ersten Mal Internet.'):why==='ocrfail'?'Auf dem Foto war kaum Text zu erkennen. Tipp: gerade von oben, gutes Licht, ganze Seite.':'Kein Code gefunden.'} Trag die Daten ein oder <button class="btn sm" data-act="pasteInv">Text einfügen</button>. Das Foto wird trotzdem abgelegt.</p>${d.raw?'':ocrBtn}`:''}
 ${img?`<img class="preview-img" src="${img}" alt="Foto der Rechnung">`:''}${scan&&scan.ims.length===1&&typeof cropSheet==='function'?'<button class="btn sm ghost" id="iCrop">✂️ Zuschnitt ändern und neu lesen</button>':''}
 <label class="f">Empfänger<input class="inp" id="iP" value="${v('payee')}"></label>${srcBox('payee')}
 ${!existing&&d.payeeNote?`<p class="small muted">${esc(d.payeeNote)}.</p>`:''}
 <label class="f">IBAN <span id="iOk"></span><input class="inp mono" id="iI" value="${esc(fmtIban(d.iban||(!existing&&d.ibanRaw)||doc.iban||''))}" autocapitalize="characters" spellcheck="false"></label>${srcBox('iban')}
 ${!existing&&d.ibanNote?`<p class="small ${d.iban?'muted':'warn-t'}">${esc(d.ibanNote)}.</p>`:''}
 ${ibAlt.length?`<div class="alt-row"><span class="small muted">Weitere IBAN auf der Rechnung:</span>${ibAlt.map(v=>`<button type="button" class="chip-btn mono" data-ib="${v}">${fmtIban(v)}</button>`).join('')}</div>`:''}
 <div class="grid2"><label class="f">Betrag (€) ${how==='ocr'&&d.amount&&!d.amountSure?'<span class="chip warn">bitte prüfen</span>':''}<input class="inp mono" type="number" step="0.01" inputmode="decimal" id="iA" value="${v('amount')}"></label><label class="f">BIC (optional)<input class="inp mono" id="iB" value="${v('bic')}" autocapitalize="characters"></label></div>${srcBox('amount')}
 ${d.amountNote&&!existing?`<p class="small muted">${esc(d.amountNote)}.</p>`:''}${amAlt.length?`<div class="alt-row"><span class="small muted">Andere Beträge auf der Rechnung:</span>${amAlt.map(v=>`<button type="button" class="chip-btn mono" data-am="${v}">${eur(v)}</button>`).join('')}</div>`:''}
 <label class="f">Verwendungszweck<input class="inp" id="iR" value="${v('ref')}"></label>
 <div class="grid2"><label class="f">Zahlen bis<input class="inp" type="date" id="iD" value="${v('due',leer?'':addDays(today(),14))}"></label><label class="f">Mahngebühr, falls zu spät (€)<input class="inp" type="number" inputmode="decimal" id="iF" value="${v('fee',leer?'':5)}"></label></div>${srcBox('due')}${!existing&&how==='ocr'&&!d.due?'<p class="small muted">Keine Frist gefunden – vorgeschlagen sind 14 Tage ab heute.</p>':!existing&&d.dueNote?`<p class="small muted">Frist: ${esc(d.dueNote)}.</p>`:''}
 <label class="f">Steuer<select class="inp" id="iX">${Object.entries(TAXT).map(([k,l])=>`<option value="${k}" ${(d.taxType??doc.taxType??'none')===k?'selected':''}>${l}</option>`).join('')}</select></label>
 <div class="grid2"><label class="f">Davon Arbeitskosten (€)<input class="inp mono" type="number" step="0.01" inputmode="decimal" id="iL" value="${v('labor')}" placeholder="Lohn + Fahrt"></label><label class="f">Jahresordner<input class="inp mono" type="number" id="iY" value="${v('year',y)}"></label></div>
 ${objs().length?`<label class="f">Gehört zu<select class="inp" id="iO"><option value="">–</option>${objs().map(o=>`<option value="${o.id}" ${(d.objId??doc.objId)===o.id?'selected':''}>${esc(o.name)}${isRented(o)?' (vermietet)':''}</option>`).join('')}</select></label>`:''}
 <label class="switch"><span>Schon bezahlt</span><input type="checkbox" id="iPaid" ${(d.paid??doc.paid)?'checked':''}></label>
 <div class="row"><button class="btn grow" id="iQR">GiroCode zeigen</button><button class="btn pri grow" id="iS">${existing?'Speichern':'Ablegen'}</button></div>
 ${existing&&typeof bvKnopf==='function'?bvKnopf(existing,true):''}
 ${existing?`<button class="btn ghost danger" id="iDel">Löschen</button>`:''}
 ${d.raw?`<details><summary>Erkannter Text</summary><textarea class="inp mono" id="iRaw" readonly style="min-height:160px;font-size:.75rem">${esc(d.raw)}</textarea><button class="btn sm" id="iRawC">Text kopieren</button>${CAP&&d.ocrMit?`<p class="small muted">Gelesen mit ${ocrName(d.ocrMit)}${d.ocrErsatz?' – die gewählte ging gerade nicht':''}.</p>`:''}${ocrBtn}</details>`:''}
 <p class="small muted">Kleinkram überweist nie selbst. Du prüfst und schickst in deiner Banking-App ab.</p>`,s=>{const rc=s.querySelector('#iRawC');rc&&(rc.onclick=()=>copy(d.raw,s.querySelector('#iRaw')));
 s.querySelectorAll('[data-am]').forEach(b=>b.onclick=()=>{s.querySelector('#iA').value=b.dataset.am;d.amount=+b.dataset.am;d.amountSure=true;toast('Betrag übernommen')});
 s.querySelectorAll('[data-ib]').forEach(b=>b.onclick=()=>{const i=s.querySelector('#iI');i.value=fmtIban(b.dataset.ib);i.oninput&&i.oninput()});
 /* Fundstellen: der Ausschnitt des Fotos, aus dem der Wert gelesen wurde – zum schnellen Vergleichen */
 const crops=s.querySelectorAll('.src-crop');if(crops.length)loadImgSrc(img).then(im=>{const k=im.naturalWidth/d.W,dpr=Math.min(2,window.devicePixelRatio||1);crops.forEach(c=>{const P=(d.src[c.dataset.src]||[]).map(b=>{const py=b.h*.25,px=b.h*.5;const sx=Math.max(0,(b.x-px)*k),sy=Math.max(0,(b.y-py)*k);return{sx,sy,sw:Math.min(im.naturalWidth-sx,(b.w+2*px)*k),sh:Math.min(im.naturalHeight-sy,(b.h+2*py)*k),lh:b.h*k}}).filter(q=>q.sw>6&&q.sh>4);if(!P.length){c.remove();return}
   /* Schrift auf gut lesbare Höhe bringen, Stücke nebeneinander */const z=18*dpr/Math.max(4,P[P.length-1].lh),gap=10*dpr;const H=Math.round(Math.max(...P.map(q=>q.sh))*z),W=Math.round(P.reduce((a,q)=>a+q.sw*z,0)+gap*(P.length-1));c.width=W;c.height=H;c.style.width=Math.round(W/dpr)+'px';const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);let ox=0;P.forEach((q,i)=>{x.drawImage(im,q.sx,q.sy,q.sw,q.sh,ox,Math.round((H-q.sh*z)/2),q.sw*z,q.sh*z);ox+=q.sw*z;if(i<P.length-1){x.fillStyle='#c9ccd6';x.fillRect(ox+gap/2-dpr/2,4*dpr,dpr,H-8*dpr);ox+=gap}})})}).catch(()=>crops.forEach(c=>c.remove()));
 const ib=s.querySelector('#iI'),ok=s.querySelector('#iOk');const chk=()=>{const x=ib.value.replace(/\s/g,'');ok.innerHTML=!x?'':ibanOK(x)?'<span class="chip ok">gültig</span>':'<span class="chip crit">Prüfziffer passt nicht</span>'};ib.oninput=chk;chk();
 const form=()=>({payee:val('iP'),iban:val('iI').replace(/\s/g,'').toUpperCase(),bic:val('iB').toUpperCase(),amount:+val('iA')||0,ref:val('iR'),due:val('iD'),fee:+val('iF')||0,taxType:val('iX'),labor:+val('iL')||0,year:+val('iY')||y,paid:s.querySelector('#iPaid').checked,objId:val('iO')||null});
 s.querySelector('#iQR').onclick=()=>{const f=form();if(!ibanOK(f.iban)){toast('Erst eine gültige IBAN eintragen.');return}giroSheet(f,()=>invoiceSheet(Object.assign({},d,f),img,how,existing),{neu:!existing,img:!!img,save:tax=>store(Object.assign({},f,tax?{taxType:tax}:{}))})};
 /* legt die Rechnung ab (auch vom GiroCode aus) – das Foto wird zuerst gesichert und nachgeprüft */
 const store=async f=>{if(!f.payee&&!f.amount){toast('Mindestens Empfänger oder Betrag, bitte.');return false}
  if(f.iban&&!ibanOK(f.iban)){toast('Die IBAN stimmt nicht (Prüfziffer). Bitte korrigieren – oder das Feld leeren.');const i=$('#iI');i&&i.focus();return false}
  const isNew=!existing;const o=existing?S.docs.find(x=>x.id===existing.id):{id:uid(),kind:'rechnung',date:today()};
  if(isNew&&img){if(!(await IDB.putOk(o.id,img))){toast('Das Foto ließ sich nicht speichern – ist der Speicher voll? Nichts wurde abgelegt.');return false}o.hasImg=true}
  Object.assign(o,f,{title:f.payee||'Rechnung'});if(d.raw)o.raw=d.raw;if(d.galId)o.galId=d.galId;if(d.brief&&!o.brief)o.brief=Object.assign({},d.brief);if(f.paid&&!o.paidDate)o.paidDate=today();
  if(isNew)S.docs.push(o);
  let task=S.tasks.find(x=>x.docId===o.id);
  if(!f.paid){if(!task){task={id:uid(),title:`${d.mahnung?'Mahnung: ':''}${f.payee||'Rechnung'} bezahlen`,cat:'verwaltung',due:f.due||null,created:today(),postponed:0,started:false,done:null,steps:[{t:'Banking-App öffnen',done:false},{t:'GiroCode scannen oder IBAN kopieren',done:false},{t:'Prüfen und selbst absenden',done:false}],cost:f.fee?{eur:f.fee,note:'Mahngebühr'}:null,bundle:'',buddy:null,docId:o.id};S.tasks.push(task)}else{task.due=f.due||task.due;task.cost=f.fee?{eur:f.fee,note:'Mahngebühr'}:null}}
  else if(task&&!task.done){task.done=today()}
  save();sheetClose=null;closeSheet();if(isNew){pts(f.taxType!=='none'?10:5,f.taxType!=='none'?'Beleg für die Steuer abgelegt':'Rechnung abgelegt');UI.year=f.year}else toast('Gespeichert');render();
  if(isNew&&typeof nachAblage==='function')nachAblage('rechnung',o,d.stapelId);   /* Stapel-Blatt abhaken, Vorschläge (34) */
  return true};
 s.querySelector('#iS').onclick=()=>store(form());
 const pb=s.querySelector('#iPlan');pb&&(pb.onclick=()=>{const o=d.planBild;sheetClose=null;closeSheet();canvasOf(o._src||o,2400).toBlob(b=>planScan(b),'image/jpeg',.9)});
 const bb=s.querySelector('#iBv');bb&&(bb.onclick=()=>{const a=d.amtBrief,zur=()=>invoiceSheet(Object.assign({},d,{amtBrief:null}),img,how,existing,why);sheetClose=null;closeSheet();bvAnbieten({r:a.r,text:a.text,img,ocr:a.ocr,stapelId:d.stapelId||null,sonst:zur,sonstArt:'rechnung'})});
 const ad=s.querySelector('#iAsDoc');ad&&(ad.onclick=()=>{sheetClose=null;closeSheet();newDocSheet({img,text:d.raw||'',stapelId:d.stapelId})});
 const ob=s.querySelector('#iOcr');ob&&(ob.onclick=async()=>{const ims=scan.ims;sheetClose=null;closeSheet();OCRMIT=ocrAnd;try{await scanFile(null,ims)}finally{OCRMIT=null}});
 const cb=s.querySelector('#iCrop');cb&&(cb.onclick=async()=>{const o=scan.ims[0];sheetClose=null;closeSheet();const r=await cropSheet(o._src||o,o._quad);if(!r){invoiceSheet(d,img,how,existing,why);return}
  toast('Bereite das Bild auf …');await new Promise(z=>setTimeout(z,30));const cv=docFlat(r.im,r.quad);const n=await loadImgSrc(cv.toDataURL('image/jpeg',.9));n._gerade=true;n._src=r.im;n._quad=r.quad;scanFile(null,[n])});
 /* Neue Rechnung mit X/Wischen/Zurück geschlossen: nicht stillschweigend wegwerfen */
 if(!existing&&(img||d.iban||d.amount)){let cur=form();s.addEventListener('input',()=>{cur=form()});s.addEventListener('change',()=>{cur=form()});
  sheetClose=()=>setTimeout(()=>confirmSheet('Rechnung nicht abgelegt',img?'Foto und Daten sind noch nicht gespeichert. Verwerfen?':'Die Daten sind noch nicht gespeichert. Verwerfen?','Verwerfen',()=>{},true,()=>invoiceSheet(Object.assign({},d,cur),img,how,existing,why)),0)}
 const del=s.querySelector('#iDel');del&&(del.onclick=()=>confirmSheet('Rechnung löschen?','Foto und Daten verschwinden von diesem Gerät.','Löschen',()=>{S.docs=S.docs.filter(x=>x.id!==existing.id);S.tasks=S.tasks.filter(x=>!(x.docId===existing.id&&!x.done));IDB.del(existing.id);save();render()},true))})}
function giroSheet(f,back,opt){const svg=qrSvg(epcPayload(f));opt=opt||{};const tx=f.taxType&&f.taxType!=='none';
 sheet(`<h2>GiroCode</h2><p class="small muted">In der Banking-App „Foto-Überweisung“ bzw. „Scan2Bank“ wählen und diesen Code scannen, zum Beispiel vom Handy deines Partners oder vom Laptop. Manche Apps lesen auch einen Screenshot aus der Galerie.</p>
 ${svg?`<div class="qr">${svg}</div>`:'<p class="chip warn">QR-Erzeugung gerade nicht verfügbar. Nutze die Kopier-Felder.</p>'}
 <div class="stack">${[['Empfänger',f.payee],['IBAN',fmtIban(f.iban)],['Betrag',(+f.amount).toFixed(2).replace('.',',')],['Verwendungszweck',f.ref]].filter(x=>x[1]).map(([l,x],i)=>`<div class="copyrow"><div class="grow"><p class="small muted">${l}</p><p class="mono">${esc(x)}</p></div><button class="btn sm" data-cp="${i}">Kopieren</button></div>`).join('')}</div>
 ${opt.save?`<div class="giro-save"><p class="small muted">${opt.neu?`Die Rechnung ist noch nicht abgelegt.${opt.img?' Das Foto kommt mit.':''}`:'Änderungen sind noch nicht gespeichert.'}</p>
  <button class="btn pri block" id="gS">${opt.neu?'Rechnung ablegen':'Speichern'}${tx?' · '+esc(TAXT[f.taxType].replace(/ \(.*/,'')):''}</button>
  ${tx?'':`<details class="giro-tax"><summary>Auch für die Steuer ablegen</summary><div class="stack">${Object.entries(TAXT).filter(([k])=>k!=='none').map(([k,l])=>`<button class="btn block" data-tax="${k}">${esc(l)}</button>`).join('')}</div></details>`}</div>`:''}
 <button class="btn block ghost" id="gB">Zurück zur Rechnung</button>`,s=>{const vals=[f.payee,f.iban,(+f.amount).toFixed(2).replace('.',','),f.ref].filter(Boolean);s.querySelectorAll('[data-cp]').forEach(b=>b.onclick=()=>copy(vals[b.dataset.cp]));
  /* X, Herunterwischen und Zurück-Taste führen zur Rechnung zurück – nichts geht verloren */
  sheetClose=()=>{back&&setTimeout(back,0)};
  s.querySelector('#gB').onclick=()=>closeSheet();
  const sv=s.querySelector('#gS');sv&&(sv.onclick=()=>opt.save());s.querySelectorAll('[data-tax]').forEach(b=>b.onclick=()=>opt.save(b.dataset.tax))})}
function docSheet(id){const d=S.docs.find(x=>x.id===id);if(!d)return;if(d.kind==='rechnung'){IDB.get(d.id).then(img=>invoiceSheet({},img,'',d));return}
 IDB.get(d.id).then(img=>sheet(`<h2>${esc(d.title)}</h2>${img?`<img class="preview-img" src="${img}" alt="${esc(d.title)}">`:''}<p class="small muted">${esc(d.note||'')}</p><p class="small muted">Ordner ${d.year}${d.taxType&&d.taxType!=='none'?` · ${esc(TAXT[d.taxType])}`:''}</p>${typeof bvKnopf==='function'?bvKnopf(d):''}${d.pdfId&&(S.pdfs||[]).some(p=>p.id===d.pdfId)?`<button class="btn block" data-act="pdfItem" data-id="${d.pdfId}" style="margin-top:8px">PDF dazu öffnen</button>`:''}<div class="row" style="margin-top:8px"><button class="btn grow" data-act="close">Schließen</button><button class="btn danger" id="dX">Löschen</button></div>`,s=>s.querySelector('#dX').onclick=()=>confirmSheet('Dokument löschen?','Es verschwindet von diesem Gerät.','Löschen',()=>{S.docs=S.docs.filter(x=>x.id!==id);IDB.del(id);save();render()},true)))}
function newDocSheet(pre){pre=pre||{};let img=pre.img||null,raw='',dls=[];const y=new Date().getFullYear();
 sheet(`<h2>Dokument ablegen</h2>${picBtns('dF')}<img class="preview-img" id="dI" hidden alt="Vorschau">
 <p class="small muted" id="dO" hidden></p><div id="dDl"></div>
 <details><summary>Text einfügen statt Foto</summary><textarea class="inp" id="dP" placeholder="Text des Briefs einfügen"></textarea><button class="btn sm" id="dPGo">Nach Fristen suchen</button></details>
 <label class="f">Titel<input class="inp" id="dT" placeholder="z. B. Steuerbescheid 2025"></label><label class="f">Notiz<input class="inp" id="dN" placeholder="optional"></label>
 <div class="grid2"><label class="f">Jahresordner<input class="inp mono" type="number" id="dY" value="${y}"></label><label class="f">Steuer<select class="inp" id="dX">${Object.entries(TAXT).map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select></label></div><button class="btn pri block" id="dS">Ablegen</button>`,s=>{
 const showDl=()=>{const box=s.querySelector('#dDl');if(!raw){box.innerHTML='';return}if(!s.querySelector('#dT').value){const g=guessDocTitle(raw);if(g)s.querySelector('#dT').value=g}
  const bb=!pre.brief&&typeof bvBanner==='function'?bvBanner(raw):'';   /* sieht nach einem Brief aus: Erklärung anbieten */
  box.innerHTML=bb+(dls.length?`<div class="stack"><h3>${pre.brief?'Frist als Aufgabe':'Gefundene Fristen'}</h3>${dls.map((d,i)=>`<div class="card stack" style="padding:10px"><label class="switch" style="padding:0"><span><b>${esc(d.kind)}</b></span><input type="checkbox" data-dl="${i}"${d.off?'':' checked'}></label><label class="f">Bis<input class="inp" type="date" data-dld="${i}" value="${d.date}"></label><p class="small muted">${esc(d.calc)}. „…${esc(d.ctx.slice(0,150))}…“</p></div>`).join('')}<p class="small muted">Wird als Aufgabe angelegt. Bitte das Datum mit dem Brief vergleichen.</p></div>`:pre.brief?'':'<p class="small muted">Keine Frist im Text gefunden.</p>');
  const bk=box.querySelector('#dBv');bk&&(bk.onclick=()=>{const q={text:raw,img,stapelId:pre.stapelId,galId:pre.galId};closeSheet();if(!bvOeffnen(q))newDocSheet(pre)});
  box.querySelectorAll('[data-dld]').forEach(i=>i.onchange=()=>dls[i.dataset.dld].date=i.value);box.querySelectorAll('[data-dl]').forEach(i=>i.onchange=()=>dls[i.dataset.dl].off=!i.checked)};
 /* kommt das Fenster vom Brief-Bildschirm (37), bringt er die Frist mit – sonst sucht Kleinkram wie bisher selbst nach Fristen */
 const analyse=txt=>{raw=String(txt||'').slice(0,pre.brief?12000:6000);dls=pre.brief?(pre.briefFrist?[Object.assign({},pre.briefFrist)]:[]):findDeadlines(raw);showDl()};
 s.querySelector('#dPGo').onclick=()=>analyse(val('dP'));
 if(pre.img||pre.text){const p=s.querySelector('#dI');if(img){p.src=img;p.hidden=false}if(pre.title)s.querySelector('#dT').value=pre.title;analyse(pre.text||'')}
 onPic(s,'dF',async f=>{let im;try{im=await prepDoc(f);img=canvasOf(im,1400).toDataURL('image/jpeg',.72);const p=s.querySelector('#dI');p.src=img;p.hidden=false}catch(er){toast('Bild ließ sich nicht öffnen.');return}
  if(!CAP&&navigator.onLine===false&&!S.ocrReady)return;const o=s.querySelector('#dO');o.hidden=false;o.textContent='Lese den Brief und suche Fristen …';
  try{const tx=await ocr(im,(m,pr)=>{o.textContent=`${m} ${Math.round(pr*100)} %`});o.hidden=true;analyse(tx)}catch(er){o.textContent='Texterkennung ging gerade nicht. Du kannst den Text auch einfügen.'}});
 s.querySelector('#dS').onclick=async()=>{const t=val('dT');if(!t){toast('Gib dem Dokument einen Titel.');return}const o={id:uid(),kind:'dokument',title:t,note:val('dN'),year:+val('dY')||y,taxType:val('dX'),date:today(),hasImg:!!img,raw};if(pre.galId)o.galId=pre.galId;if(pre.pdfId)o.pdfId=pre.pdfId;
  /* Brief (37): die Briefdaten wandern mit ans Dokument – vom Brief-Bildschirm mitgebracht oder, beim einfachen Ablegen, frisch erkannt */
  if(pre.brief)o.brief=Object.assign({},pre.brief);else if(typeof bvMetaAus==='function'){const m=bvMetaAus(raw);if(m)o.brief=m}
  S.docs.push(o);if(img)await IDB.put(o.id,img);
  const mk=dls.filter(d=>!d.off&&d.date);mk.forEach(d=>{const a={id:uid(),title:d.titel||`${d.kind}: ${t}`,cat:'verwaltung',due:d.date,created:today(),postponed:0,started:false,done:null,cost:null,bundle:'',buddy:null,docRef:o.id,steps:d.steps||suggestSteps(d.kind+' '+t)};if(d.bv){a.brief=1;if(o.brief)o.brief.taskId=a.id}S.tasks.push(a)});
  save();closeSheet();UI.year=o.year;pts(5,'Dokument abgelegt');if(mk.length)setTimeout(()=>toast(`${mk.length} Frist${mk.length>1?'en':''} als Aufgabe angelegt`),900);render();
  const dann=pre.dann?()=>pre.dann(o):undefined;
  if(typeof nachAblage==='function')nachAblage('dokument',o,pre.stapelId,dann);else if(dann)dann()}})}

/* ---------- Spar-Topf & Daten ---------- */
function potAddSheet(){sheet(`<h2>In den Spar-Topf</h2><p class="small muted">Kosten, die du durch Pünktlichkeit vermieden hast.</p><div class="grid2"><label class="f">Betrag (€)<input class="inp" type="number" step="0.01" inputmode="decimal" id="pA" autofocus></label><label class="f">Wofür?<input class="inp" id="pW" placeholder="z. B. Skonto genutzt"></label></div><button class="btn pri block" id="pS">Hinzufügen</button>`,s=>s.querySelector('#pS').onclick=()=>{const a=+val('pA');if(!(a>0)){toast('Betrag fehlt.');return}S.pot.entries.push({id:uid(),d:today(),eur:a,w:val('pW')||'Selbst eingetragen'});save();closeSheet();render();toast(`${eur(a)} im Topf`)})}
function payoutSheet(){const p=potNow();confirmSheet('Auszahlen',`${eur(p)} gehören dir. Nimm sie dir wirklich und gönn dir was. Der Topf startet danach bei null.`,'Ausgezahlt',()=>{S.pot.payouts.push({d:today(),eur:p});save();stamp('Gegönnt');render()})}
async function fullBackup(){const imgs={};const keys=[...S.docs.filter(d=>d.hasImg).map(d=>d.id),...(S.warranties||[]).filter(w=>w.hasImg).map(w=>'w-'+w.id),...(S.wOrte||[]).filter(o=>o.v===2).flatMap(o=>[`ort-${o.id}-0`,`ort-${o.id}-1`]),...(S.biz?[...(S.biz.items||[]),...(S.biz.trash||[])].filter(x=>x.file).map(x=>'gw-'+x.id):[]),...(S.pdfs||[]).map(x=>'pdf-'+x.id),...(S.pdfSigs||[]).map(x=>'pdfsig-'+x.id),...(S.stapel||[]).map(x=>'st-'+x.id)];for(const k of keys){const v=await IDB.get(k);if(v)imgs[k]=v}return JSON.stringify(Object.assign({},S,{_imgs:imgs}))}
function applyBackup(txt,keepBiz){const o=JSON.parse(txt);if(!o||o.v!==1||!Array.isArray(o.tasks))throw 0;const imgs=o._imgs||{};delete o._imgs;const cur=S.biz;S=o;
 if(keepBiz&&cur&&typeof gwMergeBiz==='function'){const back=S.biz;S.biz=JSON.parse(JSON.stringify(cur));if(back)gwMergeBiz(gw(),back)}
 Object.entries(imgs).forEach(([k,v])=>IDB.put(k,v));save();render()}
/* Vor dem Einspielen zeigen, was passiert – vor allem mit der Gewerbe-Kasse */
function restoreConfirm(txt,label,back){let o;try{o=JSON.parse(txt)}catch(e){toast('Das ist keine gültige Kleinkram-Sicherung.');return}if(!o||o.v!==1||!Array.isArray(o.tasks)){toast(o&&o.kind==='kleinkram-gewerbe'?'Das ist eine Sicherung der Gewerbe-Kasse – die spielst du in der Gewerbe-Kasse ein.':'Das ist keine gültige Kleinkram-Sicherung.');return}
 const nb=(o.biz&&o.biz.items||[]).length,cb=(S.biz&&S.biz.items||[]).length;
 sheet(`<h2>Sicherung einspielen?</h2><p class="small muted">${esc(label||'')}</p><p>In der Sicherung: ${o.tasks.length} Aufgaben, ${(o.docs||[]).length} Belege/Dokumente${nb||cb?`, ${nb} Gewerbe-Buchungen`:''}.</p>
 <div class="banner"><div class="grow"><p class="small">Alle aktuellen Daten auf diesem Gerät werden durch den Stand der Sicherung ersetzt.</p></div></div>
 ${cb?`<label class="switch"><span>Gewerbe-Kasse von diesem Gerät behalten<br><span class="small muted">Aktuell ${cb} Buchungen. Sie werden mit denen aus der Sicherung zusammengeführt statt ersetzt – so geht keine Buchung verloren.</span></span><input type="checkbox" id="rcK" checked></label>`:''}
 <div class="row"><button class="btn grow" id="rcN">Abbrechen</button><button class="btn grow danger" id="rcY">Einspielen</button></div>`,s=>{
  s.querySelector('#rcN').onclick=()=>{closeSheet();if(back)back()};
  s.querySelector('#rcY').onclick=()=>{const k=s.querySelector('#rcK');try{applyBackup(txt,k?k.checked:false);closeSheet();toast('Sicherung eingespielt')}catch(e){toast('Das ist keine gültige Kleinkram-Sicherung.')}}})}
function backupSheet(){const data=JSON.stringify(S);sheet(`<h2>Sicherung</h2><p class="small muted">Am sichersten: als Datei speichern. Sie landet in „Downloads“ und bleibt auch erhalten, wenn die App gelöscht wird. Der Text unten enthält keine Fotos.</p><textarea class="inp mono" id="bk" style="min-height:200px;font-size:.75rem" readonly>${esc(data)}</textarea><div class="row"><button class="btn pri grow" id="bkF">Als Datei speichern (mit Fotos)</button></div><div class="row"><button class="btn grow" id="bkS">Teilen</button><button class="btn grow" id="bkC">Kopieren</button></div>`,s=>{s.querySelector('#bkC').onclick=()=>copy(data,s.querySelector('#bk'));s.querySelector('#bkS').onclick=()=>{if(!share(data))copy(data,s.querySelector('#bk'))};
 s.querySelector('#bkF').onclick=async()=>{const full=await fullBackup();if(saveFile(`kleinkram-sicherung-${today()}.json`,full,'application/json')){S.lastBackup=today();save()}}})}
function restoreSheet(){sheet(`<h2>Sicherung einspielen</h2><p class="small muted">Ersetzt alle aktuellen Daten auf diesem Gerät.</p><label class="btn block" for="rsF">Sicherungsdatei wählen</label><input type="file" id="rsF" accept=".json,application/json,text/plain" hidden><p class="small muted">oder Text einfügen:</p><textarea class="inp mono" id="rs" style="min-height:180px;font-size:.75rem" placeholder="Sicherungstext einfügen"></textarea><button class="btn pri block" id="rsGo">Einspielen</button>`,s=>{s.querySelector('#rsGo').onclick=()=>restoreConfirm(val('rs'),'Aus eingefügtem Text',restoreSheet);
 s.querySelector('#rsF').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>restoreConfirm(String(r.result),f.name,restoreSheet);r.readAsText(f)}})}

/* ---------- Werkseinstellungen: alles in der App löschen (zweifach bestätigt) ---------- */
function resetSheet(){const n=k=>(S[k]||[]).length;
 sheet(`<h2>Werkseinstellungen</h2><p class="muted">Setzt Kleinkram auf den Zustand nach der Installation zurück.</p>
 <div class="banner"><div class="grow"><h3>Wird gelöscht</h3><p class="small">${n('tasks')} Aufgaben, ${n('events')} Termine, ${n('routines')} Routinen, ${n('docs')} Belege/Dokumente mit Fotos, ${n('contracts')} Verträge, Haus &amp; Zähler, ${n('warranties')} Garantien, Spar-Topf, Punkte (${S.points}), Einstellungen und alle geplanten Erinnerungen.</p>${S.biz&&S.biz.items&&S.biz.items.length?`<p class="small"><b>Auch die Gewerbe-Kasse: ${S.biz.items.length} Buchungen mit Belegen.</b> Belege müssen 8 Jahre aufgehoben werden – vorher unbedingt die Gewerbe-Kasse sichern und außerhalb des Handys ablegen.</p>`:''}</div></div>
 ${S.biz&&S.biz.items&&S.biz.items.length?'<button class="btn block" data-act="gwBackup">Gewerbe-Kasse sichern</button>':''}
 <p class="small muted"><b>Bleibt erhalten:</b> gespeicherte Sicherungsdateien, Dateien in Dokumente/Kleinkram und im Kleinkram-Papierkorb, Termine, die schon im Handy-Kalender stehen.</p>
 ${S.lastBackup?`<p class="small muted">Letzte Sicherung: ${fmtD(S.lastBackup)}.</p>`:'<p class="small"><b>Du hast noch keine Sicherung.</b> Ohne Sicherung ist alles endgültig weg.</p>'}
 <button class="btn block" data-act="backup">Erst Sicherung speichern</button>
 <div class="row"><button class="btn grow" data-act="close">Abbrechen</button><button class="btn grow danger" id="rs1">Weiter</button></div>`,s=>s.querySelector('#rs1').onclick=resetSheet2)}
function resetSheet2(){sheet(`<h2>Wirklich alles löschen?</h2><p class="muted">Das lässt sich nicht rückgängig machen. Zum Bestätigen tippe <b>LÖSCHEN</b> ein.</p>
 <label class="f">Bestätigung<input class="inp" id="rsW" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="LÖSCHEN"></label>
 <div class="row"><button class="btn grow" data-act="close">Abbrechen</button><button class="btn grow danger" id="rs2" disabled>Endgültig löschen</button></div>`,s=>{
  const w=s.querySelector('#rsW'),b=s.querySelector('#rs2');const ok=()=>/^l(ö|oe|o)schen$/i.test(w.value.trim());
  w.oninput=()=>b.disabled=!ok();b.onclick=()=>{if(ok())factoryReset()};setTimeout(()=>w.focus(),80)})}
async function factoryReset(){const b=$('#rs2');if(b){b.disabled=true;b.textContent='Lösche …'}
 const tmo=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms||2500))]);
 if(CAP){try{const LN=CapP('LocalNotifications');const p=await tmo(LN.getPending());if(p&&p.notifications&&p.notifications.length)await tmo(LN.cancel({notifications:p.notifications.map(x=>({id:x.id}))}))}catch(e){}}
 try{Object.keys(localStorage).filter(k=>/^kleinkram/i.test(k)).forEach(k=>localStorage.removeItem(k))}catch(e){}
 IDB.mem.clear();try{IDB.db&&IDB.db.close()}catch(e){}IDB.db=null;
 await tmo(new Promise(r=>{try{const q=indexedDB.deleteDatabase('kleinkram');q.onsuccess=q.onerror=q.onblocked=()=>r()}catch(e){r()}}));
 S=seed();try{localStorage.removeItem(KEY)}catch(e){}try{sessionStorage.setItem('kk-reset','1')}catch(e){}
 location.replace(location.pathname+'#heute');location.reload()}
