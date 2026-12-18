import { createCanvas, GlobalFonts, Image } from '@napi-rs/canvas';
import { writePsdBuffer, initializeCanvas } from 'ag-psd';
import fs from 'fs';
import crypto from 'crypto';
initializeCanvas((w,h)=>createCanvas(w,h));
const G='/usr/share/fonts/truetype/sand-box/google/';
GlobalFonts.registerFromPath(G+'DM Serif Display/DMSerifDisplay-Regular.ttf','DMSerif');
GlobalFonts.registerFromPath(G+'DM Serif Display/DMSerifDisplay-Italic.ttf','CormItalic');
GlobalFonts.registerFromPath(G+'Bebas Neue/BebasNeue-Regular.ttf','Bebas');
GlobalFonts.registerFromPath(G+'Montserrat/Montserrat-VariableFont_wght.ttf','Mont');

const W=2160,H=2880;
const C=()=>createCanvas(W,H);
const hex=h=>({r:parseInt(h.slice(1,3),16),g:parseInt(h.slice(3,5),16),b:parseInt(h.slice(5,7),16)});
// palette
const P={ bgCenter:'#FAFEFC', bgMid:'#EDF8F2', bgEdge:'#BFE0CD', ink:'#0A3D25', inkSoft:'#2B5F4A', glow:'#2FB27E', player:'#4E6B58' };

// seeded rng
let seed=12345; const rnd=()=>{seed=(seed*1664525+1013904223)>>>0; return seed/4294967296;};

// ---------- Background ----------
const bg=C(); {const x=bg.getContext('2d');
 let g=x.createRadialGradient(W*0.5,H*0.38,50,W*0.5,H*0.5,H*0.78);
 g.addColorStop(0,P.bgCenter); g.addColorStop(0.55,P.bgMid); g.addColorStop(1,'#C4E4D3');
 x.fillStyle=g; x.fillRect(0,0,W,H);
 x.filter='blur(160px)';
 for(const [cx,cy,r,c,a] of [[W*0.25,H*0.2,600,'#FFFFFF',0.7],[W*0.8,H*0.6,650,'#BDE8D2',0.8],[W*0.5,H*0.95,700,'#9ED8BC',0.6],[W*0.12,H*0.7,500,'#F2FCF7',0.6]]){
   x.globalAlpha=a; x.fillStyle=c; x.beginPath(); x.arc(cx,cy,r,0,7); x.fill(); }
 x.filter='none'; x.globalAlpha=1;
}
// ---------- Green haze (cool green mist across upper/mid background) ----------
const haze2=C(); {const x=haze2.getContext('2d'); x.filter='blur(220px)';
 for(const [cx,cy,r,c,a] of [[W*0.02,H*0.3,520,'#5FCB9C',0.5],[W*1.0,H*0.4,480,'#5FCB9C',0.5],[W*0.5,H*0.62,700,'#7AD6B0',0.3]]){
   x.globalAlpha=a; x.fillStyle=c; x.beginPath(); x.arc(cx,cy,r,0,7); x.fill(); }
 x.filter='none';}
// ---------- Floor tint (pale green court floor) ----------
const FLOOR_Y=2330;
const floor=C(); {const x=floor.getContext('2d');
 let g=x.createLinearGradient(0,FLOOR_Y-330,0,H);
 g.addColorStop(0,'rgba(120,205,165,0)'); g.addColorStop(0.35,'rgba(120,205,165,0.55)'); g.addColorStop(1,'rgba(86,184,142,0.85)');
 x.fillStyle=g; x.fillRect(0,FLOOR_Y-330,W,H-FLOOR_Y+330);
 // soft light pool where player stands
 x.filter='blur(70px)'; x.fillStyle='rgba(235,255,246,0.75)'; x.beginPath(); x.ellipse(W/2,FLOOR_Y+215,780,120,0,0,7); x.fill(); x.filter='none';
 // faint floor boards
 x.globalAlpha=0.10; x.strokeStyle='#2E8A63'; x.lineWidth=3;
 for(let i=0;i<14;i++){ const yy=FLOOR_Y+40+i*44*(1+i*0.08); if(yy>H) break; x.beginPath(); x.moveTo(0,yy); x.lineTo(W,yy); x.stroke(); }
 x.globalAlpha=1;}
