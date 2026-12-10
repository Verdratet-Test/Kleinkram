/* Kleinkram · eigene Bildaufbereitung für Dokumentfotos – läuft komplett im Gerät, ohne Google und ohne Internet
   1. Blatt im Foto finden (docFind)      2. Ecken bei Bedarf selbst setzen (cropSheet)
   3. gerade ziehen, Licht ausgleichen, Papier aufhellen, Schräglage korrigieren (docFlat)
   Erfunden wird nichts: es werden nur Pixel verschoben und aufgehellt, kein Text ergänzt. */

function bildGray(cv){const d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;const g=new Uint8Array(cv.width*cv.height);for(let i=0,j=0;i<d.length;i+=4,j++)g[j]=(d[i]*77+d[i+1]*150+d[i+2]*29)>>8;return g}

/* Blatt finden: helle zusammenhängende Fläche vor dunklerem Untergrund. Gibt Ecken (oben links, oben rechts, unten rechts, unten links)
   in Bild-Pixeln zurück. sure=false heißt: nicht sicher erkannt – dann lieber nachfragen als falsch zuschneiden. */
function docFind(im){const W0=im.naturalWidth||im.width,H0=im.naturalHeight||im.height;const full={quad:[[0,0],[W0,0],[W0,H0],[0,H0]],sure:false,full:true};
 const k=Math.min(1,420/Math.max(W0,H0)),w=Math.max(8,Math.round(W0*k)),h=Math.max(8,Math.round(H0*k));const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(im,0,0,w,h);
 const g0=bildGray(c),g=new Uint8Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let s=0,n=0;for(let dy=-2;dy<=2;dy++){const yy=y+dy;if(yy<0||yy>=h)continue;for(let dx=-2;dx<=2;dx++){const xx=x+dx;if(xx<0||xx>=w)continue;s+=g0[yy*w+xx];n++}}g[y*w+x]=s/n}
 /* Schwelle nach Otsu */
 const hist=new Uint32Array(256);for(let i=0;i<g.length;i++)hist[g[i]]++;let sum=0;for(let i=0;i<256;i++)sum+=i*hist[i];let sB=0,wB=0,best=0,T=128;const N=g.length;
 for(let t=0;t<256;t++){wB+=hist[t];if(!wB)continue;const wF=N-wB;if(!wF)break;sB+=t*hist[t];const mB=sB/wB,mF=(sum-sB)/wF;const v=wB*wF*(mB-mF)*(mB-mF);if(v>best){best=v;T=t}}
 let lo=0,hi=0,nl=0,nh=0;for(let i=0;i<N;i++){if(g[i]>T){hi+=g[i];nh++}else{lo+=g[i];nl++}}const contrast=nh&&nl?hi/nh-lo/nl:0;
 /* Sieht das ganze Bild nach Papier aus (Seite füllt das Foto oder heller Untergrund)? Dann darf es auch ohne Zuschnitt aufbereitet werden. */
 const papier=()=>{const B=Math.max(8,Math.round(Math.max(w,h)/16)),gw=Math.ceil(w/B),gh=Math.ceil(h/B),P=new Float32Array(gw*gh),hs=new Uint32Array(256);let top=0;
  for(let gy=0;gy<gh;gy++)for(let gx=0;gx<gw;gx++){hs.fill(0);let n=0;for(let y=gy*B;y<Math.min(h,(gy+1)*B);y++)for(let x=gx*B;x<Math.min(w,(gx+1)*B);x++){hs[g[y*w+x]]++;n++}let acc=0,t=255;for(;t>0;t--){acc+=hs[t];if(acc>=n*.15)break}P[gy*gw+gx]=t;if(t>top)top=t}
  let okB=0;for(let i=0;i<P.length;i++)if(P[i]>=top*.5)okB++;let pap=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(g[y*w+x]>=P[((y/B)|0)*gw+((x/B)|0)]*.8)pap++;return top>80&&okB>=P.length*.94&&pap>N*.8};
 full.doc=papier();
 /* Seite füllt das Bild (kein Untergrund zu sehen): nichts zuschneiden */
 if(nh>N*.93||contrast<28)return Object.assign(full,{sure:nh>N*.6&&contrast<28||nh>N*.93});
 /* größte helle Fläche */
 const lab=new Int32Array(N);let bestN=0,bestL=0,L=0;const st=new Int32Array(N);
 for(let i=0;i<N;i++){if(g[i]<=T||lab[i])continue;L++;let sp=0,n=0;st[sp++]=i;lab[i]=L;while(sp){const p=st[--sp];n++;const x=p%w,y=(p-x)/w;
   if(x>0&&g[p-1]>T&&!lab[p-1]){lab[p-1]=L;st[sp++]=p-1}if(x<w-1&&g[p+1]>T&&!lab[p+1]){lab[p+1]=L;st[sp++]=p+1}if(y>0&&g[p-w]>T&&!lab[p-w]){lab[p-w]=L;st[sp++]=p-w}if(y<h-1&&g[p+w]>T&&!lab[p+w]){lab[p+w]=L;st[sp++]=p+w}}
  if(n>bestN){bestN=n;bestL=L}}
 if(bestN<N*.18)return full;
 let tl=[0,0],tr=[0,0],br=[0,0],bl=[0,0],a=1e9,b=-1e9,cc=-1e9,d=1e9;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(lab[y*w+x]!==bestL)continue;const s=x+y,df=x-y;if(s<a){a=s;tl=[x,y]}if(s>cc){cc=s;br=[x,y]}if(df>b){b=df;tr=[x,y]}if(df<d){d=df;bl=[x,y]}}
 const q=[tl,tr,br,bl];let area=0;for(let i=0;i<4;i++){const p=q[i],n=q[(i+1)%4];area+=p[0]*n[1]-n[0]*p[1]}area=Math.abs(area)/2;
 const fit=area?bestN/area:0;const e=i=>Math.hypot(q[(i+1)%4][0]-q[i][0],q[(i+1)%4][1]-q[i][1]);const ed=[e(0),e(1),e(2),e(3)];
 const okShape=fit>.86&&fit<1.12&&Math.min(...ed)>Math.min(w,h)*.25&&Math.min(ed[0],ed[2])/Math.max(ed[0],ed[2])>.6&&Math.min(ed[1],ed[3])/Math.max(ed[1],ed[3])>.6;
 /* Blatt reicht (fast) bis an alle Ränder: als ganze Seite behandeln */
 if(area>w*h*.9)return Object.assign(full,{sure:full.doc});
 /* jede Kante prüfen: innen (Papier) muss deutlich heller sein als außen (Untergrund). Sonst ist es kein Blattrand, sondern z. B. die Grenze eines Schattens –
    dann lieber nachfragen als falsch zuschneiden. Kanten am Bildrand zählen nicht. */
 const cx=(tl[0]+tr[0]+br[0]+bl[0])/4,cy=(tl[1]+tr[1]+br[1]+bl[1])/4;let rand=0,kanteOk=true;
 for(let i=0;i<4&&kanteOk;i++){const p=q[i],n=q[(i+1)%4],ex=n[0]-p[0],ey=n[1]-p[1],len=Math.hypot(ex,ey)||1;let nx=-ey/len,ny=ex/len;if((cx-(p[0]+n[0])/2)*nx+(cy-(p[1]+n[1])/2)*ny>0){nx=-nx;ny=-ny}
  let din=0,dout=0,cnt=0,off=0;for(let t=.12;t<=.881;t+=.06){const x=p[0]+ex*t,y=p[1]+ey*t,xi=Math.round(x-nx*5),yi=Math.round(y-ny*5),xo=Math.round(x+nx*6),yo=Math.round(y+ny*6);if(xo<0||xo>=w||yo<0||yo>=h){off++;continue}if(xi<0||xi>=w||yi<0||yi>=h)continue;din+=g[yi*w+xi];dout+=g[yo*w+xo];cnt++}
  if(off>cnt){rand++;continue}if(!cnt||(din-dout)/cnt<18)kanteOk=false}
 if(rand>=3)return Object.assign(full,{sure:full.doc});
 const quad=q.map(p=>[Math.max(0,Math.min(W0,(p[0]+.5)/k)),Math.max(0,Math.min(H0,(p[1]+.5)/k))]);
 return{quad,sure:okShape&&kanteOk,full:false,fit,contrast,doc:full.doc}}

