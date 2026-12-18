import numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi
SRC='/workspace/pencil-template/v4/'
FILES={1:'pencil_skin_texture.jpg',2:'pencil_photo2.jpg',3:'pencil_photo3.jpg'}
def silhouette(n,T=None,close=9):
    g=np.asarray(Image.open(SRC+FILES[n]).convert('L')).astype(np.float32)
    lp=cv2.GaussianBlur(g,(0,0),1.5); hp=cv2.GaussianBlur(np.abs(g-lp),(0,0),1.5)
    # also use darkness vs paper: outline strokes are dark
    T=T or {1:12,2:11,3:9}[n]
    e=(hp>T).astype(np.uint8)
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(close,close))
    e=cv2.morphologyEx(e,cv2.MORPH_CLOSE,k)
    # remove small blobs (halo grain)
    lab,nl=ndi.label(e); sizes=ndi.sum(e,lab,range(1,nl+1)); keep=np.isin(lab,[i+1 for i,s in enumerate(sizes) if s>1500])
    e=keep.astype(np.uint8)
    filled=ndi.binary_fill_holes(e)
    filled=cv2.morphologyEx(filled.astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)))
    return filled,g
if __name__=='__main__':
    outs=[]
    for n in (1,2,3):
        f,g=silhouette(n); rgb=np.stack([g]*3,-1).copy()
        cnt,_=cv2.findContours(f.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
        cv2.drawContours(rgb,cnt,-1,(255,0,0),3)
        outs.append(cv2.resize(rgb.astype(np.uint8),(432,576)))
    Image.fromarray(np.concatenate(outs,1)).save('/tmp/sil.jpg')
