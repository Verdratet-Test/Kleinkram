/* Kleinkram · Papier-Stapel und Vorschläge nach dem Ablegen
   Papier-Stapel: viele Blätter erst nur abfotografieren (ohne etwas einzutippen), später Blatt für Blatt durchgehen.
     Kleinkram liest jedes Blatt (Rechnung, Brief, Plan) und schlägt vor, was zu tun ist. Im langsamen Tempo höchstens drei am Tag.
     S.stapel = [{id, d (Tag der Aufnahme), th (kleines Vorschaubild), scan (kam schon zugeschnitten vom Dokumentenscanner)}],
     das Foto selbst liegt im Bildspeicher unter „st-<id>“. Abgehakt wird ein Blatt erst, wenn es wirklich abgelegt ist.
   Vorschläge: nach dem Ablegen einer Rechnung „als Vertrag merken?“ oder „Garantie merken?“ – nie von allein, immer als Frage. */
"use strict";

/* ---------- Papier-Stapel ---------- */
const stapel=()=>S.stapel=S.stapel||[];
const stKey=id=>'st-'+id;
const ST_MAX=40;                                                  /* so viele Blätter dürfen warten */
const stGrenze=()=>S.set.tempo==='sanft'?3:0;                      /* langsames Tempo: drei Blätter am Tag, wer mag, macht weiter */
function stHeute(){const t=today();if(!S.stapelTag||S.stapelTag.d!==t)S.stapelTag={d:t,n:0};return S.stapelTag}
const stZahl=n=>n===1?'Ein Blatt':`${n} Blätter`;

/* Fotos in den Stapel legen: verkleinern, dauerhaft speichern, kleines Vorschaubild merken */
async function stapelDazu(files){files=(Array.isArray(files)?files:[files]).filter(Boolean);if(!files.length)return;let n=0,voll=false,fehl=false;
 for(const f of files){if(stapel().length>=ST_MAX){voll=true;break}
  try{const im=await loadImg(f),id=uid(),url=canvasOf(im,2600).toDataURL('image/jpeg',.85);
   if(!(await IDB.putOk(stKey(id),url))){IDB.mem.delete(stKey(id));fehl=true;break}
   IDB.mem.delete(stKey(id));                                     /* große Fotos nicht im Arbeitsspeicher halten */
   stapel().push({id,d:today(),th:canvasOf(im,240).toDataURL('image/jpeg',.6),scan:!!f._scan});n++}catch(e){}}
 save();render();if(document.getElementById('stFoto'))stapelSheet();
 toast(fehl?'Das Foto ließ sich nicht speichern – ist der Speicher voll?':voll?`Der Stapel ist voll (${ST_MAX} Blätter). Geh erst ein paar durch.`:n?`${stZahl(n)} im Stapel`:'Das Bild ließ sich nicht öffnen.')}
function stapelRaus(id){S.stapel=stapel().filter(z=>z.id!==id);IDB.del(stKey(id))}
/* das gespeicherte Foto wieder als Datei – so läuft es durch dieselbe Aufbereitung und Texterkennung wie ein frisches Foto */
async function stapelDatei(x){const src=await IDB.get(stKey(x.id));IDB.mem.delete(stKey(x.id));if(!src)return null;
 const b=atob(String(src).split(',')[1]||''),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
 const f=new File([u],'blatt.jpg',{type:'image/jpeg'});f._stapel=x.id;if(x.scan)f._scan=true;return f}

