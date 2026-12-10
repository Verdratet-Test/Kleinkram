// Ganzer Ablauf mit echter Datei-Auswahl: Foto → (Ecken setzen) → Lesen → Prüf-Fenster → Zuschnitt ändern → Ablegen
const {chromium}=require('playwright');const fs=require('fs');
let ok=0,bad=0;const T=(c,m,x)=>{if(c){ok++;console.log('✓ '+m)}else{bad++;console.log('✗ '+m+(x!==undefined?' → '+JSON.stringify(x).slice(0,400):''))}};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:400,height:860},serviceWorkers:'block',timezoneId:'Europe/Berlin'});const p=await ctx.newPage();const errs=[],fremd=[];p.on('pageerror',e=>errs.push(e.message));
 p.on('request',q=>{const u=q.url();if(!u.startsWith('http://localhost:8123')&&!u.startsWith('blob:')&&!u.startsWith('data:'))fremd.push(u)});
 await p.goto('http://localhost:8123/');await p.waitForTimeout(600);await p.evaluate(()=>{const s=document.getElementById('setupScr');s&&s.remove();S.set.setupDone=true;save();UI.abl='belege';go('ablage')});
 const title=()=>p.evaluate(()=>{const h=document.querySelector('#sheetHost h2');return h?h.textContent:''});
 const waitSheet=async(t,ms=90000)=>{await p.waitForFunction(t=>{const h=document.querySelector('#sheetHost h2');return h&&h.textContent===t},t,{timeout:ms})};
 // A) sicher erkanntes Foto: läuft ohne Rückfrage durch
 await p.setInputFiles('#scanInputG','foto/zwei-banken.jpg');await waitSheet('Rechnung prüfen');
 T(await p.inputValue('#iP')==='Elektro Brenner GmbH'&&(await p.inputValue('#iI')).replace(/\s/g,'')==='DE89370400440532013000'&&await p.inputValue('#iA')==='487.9','Foto vom Tisch: Empfänger, IBAN, Betrag stimmen',[await p.inputValue('#iP'),await p.inputValue('#iI'),await p.inputValue('#iA')]);
 T(await p.isVisible('text=2 Bankverbindungen'),'Hinweis: zwei Bankverbindungen auf der Rechnung');T((await p.$$('[data-ib]')).length>=1,'Die zweite IBAN steht zur Auswahl');
 T(await p.isVisible('.src-crop'),'Fundstellen werden als Foto-Ausschnitt gezeigt');await p.screenshot({path:'flow-pruefen.png'});
 // B) Zuschnitt ändern → Ecken-Bildschirm → Übernehmen → neu gelesen
 await p.click('#iCrop');await p.waitForSelector('.crop-full');T(await p.isVisible('.crop-area canvas')&&(await p.$$('.crop-area i')).length===4,'„Zuschnitt ändern“ öffnet den Ecken-Bildschirm mit 4 Griffen');
 const h0=await p.locator('.crop-area i').first().boundingBox();await p.mouse.move(h0.x+24,h0.y+24);await p.mouse.down();await p.mouse.move(h0.x+34,h0.y+30,{steps:4});await p.mouse.up();await p.screenshot({path:'flow-crop.png'});
 await p.click('#crO');await waitSheet('Rechnung prüfen');T(await p.inputValue('#iP')==='Elektro Brenner GmbH'&&await p.inputValue('#iA')==='487.9','Nach neuem Zuschnitt wird neu gelesen',[await p.inputValue('#iP'),await p.inputValue('#iA')]);
 // C) Abbrechen im Ecken-Bildschirm → zurück zur Rechnung
 await p.click('#iCrop');await p.waitForSelector('.crop-full');await p.click('#crX');await p.waitForTimeout(200);T(await title()==='Rechnung prüfen'&&await p.inputValue('#iA')==='487.9','Abbrechen beim Zuschneiden → Rechnung bleibt');
 await p.click('#iS');await p.waitForTimeout(300);T(await p.evaluate(async()=>S.docs.length===1&&S.docs[0].hasImg&&!!(await IDB.get(S.docs[0].id))),'Abgelegt mit (aufbereitetem) Foto');
 const kb=await p.evaluate(async()=>Math.round((await IDB.get(S.docs[0].id)).length/1024));T(kb>60&&kb<1500,'Foto-Größe vernünftig',kb+' KB');
 // D) nicht sicher erkanntes Foto (Papier, aber kein Untergrund-Kontrast): Ecken-Bildschirm kommt von selbst
 await p.setInputFiles('#scanInputG','foto/weg-hausverwaltung.jpg');await p.waitForSelector('.crop-full',{timeout:20000});T(await p.isVisible('text=nicht sicher erkannt'),'Unsicher erkanntes Blatt: Kleinkram fragt nach den Ecken');
 const E=JSON.parse(fs.readFileSync('ecken.json'))['weg-hausverwaltung'];
 // Ecken wie ein Nutzer auf die Blattecken ziehen
 const lay=await p.evaluate(()=>{const cv=document.querySelector('.crop-area canvas'),a=document.querySelector('.crop-area').getBoundingClientRect(),r=cv.getBoundingClientRect();return{x:r.left,y:r.top,w:r.width,h:r.height}});
 for(let i=0;i<4;i++){const hb=await p.locator('.crop-area i').nth(i).boundingBox();const tx=lay.x+E[i][0]/1800*lay.w,ty=lay.y+E[i][1]/2400*lay.h;await p.mouse.move(hb.x+24,hb.y+24);await p.mouse.down();await p.mouse.move(tx,ty,{steps:5});await p.mouse.up()}
 await p.screenshot({path:'flow-crop2.png'});await p.click('#crO');await waitSheet('Rechnung prüfen');
 T(await p.inputValue('#iP')==='WEG Gartenweg 12'&&(await p.inputValue('#iI')).replace(/\s/g,'')==='DE75512108001245126199'&&await p.inputValue('#iA')==='540','Nach dem Setzen der Ecken: Empfänger, IBAN, Betrag stimmen',[await p.inputValue('#iP'),await p.inputValue('#iI'),await p.inputValue('#iA')]);
 T(await p.isVisible('text=So steht der Kontoinhaber'),'Hinweis, warum dieser Empfänger gewählt wurde');await p.evaluate(()=>{sheetClose=null;closeSheet()});
 // E) leeres Blatt
 await p.setInputFiles('#scanInputG','foto/leer-schatten.jpg');await waitSheet('Rechnung prüfen');T(await p.inputValue('#iP')===''&&await p.inputValue('#iI')===''&&await p.inputValue('#iA')===''&&await p.isVisible('text=kaum Text'),'Leeres Blatt: nichts ausgefüllt, klarer Hinweis');await p.evaluate(()=>{sheetClose=null;closeSheet()});
 // F) kein Beleg (Speisekarte)
 await p.setInputFiles('#scanInputG','foto/kein-beleg-speisekarte.jpg');await Promise.race([waitSheet('Rechnung prüfen'),p.waitForSelector('.crop-full',{timeout:60000}).then(async()=>{await p.click('#crF');await p.click('#crO');await waitSheet('Rechnung prüfen')})]);
 T(await p.isVisible('text=Das sieht nicht nach einer Rechnung aus')&&await p.inputValue('#iA')==='','Speisekarte: als „keine Rechnung“ erkannt, kein Betrag erfunden');await p.evaluate(()=>{sheetClose=null;closeSheet()});
 // G) zwei Seiten aus der Galerie
 await p.setInputFiles('#scanInputG',['foto/kein-beleg-brief.jpg','foto/factoring.jpg']);await waitSheet('Rechnung prüfen',120000);T(await p.inputValue('#iP')==='Rhein Factoring GmbH'&&await p.inputValue('#iA')==='1249.5','Zwei Seiten auf einmal: Rechnung auf Seite 2 wird gelesen',[await p.inputValue('#iP'),await p.inputValue('#iA')]);
 T(await p.isVisible('text=Forderung abgetreten'),'Factoring-Hinweis wird angezeigt');
 T(errs.length===0,'Keine Fehler in der Seite',errs);T(fremd.length===0,'Kein einziger Abruf bei fremden Servern (auch keine Schriften mehr)',fremd.slice(0,3));
 console.log(`\n${ok} ok, ${bad} Fehler`);await b.close()})().catch(e=>{console.log('ABBRUCH',e.message);process.exit(1)});
