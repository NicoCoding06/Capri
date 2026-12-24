# Mascotte (24 dic, rifatta): dal foglio originale di Nico (sprite.png, NON nel repository) alle 83 figure INTERE, ingrandite 4 volte con Real-ESRGAN anime (rete per cartoni animati, ncnn, solo processore).
# Prima la figura era tagliata in pezzi mossi uno per uno: da lì venivano grana, fessure e scatti. Ora si muove solo la figura intera; gli effetti (cuori, !, zzz) sono staccati già nel disegno e stanno in un pezzo loro.
# Uso: python3 figure.py <sprite.png> <cartella con realesrgan-x4plus-anime.param/.bin> <uscita>   (serve: pip install ncnn opencv-python pillow)
import ncnn,numpy as np,cv2,json,re,sys,os,pathlib
from PIL import Image
SP,MOD,OUT=sys.argv[1:4];os.makedirs(OUT,exist_ok=True)
N={3:'fermo',1:'fermo2',4:'fermo3',2:'cammina',8:'gratta',5:'passo',6:'marcia',12:'seduto',10:'accucciato',11:'attesa',9:'ehi',13:'aterra',21:'evviva',25:'evviva2',28:'soffia',18:'soffia2',19:'cotto',17:'urla',24:'mani',20:'irritato',26:'scettico',31:'annoiato',32:'dorme',34:'vinco',35:'clip',37:'serio',38:'cupo',40:'posa',36:'cosa',42:'trama',33:'aura',41:'foglio',43:'spavaldo',54:'calcio',59:'balla2',56:'balla',53:'indica',52:'scatto',49:'legge',50:'tablet',45:'boh',47:'nuca',48:'canta',69:'cade',70:'primo',71:'ginocchia',74:'steso',75:'gira',73:'insu',76:'beve',72:'brilla',67:'amore',68:'porta',81:'la',88:'ansia',84:'rabbia',82:'lingua',85:'piange',90:'spia',86:'giu',87:'nuvolo',92:'panico',95:'relax',101:'figo',100:'punta',102:'indica2',103:'corre',99:'capriola',111:'crolla',104:'schermo',98:'dritto',108:'idea',105:'dice',127:'spalle',121:'sedia',120:'shock',124:'abbraccio',125:'sbircia',122:'pensa',119:'ok',126:'pancia',123:'calcetto',128:'sdraiato'} # numero del pezzo nel foglio → nome della posa
im=cv2.imread(SP,-1);A=im[...,3];RGB=im[...,:3];af=A[...,None]/255.
flat=(RGB*af+255*(1-af)).astype(np.uint8)
m=cv2.dilate((flat.min(2)<232).astype(np.uint8),np.ones((5,5),np.uint8));n,l,s,_=cv2.connectedComponentsWithStats(m)
ids=[i for i in range(1,n) if s[i,4]>=60];big=[i for i in ids if s[i,4]>2500 and i!=27]
FX={i:None for i in ids if i not in big};force={107:105,27:31,7:11,23:19,78:72,93:88,22:25,39:34}
for i in FX:
    if i in force:FX[i]=force[i];continue
    x,y,w,h=s[i,:4];FX[i]=min(big,key=lambda j:max(s[j,0]-x-w,x-s[j,0]-s[j,2],0)+max(s[j,1]-y-h,y-s[j,1]-s[j,3],0))
net=ncnn.Net();o_=net.opt;o_.num_threads=2;o_.use_vulkan_compute=False;o_.use_fp16_packed=o_.use_fp16_storage=o_.use_fp16_arithmetic=o_.use_bf16_storage=False;o_.use_winograd_convolution=False;o_.use_sgemm_convolution=False
net.load_param(MOD+'/realesrgan-x4plus-anime.param');net.load_model(MOD+'/realesrgan-x4plus-anime.bin')
def rete(t):
    z=np.ascontiguousarray(t[...,::-1].transpose(2,0,1).astype(np.float32)/255);m=ncnn.Mat(z);ex=net.create_extractor();ex.input('data',m);_,o=ex.extract('output');return (np.clip(np.array(o),0,1).transpose(1,2,0)[...,::-1]*255).round().astype(np.uint8)
