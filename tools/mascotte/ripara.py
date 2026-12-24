# Mascotte, passo 4 (24 dic): ripara gli atlanti già passati da bordo.py. Uso: python3 ripara.py <cartella di partenza> [posa ...]
# Parte SEMPRE dalle pose prima della pulizia (mai dalle proprie uscite) e scrive in mascotte/. Misure in NKF invariate.
import cv2,numpy as np,json,re,os,sys
from PIL import Image
Q=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..');S=open(Q+'/src/app.js',encoding='utf-8').read()
F=json.loads(re.search(r'const NKF=(\{.*?\});?\n',S)[1]);INK=np.array((14,11,13.));BIA=np.array((252,253,249.))
K=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1));P=20
NO=set();NOOCCHI={'steso','sdraiato','spia','sedia','evviva2','calcetto','amore'};SOTTILE={'pensa':5.,'porta':5.,'canta':5.5} # occhi riusciti peggio con la curva: restano quelli di prima
NOPALP={'steso','calcetto','evviva2','vinco','cupo','ansia','lingua'} # palpebra nel posto sbagliato o solo a meta': meglio nessun battito
u8=lambda m:np.asarray(m).astype(np.uint8)
def carica(f,im,solo=None,no='lq'):
    H,W=f['h']+2*P,f['w']+2*P;C=np.zeros((H,W,4))
    for k,x,y,w,h,ax,ay,*_ in f['l']:
        if (solo and k not in solo) or (not solo and k in no):continue
        z=im[ay:ay+h,ax:ax+w].astype(float);q=z[...,3:]/255;v=C[y+P:y+P+h,x+P:x+P+w];a=v[...,3:]/255;n=q+a*(1-q)
        v[...,:3]=(z[...,:3]*q+v[...,:3]*a*(1-q))/np.maximum(n,1e-4);v[...,3:]=n*255
    return C
def posa(f,im,ks,fn):
    for k,x,y,w,h,ax,ay,*_ in f['l']:
        if k in ks:im[ay:ay+h,ax:ax+w]=fn(im[ay:ay+h,ax:ax+w].astype(float),slice(y+P,y+P+h),slice(x+P,x+P+w)).clip(0,255).round().astype(np.uint8)
def sopra(z,col,q): # mette col con copertura q sopra z
    q=q[...,None];a=z[...,3:]/255;n=q+a*(1-q);return np.dstack([(col*q+z[...,:3]*a*(1-q))/np.maximum(n,1e-4),n*255])
def bordi(f,im):
    # crepe sottili e grana nella fascia nera del contorno
    A=carica(f,im)[...,3];d=cv2.distanceTransform(u8(cv2.morphologyEx(u8(A>120),cv2.MORPH_CLOSE,K(2))),cv2.DIST_L2,5)
    def fn(z,sy,sx):
        dd=d[sy,sx];a=u8(z[...,3]);c=cv2.morphologyEx(a,cv2.MORPH_CLOSE,K(2));buco=(c.astype(int)-a>10)&(dd>2)
        ow=(z[...,3:]>245).astype(np.float32);bl=cv2.GaussianBlur((z[...,:3]*ow).astype(np.float32),(0,0),2)/np.maximum(cv2.GaussianBlur(ow[...,0],(0,0),2),1e-3)[...,None];z[...,:3][buco]=bl[buco];z[...,3][buco]=np.maximum(c,250)[buco]
        rgb=z[...,:3].astype(np.uint8);mx=rgb.max(2).astype(int);mn=rgb.min(2).astype(int)
        op=cv2.morphologyEx(rgb,cv2.MORPH_OPEN,K(3));sc=op.max(2)<62
        g=(mx-op.max(2)>8)&sc&(mx-mn<60)&(dd<18)&(z[...,3]>200);z[...,:3][g]=op[g]
        med=cv2.medianBlur(z[...,:3].astype(np.uint8),7);nero=u8((abs(rgb.astype(int)-np.array((24,20,22))).max(2)<7)&(z[...,3]>200))
        ch=cv2.dilate(u8((mx>150)&(z[...,3]>200)),K(4))>0
        J=(cv2.dilate(nero,K(2))>0)&ch&(dd>4)&(dd<26)&(z[...,3]>250);z[...,:3][J]=med[J];return z
    posa(f,im,'cmgt',fn)
