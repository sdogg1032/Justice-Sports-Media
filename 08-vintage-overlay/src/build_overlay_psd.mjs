import { createCanvas, loadImage } from '@napi-rs/canvas';
import { writePsdBuffer } from 'ag-psd';
import fs from 'fs';
const D='/workspace/gameday-template/vintage-overlay/';
const W=2160,H=2880;
async function cv(f){ const im=await loadImage(D+f); const c=createCanvas(W,H); c.getContext('2d').drawImage(im,0,0); return c; }
const L=(name,canvas,o)=>({name,canvas,left:0,top:0,...o});
const psd={ width:W,height:H, children:[
  L('Paper grime - MULTIPLY', await cv('JSM_Vintage_Overlay_Multiply.jpg'),{blendMode:'multiply',opacity:0.85}),
  L('Dust + scratches + crease - SCREEN', await cv('JSM_Vintage_Overlay_Screen.jpg'),{blendMode:'screen',opacity:0.75}),
  L('Worn paper border - NORMAL', await cv('JSM_Vintage_Border.png'),{blendMode:'normal',opacity:1}),
]};
const buf=writePsdBuffer(psd,{generateThumbnail:false,compress:true});
fs.writeFileSync(D+'JSM_Vintage_Overlay.psd',buf);
console.log((buf.length/1e6).toFixed(2),'MB');
