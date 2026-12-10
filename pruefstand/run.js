const fs=require('fs'),vm=require('vm');const D=require('./docs.js');
const ctx={process,S:{set:{me:{}},docs:[],tax:{}},console,URL,Math,Date,JSON};vm.createContext(ctx);vm.runInContext("var iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');var pad=n=>String(n).padStart(2,'0');var P=s=>new Date(s+'T12:00');var today=()=>'2026-12-10';var eur=n=>n.toFixed(2);var addDays=(s,n)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return iso(d)};var objs=()=>[];if(process.env.DBG)var DEBUGPAY=1;var isRented=()=>false;var isRentedDoc=()=>false;",ctx);
const src=fs.readFileSync(require('path').join(__dirname,'..','www/js/04-rechnungen-steuer.js'),'utf8');
vm.runInContext(src.replace(/^const /gm,'var ').replace(/^let /gm,'var '),ctx);
let ok=0,bad=0;const only=process.argv[2]&&process.argv[2]!=='-'?process.argv[2]:null;const DIR=process.argv[3]||'img';
for(const d of D){if(only&&d.id!==only)continue;const inp=JSON.parse(fs.readFileSync(`${DIR}/${d.id}.json`));const r=ctx.parseInvoice(inp);const e=d.exp;const errs=[];
 if(!e.iban.includes(r.iban||''))errs.push(`IBAN ${r.iban||'–'} (erwartet ${e.iban[0]||'keine'})`);
 if(e.iban.length>1&&e.iban[0]&&!e.lastschrift){const miss=e.iban.filter(x=>x&&!(r.alts.iban||[]).includes(x));if(miss.length)errs.push('fehlende weitere IBAN: '+miss.join(','))}
 if(e.notIban&&e.notIban.includes(r.iban))errs.push('eigene IBAN gewählt');
 if(e.payee&&!e.payee.test(r.payee||''))errs.push(`Empfänger „${r.payee}“`);
 if(e.noPayee&&r.payee)errs.push(`Empfänger erfunden „${r.payee}“`);
 if(e.empty&&r.payee&&!e.noPayee&&d.id!=='kein-beleg-brief')errs.push(`Empfänger erfunden „${r.payee}“`);
 if(!e.amountAny&&Math.abs((r.amount||0)-e.amount)>.005)errs.push(`Betrag ${r.amount} (erwartet ${e.amount})`);
 if(e.empty&&(r.due||r.ref))errs.push(`erfunden: Frist ${r.due||'–'} / Zweck ${r.ref||'–'}`);
 if(e.lastschrift&&!r.lastschrift)errs.push('Lastschrift nicht erkannt');
 if(errs.length){bad++;console.log('✗ '+d.id+': '+errs.join(' | '))}else{ok++;console.log('✓ '+d.id+`  → ${r.payee||'–'} · ${r.iban||'–'} · ${r.amount||'–'}`)}
 if(only)console.log(JSON.stringify({payee:r.payee,iban:r.iban,alts:r.alts,amount:r.amount,due:r.due,ref:r.ref},null,1))}
console.log(`\n${ok} ok, ${bad} Fehler`);
