// Cat2 is a self-contained Blender GLB. Keep only the active skinned scene.
// Remap references in memory, never save back over the artist's source.
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
function catAsset(){
  const {embedBase,basePath}=require('./sync-cat-base.cjs');
  const model=fs.readFileSync(path.join(root,'Model/Cat2.glb'));
  const src=fs.existsSync(basePath)?embedBase(model,fs.readFileSync(basePath)):model;
  const end=20+src.readUInt32LE(12);
  const d=JSON.parse(src.toString('utf8',20,end));
  const scene=d.scenes[d.scene];
  if(d.buffers.length!==1||d.buffers[0].uri||!scene||!d.skins?.length)
    throw Error('Expected a self-contained Cat2 GLB with a default rigged scene');
  const out={asset:d.asset,extensionsUsed:d.extensionsUsed,scene:0,scenes:[scene],samplers:d.samplers,animations:d.animations};
  const chunks=[];
  let offset=0;
  function collect(key,visit){
    const ids=new Map(),list=out[key]=[];
    return i=>{
      if(i==null)return i;
      if(!ids.has(i)){
        const item=d[key][i];
        ids.set(i,list.length);list.push(item);
        visit(item);
      }
      return ids.get(i);
    }
  }
  const view=collect('bufferViews',v=>{
    const start=end+8+(v.byteOffset||0);
    const bytes=Buffer.alloc((v.byteLength+3)&~3);
    src.copy(bytes,0,start,start+v.byteLength);
    chunks.push(bytes);v.byteOffset=offset;offset+=bytes.length;
  });
  const accessor=collect('accessors',a=>{
    if(a.sparse)throw Error('Unsupported sparse Cat2 accessor');
    a.bufferView=view(a.bufferView)
  });
  const image=collect('images',v=>{
    if(v.uri||v.bufferView==null)throw Error('Embed cat textures before export');
    v.bufferView=view(v.bufferView)
  });
  const texture=collect('textures',v=>{v.source=image(v.source)});
  const material=collect('materials',v=>{
    const tex=v.pbrMetallicRoughness.baseColorTexture;
    tex.index=texture(tex.index)
  });
  const mesh=collect('meshes',m=>{
    for(const p of m.primitives){
      for(const k in p.attributes)p.attributes[k]=accessor(p.attributes[k]);
      p.indices=accessor(p.indices);p.material=material(p.material);
    }
  });
  const skin=collect('skins',k=>{
    k.inverseBindMatrices=accessor(k.inverseBindMatrices);
    k.joints=k.joints.map(node);k.skeleton=node(k.skeleton);
  });
  const node=collect('nodes',n=>{
    n.children=n.children?.map(node);n.mesh=mesh(n.mesh);n.skin=skin(n.skin)
  });
  scene.nodes=scene.nodes.map(node);
  for(const a of out.animations){
    for(const c of a.channels)c.target.node=node(c.target.node);
    for(const s of a.samplers){s.input=accessor(s.input);s.output=accessor(s.output)}
  }
  for(const clip of ['Enter','Dig','TurnToPit','Squat','TurnBack','Cover','Sniff','Leave']){
    if(!out.animations.some(a=>a.name===clip))throw Error('Missing cat clip '+clip)
  }
  if(out.skins.length!==1||out.images.length!==1)throw Error('Check Cat2 active rig and color map');
  out.buffers=[{byteLength:offset}];
  const raw=Buffer.from(JSON.stringify(out));
  const json=Buffer.alloc((raw.length+3)&~3,32);raw.copy(json);
  const header=Buffer.from(src.subarray(0,20)),bin=Buffer.from(src.subarray(end,end+8));
  header.writeUInt32LE(28+json.length+offset,8);header.writeUInt32LE(json.length,12);
  bin.writeUInt32LE(offset,0);
  return Buffer.concat([header,json,bin,...chunks]);
}
// Slot order is part of the save format. Only the filename supplies the initial name.
const catFiles=require('../Model/Skins/cats.json');
const catTypes=catFiles.map(file=>{
  if(path.basename(file)!==file||!/^.+\.png$/i.test(file))throw Error('Expected a local skin PNG filename');
  return path.parse(file).name;
});
function cachePath(source){
  const hash=require('node:crypto').createHash('sha256').update(source).digest('hex');
  return path.join(root,'src/skins',hash.slice(0,20)+'.webp');
}
function catBundle(){
  const io=fs.readFileSync(path.join(root,'src/vendor/three-cat-0.160.1.min.js'),'utf8').trim();
  const original=Object.create(null),mobile=Object.create(null);
  catFiles.forEach((filename,i)=>{
    if(i===0)return; // The first coat is already embedded in catAsset().
    const file=path.join(root,'Model/Skins',filename);
    if(!fs.existsSync(file)){
      if(i>1)throw Error('Missing registered cat texture '+filename);
      return
    }
    const source=fs.readFileSync(file),cache=cachePath(source);
    original[catTypes[i]]='data:image/png;base64,'+source.toString('base64');
    mobile[catTypes[i]]=fs.existsSync(cache)?'data:image/webp;base64,'+fs.readFileSync(cache).toString('base64'):original[catTypes[i]];
  });
  const data=catAsset().toString('base64');
  const make=skins=>"window.LitterCat={names:"+JSON.stringify(catTypes)+",io:("+io+")(window.THREE),skins:"+JSON.stringify(skins)+",data:'"+data+"'};\n";
  // Stream the rig, ginger and calico before the less common coats. The
  // separate JS distribution still works with the same six deployed files.
  const first={},rest={};
  for(const [name,url] of Object.entries(mobile))(name===catTypes[1]?first:rest)[name]=url;
  const rig="if(window.THREE && document.getElementById('game').dataset.renderer!=='2d' && !/[?&]lite=1(?:&|$)/.test(location.search)){\n"+
    make(first)+"window.LitterCat.pendingCoats=true;document.dispatchEvent(new Event('littercatready'));\n}\n";
  const coats="if(window.LitterCat){Object.assign(window.LitterCat.skins,"+JSON.stringify(rest)+");window.LitterCat.pendingCoats=false;document.dispatchEvent(new Event('littercoatsready'));}\n";
  return {parts:[rig,coats],payload:make(original)};
}
module.exports={catAsset,catBundle,catTypes,cachePath};
