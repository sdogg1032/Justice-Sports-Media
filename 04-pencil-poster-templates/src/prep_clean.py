# Clean-background prep: tight silhouettes (no halo / smudge), ragged soft fades where drawings are cropped. Output -> work/
import numpy as np, cv2, json
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from seg_clean import silhouette, SRC, FILES, NW, NH, load
rng=np.random.RandomState(7)
def noise(sigma,amp=1.0):
    n=rng.randn(NH,NW).astype(np.float32); n=cv2.GaussianBlur(n,(0,0),sigma); return n/n.std()*amp
def polymask(pts,S=2):
    im=Image.new('L',(NW*S,NH*S),0); ImageDraw.Draw(im).polygon([(x*S,y*S) for x,y in pts],fill=255)
    return (np.asarray(im.resize((NW,NH),Image.LANCZOS))>127)
def drop_small(f,minsize):
    lab,nl=ndi.label(f); sz=ndi.sum(f,lab,range(1,nl+1)); return np.isin(lab,[i+1 for i,s in enumerate(sz) if s>=minsize]).astype(np.uint8)
def fade_y(m,y0,y1,rag=0.0):
    ys=np.arange(NH,dtype=np.float32)[:,None]+(noise(5)*rag if rag else 0)
    t=np.clip((ys-y0)/(y1-y0),0,1); t=t*t*(3-2*t); return m*(1-t)
def fade_x(m,x0,x1,side,rag=0.0):
    xs=np.arange(NW,dtype=np.float32)[None,:]+(noise(5)*rag if rag else 0)
    t=np.clip((xs-x0)/(x1-x0),0,1) if side=='r' else np.clip((x0-xs)/(x0-x1),0,1)
    t=t*t*(3-2*t); return m*(1-t)
ER={1:5,2:5,3:5}
def base_mask(n):
    f=silhouette(n)
    if n==1:
        head=np.zeros_like(f); head[:735]=1; f=f*head
        jersey=polymask([(300,722),(250,745),(150,790),(60,845),(28,885),(40,950),(65,1010),(95,1080),(130,1152),(740,1152),(775,1080),(805,1000),(835,930),(864,885),(864,810),(780,768),(720,728),(700,712)])
        f=(f|jersey).astype(np.uint8)
    f=drop_small(f,2500 if n!=3 else 1200)
    f=cv2.erode(f,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(ER[n],ER[n]))).astype(np.float32)
    m=cv2.GaussianBlur(f,(0,0),2.1); m=np.clip((m-0.3)/0.4,0,1); m=m*m*(3-2*m)
    if n==1:
        m=fade_y(m,990,1115,rag=9); m=fade_x(m,0,0,'l') if False else m
        m=m*np.clip(np.minimum(np.arange(NW)[None,:]/22.0,(NW-1-np.arange(NW)[None,:])/22.0),0,1)  # drawing edge
    if n==2: m=fade_y(m,1010,1100,rag=3)
    if n==3: m=fade_y(m,1125,1150)
    return m
def build(layout,W,H,slots):
    placed=[];dm=[]
    for n,x,y,w in slots:
        h=round(w*NH/NW)
        im=Image.open(SRC+FILES[n]).convert('L').resize((w,h),Image.LANCZOS)
        if w>NW:
            a=np.asarray(im).astype(np.float32); bl=cv2.GaussianBlur(a,(0,0),1.1); im=Image.fromarray(np.clip(a+0.6*(a-bl),0,255).astype(np.uint8))
        m=np.clip(cv2.resize(base_mask(n),(w,h),interpolation=cv2.INTER_CUBIC),0,1)
        full=np.zeros((H,W),np.float32); x0,y0=max(x,0),max(y,0); x1,y1=min(x+w,W),min(y+h,H)
        full[y0:y1,x0:x1]=m[y0-y:y1-y,x0-x:x1-x]; placed.append((n,x,y,w,h,im)); dm.append(full)
    out=[]
    for i,(n,x,y,w,h,im) in enumerate(placed):
        mm=dm[i].copy(); carve=np.zeros((H,W),np.float32)
        for j in range(i+1,len(placed)):
            c=cv2.GaussianBlur(dm[j],(0,0),0.6); carve=np.maximum(carve,np.clip(c,0,1))
        mm=mm*(1-carve)
        sub=mm[max(y,0):min(y+h,H),max(x,0):min(x+w,W)]
        Image.fromarray((np.clip(sub,0,1)*255).astype(np.uint8)).save(f'work/{layout}_p{n}_mask.png')
        im.convert('RGB').save(f'work/{layout}_p{n}_art.png')
        out.append(dict(n=n,x=x,y=y,w=w,h=h,mx=max(x,0),my=max(y,0)))
    json.dump(dict(W=W,H=H,slots=out),open(f'work/{layout}.json','w'))
LAYOUTS={'3x4':(2160,2880,[(1,150,60,1400),(2,1060,520,1010),(3,800,1470,820)]),
         '4x5':(1080,1350,[(1,10,15,780),(2,470,230,560),(3,428,700,420)])}
if __name__=='__main__':
    for k,(W,H,s) in LAYOUTS.items(): build(k,W,H,s)
    print('ok')
