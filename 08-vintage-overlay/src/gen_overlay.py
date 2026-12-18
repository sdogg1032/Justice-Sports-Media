import numpy as np, cv2, math
from PIL import Image
W,H=2160,2880
rng=np.random.default_rng(1926)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)

def fnoise(sigma, amp=1.0):
    n=rng.standard_normal((H,W)).astype(np.float32)
    n=cv2.GaussianBlur(n,(0,0),sigma)
    return n/ (n.std()+1e-6)*amp
def smooth(x,a,b):
    t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)

# warped distance-from-edge map
d=np.minimum(np.minimum(xx,W-1-xx),np.minimum(yy,H-1-yy))
dw=d+fnoise(40,18)+fnoise(9,5)+fnoise(2,1.5)
# corner proximity
cd=np.minimum(np.hypot(np.minimum(xx,W-1-xx),np.minimum(yy,H-1-yy)),1e9)
corner=np.exp(-cd/260.0)

# edge probability for dust density (0 center .. 1 edge)
edge=np.exp(-d/320.0)

CY=int(H*0.352)                       # fold crease row
def crease_y():
    xs=np.arange(W,dtype=np.float32)
    n=cv2.GaussianBlur(rng.standard_normal(W).astype(np.float32).reshape(1,-1),(0,0),120).ravel()
    n=n/n.std()*3.0
    n2=cv2.GaussianBlur(rng.standard_normal(W).astype(np.float32).reshape(1,-1),(0,0),12).ravel()
    n2=n2/n2.std()*0.8
    return CY+n+n2+ (xs-W/2)*0.0025
CYX=crease_y()

# ---------------- helpers for drawing ----------------
def draw_path(cv, pts, val, th=1):
    pts=np.round(np.array(pts)*16).astype(np.int32)
    cv2.polylines(cv,[pts.reshape(-1,1,2)],False,float(val),th,cv2.LINE_AA,shift=4)

def rand_edge_biased_xy():
    # accept/reject with edge bias + uniform
    while True:
        x=rng.uniform(0,W); y=rng.uniform(0,H)
        dd=min(x,W-x,y,H-y)
        p=0.35+0.65*math.exp(-dd/380)
        if rng.random()<p: return x,y

def curved_path(x,y,ang,L,curv,step=6):
    pts=[(x,y)]; a=ang; drift=0
    n=int(L/step)
    for i in range(n):
        drift=0.9*drift+rng.normal(0,curv)
        a+=drift
        x+=math.cos(a)*step; y+=math.sin(a)*step
        pts.append((x,y))
    return pts

def draw_broken(cv,pts,val,th,gapp=0.0):
    if gapp<=0 or len(pts)<6:
        draw_path(cv,pts,val,th); return
    i=0
    while i<len(pts)-1:
        seg=int(rng.integers(5,40)); j=min(len(pts),i+seg+1)
        v=val*rng.uniform(0.5,1.0)
        draw_path(cv,pts[i:j],v,th)
        i=j+(int(rng.integers(1,10)) if rng.random()<gapp else 0)

def blob_poly(cx,cy,r,irr=0.45):
    k=int(rng.integers(5,9)); angs=np.sort(rng.uniform(0,2*np.pi,k))
    rr=r*(1+rng.uniform(-irr,irr,k))
    sx=rng.uniform(0.6,1.4)
    return np.stack([cx+np.cos(angs)*rr*sx, cy+np.sin(angs)*rr/sx],1)

def draw_blob(cv,cx,cy,r,val,irr=0.45):
    p=np.round(blob_poly(cx,cy,r,irr)*16).astype(np.int32)
    cv2.fillPoly(cv,[p.reshape(-1,1,2)],float(val),cv2.LINE_AA,shift=4)

# ================= SCREEN overlay (white-on-black) =================
S=np.zeros((H,W),np.float32)

# dust: clustered + edge biased
centers=[(rng.uniform(0,W),rng.uniform(0,H)) for _ in range(46)]
def dust_pos():
    r=rng.random()
    if r<0.40:
        cx,cy=centers[int(rng.integers(len(centers)))]; s=rng.uniform(60,220)
        return cx+rng.normal(0,s), cy+rng.normal(0,s)
    if r<0.75: return rand_edge_biased_xy()
    return rng.uniform(0,W),rng.uniform(0,H)

