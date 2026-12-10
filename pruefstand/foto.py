# macht aus den sauberen Seiten „Handyfotos“: schräg auf einem Tisch, Schatten, Rauschen, leichte Unschärfe
import cv2,numpy as np,glob,os,sys
import json
os.makedirs('foto',exist_ok=True);rng=np.random.default_rng(5);ECK={}
for n,f in enumerate(sorted('img/'+x+'.png' for x in sys.argv[1:])):
    page=cv2.imread(f);h,w=page.shape[:2];W,H=1700,2300
    kind=n%3
    bg=np.zeros((H,W,3),np.uint8);base=[(52,74,104),(60,60,64),(88,110,128)][kind]
    bg[:]=base;grain=rng.normal(0,9,(H//4,W//4,1)).astype(np.float32);grain=cv2.resize(grain,(W,H),interpolation=cv2.INTER_CUBIC)[:,:,None] if False else cv2.resize(grain,(W,H),interpolation=cv2.INTER_CUBIC)
    bg=np.clip(bg.astype(np.float32)+grain[:,:,None]*1.0,0,255).astype(np.uint8)
    if kind==0:
        for y in range(0,H,90):cv2.line(bg,(0,y+int(rng.integers(-6,6))),(W,y+int(rng.integers(-6,6))),(40,58,84),3)
    j=lambda a:int(rng.integers(-a,a))
    dst=np.float32([[190+j(60),200+j(50)],[W-200+j(70),160+j(60)],[W-150+j(60),H-190+j(60)],[160+j(70),H-150+j(50)]])
    ECK[os.path.basename(f).replace('.png','')]=dst.tolist()
    M=cv2.getPerspectiveTransform(np.float32([[0,0],[w,0],[w,h],[0,h]]),dst)
    warped=cv2.warpPerspective(page,M,(W,H),flags=cv2.INTER_AREA,borderValue=(0,0,0));mask=cv2.warpPerspective(np.full((h,w),255,np.uint8),M,(W,H))
    paper=np.clip(warped.astype(np.float32)*np.array([0.93,0.95,0.96],np.float32),0,255).astype(np.uint8)
    img=np.where(mask[:,:,None]>127,paper,bg)
    # Schatten: Verlauf plus weicher Fleck (Hand/Handy)
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32);sh=0.62+0.38*(xx/W*0.6+yy/H*0.4)
    blob=np.exp(-(((xx-W*0.25)/(W*0.35))**2+((yy-H*0.8)/(H*0.25))**2));sh=sh*(1-0.28*blob)
    img=np.clip(img.astype(np.float32)*sh[:,:,None],0,255)
    img=cv2.GaussianBlur(img,(0,0),0.9);img=np.clip(img+rng.normal(0,4.5,img.shape),0,255).astype(np.uint8)
    cv2.imwrite('foto/'+os.path.basename(f).replace('.png','.jpg'),img,[cv2.IMWRITE_JPEG_QUALITY,82])
json.dump(ECK,open('ecken1.json','w'));print('ok')
