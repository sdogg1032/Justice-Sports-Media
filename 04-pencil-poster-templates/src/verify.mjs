import { createCanvas } from '@napi-rs/canvas';
import { readPsd, initializeCanvas } from 'ag-psd';
import fs from 'fs';
initializeCanvas((w,h)=>createCanvas(w,h));
const files=process.argv.slice(2);
for(const f of files){
  const psd=readPsd(fs.readFileSync(f),{skipCompositeImageData:true,skipLayerImageData:true,skipLinkedFilesData:false,throwForMissingFeatures:false});
  console.log('\n==',f.split('/').pop(),psd.width+'x'+psd.height,'linkedFiles:',psd.linkedFiles?.length);
  const walk=(ls,ind='')=>{ for(const l of [...ls].reverse()){
    const bits=[]; if(l.blendMode&&l.blendMode!=='normal') bits.push('blend='+l.blendMode); if(l.opacity!==undefined&&l.opacity!==1) bits.push('op='+l.opacity.toFixed(2));
    if(l.clipping) bits.push('clipped'); if(l.mask) bits.push('MASK'); if(l.placedLayer) bits.push('SMART-OBJ'+(l.placedLayer.filter?` +filter(${l.placedLayer.filter.list.map(x=>x.type+':'+(x.filter?.radius?.value??'')).join(',')})`:'')+' id='+l.placedLayer.id.slice(0,6));
    if(l.text) bits.push(`TEXT "${l.text.text}" font=${l.text.style?.font?.name} size=${l.text.style?.fontSize}`); if(l.adjustment) bits.push('ADJ:'+l.adjustment.type); if(l.vectorFill) bits.push('FILL '+l.vectorFill.type);
    console.log(ind+(l.children?'[G] ':'    ')+l.name+'  '+bits.join(' | '));
    if(l.children) walk(l.children,ind+'    '); } };
  walk(psd.children);
  const lf=psd.linkedFiles||[]; console.log('linked:',lf.map(x=>x.name+' '+(x.data?.length/1024|0)+'KB').join(', '));
}
