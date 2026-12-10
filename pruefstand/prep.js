// lässt die echte Bildaufbereitung der App im Browser über die „Handyfotos“ laufen und speichert die Ergebnisse
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),cp=require('child_process');const WWW=require('path').join(__dirname,'..','www');
const MIME={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webmanifest':'application/manifest+json'};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:400,height:860}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route('**/*',r=>{const u0=new URL(r.request().url());if(u0.host!=='localhost:8123')return r.abort();let u=decodeURIComponent(u0.pathname);if(u==='/')u='/index.html';const f=u.startsWith('/foto/')?path.join(__dirname,u):path.join(WWW,u);if(!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({body:fs.readFileSync(f),contentType:MIME[path.extname(f)]||'application/octet-stream'})});
 await p.goto('http://localhost:8123/');await p.waitForTimeout(600);fs.mkdirSync('prep',{recursive:true});const info={};
 for(const f of fs.readdirSync('foto').filter(x=>x.endsWith('.jpg'))){const id=f.replace('.jpg','');
  const r=await p.evaluate(async u=>{const bl=await (await fetch(u)).blob();const file=new File([bl],'x.jpg',{type:'image/jpeg'});const t0=performance.now();const im0=await loadImg(file);const fd=docFind(im0);const im=await prepDoc(file);const ms=Math.round(performance.now()-t0);
   const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext('2d').drawImage(im,0,0);return{url:c.toDataURL('image/png'),sure:fd.sure,full:fd.full,fit:fd.fit,gerade:!!im._gerade,w:c.width,h:c.height,ms}},'/foto/'+f);
  fs.writeFileSync(`prep/${id}.png`,Buffer.from(r.url.split(',')[1],'base64'));delete r.url;info[id]=r}
 fs.writeFileSync('prep/info.json',JSON.stringify(info,null,1));console.log(Object.entries(info).map(([k,v])=>`${k}: ${v.sure?'Blatt gefunden':'unsicher'}${v.full?' (ganze Seite)':''} ${v.w}×${v.h} ${v.ms} ms`).join('\n'));console.log('Fehler:',errs);await b.close()})();
