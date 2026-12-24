# Mascotte, passo 2: da b.pkl crea mascotte/*.webp e meta.json (= NKF in src/app.js).
import cv2,numpy as np,pickle,json,os,sys
D=pickle.load(open('b.pkl','rb'));K=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
N={3:'fermo',1:'fermo2',4:'fermo3',2:'cammina',8:'gratta',5:'passo',6:'marcia',12:'seduto',10:'accucciato',11:'attesa',9:'ehi',13:'aterra',21:'evviva',25:'evviva2',28:'soffia',18:'soffia2',19:'cotto',17:'urla',24:'mani',20:'irritato',26:'scettico',31:'annoiato',32:'dorme',34:'vinco',35:'clip',37:'serio',38:'cupo',40:'posa',36:'cosa',42:'trama',33:'aura',41:'foglio',43:'spavaldo',54:'calcio',59:'balla2',56:'balla',53:'indica',52:'scatto',49:'legge',50:'tablet',45:'boh',47:'nuca',48:'canta',69:'cade',70:'primo',71:'ginocchia',74:'steso',75:'gira',73:'insu',76:'beve',72:'brilla',67:'amore',68:'porta',81:'la',88:'ansia',84:'rabbia',82:'lingua',85:'piange',90:'spia',86:'giu',87:'nuvolo',92:'panico',95:'relax',101:'figo',100:'punta',102:'indica2',103:'corre',99:'capriola',111:'crolla',104:'schermo',98:'dritto',108:'idea',105:'dice',127:'spalle',121:'sedia',120:'shock',124:'abbraccio',125:'sbircia',122:'pensa',119:'ok',126:'pancia',123:'calcetto',128:'sdraiato'}
LEG=[74,123,54,59,6,128,95,32,126,103,75]
OUT='../../mascotte';os.makedirs(OUT,exist_ok=True)
CR=(230,239,244)
def rgba(c,a):return np.dstack([c,np.clip(a,0,255).astype(np.uint8)])
def soft(m,r=1.1):return cv2.GaussianBlur((m>0).astype(np.uint8)*255,(0,0),r)
def contour(sil,excl=None,r=5):
    o=cv2.dilate((sil>120).astype(np.uint8),K(r));o=cv2.GaussianBlur(o*255,(0,0),1.1)
    if excl is not None:o[excl>0]=0
    return o
def under(col,al,oc,cc=CR):  # disegna (col,al) sopra un contorno crema
    A=al.astype(np.float32)/255;O=oc.astype(np.float32)/255;T=A+O*(1-A);C=(col*A[...,None]+np.array(cc)*(O*(1-A))[...,None])/np.maximum(T,1e-3)[...,None];return rgba(np.clip(C,0,255).astype(np.uint8),T*255)