// ---------- Vignette (light, cool green) ----------
const vig=C(); {const x=vig.getContext('2d');
 const g=x.createRadialGradient(W/2,H*0.47,H*0.36,W/2,H*0.5,H*0.8);
 g.addColorStop(0,'rgba(90,170,135,0)'); g.addColorStop(0.6,'rgba(90,170,135,0.22)'); g.addColorStop(1,'rgba(52,130,98,0.55)');
 x.fillStyle=g; x.fillRect(0,0,W,H);}
// ---------- Grain (overlay, neutral grey base) ----------
const grain=C(); {const x=grain.getContext('2d'); const id=x.createImageData(W,H); const d=id.data;
 for(let i=0;i<d.length;i+=4){ const n=128+(rnd()+rnd()+rnd()-1.5)*70; const q=Math.round(n/10)*10; d[i]=d[i+1]=d[i+2]=q; d[i+3]=255; }
 x.putImageData(id,0,0);}
// ---------- Dust & scratches (screen/normal small specks) ----------
const dust=C(); {const x=dust.getContext('2d');
 for(let i=0;i<900;i++){ const px=rnd()*W,py=rnd()*H,r=rnd()<0.92?rnd()*2.2+0.5:rnd()*6+2; x.globalAlpha=0.15+rnd()*0.45;
   x.fillStyle=rnd()<0.6?'#FFFFFF':'#2F6B55'; x.beginPath(); x.arc(px,py,r,0,7); x.fill(); }
 x.lineCap='round';
 for(let i=0;i<40;i++){ const px=rnd()*W,py=rnd()*H; x.globalAlpha=0.12+rnd()*0.25; x.strokeStyle=rnd()<0.5?'#FFFFFF':'#2F6B55'; x.lineWidth=1+rnd()*1.5;
   x.beginPath(); x.moveTo(px,py); x.quadraticCurveTo(px+(rnd()-.5)*80,py+(rnd()-.5)*80,px+(rnd()-.5)*160,py+(rnd()-.5)*160); x.stroke(); }
 x.globalAlpha=1;}

// ---------- Text helpers ----------
const texts=[];
function textLayer(name,str,{fontCss,psFont,size,color,x:tx,y:ty,align='left',tracking=0,alpha=1}){
  const cv=C(), x=cv.getContext('2d'); x.font=`${size}px ${fontCss}`; x.fillStyle=color; x.textBaseline='alphabetic';
  x.letterSpacing = tracking? `${tracking*size/1000}px`:'0px';
  x.textAlign=align; x.globalAlpha=alpha; x.fillText(str,tx,ty);
  const m=x.measureText(str);
  return {cv, width:m.width, layer:{ name, opacity:alpha===1?undefined:undefined,
    text:{ text:str, transform:[1,0,0,1,tx,ty], antiAlias:'smooth',
      style:{ font:{name:psFont}, fontSize:size, fillColor:hex(color), tracking, autoLeading:true },
      paragraphStyle:{ justification: align==='right'?'right':align==='center'?'center':'left' } } } };
}

