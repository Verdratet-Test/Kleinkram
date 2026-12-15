/* Kleinkram · Funktionen, Einstellungen, Designs, Plus für alles */
"use strict";
const MODS=[['kalender','📅','Kalender & Termine','Termine, Geburtstage, Dienstplan abfotografieren'],['papier','🧾','Rechnungen & Papierkram','Belege, Verträge, Briefe, Steuer, Ausweis-Fristen'],
 ['haus','🏠','Vermietung & Haus','Mieteingänge, Zähler, Nebenkostenabrechnung'],['wecker','⏰','Wecker mit Aufgabe','Klingelt, bis du wirklich wach bist'],
 ['handy','🧹','Handy aufräumen','Doppelte Fotos, Alben, Speicher frei machen'],['spiel','🏆','Punkte & Motivation','Punkte, Titel, Spar-Topf, Freizeit-Sperre'],['gewerbe','💼','Gewerbe-Kasse','Einnahmen, Ausgaben und Belege fürs Nebengewerbe']];

/* ---------- Designs ---------- */
function skinPicker(){const cur=S.set.skin||'frisch',m=S.set.mode||'system';
 return`<div class="skins">${Object.entries(SKINS).map(([k,[n,a,b,bg,pp]])=>`<button class="skin${cur===k?' on':''}" data-skin="${k}" style="--sa:${a};--sb:${b};--sbg:${bg};--spp:${pp}"><span class="skin-pv"><i class="skin-hero"></i><i class="skin-l"></i><i class="skin-l s"></i></span><b>${n}</b></button>`).join('')}</div>
 <div class="seg" style="margin-top:12px">${[['system','Automatisch'],['light','Hell'],['dark','Dunkel']].map(([k,l])=>`<button class="${m===k?'on':''}" data-mode="${k}">${l}</button>`).join('')}</div>${cur==='nacht'?'<p class="small muted">„Nacht“ ist immer dunkel.</p>':''}`}
function bindSkinPicker(root,after){root.querySelectorAll('[data-skin]').forEach(b=>b.onclick=()=>{S.set.skin=b.dataset.skin;save();applySkin();root.querySelectorAll('[data-skin]').forEach(x=>x.classList.toggle('on',x===b));after&&after()});
 root.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{S.set.mode=b.dataset.mode;save();applySkin();root.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('on',x===b));after&&after()})}
function designSheet(){sheet(`<h2>Darstellung</h2><p class="small muted">Farbwelt und Helligkeit. Gilt sofort.</p>${skinPicker()}`,s=>bindSkinPicker(s,()=>render()))}
function modsSheet(){sheet(`<h2>Funktionen</h2><p class="small muted">Was du nicht brauchst, blendest du aus. Deine Daten bleiben erhalten – einschalten holt alles zurück.</p>
 <div class="su-mods">${MODS.map(([k,ic,t,d])=>`<button class="su-mod${mod(k)?' on':''}" data-m="${k}"><span class="su-ic">${ic}</span><span class="grow"><b>${t}</b><span class="small muted">${d}</span></span><span class="su-ck">${ICON.check}</span></button>`).join('')}</div>`,s=>{
 s.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{const k=b.dataset.m;S.set.mods[k]=!mod(k);b.classList.toggle('on',mod(k));save();render()})})}
const remSheet=()=>{sheet(ichParts().rem);if(CAP)setTimeout(notifStatus,60)};
const genSheet=()=>sheet(ichParts().set);
const dataSheet=()=>sheet(ichParts().data);
const motivSheet=()=>{const P=ichParts();sheet(P.pot+P.weg+P.log)};

/* ---------- Plus für alles: Foto erkennen ---------- */
function plusTiles(){return`<div class="plus-or"><span>oder</span></div><div class="plus-tiles">
 <label class="ptile" for="spCam"><span>📷</span><b>Foto</b><small>Rechnung, Brief, Dienstplan</small></label><label class="ptile" for="spGal"><span>🖼️</span><b>Aus Galerie</b><small>wird automatisch erkannt</small></label>
 <button class="ptile" data-act="kopf"><span>🧠</span><b>Kopf leeren</b><small>mehrere Gedanken</small></button>
 ${mod('papier')&&typeof stapelSheet==='function'?'<button class="ptile" data-act="stapel"><span>🗂️</span><b>Papier-Stapel</b><small>viele Blätter, später sortieren</small></button>':''}
 ${mod('gewerbe')?'<button class="ptile" data-act="gwPlus"><span>💼</span><b>Gewerbe-Beleg</b><small>Einnahme oder Ausgabe</small></button>':''}
 ${mod('papier')?'<button class="ptile" data-act="pdfOpen"><span>✍️</span><b>PDF</b><small>ausfüllen & unterschreiben</small></button>':''}
 ${mod('papier')?'<button class="ptile" data-act="brief"><span>✉️</span><b>Brief</b><small>Kündigung & Co.</small></button>':''}
 ${mod('wecker')?'<button class="ptile" data-act="wecker"><span>⏰</span><b>Wecker</b><small>mit Aufgabe</small></button>':''}
 </div><input type="file" id="spCam" accept="image/*" capture="environment" hidden><input type="file" id="spGal" accept="image/*" hidden>`}
