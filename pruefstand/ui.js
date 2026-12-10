// Bedien-Test: GiroCode erzeugen, danach ablegen / für die Steuer ablegen; nichts geht verloren, nichts wird stillschweigend verworfen
const {chromium}=require('playwright');
let ok=0,bad=0;const T=(c,m,x)=>{if(c){ok++;console.log('✓ '+m)}else{bad++;console.log('✗ '+m+(x!==undefined?' → '+JSON.stringify(x).slice(0,400):''))}};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:400,height:860},serviceWorkers:'block',timezoneId:'Europe/Berlin'});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await ctx.route(/^https?:\/\/(?!localhost)/,r=>r.abort());await p.goto('http://localhost:8123/');await p.waitForTimeout(600);
 await p.evaluate(()=>{const s=document.getElementById('setupScr');s&&s.remove();S.set.setupDone=true;save();go('ablage')});
 const open=()=>p.evaluate(()=>{const c=document.createElement('canvas');c.width=300;c.height=420;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,300,420);g.fillStyle='#111';g.font='20px sans-serif';g.fillText('Rechnung 2026-1184',20,60);window.__img=c.toDataURL('image/jpeg',.8);
   invoiceSheet({payee:'Elektro Brenner GmbH',iban:'DE89370400440532013000',amount:487.9,ref:'RE 2026-1184',due:'2026-12-17',alts:{amount:[],iban:[]},src:{},raw:'Rechnung …'},window.__img,'ocr')});
 const sheetTitle=()=>p.evaluate(()=>{const h=document.querySelector('#sheetHost h2');return h?h.textContent:''});
 // 1. GiroCode → X → zurück bei der Rechnung, Foto und Daten noch da
 await open();await p.click('#iQR');T(await sheetTitle()==='GiroCode'&&await p.isVisible('.qr svg'),'GiroCode wird erzeugt');
 T(await p.isVisible('#gS')&&(await p.textContent('#gS')).includes('Rechnung ablegen'),'Im GiroCode-Fenster gibt es „Rechnung ablegen“');
 T(await p.isVisible('text=Auch für die Steuer ablegen'),'… und „Auch für die Steuer ablegen“');
 await p.click('#sheetHost .sheet-x');await p.waitForTimeout(150);
 T(await sheetTitle()==='Rechnung prüfen'&&await p.inputValue('#iP')==='Elektro Brenner GmbH'&&await p.isVisible('.preview-img'),'X im GiroCode → zurück zur Rechnung, Foto und Daten sind noch da');
 // 2. Zurück-Taste
 await p.click('#iQR');await p.evaluate(()=>onBack());await p.waitForTimeout(150);T(await sheetTitle()==='Rechnung prüfen'&&await p.inputValue('#iA')==='487.9','Zurück-Taste im GiroCode → zurück zur Rechnung');
 // 3. Herunterwischen/Hintergrund
 await p.click('#iQR');await p.evaluate(()=>closeSheet());await p.waitForTimeout(150);T(await sheetTitle()==='Rechnung prüfen','Schließen auf anderem Weg → zurück zur Rechnung');
 T(await p.evaluate(()=>S.docs.length)===0,'Bis hier nichts abgelegt und nichts verloren');
 // 4. Aus dem GiroCode für die Steuer ablegen
 await p.click('#iQR');await p.click('text=Auch für die Steuer ablegen');await p.click('[data-tax="handwerker"]');await p.waitForTimeout(250);
 const d1=await p.evaluate(async()=>{const d=S.docs[0];return d?{tax:d.taxType,has:d.hasImg,img:!!(await IDB.get(d.id)),payee:d.payee,iban:d.iban,amount:d.amount,task:S.tasks.some(t=>t.docId===d.id),open:!!document.querySelector('#sheetHost').innerHTML}:null});
 T(d1&&d1.tax==='handwerker'&&d1.has&&d1.img&&d1.payee==='Elektro Brenner GmbH'&&d1.task&&!d1.open,'Aus dem GiroCode „für die Steuer ablegen“: Rechnung + Foto gespeichert, Steuerart gesetzt, Aufgabe angelegt',d1);
 T(await p.evaluate(()=>{const t=taxYear(new Date().getFullYear());return JSON.stringify(t).includes('Elektro Brenner')||S.docs.some(d=>d.taxType==='handwerker'&&d.year==new Date().getFullYear())}),'Die Rechnung steht im Steuer-Jahr');
 // 5. Aus dem GiroCode normal ablegen
 await open();await p.click('#iQR');await p.click('#gS');await p.waitForTimeout(250);
 T(await p.evaluate(async()=>S.docs.length===2&&S.docs[1].taxType==='none'&&!!(await IDB.get(S.docs[1].id))),'Aus dem GiroCode „Rechnung ablegen“: gespeichert mit Foto');
 // 6. Steuerart schon gewählt → Knopf zeigt sie
 await open();await p.selectOption('#iX','haushalt');await p.click('#iQR');T((await p.textContent('#gS')).includes('Haushaltsnahe'),'Schon gewählte Steuerart steht auf dem Ablegen-Knopf');await p.click('#gB');await p.waitForTimeout(150);
 T(await p.inputValue('#iX')==='haushalt','„Zurück zur Rechnung“ behält die Eingaben');
 // 7. Neue Rechnung schließen ohne Ablegen → Nachfrage
 await p.click('#sheetHost .sheet-x');await p.waitForTimeout(200);T(await sheetTitle()==='Rechnung nicht abgelegt','X bei neuer Rechnung fragt nach, statt Foto und Daten wegzuwerfen');
 await p.click('#cNo');await p.waitForTimeout(150);T(await sheetTitle()==='Rechnung prüfen'&&await p.inputValue('#iX')==='haushalt'&&await p.isVisible('.preview-img'),'„Abbrechen“ → Rechnung ist wieder da');
 await p.click('#sheetHost .sheet-x');await p.waitForTimeout(200);await p.click('#cOk');await p.waitForTimeout(150);T(await p.evaluate(()=>S.docs.length===2&&!document.querySelector('#sheetHost').innerHTML),'„Verwerfen“ → nichts gespeichert');
 // 8. Ungültige IBAN wird nicht still abgelegt
 await open();await p.fill('#iI','DE89 3704 0044 0532 0130 01');await p.click('#iS');await p.waitForTimeout(200);T(await p.evaluate(()=>S.docs.length===2)&&await sheetTitle()==='Rechnung prüfen','Ungültige IBAN: wird nicht abgelegt (Hinweis)');
 await p.fill('#iI','');await p.click('#iS');await p.waitForTimeout(200);T(await p.evaluate(()=>S.docs.length===3&&S.docs[2].iban===''),'Ohne IBAN ablegen geht');
 // 9. Bestehende Rechnung: GiroCode → Speichern, Foto bleibt
 const id=await p.evaluate(()=>S.docs[0].id);await p.evaluate(id=>docSheet(id),id);await p.waitForSelector('#iQR');await p.fill('#iR','Geändert 123');await p.click('#iQR');T((await p.textContent('#gS')).trim().startsWith('Speichern'),'Bestehende Rechnung: GiroCode bietet „Speichern“');
 await p.click('#gS');await p.waitForTimeout(250);T(await p.evaluate(async id=>{const d=S.docs.find(x=>x.id===id);return d.ref==='Geändert 123'&&d.hasImg&&!!(await IDB.get(id))&&S.docs.length===3},id),'Gespeichert – das Foto ist weiterhin da');
 // 10. Kein Beleg
 await p.evaluate(()=>invoiceSheet({raw:'Mittagstisch diese Woche Montag Linsen'},window.__img,'',undefined,'keinbeleg'));T(await p.isVisible('text=Das sieht nicht nach einer Rechnung aus')&&await p.inputValue('#iP')===''&&await p.inputValue('#iA')==='','Kein Beleg: klarer Hinweis, nichts ausgefüllt');
 await p.click('#iAsDoc');await p.waitForTimeout(200);T(await sheetTitle()==='Dokument ablegen'&&await p.isVisible('#dI'),'„Als Dokument ablegen“ übernimmt das Foto');await p.evaluate(()=>closeSheet());
 // 11. Hinweise zu IBAN/Empfänger
 await p.evaluate(()=>invoiceSheet({payee:'Rhein Factoring GmbH',payeeNote:'Laut Rechnung ist an diese Firma zu zahlen (Forderung abgetreten)',iban:'',ibanRaw:'DE8937040044053201300',ibanNote:'Die IBAN war nicht sicher lesbar (Prüfziffer passt nicht). Bitte mit dem Ausschnitt vergleichen und korrigieren',amount:10,alts:{amount:[],iban:[]},src:{}},null,'ocr'));
 T(await p.isVisible('text=Forderung abgetreten')&&await p.isVisible('text=nicht sicher lesbar')&&(await p.inputValue('#iI')).replace(/\s/g,'')==='DE8937040044053201300'&&await p.isVisible('text=Prüfziffer passt nicht'),'Unsichere IBAN: Lesung steht drin, rot markiert, mit Hinweis');
 await p.screenshot({path:'ui-iban.png'});await p.evaluate(()=>{sheetClose=null;closeSheet()});
 T(errs.length===0,'Keine Fehler in der Seite',errs);console.log(`\n${ok} ok, ${bad} Fehler`);await b.close()})().catch(e=>{console.log('ABBRUCH',e.message);process.exit(1)});