K=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1));P=14;INK=np.array((20,18,20))
def su(rgb,a):
    """colore e trasparenza ×4: la trasparenza passa dalla stessa rete, così il bordo è netto"""
    q=a[...,None]/255.;f=(rgb*q+255*(1-q)).astype(np.uint8);f=cv2.copyMakeBorder(f,P,P,P,P,cv2.BORDER_CONSTANT,value=(255,)*3);g=cv2.copyMakeBorder(255-cv2.merge([a]*3),P,P,P,P,cv2.BORDER_CONSTANT,value=(255,)*3)
    c=rete(f)[P*4:-P*4,P*4:-P*4];b=255-rete(g)[P*4:-P*4,P*4:-P*4].mean(2);return c,b
FONDO={'cupo'} # riquadro intero: niente alone
META={};solo=sys.argv[4].split(',') if len(sys.argv)>4 else None
for b in big:
    nm=N.get(b)
    if not nm or solo and nm not in solo:continue
    fx=[i for i in FX if FX[i]==b];B=[b]+fx;tuttuno=nm in('vinco','clip');x0=max(0,min(s[i,0] for i in B)-4);y0=max(0,min(s[i,1] for i in B)-4);x1=min(1536,max(s[i,0]+s[i,2] for i in B)+4);y1=min(1024,max(s[i,1]+s[i,3] for i in B)+4)
    L=l[y0:y1,x0:x1];rgb=RGB[y0:y1,x0:x1];a=A[y0:y1,x0:x1];h,w=a.shape
    # corpo
    ab=np.where(np.isin(L,B) if tuttuno else L==b,a,0).astype(np.uint8);c,al=su(rgb,ab)
    al=np.clip((al-105)/70,0,1);k,ll,st,_=cv2.connectedComponentsWithStats((al>.5).astype(np.uint8));fxm=np.zeros((h*4,w*4),bool)
    princ=1+np.argmax(st[1:,4]);corpo=np.zeros((h*4,w*4),bool)
    for i in range(1,k):
        if i==princ:corpo|=ll==i
        elif tuttuno:corpo|=ll==i
        elif st[i,4]>260:fxm|=ll==i
    vicino=cv2.dilate(corpo.astype(np.uint8),K(3))>0;ac=np.where(vicino,al,0)
    # buchi minuscoli dentro la figura: bianco dell'occhio o del foglio già nel colore, basta renderli pieni
    k,ll,st,_=cv2.connectedComponentsWithStats((ac<.5).astype(np.uint8),connectivity=4)
    for i in range(1,k):
        if ll[0,0]!=i and st[i,4]<900 or tuttuno and ll[0,0]!=i and not(st[i,0]==0 or st[i,1]==0 or st[i,0]+st[i,2]==w*4 or st[i,1]+st[i,3]==h*4):ac[cv2.dilate((ll==i).astype(np.uint8),K(2))>0]=1
        elif ll[0,0]!=i and nm not in('porta','annoiato'): # buco vero nel foglio dentro il bianco di un occhio: torna bianco
            g_=cv2.dilate((ll==i).astype(np.uint8),K(7))>0;an=g_&~(ll==i)&(ac>.6)
            if an.any() and (c[an].min(1)>195).mean()>.6:ac[g_]=1;c=c.copy();c[g_&(c.max(2)>60)]=(253,253,253);c[ll==i]=(253,253,253)
    # NIENTE contorno aggiunto (Nico, 24 dic): restano le linee del disegno. Attorno alla figura c'è l'alone del foglio bianco (linea scura sfumata nel bianco):
    # lì il grigio è inchiostro semitrasparente, quindi colore = inchiostro e trasparenza = quanto è scuro. Dove non è grigio si allunga il colore appena più interno.
    pieno=(ac>.5).astype(np.uint8);dd=cv2.distanceTransform(pieno,cv2.DIST_L2,5);df=cv2.distanceTransform(1-pieno,cv2.DIST_L2,5);ci=c.astype(int);mn,mx=ci.min(2),ci.max(2)
    grande=cv2.morphologyEx(((mn>200)&(dd>0)).astype(np.uint8),cv2.MORPH_OPEN,K(5));k,ll,st,_=cv2.connectedComponentsWithStats(grande);G=np.zeros((h*4,w*4),np.uint8)
    for i in range(1,k):
        if st[i,4]>500 and dd[ll==i].max()>7:G|=(ll==i).astype(np.uint8)
    chiuso=cv2.dilate(G,K(4))>0
    # si entra dall'esterno finché è grigio o bianco: ci si ferma alla prima linea scura o al primo colore
    chiaro=((mx-mn<40)&(mx>60)&~chiuso&(dd<20))|((pieno==0)&(df<9)&~chiuso)
    seme=(pieno==0);k,ll=cv2.connectedComponents((chiaro|seme).astype(np.uint8),connectivity=4);ok=np.unique(ll[seme]);alone=np.isin(ll,ok[ok>0])&(chiaro|(df<9))&~chiuso
    if nm in FONDO:alone&=False
    scuro=np.clip((238-mx)/178.,0,1);T=np.where(alone,scuro*(df<9),ac);T=np.where(alone&(T<.06),0,T)
    sano=(dd>2.5)&~alone;_,lb=cv2.distanceTransformWithLabels((~sano).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);tav=np.zeros((lb.max()+1,3),np.float32);tav[lb[sano]]=c[sano];col=np.where(sano[...,None],c,tav[lb]);col=np.where(alone[...,None],INK,col)
    # briciole staccate
    k,ll,st,_=cv2.connectedComponentsWithStats((T>.12).astype(np.uint8))
    for i in range(1,k):
        if st[i,4]<120:T[ll==i]=0
    corpoI=np.dstack([col,T*255]).round().astype(np.uint8)
    pezzi=[('b',corpoI)]
    # effetti
    aa=np.where(np.isin(L,fx),a,0).astype(np.uint8)
    if (fx or fxm.any()) and not tuttuno:
        F=np.zeros((h*4,w*4,4),np.uint8)
        if fx:
            q_=aa[...,None]/255.;c2,_=su(rgb,aa);a2=np.clip((244-c2.min(2).astype(np.float32))/52,0,1) # segni su foglio bianco: la trasparenza viene dal colore, i pieni restano pieni
            if nm in('dice','scatto'):
                k,ll,st,_=cv2.connectedComponentsWithStats((a2<.5).astype(np.uint8),connectivity=4)
                for i in range(1,k):
                    if ll[0,0]!=i and st[i,4]<9000:a2[ll==i]=1
            k,ll,st,_=cv2.connectedComponentsWithStats((a2>.3).astype(np.uint8))
            for i in range(1,k):
                if st[i,4]<60:a2[ll==i]=0
            # colore pieno anche sul bordo (via l'alone bianco)
            pm=(c2-255*(1-a2[...,None]))/np.maximum(a2[...,None],.25);F=np.dstack([np.clip(pm,0,255),a2*255]).round().astype(np.uint8)
        if fxm.any():
            q=cv2.dilate(fxm.astype(np.uint8),K(2))>0;q&=~corpo;F[q]=np.dstack([c,al*255]).round().astype(np.uint8)[q]
        scuri=F[...,3]>120
        if scuri.any() and F[scuri][:,:3].max(1).mean()<110: # segni neri (!, ?, linee): filo bianco, altrimenti sul nero spariscono
            d=cv2.distanceTransform(1-scuri.astype(np.uint8),cv2.DIST_L2,5);o=np.clip(4.6-d,0,1);q=F[...,3:]/255.;t=q[...,0]+o*(1-q[...,0]);F=np.dstack([(F[...,:3]*q+255*(o*(1-q[...,0]))[...,None])/np.maximum(t,1e-3)[...,None],t*255]).round().astype(np.uint8)
        pezzi.append(('f',F))
    # impacchetta: un pezzo accanto all'altro
    tut=np.zeros((h*4,w*4),bool)
    for _,I in pezzi:tut|=I[...,3]>6
    Y,X=np.where(tut);X0,Y0,X1,Y1=X.min(),Y.min(),X.max()+1,Y.max()+1;lay=[];im_=[];cx=0
    for k_,I in pezzi:
        Y,X=np.where(I[...,3]>6)
        if not len(X):continue
        q=I[Y.min():Y.max()+1,X.min():X.max()+1];q=q.copy();q[q[...,3]==0]=0;im_.append(q);lay.append([k_,int(X.min()-X0),int(Y.min()-Y0),q.shape[1],q.shape[0],cx,0]);cx+=q.shape[1]+4
    H=max(q.shape[0] for q in im_);at=np.zeros((H,cx-4,4),np.uint8)
    for q,L_ in zip(im_,lay):at[:q.shape[0],L_[5]:L_[5]+q.shape[1]]=q
    Image.fromarray(at[...,[2,1,0,3]]).save(f'{OUT}/{nm}.webp',quality=90,alpha_quality=95,method=6)
    META[nm]=dict(w=int(X1-X0),h=int(Y1-Y0),W=at.shape[1],H=H,l=lay);print(nm,META[nm]['w'],META[nm]['h'],[z[0] for z in lay],flush=True)
if solo:json.dump(META,open(OUT+f'/meta-prova.json','w'))
elif True:json.dump(META,open(OUT+'/meta.json','w'))
