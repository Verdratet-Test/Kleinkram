// Strenge Gegenprobe: Der Empfänger muss dem Soll-Namen GENAU entsprechen (nicht nur ihn enthalten).
const fs=require('fs'),vm=require('vm');const D=require('./docs.js');
const ctx={process,S:{set:{me:{}},docs:[],tax:{}},console,URL,Math,Date,JSON};vm.createContext(ctx);vm.runInContext("var iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');var pad=n=>String(n).padStart(2,'0');var P=s=>new Date(s+'T12:00');var today=()=>'2026-12-10';var eur=n=>n.toFixed(2);var addDays=(s,n)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return iso(d)};var objs=()=>[];var isRented=()=>false;var isRentedDoc=()=>false;",ctx);
vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..','www/js/04-rechnungen-steuer.js'),'utf8').replace(/^const /gm,'var ').replace(/^let /gm,'var '),ctx);
/* weitere Schreibweisen, die genauso richtig sind (Name mit Berufsbezeichnung / vollständiger Rechtsform) */
const AUCH={'einzelunternehmer':['Malermeister Jürgen Faber'],'kunde-gmbh-absender-ohne':['Ingenieurbüro Tobias Hahn'],'kontoinhaber-abweichend':['Brenner Service UG (haftungsbeschränkt)'],'erstattung-eigene-iban':['Energie Südwest AG'],'englisch':['Nordic Tools Ltd.'],'kanzlei-partg':['Keller & Partner Steuerberater PartG mbB'],'inhaber-versalien':['Lang Haustechnik','Peter Lang']};
let GES=0;
for(const DIR of process.argv.slice(2)){let ok=0,bad=0;console.log('== '+DIR);
 for(const d of D){if(!d.exp.payee)continue;const r=ctx.parseInvoice(JSON.parse(fs.readFileSync(`${DIR}/${d.id}.json`)));const re=new RegExp('^(?:'+d.exp.payee.source+')$',d.exp.payee.flags);
  if(new RegExp(re.source,'i').test(r.payee||'')||(AUCH[d.id]||[]).includes(r.payee||''))ok++;else{bad++;console.log(`  ✗ ${d.id}: „${r.payee}“   Soll ${d.exp.payee}`)}}
 console.log(`  genau gleich: ${ok}, abweichend: ${bad}`);GES+=bad}
process.exitCode=GES?1:0;