def liscia(R,ok,N):
    # raggio dell'occhio per angolo: scarta gli scarti dalla mediana e liscia, chiudendo i tratti senza misura
    I=np.arange(N);k=np.where(ok)[0]
    if len(k)<N*.35:return None
    X=lambda r,o:np.interp(I,np.r_[o[-1]-N,o,o[0]+N],np.r_[r[o[-1]],r[o],r[o[0]]])
    r=X(R,k);med=np.median(np.stack([np.roll(r,j) for j in range(-14,15)]),0);k=np.where(ok&(abs(r-med)<3.5))[0]
    if len(k)<N*.3:return None
    r=X(r,k);v=np.zeros(N);w=0
    for j in range(-16,17):g=np.exp(-(j/6.)**2/2);v+=np.roll(r,j)*g;w+=g
    return v/w
RIT=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'ritocchi.json'))) # riquadri segnati a mano nel controllo (coordinate nell'atlante)
def vicino(z,M,r=4): # colore dei pixel buoni attorno
    ow=(~M&(z[...,3]>245)).astype(np.float32);k=np.maximum(cv2.GaussianBlur(ow,(0,0),r),1e-4);return np.dstack([cv2.GaussianBlur((z[...,j]*ow).astype(np.float32),(0,0),r)/k for j in range(3)])
def ritocchi(p,f,im):
    for k,z_,x,y,w,h in RIT.get(p,[]):
        a=[l for l in f['l'] if l[0]==z_[0] and l[5]-3<=x+w/2<=l[5]+l[3]+3 and l[6]-3<=y+h/2<=l[6]+l[4]+3]
        if not a:continue
        l=a[0];Z=im[l[6]:l[6]+l[4],l[5]:l[5]+l[3]];x-=l[5];y-=l[6];m=3;B=np.zeros(Z.shape[:2],bool);B[max(0,y-m):y+h+m,max(0,x-m):x+w+m]=1
        z=Z.astype(float);mx,mn=z[...,:3].max(2),z[...,:3].min(2);lu=(mn>95)&(mx-mn<48)&(z[...,3]>0)
        if k=='via':
            n,q,s,_=cv2.connectedComponentsWithStats(u8(z[...,3]>6))
            for i in range(1,n):
                M=q==i
                if (M&B).sum()>.85*M.sum() and (s[i,4]<320 or z[...,3][M].max()<215):Z[M]=0
        elif k=='buco':
            c=cv2.morphologyEx(u8(z[...,3]>245),cv2.MORPH_CLOSE,K(6));M=B&(c>0)&(z[...,3]<250);Z[M]=np.dstack([vicino(z,z[...,3]<250),np.full(M.shape,255.)])[M].astype(np.uint8)
        elif k=='nero' and (B&lu).sum()<1500:M=B&(cv2.dilate(u8(lu&B),K(1))>0)&(z[...,3]>0);Z[M,:3]=(24,20,22)
def tagli(f,im):
    # dove mano o gamba si staccano dal corpo: via il filo bianco sul taglio, e il corpo continua sotto il pezzo (niente fessure in movimento)
    C=carica(f,im);d=cv2.distanceTransform(u8(cv2.copyMakeBorder(u8(C[...,3]>120),1,1,1,1,cv2.BORDER_CONSTANT)),cv2.DIST_L2,5)[1:-1,1:-1]
    MG=carica(f,im,'mg')[...,3]
    if not (MG>0).any():return
    def filo(z,sy,sx):
        op=u8(z[...,3]>120);e=cv2.distanceTransform(cv2.copyMakeBorder(op,1,1,1,1,cv2.BORDER_CONSTANT),cv2.DIST_L2,5)[1:-1,1:-1];mx,mn=z[...,:3].max(2),z[...,:3].min(2)
        lu=(mn>105)&(mx-mn<42)&(e<5)&(op>0);n,l,s,_=cv2.connectedComponentsWithStats(u8(lu))
        for i in range(1,n):
            if s[i,4]>260:lu[l==i]=0
        lu=cv2.dilate(u8(lu),K(1))>0;lu&=(e<6);z[...,:3][lu]=vicino(z,lu,2.5)[lu];return z
    posa(f,im,'mg',filo);C=carica(f,im,no='lqtpwf')
    def sotto(z,sy,sx):
        v=(z[...,3]<250)&(cv2.dilate(u8(z[...,3]>200),K(9))>0)&(MG[sy,sx]>250)&(d[sy,sx]>9)&(C[sy,sx][...,3]>250);z[v]=C[sy,sx][v];z[...,3][v]=255;return z
    posa(f,im,'c',sotto)
