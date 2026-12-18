import numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi
SRC='/workspace/pencil-template/v4/'
FILES={1:'pencil_skin_texture.jpg',2:'pencil_photo2.jpg',3:'pencil_photo3.jpg'}
NW,NH=864,1152
def load(n): return np.asarray(Image.open(SRC+FILES[n]).convert('L')).astype(np.float32)
def silhouette(n,T=None,close=7,minsize=1500,opn=9):
    g=load(n)
    lp=cv2.GaussianBlur(g,(0,0),1.5); hp=cv2.GaussianBlur(np.abs(g-lp),(0,0),1.2)
    T=T or {1:12,2:11,3:9}[n]
    e=(hp>T).astype(np.uint8)
    e=cv2.morphologyEx(e,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(close,close)))
    lab,nl=ndi.label(e); sizes=ndi.sum(e,lab,range(1,nl+1)); keep=np.isin(lab,[i+1 for i,s in enumerate(sizes) if s>minsize])
    f=ndi.binary_fill_holes(keep).astype(np.uint8)
    f=cv2.morphologyEx(f,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(opn,opn)))
    return f
def show(n,f,name):
    g=load(n); rgb=np.stack([g]*3,-1)
    m=cv2.GaussianBlur(f.astype(np.float32),(0,0),1.2)[...,None]
    out=(255-(255-np.minimum(255,g*255/232))[...,None].repeat(3,-1)*m*0+0) if False else None
    art=np.minimum(255,g*255/232)[...,None]
    comp=255-(255-art)*m
    # overlay: red tint where outside mask but dark (what is removed)
    Image.fromarray(np.clip(comp,0,255).astype(np.uint8).repeat(1,-1) if comp.shape[-1]==3 else np.clip(np.repeat(comp,3,-1),0,255).astype(np.uint8)).save(name)
if __name__=='__main__':
    for n in (1,2,3):
        f=silhouette(n); show(n,f,f'/tmp/cl{n}.png')
