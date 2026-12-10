// Umschaltung der Texterkennung, geprüft in einer nachgestellten App-Umgebung:
// Capacitor wird vorgetäuscht, „Googles Texterkennung“ ist eine Attrappe, die eine gespeicherte Lesung zurückgibt.
// Kleinkrams eigene Texterkennung läuft dabei echt. Das ersetzt keinen Test auf dem Handy – es prüft nur die Schaltlogik.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const WWW=path.join(__dirname,'..','www');
let ok=0,bad=0;const T=(c,m,x)=>{if(c){ok++;console.log('✓ '+m)}else{bad++;console.log('✗ '+m+(x!==undefined?' → '+JSON.stringify(x).slice(0,400):''))}};
const GOOGLE=JSON.parse(fs.readFileSync(path.join(__dirname,'e2e-foto','zwei-banken.json')));
const FOTO=path.join(__dirname,'foto','zwei-banken.jpg');
(async()=>{const b=await chromium.launch();
 const seite=async(opt={})=>{const ctx=await b.newContext({viewport:{width:400,height:860},serviceWorkers:'block',timezoneId:'Europe/Berlin'});const p=await ctx.newPage();p.errs=[];p.fremd=[];
  p.on('pageerror',e=>{if(!/nicht verfügbar/.test(e.message))p.errs.push(e.message)});
  p.on('request',q=>{const u=q.url();if(!u.startsWith('http://localhost:8123')&&!u.startsWith('blob:')&&!u.startsWith('data:'))p.fremd.push(u)});
  if(opt.app!==false){
   // die Zeile, die Capacitor erkennt, durch die Attrappe ersetzen
   await p.route('**/js/01-grundlagen.js',r=>{const s=fs.readFileSync(path.join(WWW,'js/01-grundlagen.js'),'utf8');const a=s.indexOf('const CAP=(()=>'),e=s.indexOf('\n',a);if(a<0)return r.abort();r.fulfill({body:s.slice(0,a)+'const CAP=window.__CAP;'+s.slice(e),contentType:'text/javascript'})});
   await p.addInitScript(z=>{window.__g=0;window.__zeilen=z;window.__CAP={Plugins:{Texterkennung:{erkennen:async()=>{window.__g++;if(window.__gAus)throw new Error('aus');return JSON.parse(JSON.stringify(window.__zeilen))}},Scan:{begradigen:async()=>({gefunden:false})}}}},GOOGLE)}
  if(opt.ohneEigene)await p.route('**/lib/tess/**',r=>r.abort());
  await p.goto('http://localhost:8123/');await p.waitForTimeout(800);await p.evaluate(()=>{const s=document.getElementById('setupScr');s&&s.remove();S.set.setupDone=true;save();UI.abl='belege';go('ablage')});return p};
 // liest das Testfoto mit ocrFull und gibt zurück, wer gelesen hat
 const lies=(p,vor)=>p.evaluate(async vor=>{if(vor)eval(vor);const bl=await(await fetch('/t/foto/zwei-banken.jpg')).blob();const im=await prepDoc(new File([bl],'x.jpg',{type:'image/jpeg'}));
   try{const r=await ocrFull(im);const d=parseInvoice(r);return{mit:r.mit,ersatz:!!r.ersatz,zeilen:r.lines.length,iban:d.iban||'',g:window.__g,tess:!!window.Tesseract}}catch(e){return{fehler:String(e&&e.message||e),g:window.__g}}},vor||'');

 // ---------- A) Schaltlogik ----------
 let p=await seite();
 T(await p.evaluate(()=>!!CAP&&ocrWahl()==='google'),'App, nichts eingestellt: Googles Texterkennung ist gewählt (wie bisher)');
 let r=await lies(p);T(r.mit==='google'&&!r.ersatz&&r.g===1&&!r.tess&&r.iban==='DE89370400440532013000','Standard: Google liest, die eigene wird gar nicht erst geladen',r);
 r=await lies(p,"S.set.ocr='eigen'");T(r.mit==='eigen'&&!r.ersatz&&r.g===1&&r.tess&&r.zeilen>20&&r.iban==='DE89370400440532013000','Schalter an: die eigene liest (Google wird nicht gefragt), IBAN stimmt',r);
 r=await lies(p,"S.set.ocr='google';OCRMIT='eigen'");T(r.mit==='eigen'&&r.g===1,'Vergleichen: erzwungen liest die eigene, obwohl Google eingestellt ist',r);
 r=await lies(p,"OCRMIT=null");T(r.mit==='google'&&r.g===2,'Danach liest wieder die eingestellte',r);
 r=await lies(p,"window.__gAus=true");T(r.mit==='eigen'&&r.ersatz&&r.iban==='DE89370400440532013000','Google fällt aus: die eigene springt ein und meldet das',r);
 // Plan scannen nutzt dieselbe Wahl
 let pl=await p.evaluate(async()=>{window.__gAus=false;S.set.ocr='google';const bl=await(await fetch('/t/foto/zwei-banken.jpg')).blob();const im=await prepDoc(new File([bl],'x.jpg',{type:'image/jpeg'}));const cv=canvasOf(im,2400);const g0=window.__g;const a=await plRecognize(cv);const g1=window.__g;S.set.ocr='eigen';const e=await plRecognize(cv);return{a:a.length,ga:g1-g0,e:e.length,ge:window.__g-g1}});
 T(pl.a===GOOGLE.lines.length&&pl.ga===1&&pl.e>10&&pl.ge===0,'Plan scannen: liest mit der gewählten Texterkennung',pl);
 T(!p.errs.length,'Keine Fehler in der Seite (Schaltlogik)',p.errs);await p.context().close();

 // ---------- B) eigene Texterkennung lässt sich nicht laden ----------
 p=await seite({ohneEigene:true});
 r=await lies(p,"S.set.ocr='eigen'");T(r.mit==='google'&&r.ersatz&&r.iban==='DE89370400440532013000','Eigene fällt aus: Google springt ein und meldet das',r);
 r=await lies(p,"S.set.ocr='eigen';window.__gAus=true");T(!!r.fehler,'Beide fallen aus: sauberer Fehler statt Hänger',r);
 pl=await p.evaluate(async()=>{window.__gAus=false;S.set.ocr='eigen';const bl=await(await fetch('/t/foto/zwei-banken.jpg')).blob();const im=await prepDoc(new File([bl],'x.jpg',{type:'image/jpeg'}));const a=await plRecognize(canvasOf(im,2400));return a.length});
 T(pl===GOOGLE.lines.length,'Plan scannen: eigene fällt aus → Google liest',pl);await p.context().close();

 // ---------- C) Oberfläche in der App ----------
 p=await seite();
 const sheetText=()=>p.evaluate(()=>document.querySelector('#sheetHost').textContent);
 await p.evaluate(()=>genSheet());T(await p.evaluate(()=>{const t=document.getElementById('setOcr');return !!t&&!t.checked}),'Mehr → Allgemein: Schalter „Eigene Texterkennung statt Googles“ ist da und aus');
 await p.evaluate(()=>document.getElementById('setOcr').click());T(await p.evaluate(()=>S.set.ocr==='eigen'&&JSON.parse(localStorage.getItem('kleinkram-v1')).set.ocr==='eigen'),'Schalter an → gespeichert');
 await p.evaluate(()=>document.getElementById('setOcr').click());T(await p.evaluate(()=>S.set.ocr==='google'),'Schalter aus → wieder Google');
 await p.evaluate(()=>{closeSheet();UI.abl='belege';go('ablage')});
 await p.setInputFiles('#scanInputG',FOTO);await p.waitForFunction(()=>{const h=document.querySelector('#sheetHost h2');return h&&h.textContent==='Rechnung prüfen'},null,{timeout:90000});
 let tx=await sheetText();T(tx.includes('Gelesen mit Googles Texterkennung.')&&await p.evaluate(()=>{const o=document.getElementById('iOcr');return !!o&&o.textContent==='Mit Kleinkrams eigener Texterkennung neu lesen'&&!!o.closest('details')}),'Prüf-Fenster: unter „Erkannter Text“ steht, wer gelesen hat, und der Knopf zum Vergleichen');
 T((await p.inputValue('#iI')).replace(/\s/g,'')==='DE89370400440532013000','IBAN aus der Google-Lesung steht im Feld');
 await p.evaluate(()=>document.getElementById('iOcr').click());
 await p.waitForFunction(()=>{const h=document.querySelector('#sheetHost h2');return h&&h.textContent==='Rechnung prüfen'&&document.querySelector('#sheetHost').textContent.includes('Gelesen mit Kleinkrams eigener Texterkennung.')},null,{timeout:120000});
 T(await p.evaluate(()=>{const o=document.getElementById('iOcr');return !!o&&o.textContent==='Mit Googles Texterkennung neu lesen'&&OCRMIT===null&&S.set.ocr==='google'}),'Neu gelesen mit der eigenen; Knopf bietet jetzt Google an; Einstellung bleibt, wie sie war');
 T((await p.inputValue('#iI')).replace(/\s/g,'')==='DE89370400440532013000'&&await p.inputValue('#iP')==='Elektro Brenner GmbH'&&await p.inputValue('#iA')==='487.9','Eigene Lesung: Empfänger, IBAN, Betrag stimmen',[await p.inputValue('#iP'),await p.inputValue('#iI'),await p.inputValue('#iA')]);
 T(await p.evaluate(()=>S.docs.length===0),'Durchs Vergleichen wurde nichts abgelegt');
 await p.click('#iS');await p.waitForTimeout(400);T(await p.evaluate(async()=>S.docs.length===1&&S.docs[0].hasImg&&!!(await IDB.get(S.docs[0].id))),'Ablegen danach: Rechnung und Foto sind gespeichert');
 // ein Prüf-Fenster mit einem ANDEREN Bild (z. B. aus „Belege in Fotos finden“) darf nicht das Foto des letzten Scans neu lesen oder zuschneiden
 const PIX='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
 await p.evaluate(px=>{sheetClose=null;closeSheet();invoiceSheet({payee:'Fremd GmbH',amount:5,raw:'Text',ocrMit:'google'},px,'ocr')},PIX);
 T(await p.evaluate(()=>document.querySelector('#sheetHost h2').textContent==='Rechnung prüfen'&&!document.getElementById('iCrop')&&!document.getElementById('iOcr')),'Fremdes Bild im Prüf-Fenster: kein „Zuschnitt ändern“, kein „neu lesen“ (würde sonst den alten Scan nehmen)');
 await p.evaluate(()=>{sheetClose=null;closeSheet()});
 // Plus → Foto: dort gibt es Zuschnitt und Vergleich jetzt auch, und zwar für genau dieses Foto
 await p.evaluate(async()=>{const bl=await(await fetch('/t/foto/factoring.jpg')).blob();smartPhoto(new File([bl],'x.jpg',{type:'image/jpeg'}))});
 await p.waitForFunction(()=>{const h=document.querySelector('#sheetHost h2');return h&&h.textContent==='Rechnung prüfen'},null,{timeout:90000});
 T(await p.evaluate(()=>!!document.getElementById('iCrop')&&!!document.getElementById('iOcr')&&document.querySelector('#sheetHost').textContent.includes('Gelesen mit Googles Texterkennung.')),'Plus → Foto: Zuschnitt ändern und Vergleichs-Knopf sind da');
 await p.evaluate(()=>document.getElementById('iCrop').click());await p.waitForSelector('.crop-full',{timeout:20000});
 T(await p.evaluate(()=>{const o=LASTSCAN.ims[0];return !!o&&!!(o._src||o)}),'Plus → Foto: der Ecken-Bildschirm öffnet mit dem Foto dieses Scans');await p.click('#crX');await p.waitForTimeout(300);
 T(await p.evaluate(()=>document.querySelector('#sheetHost h2').textContent==='Rechnung prüfen'),'Abbrechen beim Zuschneiden → zurück im Prüf-Fenster');await p.evaluate(()=>{sheetClose=null;closeSheet()});
 T(!p.errs.length,'Keine Fehler in der Seite (Oberfläche)',p.errs);T(!p.fremd.length,'Kein Abruf bei fremden Servern',p.fremd.slice(0,3));await p.context().close();

 // ---------- D) Browser (Web-App): alles wie bisher ----------
 p=await seite({app:false});
 T(await p.evaluate(()=>!CAP&&ocrWahl()==='eigen'),'Web-App: es gibt nur die eigene Texterkennung');
 await p.evaluate(()=>genSheet());T(await p.evaluate(()=>!document.getElementById('setOcr')),'Web-App: kein Schalter (nichts umzuschalten)');await p.evaluate(()=>{closeSheet();UI.abl='belege';go('ablage')});
 await p.setInputFiles('#scanInputG',FOTO);await p.waitForFunction(()=>{const h=document.querySelector('#sheetHost h2');return h&&h.textContent==='Rechnung prüfen'},null,{timeout:120000});
 T(await p.evaluate(()=>!document.getElementById('iOcr'))&&!(await p.evaluate(()=>document.querySelector('#sheetHost').textContent)).includes('Gelesen mit'),'Web-App: kein Vergleichs-Knopf im Prüf-Fenster');
 T(await p.evaluate(()=>!!document.getElementById('iCrop')),'Web-App: „Zuschnitt ändern“ ist beim eigenen Scan da');
 await p.evaluate(px=>{sheetClose=null;closeSheet();invoiceSheet({payee:'Fremd GmbH',amount:5,raw:'Text'},px,'ocr')},'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==');
 T(await p.evaluate(()=>!document.getElementById('iCrop')),'Web-App: fremdes Bild im Prüf-Fenster → kein „Zuschnitt ändern“');await p.evaluate(()=>{sheetClose=null;closeSheet()});
 T(!p.errs.length,'Keine Fehler in der Seite (Web-App)',p.errs);await p.context().close();
 console.log(`\n${ok} ok, ${bad} Fehler`);await b.close();process.exitCode=bad?1:0})().catch(e=>{console.log('ABBRUCH',e.message);process.exit(1)});