def stipite(f,im): # porta: l'occhio e la palpebra non escono sullo stipite
    c=carica(f,im,'c');v=c[...,:3];g=cv2.morphologyEx(u8((v.min(2)>120)&(v.max(2)-v.min(2)<30)&(c[...,3]>200)),cv2.MORPH_OPEN,K(9));g[:,:int(f['t'][2]*.6)]=0;xs=np.where(g.sum(0)>f['h']*.4)[0]
    if len(xs):
        X=xs[0]-3
        def fn(z,sy,sx):z[:,max(0,X-sx.start):,3]=0;return z
        posa(f,im,'twpql',fn)
def palpebre(p,f,im):
    # al battito la palpebra copre tutto l'occhio, anche i pezzi rimasti nella testa
    L=[l for l in f['l'] if l[0]=='l'];
    if not L:return
    if p in NOPALP:
        for l in L:im[l[6]:l[6]+l[4],l[5]:l[5]+l[3],3]=0
        return
    if p=='corre':l=L[0];im[l[6]:l[6]+l[4],l[5]:l[5]+int(l[3]*.4),3]=0 # ciuffo scambiato per occhio
    C=carica(f,im,no='lqf');W=carica(f,im,'w')[...,3]>60;l=carica(f,im,'l');c=C[...,:3];mx,mn=c.max(2),c.min(2);b=u8((mx-mn<20)&(mn>170)&(C[...,3]>200));n,q,s,_=cv2.connectedComponentsWithStats(b|u8(W&(l[...,3]>0)))
    t=np.unique(q[W&(l[...,3]>100)]);R=u8(np.isin(q,t[t>0]))
    nt=cv2.morphologyEx(u8((mx<125)&(C[...,3]>200)),cv2.MORPH_OPEN,K(6));n,q,s,_=cv2.connectedComponentsWithStats(nt);vic=cv2.dilate(R,K(4))>0
    for i in range(1,n):
        if 60<s[i,4]<5200 and (vic&(q==i)).sum()>.12*s[i,4]:R|=cv2.dilate(u8(q==i),K(2))
    if R.sum()>3*max(1,W.sum()):return
    R=cv2.morphologyEx(R,cv2.MORPH_CLOSE,K(5));R=cv2.dilate(R,K(1));n,q,s,_=cv2.connectedComponentsWithStats(1-R,connectivity=4)
    for i in range(1,n):
        if s[i,4]<400:R[q==i]=1
    M=(R>0)&(l[...,3]<220);lc=l[...,:3];ok=(l[...,3]>240)&(lc.max(2)>180)
    if not ok.any():return
    col=np.median(lc[ok],0)
    def fn(z,sy,sx):
        m=M[sy,sx];z[m]=(*col,255);return z
    posa(f,im,'l',fn)
def dividi(B,pd):
    # un'area per occhio: se il bianco dei due occhi si tocca si taglia a meta' fra le pupille
    n,l,st,ce=cv2.connectedComponentsWithStats(B);m,lp,sp,_=cv2.connectedComponentsWithStats(cv2.morphologyEx(cv2.morphologyEx(pd&B,cv2.MORPH_CLOSE,K(3)),cv2.MORPH_OPEN,K(7)));o=l.copy();nu=n
    for i in range(1,n):
        J=[j for j in range(1,m) if (l[lp==j]==i).mean()>.5 and sp[j,4]>250];J=sorted(J,key=lambda j:-sp[j,4])[:2]
        if len(J)==2 and sp[J[1],4]>.25*sp[J[0],4]:
            d=[cv2.distanceTransform(u8(lp!=j),cv2.DIST_L2,5) for j in J];o[(l==i)&(d[1]<d[0])]=nu;nu+=1
    S=[];Z=[]
    for i in range(nu):
        y,x=np.where(o==i);S.append((x.min(),y.min(),np.ptp(x)+1,np.ptp(y)+1,len(x)) if len(x) else (0,0,0,0,0));Z.append((x.mean(),y.mean()) if len(x) else (0,0))
    return nu,o,np.array(S),np.array(Z)
