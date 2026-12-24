# Mascotte, passo 1: ritaglia sprite.png e separa testa, corpo e occhi. Si lancia da questa cartella (serve opencv). Crea b.pkl e seg.png (controllo).
# sprite.png (il foglio originale di Nico) NON sta nel repository, che è pubblico: per rigenerare le pose va chiesto a lui e messo qui.
import cv2,numpy as np,json,pickle
S=4;im=cv2.imread('sprite.png',-1)
A=im[...,3];RGB=im[...,:3]
flat=(RGB*(A[...,None]/255.)+255*(1-A[...,None]/255.)).astype(np.uint8)
nb=(flat.min(2)<232).astype(np.uint8);m=cv2.dilate(nb,np.ones((5,5),np.uint8));n,l,s,c=cv2.connectedComponentsWithStats(m)
ids=[i for i in range(1,n) if s[i,4]>=60];big=[i for i in ids if s[i,4]>2500 and i not in(27,)]
FX={i:None for i in ids if i not in big};force={107:105,27:31,7:11,23:19,78:72,93:88,22:25,39:34}
for i in FX:
    if i in force:FX[i]=force[i];continue
    x,y,w,h=s[i,:4];b=min(big,key=lambda j:max(s[j,0]-x-w,x-s[j,0]-s[j,2],0)+max(s[j,1]-y-h,y-s[j,1]-s[j,3],0));FX[i]=b
K=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
def up(rgb,a):
    af=a.astype(np.float32)/255;pm=cv2.resize(rgb.astype(np.float32)*af[...,None],None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC);af=np.clip(cv2.resize(af,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC),0,1)
    c=pm/np.maximum(af,.02)[...,None];g=cv2.GaussianBlur(c,(0,0),3.2);c=np.clip(c+1.1*(c-g),0,255)
    af=np.clip((af-.38)/.3,0,1);return c.astype(np.uint8),(af*255).astype(np.uint8)