/* Abbildung Einheitsquadrat → Viereck (für das Entzerren) */
function bildHomography(q){const[[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=q;const dx1=x1-x2,dx2=x3-x2,dx3=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,dy3=y0-y1+y2-y3;const den=dx1*dy2-dx2*dy1;
 const gg=den?(dx3*dy2-dx2*dy3)/den:0,hh=den?(dx1*dy3-dx3*dy1)/den:0;return[x1-x0+gg*x1,x3-x0+hh*x3,x0,y1-y0+gg*y1,y3-y0+hh*y3,y0,gg,hh]}

/* Blatt gerade ziehen (quad) und aufbereiten. Ohne quad wird nur aufbereitet. Gibt eine Zeichenfläche zurück. */
function docFlat(im,quad,opt){opt=opt||{};const W0=im.naturalWidth||im.width,H0=im.naturalHeight||im.height;const MAX=opt.max||2600,ZIEL=opt.ziel||2400;let out;
 const isFull=!quad||(quad[0][0]<W0*.01&&quad[0][1]<H0*.01&&quad[2][0]>W0*.99&&quad[2][1]>H0*.99&&quad[1][0]>W0*.99&&quad[3][1]>H0*.99);
 /* kleine Fotos (z. B. aus WhatsApp) werden bis zum Doppelten vergrößert – kleine Schrift liest sich dann sicherer */
 if(isFull){const L0=Math.max(W0,H0),s=Math.min(MAX/L0,Math.max(1,Math.min(2,ZIEL/L0)));out=document.createElement('canvas');out.width=Math.round(W0*s);out.height=Math.round(H0*s);const x=out.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,out.width,out.height)}
 else{const sc=Math.min(1,3000/Math.max(W0,H0));const src=document.createElement('canvas');src.width=Math.round(W0*sc);src.height=Math.round(H0*sc);const sx=src.getContext('2d');sx.drawImage(im,0,0,src.width,src.height);
  const S0=sx.getImageData(0,0,src.width,src.height).data,sw=src.width,sh=src.height;const q=quad.map(p=>[p[0]*sc,p[1]*sc]);const d=(a,b)=>Math.hypot(q[a][0]-q[b][0],q[a][1]-q[b][1]);
  let W=Math.max(d(0,1),d(3,2)),H=Math.max(d(0,3),d(1,2));const f=Math.min(MAX/Math.max(W,H),Math.max(1,Math.min(2,ZIEL/Math.max(W,H))));W=Math.max(16,Math.round(W*f));H=Math.max(16,Math.round(H*f));
  out=document.createElement('canvas');out.width=W;out.height=H;const ox=out.getContext('2d'),O=ox.createImageData(W,H),D=O.data;const[a,b,c,dd,e,ff,g,h]=bildHomography(q);
  for(let y=0;y<H;y++){const v=(y+.5)/H;for(let x=0;x<W;x++){const u=(x+.5)/W;const wq=g*u+h*v+1;let px=(a*u+b*v+c)/wq-.5,py=(dd*u+e*v+ff)/wq-.5;if(px<0)px=0;else if(px>sw-1.001)px=sw-1.001;if(py<0)py=0;else if(py>sh-1.001)py=sh-1.001;
    const x0=px|0,y0=py|0,fx=px-x0,fy=py-y0,i0=(y0*sw+x0)*4,i1=i0+4,i2=i0+sw*4,i3=i2+4,o=(y*W+x)*4;const w00=(1-fx)*(1-fy),w10=fx*(1-fy),w01=(1-fx)*fy,w11=fx*fy;
    D[o]=S0[i0]*w00+S0[i1]*w10+S0[i2]*w01+S0[i3]*w11;D[o+1]=S0[i0+1]*w00+S0[i1+1]*w10+S0[i2+1]*w01+S0[i3+1]*w11;D[o+2]=S0[i0+2]*w00+S0[i1+2]*w10+S0[i2+2]*w01+S0[i3+2]*w11;D[o+3]=255}}
  ox.putImageData(O,0,0)}
 if(opt.enhance!==false){bildAufwerten(out);bildSchaerfen(out,.9)}
 if(opt.deskew!==false){const ang=bildSchraeg(out);if(Math.abs(ang)>=.35){const r=document.createElement('canvas');r.width=out.width;r.height=out.height;const rx=r.getContext('2d');rx.fillStyle='#fff';rx.fillRect(0,0,r.width,r.height);rx.translate(r.width/2,r.height/2);rx.rotate(-ang*Math.PI/180);rx.drawImage(out,-out.width/2,-out.height/2);out=r;out._winkel=ang}}
 return out}

/* Licht ausgleichen und Papier aufhellen: für jede Stelle wird die Papierhelligkeit der Umgebung geschätzt und darauf normiert.
   Schatten und Verläufe verschwinden, die Schrift wird kräftiger. Farben bleiben erhalten. */
function bildAufwerten(cv){const w=cv.width,h=cv.height,x=cv.getContext('2d'),I=x.getImageData(0,0,w,h),d=I.data;const B=Math.max(16,Math.round(Math.max(w,h)/28)),gw=Math.ceil(w/B),gh=Math.ceil(h/B);const bg=new Float32Array(gw*gh);
 const hist=new Uint32Array(256);
 for(let gy=0;gy<gh;gy++)for(let gx=0;gx<gw;gx++){hist.fill(0);let n=0;const x1=Math.min(w,(gx+1)*B),y1=Math.min(h,(gy+1)*B);for(let yy=gy*B;yy<y1;yy+=2)for(let xx=gx*B;xx<x1;xx+=2){const i=(yy*w+xx)*4;hist[(d[i]*77+d[i+1]*150+d[i+2]*29)>>8]++;n++}
  let acc=0,t=255;const need=n*.12;for(;t>0;t--){acc+=hist[t];if(acc>=need)break}bg[gy*gw+gx]=t}
 /* höchstens gut doppelt so hell machen: tiefer Schatten wird aufgehellt, ein dunkler Tisch aber nicht zu Papier */
 let bmax=0;for(let i=0;i<bg.length;i++)if(bg[i]>bmax)bmax=bg[i];const bmin=Math.max(40,bmax*.42);for(let i=0;i<bg.length;i++)if(bg[i]<bmin)bg[i]=bmin;
 /* Ausreißer glätten (Kästchen voller Text oder Logo): Median der Nachbarn, dann weichzeichnen */
 const med=new Float32Array(gw*gh),tmp=[];for(let gy=0;gy<gh;gy++)for(let gx=0;gx<gw;gx++){tmp.length=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const yy=gy+dy,xx=gx+dx;if(yy>=0&&yy<gh&&xx>=0&&xx<gw)tmp.push(bg[yy*gw+xx])}tmp.sort((a,b)=>a-b);med[gy*gw+gx]=Math.max(bg[gy*gw+gx],tmp[tmp.length>>1])}
 const sm=new Float32Array(gw*gh);for(let gy=0;gy<gh;gy++)for(let gx=0;gx<gw;gx++){let s=0,n=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const yy=gy+dy,xx=gx+dx;if(yy>=0&&yy<gh&&xx>=0&&xx<gw){s+=med[yy*gw+xx];n++}}sm[gy*gw+gx]=s/n}
 /* Schwarzpunkt: dunkelste 1 % nach dem Normieren */
 const lut=new Uint8Array(256);const hh2=new Uint32Array(256);const fac=new Float32Array(w);
 const row=(y,cb)=>{const fy=Math.min(gh-1.001,Math.max(0,(y+.5)/B-.5)),y0=fy|0,ty=fy-y0;for(let xx=0;xx<w;xx++){const fx=Math.min(gw-1.001,Math.max(0,(xx+.5)/B-.5)),x0=fx|0,tx=fx-x0;const i=y0*gw+x0;const v=(sm[i]*(1-tx)+sm[Math.min(gw*gh-1,i+1)]*tx)*(1-ty)+(sm[Math.min(gw*gh-1,i+gw)]*(1-tx)+sm[Math.min(gw*gh-1,i+gw+1)]*tx)*ty;fac[xx]=250/v}cb()};
 for(let y=0;y<h;y+=3)row(y,()=>{for(let xx=0;xx<w;xx+=3){const i=(y*w+xx)*4;const v=Math.min(255,((d[i]*77+d[i+1]*150+d[i+2]*29)>>8)*fac[xx]);hh2[v|0]++}});
 let tot=0;for(let i=0;i<256;i++)tot+=hh2[i];let acc=0,lo=0;for(;lo<200;lo++){acc+=hh2[lo];if(acc>tot*.01)break}const leer=lo>=200;lo=Math.min(110,lo);
 /* nur wenn überhaupt Dunkles (Schrift) da ist, den Kontrast spreizen – ein leeres Blatt bleibt leer */
 const spread=leer?1:255/(250-lo*.85),off=leer?0:lo*.85;for(let v=0;v<256;v++)lut[v]=Math.max(0,Math.min(255,(v-off)*spread));
 for(let y=0;y<h;y++)row(y,()=>{let i=y*w*4;for(let xx=0;xx<w;xx++,i+=4){const f=fac[xx];let r=d[i]*f,g=d[i+1]*f,b=d[i+2]*f;d[i]=lut[r>255?255:r|0];d[i+1]=lut[g>255?255:g|0];d[i+2]=lut[b>255?255:b|0]}});
 x.putImageData(I,0,0);return cv}

