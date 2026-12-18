import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { writePsdBuffer, initializeCanvas } from 'ag-psd';
import fs from 'fs';
import crypto from 'crypto';
initializeCanvas((w,h)=>createCanvas(w,h));
const ROOT='/workspace/edits/dj-gameday-sketch-template/';
const FD=ROOT+'fonts/', A=ROOT+'work/assets/';
GlobalFonts.registerFromPath(FD+'DMSerifDisplay-Regular.ttf','DMSerif');
GlobalFonts.registerFromPath(FD+'Montserrat-Bold.ttf','MontBold');
GlobalFonts.registerFromPath(FD+'Montserrat-SemiBold.ttf','MontSemi');
GlobalFonts.registerFromPath(FD+'Montserrat-Medium.ttf','MontMed');
GlobalFonts.registerFromPath(FD+'PlayfairDisplay-Bold.ttf','PFBold');
GlobalFonts.registerFromPath(FD+'Jost-Medium.ttf','JostMed');
const W=1728,H=2304;
const hex=h=>({r:parseInt(h.slice(1,3),16),g:parseInt(h.slice(3,5),16),b:parseInt(h.slice(5,7),16)});
const C=(w=W,h=H)=>createCanvas(w,h);
const img=async f=>await loadImage(f);
function place(im,x,y,w,h){const c=C(); c.getContext('2d').drawImage(im,x,y,w??im.width,h??im.height); return c;}
const L=(name,canvas,o={})=>({name,canvas,left:0,top:0,...o});
function applyMask(cv,maskCanvas){const c=C(),x=c.getContext('2d'); x.drawImage(cv,0,0); x.globalCompositeOperation='destination-in'; x.drawImage(maskCanvas,0,0); return c;}
const linked=[];
function innerPsd(w,h,children,composite){
  return writePsdBuffer({width:w,height:h,canvas:composite,children},{generateThumbnail:false,trimImageData:false,noBackground:true});
}
function so(name,fileName,data,innerW,innerH,compCanvas,px,py){
  fs.writeFileSync(ROOT+'work/psd/inner_'+fileName,Buffer.from(data));
  const id=crypto.randomUUID();
  linked.push({id,name:fileName,type:'8BPS',creator:'8BIM',data:new Uint8Array(data)});
  const w=innerW,h=innerH;
  return {name,canvas:place(compCanvas,px,py),left:0,top:0,placedLayer:{id,placed:crypto.randomUUID(),type:'raster',transform:[px,py,px+w,py,px+w,py+h,px,py+h],width:innerW,height:innerH,resolution:{units:'Density',value:72}}};
}
function textLayer(name,str,{fontCss,psFont,size,color,x,y,align='left',tracking=0,hscale=1,fillOpacity,effects}){
  const cv=C(), x2=cv.getContext('2d'); x2.font=`${size}px ${fontCss}`; x2.fillStyle=color; x2.textBaseline='alphabetic';
  x2.letterSpacing=tracking?`${tracking*size/1000}px`:'0px'; x2.textAlign=align;
  x2.save(); x2.translate(x,y); x2.scale(hscale,1);
  if(fillOpacity===0){ x2.lineWidth=5; x2.strokeStyle=color; x2.lineJoin='round'; x2.strokeText(str,0,0); } else x2.fillText(str,0,0);
  x2.restore();
  const m=x2.measureText(str);
  const layer={name, canvas:cv, left:0, top:0,
    text:{ text:str, transform:[hscale,0,0,1,x,y], antiAlias:'smooth',
      style:{ font:{name:psFont}, fontSize:size, fillColor:hex(color), tracking, autoLeading:true, ...(hscale!==1?{horizontalScale:hscale}:{}) },
      paragraphStyle:{ justification: align==='right'?'right':align==='center'?'center':'left' } } };
  if(fillOpacity!=null) layer.fillOpacity=fillOpacity;
  if(effects) layer.effects=effects;
  return {cv,width:m.width*hscale,layer,left:m.actualBoundingBoxLeft*hscale,right:m.actualBoundingBoxRight*hscale,asc:m.actualBoundingBoxAscent,desc:m.actualBoundingBoxDescent};
}
function fitSize(str,fontCss,targetW,tracking=0,hscale=1){
  const x=C(10,10).getContext('2d'); x.font=`100px ${fontCss}`; x.letterSpacing=`${tracking*100/1000}px`;
  const w=x.measureText(str).width*hscale; return 100*targetW/w;
}
const paper=await img(A+'paper.png');
const emblem=await img(A+'emblem.png');
const floorLines=await img(A+'floor_lines.png');
const shadow=await img(A+'shadow.png');
const scribbles=await img(A+'scribbles.png');
const goldTex=await img(A+'gold_texture.png');
const playBtn=await img(A+'play_button.png');
const sham=await img(ROOT+'work/final/shamrock_circle.png');
function alphaBBox(im,thr=8){
  const c=C(im.width,im.height); const x=c.getContext('2d'); x.drawImage(im,0,0);
  const d=x.getImageData(0,0,im.width,im.height).data; let x0=im.width,y0=im.height,x1=0,y1=0;
  for(let y=0;y<im.height;y++) for(let xx=0;xx<im.width;xx++){ if(d[(y*im.width+xx)*4+3]>thr){ if(xx<x0)x0=xx; if(xx>x1)x1=xx; if(y<y0)y0=y; if(y>y1)y1=y; } }
  return [x0,y0,x1+1,y1+1];
}
const [ex0,ey0,ex1,ey1]=alphaBBox(emblem);
const EP=60, EW=ex1-ex0+EP*2, EH=ey1-ey0+EP*2;
console.log('emblem bbox',ex0,ey0,ex1,ey1);
let logoSO;
{
  const art=C(EW,EH); art.getContext('2d').drawImage(emblem,-(ex0-EP),-(ey0-EP));
  const grain=C(EW,EH); const gx=grain.getContext('2d');
  const t=C(256,256); const tx=t.getContext('2d'); const id=tx.createImageData(256,256);
  let seed=12345; const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff; return seed/0x7fffffff;};
  for(let i=0;i<256*256;i++){ const v=150+Math.floor(rnd()*105); id.data[i*4]=v; id.data[i*4+1]=v; id.data[i*4+2]=v; id.data[i*4+3]=255; }
  tx.putImageData(id,0,0);
  gx.fillStyle=gx.createPattern(t,'repeat'); gx.fillRect(0,0,EW,EH);
  gx.strokeStyle='rgba(90,90,90,0.35)'; gx.lineWidth=2;
  for(let k=-EH;k<EW;k+=14){ gx.beginPath(); gx.moveTo(k,0); gx.lineTo(k+EH*0.6,EH); gx.stroke(); }
  const comp=C(EW,EH); const cc=comp.getContext('2d'); cc.drawImage(art,0,0); cc.globalCompositeOperation='multiply'; cc.globalAlpha=0.45; cc.drawImage(applyMask(grain,art),0,0);
  const data=innerPsd(EW,EH,[
    {name:'LOGO ARTWORK - hide me and paste your own logo here (transparent PNG), or edit me',canvas:art},
    {name:'PENCIL GRAIN TEXTURE (keep above your logo, set as Clipping Mask, Multiply) - keeps the sketched look',canvas:grain,clipping:true,blendMode:'multiply',opacity:0.45},
  ],comp);
  logoSO=so('BACKGROUND LOGO - DOUBLE CLICK TO REPLACE','BACKGROUND_LOGO.psd',data,EW,EH,comp,ex0-EP,ey0-EP);
  logoSO.blendMode='multiply';
}
async function playerSO(label,file,px,py,side){
  const sample=await img(ROOT+'work/final/'+file);
  const PW=sample.width, PH=sample.height, PAD=80;
  const guide=C(PW,PH); const gd=guide.getContext('2d');
  gd.strokeStyle='rgba(40,80,50,0.5)'; gd.lineWidth=4; gd.setLineDash([18,14]); gd.strokeRect(PAD*0.5,PAD*0.5,PW-PAD,PH-PAD);
  gd.fillStyle='rgba(30,60,40,0.6)'; gd.textAlign='center'; gd.font='30px MontSemi';
  gd.fillText('PLAYER CUTOUT GOES HERE (transparent PNG)',PW/2,PH-PAD*0.3);
  const smp=C(PW,PH); smp.getContext('2d').drawImage(sample,0,0);
  const data=innerPsd(PW,PH,[
    {name:'PLACEMENT GUIDE (hidden) - show me if you need positioning help',canvas:guide,hidden:true},
    {name:'SAMPLE PLAYER ('+side+') - hide or delete me, then paste your cutout',canvas:smp},
  ],smp);
  return so(label,'PLAYER_'+side.toUpperCase()+'.psd',data,PW,PH,smp,px,py);
}
const pL=await playerSO('PLAYER LEFT - DOUBLE CLICK TO REPLACE','inner_PLAYER_LEFT_1.png',341,491,'Left');
const pC=await playerSO('PLAYER CENTER - DOUBLE CLICK TO REPLACE','inner_PLAYER_CENTER_1.png',608,541,'Center');
const pR=await playerSO('PLAYER RIGHT - DOUBLE CLICK TO REPLACE','inner_PLAYER_RIGHT_1.png',901,492,'Right');
let shamSO;
{
  const w=sham.width,h=sham.height; const mk=C(w,h); mk.getContext('2d').drawImage(sham,0,0);
  const data=innerPsd(w,h,[{name:'SHAMROCK LOGO - replace with another logo if needed',canvas:mk}],mk);
  shamSO=so('SHAMROCK LOGO - DOUBLE CLICK TO REPLACE','SHAMROCK_LOGO.psd',data,w,h,mk,810,165);
  shamSO.blendMode='multiply';
}
let playSO;
{
  const w=playBtn.width,h=playBtn.height; const mk=C(w,h); mk.getContext('2d').drawImage(playBtn,0,0);
  const data=innerPsd(w,h,[{name:'PLAY BUTTON (green circle, white ring, triangle)',canvas:mk}],mk);
  playSO=so('PLAY BUTTON - DOUBLE CLICK TO EDIT','PLAY_BUTTON.psd',data,w,h,mk,713,984);
}
const texts=[];
{
  const s='DUBLIN JEROME CELTICS BASKETBALL';
  const size=fitSize(s,'MontSemi',1485-349,600);
  texts.push(textLayer('HEADER - DUBLIN JEROME CELTICS BASKETBALL',s,{fontCss:'MontSemi',psFont:'Montserrat-SemiBold',size,color:'#181B18',x:917,y:136,align:'center',tracking:600}).layer); console.log('hdr size',size);
}
{
  const size=fitSize('JSM','JostMed',140,40);
  const t=textLayer('JSM (outlined text)','JSM',{fontCss:'JostMed',psFont:'JostRoman-Medium',size,color:'#141812',x:231,y:250,align:'left',tracking:40,fillOpacity:0,
    effects:{stroke:[{enabled:true,position:'outside',fillType:'color',blendMode:'normal',opacity:1,size:{units:'Pixels',value:4},color:hex('#141812')}]}});
  const cv=C(), x=cv.getContext('2d'); x.font=`${size}px JostMed`; x.letterSpacing=`${40*size/1000}px`; x.lineWidth=8; x.strokeStyle='#141812'; x.lineJoin='round'; x.strokeText('JSM',231,250);
  t.layer.canvas=cv; texts.push(t.layer); console.log('jsm size',size);
}
{
  const s1='LISTEN ON JSM RADIO', s2='WATCH ON ESPN+';
  const size=15;
  texts.push(textLayer('LISTEN ON JSM RADIO',s1,{fontCss:'MontSemi',psFont:'Montserrat-SemiBold',size,color:'#666969',x:1548,y:1325,align:'center',tracking:40}).layer);
  texts.push(textLayer('WATCH ON ESPN+',s2,{fontCss:'MontSemi',psFont:'Montserrat-SemiBold',size,color:'#3A3D3A',x:1565,y:1344,align:'center',tracking:40}).layer); console.log('listen size',size);
}
{
  const s='VS KANSAS ST'; const size=fitSize(s,'MontBold',1350-482,380);
  texts.push(textLayer('VS KANSAS ST',s,{fontCss:'MontBold',psFont:'Montserrat-Bold',size,color:'#0C251A',x:916,y:2011,align:'center',tracking:380}).layer); console.log('vs',size);
  const s2='VARSITY BOYS BASKETBALL'; const size2=fitSize(s2,'MontSemi',1466-400,520);
  texts.push(textLayer('VARSITY BOYS BASKETBALL',s2,{fontCss:'MontSemi',psFont:'Montserrat-SemiBold',size:size2,color:'#0E1B0E',x:933,y:2101,align:'center',tracking:520}).layer); console.log('var',size2);
  const s3='FRIDAY, DECEMBER 18  |  7:30PM ET'; const size3=fitSize(s3,'PFBold',1448-452,40);
  texts.push(textLayer('DATE & TIME - FRIDAY, DECEMBER 18 | 7:30PM ET',s3,{fontCss:'PFBold',psFont:'PlayfairDisplayRoman-Bold',size:size3,color:'#0F2318',x:950,y:2161,align:'center',tracking:40}).layer); console.log('date',size3);
}
let gamedayLayer, goldClip;
{
  const size=fitSize('GAMEDAY','DMSerif',1673-168,0,0.9);
  const t=textLayer('g','GAMEDAY',{fontCss:'DMSerif',psFont:'DMSerifDisplay-Regular',size,color:'#9C823A',x:168,y:1286,align:'left',hscale:0.9});
  const base=1291+t.desc;
  const t2=textLayer('GAMEDAY (editable text - gold texture is clipped above)','GAMEDAY',{fontCss:'DMSerif',psFont:'DMSerifDisplay-Regular',size,color:'#9C823A',x:168+t.left,y:base,align:'left',hscale:0.9,
    effects:{bevel:{enabled:true,style:'emboss',technique:'smooth',direction:'up',size:{units:'Pixels',value:4},depth:100,angle:120,altitude:30,highlightBlendMode:'screen',highlightColor:hex('#E8D9A0'),highlightOpacity:0.35,shadowBlendMode:'multiply',shadowColor:hex('#3A2E0A'),shadowOpacity:0.5,soften:{units:'Pixels',value:1},useGlobalLight:false}}});
  gamedayLayer=t2.layer;
  const gc=C(); gc.getContext('2d').drawImage(goldTex,0,0);
  goldClip=L('GOLD DISTRESS TEXTURE (clipped to GAMEDAY - follows edited text)',gc,{clipping:true,blendMode:'multiply',opacity:0.85});
  console.log('gameday size',size,'left',t.left,'desc',t.desc,'asc',t.asc,'width',t.width);
}
const pc=C(); pc.getContext('2d').drawImage(paper,0,0);
const groups=[
 {name:'01 PAPER BACKGROUND', opened:true, children:[ L('Sketchbook paper with left binding',pc) ]},
 {name:'02 BACKGROUND LOGO (editable Smart Object)', opened:true, children:[ logoSO ]},
 {name:'03 FLOOR SKETCH & SHADOWS (separate, adjustable)', opened:false, children:[
    L('Floor shadow (soft, under players)',place(shadow,0,0),{blendMode:'multiply'}),
    L('Sketched floor lines & court perspective',place(floorLines,0,0),{blendMode:'multiply'}),
 ]},
 {name:'04 PLAYERS (each a replaceable Smart Object - hide any slot you do not need)', opened:true, children:[ pL, pR, pC ]},
 {name:'05 GREEN PENCIL SCRIBBLES', opened:false, children:[ L('Forest green scribbles',place(scribbles,0,0),{blendMode:'multiply'}) ]},
 {name:'06 GAMEDAY HEADLINE (editable text)', opened:true, children:[ gamedayLayer, goldClip ]},
 {name:'07 TEXT (all live, editable Type layers)', opened:true, children:[ ...texts ]},
 {name:'08 TOP LOGOS', opened:false, children:[ shamSO ]},
];
const psd={width:W,height:H,children:groups,linkedFiles:linked,imageResources:{resolutionInfo:{horizontalResolution:150,horizontalResolutionUnit:'PPI',widthUnit:'Inches',verticalResolution:150,verticalResolutionUnit:'PPI',heightUnit:'Inches'}}};
const buf=writePsdBuffer(psd,{generateThumbnail:false,compress:true,invalidateTextLayers:false});
fs.writeFileSync(ROOT+'DJ_Gameday_Sketch_Template.psd',buf);
console.log('psd MB',(buf.length/1e6).toFixed(2));
const modeMap={multiply:'multiply',overlay:'overlay','soft light':'soft-light',screen:'screen'};
const out=C(), ox=out.getContext('2d');
ox.fillStyle='#fff'; ox.fillRect(0,0,W,H);
for(const g of groups){
  if(g.hidden) continue;
  let base=null;
  for(const l of g.children){
    if(!l.hidden){
      ox.save(); ox.globalAlpha=l.opacity??1; ox.globalCompositeOperation=modeMap[l.blendMode]||'source-over';
      let cv=l.canvas; if(l.clipping && base) cv=applyMask(cv,base);
      ox.drawImage(cv,0,0); ox.restore();
    }
    if(!l.clipping) base=l.canvas;
  }
}
fs.writeFileSync(ROOT+'DJ_Gameday_Sketch_Preview.png',out.toBuffer('image/png'));
const sm=C(864,1152); sm.getContext('2d').drawImage(out,0,0,864,1152); fs.writeFileSync(ROOT+'work/preview_small.jpg',sm.toBuffer('image/jpeg',85));