function stapelSheet(){const L=stapel(),g=stGrenze(),h=stHeute(),satt=!!g&&h.n>=g;
 sheet(`<div class="fc-head"><span class="fc-ic">${ic('stack',28)}</span><div class="grow"><div class="date-line">Papiere & Briefe</div><h2>Papier-Stapel</h2></div></div>
 <p class="small muted">Fotografiere deine Papiere einfach nacheinander, ohne etwas einzutippen. Sortiert wird später – Blatt für Blatt, wann du magst.</p>
 <div class="stack"><label class="btn pri block" for="stFoto">${ICON.cam} Blatt fotografieren</label><label class="btn block" for="stFotoG">${ICON.gal} Aus der Galerie – mehrere auf einmal</label></div>
 <input type="file" id="stFoto" accept="image/*" capture="environment" hidden><input type="file" id="stFotoG" accept="image/*" multiple hidden>
 ${L.length?`<div class="st-kopf"><b>${L.length===1?'Ein Blatt wartet':L.length+' Blätter warten'}</b>${g?`<span class="small muted">heute ${h.n} von ${g} durchgegangen</span>`:''}</div>
  <div class="st-raster" id="stL">${L.map((x,i)=>`<button type="button" class="st-blatt" data-blatt="${x.id}" aria-label="Blatt ${i+1} ansehen"><img src="${x.th}" alt=""><span>${i+1}</span></button>`).join('')}</div>
  ${satt?`<div class="banner"><div class="grow"><h3>Genug für heute</h3><p class="small muted">Drei Blätter sind geschafft. Der Rest wartet bis morgen – nichts läuft weg.</p></div></div><button type="button" class="btn block ghost" id="stNext">Trotzdem weitermachen</button>`
   :`<button type="button" class="btn block" id="stNext">Nächstes Blatt durchgehen ${ICON.right}</button>`}`
  :`<div class="empty" id="stL">Noch liegt nichts im Stapel.</div>`}`,s=>{
  onPic(s,'stFoto',f=>stapelDazu(f));
  s.querySelectorAll('[data-blatt]').forEach(b=>b.onclick=()=>stapelBlatt(b.dataset.blatt));
  const n=s.querySelector('#stNext');n&&(n.onclick=()=>stapelBlatt(stapel()[0].id))})}
SCAN_IDS.stFoto=20;PIC_FN.stFoto=f=>stapelDazu(f);              /* Googles Dokumentenscanner: jede Seite ein Blatt */

/* Ein Blatt: eine Frage. Abgehakt wird es erst, wenn es abgelegt ist (nachAblage) – Abbrechen lässt es im Stapel. */
function stapelBlatt(id){const L=stapel(),x=L.find(z=>z.id===id);if(!x){stapelSheet();return}const nr=L.indexOf(x)+1;
 sheet(`<div class="date-line">Blatt ${nr} von ${L.length} · fotografiert ${esc(fmtD(x.d))}</div><h2>Was soll damit passieren?</h2>
 <img class="preview-img st-gross" id="sbI" alt="Foto des Blatts" src="${x.th}">
 <div class="stack"><button type="button" class="btn pri block" id="sbLesen">${ic('scan',18)} Kleinkram soll es lesen</button>
 <p class="small muted st-hinw">Erkennt Rechnung, Brief oder Dienstplan und schlägt vor, was zu tun ist. Du prüfst und bestätigst.</p>
 <button type="button" class="btn block" id="sbBeleg">${ic('shield',18)} Kaufbeleg: Garantie merken</button>
 <button type="button" class="btn block" id="sbAb">${ic('folder',18)} Nur aufheben</button>
 <div class="row"><button type="button" class="btn ghost grow" id="sbSp">Später</button><button type="button" class="btn ghost danger grow" id="sbWeg">Kann weg</button></div></div>`,s=>{
  IDB.get(stKey(id)).then(src=>{const i=s.querySelector('#sbI');if(src&&i)i.src=src;IDB.mem.delete(stKey(id))});
  const datei=async()=>{const f=await stapelDatei(x);if(!f)toast('Das Foto zu diesem Blatt ist nicht mehr da. Du kannst es mit „Kann weg“ aus dem Stapel nehmen.');return f};
  s.querySelector('#sbLesen').onclick=async()=>{const f=await datei();if(!f)return;closeSheet();smartPhoto(f)};
  s.querySelector('#sbBeleg').onclick=async()=>{const f=await datei();if(!f)return;closeSheet();warrantySheet(null,{stapelId:id});if(PIC_FN.wF)PIC_FN.wF(f)};
  s.querySelector('#sbAb').onclick=()=>stapelAufheben(id);
  s.querySelector('#sbSp').onclick=()=>{const i=stapel().findIndex(z=>z.id===id);if(i>=0)stapel().push(stapel().splice(i,1)[0]);save();stapelSheet();toast('Liegt jetzt ganz unten im Stapel.')};
  s.querySelector('#sbWeg').onclick=()=>confirmSheet('Blatt aus dem Stapel löschen?','Das Foto verschwindet von diesem Gerät. Das Papier selbst hast du ja noch.','Löschen',()=>{stapelRaus(id);save();render();if(stapel().length)stapelSheet();toast('Gelöscht.')},true,()=>stapelBlatt(id))})}
