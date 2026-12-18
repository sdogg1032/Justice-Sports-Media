import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { writePsdBuffer, readPsd, initializeCanvas } from 'ag-psd';
import fs from 'fs';
import crypto from 'crypto';
initializeCanvas((w,h)=>createCanvas(w,h));
const FD='/workspace/edits/dj-this-week-template/fonts/';
GlobalFonts.registerFromPath(FD+'PinyonScript-Regular.ttf','Pinyon');
GlobalFonts.registerFromPath(FD+'LibreBaskerville-Regular.ttf','LB');
GlobalFonts.registerFromPath(FD+'CormorantGaramond-MediumItalic.ttf','CormIt');
const W=1440,H=1800,S=1440/864;
const SY=1800/1152; // fit full 3:4 card height (incl. rounded bottom corners) into 4:5 canvas
const X=v=>v*S, Y=v=>v*SY;
const hex=h=>({r:parseInt(h.slice(1,3),16),g:parseInt(h.slice(3,5),16),b:parseInt(h.slice(5,7),16)});
const C=(w=W,h=H)=>createCanvas(w,h);
async function img(f){return await loadImage(f);}
async function full(f){const c=C(); c.getContext('2d').drawImage(await img(f),0,0); return c;}
function place(im,x,y,w,h){const c=C(); c.getContext('2d').drawImage(im,x,y,w??im.width,h??im.height); return c;}
const L=(name,canvas,o={})=>({name,canvas,left:0,top:0,...o});
const linked=[];
// text
function textLayer(name,str,{fontCss,psFont,size,color,x,y,align='left',tracking=0,leading,opacity,effects,mask}){
  const cv=C(), x2=cv.getContext('2d'); x2.font=`${size}px ${fontCss}`; x2.fillStyle=color; x2.textBaseline='alphabetic';
  x2.letterSpacing=tracking?`${tracking*size/1000}px`:'0px'; x2.textAlign=align;
  const lines=str.split('\n'); const ld=leading||size*1.2;
  lines.forEach((l,i)=>x2.fillText(l,x,y+i*ld));
  const m=x2.measureText(lines[0]);
  const layer={name, canvas:cv, left:0, top:0,
    text:{ text:lines.join('\r'), transform:[1,0,0,1,x,y], antiAlias:'smooth',
      style:{ font:{name:psFont}, fontSize:size, fillColor:hex(color), tracking, autoLeading:leading?false:true, ...(leading?{leading}:{}) },
      paragraphStyle:{ justification: align==='right'?'right':align==='center'?'center':'left' } } };
  if(opacity!=null) layer.opacity=opacity;
  if(effects) layer.effects=effects;
  if(mask) layer.mask=mask;
  return {cv,width:m.width,layer};
}
function shift(src,dx,dy){const c=C(); c.getContext('2d').drawImage(src,dx,dy); return c;}
function tint(src,color){const c=C(),x=c.getContext('2d'); x.drawImage(src,0,0); x.globalCompositeOperation='source-in'; x.fillStyle=color; x.fillRect(0,0,W,H); return c;}
function solid(color){const c=C(),x=c.getContext('2d'); x.fillStyle=color; x.fillRect(0,0,W,H); return c;}
function applyMask(cv,maskCanvas){const c=C(),x=c.getContext('2d'); x.drawImage(cv,0,0); x.globalCompositeOperation='destination-in'; x.drawImage(maskCanvas,0,0); return c;}

// inner PSD for a smart object: layered, transparent
function innerPsd(w,h,children,composite){
  return writePsdBuffer({width:w,height:h,canvas:composite,imageResources:{resolutionInfo:{horizontalResolution:72,horizontalResolutionUnit:'PPI',widthUnit:'Inches',verticalResolution:72,verticalResolutionUnit:'PPI',heightUnit:'Inches'}},children},{generateThumbnail:false,trimImageData:true,noBackground:true});
}
async function smartObject(name,fileName,innerW,innerH,drawInner,px,py,scale=1){
  const ic=C(innerW,innerH); const guide=C(innerW,innerH);
  await drawInner(ic.getContext('2d'),guide.getContext('2d'));
  const comp=C(innerW,innerH); const cc=comp.getContext('2d'); cc.drawImage(guide,0,0); cc.drawImage(ic,0,0);
  const data=innerPsd(innerW,innerH,[{name:'PLACEHOLDER GUIDE - hide or delete me',canvas:guide},{name:'PASTE YOUR IMAGE HERE (above the guide)',canvas:ic}],comp);
  fs.writeFileSync('inner_'+fileName,Buffer.from(data));
  const id=crypto.randomUUID();
  linked.push({id,name:fileName,type:'8BPS',creator:'8BIM',data:new Uint8Array(data)});
  const w=innerW*scale,h=innerH*scale;
  return {name,canvas:place(comp,px,py,w,h),left:0,top:0,placedLayer:{id,placed:crypto.randomUUID(),type:'raster',transform:[px,py,px+w,py,px+w,py+h,px,py+h],width:innerW,height:innerH,resolution:{units:'Density',value:72}}};
}