META={};prev={};tot=0
for b,o in D.items():
    nm=N.get(b)
    if not nm:print('senza nome',b);continue
    c,a=o['c'],o['a'].copy();h,w=a.shape
    if b==41:
        ho=(a<120).astype(np.uint8);n_,l_,s_,_=cv2.connectedComponentsWithStats(ho)
        for i_ in range(1,n_):
            if 200<s_[i_,4] and s_[i_,0]>0 and s_[i_,1]>0 and s_[i_,0]+s_[i_,2]<w and s_[i_,1]+s_[i_,3]<h:q_=cv2.dilate((l_==i_).astype(np.uint8),K(4))>0;c=c.copy();lo=q_&(a<250);c[lo&(l_==i_)]=(250,250,250);a[q_]=255
    hm=(o['hm']>127).astype(np.uint8)
    # effetti staccati dal personaggio
    n,l,s,_=cv2.connectedComponentsWithStats((a>110).astype(np.uint8));hl=np.bincount(l[o['hair']>0],minlength=n);hl[0]=0;mainl=int(np.argmax(hl));fxm=np.zeros((h,w),np.uint8)
    for i in range(1,n):
        if i!=mainl:fxm|=(l==i).astype(np.uint8)
    fxA=np.zeros((h,w,4),np.uint8);af=o['af'];cf=o['cf']
    f1=cv2.dilate(fxm,K(3))&(l!=mainl).astype(np.uint8);sm=cv2.GaussianBlur(c,(0,0),1.5).astype(int);back=None
    if b==33:back=((sm[...,2]-sm[...,0]>22)&(sm[...,1]>165)).astype(np.uint8);back=cv2.morphologyEx(back,cv2.MORPH_CLOSE,K(5))
    if b==85:f1|=cv2.morphologyEx(((sm[...,0]>200)&(sm[...,0]-sm[...,2]>45)&(sm[...,1]>130)).astype(np.uint8),cv2.MORPH_CLOSE,K(5))
    F=np.where(f1>0,a,0);fxA=rgba(c,F);m2=af>F;fxA[m2]=rgba(cf,af)[m2]
    if b!=85:a[f1>0]=0
    layers=[]
    if back is not None:layers.append(('z',rgba(c,np.where(cv2.dilate(back,K(2))>0,a,0)),None));a=np.where((back>0)&(hm==0),0,a).astype(np.uint8);n,l,s,_=cv2.connectedComponentsWithStats((a>110).astype(np.uint8));a[(l!=1+np.argmax(s[1:,4]))]=0
    body=((a>0)&(hm==0)).astype(np.uint8);bodyS=((a>120)&(hm==0)).astype(np.uint8)
    # mani
    hands=[];hood=o['hood'];cut=np.zeros((h,w),np.uint8);dh=cv2.distanceTransform(1-hood,cv2.DIST_L2,5)
    for M in sorted(o['pinks'],key=lambda M:-M.sum())[:4]:
        if M.sum()<420 or b in(18,28,104,76,49,50,41,24,90,35,99,42,47,82,86,111,32,125):continue
        if (cv2.dilate(o['jean'].astype(np.uint8),K(8))[M]).mean()>.3:continue
        R=cv2.dilate(M.astype(np.uint8),K(15))&(dh>3).astype(np.uint8)&body&(cv2.distanceTransform(1-M.astype(np.uint8),cv2.DIST_L2,5)<10).astype(np.uint8)
        con=cv2.dilate(M.astype(np.uint8),K(16))&hood
        if con.sum()<40:continue
        p=np.argwhere(con).mean(0);hands.append((R,(p[1],p[0])))
        if len(hands)==2:break
    legs=None
    if b in LEG:
        J=o['jean'].astype(np.uint8);J=cv2.morphologyEx(J,cv2.MORPH_OPEN,K(4));dj=cv2.distanceTransform(1-J,cv2.DIST_L2,5);oth=hood|hm
        for R,_p in hands:oth=oth|R
        do=cv2.distanceTransform(1-oth,cv2.DIST_L2,5);LG=((dj<do)&(body>0)).astype(np.uint8);LG=cv2.morphologyEx(LG,cv2.MORPH_OPEN,K(3));n7,l7,s7,_=cv2.connectedComponentsWithStats(LG);LG=(l7==1+np.argmax(s7[1:,4])).astype(np.uint8)
        con=cv2.dilate(LG,K(10))&hood
        if con.sum()>60:p=np.argwhere(con).mean(0);legs=(LG,(p[1],p[0]))
    rest=body.copy()
    parts=[(R,p,'m') for R,p in hands]+([(legs[0],legs[1],'g')] if legs else [])
    dhm=cv2.distanceTransform(1-((bodyS)).astype(np.uint8),cv2.DIST_L2,5);keepH=(hm>0)&(dhm<24)
    ba=np.where((hm==0)|keepH,a,0)
    for R,p,k in parts:
        rr=60 if k=='g' else 20;yy,xx=np.mgrid[0:h,0:w];nearp=((xx-p[0])**2+(yy-p[1])**2)<rr*rr;ba=np.where((R>0)&~nearp,0,ba)
    ba=ba.astype(np.uint8);allm=np.zeros((h,w),np.uint8)
    layers.append(('c',under(c,ba,np.where(cv2.dilate(hm&(1-keepH.astype(np.uint8)),K(2))>0,0,contour(ba))),None))
    bs=cv2.dilate((ba>120).astype(np.uint8),K(1))
    for R,p,k in parts:
        ra=cv2.min(a,soft(cv2.dilate(R,K(1)),.8));layers.append((k,under(c,ra,contour(ra,bs)),p))
    # testa
    U=np.zeros((h,w),np.uint8);E_=o['ey'] if len(o['ey'])==2 or b in(74,) else o['ey']
    ha=cv2.min(a,soft(hm,1.0));hp=None
    con=cv2.dilate(hm,K(6))&bodyS;hp=np.argwhere(con).mean(0)[::-1] if con.sum()>30 else (w/2,h*.6)
    pl=[];E2=[]
    for E,pm,z in E_:
        if pm.sum()<120 or E.sum()<300:continue
        E2.append((E,pm,z));U|=E
    c2=c.copy();hh=ha.copy();hh[cv2.erode(U,K(1))>0]=0
    if E2:
        pc=np.median(c[(sm[...,2]>195)&(sm[...,2]-sm[...,1]>45)],0) if ((sm[...,2]>195)&(sm[...,2]-sm[...,1]>45)).any() else (220,150,250)
        pla=np.zeros((h,w,4),np.uint8);W=cv2.dilate(U,K(2))&(ha>0).astype(np.uint8);pla[W>0]=(250,252,252,255);layers.append(('w',pla,None))
        pa=np.zeros((h,w,4),np.uint8);pb=np.zeros((h,w,4),np.uint8)
        for E,pm,z in E2:
            q=soft(pm,.9);pa=np.where((q>pa[...,3])[...,None],rgba(c,q),pa)
            M=cv2.getRotationMatrix2D((z[0],z[1]),52,1);full=pm.sum()>.8*np.pi*(z[2]*1.05)**2
            r1=cv2.warpAffine(rgba(c,cv2.circle(np.zeros((h,w),np.uint8),(int(z[0]),int(z[1])),int(z[2]),255,-1)),M,(w,h),flags=cv2.INTER_LINEAR)
            cc=np.where(r1[...,3:]>200,r1[...,:3],c);
            wh=(cc.min(2)>170);cc=cc.copy();cc[wh&(r1[...,3]>200)&(cv2.erode(pm,K(4))==0)]=(28,24,26);pb=np.where((q>pb[...,3])[...,None],rgba(cc.astype(np.uint8),q),pb)
        layers+= [('p',pa,None),('q',pb,None)]
    layers.append(('t',under(c,hh,np.where(U>0,0,contour(ha,cv2.dilate((ba>120).astype(np.uint8)&(1-hm),K(1))))),tuple(hp)))
    if E2:
        ld=np.zeros((h,w,4),np.uint8)
        for E,pm,z in E2:
            q=cv2.dilate(E,K(1));m=soft(q,.8);sh=c.copy();sh[:]=pc;ys=np.argwhere(E);y0,y1=ys[:,0].min(),ys[:,0].max();x0,x1=ys[:,1].min(),ys[:,1].max();yl=y0+.62*(y1-y0)
            cv2.ellipse(sh,(int((x0+x1)/2),int(yl)),(int((x1-x0)/2)-1,max(2,int((y1-y0)*.17))),0,8,172,(26,20,24),7,cv2.LINE_AA);ld=np.where((m>ld[...,3])[...,None],rgba(sh,m),ld)
        layers.append(('l',ld,None))
    if (fxA[...,3]>60).sum()>60:
        fa=fxA[...,3];layers.append(('f',under(fxA[...,:3],fa,contour(fa,None,4)),None))
    # impacchetta
    items=[]
    for k,im,p in layers:
        ys,xs=np.where(im[...,3]>8)
        if not len(ys):continue
        x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1;items.append([k,im[y0:y1,x0:x1],int(x0),int(y0),p])
    ord_=sorted(range(len(items)),key=lambda i:-items[i][1].shape[0]);WM=max(w,max(i[1].shape[1] for i in items))+4;x=y=rh=0;pos={}
    for i in ord_:
        ih,iw=items[i][1].shape[:2]
        if x+iw+2>WM:x=0;y+=rh+2;rh=0
        pos[i]=(x,y);x+=iw+2;rh=max(rh,ih)
    HA=y+rh;at=np.zeros((HA,WM,4),np.uint8)
    for i,it in enumerate(items):X,Y=pos[i];at[Y:Y+it[1].shape[0],X:X+it[1].shape[1]]=it[1]
    f=f'{OUT}/{nm}.webp';from PIL import Image;Image.fromarray(cv2.cvtColor(at,cv2.COLOR_BGRA2RGBA)).save(f,quality=80,method=5,alpha_quality=80);tot+=os.path.getsize(f)
    ys,xs=np.where((hm>0)&(a>120));hb=[int(xs.min()),int(ys.min()),int(xs.max()),int(ys.max())]
    META[nm]=dict(w=w,h=h,W=WM,H=HA,t=hb,l=[[it[0],it[2],it[3],it[1].shape[1],it[1].shape[0],pos[i][0],pos[i][1]]+([round(float(it[4][0])),round(float(it[4][1]))] if it[4] else []) for i,it in enumerate(items)])
json.dump(META,open('meta.json','w'),separators=(',',':'));print(len(META),'pose',tot//1024,'KB','meta',os.path.getsize('meta.json'))