/* „Nur aufheben“: ein Stichwort, und das Blatt liegt in der Ablage */
function stapelAufheben(id){const x=stapel().find(z=>z.id===id);if(!x)return;
 sheet(`<h2>Nur aufheben</h2><p class="small muted">Das Blatt kommt in die Ablage. Ein Stichwort hilft beim Wiederfinden – es geht auch ohne.</p>
 <label class="f">Stichwort<input class="inp" id="saT" placeholder="z. B. Mietvertrag, Zeugnis, Brief von der Bank" autocomplete="off"></label>
 <div class="row"><button type="button" class="btn grow" id="saZ">Zurück</button><button type="button" class="btn pri grow" id="saOk">Ablegen</button></div>`,s=>{
  s.querySelector('#saZ').onclick=()=>stapelBlatt(id);
  s.querySelector('#saOk').onclick=async()=>{const b=s.querySelector('#saOk');b.disabled=true;const src=await IDB.get(stKey(id));IDB.mem.delete(stKey(id));
   const o={id:uid(),kind:'dokument',title:val('saT')||`Papier vom ${fmtDate(x.d)}`,note:'',year:+today().slice(0,4),taxType:'none',date:today(),hasImg:false,raw:''};
   if(src){let klein=src;try{klein=canvasOf(await loadImgSrc(src),1400).toDataURL('image/jpeg',.72)}catch(e){}
    if(!(await IDB.putOk(o.id,klein))){b.disabled=false;toast('Das Foto ließ sich nicht speichern – ist der Speicher voll? Nichts wurde abgelegt.');return}o.hasImg=true}
   S.docs.push(o);save();closeSheet();UI.year=o.year;pts(5,'Dokument abgelegt');render();nachAblage('dokument',o,id)}})}

/* ---------- Nach dem Ablegen: Stapel-Blatt abhaken, dann höchstens ein Vorschlag ---------- */
function nachAblage(art,o,sid,dann){let ausStapel=false;
 if(sid&&stapel().some(z=>z.id===sid)){stapelRaus(sid);stHeute().n++;save();render();ausStapel=true}
 const weiter=()=>{if(dann){dann();return}if(!ausStapel)return;const n=stapel().length;if(!n){toast('Stapel geschafft – alles ist abgelegt.');return}stapelSheet()};
 /* eine Rechnung, die eigentlich ein Brief vom Amt ist: zuerst die Erklärung anbieten (37), sonst die bisherigen Vorschläge */
 let tipp=null;if(art==='rechnung'&&!o.tipp){if(typeof bvTipp==='function')tipp=bvTipp(o);if(!tipp&&S.set.tipps!==false&&mod('papier'))tipp=vertragTipp(o)||garantieTipp(o)}
 if(tipp){o.tipp=1;save();setTimeout(()=>{const t=$('#toastHost');if(t)t.innerHTML='';tipp(weiter)},1000)}   /* die Punkte-Meldung liegt sonst genau über dem Knopf */
 else setTimeout(weiter,ausStapel?900:0)}

/* ---------- Vorschläge ---------- */
const tippNorm=s=>typeof fnNorm==='function'?fnNorm(s):String(s||'').toLowerCase();
/* Welche Art Vertrag könnte hinter dem Absender stecken? [Art, am Namen zu erkennen, am Text zu erkennen].
   Beim Text nur eindeutige Wörter – „Strom“ allein steht auch auf jeder Elektriker-Rechnung. */
const VTIPP=[['kfz',/kfz|kraftfahrt|autoversicherung/i,/kfz-?versicherung|kraftfahrt-?versicherung/i],
 ['versicherung',/versicherung|allianz|huk[- ]?coburg|\bergo\b|\baxa\b|generali|debeka|signal iduna|\bdevk\b|\blvm\b|cosmosdirekt/i,/versicherungsschein|versicherungsbeitrag|beitragsrechnung|versicherungsnummer|police\b/i],
 ['gas',/\b(erd)?gas\b/i,/erdgas|gaslieferung|gasabschlag|gasverbrauch/i],
 ['strom',/strom|stadtwerke|energie|e\.on|\beon\b|enbw|vattenfall|\brwe\b|\bewe\b|naturstrom|lichtblick|yello|eprimo/i,/stromlieferung|stromabschlag|stromverbrauch|stromvertrag|zählernummer|\bkwh\b/i],
 ['handy',/mobilfunk|\bo2\b|congstar|aldi ?talk|klarmobil|freenet/i,/mobilfunk|handyvertrag|sim-?karte|allnet|rufnummer/i],
 ['internet',/telekom|vodafone|1&1|1und1|unitymedia|pyur/i,/\bdsl\b|glasfaser|internetanschluss|festnetzanschluss/i],
 ['fitness',/fitness|mcfit|clever ?fit|\bfitx\b|john reed/i,/fitnessstudio|mitgliedsbeitrag/i],
 ['abo',/netflix|spotify|disney\+|prime video|\bdazn\b/i,/streaming-?abo/i],
 ['zeitung',/zeitung|zeitschrift/i,/abonnement|bezugszeitraum/i]];