// ---------- assets ----------
const matte=await full('L_matte.png'), bg=await full('L_bg_green.png'), parch=await full('L_parchment.png'), torn=await full('L_torn_shadow.png'), tornRim=await full('L_torn_rim.png');
const rings=await full('L_rings.png'), rim=await full('L_rim.png'), hair=await full('L_hairline.png'), panel=await full('L_panel.png'), halo=await full('L_halo.png'), gold=await full('L_gold.png');
const grain=await full('L_grain.png'), paper=await full('L_paper.png'), dust=await full('L_dust.png');
const BX0=X(164),BY0=Y(244),BX1=X(705),BY1=Y(948);

// ---------- player smart object ----------
const ps=await img('player_sample_v2.png');
const PAD=90; const PW=ps.width+PAD*2, PH=ps.height+PAD*2;
const PLX=Math.round(X(275.25+117.5)-ps.width/2-PAD), PLY=Math.round(Y(196.5)-PAD);
const playerSO=await smartObject('PLAYER PHOTO - DOUBLE CLICK TO REPLACE','PLAYER_PHOTO_placeholder.psd',PW,PH,async(g,gd)=>{
  g.drawImage(ps,PAD,PAD);
  // guide: faint dashed frame + label on guide layer
  gd.strokeStyle='rgba(200,220,205,0.0)';
},PLX,PLY);
// put sample on its own named layer: rebuild inner with proper layer split
{
  const sample=C(PW,PH); sample.getContext('2d').drawImage(ps,PAD,PAD);
  const guide=C(PW,PH); const gd=guide.getContext('2d');
  gd.strokeStyle='rgba(190,210,195,0.55)'; gd.lineWidth=4; gd.setLineDash([18,14]);
  gd.strokeRect(PAD*0.6,PAD*0.6,PW-PAD*1.2,PH-PAD*1.2);
  gd.fillStyle='rgba(200,215,200,0.55)'; gd.textAlign='center'; gd.font=`${Math.round(34)}px LB`;
  gd.fillText('PLAYER CUTOUT GOES HERE',PW/2,PH-PAD*0.25);
  const comp=C(PW,PH); const cc=comp.getContext('2d'); cc.drawImage(sample,0,0);
  const data=innerPsd(PW,PH,[{name:'PLACEMENT GUIDE (hidden) - show me if you need positioning help',canvas:guide,hidden:true},{name:'SAMPLE PLAYER - delete or hide me, paste your cutout here',canvas:sample}],comp);
  fs.writeFileSync('inner_PLAYER_PHOTO_placeholder.psd',Buffer.from(data));
  linked[linked.length-1].data=new Uint8Array(data);
  playerSO.canvas=place(comp,PLX,PLY);
}

// ---------- script headline ----------
const panelMask=C(); {const x=panelMask.getContext('2d'); x.fillStyle='#fff'; x.fillRect(BX0,BY0,BX1-BX0,BY1-BY0);}
const panelMaskData=C(); {const x=panelMaskData.getContext('2d'); x.fillStyle='#000'; x.fillRect(0,0,W,H); x.fillStyle='#fff'; x.fillRect(BX0,BY0,BX1-BX0,BY1-BY0);}
const SCRIPT_SIZE=196;
const scr=textLayer('This Week (script headline)','This Week',{fontCss:'Pinyon',psFont:'PinyonScript-Regular',size:SCRIPT_SIZE,color:'#1B3D2E',x:(BX0+BX1)/2+X(4),y:Y(912),align:'center'});
scr.layer.mask={left:0,top:0,right:W,bottom:H,defaultColor:0,canvas:panelMaskData};
const scrMasked=applyMask(scr.cv,panelMask);
scr.layer.canvas=scrMasked;
const embHi=applyMask(tint(shift(scr.cv,-3,-3),'#6E9078'),panelMask);
const embSh=applyMask(tint(shift(scr.cv,3,4),'#06150D'),panelMask);
scr.layer.effects={bevel:{enabled:true,style:'emboss',technique:'smooth',direction:'up',size:{units:'Pixels',value:6},depth:120,angle:120,altitude:30,highlightBlendMode:'screen',highlightColor:hex('#9DB8A4'),highlightOpacity:0.35,shadowBlendMode:'multiply',shadowColor:hex('#020A06'),shadowOpacity:0.6,soften:{units:'Pixels',value:1},useGlobalLight:false}};

