# Dopo figure.py: toglie le schegge chiare rimaste nei ciuffi (alone del foglio bianco). Uso: python3 capelli.py <cartella mascotte> <src/app.js>
import cv2,numpy as np,re,sys,subprocess,json
from PIL import Image
D,APP=sys.argv[1:3];K=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1));INK=np.array((20,18,20))
F=json.loads(subprocess.run(['node','-e','const a=require("fs").readFileSync(process.argv[1],"utf8").split("\\n").find(l=>l.startsWith("const NKF="));console.log(JSON.stringify(eval("("+a.slice(10).replace(/;$/,"")+")")))',APP],capture_output=True,text=True).stdout)
for p in F:
    if p in('cupo','aura','porta','vinco','clip'):continue
    k,x,y,w,h,ax,ay=F[p]['l'][0];im=np.array(Image.open(f'{D}/{p}.webp').convert('RGBA'));z=im[ay:ay+h,ax:ax+w];c=z[...,:3].astype(int);A=z[...,3];mx,mn=c.max(2),c.min(2)
    capelli=(mx<85)&(c[...,0]-c[...,2]>=8)&(A>200);capelli=cv2.morphologyEx(capelli.astype(np.uint8),cv2.MORPH_OPEN,K(3));vic=cv2.dilate(capelli,K(17))>0
    dd=cv2.distanceTransform((A>120).astype(np.uint8),cv2.DIST_L2,5);ch=(mx>52)&(mx-mn<30)&(A>10)&(dd<17)&vic
    bianco=cv2.morphologyEx(((mn>195)&(A>200)).astype(np.uint8),cv2.MORPH_OPEN,K(5));n,l,s,_=cv2.connectedComponentsWithStats(bianco);G=np.zeros_like(ch)
    for i in range(1,n):
        if s[i,4]>450:G|=l==i
    ch&=cv2.dilate(G.astype(np.uint8),K(8))==0
    n,l,s,_=cv2.connectedComponentsWithStats(ch.astype(np.uint8));m=np.zeros_like(ch)
    for i in range(1,n):
        if s[i,4]<2600:m|=l==i
    if m.sum()<25:continue
    q=cv2.GaussianBlur(cv2.dilate(m.astype(np.uint8),K(1)).astype(np.float32),(0,0),.8)[...,None];z[...,:3]=(c*(1-q)+INK*q).astype(np.uint8);print(p,int(m.sum()),end='; ')
    Image.fromarray(im).save(f'{D}/{p}.webp',quality=90,alpha_quality=95,method=6)