/* Kanten nachschärfen (unscharfe Maske auf der Helligkeit). Kleine Unterschiede – Papierkorn, Rauschen – bleiben unangetastet,
   damit ein leeres Blatt leer bleibt und keine Pünktchen entstehen. */
function bildSchaerfen(cv,staerke){const w=cv.width,h=cv.height,x=cv.getContext('2d'),I=x.getImageData(0,0,w,h),d=I.data,n=w*h,r=2,q=2*r+1;const g=new Uint8Array(n),t=new Uint8Array(n);
 for(let i=0,j=0;j<n;i+=4,j++)g[j]=(d[i]*77+d[i+1]*150+d[i+2]*29)>>8;
 for(let y=0;y<h;y++){const o=y*w;let s=0;for(let k=-r;k<=r;k++)s+=g[o+(k<0?0:k>=w?w-1:k)];for(let xx=0;xx<w;xx++){t[o+xx]=s/q;const a=xx+r+1,b=xx-r;s+=g[o+(a>=w?w-1:a)]-g[o+(b<0?0:b)]}}
 const col=new Uint8Array(h);for(let xx=0;xx<w;xx++){for(let y=0;y<h;y++)col[y]=t[y*w+xx];let s=0;for(let k=-r;k<=r;k++)s+=col[k<0?0:k>=h?h-1:k];for(let y=0;y<h;y++){t[y*w+xx]=s/q;const a=y+r+1,b=y-r;s+=col[a>=h?h-1:a]-col[b<0?0:b]}}
 for(let i=0,j=0;j<n;i+=4,j++){let df=g[j]-t[j];if(df>8)df=(df-8)*staerke;else if(df<-8)df=(df+8)*staerke;else continue;d[i]+=df;d[i+1]+=df;d[i+2]+=df}
 x.putImageData(I,0,0);return cv}