const VT_MONAT=['handy','internet','abo','fitness','zeitung'];   /* hier ist der Rechnungsbetrag meist der Monatsbetrag */
function vertragArt(o){const name=`${o.payee||''} ${o.title||''}`,text=String(o.raw||'').slice(0,900);
 for(const[k,re]of VTIPP)if(re.test(name))return k==='strom'&&/erdgas|gaslieferung|gasabschlag|gasverbrauch/i.test(text)&&!/strom/i.test(text)?'gas':k;   /* Stadtwerke liefern beides */
 for(const[k,,re]of VTIPP)if(re.test(text))return k;return''}
function vertragTipp(o){const wer=String(o.payee||'').trim();if(!wer||typeof CT!=='object')return null;const typ=vertragArt(o);if(!typ)return null;
 const n=tippNorm(wer);if(n.length<3||(S.tippNein||[]).includes(n))return null;const C=S.contracts=S.contracts||[];
 /* schon als Vertrag bekannt (Anbieter oder Name passt)? */
 if(C.some(c=>{const a=tippNorm(c.anbieter),b=tippNorm(c.name);return(a.length>2&&(n.includes(a)||a.includes(n)))||(b.length>2&&b.includes(n))}))return null;
 const stub=C.find(c=>c.offen&&!c.cancelled&&c.typ===typ&&!c.anbieter);
 return weiter=>{sheet(`<div class="fc-head"><span class="fc-ic">${ic('contract',28)}</span><div class="grow"><div class="date-line">Vorschlag</div><h2>${stub?'Gehört das zu deinem Vertrag?':'Kommt das regelmäßig?'}</h2></div></div>
  <p>${stub?`Du hast „${esc(stub.name)}“ schon vorgemerkt. Soll Kleinkram <b>${esc(wer)}</b> dort als Anbieter eintragen?`:`<b>${esc(wer)}</b> sieht nach einem laufenden Vertrag aus. Soll Kleinkram ihn merken? Dann behält es die Kündigungsfrist im Blick.`}</p>
  <label class="f">Art<select class="inp" id="vtT">${Object.entries(CT).map(([k,v])=>`<option value="${k}"${k===typ?' selected':''}>${v[0]}</option>`).join('')}</select></label>
  <div class="stack"><button type="button" class="btn pri block" id="vtJa">${stub?'Eintragen':'Als Vertrag merken'}</button><button type="button" class="btn block ghost" id="vtNein">Nein, danke</button></div>
  <button type="button" class="btn block ghost small tipp-nie" id="vtNie">Solche Vorschläge nicht mehr zeigen</button>`,s=>{
  let fertig=false;const zu=f=>{fertig=true;sheetClose=null;closeSheet();f&&f();weiter()};sheetClose=()=>{if(!fertig)weiter()};
  s.querySelector('#vtJa').onclick=()=>{const t=val('vtT')||typ;   /* vor dem Schließen lesen */
   zu(()=>{const d=CT[t]||CT[typ],betrag=VT_MONAT.includes(t)?+o.amount||0:0;
   if(stub&&stub.typ===t){stub.anbieter=wer;if(betrag&&!+stub.betrag)stub.betrag=betrag}
   else{let name=d[0];if(C.some(c=>tippNorm(c.name)===tippNorm(name)))name=`${d[0]} ${wer}`;C.push({id:uid(),name,anbieter:wer,typ:t,betrag,intervall:1,beginn:'',laufzeit:d[1],modus:d[2],verl:d[3],frist:d[4],fristU:d[5],vnr:'',knr:'',notiz:'',lead:45,offen:true})}
   pts(3,'Vertrag vorgemerkt');save();render();setTimeout(()=>toast('Gemerkt. Den Beginn trägst du nach, wenn du den Vertrag zur Hand hast.'),1400)})};
  s.querySelector('#vtNein').onclick=()=>zu(()=>{S.tippNein=(S.tippNein||[]).concat(n).slice(-60);save()});
  s.querySelector('#vtNie').onclick=()=>zu(()=>{S.set.tipps=false;save();toast('In Ordnung. Einschalten geht unter Alles → „Einführung & Tempo“.')})})}}
