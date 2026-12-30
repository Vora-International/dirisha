import cv2,numpy as np,sys
from PIL import Image
sys.path.insert(0,'..'); import logo2 as L
rng=np.random.default_rng(3)
rd=lambda f:np.asarray(Image.open(f'src/{f}.webp').convert('RGB')).astype(np.float32)
def sv(a,n,w=None,q=84):
    i=Image.fromarray(np.clip(a,0,255).astype(np.uint8)); 
    if w: i=i.resize((w,round(w*i.height/i.width)),Image.LANCZOS)
    i.save(f'img/{n}.webp',quality=q,method=6)
G=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
# ---------- building, day, cut out of its sky
D=rd('day').copy(); D[735:912,218:411]=D[494:671,218:411]; H,W=D.shape[:2]; Y,X=np.mgrid[:H,:W].astype(np.float32)
r,g,b=D[...,0],D[...,1],D[...,2]
blue=((b-r)>22)&(b>125)
solid=np.zeros((H,W),bool)
rl=377.5+(X-118)*(1.5/1620)                    # roof line
solid|=(Y>=rl)&(X>=118.5)&(X<=1737.5)&(Y<389)
solid|=(Y>=389)&(X>=122.5)&(X<=1731.5)
solid|=(Y>=672)&(Y<=706)&(X>=122)&(X<=1739)
solid|=(Y>=915)&(X>=120)&(X<=1741)
solid|=(Y>=1150)
tank=np.zeros((H,W),bool)
side=((X<124)|(X>1730))&(Y>700)&~blue
side|=((X<124)|(X>1734))&(Y>1000)
m=(solid|tank|side).astype(np.uint8)
n,l,st,_=cv2.connectedComponentsWithStats(m); m=(l==1+np.argmax(st[1:,4])).astype(np.uint8)
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
a=np.clip((G(m.astype(np.float32)*255,.8)-70)*1.5,0,255)
tr=((X<119)|(X>1741))&(Y>690)&(Y<1000)
sm=np.clip((62-(b-r)-np.clip(lum0-.30,0,1)*90)/34,0,1)*255 if False else np.clip((np.array(1.0)-np.clip((b-r-8)/30,0,1)*np.clip((b-95)/45,0,1)),0,1)*255
low=cv2.dilate(m,np.ones((9,9),np.uint8)); a=np.where(tr,np.where(low>0,G(sm.astype(np.float32),.6),0),a)
# colour bleed: take sky blue out of the soft edge
inner=cv2.erode(m,np.ones((5,5),np.uint8)); k=G(inner.astype(np.float32),2.5)[...,None]; fill=G(D*inner[...,None],2.5)/np.maximum(k,1e-3)
D2=np.where((inner[...,None]==0)&(k>.02),fill,D)
for x,y in((470,391),(773,391),(1387,392)): D2=cv2.inpaint(np.clip(D2,0,255).astype(np.uint8),cv2.circle(np.zeros((H,W),np.uint8),(x,y),7,255,-1),4,cv2.INPAINT_TELEA).astype(np.float32)
# ---------- real plaster, laid over every wall and kept off the windows
def wear(D2,a):
    new=lambda f:np.asarray(Image.open(f'src/new/{f}.png').convert('RGB')).astype(np.float32)
    t=new('plaster'); tw=1640; t=cv2.resize(t,(tw,round(tw*864/1536)),interpolation=cv2.INTER_CUBIC); th=t.shape[0]
    t=t/np.stack([G(t[...,c],150) for c in range(3)],-1)            # keep grain, sweeps, cracks and drips, drop the light
    big=np.stack([G(t[...,c],2.2) for c in range(3)],-1)        # sweeps, patches and drips at wall size
    h2=cv2.resize(t,(tw//2,th//2),interpolation=cv2.INTER_AREA); h2=h2/np.stack([G(h2[...,c],5) for c in range(3)],-1); h2=np.concatenate([h2,h2[:,::-1]],1); h2=np.concatenate([h2,h2[::-1]],0); h2=cv2.resize(h2,(tw,th))   # sand grain, half the size
    t=np.clip(big,.6,1.3)**.55*np.clip(h2,.6,1.35)**.62
    R=np.ones_like(D2); y=378; R[y:min(H,y+th),108:108+tw]=t[:min(H,y+th)-y]
    if y+th<H: R[y+th:,108:108+tw]=t[th-1:th-1-(H-y-th):-1]
    cols=[(218,411),(526,718),(832,1026),(1138,1330),(1443,1636)]; rows=[(494,671),(735,912),(977,1146)]
    k=(a>200)&(X>123)&(X<1732)&(Y>392)&(Y<1190)
    for y0,y1 in rows:
        for x0,x1 in cols: k&=~((X>x0-9)&(X<x1+9)&(Y>y0-7)&(Y<y1+9))
    l=(D2@np.array([.3,.59,.11],np.float32)); k=k&(l>112)&(D2[...,0]>D2[...,2]+8)&~((D2[...,1]>D2[...,0]-2))
    k=cv2.erode(k.astype(np.uint8),np.ones((3,3),np.uint8)); K=G(k.astype(np.float32),1.6)
    r2=np.random.default_rng(11); M=np.ones((H,W),np.float32); C=np.zeros((H,W),np.float32); C2=np.zeros((H,W),np.float32)
    for j,(y0,y1) in enumerate(rows):
        for i,(x0,x1) in enumerate(cols):
            for _ in range(int(r2.integers(2,5))):                  # rain marks under the sill, heavier at its two ends
                e=r2.random(); cx=(x0+r2.uniform(-5,16)) if e<.42 else (x1+r2.uniform(-16,5)) if e<.84 else r2.uniform(x0,x1)
                L0=r2.uniform(26,118); w=r2.uniform(1.1,3.6); s=r2.uniform(.02,.06); d=Y-(y1+6)
                M*=1-s*np.exp(-((X-cx-1.2*np.sin(Y/23+cx))/w)**2)*np.clip(1-d/L0,0,1)**.8*(d>0)
            for q in range(4):                                      # hairline cracks start at the corners
                if r2.random()>.24: continue
                sx,sy=(-1 if q%2==0 else 1),(-1 if q<2 else 1); vis=r2.uniform(.6,1); p=np.array([x0-7 if sx<0 else x1+7,y0-6 if sy<0 else y1+8],float); an=a0=np.arctan2(sy*r2.uniform(.7,1.8),sx)
                for _ in range(int(r2.integers(9,24))):
                    an+=r2.normal(0,.5)-(an-a0)*.35; n=p+np.array([np.cos(an),np.sin(an)])*r2.uniform(2,5); vis*=.93
                    o=lambda v,z=0:(int((v[0]+z)*16),int((v[1]+z)*16))
                    z=vis*r2.choice([0,.5,.8,1]); cv2.line(C,o(p),o(n),float(z),1,cv2.LINE_AA,4); cv2.line(C2,o(p,1),o(n,1),float(z),1,cv2.LINE_AA,4); p=n
    out=D2*(1+(R-1)*K[...,None])
    m1=(1+(M-1)*K)[...,None]; out=out*np.concatenate([m1,m1**1.12,m1**1.3],-1)
    out=out*(1-np.array([.24,.27,.30])*(G(C,.45)*K)[...,None]); out=out*(1+.10*(np.clip(C2-C,0,1)*K)[...,None])
    # the tank: a real one that has stood in the sun
    q=new('tank'); r,g,b=q[...,0],q[...,1],q[...,2]; f=((b-r)<62).astype(np.uint8); f[948:]=0
    n,l,st,_=cv2.connectedComponentsWithStats(f); f=(l==1+np.argmax(st[1:,4])).astype(np.uint8)
    f=cv2.morphologyEx(f,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)); f=cv2.erode(f,np.ones((3,3),np.uint8))
    # wash it: most of the dust and lime goes, the shape and the light stay
    m0=q.mean(2); ho=cv2.blur(cv2.medianBlur(np.clip(m0,0,255).astype(np.uint8),41).astype(np.float32),(9,9)); body=np.clip((Y0:=np.arange(1024)[:,None]*np.ones((1,1024)))/1-250,0,40)/40
    dirt=np.clip((m0-ho-6)/18,0,1)*(.80*body+.35); gray=np.stack([ho*.98,ho,ho*1.03],-1)+(m0-ho)[...,None]*.22
    q=q*(1-dirt[...,None])+gray*dirt[...,None]; sat=np.clip((q[...,0]-q[...,2])/22,0,1)[...,None]*.78; mm=q.mean(2,keepdims=True)*.86; q=q*(1-sat)+mm*np.array([.99,1,1.02])*sat
    dome=((Y0>165)&(Y0<262))[...,None]*G((np.abs(np.arange(1024)-508)<330).astype(np.float32)[None]*np.ones((1024,1),np.float32),3)[...,None]; lum0=q.mean(2,keepdims=True); q=np.where(dome>.5,np.minimum(q,70+(q-70)*.42),q)
    q=q[112:948,186:926]; f=f[112:948,186:926].astype(np.float32); hh=118; ww=round(hh*740/836)
    q=cv2.resize(q*f[...,None],(ww,hh),interpolation=cv2.INTER_AREA); f=cv2.resize(f,(ww,hh),interpolation=cv2.INTER_AREA); q=q/np.maximum(f[...,None],.02)
    x,y=446,380-hh; A=a.copy(); s=f[...,None]
    out[y:y+hh,x:x+ww]=out[y:y+hh,x:x+ww]*(1-s)+q*np.array([1.03,.98,.90])*.95*s if False else np.where(A[y:y+hh,x:x+ww,None]>200,out[y:y+hh,x:x+ww]*(1-s)+q*s,q*np.array([1.03,.98,.90]))
    A[y:y+hh,x:x+ww]=np.maximum(A[y:y+hh,x:x+ww],f*255)
    return np.clip(out,0,255).astype(np.float32),A
D2,a=wear(D2,a)
T=230; sv(np.dstack([D2,a])[T:],'block',None,78); sv(np.dstack([D2,a])[T:],'block-m',1500,76)
print('block',W,H-T,'roof',(378-T)/W)
# ---------- night
cols=[(218,411),(526,718),(832,1026),(1138,1330),(1443,1636)]; rows=[(494,671),(735,912),(977,1146)]
sky=np.stack([np.interp(Y,[0,500,1000],v) for v in((13,28,58),(22,40,66),(44,66,88))],-1)
# a few faint stars
for _ in range(70):
    x,y,s=int(rng.integers(0,W)),int(rng.integers(0,330)),rng.uniform(10,60); sky[y,x]+=s; 
lum=(D2@np.array([.3,.59,.11],np.float32))/255
base=np.stack([lum**1.12*c for c in(66,80,112)],-1)*(1.02-.22*(Y/H))[...,None]+np.array([5,8,15])
base+=((D2-lum[...,None]*255)*.10)
N=sky*(1-a[...,None]/255)+base*(a[...,None]/255)
lit=N.copy(); glow=np.zeros((H,W),np.float32); wall=np.zeros((H,W),np.float32)
gx=lambda c,f:f
for r0,(y0,y1) in enumerate(rows):
    for c0,(x0,x1) in enumerate(cols):
        s=lum[y0:y1,x0:x1]; h,w=s.shape; yy,xx=np.mgrid[:h,:w]/np.array([h,w]).reshape(2,1,1)
        K=lambda a,b:np.ones((a,b),np.uint8)
        v=cv2.morphologyEx(s,cv2.MORPH_CLOSE,K(1,17))-s; v=cv2.morphologyEx(v,cv2.MORPH_OPEN,K(23,1))
        q=cv2.morphologyEx(s,cv2.MORPH_CLOSE,K(11,1))-s; q=cv2.morphologyEx(q,cv2.MORPH_OPEN,K(1,25))
        lo=int(h*.655); mid=np.median(v[int(h*.35):int(h*.6)],0); v[lo:]=np.minimum(mid,.2)[None]
        q=q*((yy<.16)|(yy>.955)); v[lo:]=np.where(mid[None]>.05,v[lo:],0)
        dark=np.clip((np.maximum(v,q)-.022)/.05,0,1)*np.where(yy>.655,1,np.clip((.33-s)/.10,0,1))      # only straight frames and rails
        xs=np.linspace(0,1,w)
        for f in([.035,.265,.515,.775,.985][:]):                                   # the four panes always have their frame
            dark=np.maximum(dark,np.clip(1-np.abs(xs-(gx(c0,f)))*w/3.2,0,1)[None]*.0)
        s=np.where(s<.2,G(s,3),s)
        ry=[114,116,107][r0]; Yp=np.arange(h)[:,None]*np.ones((1,w)); Xp=np.arange(w)[None]*np.ones((h,1))
        L1=lambda c,t:np.clip(t/2+.5-np.abs(Yp-c),0,1)
        rail=np.maximum(L1(ry+1.5,3.6),L1(ry+13,1.8)*.9); n=17; step=(w-14)/n
        bal=np.clip(1.35-np.abs(((Xp-7)%step)-step/2),0,1)*((Yp>ry+13)&(Yp<h-9))*.85
        dark=np.maximum(dark,np.maximum(rail,bal))
        curt=np.clip((s-.20)/.42,0,1)
        glass=((yy>.115)&(yy<.965)).astype(np.float32)
        gx0=[.045,.02,.02,.02,.02][c0]; gx1=[.985,.985,.975,.955,.925][c0]
        glass*=((xx>gx0)&(xx<gx1)); glass=G(glass.astype(np.float32),1.0)
        lamp=np.exp(-(((xx-.5)/.62)**2+((yy-.30)/.60)**2))
        I=(.42+.50*curt)*(.50+.62*lamp)*(1-.80*dark)
        # plants stay as shapes against the light
        dd=D2[y0:y1,x0:x1]; green=np.clip((dd[...,1]-dd[...,2]-26)/30,0,1)*(yy>.45); I*=1-.72*green
        warm=np.stack([255*np.clip(I*1.08,0,1)**.82,208*np.clip(I*1.02,0,1)**1.02,122*np.clip(I,0,1)**1.45],-1)
        k=glass[...,None]; reg=lit[y0:y1,x0:x1]; reg[:]=reg*(1-k)+warm*k
        glow[y0:y1,x0:x1]=np.maximum(glow[y0:y1,x0:x1],glass*I)
        rv=(1-glass)*.55; wall[y0:y1,x0:x1]=rv
sp=(G(glow,9)*.55+G(glow,26)*.55); al=(a/255)
notglass=1-np.clip(glow*1.6,0,1)
lit+=((sp+wall*.7)*notglass*al*np.clip(lum*1.5,.15,1))[...,None]*np.array([190,128,52],np.float32)
lit+=(G(glow,14)*.10)[...,None]*np.array([255,190,95],np.float32)
gr=rng.normal(0,1.5,(H,W))[...,None]; N+=gr; lit+=gr
y0,y1=250,1236; x0,x1=60,1812
for n,im in(('night',N),('lit',lit)): sv(im[y0:y1,x0:x1],n,None,74); sv(im[y0:y1,x0:x1],n+'-m',1100,80)
print('night',x1-x0,y1-y0); print('rects',[[round((c[0]-x0)/(x1-x0)*100,3),round((r[0]-y0)/(y1-y0)*100,3),round((c[1]-c[0])/(x1-x0)*100,3),round((r[1]-r[0])/(y1-y0)*100,3)] for r in rows for c in cols])
cv2.imwrite('/tmp/ft/lit.png',np.clip(lit,0,255).astype(np.uint8)[...,::-1])
chk=np.array([255,90,200])*(1-a[...,None]/255)+D2*(a[...,None]/255); cv2.imwrite('/tmp/ft/cut.png',np.clip(chk,0,255).astype(np.uint8)[...,::-1])
# ---------- small pictures of single windows, lit or dark, instead of drawn boxes
REC=[[9.018,24.746,11.016,17.951],[26.598,24.746,10.959,17.951],[44.064,24.746,11.073,17.951],[61.53,24.746,10.959,17.951],[78.938,24.746,11.016,17.951]]; RY=[(24.746,17.951),(49.189,17.951),(73.732,17.14)]
DUE=(3,7,11); nc=np.clip(N,0,255)[y0:y1,x0:x1]; lc=np.clip(lit,0,255)[y0:y1,x0:x1]; hh,ww=nc.shape[:2]
def wbox(i,m=0.0): c=REC[i%5]; t,h=RY[i//5]; return [int(round(v)) for v in ((c[0]-c[2]*m)/100*ww,(t-h*m)/100*hh,(c[0]+c[2]*(1+m))/100*ww,(t+h*(1+m))/100*hh)]
for i in range(15):
    a0,b0,a1,b1=wbox(i,.04)
    for n,im in(('lit',lc),('dark',nc*1.25)): Image.fromarray(np.clip(im[b0:b1,a0:a1],0,255).astype(np.uint8)).resize((176,162),Image.LANCZOS).save(f'/tmp/ft/w{i}-{n}.png')
Image.open('/tmp/ft/w7-lit.png').save('img/window.webp',quality=82); 
mix=nc.copy()
for i in range(15):
    if i in DUE: continue
    a0,b0,a1,b1=wbox(i,.2); a0=max(a0,0); b1=min(b1,hh); a1=min(a1,ww); h_,w_=b1-b0,a1-a0
    fx=np.clip(np.minimum(np.arange(w_),np.arange(w_)[::-1])/(w_*.14),0,1); fy=np.clip(np.minimum(np.arange(h_),np.arange(h_)[::-1])/(h_*.14),0,1); f=(fx[None]*fy[:,None])[...,None]
    mix[b0:b1,a0:a1]=mix[b0:b1,a0:a1]*(1-f)+lc[b0:b1,a0:a1]*f
Image.fromarray(np.clip(mix,0,255).astype(np.uint8)).resize((720,405),Image.LANCZOS).save('img/january.webp',quality=80)
Image.open('img/noon.webp').resize((1000,563),Image.LANCZOS).save('img/dawn.webp',quality=70)
# ---------- receipt printed on the pad
P=rd('paper'); 
edge=lambda x:455+(x-306)*(364-455)/(920-306)
x0,x1=318,585; X2,Y2=np.meshgrid(np.arange(x0,x1),np.arange(325,520))
A=P.copy()
for x in range(x0,x1):
    t=(x-x0)/(x1-1-x0); e=edge(x)
    for y in range(325,520):
        if y<e-1: # background, blend left and right neighbours at the same distance from the edge
            u=P[int(y),x0-8-int(rng.integers(0,20))]; v=P[int(edge(x1+20)+(y-e)-3),x1+8+int(rng.integers(0,20))]
            A[y,x]=u*(1-t)+v*t
        else:
            d=y-e; v=P[int(min(edge(x1+14)+d+0,H-1)),x1+14+int(rng.integers(0,24))]; A[y,x]=v
A[325:520,x0:x1]=cv2.bilateralFilter(A[325:520,x0:x1].astype(np.float32),9,12,5)+rng.normal(0,1.1,(195,x1-x0,1))
from playwright.sync_api import sync_playwright
F='/tmp/ft/node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2'
base=f'<style>@font-face{{font-family:I;src:url(file://{F});font-weight:400 700}}*{{box-sizing:border-box;margin:0}}body{{font:400 34px/1.3 I;color:#111;letter-spacing:-.01em}}'
rec=base+f'''body{{background:#fff;width:900px;height:860px;padding:74px 78px}}svg{{height:44px}}.h{{display:flex;justify-content:space-between;align-items:center}}.a{{font-size:122px;font-weight:500;letter-spacing:-.045em;margin:76px 0 50px;line-height:1}}p{{display:flex;justify-content:space-between;border-top:2px solid #cfcfcf;padding:19px 0}}p span{{color:#666}}img{{height:64px;border-radius:6px;margin:-14px 16px -14px 0;vertical-align:middle}}</style><div class=h>{L.svg()}<span>Receipt</span></div><div class=a>KSh 18,500</div><p><span>Home</span>B2</p><p><span>Tenant</span>Mercy Achieng</p><p><span>Rent for</span>January 2027</p><p><span>Status</span><b style="font-weight:500"><img src="file:///tmp/ft/w6-lit.png">Paid 3 January</b></p>'''
rowsH=[('A1','Grace Wanjiku',1),('A2','Brian Otieno',1),('A3','Halima Noor',1),('A4','James Kariuki',0),('A5','Peter Mutua',1),('B1','Faith Chebet',1),('B2','Mercy Achieng',1),('B3','Daniel Kiprop',0),('B4','Amina Yusuf',1)]
scr=base+f'''body{{background:#fff;width:720px;height:1130px;padding:62px 46px;font-size:33px}}svg{{height:36px}}h1{{font-size:84px;font-weight:500;letter-spacing:-.045em;margin:52px 0 6px;line-height:1}}small{{font-size:31px;color:#666;display:block;margin-bottom:34px}}p{{display:grid;grid-template-columns:86px 70px 1fr auto;align-items:center;border-top:2px solid #dedede;height:82px}}img{{height:60px;border-radius:6px}}</style>{L.svg()}<h1>January</h1><small>12 of 15 homes paid</small>'''+''.join(f'<p><img src="file:///tmp/ft/w{wi}-{"lit" if k else "dark"}.png"><span>{h}</span><span>{t}</span><span>{"Paid" if k else "Due"}</span></p>' for wi,(h,t,k) in enumerate(rowsH))
with sync_playwright() as p:
    B=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
    for n,h,s in(('rec',rec,(900,860)),('scr',scr,(720,1130))):
        open(f'/tmp/ft/{n}.html','w').write('<!doctype html><meta charset=utf-8>'+h); g=B.new_page(viewport=dict(width=s[0],height=s[1]),device_scale_factor=2); g.goto(f'file:///tmp/ft/{n}.html'); g.wait_for_timeout(300); g.screenshot(path=f'/tmp/ft/{n}.png')
def warp(f,q):
    s=np.asarray(Image.open(f'/tmp/ft/{f}.png').convert('RGB')).astype(np.float32); h,w=s.shape[:2]
    M=cv2.getPerspectiveTransform(np.float32([[0,0],[w,0],[w,h],[0,h]]),np.float32(q)*2)
    o=cv2.warpPerspective(s,M,(W*2,H*2),flags=cv2.INTER_AREA,borderValue=(0,0,0)); k=cv2.warpPerspective(np.ones((h,w),np.float32),M,(W*2,H*2))
    return cv2.resize(o,(W,H),interpolation=cv2.INTER_AREA),cv2.resize(k,(W,H),interpolation=cv2.INTER_AREA)[...,None]
o,k=warp('rec',[(306,455),(919,365),(1087,840),(415,964)])
ink=np.where(k>.01,o/np.maximum(k,.01),255)/255; ink=ink*.94+.06; ink=np.where(k>.5,ink,1)
sv(G(A*ink,.45),'receipt')
Q=rd('phone'); q=[(1010,398),(1273,500),(951,867),(659,735)]
o,k=warp('scr',q); shine=G(Q,3)
U=Q*(1-k)+(o*.90+shine*k*.42)*1.0; sv(G(U,.4),'phone')
for f in('key','house','model'): sv(rd(f),f)
# ---------- extra: home number on the key tag, daylight close-up, closer receipt
S=np.stack([np.interp(Y,[0,300,700,1248],v) for v in((133,146,150,151),(172,180,176,175),(209,207,190,190))],-1).astype(np.float32)
day=S*(1-a[...,None]/255)+D2*(a[...,None]/255); sv(day[215:215+720,640:640+1100],'homes')
Kk=rd('key'); open('/tmp/ft/tag.html','w').write('<!doctype html><meta charset=utf-8>'+base+'body{background:#fff;width:700px;height:640px;display:grid;place-items:center;padding:110px 0 0;font-size:300px;font-weight:600;letter-spacing:-.04em;line-height:1}</style>B2')
with sync_playwright() as p:
    B=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files']); g=B.new_page(viewport=dict(width=700,height=640),device_scale_factor=2); g.goto('file:///tmp/ft/tag.html'); g.wait_for_timeout(300); g.screenshot(path='/tmp/ft/tag.png')
o,k=warp('tag',[(1122,648),(1382,512),(1578,735),(1318,886)]); ink=np.where(k>.5,o/np.maximum(k,.01),255)/255
tx=Kk.mean(2,keepdims=True)/G(Kk.mean(2,keepdims=True),6)[...,None]
sv(np.where(ink<.99,Kk*(ink*.86+.14)*tx**.6,Kk),'tag')
R2=np.asarray(Image.open('img/receipt.webp').convert('RGB')).astype(np.float32); sv(R2[285:285+800,235:235+1024],'pad')
sv(day[250:1236,60:1812],'noon',None,74)
