import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { writePsdBuffer, initializeCanvas } from 'ag-psd';
import fs from 'fs';
initializeCanvas((w,h)=>createCanvas(w,h));
const G='/usr/share/fonts/truetype/sand-box/google/';
GlobalFonts.registerFromPath(G+'Bebas Neue/BebasNeue-Regular.ttf','Bebas');
GlobalFonts.registerFromPath(G+'Montserrat/Montserrat-VariableFont_wght.ttf','Mont');
const ROOT='/workspace/jsm-score-template/v2/';
const wm=await loadImage('/workspace/jsm-score-template/brand/JSM_wordmark_white.png');
// Club Ohio palette (from clubohiosoccer.com theme + shield logo)
const GREEN='#00A950', BLACK='#0A0A0A', WHITE='#FFFFFF', SILVER='#C0C0C8';
const hex=h=>({r:parseInt(h.slice(1,3),16),g:parseInt(h.slice(3,5),16),b:parseInt(h.slice(5,7),16)});

async function build({tag,W,H,B,eventY,shadeTop}){
  const C=()=>createCanvas(W,H), rr=(x,a,b,w,h,r)=>{x.beginPath();x.roundRect(a,b,w,h,r);};
  const OUT=ROOT+tag+'/'; fs.mkdirSync(OUT,{recursive:true});
  const WM_H=84, WM_W=WM_H*wm.width/wm.height;
  const RULE=B-WM_H-14, Y2=RULE-20-170, Y1=Y2-16-130, YP=Y1-18-64;
  const BW=140,BG=16,BX1=W/2-BG/2-BW,BX2=W/2+BG/2, BH=170;
  const M=50, PL_W=470, CR=110;
  const homePlate=[M,Y1,PL_W,130], awayPlate=[W-M-PL_W,Y1,PL_W,130];
  const homeCrest=[M+10,Y1+10], awayCrest=[W-M-10-CR,Y1+10];
  const NAME_Y=Y1+65+27, HNX=M+10+CR+20, ANX=W-M-10-CR-20;
  const PILL_W=340,PILL_X=(W-PILL_W)/2;
  const colL=[M,BX1-20], colR=[BX2+BW+20,W-M];
  const LH=54, SC_BASE=[Y2+48,Y2+48+LH,Y2+48+2*LH];

  const L={};
  L.shadeTop=(()=>{const c=C(),x=c.getContext('2d');const g=x.createLinearGradient(0,0,0,shadeTop);g.addColorStop(0,'rgba(5,8,12,0.62)');g.addColorStop(1,'rgba(5,8,12,0)');x.fillStyle=g;x.fillRect(0,0,W,shadeTop);return c;})();
  L.shadeBot=(()=>{const c=C(),x=c.getContext('2d');const y0=YP-170;const g=x.createLinearGradient(0,y0,0,H);g.addColorStop(0,'rgba(5,8,12,0)');g.addColorStop(0.4,'rgba(5,8,12,0.6)');g.addColorStop(1,'rgba(5,8,12,0.93)');x.fillStyle=g;x.fillRect(0,y0,W,H-y0);return c;})();
  L.plates=(()=>{const c=C(),x=c.getContext('2d');
    for(const p of [homePlate,awayPlate]){x.save();rr(x,...p,18);x.clip();x.fillStyle='rgba(10,10,10,0.72)';x.fillRect(...p);x.fillStyle=GREEN;x.fillRect(p[0],p[1]+p[3]-7,p[2],7);x.restore();
      x.strokeStyle='rgba(192,192,200,0.35)';x.lineWidth=2;rr(x,p[0]+1,p[1]+1,p[2]-2,p[3]-2,18);x.stroke();}
    return c;})();
  L.boxes=(()=>{const c=C(),x=c.getContext('2d');
    for(const bx of [BX1,BX2]){x.save();rr(x,bx,Y2,BW,BH,18);x.clip();x.fillStyle='rgba(10,10,10,0.85)';x.fillRect(bx,Y2,BW,BH);x.fillStyle=GREEN;x.fillRect(bx,Y2+BH-9,BW,9);x.restore();
      x.strokeStyle=SILVER;x.globalAlpha=0.55;x.lineWidth=2;rr(x,bx+1,Y2+1,BW-2,BH-2,18);x.stroke();x.globalAlpha=1;}
    return c;})();
  L.lines=(()=>{const c=C(),x=c.getContext('2d');x.fillStyle='rgba(255,255,255,0.32)';
    for(const [a,b] of [colL,colR]) for(const by of SC_BASE) x.fillRect(a,by+10,b-a,2);
    x.fillStyle=GREEN; x.fillRect(colL[0],SC_BASE[0]-40,0,0);
    return c;})();
  const crest=(pos)=>{const c=C(),x=c.getContext('2d');const cx=pos[0]+CR/2,cy=pos[1]+CR/2;
    x.fillStyle='rgba(255,255,255,0.07)';x.beginPath();x.arc(cx,cy,CR/2,0,7);x.fill();
    x.strokeStyle='rgba(255,255,255,0.55)';x.lineWidth=3;x.setLineDash([10,8]);x.beginPath();x.arc(cx,cy,CR/2-1.5,0,7);x.stroke();return c;};
  L.crestH=crest(homeCrest); L.crestA=crest(awayCrest);
  L.pill=(()=>{const c=C(),x=c.getContext('2d');x.fillStyle=GREEN;rr(x,PILL_X,YP,PILL_W,64,32);x.fill();return c;})();
  L.brand=(()=>{const c=C(),x=c.getContext('2d');x.drawImage(wm,M,B-WM_H,WM_W,WM_H);x.fillStyle='rgba(255,255,255,0.28)';x.fillRect(M,RULE,W-2*M,2);return c;})();
  L.eventBar=(()=>{const c=C(),x=c.getContext('2d');x.fillStyle=GREEN;x.fillRect(W/2-60,eventY+22,120,6);return c;})();

  function text(name,str,{font='Bebas',ps='BebasNeue-Regular',size,color=WHITE,x:tx,y:ty,align='center',tracking=0,visible=true,lines=null,leading=0}){
    const c=C(),x=c.getContext('2d');x.font=`${size}px ${font}`;x.fillStyle=color;x.textAlign=align;x.letterSpacing=`${tracking*size/1000}px`;
    const arr=lines||[str]; arr.forEach((s,i)=>x.fillText(s,tx,ty+i*leading));
    const style={font:{name:ps},fontSize:size,fillColor:hex(color),tracking,autoLeading:!leading}; if(leading) style.leading=leading;
    return {c,layer:{name,hidden:!visible,canvas:c,text:{text:arr.join('\r'),transform:[1,0,0,1,tx,ty],antiAlias:'smooth',style,paragraphStyle:{justification:align}}}};
  }
  const T={};
  T.event=text('EVENT line','MLS NEXT FEST · U19',{font:'Mont',ps:'Montserrat-Bold',size:34,x:W/2,y:eventY,tracking:260});
  T.statusH=text('STATUS - HALFTIME','HALFTIME',{size:52,color:BLACK,x:W/2,y:YP+50,tracking:120});
  T.statusF=text('STATUS - FINAL (show this, hide HALFTIME)','FINAL',{size:52,color:BLACK,x:W/2,y:YP+50,tracking:120,visible:false});
  T.handle=text('HANDLE','@justicesportsmedia',{font:'Mont',ps:'Montserrat-Bold',size:30,color:WHITE,x:W-M,y:B-WM_H/2+10,align:'right',tracking:120});
  const mk=(h,a,sh,sa,sch,sca)=>({
    home:text('HOME team (edit)',h,{size:76,x:HNX,y:NAME_Y,align:'left',tracking:20}),
    away:text('AWAY team (edit)',a,{size:76,x:ANX,y:NAME_Y,align:'right',tracking:20}),
    sh:text('SCORE home (edit)',sh,{size:150,x:BX1+BW/2,y:Y2+BH/2+48}),
    sa:text('SCORE away (edit)',sa,{size:150,x:BX2+BW/2,y:Y2+BH/2+48}),
    sch:text('SCORERS home (edit, 1 line each)',sch.join('\r'),{size:42,x:colL[0]+4,y:SC_BASE[0],align:'left',tracking:30,lines:sch,leading:LH}),
    sca:text('SCORERS away (edit, 1 line each)',sca.join('\r'),{size:42,x:colR[1]-4,y:SC_BASE[0],align:'right',tracking:30,lines:sca,leading:LH})});
  const ph=mk('CLUB OHIO','OPPONENT','0','0',["SCORER 00'","SCORER 00'","SCORER 00'"],["SCORER 00'","SCORER 00'","SCORER 00'"]);
  const ex=mk('CLUB OHIO','OPPONENT','2','1',["JUSTICE 23'","SMITH 41'",""],["JONES 12'","",""]);

  const photo=(()=>{const c=C(),x=c.getContext('2d');const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#6b7a8c');g.addColorStop(0.55,'#46566a');g.addColorStop(1,'#202a38');x.fillStyle=g;x.fillRect(0,0,W,H);
    x.fillStyle='rgba(255,255,255,0.10)';x.fillRect(0,H*0.45,W,6);x.beginPath();x.arc(W/2,H*0.45+3,150,0,7);x.strokeStyle='rgba(255,255,255,0.10)';x.lineWidth=6;x.stroke();
    x.fillStyle='rgba(255,255,255,0.6)';x.font='54px Bebas';x.textAlign='center';x.letterSpacing='4px';x.fillText('PLACEHOLDER - REPLACE WITH GAME PHOTO',W/2,H*0.30);return c;})();

  const comp=(list)=>{const c=C(),x=c.getContext('2d');for(const l of list)x.drawImage(l,0,0);return c;};
  const png=(c,f)=>fs.writeFileSync(OUT+f,c.toBuffer('image/png'));
  const base=[L.shadeTop,L.shadeBot,L.plates,L.boxes,L.lines,L.crestH,L.crestA,L.brand,L.eventBar,T.event.c,T.handle.c];
  png(comp(base),'overlay-blank.png');
  png(comp([...base,L.pill,T.statusH.c]),'overlay-halftime.png');
  png(comp([...base,L.pill,T.statusF.c]),'overlay-final.png');
  const example=(status)=>{const c=comp([photo,...base,L.pill,status.c,ex.home.c,ex.away.c,ex.sh.c,ex.sa.c,ex.sch.c,ex.sca.c]);const x=c.getContext('2d');
    x.fillStyle='rgba(0,0,0,0.65)';rr(x,M,eventY+50,470,46,8);x.fill();x.fillStyle='#fff';x.font='22px Mont';x.textAlign='left';x.letterSpacing='1px';x.fillText('EXAMPLE ONLY - sample background & text',M+18,eventY+80);
    x.fillStyle='rgba(255,255,255,0.7)';x.font='18px Mont';x.textAlign='center';for(const p of [homeCrest,awayCrest])x.fillText('CREST',p[0]+CR/2,p[1]+CR/2+6);
    return c;};
  fs.writeFileSync(OUT+'preview-halftime-EXAMPLE.jpg',example(T.statusH).toBuffer('image/jpeg',92));
  fs.writeFileSync(OUT+'preview-final-EXAMPLE.jpg',example(T.statusF).toBuffer('image/jpeg',92));
  const N=(n,c)=>({name:n,canvas:c});
  const psd={width:W,height:H,children:[N('PHOTO - replace me (bottom)',photo),N('Shade - top',L.shadeTop),N('Shade - bottom',L.shadeBot),
    N('Name plates',L.plates),N('Score boxes',L.boxes),N('Scorer guide lines',L.lines),
    N('CREST slot HOME - add crest image above this layer',L.crestH),N('CREST slot AWAY - add crest image above this layer',L.crestA),
    N('Status pill',L.pill),N('JSM wordmark + rule',L.brand),N('Event accent bar',L.eventBar),
    T.event.layer,T.handle.layer,T.statusH.layer,T.statusF.layer,ph.home.layer,ph.away.layer,ph.sh.layer,ph.sa.layer,ph.sch.layer,ph.sca.layer]};
  fs.writeFileSync(OUT+`JSM-score-template-v2-${tag}.psd`,writePsdBuffer(psd,{generateThumbnail:true}));
  console.log(tag,{Y1,Y2,YP,RULE,B});
}
await build({tag:'feed-1080x1350',W:1080,H:1350,B:1300,eventY:96,shadeTop:300});
await build({tag:'story-1080x1920',W:1080,H:1920,B:1560,eventY:300,shadeTop:560});