const GTIPP=/media ?markt|saturn|amazon|\botto\b|ikea|\bobi\b|bauhaus|hornbach|\btoom\b|conrad|cyberport|alternate|notebooksbilliger|\bapple\b|euronics|\bexpert\b|medimax|decathlon|galaxus|mindfactory|thomann/i;
function garantieTipp(o){const wer=String(o.payee||'').trim(),text=String(o.raw||'');if(!wer)return null;
 if(!(GTIPP.test(wer)||/garantie|gewährleistung|seriennummer|serien-?nr/i.test(text)))return null;
 const n=tippNorm(wer);if((S.tippNein||[]).includes('g:'+n))return null;
 if((S.warranties||[]).some(w=>tippNorm(w.shop)===n&&+w.price===+o.amount))return null;
 return weiter=>{sheet(`<div class="fc-head"><span class="fc-ic">${ic('shield',28)}</span><div class="grow"><div class="date-line">Vorschlag</div><h2>War da ein Gerät dabei?</h2></div></div>
  <p>Bei <b>${esc(wer)}</b> etwas gekauft, das kaputtgehen kann? Dann merkt sich Kleinkram die Garantie und meldet sich 30 Tage, bevor sie abläuft.</p>
  <div class="stack"><button type="button" class="btn pri block" id="gtJa">Garantie merken</button><button type="button" class="btn block ghost" id="gtNein">Nein, danke</button></div>
  <button type="button" class="btn block ghost small tipp-nie" id="gtNie">Solche Vorschläge nicht mehr zeigen</button>`,s=>{
  let fertig=false;const zu=f=>{fertig=true;sheetClose=null;closeSheet();f&&f()};sheetClose=()=>{if(!fertig)weiter()};
  s.querySelector('#gtJa').onclick=async()=>{const img=o.hasImg?await IDB.get(o.id):null;zu(()=>warrantySheet(null,{shop:wer,price:+o.amount||'',img,dann:weiter}))};   /* nach dem Speichern der Garantie geht es dort weiter, wo man herkam */
  s.querySelector('#gtNein').onclick=()=>zu(()=>{S.tippNein=(S.tippNein||[]).concat('g:'+n).slice(-60);save();weiter()});
  s.querySelector('#gtNie').onclick=()=>zu(()=>{S.set.tipps=false;save();toast('In Ordnung. Einschalten geht unter Alles → „Einführung & Tempo“.');weiter()})})}}

/* ---------- Widget, Erklärung, Tippen ---------- */
WG.eingang={t:'Papier-Stapel',ic:'stack',mod:'papier',sz:['b','k'],auto:1,d:'Zeigt, wie viele abfotografierte Blätter noch warten. Ein Tipp öffnet den Stapel.',r(){const n=stapel().length;if(!n)return'';const g=stGrenze(),h=stHeute(),satt=!!g&&h.n>=g;
  return wgRow({ic:'stack',l:'Papier-Stapel',v:n===1?'Ein Blatt wartet':`${n} Blätter warten`,s:satt?'Für heute geschafft – der Rest wartet.':g?`Heute noch ${g-h.n}, eins nach dem anderen.`:'Blatt für Blatt durchgehen.',act:'stapelAuf'})}};
if(typeof EIN==='object')EIN.stapel={s:['Papiere nacheinander fotografieren – ohne etwas einzutippen.','Später gehst du sie Blatt für Blatt durch. Kleinkram liest jedes Blatt und schlägt vor, was zu tun ist.','Im langsamen Tempo sind es höchstens drei Blätter am Tag. Nichts läuft weg.'],los:['Stapel öffnen']};
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;
 if(el.dataset.act==='stapel')fnOpen('stapel');else if(el.dataset.act==='stapelAuf')stapelSheet()});