// ---------- header ----------
const jsmImg=await img('ph_jsm.png');
const JSMS=0.74;
const jsmW=Math.round(jsmImg.width*JSMS), jsmH=Math.round(jsmImg.height*JSMS);
const JX=Math.round(X(172)), JY=Math.round(BY0-jsmH-Y(17));
const jsmSO=await (async()=>{
  const w=jsmImg.width,h=jsmImg.height;
  const mark=C(w,h); mark.getContext('2d').drawImage(jsmImg,0,0);
  const guide=C(w,h);
  const comp=C(w,h); comp.getContext('2d').drawImage(mark,0,0);
  const data=innerPsd(w,h,[{name:'PLACEHOLDER - JSM mark (replace with your logo)',canvas:mark}],comp);
  const id=crypto.randomUUID(); linked.push({id,name:'TOP_LEFT_LOGO_placeholder.psd',type:'8BPS',creator:'8BIM',data:new Uint8Array(data)});
  fs.writeFileSync('inner_TOP_LEFT_LOGO_placeholder.psd',Buffer.from(data));
  return {name:'TOP LEFT LOGO - JSM OR SPONSOR (DOUBLE CLICK TO REPLACE)',canvas:place(comp,JX,JY,jsmW,jsmH),left:0,top:0,placedLayer:{id,placed:crypto.randomUUID(),type:'raster',transform:[JX,JY,JX+jsmW,JY,JX+jsmW,JY+jsmH,JX,JY+jsmH],width:w,height:h,resolution:{units:'Density',value:72}}};
})();
// crisp 3-leaf shamrock, drawn as vector shapes at 4x and downsampled
function makeShamrock(size,color){
  const U=4, Z=size*U; const c=createCanvas(Z,Z), g=c.getContext('2d');
  g.fillStyle=color;
  const cx=Z/2, cy=Z*0.40, r=Z*0.165, d=Z*0.175;
  for (const [ox,oy] of [[0,-d*1.0],[-d*0.9,d*0.55],[d*0.9,d*0.55]]) { g.beginPath(); g.arc(cx+ox,cy+oy,r,0,Math.PI*2); g.fill(); }
  // small center join
  g.beginPath(); g.arc(cx,cy+d*0.05,r*0.55,0,Math.PI*2); g.fill();
  g.strokeStyle=color; g.lineWidth=Z*0.05; g.lineCap='round';
  g.beginPath(); g.moveTo(cx, cy+d*0.3); g.quadraticCurveTo(cx+Z*0.035, Z*0.80, cx-Z*0.045, Z*0.97); g.stroke();
  const o=createCanvas(size,size); const og=o.getContext('2d'); og.imageSmoothingQuality='high'; og.drawImage(c,0,0,size,size); return o;
}
const SH_SIZE=Math.round(X(31));
const sham=makeShamrock(SH_SIZE,'#DCD8C8');
const SHX=Math.round(X(675)), SHY=Math.round(Y(186));
const teamSO=await (async()=>{
  const w=sham.width,h=sham.height;
  const mark=C(w,h); mark.getContext('2d').drawImage(sham,0,0);
  const comp=C(w,h); comp.getContext('2d').drawImage(mark,0,0);
  const data=innerPsd(w,h,[{name:'PLACEHOLDER - shamrock (replace with team logo)',canvas:mark}],comp);
  const id=crypto.randomUUID(); linked.push({id,name:'TEAM_LOGO_placeholder.psd',type:'8BPS',creator:'8BIM',data:new Uint8Array(data)});
  fs.writeFileSync('inner_TEAM_LOGO_placeholder.psd',Buffer.from(data));
  return {name:'TEAM LOGO - DOUBLE CLICK TO REPLACE',canvas:place(comp,SHX,SHY),left:0,top:0,placedLayer:{id,placed:crypto.randomUUID(),type:'raster',transform:[SHX,SHY,SHX+w,SHY,SHX+w,SHY+h,SHX,SHY+h],width:w,height:h,resolution:{units:'Density',value:72}}};
})();
const HDR_SIZE=Math.round(21*S);
const hdr=textLayer('dublin jerome basketball (header text)','dublin jerome basketball',{fontCss:'CormIt',psFont:'CormorantGaramond-MediumItalic',size:HDR_SIZE,color:'#D9D5C6',x:SHX-X(8),y:Y(226),align:'right'});