// Headline
const HL_SIZE=455, HL_Y=930;
const hl=textLayer('Gameday. (headline)','Gameday.',{fontCss:'DMSerif',psFont:'DMSerifDisplay-Regular',size:HL_SIZE,color:P.ink,x:W/2-60,y:HL_Y,align:'center',tracking:-20});
console.log('headline width',hl.width);
hl.layer.effects={ outerGlow:{ enabled:true, size:{units:'Pixels',value:45}, color:hex(P.glow), opacity:0.55, blendMode:'normal', source:'edge' } };
// blurred glow copy (raster)
function blurred(src,px,alpha=1){const o=C(),x=o.getContext('2d'); x.filter=`blur(${px}px)`; x.globalAlpha=alpha; x.drawImage(src,0,0); x.filter='none'; return o;}
const tint=(src,color)=>{const o=C(),x=o.getContext('2d'); x.drawImage(src,0,0); x.globalCompositeOperation='source-in'; x.fillStyle=color; x.fillRect(0,0,W,H); return o;};
const hlGlowWide=blurred(tint(hl.cv,P.glow),70);
const hlGlowSoft=blurred(tint(hl.cv,'#1F7A4D'),14);
// rendered face of headline, slightly soft (as Photoshop will show it with outer glow)
const hlFace=C(); {const x=hlFace.getContext('2d'); x.filter='blur(3px)'; x.drawImage(hl.cv,0,0); x.filter='none'; x.globalAlpha=0.8; x.drawImage(hl.cv,0,0);}

const hlLeft=W/2-60-hl.width/2, hlRight=W/2-60+hl.width/2;
const sub=textLayer('School / subtitle line','state university basketball',{fontCss:'CormItalic',psFont:'DMSerifDisplay-Italic',size:68,color:P.inkSoft,x:W/2,y:470,align:'center',tracking:10});
const RULE_Y=1600;
const bc=textLayer('Broadcast line','ESPN+ / TEAM RADIO',{fontCss:'Mont',psFont:'Montserrat-Medium',size:40,color:P.inkSoft,x:150,y:RULE_Y-36,tracking:180});
const RX=2030;
const date=textLayer('Date line','exhibition · fri, oct 16',{fontCss:'CormItalic',psFont:'DMSerifDisplay-Italic',size:58,color:P.inkSoft,x:RX,y:RULE_Y+100,align:'right',tracking:10});
const opp=textLayer('Opponent','VS OPPONENT',{fontCss:'Bebas',psFont:'BebasNeue-Regular',size:124,color:P.ink,x:RX,y:RULE_Y+245,align:'right',tracking:40});
const time=textLayer('Time','7PM ET',{fontCss:'Bebas',psFont:'BebasNeue-Regular',size:92,color:P.ink,x:RX,y:RULE_Y+350,align:'right',tracking:40});
const venue=textLayer('Venue','HOME ARENA',{fontCss:'Mont',psFont:'Montserrat-Medium',size:38,color:P.inkSoft,x:RX,y:RULE_Y+425,align:'right',tracking:260});

// Rule
const rule=C(); {const x=rule.getContext('2d'); const g=x.createLinearGradient(100,0,W-100,0);
 g.addColorStop(0,'rgba(47,94,70,0)'); g.addColorStop(0.08,'rgba(47,94,70,0.7)'); g.addColorStop(0.92,'rgba(47,94,70,0.7)'); g.addColorStop(1,'rgba(47,94,70,0)');
 x.fillStyle=g; x.fillRect(100,RULE_Y,W-200,4);}

// ---------- Logos placeholders ----------
function placeholderBox(cx,cy,w,h,label,round=false){const o=C(),x=o.getContext('2d');
 x.strokeStyle='rgba(14,74,48,0.75)'; x.lineWidth=5; x.setLineDash([18,12]); x.fillStyle='rgba(14,74,48,0.08)';
 x.beginPath(); if(round){x.arc(cx,cy,w/2,0,7);} else {x.roundRect(cx-w/2,cy-h/2,w,h,16);} x.fill(); x.stroke(); x.setLineDash([]);
 x.fillStyle='rgba(14,74,48,0.85)'; x.textAlign='center'; x.textBaseline='middle';
 const lines=label.split('\n'); x.font=`${round?34:30}px Mont`; x.letterSpacing='4px';
 lines.forEach((l,i)=>x.fillText(l,cx,cy+(i-(lines.length-1)/2)*42)); return o;}