async function smartPhoto(file){let im;try{im=await prepDoc(file,file._stapel?{ask:true}:undefined)}catch(e){toast('Das Bild ließ sich nicht öffnen.');return}   /* Blatt aus dem Papier-Stapel: wird es nicht sicher erkannt, fragt Kleinkram nach den Ecken – wie beim Rechnung-Scannen */
 if(!im){toast('Das Bild ließ sich nicht öffnen.');return}const img=canvasOf(im,1400).toDataURL('image/jpeg',.72);let stop=false;LASTSCAN={ims:[im],img};
 const sid=file._stapel||null;if(sid){im._stapel=sid;if(im._src)im._src._stapel=sid}const mark=x=>{if(sid&&x)x.stapelId=sid;return x};   /* Foto aus dem Papier-Stapel (34) */
 sheet(`<h2>Schaue mir das Foto an …</h2><p class="muted" id="oM">Erkenne, was es ist …</p><span class="bar" style="width:100%"><i id="oB" style="width:8%"></i></span><button class="btn ghost" id="oX">Abbrechen</button>`,s=>s.querySelector('#oX').onclick=()=>{stop=true;closeSheet()});
 let qr=null;try{qr=await readPay(im)}catch(e){}if(qr&&!CAP&&!stop){closeSheet();invoiceSheet(mark(qr),img,'qr');return}
 let res={text:'',lines:[]};try{res=await ocrFull(im,(msg,pr)=>{const m=$('#oM'),b=$('#oB');if(m)m.textContent=msg;if(b)b.style.width=Math.max(8,Math.round(pr*100))+'%'})}catch(e){}
 if(stop)return;closeSheet();const text=res.text||'';const inv=parseInvoice(res.lines&&res.lines.length?res:{text});if(res.mit){inv.ocrMit=res.mit;inv.ocrErsatz=!!res.ersatz}
 if(qr){invoiceSheet(mark(Object.assign({},inv,qr,{alts:{amount:[],iban:[]},src:{due:inv.src.due},amountSure:true})),img,'qr');return}
 const L=text.split('\n');const dated=typeof plDates==='function'?L.filter(l=>plDates(l).length).length:0;
 if(dated>=5&&!inv.iban){toast('Sieht aus wie ein Plan – suche deine Zeilen');planScan(file);return}
 /* Brief vom Amt erkannt (37)? Dann zuerst die Erklärung anbieten; „Nur ablegen“ und Schließen führen auf den bisherigen Weg. */
 const bv=typeof bvErkennen==='function'?bvErkennen(text):null;
 if(inv.iban||(inv.amount&&/rechnung|mahnung|zahlungserinnerung|zu zahlen|betrag/i.test(text))){const alsRechnung=()=>invoiceSheet(mark(inv),img,'ocr');
  if(bv&&bv.amt){bvAnbieten({r:bv.r,text,img,ocr:res,stapelId:sid,sonst:alsRechnung,sonstArt:'rechnung'});return}alsRechnung();return}
 const alsDokument=()=>{newDocSheet({img,text,title:text.trim()?guessDocTitle(text):'',stapelId:sid});if(!text.trim())toast('Kein Text erkannt – als Dokument ablegen?')};
 if(bv){bvAnbieten({r:bv.r,text,img,ocr:res,stapelId:sid,sonst:alsDokument,sonstArt:'dokument'});return}
 alsDokument()}
document.addEventListener('change',e=>{const t=e.target;if(t&&(t.id==='spCam'||t.id==='spGal')){const f=t.files[0];t.value='';if(f){closeSheet();smartPhoto(f)}}});

/* ---------- Start: Design anwenden, ggf. Einrichtung ---------- */
/* Gezeichnet wird erst am Ende von index.html, wenn alle Module geladen sind – sonst blitzt beim Start kurz eine halbfertige Ansicht auf. */
applySkin();
/* Erster Start: Die Einführung in zwei Tempos (33) startet am Ende von index.html, wenn alle Module geladen sind.
   Das hier ist nur das Netz darunter, falls das nicht passiert ist. */
if(!S.set.setupDone)window.addEventListener('load',()=>setTimeout(()=>{if(S.set.setupDone||document.getElementById('setupScr'))return;if(typeof introBeginn==='function')introBeginn()},400));   /* erst wenn wirklich alles geladen ist */
