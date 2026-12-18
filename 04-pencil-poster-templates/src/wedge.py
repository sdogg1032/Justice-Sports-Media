# Start from the psd_variants (shaded) masks; remove ONLY the gray hatched wedge left of the close-up's neck/jaw, above the shoulder.
import sys, json, numpy as np, cv2
from PIL import Image, ImageDraw
sys.path.insert(0,'/workspace/pencil-template/v4/psd_variants_clean')
import os
here=os.getcwd()
os.chdir('/workspace/pencil-template/v4/psd_variants_clean')
from prep_clean import base_mask, polymask, NW, NH
fig=base_mask(1)                      # tight figure (face, neck, jersey) incl. its own pencil rendering
os.chdir(here)
WEDGE=[(0,500),(190,500),(330,500),(333,722),(300,724),(250,745),(150,790),(60,845),(28,885),(0,885)]
R=polymask(WEDGE).astype(np.float32)
prot=cv2.dilate((fig>0.15).astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(11,11))).astype(np.float32)   # keep figure + 5px of its outline
prot=cv2.GaussianBlur(prot,(0,0),2.5)
R=cv2.GaussianBlur(R,(0,0),14)               # soft removal edge
R=np.clip(R*1.15,0,1)*(1-prot)
R=R*np.clip((np.arange(NH)[:,None]-520)/90.0,0,1)   # fade in from the cheek level downward
Image.fromarray((R*255).astype(np.uint8)).save('/tmp/wedgeR.png')
for lay in ('3x4','4x5'):
    meta=json.load(open(f'work/{lay}.json')); s=[q for q in meta['slots'] if q['n']==1][0]
    Rs=cv2.resize(R,(s['w'],s['h']),interpolation=cv2.INTER_CUBIC)
    m=np.asarray(Image.open(f'work/{lay}_p1_mask.png')).astype(np.float32)/255
    sub=Rs[s['my']-s['y']:s['my']-s['y']+m.shape[0], s['mx']-s['x']:s['mx']-s['x']+m.shape[1]]
    out=m*(1-np.clip(sub,0,1))
    Image.fromarray((out*255).astype(np.uint8)).save(f'work/{lay}_p1_mask.png')
print('ok')
