# Mascotte, passo 3 (24 dic, scelta di Nico): il contorno esterno chiaro diventa nero. Lavora sui mascotte/*.webp già pronti (misure in NKF, src/app.js).
# Parte dal vuoto attorno alla sagoma intera (tutti gli strati insieme: così i buchi degli occhi non contano) ed entra solo nei pixel chiari e grigi, fino alla linea nera del disegno: suole, occhi e fogli non cambiano.
# Restano chiari i segni che sono già neri (!, ?, zzz, lineette), altrimenti sul lettore nero sparirebbero. Lanciare UNA volta dopo pacchetti.py.
import cv2,numpy as np,json,re,os
from PIL import Image
Q=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..');S=open(Q+'/src/app.js',encoding='utf-8').read()
F=json.loads(re.search(r'const NKF=(\{.*?\});?\n',S)[1]);INK=(24,20,22);RAG=11
K=np.ones((3,3),np.uint8)
def bordo(im,ext,fx):
    im=cv2.copyMakeBorder(im,2,2,2,2,cv2.BORDER_CONSTANT);a=im[...,3];c=im[...,:3].astype(int);mx,mn=c.max(2),c.min(2)
    chiaro=((mx-mn<48)&(mn>62)&(a>0))|((a>0)&(a<200)&(mx-mn<60)&(mn>40));fuori=(a<9).astype(np.uint8);r=(fuori&ext).astype(np.uint8)
    for _ in range(RAG):r=(cv2.dilate(r,K)&(chiaro|((fuori&ext)>0))).astype(np.uint8)
    M=(r>0)&(fuori==0)
    if fx:
        n,l=cv2.connectedComponents((a>40).astype(np.uint8))
        for i in range(1,n):
            Z=l==i;d=Z&~M&(a>150)
            if d.sum()<12 or np.median(mx[d])<105:M&=~Z
    o=im.copy();o[M,:3]=INK;return o[2:-2,2:-2]
def ripara(p,f,o):
    # difetti dei pezzi separati: buchi minuscoli, schegge chiare vicino al bordo. Si scrive solo negli strati c/m/g/t, il disegno resta quello.
    P=14;W,H=f['w']+2*P+200,f['h']+2*P+200;C=np.zeros((H,W,4));top=np.full((H,W),-1);LL=[l for l in f['l'] if l[0] not in 'lq']
    for i,(k,x,y,w,h,ax,ay,*_) in enumerate(LL):
        z=o[ay:ay+h,ax:ax+w].astype(float);q=z[...,3:]/255;v=C[y+P:y+P+h,x+P:x+P+w];v[...,:3]=z[...,:3]*q+v[...,:3]*(1-q);v[...,3]=np.maximum(v[...,3],z[...,3]);tt=top[y+P:y+P+h,x+P:x+P+w];tt[z[...,3]>90]=i
    A=C[...,3];c=C[...,:3];mx,mn=c.max(2),c.min(2);pieno=(A>200).astype(np.uint8);d=cv2.distanceTransform(pieno,cv2.DIST_L2,5)
    def scrivi(M,col,solo=None):
        for i,(k,x,y,w,h,ax,ay,*_) in enumerate(LL):
            if k not in 'cmgt' or (solo and k!=solo):continue
            m=M[y+P:y+P+h,x+P:x+P+w]&(True if solo else top[y+P:y+P+h,x+P:x+P+w]==i)
            if m.any():z=o[ay:ay+h,ax:ax+w];z[m]=(*col,255) if len(col)==3 else z[m]
    occhi=np.zeros((H,W),bool)
    for k,x,y,w,h,ax,ay,*_ in LL:
        if k=='w':occhi[y+P-3:y+P+h+3,x+P-3:x+P+w+3]|=cv2.dilate(cv2.copyMakeBorder((o[ay:ay+h,ax:ax+w,3]>60).astype(np.uint8),3,3,3,3,cv2.BORDER_CONSTANT),K,iterations=3)>0
    n,l,st,_=cv2.connectedComponentsWithStats(1-pieno,connectivity=4)
    for i in range(1,n):
        if l[0,0]!=i and 3<st[i,4]<120:
            m=cv2.dilate((l==i).astype(np.uint8),K,iterations=2)>0;r=(cv2.dilate(m.astype(np.uint8),K,iterations=3)>0)&~m&(A>240)
            if r.any():scrivi(m,tuple(int(v) for v in np.median(c[r],0)),'t' if occhi[m].any() or m[:int(f['t'][3])+P].any() else 'c')
    lin=(mn>118)&(mx-mn<52)&(A>150)&~occhi&(d<17);lin[int(P+f['h']*.8):]=False
    n,l,st,_=cv2.connectedComponentsWithStats(lin.astype(np.uint8))
    fx=np.zeros((H,W),bool)
    for k,x,y,w,h,ax,ay,*_ in LL:
        if k=='f':fx[y+P:y+P+h,x+P:x+P+w]|=o[ay:ay+h,ax:ax+w,3]>30
    for i in range(1,n):
        m=l==i
        if 2<st[i,4]<420 and not (m&fx).any() and p not in CARTA:scrivi(cv2.dilate(m.astype(np.uint8),K)>0,INK)