// ---------- bottom matchups ----------
const shield=await img('ph_shield.png');
async function shieldSO(name,file,px,py){
  const w=shield.width,h=shield.height;
  const mark=C(w,h); mark.getContext('2d').drawImage(shield,0,0);
  const comp=C(w,h); comp.getContext('2d').drawImage(mark,0,0);
  const data=innerPsd(w,h,[{name:'PLACEHOLDER - shield outline (replace with opponent logo)',canvas:mark}],comp);
  const id=crypto.randomUUID(); linked.push({id,name:file,type:'8BPS',creator:'8BIM',data:new Uint8Array(data)});
  fs.writeFileSync('inner_'+file,Buffer.from(data));
  return {name,canvas:place(comp,px,py),left:0,top:0,placedLayer:{id,placed:crypto.randomUUID(),type:'raster',transform:[px,py,px+w,py,px+w,py+h,px,py+h],width:w,height:h,resolution:{units:'Density',value:72}}};
}
function triangle(dir,cx,cy,w,h,color){
  const c=C(), g=c.getContext('2d'); g.fillStyle=color; g.beginPath();
  if(dir>0){ g.moveTo(cx-w/2,cy-h/2); g.lineTo(cx+w/2,cy); g.lineTo(cx-w/2,cy+h/2); }
  else { g.moveTo(cx+w/2,cy-h/2); g.lineTo(cx-w/2,cy); g.lineTo(cx+w/2,cy+h/2); }
  g.closePath(); g.fill(); return c;
}
const INK='#0A2218';
const VS=Math.round(21.5*S), DT=Math.round(17.5*S);
// game 1 left
const g1shield=await shieldSO('OPPONENT 1 LOGO - DOUBLE CLICK TO REPLACE','OPPONENT_1_LOGO_placeholder.psd',Math.round(X(178)-shield.width/2),Math.round(Y(952)));
const g1tri=triangle(1,X(134),Y(1014.5),X(13),X(15),INK);
const g1vs=textLayer('vs. OPPONENT 1','vs. OPPONENT 1',{fontCss:'LB',psFont:'LibreBaskerville-Regular',size:VS,color:INK,x:X(146),y:Y(1021),align:'left'});
const g1date=textLayer('Friday, Dec 18 / 7:30pm ET','Friday, Dec 18\n7:30pm ET',{fontCss:'LB',psFont:'LibreBaskerville-Regular',size:DT,color:INK,x:X(146),y:Y(1046),align:'left',leading:Math.round(DT*1.3)});
// game 2 right
const g2shield=await shieldSO('OPPONENT 2 LOGO - DOUBLE CLICK TO REPLACE','OPPONENT_2_LOGO_placeholder.psd',Math.round(X(690)-shield.width/2),Math.round(Y(952)));
const g2tri=triangle(-1,X(730),Y(1014.5),X(13),X(15),INK);
const g2vs=textLayer('vs. OPPONENT 2','vs. OPPONENT 2',{fontCss:'LB',psFont:'LibreBaskerville-Regular',size:VS,color:INK,x:X(716),y:Y(1021),align:'right'});
const g2date=textLayer('Saturday, Dec 19 / 7:30pm ET','Saturday, Dec 19\n7:30pm ET',{fontCss:'LB',psFont:'LibreBaskerville-Regular',size:DT,color:INK,x:X(716),y:Y(1046),align:'right',leading:Math.round(DT*1.3)});

// ---------- grade (clipped to player) ----------
const gray=solid('#808080');
const greenTint=solid('#2E5A42');
const gradeContrast=solid('#808080');