const sponsor=placeholderBox(1830,190,420,150,'SPONSOR\nLOGO');
const team=placeholderBox(Math.min(hlRight+120,2020),560,230,230,'TEAM\nLOGO',true);
// faint apparel/brand mark placeholder: generic soft swoosh-like arc (not a trademark)
const brand=C(); {const x=brand.getContext('2d'); x.filter='blur(6px)'; x.fillStyle='rgba(14,74,48,1)';
 x.beginPath(); x.moveTo(560,1260); x.bezierCurveTo(760,1440,1150,1380,1650,1080); x.bezierCurveTo(1180,1460,760,1520,560,1260); x.fill(); x.filter='none';}

// ---------- Player placeholder silhouette (STANDING, ball at the hip) ----------
const PW=1000, PH=2000, PX=(W-PW)/2, PY=620;
const FEET_Y=1925; // feet baseline inside placeholder
const pl=createCanvas(PW,PH); {
 const body=createCanvas(PW,PH), x=body.getContext('2d'); const cx=PW/2;
 x.fillStyle='#000'; x.strokeStyle='#000'; x.lineCap='round'; x.lineJoin='round';
 // head + neck
 x.beginPath(); x.ellipse(cx,125,88,108,0,0,7); x.fill();
 x.fillRect(cx-44,205,88,110);
 // torso (jersey) with shoulders, tapering to waist
 x.beginPath(); x.moveTo(cx-60,300); x.quadraticCurveTo(cx-210,310,cx-235,380);
 x.lineTo(cx-195,760); x.quadraticCurveTo(cx-190,900,cx-185,1000);
 x.lineTo(cx+185,1000); x.quadraticCurveTo(cx+190,900,cx+195,760);
 x.lineTo(cx+235,380); x.quadraticCurveTo(cx+210,310,cx+60,300); x.closePath(); x.fill();
 // shorts
 x.beginPath(); x.moveTo(cx-190,960); x.lineTo(cx+190,960); x.lineTo(cx+215,1320); x.lineTo(cx+20,1320); x.lineTo(cx,1170); x.lineTo(cx-20,1320); x.lineTo(cx-215,1320); x.closePath(); x.fill();
 // legs (tapered: thigh -> knee -> calf -> ankle)
 const leg=(sx)=>{ x.lineWidth=165; x.beginPath(); x.moveTo(cx+sx*100,1230); x.lineTo(cx+sx*112,1470); x.stroke();
   x.lineWidth=125; x.beginPath(); x.moveTo(cx+sx*112,1470); x.lineTo(cx+sx*128,1650); x.stroke();
   x.lineWidth=95; x.beginPath(); x.moveTo(cx+sx*128,1650); x.lineTo(cx+sx*142,1820); x.stroke(); };
 leg(-1); leg(1);
 // shoes
 x.beginPath(); x.ellipse(cx-160,1885,120,46,-0.06,0,7); x.fill();
 x.beginPath(); x.ellipse(cx+160,1885,120,46,0.06,0,7); x.fill();
 // arms: right arm relaxed at side, left arm bent with hand on ball at hip
 x.lineWidth=92; x.beginPath(); x.moveTo(cx+232,400); x.quadraticCurveTo(cx+300,640,cx+268,930); x.stroke();
 x.lineWidth=82; x.beginPath(); x.moveTo(cx+268,930); x.lineTo(cx+250,1090); x.stroke();
 x.lineWidth=92; x.beginPath(); x.moveTo(cx-232,400); x.quadraticCurveTo(cx-305,600,cx-285,790); x.stroke();
 x.lineWidth=82; x.beginPath(); x.moveTo(cx-285,790); x.lineTo(cx-258,935); x.stroke();
 // fill with neutral tone gradient
 x.globalCompositeOperation='source-in';
 const g=x.createLinearGradient(0,0,0,PH); g.addColorStop(0,'#4F7C68'); g.addColorStop(1,'#355D4C'); x.fillStyle=g; x.fillRect(0,0,PW,PH);
 const px=pl.getContext('2d'); px.drawImage(body,0,0);
 // slight shading: darker right-hand arm and inner legs for form
 px.globalCompositeOperation='source-atop'; px.fillStyle='rgba(20,50,38,0.16)';
 px.beginPath(); px.rect(cx+215,350,120,780); px.fill(); px.fillRect(cx-6,1180,12,680);
 px.globalCompositeOperation='source-over';
 // ball held at the hip (left side)
 const bx=cx-258, by=1040, br=110;
 px.fillStyle='#8DB19F'; px.beginPath(); px.arc(bx,by,br,0,7); px.fill();
 px.strokeStyle='rgba(28,60,46,0.6)'; px.lineWidth=7;
 px.beginPath(); px.arc(bx,by,br,0,7); px.stroke();
 px.beginPath(); px.moveTo(bx-br,by); px.lineTo(bx+br,by); px.stroke();
 px.beginPath(); px.moveTo(bx,by-br); px.lineTo(bx,by+br); px.stroke();
 px.beginPath(); px.ellipse(bx-150,by,100,br,0,-0.95,0.95); px.stroke();
 px.beginPath(); px.ellipse(bx+150,by,100,br,0,Math.PI-0.95,Math.PI+0.95); px.stroke();
 // hand on top of the ball
 px.fillStyle='#456F5B'; px.beginPath(); px.ellipse(bx,by-br+4,56,32,0,0,7); px.fill();
 // label
 px.fillStyle='rgba(244,252,248,0.9)'; px.textAlign='center'; px.font='44px Mont'; px.letterSpacing='8px';
 px.fillText('PLAYER PHOTO',cx,640); px.font='30px Mont'; px.fillText('replace contents',cx,695);
}
const player=C(); player.getContext('2d').drawImage(pl,PX,PY);
// Layered PSD for the smart object (transparent bg) so Save works without flattening to white
function placeholderPsd(ph){
  const inner={
    width:PW, height:PH, canvas:ph,
    imageResources:{ resolutionInfo:{
      horizontalResolution:72, horizontalResolutionUnit:'PPI', widthUnit:'Inches',
      verticalResolution:72, verticalResolutionUnit:'PPI', heightUnit:'Inches',
    }},
    children:[{ name:'PLACEHOLDER - delete me', canvas:ph }],
  };
  return writePsdBuffer(inner,{ generateThumbnail:false, trimImageData:true, noBackground:true });
}
const plPsd=placeholderPsd(pl);
// Shadow
const SHY=PY+FEET_Y+5;
const shadow=C(); {const x=shadow.getContext('2d'); x.filter='blur(40px)'; x.fillStyle='rgba(20,80,58,0.85)';
 x.beginPath(); x.ellipse(W/2,SHY,470,62,0,0,7); x.fill(); x.filter='blur(14px)'; x.fillStyle='rgba(12,55,38,0.9)';
 x.beginPath(); x.ellipse(W/2,SHY-4,330,26,0,0,7); x.fill(); x.filter='none';}
