// Ende-zu-Ende im echten Browser: Foto → Aufbereitung der App → Texterkennung der App (Tesseract, lokal) → Auslesen → Vergleich mit dem Soll
const {chromium}=require('playwright');const fs=require('fs');const D=require('./docs.js');
const dir=process.argv[2]||'foto',ext=process.argv[3]||'jpg',only=(process.argv[4]||'').split(',').filter(Boolean);const MODE=process.argv[5]||'auto';const ECK=fs.existsSync('ecken.json')?JSON.parse(fs.readFileSync('ecken.json')):{};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:400,height:860},serviceWorkers:'block'});const p=await ctx.newPage();const errs=[],ext3=[];p.on('pageerror',e=>errs.push(e.message));
 p.on('request',q=>{const u=q.url();if(!u.startsWith('http://localhost:8123')&&!u.startsWith('blob:')&&!u.startsWith('data:'))ext3.push(u)});
 await ctx.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
 await p.goto('http://localhost:8123/');await p.waitForTimeout(600);await p.evaluate(()=>{const s=document.getElementById('setupScr');s&&s.remove()});
 let ok=0,bad=0;const out=[];
 for(const d of D){if(only.length&&!only.includes(d.id))continue;const t0=Date.now();
  const r=await p.evaluate(async([u,quad,mode])=>{const bl=await (await fetch(u)).blob();const file=new File([bl],'x.jpg',{type:bl.type});const im0=await loadImg(file);const fd=docFind(im0);let im,wie=fd.sure?'erkannt':(fd.doc?'nur aufbereitet':'roh');
   if(!fd.sure&&quad&&mode==='crop'){const cv=docFlat(im0,quad);im=await loadImgSrc(cv.toDataURL('image/jpeg',.9));im._gerade=true;wie='Ecken vom Nutzer'}else im=await prepDoc(file);const pg=await ocrFull(im);const d=parseInvoice(ocrJoin([pg]));const vor=d.iban;await ibanNachlesen(d,[pg],[im]);
   return{wie,keinBeleg:!!d.keinBeleg,pg:{text:pg.text,lines:pg.lines,width:pg.width,height:pg.height},try:d.ibanTry||null,iban:d.iban||'',payee:d.payee||'',amount:d.amount||0,alts:d.alts.iban,due:d.due||'',ref:d.ref||'',lastschrift:!!d.lastschrift,note:d.ibanNote||'',zoom:!vor&&!!d.iban,raw:d.ibanRaw||'',gerade:!!im._gerade,zeilen:pg.lines.length}},[`/t/${dir}/${d.id}.${ext}`,ECK[d.id]||null,MODE]);
  fs.mkdirSync(`e2e-${dir}`,{recursive:true});fs.writeFileSync(`e2e-${dir}/${d.id}.json`,JSON.stringify(r.pg));delete r.pg;
  const e=d.exp,er=[];if(!e.iban.includes(r.iban))er.push(`IBAN ${r.iban||'–'} (Soll ${e.iban[0]||'keine'})`);if(e.notIban&&e.notIban.includes(r.iban))er.push('eigene IBAN gewählt');
  if(e.payee&&!new RegExp(e.payee.source,'i').test(r.payee))er.push(`Empfänger „${r.payee}“`);if((e.noPayee||e.empty&&!e.payee)&&r.payee)er.push(`Empfänger erfunden „${r.payee}“`);
  if(!e.amountAny&&Math.abs(r.amount-e.amount)>.005)er.push(`Betrag ${r.amount} (Soll ${e.amount})`);if(e.empty&&(r.due||r.ref||r.raw))er.push(`erfunden: ${r.due} ${r.ref} ${r.raw}`);if(e.lastschrift&&!r.lastschrift)er.push('Lastschrift nicht erkannt');
  const s=Math.round((Date.now()-t0)/1000);if(er.length){bad++;console.log(`✗ ${d.id} (${s}s, ${r.wie}): ${er.join(' | ')}`)}else{ok++;console.log(`✓ ${d.id} (${s}s, ${r.wie})${r.zoom?' [IBAN im 2. Lesen]':''}  → ${r.payee||'–'} · ${r.iban||'–'} · ${r.amount||'–'}`)}out.push(Object.assign({id:d.id},r))}
 fs.writeFileSync(`e2e-${dir}-${MODE}.json`,JSON.stringify(out,null,1));console.log(`\n${ok} ok, ${bad} Fehler · Seitenfehler: ${JSON.stringify(errs)} · fremde Server: ${ext3.length?ext3.slice(0,3).join(', '):'keine'}`);await b.close()})().catch(e=>{console.log('ABBRUCH',e.message);process.exit(1)});
