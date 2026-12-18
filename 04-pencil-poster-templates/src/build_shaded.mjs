// JSM Pencil Poster v4 builder (node + ag-psd). Hero art = approved pencil drawings as replaceable smart objects.
// Prereq: python3 prep.py (Lanczos-upscaled drawings + feathered/carved masks in ./work). Run: node build_v4.mjs
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { writePsdBuffer, initializeCanvas } from 'ag-psd';
import fs from 'fs';
import crypto from 'crypto';
initializeCanvas((w,h)=>createCanvas(w,h));
const GF='/usr/share/fonts/truetype/sand-box/google/';
GlobalFonts.registerFromPath(GF+'Playfair Display SC/PlayfairDisplaySC-BoldItalic.ttf','PFSC-BI');
GlobalFonts.registerFromPath(GF+'Playfair Display SC/PlayfairDisplaySC-Regular.ttf','PFSC-R');
GlobalFonts.registerFromPath(GF+'Montserrat/Montserrat-VariableFont_wght.ttf','Mont');
const SRC='/workspace/pencil-template/v4/';
const FILES={1:'pencil_skin_texture.jpg',2:'pencil_photo2.jpg',3:'pencil_photo3.jpg'};
const NAMES={1:'PHOTO 1 - Close-up (replace)',2:'PHOTO 2 - Mid (replace)',3:'PHOTO 3 - Full body (replace)'};
const OUT=SRC+'psd/';           // work/ (masks, upscaled art) lives here
const VAR=process.env.VARIANT||'Graphite';
const OUTV=SRC+'psd_variants_shaded/';
const V={
 Graphite:{gmOn:false,washOn:false,paper:['#F5F6F7','#DCDEE0'],vig:['rgba(120,124,130,0)','rgba(120,124,130,0.15)','rgba(100,104,110,0.11)']},
 FullGreen:{gmOn:true,washOn:true,wash:0.13,paper:['#F6F8F5','#D9DED6'],vig:['rgba(120,128,130,0)','rgba(120,128,130,0.16)','rgba(96,104,106,0.12)']},
 LightTint:{gmOn:false,washOn:true,wash:0.09,paper:['#EEF4EA','#D9E3D3'],vig:['rgba(118,128,120,0)','rgba(118,128,120,0.15)','rgba(98,108,100,0.11)']},
}[VAR];
const hex=h=>({r:parseInt(h.slice(1,3),16),g:parseInt(h.slice(3,5),16),b:parseInt(h.slice(5,7),16)});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dctx=c=>c.getContext('2d');
// ---- colour defaults (v3 Kelly values) ----
const KELLY='#4CBB17', MONO='#1F8A0F', CAPTION='#1B6E10';
const GRAD_STOPS=[ [0,'#0E4A08'],[0.24,'#12540A'],[0.48,'#3FAE17'],[0.66,'#6DB84A'],[0.80,'#B4D7A2'],[0.90,'#D9E6D2'],[1,'#F2F6EF'] ];
const GM_OPACITY=0.88, WASH_OPACITY=V.wash||0.13;   // values kept so the group can be switched back on
const PAPER_WHITE=232;   // clipped Levels white point: turns the drawing's cream paper into pure white so Multiply drops it out
function gradientMap(id,stops,alpha){
  const d=id.data; const st=stops.map(([p,c])=>[p,hex(c)]); const lut=new Float32Array(256*3);
  for(let v=0;v<256;v++){const t=v/255; let k=0; while(k<st.length-2&&t>st[k+1][0])k++;
    const [p0,c0]=st[k],[p1,c1]=st[k+1]; const u=clamp((t-p0)/(p1-p0),0,1);
    lut[v*3]=c0.r+(c1.r-c0.r)*u; lut[v*3+1]=c0.g+(c1.g-c0.g)*u; lut[v*3+2]=c0.b+(c1.b-c0.b)*u;}
  for(let i=0;i<d.length;i+=4){const v=Math.round(0.3*d[i]+0.59*d[i+1]+0.11*d[i+2]);
    d[i]=d[i]*(1-alpha)+lut[v*3]*alpha; d[i+1]=d[i+1]*(1-alpha)+lut[v*3+1]*alpha; d[i+2]=d[i+2]*(1-alpha)+lut[v*3+2]*alpha;}
  return id;
}
function innerPsd(canvas,layerName){
  return writePsdBuffer({ width:canvas.width,height:canvas.height,
    imageResources:{resolutionInfo:{horizontalResolution:72,horizontalResolutionUnit:'PPI',widthUnit:'Inches',verticalResolution:72,verticalResolutionUnit:'PPI',heightUnit:'Inches'}},
    children:[{name:layerName,canvas}] },{generateThumbnail:false,trimImageData:true,noBackground:true,compress:true});
}
function textLayer(name,str,{font,psFont,size,color,x:tx,y:ty,align='left',tracking=0}){
  const m=createCanvas(10,10),mx=dctx(m); mx.font=`${size}px ${font}`; mx.letterSpacing=`${tracking*size/1000}px`;
  const mm=mx.measureText(str); const asc=Math.ceil(mm.actualBoundingBoxAscent+size*0.15), desc=Math.ceil(mm.actualBoundingBoxDescent+size*0.25), pad=Math.ceil(size*0.15);
  const wdt=Math.ceil(mm.width)+pad*2; const left=align==='center'?Math.round(tx-mm.width/2)-pad:align==='right'?Math.round(tx-mm.width)-pad:Math.round(tx)-pad;
  const top=Math.round(ty-asc);
  const c=createCanvas(wdt,asc+desc),x=dctx(c); x.font=`${size}px ${font}`; x.letterSpacing=`${tracking*size/1000}px`; x.fillStyle=color; x.textBaseline='alphabetic'; x.fillText(str,pad,asc);
  return {name,left,top,canvas:c,width:mm.width,
    text:{text:str,transform:[1,0,0,1,tx,ty],antiAlias:'smooth',style:{font:{name:psFont},fontSize:size,fillColor:hex(color),tracking,autoLeading:true},paragraphStyle:{justification:align}}};
}
function logoPlaceholder(d){
  const c=createCanvas(d,d),x=dctx(c); x.strokeStyle='rgba(27,110,16,0.75)'; x.fillStyle='rgba(27,110,16,0.75)'; x.lineWidth=Math.max(2,d*0.035); x.lineCap='round'; x.lineJoin='round';
  x.beginPath(); x.arc(d/2,d/2,d/2-x.lineWidth,0,7); x.stroke();
  for(let i=0;i<2;i++){const yy=d*(0.36+i*0.13); x.beginPath(); x.moveTo(d*0.32,yy+d*0.06); x.lineTo(d*0.5,yy-d*0.06); x.lineTo(d*0.68,yy+d*0.06); x.stroke();}
  x.font=`${Math.round(d*0.12)}px Mont`; x.textAlign='center'; x.letterSpacing=`${Math.round(d*0.012)}px`; x.fillText('LOGO',d/2,d*0.80); return c;
}
const LAYOUT={
 '3x4':{W:2160,H:2880,mono:{size:440,left:120,y:2515},num:{size:34,left:132,y:2688,tracking:260},cap:{size:42,y:2800,tracking:300,x:1100},logo:{d:190,gap:70,dy:-40}},
 '4x5':{W:1080,H:1350,mono:{size:235,left:52,y:1208},num:{size:19,left:60,y:1268,tracking:260},cap:{size:22,y:1322,tracking:300,x:540},logo:{d:104,gap:40,dy:-24}},
};
async function build(key){
  const cfg=LAYOUT[key]; const {W,H}=cfg; const meta=JSON.parse(fs.readFileSync(OUTV+`work/${key}.json`));
  const C=()=>createCanvas(W,H); const L=(name,canvas,o={})=>({name,canvas,left:0,top:0,...o});
  // ---- paper
  const paper=C(); {const x=dctx(paper); const g=x.createRadialGradient(W*.5,H*.42,H*.04,W*.5,H*.5,H*.80); g.addColorStop(0,V.paper[0]); g.addColorStop(1,V.paper[1]); x.fillStyle=g; x.fillRect(0,0,W,H);}
  const vig=C(); {const x=dctx(vig); x.fillStyle='#fff'; x.fillRect(0,0,W,H);
    let g=x.createLinearGradient(0,H*0.55,0,H); g.addColorStop(0,V.vig[0]); g.addColorStop(1,V.vig[1]); x.fillStyle=g; x.fillRect(0,0,W,H);
    g=x.createRadialGradient(W*.5,H*.45,H*.38,W*.5,H*.5,H*.85); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,V.vig[2]); x.fillStyle=g; x.fillRect(0,0,W,H);}
  // ---- photo groups (back -> front)
  const linked=[]; const groups=[]; const comp=C(); const cx=dctx(comp);
  cx.drawImage(paper,0,0); cx.globalCompositeOperation='multiply'; cx.drawImage(vig,0,0);
  for(const s of meta.slots){
    const art=await loadImage(OUTV+`work/${key}_p${s.n}_art.png`); const maskImg=await loadImage(OUTV+`work/${key}_p${s.n}_mask.png`);
    const artC=createCanvas(s.w,s.h); dctx(artC).drawImage(art,0,0);
    const mw=maskImg.width,mh=maskImg.height; const maskC=createCanvas(mw,mh); dctx(maskC).drawImage(maskImg,0,0);
    // preview: levels (paper -> white), mask as alpha, multiply
    const lv=createCanvas(s.w,s.h),lx=dctx(lv); lx.drawImage(artC,0,0); const ld=lx.getImageData(0,0,s.w,s.h);
    for(let i=0;i<ld.data.length;i+=4){const v=Math.min(255,ld.data[i]*255/PAPER_WHITE); ld.data[i]=ld.data[i+1]=ld.data[i+2]=v;}
    lx.putImageData(ld,0,0);
    const t=createCanvas(mw,mh),tx=dctx(t); tx.drawImage(lv,s.mx-s.x,s.my-s.y,s.w,s.h,0,0,mw,mh);
    const td=tx.getImageData(0,0,mw,mh),md=dctx(maskC).getImageData(0,0,mw,mh); for(let i=0;i<td.data.length;i+=4) td.data[i+3]=md.data[i]; tx.putImageData(td,0,0);
    cx.globalCompositeOperation='multiply'; cx.drawImage(t,s.mx,s.my);
    // PSD: smart object holding the ORIGINAL drawing at native resolution
    const nat=await loadImage(SRC+FILES[s.n]); const natC=createCanvas(nat.width,nat.height); dctx(natC).drawImage(nat,0,0);
    const soId=crypto.randomUUID();
    linked.push({id:soId,name:`PHOTO_${s.n}_pencil_drawing.psd`,type:'8BPS',creator:'8BIM',data:innerPsd(natC,'PENCIL DRAWING - replace contents')});
    const tr=[s.x,s.y,s.x+s.w,s.y,s.x+s.w,s.y+s.h,s.x,s.y+s.h];
    const kids=[
      {name:NAMES[s.n]+' - double-click',canvas:artC,left:s.x,top:s.y,placedLayer:{id:soId,placed:crypto.randomUUID(),type:'raster',transform:tr,width:nat.width,height:nat.height,resolution:{units:'Density',value:72}},blendClippedElements:true},
      {name:'Paper to white - Levels (clipped)',clipping:true,adjustment:{type:'levels',channels:[{shadowInput:0,highlightInput:PAPER_WHITE,shadowOutput:0,highlightOutput:255,midtoneInput:1}]}},
    ];
    groups.push({name:NAMES[s.n],children:kids,opened:true,blendMode:'multiply',opacity:1,mask:{left:s.mx,top:s.my,canvas:maskC,defaultColor:0}});
  }
  // ---- tint (preview emulation)
  cx.globalCompositeOperation='source-over';
  if(V.gmOn){let id=cx.getImageData(0,0,W,H); id=gradientMap(id,GRAD_STOPS,GM_OPACITY); cx.putImageData(id,0,0);}
  if(V.washOn){cx.globalCompositeOperation='color'; cx.globalAlpha=WASH_OPACITY; cx.fillStyle=KELLY; cx.fillRect(0,0,W,H); cx.globalAlpha=1; cx.globalCompositeOperation='source-over';}
  // ---- text + logo
  const mono=textLayer('TEXT - Monogram (initials)','AB',{font:'PFSC-BI',psFont:'PlayfairDisplaySC-BoldItalic',size:cfg.mono.size,color:MONO,x:cfg.mono.left,y:cfg.mono.y,align:'left',tracking:0});
  const num=textLayer('TEXT - Number / year line (optional)','NO. 00  |  CLASS OF 2027',{font:'PFSC-R',psFont:'PlayfairDisplaySC-Regular',size:cfg.num.size,color:CAPTION,x:cfg.num.left,y:cfg.num.y,align:'left',tracking:cfg.num.tracking});
  const cap=textLayer('TEXT - Caption','PLAYER NAME | SCHOOL SPORT',{font:'PFSC-R',psFont:'PlayfairDisplaySC-Regular',size:cfg.cap.size,color:CAPTION,x:cfg.cap.x,y:cfg.cap.y,align:'center',tracking:cfg.cap.tracking});
  const lg=logoPlaceholder(cfg.logo.d); const lx0=Math.round(cfg.mono.left+mono.width+cfg.logo.gap), ly0=Math.round(cfg.mono.y-cfg.mono.size*0.55+cfg.logo.dy);
  for(const t of [mono,num,cap]) cx.drawImage(t.canvas,t.left,t.top);
  cx.drawImage(lg,lx0,ly0);
  const logoId=crypto.randomUUID(); linked.push({id:logoId,name:'LOGO_slot_placeholder.psd',type:'8BPS',creator:'8BIM',data:innerPsd(logoPlaceholder(cfg.logo.d),'LOGO PLACEHOLDER - delete me')});
  const d=cfg.logo.d;
  const logoGroup={name:'LOGO slot',opened:true,children:[{name:'LOGO slot - replace (double-click)',canvas:lg,left:lx0,top:ly0,placedLayer:{id:logoId,placed:crypto.randomUUID(),type:'raster',transform:[lx0,ly0,lx0+d,ly0,lx0+d,ly0+d,lx0,ly0+d],width:d,height:d,resolution:{units:'Density',value:72}}}]};
  const strip=l=>{const o={...l}; delete o.width; return o;};
  const children=[
    {name:'Paper',opened:true,children:[ L('Paper - light green-tinted gray',paper), L('Paper vignette (multiply)',vig,{blendMode:'multiply'}) ]},
    ...groups,
    {name:'Kelly Green Tint',opened:true,blendMode:'pass through',opacity:1,children:[
      {name:'Graphite to Kelly Green - Gradient Map',hidden:!V.gmOn,opacity:GM_OPACITY,adjustment:{type:'gradient map',gradientType:'solid',smoothness:1,method:'classic',
        colorStops:GRAD_STOPS.map(([p,c])=>({color:hex(c),location:p,midpoint:0.5})),opacityStops:[{opacity:1,location:0,midpoint:0.5},{opacity:1,location:1,midpoint:0.5}]}},
      {name:'Kelly Green wash #4CBB17 (Color blend)',hidden:!V.washOn,blendMode:'color',opacity:WASH_OPACITY,vectorFill:{type:'color',color:hex(KELLY)}} ]},
    logoGroup,
    {name:'TEXT',opened:true,children:[strip(mono),strip(num),strip(cap)]},
  ];
  const psd={width:W,height:H,children,linkedFiles:linked,imageResources:{resolutionInfo:{horizontalResolution:300,horizontalResolutionUnit:'PPI',widthUnit:'Inches',verticalResolution:300,verticalResolutionUnit:'PPI',heightUnit:'Inches'}}};
  const buf=writePsdBuffer(psd,{generateThumbnail:false,compress:true,invalidateTextLayers:false});
  const name=`JSM_PencilPoster_${VAR}_Shaded_${key}_${W}x${H}`;
  fs.writeFileSync(OUTV+name+'.psd',buf);
  fs.writeFileSync(OUTV+name+'_preview.jpg',comp.toBuffer('image/jpeg',93));
  console.log(name,(buf.length/1048576).toFixed(1)+' MiB');
}
for(const k of Object.keys(LAYOUT)){ if(process.env.ONLY&&process.env.ONLY!==k) continue; await build(k); }