// Player rim glow / haze (soft light wash so player sits in the haze)
const haze=C(); {const x=haze.getContext('2d'); const g=x.createLinearGradient(0,PY+FEET_Y-60,0,H);
 g.addColorStop(0,'rgba(228,248,238,0)'); g.addColorStop(1,'rgba(228,248,238,0.40)'); x.fillStyle=g; x.fillRect(0,0,W,H);}

// ---------- Color grade ----------
const fillLayer=(c)=>{const o=C(),x=o.getContext('2d');x.fillStyle=c;x.fillRect(0,0,W,H);return o;};
const gradeTint=fillLayer('#2FB07C');    // soft light 22%
const gradeFade=fillLayer('#E2F6EC');    // lighten/screen 18% (faded blacks)
const bloom=C(); {const x=bloom.getContext('2d'); const g=x.createRadialGradient(W*0.5,H*0.3,0,W*0.5,H*0.3,W*0.7);
 g.addColorStop(0,'rgba(240,255,248,0.65)'); g.addColorStop(1,'rgba(240,255,248,0)'); x.fillStyle=g; x.fillRect(0,0,W,H);}

// ---------- Layer stack (bottom -> top) ----------
const soId=crypto.randomUUID(), placedId=crypto.randomUUID();
const L=(name,canvas,o={})=>({name,canvas,left:0,top:0,...o});
const groups=[
 {name:'Background', children:[ L('Base gradient - white-green',bg), L('Green haze',haze2,{opacity:0.42}), L('Floor tint - green',floor), L('Vignette - green',vig,{blendMode:'multiply',opacity:0.7}) ]},
 {name:'Logos', children:[ L('APPAREL / BRAND MARK - replace (faint)',brand,{opacity:0.08}), L('SPONSOR LOGO - replace',sponsor), L('TEAM LOGO - replace',team) ]},
 {name:'Headline', children:[ L('Headline glow - wide (raster, update if text changes)',hlGlowWide,{opacity:0.85}),
     L('Headline glow - soft (raster, update if text changes)',hlGlowSoft,{opacity:0.5}),
     {...hl.layer, canvas:hlFace, left:0, top:0}, {...sub.layer, canvas:sub.cv, left:0, top:0} ]},
 {name:'Player', children:[ L('Player floor shadow',shadow,{blendMode:'multiply',opacity:0.7}),
     {name:'PLAYER - replace (smart object)', canvas:pl, left:PX, top:PY, _full:player,
       placedLayer:{ id:soId, placed:placedId, type:'raster', transform:[PX,PY,PX+PW,PY,PX+PW,PY+PH,PX,PY+PH], width:PW, height:PH, resolution:{units:'Density',value:72} } },
     L('Floor haze over feet',haze) ]},
 {name:'Info', children:[ L('Divider rule',rule), {...bc.layer,canvas:bc.cv,left:0,top:0}, {...date.layer,canvas:date.cv,left:0,top:0},
     {...opp.layer,canvas:opp.cv,left:0,top:0}, {...time.layer,canvas:time.cv,left:0,top:0}, {...venue.layer,canvas:venue.cv,left:0,top:0} ]},
 {name:'Texture / Grain', children:[ L('Film grain',grain,{blendMode:'overlay',opacity:0.22}), L('Dust & scratches',dust,{opacity:0.7}) ]},
 {name:'Color Grade', children:[ L('Green tint (soft light)',gradeTint,{blendMode:'soft light',opacity:0.24}),
     L('Faded lift (lighten)',gradeFade,{blendMode:'lighten',opacity:0.10}), L('Top bloom',bloom,{blendMode:'screen',opacity:0.55}) ]},
];
for(const g of groups) g.opened=true;

