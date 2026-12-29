const {GLTFLoader}=pack.io;
const $=id=>document.getElementById(id);
const names={Enter:'进盆',Dig:'刨砂',TurnToPit:'转身对坑',Squat:'蹲下',TurnBack:'转回来',Cover:'埋砂',Sniff:'闻砂',Leave:'离开'};
const loc={'PawTip.L':'左前爪','PawTip.R':'右前爪',Chin:'下巴',ToiletPoint:'臀部',NoseTip:'鼻尖'};
let view,world,camera,controls,model,clips,player,clip,action,time=0,playing=true,all=true,idx=0,bbox,center,radius,spots=[],readId=0,tab=[];
let dirty=true;
const now=()=>performance.now();
function init(){
 view=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power',canvas:$('view')});
 view.setPixelRatio(Math.min(devicePixelRatio,2));
 world=new T.Scene();camera=new T.PerspectiveCamera(32,1,.001,100);
 controls=new OrbitControls(camera,view.domElement);controls.enablePan=false;controls.enableDamping=true;
 controls.maxPolarAngle=Math.PI*.82;controls.dampingFactor=.15;
 const key=new T.DirectionalLight(0xfff6ee,2.05),fill=new T.DirectionalLight(0xfffbf2,1.22);
 key.position.set(4,7,6);fill.position.set(-4,3,-5);
 world.add(new T.HemisphereLight(0xfffaf2,0xffe5d7,1.60),key,fill);
 const c=document.createElement('canvas');c.width=c.height=128;
 const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);
 gr.addColorStop(0,'rgba(105,64,23,.25)');gr.addColorStop(1,'rgba(105,64,23,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);
 const shadow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,map:new T.CanvasTexture(c),depthWrite:false}));
 shadow.name='floor';shadow.rotation.x=-Math.PI/2;world.add(shadow);
 controls.addEventListener('change',()=>{dirty=true});
 controls.addEventListener('start',()=>viewButtons(''));
 new ResizeObserver(resize).observe($('stage'));resize()
}
function resize(){dirty=true;const w=$('stage').clientWidth,h=$('stage').clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();view.setSize(w,h,false);if(model)aim('persp')}
function viewButtons(id){
 for(const key of ['front','side','top','persp'])$(key).classList.toggle('on',key===id)
}
function aim(id){
 if(!model)return;
 dirty=true;viewButtons(id);
 const offset={persp:[1.25,.5,1.28],side:[1,.05,0],front:[0,.04,1],top:[0,1,.0001]}[id];
 const target=center.clone();target.z+=radius*.224;target.y+=radius*.066;
 if(id==='top'||id==='side')target.z-=radius*.11;
 const r=radius*(id==='front'?2.05:Math.max(2.28,2.92/camera.aspect));
 camera.position.copy(target).addScaledVector(new T.Vector3(...offset).normalize(),r);
 controls.target.copy(target);controls.minDistance=radius*.23;controls.maxDistance=radius*7;
 controls.update()
}
function dispose(old){
 old.traverse(o=>{if(!o.isMesh)return;o.geometry.dispose();o.skeleton?.dispose();
 for(const m of [].concat(o.material)){for(const t of Object.values(m))if(t?.isTexture){t.dispose();t.image?.close?.()}m.dispose()}});
}
async function load(buf,filename,request,initial=false){
 try{
  $('bad').textContent='';
  if(new DataView(buf).getUint32(0,true)!==0x46546c67)throw Error('请选择 GLB 文件');
  const mgr=new T.LoadingManager();mgr.setURLModifier(t=>{if(!/^(blob:|data:)/.test(t))throw Error('请把贴图一起打包到 GLB');return t});
  const gltf=await new GLTFLoader(mgr).parseAsync(buf,'');
  if(request!==readId){dispose(gltf.scene);return}
  const next=gltf.scene;
  next.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(next,true);
  if(bounds.isEmpty())throw Error('默认场景中没有可显示的网格');
  // Restore originals before freeing the old model. The trial texture has a
  // separate lifetime and is never baked into the user's model.
  if(model){resetMaps();player.stopAllAction();world.remove(model);dispose(model)}
  model=next;world.add(model);bbox=bounds;
  center=bbox.getCenter(new T.Vector3());radius=bbox.getSize(new T.Vector3()).length()*.55;
  camera.near=radius*.003;camera.far=radius*32;camera.updateProjectionMatrix();
  const shadow=world.getObjectByName('floor');
  shadow.position.set(center.x,bbox.min.y-.0001,center.z+radius*.27);
  shadow.scale.set(radius*1.3,radius*1.75,1);
  const order=Object.keys(names),rank=c=>order.includes(c.name)?order.indexOf(c.name):99;
  clips=gltf.animations.slice().sort((a,b)=>rank(a)-rank(b));
  let faces=0,bones=0,draws=0;spots=[];$('tags').replaceChildren();
  model.traverse(n=>{
   if(n.isMesh){faces+=(n.geometry.index?.count||n.geometry.attributes.position.count)/3;draws++;n.frustumCulled=false}
   if(n.isMesh&&n.geometry.attributes.uv){
    for(const mat of [].concat(n.material))if(mat.map)originals.set(mat,mat.map)
   }
   if(n.isBone)bones++;
   const nm=(n.userData.name||n.name).replace(/\.\d+$/,'');
   if(Object.hasOwn(loc,nm)){const el=document.createElement('span');el.textContent=loc[nm];$('tags').append(el);spots.push([n,el])}
  });
  $('marks').disabled=!spots.length;
  $('filename').textContent=filename;
  $('facts').textContent=[faces.toLocaleString()+' 个三角面',draws+' 个网格',bones+' 根骨骼',clips.length+' 段动作',spots.length+' 个定位点'].join('　·　');
  player=new T.AnimationMixer(model);action=null;clip=null;
  const nav=document.querySelector('nav');nav.replaceChildren();tab=[];
  if(clips.length){
   const button=(s,fn)=>{const btn=document.createElement('button');btn.textContent=s;btn.onclick=fn;nav.appendChild(btn);tab.push(btn)};
   button('顺序播放',()=>select(0,true));
   clips.forEach((c,i)=>button(names[c.name]||c.name,()=>select(i,false)));
   select(0,true)
  }else{$('title').textContent='静态模型';pause(true);$('time').textContent='0.00 / 0.00 s';$('bar').value=0}
  for(const id of ['play','speed','bar'])$(id).disabled=!clips.length;
  wire(false);markers(false);aim('persp');
  const first=entries.find(e=>e.kind==='calico');
  await applySkin(initial&&first?first:entries[0]);
 }catch(e){if(request===readId)$('bad').textContent='读取失败　'+e.message.slice(0,100)}
}
function pause(stop){playing=!stop;$('play').textContent=playing?'暂停':'播放'}
function select(i,sequence){
 if(!clips.length)return;
 all=sequence;idx=i;clip=clips[idx];time=0;player.stopAllAction();
 action=player.clipAction(clip);action.reset().setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();
 $('bar').max=clip.duration;$('title').textContent=names[clip.name]?names[clip.name]+' · '+clip.name:clip.name;
 tab.forEach((el,j)=>el.classList.toggle('on',j===(all?0:i+1)));pause(false)
}
function markers(show){dirty=true;$('tags').hidden=!show;$('marks').classList.toggle('on',show)}
function wire(show){dirty=true;model?.traverse(n=>{if(n.isMesh)for(const m of [].concat(n.material))m.wireframe=show});$('wire').classList.toggle('on',show)}
function frame(){
 const t=now(),dt=Math.min(.10,(t-last)*.001);
 const running=playing&&!!clip;
 if(running&&t-last<1000/40){requestAnimationFrame(frame);return}
 last=t;controls.update();
 if(!running&&!dirty){requestAnimationFrame(frame);return}
 dirty=false;
 if(clip){
  if(playing)time+=dt*Number($('speed').value);
  if(playing&&time>clip.duration){const remain=time-clip.duration;if(all)select((idx+1)%clips.length,true);time=remain}
  action.time=Math.min(time,clip.duration);action.paused=false;player.update(0);
  $('bar').value=time;$('time').textContent=time.toFixed(2)+' / '+clip.duration.toFixed(2)+' s'
 }
 view.render(world,camera);
 if(!$('tags').hidden)for(const [n,tag] of spots){
  const p=n.getWorldPosition(new T.Vector3()).project(camera);tag.style.left=(p.x+1)*50+'%';tag.style.top=(1-p.y)*50+'%'
 }
 requestAnimationFrame(frame)
}
let last=now();

