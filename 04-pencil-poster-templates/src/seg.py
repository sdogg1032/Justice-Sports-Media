import numpy as np, cv2
from PIL import Image
SRC='/workspace/pencil-template/v4/'
FILES={1:'pencil_skin_texture.jpg',2:'pencil_photo2.jpg',3:'pencil_photo3.jpg'}
def seg(n):
    g=np.asarray(Image.open(SRC+FILES[n]).convert('L')).astype(np.float32)
    lp=cv2.GaussianBlur(g,(0,0),2.0); hp=np.abs(g-lp)
    lc=cv2.GaussianBlur(hp,(0,0),7)
    # halo is low-frequency dark smudge: compare to very heavy blur too
    return g,lc
for n in (1,2,3):
    g,lc=seg(n); print(n,lc.min(),lc.max(),np.percentile(lc,[10,50,90]))
    v=np.clip(lc/np.percentile(lc,99)*255,0,255).astype(np.uint8)
    Image.fromarray(v).save(f'/tmp/lc{n}.png')