// ---------- Composite preview ----------
const comp=C(); const cx=comp.getContext('2d');
const modeMap={'multiply':'multiply','overlay':'overlay','soft light':'soft-light','screen':'screen','lighten':'lighten'};
for(const g of groups) for(const l of g.children){ cx.globalAlpha=l.opacity??1; cx.globalCompositeOperation=modeMap[l.blendMode]||'source-over';
  // text outer glow for headline approximated by raster glow layers already
  cx.drawImage(l._full||l.canvas,0,0); }
cx.globalAlpha=1; cx.globalCompositeOperation='source-over';
fs.writeFileSync('/workspace/gameday-template/v3/preview_full.png',comp.toBuffer('image/png'));

for(const g of groups) for(const l of g.children) delete l._full;
const psd={ width:W, height:H, children:groups,
  linkedFiles:[{id:soId, name:'PLAYER_placeholder.psd', type:'8BPS', creator:'8BIM', data:plPsd}] };
const buf=writePsdBuffer(psd,{generateThumbnail:false, compress:true, invalidateTextLayers:false});
fs.writeFileSync('/workspace/gameday-template/v3/Gameday_Template_Green_v3.psd',buf);
fs.writeFileSync('/workspace/gameday-template/v3/PLAYER_placeholder.psd',plPsd);
console.log('inner psd',plPsd.length);
console.log('ok',buf.length);
