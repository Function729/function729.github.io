// The non-default Ginger scene uses an incompatible atlas. Only update the
// shared base color of the Skin UV scene. Keep GLB buffer references stable.
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const baseFile=require('../Model/Skins/cats.json')[0];
if(path.basename(baseFile)!==baseFile||!/^.+\.png$/i.test(baseFile))throw Error('Invalid base coat filename');
const basePath=path.join(root,'Model/Skins',baseFile);
const align=n=>Math.ceil(n/4)*4;
function embedBase(src,png){
  if(!png.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')))throw Error('Expected base coat PNG');
  const end=20+src.readUInt32LE(12);
  const d=JSON.parse(src.toString('utf8',20,end));
  const image=d.images.find(i=>i.name==='Cat_Skin_BaseColor');
  if(src.toString('ascii',0,4)!=='glTF'||src.readUInt32LE(4)!==2||
    d.buffers.length!==1||d.buffers[0].uri||image?.mimeType!=='image/png'||image.bufferView==null||
    src.readUInt32LE(end)+end+8!==src.length)throw Error('Expected self-contained Cat2 GLB and Cat_Skin_BaseColor PNG');
  const view=d.bufferViews[image.bufferView],start=view.byteOffset||0;
  const bin=src.subarray(end+8);
  if(bin.subarray(start,start+view.byteLength).equals(png))return src;
  const after=start+align(view.byteLength);
  const padded=Buffer.alloc(align(png.length));png.copy(padded);
  const delta=padded.length-align(view.byteLength);
  for(const other of d.bufferViews){
    if(other===view)continue;
    const pos=other.byteOffset||0;
    if(pos>=after)other.byteOffset=pos+delta;
    else if(pos+other.byteLength>start)throw Error('Overlapping Cat2 buffer views');
  }
  view.byteLength=png.length;
  d.buffers[0].byteLength+=delta;
  const raw=Buffer.from(JSON.stringify(d)),json=Buffer.alloc(align(raw.length),32);raw.copy(json);
  const header=Buffer.from(src.subarray(0,20)),chunk=Buffer.from(src.subarray(end,end+8));
  header.writeUInt32LE(28+json.length+bin.length+delta,8);header.writeUInt32LE(json.length,12);
  chunk.writeUInt32LE(bin.length+delta,0);
  return Buffer.concat([header,json,chunk,bin.subarray(0,start),padded,bin.subarray(after)]);
}
// Only the explicit sync command updates the source GLB and drawing template.
if(require.main===module){
  const file=path.join(root,'Model/Cat2.glb'),src=fs.readFileSync(file);
  const png=fs.readFileSync(basePath),updated=embedBase(src,png);
  if(updated!==src){
    const id=require('node:crypto').createHash('sha256').update(src).digest('hex').slice(0,12);
    const backup=path.join(root,'archives','Cat2-'+id+'.glb');
    fs.mkdirSync(path.dirname(backup),{recursive:true});
    if(!fs.existsSync(backup))fs.copyFileSync(file,backup,fs.constants.COPYFILE_EXCL);
    if(!fs.readFileSync(backup).equals(src))throw Error('Cat2 backup mismatch');
    fs.writeFileSync(file,updated);
    console.log('Saved previous model',backup);
  }
  fs.writeFileSync(path.join(root,'Model/Skins/Template/Cat_Skin_BaseColor.png'),png);
  console.log('Cat2 base coat',baseFile,png.length);
}
module.exports={embedBase,basePath};
