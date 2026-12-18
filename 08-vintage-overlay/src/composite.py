import numpy as np
from PIL import Image
import sys
W,H=2160,2880
A=dict(mult=0.85, screen=0.75, border=1.0, grain=0.0)
base=Image.open('/workspace/gameday-template/v3/Gameday_Template_Green_v3_preview.jpg').convert('RGB').resize((W,H),Image.LANCZOS)
b=np.asarray(base,np.float32)/255
m=np.asarray(Image.open('JSM_Vintage_Overlay_Multiply.jpg').convert('RGB'),np.float32)/255
s=np.asarray(Image.open('JSM_Vintage_Overlay_Screen.jpg').convert('RGB'),np.float32)/255
bd=np.asarray(Image.open('JSM_Vintage_Border.png').convert('RGBA'),np.float32)/255
out=b*(1-A['mult']+A['mult']*m)
out=1-(1-out)*(1-s*A['screen'])
a=bd[...,3:4]*A['border']
out=out*(1-a)+bd[...,:3]*a
img=Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8))
img.save('/tmp/full.png')
img.resize((1080,1440),Image.LANCZOS).save('JSM_Vintage_Preview.jpg',quality=90)
img.crop((0,700,1100,1500)).save('/tmp/crop1.jpg',quality=92)
img.crop((1060,0,2160,800)).save('/tmp/crop2.jpg',quality=92)
