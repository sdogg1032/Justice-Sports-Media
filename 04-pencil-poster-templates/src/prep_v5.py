# Prepares placed (Lanczos-upscaled) drawings + feathered, carved masks for each layout. Output -> work_v5/
import numpy as np, cv2, json, sys
from PIL import Image, ImageDraw
SRC='/workspace/pencil-template/v4/'
FILES={1:'pencil_skin_texture.jpg',2:'pencil_photo2.jpg',3:'pencil_photo3.jpg'}
NW,NH=864,1152
# figure-shaped soft areas, normalised to the drawing (x,y in 0..1). Dark halo outside these is masked out.
SHAPES={
 1:[('poly',[(.19,.13),(.28,.075),(.50,.045),(.70,.09),(.84,.19),(.87,.32),(.85,.45),(.80,.55),(.84,.64),(.95,.72),(.99,.80),(.99,1.0),(.01,1.0),(.01,.80),(.06,.72),(.19,.65),(.27,.58),(.24,.46),(.23,.32),(.19,.22)])],
 2:[('poly',[(.27,.05),(.40,.03),(.58,.07),(.62,.13),(.60,.21),(.64,.26),(.68,.31),(.75,.37),(.81,.45),(.83,.53),(.82,.60),(.76,.65),(.68,.67),(.67,.78),(.67,1.0),(.27,1.0),(.26,.86),(.23,.72),(.22,.5),(.24,.36),(.30,.30),(.28,.22),(.24,.12)])],
 3:[('ell',(.37,.095,.095,.088)),
    ('poly',[(.26,.18),(.37,.165),(.50,.19),(.62,.27),(.67,.36),(.64,.50),(.63,.58),(.41,.58),(.33,.52),(.29,.40),(.26,.28)]),
    ('poly',[(.33,.55),(.63,.55),(.67,.63),(.65,.72),(.71,.77),(.74,.82),(.68,.87),(.63,.93),(.63,.975),(.52,.975),(.54,.89),(.47,.81),(.40,.72),(.34,.62)]),
    ('ell',(.445,.905,.115,.085))],
}
SIGMA={1:.032,2:.034,3:.030}      # feather, fraction of drawing width
BOTTOM_FADE={1:.16,2:.13,3:.0}    # cropped-at-bottom drawings dissolve into the paper
SIDE_FADE={1:.07,2:.0,3:.0}
import sys; sys.path.insert(0,'/workspace/pencil-template/v4/psd')
from seg2 import silhouette
SIG1={1:.014,2:.012,3:.011}; SIG2={1:.04,2:.04,3:.035}; AURA={1:.30,2:.26,3:.24}
def base_mask(n):
    f,_=silhouette(n); f=f.astype(np.uint8)
    if n==1:   # shirt/shoulders: outline detection is unreliable there, so use a soft polygon below the neckline
        S=2; im=Image.new('L',(NW*S,NH*S),0); d=ImageDraw.Draw(im)
        d.polygon([(x*NW*S,y*NH*S) for x,y in [(.0,1),(.0,.82),(.06,.76),(.17,.70),(.25,.645),(.29,.585),(.31,.565),(.73,.565),(.81,.65),(.93,.71),(1,.78),(1,1)]],fill=255)
        poly=np.asarray(im.resize((NW,NH),Image.LANCZOS))>127
        top=np.zeros_like(f); top[:int(.58*NH)]=1
        f=(f*top|poly).astype(np.uint8)
    from scipy import ndimage as ndi
    lab,nl=ndi.label(f); sz=ndi.sum(f,lab,range(1,nl+1)); f=np.isin(lab,[i+1 for i,v in enumerate(sz) if v>(0.35*max(sz) if n!=3 else 6000)]).astype(np.uint8)
    f=cv2.dilate(f,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9))).astype(np.float32)
    m1=cv2.GaussianBlur(f,(0,0),SIG1[n]*NW); m1=np.clip(m1*1.5-0.1,0,1)
    m2=cv2.GaussianBlur(f,(0,0),SIG2[n]*NW); m2=np.clip(m2*1.8-0.2,0,1)*AURA[n]
    m=np.maximum(m1,m2)
    ys=np.linspace(0,1,NH)[:,None]; bf=BOTTOM_FADE[n]
    if bf>0: m=m*np.clip((1-ys)/bf,0,1)**1.3
    xs=np.linspace(0,1,NW)[None,:]; sf=SIDE_FADE[n]
    if sf>0: m=m*np.clip(np.minimum(xs,1-xs)/sf,0,1)**1.2
    return m
def build(layout,W,H,slots):
    # slots: list of (n, x, y, w) back -> front
    placed=[]; doc_masks=[]
    for n,x,y,w in slots:
        h=round(w*NH/NW)
        im=Image.open(SRC+FILES[n]).convert('L').resize((w,h),Image.LANCZOS if w>=NW else Image.LANCZOS)
        if w>NW:  # gentle unsharp to keep pencil texture crisp after upscaling
            a=np.asarray(im).astype(np.float32); bl=cv2.GaussianBlur(a,(0,0),1.1); a=np.clip(a+0.6*(a-bl),0,255); im=Image.fromarray(a.astype(np.uint8))
        m=cv2.resize(base_mask(n),(w,h),interpolation=cv2.INTER_CUBIC); m=np.clip(m,0,1)
        full=np.zeros((H,W),np.float32)
        x0,y0=max(x,0),max(y,0); x1,y1=min(x+w,W),min(y+h,H)
        full[y0:y1,x0:x1]=m[y0-y:y1-y,x0-x:x1-x]
        placed.append((n,x,y,w,h,im)); doc_masks.append(full)
    out=[]
    for i,(n,x,y,w,h,im) in enumerate(placed):
        mm=doc_masks[i].copy()
        carve=np.zeros((H,W),np.float32)
        for j in range(i+1,len(placed)):   # carve space for every figure in front, so overlaps stay clean
            c=cv2.GaussianBlur(doc_masks[j],(0,0),0.012*W); c=np.clip(c*1.25,0,1); carve=np.maximum(carve,c)
        mm=mm*(1-0.94*carve)
        sub=mm[max(y,0):min(y+h,H),max(x,0):min(x+w,W)]
        Image.fromarray((np.clip(sub,0,1)*255).astype(np.uint8)).save(f'work_v5/{layout}_p{n}_mask.png')
        im.convert('RGB').save(f'work_v5/{layout}_p{n}_art.png')
        out.append(dict(n=n,x=x,y=y,w=w,h=h,mx=max(x,0),my=max(y,0)))
    json.dump(dict(W=W,H=H,slots=out),open(f'work_v5/{layout}.json','w'))
LAYOUTS={
 '3x4':(2160,2880,[(1,150,60,1400),(2,1060,520,1010),(3,800,1470,820)]),
 '4x5':(1080,1350,[(1,10,15,780),(2,470,230,560),(3,428,700,420)]),
}
if __name__=='__main__':
    for k,(W,H,s) in LAYOUTS.items(): build(k,W,H,s)
    print('ok')