MAN={1:[(75,50),(101,47)],3:[(408,49),(432,48)],6:[(916,46),(940,44)],8:[(1105,52),(1130,50)],13:[(1973,48),(2003,47)],17:[(60,202),(91,202)],18:[],24:[],19:[(405,202),(432,202)],20:[(572,204),(602,203)],25:[(1092,207),(1119,201)],40:[],76:[],59:[],
33:[(1952,233),(1976,233)],34:[(107,359),(138,361)],36:[(399,365),(424,363)],38:[(767,355),(801,356)],47:[(1759,348),(1788,340)],48:[(1922,336),(1947,331)],49:[(82,513),(113,513)],50:[(237,519),(269,518)],52:[(466,518),(486,518)],56:[(915,508),(937,500)],
69:[(1604,488),(1620,485)],70:[],81:[(934,660),(958,659)],82:[(1105,664),(1138,660)],84:[(1285,659),(1311,657)],88:[(1973,669),(2004,665)],90:[(90,824),(118,820)],92:[(256,806),(278,805)],95:[(393,803),(409,795)],100:[(917,805),(942,802)],
102:[(1269,817),(1298,815)],105:[(1746,797),(1758,796)],108:[(1951,813),(1978,807)],119:[(255,967),(287,966)],122:[(756,970),(781,962)],124:[(1115,957),(1138,956)],126:[]}
out={}
for nb_,b in enumerate(big):
    fx=[i for i in FX if FX[i]==b];B=[b]+fx;x0=min(s[i,0] for i in B)-5;y0=min(s[i,1] for i in B)-5;x1=max(s[i,0]+s[i,2] for i in B)+5;y1=max(s[i,1]+s[i,3] for i in B)+5
    x0,y0=max(0,x0),max(0,y0);x1,y1=min(1536,x1),min(1024,y1);L=l[y0:y1,x0:x1];rgb=RGB[y0:y1,x0:x1]
    a0=np.where(L==b,A[y0:y1,x0:x1],0).astype(np.uint8);a1=np.where(np.isin(L,fx),A[y0:y1,x0:x1],0).astype(np.uint8)
    c,a=up(rgb,a0);cf,af=up(rgb,a1);h,w=a.shape
    B_,G_,R_=[c[...,k].astype(int) for k in range(3)];op=a>140;mx=c.max(2).astype(int);mn=c.min(2).astype(int)
    pink=op&(R_>195)&(B_>150)&(R_-G_>45)&(B_-G_>20)
    sm=cv2.GaussianBlur(c,(0,0),2.5).astype(int);sB,sG,sR=sm[...,0],sm[...,1],sm[...,2];sx=sm.max(2)
    hair=op&(sx<105)&(sR-sB>=9)&(sR-sG>=9);hood=op&(sx<95)&(sR-sB<=4)&(sB-sR<22)&(sx>24);jean=op&(sB-sR>=22)&(sB<190)
    white=op&(mn>205)
    ls=np.zeros((h,w),np.int32)
    def comps(M,mi):
        M=cv2.morphologyEx(M.astype(np.uint8),cv2.MORPH_OPEN,K(2));n2,l2,s2,_=cv2.connectedComponentsWithStats(M);return [(l2==i,s2[i]) for i in range(1,n2) if s2[i,4]>=mi]
    H=comps(cv2.morphologyEx(hair.astype(np.uint8),cv2.MORPH_CLOSE,K(4)),900);P=comps(pink,120);W=comps(white,80)
    if not H:out[b]=None;continue
    Hm=np.zeros((h,w),np.uint8);bigH=max(H,key=lambda t:t[1][4])
    for M,t in H:
        if t[4]>.12*bigH[1][4]:Hm|=M.astype(np.uint8)
    dH=cv2.distanceTransform(1-Hm,cv2.DIST_L2,5)
    other=[];lig=(white|pink|(op&(mn>150)))
    for M,t in comps(hood,150):
        X,Y,ww,hh=t[:4];ya,yb,xa,xb=max(0,Y-18),min(h,Y+hh+18),max(0,X-18),min(w,X+ww+18);r_=cv2.dilate(M[ya:yb,xa:xb].astype(np.uint8),K(14))>0;r_&=~M[ya:yb,xa:xb]
        if lig[ya:yb,xa:xb][r_].mean()<.4:other.append((M,t))
    hoodL=list(other);other+=comps(jean,150);O=np.zeros((h,w),np.uint8)
    for M,t in other:O|=(M&(Hm==0)).astype(np.uint8)
    head=Hm.copy();C=[('p',M,t) for M,t in P]+[('w',M,t) for M,t in W]
    if P:
        big_=[(M,t) for M,t in P if b not in(35,104) or dH[M].min()<14]
        Fm,ft=max(big_ or P,key=lambda z:z[1][4]);hu=lambda Z:cv2.fillPoly(np.zeros((h,w),np.uint8),[cv2.convexHull(np.argwhere(Z)[:,::-1].astype(np.int32))],1)
        if b in(86,99,127):Fm=np.zeros((h,w),bool)
        FH=cv2.dilate(hu(Fm),K(8)) if Fm.any() else np.zeros((h,w),np.uint8);AH=hu((Hm>0)|Fm)
        head|=Fm.astype(np.uint8)
        for k_,M,t in C:
            if k_=='p' and M is not Fm:(head if FH[M].mean()>.7 else O).__ior__(M.astype(np.uint8))
        for k_,M,t in C:
            if k_=='w':(head if (AH[M].mean()>.5 and FH[M].mean()>.12 and b not in(86,99,127,104)) else O).__ior__(M.astype(np.uint8))
    hc=cv2.morphologyEx(head,cv2.MORPH_CLOSE,K(5));hc[O>0]=0
    d1=cv2.distanceTransform((1-hc).astype(np.uint8),cv2.DIST_L2,5);d2=cv2.distanceTransform((1-O).astype(np.uint8),cv2.DIST_L2,5) if O.any() else np.full((h,w),1e6,np.float32)
    hm=((d1<=d2)&(a>0)&(d1<26)).astype(np.uint8)
    n3,l3,s3,_=cv2.connectedComponentsWithStats(hm);
    if n3>1:hm=(l3==1+np.argmax(s3[1:,4])).astype(np.uint8)
    hm=cv2.medianBlur(hm*255,9)
    ey=[];gray=cv2.cvtColor(c,cv2.COLOR_BGR2GRAY);HF=cv2.dilate(cv2.morphologyEx((hm>127).astype(np.uint8),cv2.MORPH_CLOSE,K(16)),K(10))
    if b not in(127,86,99,104,73,101,32,111):
        dk=((gray<140)&op).astype(np.uint8);dk=cv2.morphologyEx(dk,cv2.MORPH_CLOSE,K(3));dt=cv2.distanceTransform(dk,cv2.DIST_L2,5);dt[HF==0]=0
        wh=(mn>178)&op;cand=[];d_=dt.copy();mk=None
        if b in MAN:
            kk=min(168/w,150/h);mk=[((X-170*(nb_%12))/kk,(Y-152*(nb_//12))/kk) for X,Y in MAN[b]];dt=cv2.distanceTransform(dk,cv2.DIST_L2,5)
        for u_ in range(26 if mk is None else len(mk)):
            if mk is not None:
                X_,Y_=map(int,mk[u_]);q9=9;W_=dt[max(0,Y_-q9):Y_+q9,max(0,X_-q9):X_+q9];a_,b_=np.unravel_index(np.argmax(W_),W_.shape);y_,x_=max(0,Y_-q9)+a_,max(0,X_-q9)+b_;r_=max(6.,W_.max())
            else:y_,x_=np.unravel_index(np.argmax(d_),d_.shape);r_=d_[y_,x_]
            if r_<5.5:break
            cv2.circle(d_,(int(x_),int(y_)),int(r_*1.1)+2,0,-1);T_=np.linspace(0,2*np.pi,72,endpoint=False);pt=[];hit=0
            for t_ in T_:
                dx,dy=np.cos(t_),np.sin(t_);R=2.6*r_+16;last=None;st_=0;run=0;pe=None;wr=0
                for q_ in np.arange(r_*.6,R*1.9,1):
                    X,Y=int(x_+dx*q_),int(y_+dy*q_)
                    if not(0<=X<w and 0<=Y<h):break
                    if wh[Y,X]:
                        wr=wr+1 if run==0 else 1;run=0
                        if st_==0 and wr>=5:pe=q_-4;st_=1
                        if st_:last=q_
                    elif st_==1:
                        run+=1;wr=0
                        if run>3:break
                    else:
                        wr=0
                        if q_>r_*1.9+4:break
                if last and last-pe>1.5:hit+=1;pt.append((t_,last,pe))
                else:pt.append((t_,None,None))
            cand.append((hit/72,r_,x_,y_,pt))
        cand=[k_ for k_ in cand if k_[0]>(.4 if mk is None else .08)];cand.sort(key=lambda k_:-k_[0]*k_[1]**1.3);sel=[]
        for k_ in cand:
            if all(np.hypot(k_[2]-q_[2],k_[3]-q_[3])>(1.5*max(k_[1],q_[1])+6 if mk is None else 8) for q_ in sel) and (not sel or mk is not None or k_[1]>.42*sel[0][1]):sel.append(k_)
            if len(sel)==2:break
        for hit,r_,x_,y_,pt in sel:
            pes=[p_[2] for p_ in pt if p_[2]];pr=float(np.median(pes));lst=[]
            for t_,la,pe in pt:
                q_=la if la else pr*.92;lst.append(q_)
            L_=np.array(lst);L_=np.median(np.stack([np.roll(L_,k_) for k_ in(-2,-1,0,1,2)]),0)
            poly=np.array([(x_+np.cos(p_[0])*q_,y_+np.sin(p_[0])*q_) for p_,q_ in zip(pt,L_)])
            E=cv2.fillPoly(np.zeros((h,w),np.uint8),[cv2.convexHull(poly.astype(np.int32))],1)
            E&=(1-((pink|((sm[...,2]-sm[...,1]>35)))&op).astype(np.uint8))
            E=cv2.morphologyEx(E,cv2.MORPH_OPEN,K(4))
            Pm=cv2.circle(np.zeros((h,w),np.uint8),(int(x_),int(y_)),int(pr*1.12)+2,1,-1)&E&cv2.dilate(dk,K(1))
            ey.append((E,Pm,(float(x_),float(y_),pr,hit)))
        if len(ey)==2:
            X=ey[0][0]&ey[1][0]
            if X.any():ey=[(cv2.morphologyEx(E&(1-X),cv2.MORPH_OPEN,K(3)),p&(1-X),z) for E,p,z in ey]
        if ey:
            h2=(hm>127).astype(np.uint8);U=np.zeros((h,w),np.uint8)
            for E,p,z in ey:U|=E
            h2|=cv2.dilate(U,K(11))&op.astype(np.uint8);UR=cv2.dilate(U,K(22))
            add=np.zeros((h,w),np.uint8)
            for M,t in P:
                if (UR[M]).sum()>120 and M is not Fm and t[4]<3*max(1,Fm.sum()):add|=M.astype(np.uint8)
            if add.any():h2|=cv2.dilate(add,K(9))&op.astype(np.uint8)&(1-cv2.morphologyEx(((hood&(U==0))|jean).astype(np.uint8),cv2.MORPH_OPEN,K(5)))
            h2=cv2.morphologyEx(h2,cv2.MORPH_CLOSE,K(7))&op.astype(np.uint8);hm=cv2.medianBlur(h2*255,9)
    out[b]=dict(ey=ey,hood=np.maximum.reduce([M.astype(np.uint8) for M,t in hoodL]+[np.zeros((h,w),np.uint8)]),pinks=[M for M,t in P if (hm>127)[M].mean()<.4],jean=jean,hair=Hm,c=c,a=a,cf=cf,af=af,hm=hm,box=(int(x0),int(y0),int(x1),int(y1)),fx=fx)
pickle.dump(out,open('b.pkl','wb'));print(len(out),[k for k,v in out.items() if v is None])
T=[]
for b,o in out.items():
    if o is None:continue
    c=o['c'].copy();a=o['a'][...,None]/255.;v=(c*a+np.array([235,235,235])*(1-a)).astype(np.uint8);t=o['hm']>127;v[t]=(v[t]*.6+np.array([60,220,60])*.4).astype(np.uint8)
    for E,p,z in o['ey']:v[E>0]=(0,140,255);v[p>0]=(255,0,160)
    k=min(168/v.shape[1],150/v.shape[0]);v=cv2.resize(v,None,fx=k,fy=k,interpolation=cv2.INTER_AREA);q=np.full((152,170,3),255,np.uint8);q[:v.shape[0],:v.shape[1]]=v;cv2.putText(q,str(b),(2,12),0,.45,(0,0,255),1);T.append(q)
while len(T)%12:T.append(np.full((152,170,3),255,np.uint8))
cv2.imwrite('seg.png',np.vstack([np.hstack(T[i:i+12]) for i in range(0,len(T),12)]))