CARTA={'foglio','legge','tablet','schermo','porta','cupo','sbircia','beve','vinco','clip','dice','aura','sedia'}
tot=0
for p,f in F.items():
    fn=f'{Q}/mascotte/{p}.webp';im=np.array(Image.open(fn).convert('RGBA'));o=im.copy()
    P=14;W,H=f['w']+2*P,f['h']+2*P;A=np.zeros((H+200,W+200),np.uint8)
    for k,x,y,w,h,ax,ay,*_ in f['l']:
        if k not in 'lq':z=A[y+P:y+P+h,x+P:x+P+w];np.maximum(z,im[ay:ay+h,ax:ax+w,3][:z.shape[0],:z.shape[1]],out=z)
    n,l,st,_=cv2.connectedComponentsWithStats((A<9).astype(np.uint8),connectivity=4);E=np.zeros_like(A);V=np.zeros_like(A)
    for i in range(1,n):
        X,Y,w,h=st[i,:4];tocca=X==0 or Y==0 or X+w==A.shape[1] or Y+h==A.shape[0];cx,cy=X+w/2-P,Y+h/2-P;t=f['t']
        testa=t[0]<cx<t[2] and t[1]<cy<t[3]
        if tocca or (st[i,4]>60 and not testa and p not in ('vinco','clip')):E[l==i]=1 # i vuoti chiusi contano (fra le gambe, sotto un braccio), non quelli di occhi e fumetti
    for k,x,y,w,h,ax,ay,*_ in f['l']:
        if k in 'cmgtf':o[ay:ay+h,ax:ax+w]=bordo(im[ay:ay+h,ax:ax+w],E[y+P-2:y+P+h+2,x+P-2:x+P+w+2],k=='f')
    n,l,st,_=cv2.connectedComponentsWithStats((A<238).astype(np.uint8),connectivity=4);t=f['t'] # vuoti dentro occhi e fumetti: riempiti di bianco, sul nero si vedevano scuri
    for i in range(1,n):
        X,Y,w,h=st[i,:4];cx,cy=X+w/2-P,Y+h/2-P
        if l[0,0]!=i and st[i,4]>12 and (p in ('vinco','clip') or (t[0]<cx<t[2] and t[1]<cy<t[3])):V[l==i]=1
    V=cv2.dilate(V,K,iterations=2)
    for c in ('w','t','f','c'):
        for k,x,y,w,h,ax,ay,*_ in f['l']:
            if k!=c or (c in 'fc' and p not in ('vinco','clip')):continue
            z=o[ay:ay+h,ax:ax+w];Z=V[y+P:y+P+h,x+P:x+P+w];H=(Z>0)&(z[...,3]<252);q=z[...,3:].astype(float)/255;z[H]=np.dstack([z[...,:3]*q+250*(1-q),np.full(z.shape[:2],255.)]).astype(np.uint8)[H];Z[:]=0
    ripara(p,f,o)
    Image.fromarray(o).save(fn,quality=88,method=6,alpha_quality=88);tot+=os.path.getsize(fn)
print(len(F),'pose',tot//1024,'KB')