/* Schräglage der Textzeilen schätzen (Grad): bei welchem Winkel sind die Zeilen am klarsten getrennt? */
function bildSchraeg(cv){const k=Math.min(1,560/Math.max(cv.width,cv.height)),w=Math.round(cv.width*k),h=Math.round(cv.height*k);const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(cv,0,0,w,h);const g=bildGray(c);
 const pts=[];for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++)if(g[y*w+x]<150)pts.push(x-w/2,y-h/2);if(pts.length<600||pts.length>w*h*.7)return 0;
 const score=a=>{const s=Math.sin(a*Math.PI/180),co=Math.cos(a*Math.PI/180);const bins=new Float32Array(h+w);for(let i=0;i<pts.length;i+=2){const y=(pts[i]*s+pts[i+1]*co+(h+w)/2)|0;if(y>=0&&y<bins.length)bins[y]++}let v=0;for(let i=1;i<bins.length;i++){const df=bins[i]-bins[i-1];v+=df*df}return v};
 let best=0,bs=score(0);const s0=bs;for(let a=-6;a<=6;a+=.5){if(!a)continue;const v=score(a);if(v>bs){bs=v;best=a}}for(const a of[best-.25,best+.25]){const v=score(a);if(v>bs){bs=v;best=a}}
 return bs>s0*1.12?-best:0}