for _ in range(2600):   # fine dots
    x,y=dust_pos(); 
    if not(0<=x<W and 0<=y<H): continue
    draw_blob(S,x,y,rng.uniform(0.6,1.4),rng.uniform(70,230),0.5)
for _ in range(760):    # small specks
    x,y=dust_pos()
    draw_blob(S,x,y,rng.uniform(1.4,3.0),rng.uniform(110,255),0.55)
for _ in range(120):    # medium
    x,y=dust_pos()
    draw_blob(S,x,y,rng.uniform(3,6.5),rng.uniform(130,255),0.6)
for _ in range(10):     # a few big soft chips
    x,y=rand_edge_biased_xy()
    draw_blob(S,x,y,rng.uniform(8,16),rng.uniform(70,150),0.7)

# hairline scratches (random orientation, curvature, lengths lognormal)
for _ in range(190):
    x,y=rand_edge_biased_xy()
    L=float(np.clip(rng.lognormal(math.log(160),0.8),30,1300))
    ang=rng.uniform(0,2*np.pi) if rng.random()<0.7 else rng.normal(math.pi/2,0.35)
    curv=rng.choice([0.002,0.006,0.015,0.03])
    pts=curved_path(x,y,ang,L,curv)
    val=rng.uniform(60,255)*(1 if rng.random()<0.55 else 0.55)
    draw_broken(S,pts,val,1,gapp=0.5 if L>200 else 0.0)
# a handful of slightly thicker/brighter scratches
for _ in range(14):
    x,y=rand_edge_biased_xy()
    L=rng.uniform(120,700); ang=rng.uniform(0,2*np.pi)
    pts=curved_path(x,y,ang,L,0.008)
    draw_broken(S,pts,rng.uniform(150,255),2,gapp=0.6)
# hairs / fibres (short curly)
for _ in range(34):
    x,y=dust_pos(); L=rng.uniform(40,170)
    pts=curved_path(x,y,rng.uniform(0,2*np.pi),L,0.07,step=4)
    draw_path(S,pts,rng.uniform(100,230),1)

# vertical film scratches
for _ in range(16):
    x=rng.uniform(0,W) if rng.random()<0.6 else (rng.uniform(0,300) if rng.random()<0.5 else rng.uniform(W-300,W))
    y0=rng.uniform(-100,H*0.8); L=rng.uniform(500,2900)
    pts=[]; wob=0; xp=x
    for yv in np.arange(y0,y0+L,8):
        wob=0.97*wob+rng.normal(0,0.12); xp+=wob*0.35+rng.normal(0,0.05)
        pts.append((xp,yv))
    draw_broken(S,pts,rng.uniform(40,170),int(rng.choice([1,1,1,2])),gapp=0.7)

S=cv2.GaussianBlur(S,(0,0),0.55)

# --- fold crease (highlight) ---
Cr=np.zeros((H,W),np.float32)
mod=np.clip(0.75+cv2.GaussianBlur(rng.standard_normal(W).astype(np.float32).reshape(1,-1),(0,0),18).ravel()*3.2,0.25,1.0)
fine=np.clip(0.8+rng.standard_normal(W).astype(np.float32)*0.35,0.2,1)
dist=np.abs(yy-CYX[None,:])
core=np.exp(-(dist/1.1)**2)*(mod*fine)[None,:]
glow=np.exp(-(dist/7.0)**2)*0.20*mod[None,:]
Cr=core*205+glow*255
# ink cracks / white flecks along the fold
for _ in range(1300):
    x=rng.uniform(0,W); y=CYX[int(x)]+rng.normal(0,4.5)
    draw_blob(Cr,x,y,rng.uniform(0.6,1.8),rng.uniform(90,240),0.6)
# crease runs a bit wider/brighter at both edges
edgeboost=1+0.6*np.exp(-np.minimum(xx,W-1-xx)/160)
Cr*=edgeboost
# faint secondary fold ticks near the edges at 2/3
y2=int(H*0.668)
for side in (0,1):
    for k in range(3):
        L=rng.uniform(70,170); yk=y2+rng.normal(0,2)
        xs0=0 if side==0 else W
        xs=np.linspace(xs0,xs0+(L if side==0 else -L),40)
        pts=[(xv,yk+rng.normal(0,0.5)+k*0.0) for xv in xs]
        draw_path(Cr,pts,rng.uniform(70,130),1)
