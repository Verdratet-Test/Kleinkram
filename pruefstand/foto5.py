# macht aus den sauberen Seiten künstliche Handyfotos (Tisch, Schatten, schief, unscharf …) → foto/, Ecken → ecken<Runde>.json
import cv2,numpy as np,os,sys
import json
# Runde 3, 4 und 5 der Foto-Tests unterscheiden sich nur in Zufallswert und Reihenfolge der Arten (früher foto3.py/foto4.py).
# Aufruf: python3 foto5.py [--runde 3|4|5] <Kennungen>   (ohne --runde: Runde 5)
RUNDEN={3:(31,['dunkel','gekippt','ohne-rand','heller-tisch','unscharf']),4:(77,['dunkel','gekippt','ohne-rand','heller-tisch','unscharf']),5:(505,['unscharf','heller-tisch','dunkel','ohne-rand','gekippt'])}
args=sys.argv[1:];runde=5
if args[:1]==['--runde']:runde=int(args[1]);args=args[2:]
seed,ARTEN=RUNDEN[runde]
os.makedirs('foto',exist_ok=True);rng=np.random.default_rng(seed);ECK={}
ids=args
for n,i in enumerate(ids):
    page=cv2.imread('img/'+i+'.png');h,w=page.shape[:2];W,H=1800,2400;mode=ARTEN[n%5]
    j=lambda a:int(rng.integers(-a,a))
    if mode=='ohne-rand':
        dst=np.float32([[-30+j(10),-40+j(10)],[W+20+j(10),-20+j(10)],[W+30+j(10),H+30+j(10)],[-20+j(10),H+40+j(10)]])
    elif mode=='gekippt':
        dst=np.float32([[330+j(30),260+j(30)],[W-150+j(30),120+j(30)],[W-230+j(30),H-330+j(30)],[130+j(30),H-170+j(30)]])
    else:
        dst=np.float32([[200+j(60),210+j(50)],[W-210+j(60),180+j(50)],[W-170+j(60),H-200+j(60)],[170+j(60),H-170+j(50)]])
    base=(205,214,220) if mode=='heller-tisch' else [(38,44,52),(70,86,60),(45,62,95)][n%3]
    bg=np.zeros((H,W,3),np.float32);bg[:]=base;g=cv2.resize(rng.normal(0,8,(H//4,W//4)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC);bg=np.clip(bg+g[:,:,None],0,255).astype(np.uint8)
    ECK[i]=dst.tolist()
    M=cv2.getPerspectiveTransform(np.float32([[0,0],[w,0],[w,h],[0,h]]),dst)
    warped=cv2.warpPerspective(page,M,(W,H),flags=cv2.INTER_AREA,borderValue=(0,0,0));mask=cv2.warpPerspective(np.full((h,w),255,np.uint8),M,(W,H))
    paper=np.clip(warped.astype(np.float32)*np.array([0.9,0.94,0.97],np.float32),0,255).astype(np.uint8)
    img=np.where(mask[:,:,None]>127,paper,bg).astype(np.float32)
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32);sh=(0.5 if mode=='dunkel' else 0.68)+0.32*(1-xx/W*0.5-yy/H*0.5)
    blob=np.exp(-(((xx-W*0.7)/(W*0.3))**2+((yy-H*0.3)/(H*0.3))**2));sh=sh*(1-0.25*blob)
    img=np.clip(img*sh[:,:,None],0,255);img=cv2.GaussianBlur(img,(0,0),1.5 if mode=='unscharf' else 1.0);img=np.clip(img+rng.normal(0,6 if mode=='dunkel' else 4,img.shape),0,255).astype(np.uint8)
    cv2.imwrite('foto/'+i+'.jpg',img,[cv2.IMWRITE_JPEG_QUALITY,78]);print(i,mode)

json.dump(ECK,open('ecken%d.json'%runde,'w'))