/* ---------- Zuschneiden: Ecken selbst setzen ---------- */
function cropSheet(im,quad,why){return new Promise(res=>{let rot=0,src=im,q=quad?quad.map(p=>p.slice()):null;
 const el=document.createElement('div');el.className='crop-full';el.innerHTML=`<div class="sig-top"><button class="iconbtn" data-f="close" id="crX" aria-label="Abbrechen">${ICON.x}</button><b class="grow">Zuschneiden</b><button class="btn sm ghost" id="crR">↻ Drehen</button></div>
  <p class="crop-tip">${esc(why||'Zieh die vier Ecken auf die Ecken des Blatts.')}</p><div class="crop-area"><canvas></canvas><svg><polygon></polygon></svg><i data-c="0"></i><i data-c="1"></i><i data-c="2"></i><i data-c="3"></i></div>
  <div class="sig-bot"><button class="btn ghost" id="crF">Ganzes Bild</button><button class="btn pri" id="crO">Übernehmen</button></div>`;
 document.body.appendChild(el);const area=el.querySelector('.crop-area'),cv=area.querySelector('canvas'),poly=area.querySelector('polygon'),hs=[...area.querySelectorAll('i')];let W0,H0,sc,ox,oy;
 const fullQ=()=>{const mx=W0*.04,my=H0*.04;return[[mx,my],[W0-mx,my],[W0-mx,H0-my],[mx,H0-my]]};
 const lay=()=>{W0=src.naturalWidth||src.width;H0=src.naturalHeight||src.height;if(!q)q=fullQ();const aw=area.clientWidth-36,ah=area.clientHeight-36;sc=Math.min(aw/W0,ah/H0);const w=Math.round(W0*sc),h=Math.round(H0*sc);ox=(area.clientWidth-w)/2;oy=(area.clientHeight-h)/2;
  const dpr=Math.min(2,window.devicePixelRatio||1);cv.width=w*dpr;cv.height=h*dpr;cv.style.cssText=`left:${ox}px;top:${oy}px;width:${w}px;height:${h}px`;cv.getContext('2d').drawImage(src,0,0,cv.width,cv.height);draw()};
 const draw=()=>{poly.setAttribute('points',q.map(p=>`${ox+p[0]*sc},${oy+p[1]*sc}`).join(' '));hs.forEach((n,i)=>{n.style.left=ox+q[i][0]*sc+'px';n.style.top=oy+q[i][1]*sc+'px'})};
 hs.forEach((n,i)=>{let st=null;n.onpointerdown=e=>{e.preventDefault();try{n.setPointerCapture(e.pointerId)}catch(x){}st={x:e.clientX,y:e.clientY,p:q[i].slice()}};
  n.onpointermove=e=>{if(!st)return;e.preventDefault();q[i]=[Math.max(0,Math.min(W0,st.p[0]+(e.clientX-st.x)/sc)),Math.max(0,Math.min(H0,st.p[1]+(e.clientY-st.y)/sc))];draw()};n.onpointerup=n.onpointercancel=()=>{st=null}});
 const onR=()=>lay();window.addEventListener('resize',onR);const done=v=>{window.removeEventListener('resize',onR);el.remove();res(v)};
 el.querySelector('#crX').onclick=()=>done(null);el.querySelector('#crF').onclick=()=>{q=[[0,0],[W0,0],[W0,H0],[0,H0]];draw()};
 el.querySelector('#crR').onclick=()=>{const c=document.createElement('canvas');const w=src.naturalWidth||src.width,h=src.naturalHeight||src.height;c.width=h;c.height=w;const x=c.getContext('2d');x.translate(h,0);x.rotate(Math.PI/2);x.drawImage(src,0,0);q=q.map(p=>[h-p[1],p[0]]);q=[q[3],q[0],q[1],q[2]];src=c;rot=(rot+90)%360;lay()};
 el.querySelector('#crO').onclick=()=>{/* Ecken in die Reihenfolge oben links, oben rechts, unten rechts, unten links bringen */const cx=q.reduce((a,p)=>a+p[0],0)/4,cy=q.reduce((a,p)=>a+p[1],0)/4;const s=q.slice().sort((a,b)=>Math.atan2(a[1]-cy,a[0]-cx)-Math.atan2(b[1]-cy,b[0]-cx));let k=0,m=1e18;s.forEach((p,i)=>{const v=p[0]+p[1];if(v<m){m=v;k=i}});done({im:src,quad:[s[k],s[(k+1)%4],s[(k+2)%4],s[(k+3)%4]]})};
 requestAnimationFrame(lay)})}