# dog-ear diagonal crease, bottom-left corner
draw_path(Cr,[(0,H-210),(210,H)],95,1)
draw_path(Cr,[(0,H-330),(330,H)],50,1)
S=np.maximum(S,np.clip(Cr,0,255))

# edge wear flecks (fibres lifted at edges)
nz=fnoise(1.2,1)+fnoise(3,0.8)
wear=(nz>(2.1-1.9*np.exp(-np.clip(dw,0,None)/55.0)))&(dw<220)
wear_val=np.clip((nz-1.0)*80,0,200)*np.exp(-np.clip(dw,0,None)/110.0)*wear
S=np.maximum(S,wear_val.astype(np.float32))
# light bloom near top-centre (very low)
bl=np.exp(-(((xx-W*0.52)/900)**2+((yy+120)/620)**2))
S3=np.stack([S,S,S],-1)
bloom=np.stack([bl*34,bl*27,bl*18],-1)
# fine grain in screen layer
g=rng.standard_normal((H,W)).astype(np.float32)
g=cv2.GaussianBlur(g,(0,0),0.7); g=np.clip(g/g.std(),0,None)*3.2
S3=np.clip(S3+bloom+g[...,None],0,255)
Image.fromarray(S3.astype(np.uint8)).save('JSM_Vintage_Overlay_Screen.jpg',quality=95,subsampling=0)

# ================= MULTIPLY overlay (dark on white) =================
D=np.zeros((H,W),np.float32)   # darkness 0..1
# paper mottling
mott=fnoise(180,1)*0.5+fnoise(45,1)*0.35+fnoise(10,1)*0.15
D+=np.clip(0.020+mott*0.012,0,None)
# fibre texture
fib=cv2.GaussianBlur(rng.standard_normal((H,W)).astype(np.float32),(0,0),(0.8)); fib=cv2.GaussianBlur(fib,(0,0),sigmaX=5,sigmaY=0.7)*0+fib
D+=np.clip(fib/fib.std()*0.006,0,None)
# edge burn / grime
eb=np.exp(-np.clip(dw,0,None)/150.0)
D+=eb*0.11 + np.exp(-np.clip(dw,0,None)/30.0)*0.09
# corner grime
cg=np.exp(-np.clip(cd+fnoise(30,25),0,None)/230.0)
D+=cg*0.12
# stains (blotchy patches, favour edges)
st=fnoise(70,1)+fnoise(18,0.5)
D+=np.clip(st-1.15,0,None)*0.028*(0.35+edge)
# scuffs: soft streaks
Sc=np.zeros((H,W),np.float32)
for _ in range(22):
    x,y=rand_edge_biased_xy(); L=rng.uniform(100,420); ang=rng.normal(0.3,0.9) if rng.random()<.6 else rng.uniform(0,2*np.pi)
    pts=curved_path(x,y,ang,L,0.004,step=10)
    draw_path(Sc,pts,rng.uniform(25,80),int(rng.integers(4,16)))
Sc=cv2.GaussianBlur(Sc,(0,0),5)/255.0
D+=Sc*0.22
# dark dirt specks
Dk=np.zeros((H,W),np.float32)
for _ in range(520):
    x,y=dust_pos(); draw_blob(Dk,x,y,rng.uniform(0.7,2.2),rng.uniform(60,200),0.5)
for _ in range(40):
    x,y=rand_edge_biased_xy(); draw_blob(Dk,x,y,rng.uniform(3,7),rng.uniform(40,110),0.6)
for _ in range(26):
    x,y=dust_pos(); pts=curved_path(x,y,rng.uniform(0,6.28),rng.uniform(40,200),0.01)
    draw_path(Dk,pts,rng.uniform(20,70),1)
