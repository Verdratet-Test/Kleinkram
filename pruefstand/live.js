// Gegenprobe an der echten Web-App bei Cloudflare: Foto → Aufbereitung → Texterkennung (von Kleinkram selbst geladen) → Auslesen
const {chromium}=require('playwright');const fs=require('fs');const B='https://kleinkram.verdrahtet-feedback.workers.dev';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:400,height:860},serviceWorkers:'block'});const p=await ctx.newPage();const errs=[],fremd=[];p.on('pageerror',e=>errs.push(e.message));
 p.on('request',q=>{const u=q.url();if(!u.startsWith(B)&&!u.startsWith('blob:')&&!u.startsWith('data:'))fremd.push(u)});
 await p.goto(B+'/');await p.waitForTimeout(1200);await p.evaluate(()=>{const s=document.getElementById('setupScr');s&&s.remove()});
 for(const id of process.argv.slice(2)){const b64=fs.readFileSync(`foto/${id}.jpg`).toString('base64');const t0=Date.now();
  const r=await p.evaluate(async b64=>{const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);const file=new File([u],'x.jpg',{type:'image/jpeg'});const im=await prepDoc(file);const pg=await ocrFull(im);const d=parseInvoice(ocrJoin([pg]));await ibanNachlesen(d,[pg],[im]);return{payee:d.payee||'',iban:d.iban||'',amount:d.amount||0,kein:!!d.keinBeleg,zeilen:pg.lines.length}},b64);
  console.log(`${id} (${Math.round((Date.now()-t0)/1000)}s): ${JSON.stringify(r)}`)}
 console.log('Seitenfehler:',JSON.stringify(errs),'· fremde Server:',fremd.length?[...new Set(fremd.map(u=>new URL(u).host))].join(', '):'keine');await b.close()})().catch(e=>{console.log('ABBRUCH',e.message);process.exit(1)});