def occhi(p,f,im):
    L=[l for l in f['l'] if l[0]=='w']
    if not L:return
    x0c=L[0][1]+P;T=carica(f,im,'t');W=carica(f,im,'w')[...,3];PU=carica(f,im,'p');C=carica(f,im,no='lqf');ta=T[...,3];H_,W_=ta.shape
    buco=u8((W>60)&(ta<200));buco=cv2.morphologyEx(buco,cv2.MORPH_CLOSE,K(2))
    c=C[...,:3];r,g,b=c[...,0],c[...,1],c[...,2];mx,mn=c.max(2),c.min(2);pelle=(r-g>20)&(r>130)&(b-r>-45)&(C[...,3]>200)&(buco==0)
    pd=u8((PU[...,3]>120)&(PU[...,:3].max(2)<125));td=u8((ta>200)&(T[...,:3].max(2)<115))
    n,l,st,ce=dividi(cv2.morphologyEx(buco,cv2.MORPH_OPEN,K(3)),pd);tieni=np.zeros((H_,W_),np.uint8);TO=np.zeros((H_,W_),np.uint8);PL=TO.copy();CU=TO.copy();N=240;rep=[]
    for i in range(1,n):
        if st[i,4]<250:continue
        E=u8(l==i);pp=cv2.morphologyEx(cv2.morphologyEx(pd&cv2.dilate(E,K(2)),cv2.MORPH_CLOSE,K(3)),cv2.MORPH_OPEN,K(6));m,lp,sp,cp=cv2.connectedComponentsWithStats(pp)
        if p=='corre' and ce[i][0]<x0c+L[0][3]*.4:tieni|=cv2.dilate(E,K(4));continue
        if m<2:tieni|=cv2.dilate(E,K(3));continue
        j=1+np.argmax(sp[1:,4]);q=u8(lp==j);tieni|=cv2.dilate(q,K(2));rp=np.sqrt(sp[j,4]/np.pi)
        # pezzo di pupilla rimasto nella testa quando l'occhio era stato tagliato: si chiude solo il cuneo bianco fra i due
        nt=cv2.morphologyEx(td,cv2.MORPH_OPEN,K(5));m2,l2,s2,c2=cv2.connectedComponentsWithStats(nt);fetta=np.zeros_like(q)
        for z in range(1,m2):
            M=l2==z
            if 80<s2[z,4]<sp[j,4]*1.3 and np.hypot(*(c2[z]-cp[j]))<rp*1.5 and (cv2.dilate(q,K(9))[M]>0).any() and max(s2[z,2:4])<rp*2.6:fetta|=u8(M)
        pu=q|fetta
        if fetta.any():
            tieni|=0;hu=cv2.fillPoly(np.zeros_like(q),[cv2.convexHull(np.argwhere(pu)[:,::-1].astype(np.int32))],1);hu=cv2.erode(hu,K(1))
            ne,le,se,_=cv2.connectedComponentsWithStats(u8((mn>105)&((buco>0)|(ta>200))&(cv2.dilate(hu,K(3))>0)));fuo=(cv2.dilate(hu,K(3))>0)&(hu==0)
            for z in range(1,ne):
                if (fuo&(le==z)).any():CU|=u8((le==z)&(hu>0))
        pg=cv2.dilate(pu,K(2));cx,cy=ce[i];R=np.zeros(N);ok=np.zeros(N,bool);sano=np.zeros(N,bool);sp_=[]
        dk=(td>0)&(pg==0);A=np.linspace(0,2*np.pi,N,endpoint=False)
        for a_,t in enumerate(A):
            q_=np.arange(4,max(st[i,2:4])*1.2,.5);X=np.round(cx+np.cos(t)*q_).astype(int);Y=np.round(cy+np.sin(t)*q_).astype(int);v=(X>=0)&(Y>=0)&(X<W_)&(Y<H_);X,Y,q_=X[v],Y[v],q_[v]
            B=buco[Y,X]>0
            if not B.any():continue
            u=np.where(B)[0][-1];D=dk[Y,X];S_=pelle[Y,X];G=pg[Y,X]>0
            s_=np.where(S_[u:])[0];d_=np.where(D[:u+26])[0];d_=d_[d_>u-6] if len(d_) else d_
            if len(d_) and (not len(s_) or d_[0]<u+s_[0]+2):
                e=d_[0]
                while e<len(D) and D[e]:e+=1
                w_=q_[min(e,len(q_)-1)]-q_[d_[0]]
                if w_>=3:R[a_]=q_[d_[0]];ok[a_]=sano[a_]=True;sp_.append(w_);continue
            if len(s_) and s_[0]<8:R[a_]=q_[u+s_[0]]-6;ok[a_]=not G[max(0,u-2)]
        th=float(np.clip(np.median(sp_) if sp_ else 6,5,7.5))*.9;th=min(th,SOTTILE.get(p,9))
        ro=~ok|~sano # tratti rovinati, solo se abbastanza lunghi
        ro=cv2.morphologyEx(np.tile(u8(ro),3)[None],cv2.MORPH_OPEN,np.ones((1,3)))[0][N:2*N]>0
        rr=liscia(R,ok,N)
        if rr is None:rep.append('curva no');continue
        # non toccare dove la pelle e' lontana (capelli, altro occhio, occhio tagliato)
        rr=rr+th/2;pt=np.stack([cx+np.cos(A)*rr,cy+np.sin(A)*rr],1);poli=cv2.fillPoly(np.zeros_like(q),[np.round(pt).astype(np.int32)],1)
        vic=cv2.dilate(u8(pelle),K(9));dr=np.array([ro[a_] and vic[int(np.clip(pt[a_,1],0,H_-1)),int(np.clip(pt[a_,0],0,W_-1))]>0 for a_ in range(N)])
        dr=cv2.dilate(np.tile(u8(dr),3)[None],np.ones((1,7)))[0][N:2*N]>0
        TR=np.zeros((H_,W_),np.uint8)
        for a_ in range(N):
            if dr[a_] and dr[(a_+1)%N]:
                z=[np.round(pt[k]*16).astype(int) for k in (a_,(a_+1)%N)];cv2.line(TR,tuple(map(int,z[0])),tuple(map(int,z[1])),255,int(round(th)),cv2.LINE_AA,4)
        lim=(cv2.dilate(E,K(4))>0)&(pg==0)&((l==0)|(l==i));TO=np.maximum(TO,TR*lim)
        fu=(E|((buco)&cv2.dilate(E,K(4))))&(1-poli);PL|=fu;rep.append(f'{dr.mean():.2f} t{th:.0f}')
    altri=cv2.dilate(u8(n>1),K(1))
    print(p,rep)
    q=TO/255.
    # il bianco uscito dal contorno torna del colore della pelle vicina
    PL=u8((PL>0)&(buco>0));base=C[...,:3].astype(np.uint8);sk=cv2.inpaint(base,cv2.dilate(u8((~pelle)),np.ones((1,1),np.uint8)),3,cv2.INPAINT_NS) if PL.any() else base
    pw=cv2.GaussianBlur(pelle.astype(np.float32),(0,0),6);pc=np.dstack([cv2.GaussianBlur((c[...,k]*pelle).astype(np.float32),(0,0),6) for k in range(3)])/np.maximum(pw,1e-3)[...,None]
    pc=np.where((pw>.02)[...,None],pc,np.array((250,176,228.)));zona=cv2.dilate(buco,K(12))>0
    bian=(mx-mn<17)&(mn>178)&(C[...,3]>200);lont=cv2.erode(u8(~(pelle|(mx<120))),K(3))>0
    def testa(z,sy,sx):
        gr=bian[sy,sx]&(z[...,3]>250)&zona[sy,sx]&lont[sy,sx];z[...,:3][gr]=BIA
        z=sopra(z,pc[sy,sx],PL[sy,sx].astype(float));z=sopra(z,np.array((22,17,18.)),cv2.GaussianBlur(cv2.dilate(CU,K(1)).astype(np.float32),(0,0),.7)[sy,sx]);return sopra(z,INK,q[sy,sx])
    posa(f,im,'t',testa);ch=cv2.morphologyEx(buco,cv2.MORPH_CLOSE,K(4))>0
    def bia(z,sy,sx):
        k=ch[sy,sx]|(z[...,3]>60);z[k]=(*BIA,255);return z
    posa(f,im,'w',bia);tk=cv2.GaussianBlur(tieni.astype(np.float32),(0,0),.8)
    def pup(z,sy,sx):z[...,3]*=tk[sy,sx];return z
    posa(f,im,'pq',pup);cop=np.maximum(q,PL)
    def pal(z,sy,sx):z[...,3]*=1-cop[sy,sx];return z
    posa(f,im,'l',pal)
if __name__=='__main__':
    da=sys.argv[1]
    for p in sys.argv[2:] or F:
        if p in NO:continue
        im=np.array(Image.open(f'{da}/{p}.webp').convert('RGBA'));f=F[p];bordi(f,im);ritocchi(p,f,im);tagli(f,im)
        if p not in NOOCCHI:occhi(p,f,im);palpebre(p,f,im)
        if p=='porta':stipite(f,im)
        Image.fromarray(im).save(f'{Q}/mascotte/{p}.webp',quality=92,method=5,alpha_quality=95)
