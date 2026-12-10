#!/bin/bash
# Texterkennung über alle Bilder eines Ordners (2 gleichzeitig), danach Zeilen wie im Handy aufbauen
dir=$1; ext=$2
ls $dir/*.$ext | xargs -P 2 -I{} sh -c 'tesseract "{}" "{}" -l deu --psm 3 tsv >/dev/null 2>&1'
node - "$dir" "$ext" <<'JS'
const fs=require('fs');const [dir,ext]=process.argv.slice(2);
for(const f of fs.readdirSync(dir).filter(x=>x.endsWith('.'+ext+'.tsv'))){const id=f.replace('.'+ext+'.tsv','');const rows=fs.readFileSync(dir+'/'+f,'utf8').split('\n').slice(1).map(l=>l.split('\t'));
 const pg=rows.find(c=>c[0]==='1')||[];const W=+pg[8]||1240,H=+pg[9]||1754;
 const tsv=rows.filter(c=>c.length>=12&&c[0]==='5'&&c[11].trim()&&+c[10]>=0);
 const by={};tsv.forEach(c=>{const k=c[2]+'-'+c[3]+'-'+c[4];(by[k]=by[k]||[]).push({x:+c[6],y:+c[7],w:+c[8],h:+c[9],t:c[11],conf:+c[10],block:+c[2]})});
 const lines=[];Object.values(by).forEach(ws=>{ws.sort((a,b)=>a.x-b.x);let cur=[ws[0]];const flush=()=>{const x=Math.min(...cur.map(w=>w.x)),y=Math.min(...cur.map(w=>w.y)),x2=Math.max(...cur.map(w=>w.x+w.w)),y2=Math.max(...cur.map(w=>w.y+w.h));lines.push({text:cur.map(w=>w.t).join(' '),x,y,w:x2-x,h:y2-y,block:cur[0].block,conf:Math.round(cur.reduce((a,w)=>a+w.conf,0)/cur.length),pts:[x,y,x2,y,x2,y2,x,y2]})};
  for(let i=1;i<ws.length;i++){const g=ws[i].x-(ws[i-1].x+ws[i-1].w);const h=Math.max(ws[i].h,ws[i-1].h);if(g>h*2.2){flush();cur=[ws[i]]}else cur.push(ws[i])}flush()});
 lines.sort((a,b)=>a.y-b.y||a.x-b.x);fs.writeFileSync(`${dir}/${id}.json`,JSON.stringify({text:lines.map(l=>l.text).join('\n'),lines,width:W,height:H}))}
console.log('fertig',dir);
JS
