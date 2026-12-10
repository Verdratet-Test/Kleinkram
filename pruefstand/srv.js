// kleiner Webserver für die Tests: liefert die App (www) und die Testfotos aus
const http=require('http'),fs=require('fs'),path=require('path');const WWW=require('path').join(__dirname,'..','www');
const MIME={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webmanifest':'application/manifest+json','.gz':'application/gzip','.wasm':'application/wasm','.wav':'audio/wav'};
http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';const f=u.startsWith('/t/')?path.join(__dirname,u.slice(3)):path.join(WWW,u);
 if(!f.startsWith(__dirname)&&!f.startsWith(WWW)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}
 r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(r)}).listen(+process.argv[2]||8123,()=>console.log('bereit'));
