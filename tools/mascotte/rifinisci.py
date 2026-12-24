import cv2,re,json,numpy as np,subprocess,sys
from PIL import Image
s=open('/home/claude/capri/src/app.js').read();i=s.index('const NKF=')+10;F,_=json.JSONDecoder().raw_decode(s[i:]) if s[i:i+2]=='{"' else (json.loads(subprocess.run(['node','-e','const s=require("fs").readFileSync("/home/claude/capri/src/app.js","utf8");const a=s.split("\\n").find(l=>l.startsWith("const NKF="));console.log(JSON.stringify(eval("("+a.slice(10).replace(/;\\s*(\\/\\*.*)?$/,"")+")")))'],capture_output=True,text=True).stdout),0)
VIA=set('steso evviva2 calcetto legge vinco cupo ansia lingua'.split())
R='/tmp/w/ani/repo/mascotte/';P='/tmp/w/ani/prima/';O='/home/claude/capri/mascotte/'
tolti={}
for p,f in F.items():
    a=np.array(Image.open(R+p+'.webp').convert('RGBA'));b=np.array(Image.open(P+p+'.webp').convert('RGBA'))
    for k,x,y,w,h,ax,ay,*_ in f['l']:
        if k=='l':a[ay:ay+h,ax:ax+w]=0 if p in VIA else b[ay:ay+h,ax:ax+w]
    n0=0
    for k,x,y,w,h,ax,ay,*_ in f['l']:
        if k in 'lz':continue
        z=a[ay:ay+h,ax:ax+w];n,l,st,_=cv2.connectedComponentsWithStats((z[...,3]>8).astype(np.uint8),connectivity=8)
        for i in range(1,n):
            m=l==i
            if st[i,4]<1500 and z[...,3][m].max()<190 or st[i,4]<14:z[m]=0;n0+=1
    tolti[p]=n0
    Image.fromarray(a).save(O+p+'.webp',quality=92,alpha_quality=100,method=6,exact=True)
print(len(F))

print({k:v for k,v in tolti.items() if v})