const groups=[
 {name:'01 OUTER FRAME', opened:true, children:[ L('Black outer matte',matte) ]},
 {name:'02 BACKGROUND & TORN PARCHMENT', opened:true, children:[ L('Chalky forest green background (mottled)',bg), L('Aged parchment - soft grained gradient fade (bottom)',parch), L('Torn paper wash & edge shadow (bottom)',torn), L('Torn paper light fibrous rim',tornRim) ]},
 {name:'03 ORBITAL RINGS', opened:true, children:[ L('Thin weathered orbital rings',rings) ]},
 {name:'04 CARD EDGE & INNER HAIRLINE', opened:true, children:[ L('Worn lighter card rim',rim), L('Thin inner hairline border',hair) ]},
 {name:'05 CENTER INNER BOX', opened:true, children:[ L('Dark forest green panel',panel), L('Soft circular halo behind player',halo) ]},
 {name:'06 SCRIPT HEADLINE', opened:true, children:[ L('Emboss highlight (baked, follows default text)',embHi,{opacity:0.45}), L('Emboss shadow (baked, follows default text)',embSh,{opacity:0.55}), scr.layer ]},
 {name:'07 PLAYER PHOTO + VINTAGE GREEN FILM GRADE (TOGGLE)', opened:true, children:[ playerSO,
    L('VINTAGE GREEN FILM GRADE (TOGGLE) - Desaturate (gray, Color blend)',gray,{clipping:true,blendMode:'color'}),
    L('VINTAGE GREEN FILM GRADE (TOGGLE) - Green duotone tint (Color blend)',greenTint,{clipping:true,blendMode:'color',opacity:0.7}),
    L('VINTAGE GREEN FILM GRADE (TOGGLE) - Deep green shadows (Multiply)',solid('#3E6A52'),{clipping:true,blendMode:'multiply',opacity:0.22}),
    L('VINTAGE GREEN FILM GRADE (TOGGLE) - Faded print blacks (Screen)',solid('#1E3A2C'),{clipping:true,blendMode:'screen',opacity:0.18}),
    L('VINTAGE GREEN FILM GRADE (TOGGLE) - Film grain on player (Overlay)',grain,{clipping:true,blendMode:'overlay',opacity:0.45}),
    L('VINTAGE GREEN FILM GRADE (TOGGLE) - Paper fiber on player (Soft Light)',paper,{clipping:true,blendMode:'soft light',opacity:0.5}),
 ]},
 {name:'08 HEADER', opened:true, children:[ jsmSO, hdr.layer, teamSO ]},
 {name:'09 GAME 1 (LEFT)', opened:true, children:[ g1shield, L('Arrow marker (left)',g1tri), g1vs.layer, g1date.layer ]},
 {name:'10 GAME 2 (RIGHT)', opened:true, children:[ g2shield, L('Arrow marker (right)',g2tri), g2vs.layer, g2date.layer ]},
 {name:'11 OPTIONAL - DJ GOLD ACCENT (OFF BY DEFAULT)', opened:false, hidden:true, children:[ L('Gold hairline frame tint (#C8880A)',gold) ]},
 {name:'12 GLOBAL FILM GRAIN & PAPER TEXTURE', opened:true, children:[ L('Cotton paper fiber (Soft Light)',paper,{blendMode:'soft light',opacity:0.6}), L('Coarse 35mm film grain (Overlay)',grain,{blendMode:'overlay',opacity:0.7}), L('Dust & scratches (Overlay)',dust,{blendMode:'overlay',opacity:0.55}) ]},
];
const psd={width:W,height:H,children:groups,linkedFiles:linked,imageResources:{resolutionInfo:{horizontalResolution:150,horizontalResolutionUnit:'PPI',widthUnit:'Inches',verticalResolution:150,verticalResolutionUnit:'PPI',heightUnit:'Inches'}}};
const buf=writePsdBuffer(psd,{generateThumbnail:false,compress:true,invalidateTextLayers:false});
fs.writeFileSync('/workspace/edits/dj-this-week-template/DJ_This_Week_Template.psd',buf);
console.log('psd MB',(buf.length/1e6).toFixed(2));

// ---------- composite preview (same stack) ----------
const modeMap={multiply:'multiply',overlay:'overlay','soft light':'soft-light',screen:'screen',color:'color'};
const out=C(), ox=out.getContext('2d');
ox.fillStyle='#000'; ox.fillRect(0,0,W,H);
function drawLayer(l, base){
  if(l.hidden) return;
  ox.save();
  ox.globalAlpha=l.opacity??1;
  ox.globalCompositeOperation=modeMap[l.blendMode]||'source-over';
  let cv=l.canvas;
  if(l.clipping && base){ cv=applyMask(cv,base); }
  if(l.mask){ cv=applyMask(cv,l.mask.canvas); }
  ox.drawImage(cv,0,0);
  ox.restore();
}
for(const g of groups){
  if(g.hidden) continue;
  let base=null;
  for(const l of g.children){ drawLayer(l,base); if(!l.clipping) base=l.canvas; }
}
fs.writeFileSync('/workspace/edits/dj-this-week-template/DJ_This_Week_Preview.png',out.toBuffer('image/png'));
const sm=C(720,900); sm.getContext('2d').drawImage(out,0,0,720,900); fs.writeFileSync('preview_small.jpg',sm.toBuffer('image/jpeg',80));