D+=cv2.GaussianBlur(Dk,(0,0),0.5)/255.0*0.6
# crease shadow (just under + soft broad)
dd2=yy-(CYX[None,:]+1.8)
sh_core=np.exp(-(dd2/1.2)**2)*0.30*mod[None,:]
sh_soft=np.where(dd2>-4,np.exp(-(np.clip(dd2,0,None)/9.0)**2),0)*0.06
sh_up=np.exp(-((yy-(CYX[None,:]-3))/10.0)**2)*0.02
D+=(sh_core+sh_soft+sh_up)*edgeboost
# edge ticks shadows + dogear
Tk=np.zeros((H,W),np.float32)
for side in (0,1):
    for k in range(3):
        L=rng.uniform(70,170); xs0=0 if side==0 else W
        xs=np.linspace(xs0,xs0+(L if side==0 else -L),40)
        draw_path(Tk,[(xv,y2+2.5+rng.normal(0,0.5)) for xv in xs],rng.uniform(40,90),1)
draw_path(Tk,[(0,H-206),(210,H+4)],70,2); draw_path(Tk,[(0,H-326),(330,H+4)],35,2)
D+=cv2.GaussianBlur(Tk,(0,0),1.2)/255.0*0.5
# grain (darkening only)
g=rng.standard_normal((H,W)).astype(np.float32); g=cv2.GaussianBlur(g,(0,0),0.8); g=g/g.std()
D+=np.clip(g,0,None)*0.018
D=np.clip(D,0,0.85)
# warm sepia tint of the grime: darken blue more
M=np.stack([255*(1-D*0.88), 255*(1-D*1.00), 255*(1-D*1.22)],-1)
M=np.clip(M,0,255)
Image.fromarray(M.astype(np.uint8)).save('JSM_Vintage_Overlay_Multiply.jpg',quality=95,subsampling=0)

# ================= BORDER (transparent PNG) =================
dB=d+fnoise(30,3.0)+fnoise(6,1.4)+fnoise(1.5,0.5)
bw=46+fnoise(90,3.5)+fnoise(12,1.6)
chip=np.clip(fnoise(30,1.6)-0.4,0,None)*1.6+np.clip(fnoise(5,1.0)-1.2,0,None)*2.2
chip+=corner*np.clip(fnoise(14,1.0),0,None)*4
dout=d+fnoise(5,1.0)
alpha=np.clip((bw-dB)/1.4+0.5,0,1)*np.clip((dout-chip)/1.3+0.5,0,1)
dw_b=dB
# paper colour with fibres & grime
base=np.array([237,233,222],np.float32)
tex=fnoise(2,1)*3.0+fnoise(30,1)*3.0+fnoise(1,1)*2.0
grime=np.clip(np.exp(-np.clip(dout,0,None)/16.0)*0.22+corner*0.22+np.clip(fnoise(25,1)-0.8,0,None)*0.10,0,0.8)
col=np.stack([base[0]+tex-grime*55, base[1]+tex-grime*62, base[2]+tex-grime*78],-1)
# print-edge line (darker thin line where photo meets border)
pe=np.exp(-((dw_b-(bw-1.5))/1.6)**2)*0.22
col*= (1-pe)[...,None]
# gray-ish flecks
fl=np.zeros((H,W),np.float32)
for _ in range(900):
    x=rng.uniform(0,W); y=rng.uniform(0,H)
    if min(x,W-x,y,H-y)>70: continue
    draw_blob(fl,x,y,rng.uniform(0.7,2.4),rng.uniform(40,140),0.5)
col-= (cv2.GaussianBlur(fl,(0,0),0.5)/255.0*60)[...,None]
rgba=np.dstack([np.clip(col,0,255),alpha*255]).astype(np.uint8)
Image.fromarray(rgba,'RGBA').save('JSM_Vintage_Border.png',optimize=True)

# ================= OPTIONAL separate grain (overlay-mode, 50% grey) =================
g=rng.standard_normal((H,W)).astype(np.float32); g=cv2.GaussianBlur(g,(0,0),0.75); g=g/g.std()
G=np.clip(128+g*20,0,255)
Image.fromarray(np.stack([G]*3,-1).astype(np.uint8)).save('JSM_Vintage_Grain_Overlay.jpg',quality=92)
np.save('/tmp/crease_y.npy',CYX)
print('done')
