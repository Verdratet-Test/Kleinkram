// rendert die Test-Dokumente, liest sie mit Tesseract und baut Zeilen wie die Texterkennung im Handy (eine Zeile je Spaltenstück)
const {chromium}=require('playwright');const fs=require('fs'),cp=require('child_process');const ALLE=require('./docs.js');const nur=process.argv.slice(2);const D=nur.length?ALLE.filter(d=>nur.some(n=>d.id===n||d.id.startsWith(n))):ALLE;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1240,height:1754}});fs.mkdirSync('img',{recursive:true});
 for(const d of D){await p.setContent(d.html);await p.waitForTimeout(80);await p.screenshot({path:`img/${d.id}.png`})}await b.close();
 for(const d of D){const tsv=cp.execSync(`tesseract img/${d.id}.png - -l deu --psm 3 tsv 2>/dev/null`).toString().split('\n').slice(1).map(l=>l.split('\t')).filter(c=>c.length>=12&&c[0]==='5'&&c[11].trim()&&+c[10]>=0);
  const by={};tsv.forEach(c=>{const k=c[2]+'-'+c[3]+'-'+c[4];(by[k]=by[k]||[]).push({x:+c[6],y:+c[7],w:+c[8],h:+c[9],t:c[11],conf:+c[10],block:+c[2]})});
  const lines=[];Object.values(by).forEach(ws=>{ws.sort((a,b)=>a.x-b.x);let cur=[ws[0]];const flush=()=>{const x=Math.min(...cur.map(w=>w.x)),y=Math.min(...cur.map(w=>w.y)),x2=Math.max(...cur.map(w=>w.x+w.w)),y2=Math.max(...cur.map(w=>w.y+w.h));lines.push({text:cur.map(w=>w.t).join(' '),x,y,w:x2-x,h:y2-y,block:cur[0].block,conf:Math.round(cur.reduce((a,w)=>a+w.conf,0)/cur.length),pts:[x,y,x2,y,x2,y2,x,y2]})};
   for(let i=1;i<ws.length;i++){const g=ws[i].x-(ws[i-1].x+ws[i-1].w);const h=Math.max(ws[i].h,ws[i-1].h);if(g>h*2.2){flush();cur=[ws[i]]}else cur.push(ws[i])}flush()});
  lines.sort((a,b)=>a.y-b.y||a.x-b.x);fs.writeFileSync(`img/${d.id}.json`,JSON.stringify({text:lines.map(l=>l.text).join('\n'),lines,width:1240,height:1754}))}
 console.log('ok',D.length)})();
