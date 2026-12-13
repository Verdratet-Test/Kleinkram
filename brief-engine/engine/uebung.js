const D=require('./data.js');Object.assign(global,D);const M=require('./muster.js');Object.assign(global,M);
const E=require('./engine.js');const V=require('./vergleich.js');const Z=require('./zusatzbriefe.js');
const r=V.auswerten(Z,b=>E.ergebnis(E.analysieren(b.text,new Date(2026,11,13))),'Claude');
console.log('Übungsbriefe:', JSON.stringify(r.sum));
for(const d of r.details){const s=d.punkte.filter(x=>x.s!=='richtig');if(s.length)console.log(' ',d.id,d.ergebnis.briefart,s.map(x=>x.s.toUpperCase()+' '+x.name+': soll '+JSON.stringify(x.soll)+' ist '+JSON.stringify(x.ist)).join(' | '))}
module.exports=r;