// Only swap base colour maps. The rig, timeline, camera and PBR properties
// stay live. Keep one GPU texture for the current trial, even for many files.
const originals=new Map(),entries=[];
let trial=null,skinId=0;
function resetMaps(){
 ++skinId;
 for(const [material,original] of originals)material.map=original;
 originals.clear();
 trial?.dispose();trial=null;
}
function addEntry(kind,name,url,caption){
 const btn=document.createElement('button');
 btn.className='skin';btn.type='button';btn.setAttribute('aria-pressed','false');
 const swatch=document.createElement(kind==='custom'?'img':'i');
 swatch.className='coat '+kind;
 if(kind==='custom'){swatch.alt='';swatch.src=url}
 if(kind==='coat'){
  const colors={
   橘白:['#f19a39','#fff9ee'],狸花:['#5c4331','#b58f6d'],奶牛:['#fffaf0','#292327'],
   黑白燕尾服:['#292327','#fffbf6'],玳瑁:['#322826','#a95a28','#4c3226'],淡三花:['#b6bac0','#e7b990','#fff8e9'],
   蓝白:['#8c929e','#fffdf1'],海豹重点色:['#47312d','#e8d2b7'],金渐层:['#bb7130','#f4be68','#fff1d9'],
   银渐层:['#7c7d80','#d1d1d1','#fffdf8'],银虎斑:['#595956','#c2beb9','#f2efe9'],金色豹纹:['#5c3821','#d29348','#30231d']
  }[name];
  if(colors)swatch.style.background='linear-gradient(125deg,'+colors.map((c,i)=>c+' '+i*100/colors.length+'% '+(i+1)*100/colors.length+'%').join(',')+')'
 }
 const text=document.createElement('span'),desc=document.createElement('small');
 text.textContent=name;desc.textContent=caption;text.append(desc);
 btn.append(swatch,text);btn.title=caption;
 const item={kind,name,url,btn,desc,swatch};
 $('skins').append(btn);
 entries.push(item);
 btn.onclick=()=>applySkin(item);
 return item
}
async function applySkin(entry){
 if(!model)return;
 const id=++skinId;
 $('bad').textContent='';
 if(!originals.size){$('skinInfo').textContent='当前模型没有可替换的 UV 贴图';return}
 let map=null;
 try{
  if(entry.url){
   map=await new T.TextureLoader().loadAsync(entry.url);
   if(id!==skinId){map.dispose();return}
   map.flipY=false;map.colorSpace=T.SRGBColorSpace;
   if(Math.max(map.image.width,map.image.height)>view.capabilities.maxTextureSize)
    throw Error('图片超过设备纹理尺寸')
  }
  for(const [mat,base] of originals)mat.map=map||base;
  trial?.dispose();trial=map;dirty=true;
  const {width,height}=(map||originals.values().next().value).image;
  for(const item of entries)item.btn.setAttribute('aria-pressed',String(item===entry));
  const dimensions=width+' × '+height;
  $('skinInfo').textContent=dimensions+(width!==height?' · 请检查 UV 比例':' · '+(entry.kind==='custom'?'本地试穿':'当前贴图'));
  const list=$('skins'),box=list.getBoundingClientRect(),row=entry.btn.getBoundingClientRect();
  if(row.top<box.top||row.bottom>box.bottom)list.scrollTop+=row.top-box.top;
  if(row.left<box.left||row.right>box.right)list.scrollLeft+=row.left-box.left;
 }catch(err){
  map?.dispose();
  if(id===skinId)$('bad').textContent=err.message||'无法解码这张贴图，已保留原外观'
 }
}
function addImage(file){
 const url=URL.createObjectURL(file);
 // Re-exporting the same filename should replace the previous trial.
 const found=entries.find(o=>o.kind==='custom'&&o.filename===file.name);
 if(found){
  URL.revokeObjectURL(found.url);found.url=url;found.swatch.src=url;
  return found
 }
 const item=addEntry('custom',file.name.replace(/\.[^.]+$/,''),url,file.name);
 item.filename=file.name;
 return item
}
async function openFiles(files){
 const glb=files.find(f=>/\.glb$/i.test(f.name));
 const images=files.filter(f=>/^image\/(png|jpeg|webp)$/i.test(f.type)||/\.(png|jpe?g|webp)$/i.test(f.name));
 if(!glb&&!images.length){
  $('bad').textContent='请选择 PNG、JPG、WebP 贴图或 GLB 模型';return
 }
 if(glb){
  const request=++readId;
  try{
   const buf=await glb.arrayBuffer();
   if(request!==readId)return;
   await load(buf,glb.name,request);
   if(request!==readId||$('bad').textContent)return;
  }catch(err){$('bad').textContent='无法读取模型';return}
 }
 if(images.length){
  const added=images.map(addImage);
  await applySkin(added[0])
 }
}
function seek(t){if(!clip)return;dirty=true;pause(true);time=Math.max(0,Math.min(clip.duration,t))}
for(const v of ['front','side','top','persp'])$(v).onclick=()=>aim(v);
$('marks').onclick=()=>markers($('tags').hidden);
$('wire').onclick=()=>wire(!$('wire').classList.contains('on'));
$('bar').oninput=()=>seek(Number($('bar').value));$('play').onclick=()=>pause(playing);
for(const id of ['file','texture'])$(id).onchange=e=>{
 const files=Array.from(e.target.files);e.target.value='';
 if(files.length)openFiles(files)
};
$('restore').onclick=()=>applySkin(entries[0]);
$('drop').onclick=()=>$('texture').click();
document.addEventListener('keydown',e=>{
 if(e.target.tagName==='SELECT'||!clip)return;
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();pause(playing)}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();seek(time+(e.key==='ArrowLeft'?-1:1)/30)}
});
window.addEventListener('paste',e=>{
 const files=Array.from(e.clipboardData?.files||[]);
 if(files.length){e.preventDefault();openFiles(files)}
});
window.ondragover=e=>{e.preventDefault();document.body.classList.add('over')};
window.ondragleave=e=>{if(!e.relatedTarget)document.body.classList.remove('over')};
window.ondrop=e=>{
 e.preventDefault();document.body.classList.remove('over');
 openFiles(Array.from(e.dataTransfer.files))
};
try{
 init();frame();
 addEntry('original',pack.names[0],null,'GLB 内嵌贴图');
 for(const [name,url] of Object.entries(pack.skins)){
  addEntry(name===pack.names[1]?'calico':'coat',name,url,name+'.png')
 }
 const src=Uint8Array.from(atob(pack.data),c=>c.charCodeAt(0));
 load(src.buffer,'Cat2.glb',++readId,true);
}catch(e){$('bad').textContent='无法启动 3D 预览，请检查浏览器的 WebGL 支持。'}
