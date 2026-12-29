// Render the playfield in 3D, then composite the UI at the native text resolution.
let studio=null,stageError='';
function makeStudio(){
  const T=window.THREE;
  const surface=document.createElement('canvas');
  const options={alpha:true,antialias:true,depth:true,preserveDrawingBuffer:true,powerPreference:'low-power'};
  const gl=surface.getContext('webgl2',options)||surface.getContext('webgl',options);
  if(!gl||!T||(!gl.drawArraysInstanced&&!gl.getExtension('ANGLE_instanced_arrays')))return null;
  const renderer=new T.WebGLRenderer(Object.assign({canvas:surface,context:gl},options));
  renderer.outputColorSpace=T.SRGBColorSpace;
  const camera=new T.PerspectiveCamera(32,1,.2,88);
  const scene=new T.Scene(),tools=workshop(T);
  const {v,group,scoop,marker,treasure}=tools;
  const env=furnish(T,scene,tools);
  const grip=group(scene),toolshed=[scoop(grip,false),scoop(grip,true)];
  const sand=litterField(T,scene,tools,grip),ring=marker(scene);
  const cats=[];
  function kitty(i){
    const k=i===0?0:1;
    return cats[k]||(cats[k]=makeCat(T,scene,tools,k))
  }
  const objects=Array.from({length:3},()=>[0,1,2,3].map(k=>treasure(grip,k)));
  const falling=Array.from({length:3},()=>[0,1,2,3].map(k=>treasure(scene,k)));
  const xOf=a=>(a.x-.5)*7.66,zOf=a=>(a.y-.5)*7.174;
  const ray=new T.Raycaster(),plane=new T.Plane(v(0,1,0),0);
  let scale=40,offset=14,lastSize='',lastTime=0,lastKey='',active,quality=1,slow=0;
  let spill=[],lastPose,armAmount=0,digFrom=0,following=false;
  const pourGuide3D=pourGuide(T,objects[0]);
  let startRoll=0;
  const pressure=()=>game.mode==='aim'&&motion.dipStart?clamp(motion.digAngle*180/(pi*motion.dip),0,1):0;
  const toPoint=q=>{
    ray.setFromCamera(new T.Vector2(q.x*2/W-1,1-q.y*2/H),camera);
    const hit=ray.ray.intersectPlane(plane,v());
    if(!hit)return null;
    return {x:hit.x/7.66+.5,y:hit.z/7.174+.5,inside:Math.abs(hit.x)<4.47&&Math.abs(hit.z)<4.22}
  };
  function visitTarget(m){
    return m.p.pile.find(a=>a.id===m.visitor.id)||{x:.42,y:.42}
  }
  function frameCamera(m){
    const {bedY,roomScale}=honeyLayout();
    const turn=m.turn;
    // Lower the eye line just for the visit so the paws and pit remain visible.
    const focus=m.visiting?ease(m.age/1.22)*ease((catSeconds-m.age)/1.22):0;
    const spot=focus?visitTarget(m):m;
    const track=focus?m.visitPose.look*(xOf(spot)>0?-1:1)*.68:0;
    const lookX=(xOf(spot)*.62+track)*focus,lookZ=zOf(spot)*.61*focus;
    const swivel=.24*focus*clamp(xOf(spot)/1.5,-1,1);
    scale=roomScale*(1+.15*focus);
    offset=Math.max(14,W*.5/scale+7.1);
    env.bin.position.x=offset;
    env.bin.visible=turn>.001;
    env.basin.visible=sand.bed.visible=turn<.999;
    const distance=31-1.5*turn-Math.sin(pi*turn)*1.65;
    const tilt=.448+.217*turn+.10*Math.sin(pi*turn)+.443*focus;
    const aimX=offset*turn+lookX,aimY=1.41*turn+.96*focus;
    camera.aspect=W/H;
    camera.fov=2*Math.atan(H/(scale*distance*2))*180/pi;
    const horizontal=Math.sin(tilt)*distance;
    camera.position.set(aimX+Math.sin(pi*turn)*2.5+horizontal*Math.sin(swivel),aimY+Math.cos(tilt)*distance,lookZ+horizontal*Math.cos(swivel));
    camera.lookAt(aimX,aimY,lookZ);camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9]=2*bedY/H-1;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
  }
  function dispatch(name,data){
    if(name==='pour')startRoll=game.tilt;
    if(name==='scoop')digFrom=armAmount;
    if(name==='sand')sand.spray(Math.round(14+data.off*203),data.dir,data.crystal);
    if(name==='drop'){
      const start=v(0,.56,0);grip.localToWorld(start);
      spill.push({a:data,start,t:0});
    }
    if(name==='contact')sand.spray(26,0,game.p.gear[0],v(xOf(game),.25,zOf(game)));
    if(name==='phase'&&data==='sift')sand.spray(13,0,game.p.gear[0]);
    lastKey=''
  }
  function step(dt){
    armAmount=mix(armAmount,pressure(),Math.min(1,dt*14));
    for(let j=spill.length-1;j>=0;j--){
      const d=spill[j];d.t+=dt;
      if(d.t>.44){
        sand.spray(23,1,game.p.gear[0],v(xOf(d.a),.22,zOf(d.a)));
        spill.splice(j,1)
      }
    }
    sand.step(dt)
  }
  function showBed(m){
    let n=0;
    const blue=m.p.gear[0];
    sand.fill(blue);
    env.bed.material.color.set(blue?0x95c5dc:0xd3a066);
    env.glaze.color.set(m.p.gear[2]?0xffadd0:0xb5d694);
    for(const a of m.p.pile){
      const carried=m.hand.some(s=>s.a.id===a.id);
      if(a.id===m.concealed||spill.some(s=>s.a.id===a.id))continue;
      const k=carried?(m.mode==='dig'?1-ease((m.digProgress-.30)/.32):0):1;
      const gain=m.visiting&&a.id===m.visitor.id?ease(m.visitPose.cover/4):1;
      if(k*gain>.01)sand.mound(n++,blue,a,xOf(a),zOf(a)/1.066,k*gain)
    }
    while(n<sand.humps.length)sand.humps[n++].obj.visible=false;
    const replacing=swap>0;
    sand.bed.scale.z=1.066;
    sand.bed.position.y=replacing?-.24*ease(swap/.73):0;
    sand.bed.rotation.x=replacing?Math.sin(swap*2.8)*.065:0;
    ring.visible=m.mode==='aim'&&!replacing;
    if(ring.visible){
      const near=m.near(m.p.gear[1]?.222:.154).length>0;
      ring.position.set(xOf(m),near?.45:.25,zOf(m));
      ring.scale.setScalar((m.p.gear[1]?1.21:1.015)*(1+.023*Math.sin(clock*4)));
    }
  }
  let lastRake=-1,imported=null;
  let unavailable=false;
  function waitingForCat(kind){
    return imported?!imported.ready(kind):!unavailable
  }
  function failedVisitor(){
    if(!imported){unavailable=true;canvas.dataset.catModel='fallback'}
  }
  async function installVisitor(){
    try{
      imported=await importVisitor(T,window.LitterCat);
      imported.live.root.visible=false;scene.add(imported.live.root);
      for(const key of icons.keys())if(key.startsWith('cat-'))icons.delete(key);
      webTimings.cat=performance.now();
      canvas.dataset.catModel='Cat2';lastKey=''
    }catch(err){failedVisitor();console.warn('Cat2 unavailable',err)}
  }
  function showVisitor(m){
    grip.visible=!m.visiting;
    for(const c of cats)if(c)c.root.visible=false;
    if(imported)imported.live.root.visible=false;
    sand.pit.set(0,0,0);env.bed.position.y=-.27;
    if(!m.visiting){
      lastRake=-1;
      if(canvas.dataset.catClip){delete canvas.dataset.catClip;delete canvas.dataset.catSkin}
      return
    }
    const visit=m.visitor;
    if(waitingForCat(visit.kind))return;
    const rig=imported&&imported.live.wear(visit.kind)?imported.live:null;
    const cat=rig||kitty(visit.kind),obj=cat.root;
    const pile=visitTarget(m);
    const px=xOf(pile),pz=zOf(pile),t=m.age;
    const side=px>0?-1:1;
    const h=m.visitPose;
    const approach=1-ease(t/1.07),leave=ease((t-12.58)/1.22);
    const leap=Math.sin(pi*(approach+leave));
    // Work from the inner side of the target. Pivot the pelvis over the same
    // hole, then walk around its edge to bring the nose back over the mound.
    const start=Math.atan2(-side*Math.max(1.55,Math.abs(px)),pz*(pz<0?.44:.93));
    // Stop alongside the pile so the muzzle is visible from the play camera.
    const orbit=-side*.12*ease((t-7.64)/1.46);
    const profile=1.12+.47*ease((-pz-1.05)/1.65);
    const facing=mix(start+orbit,-side*profile,h.look);
    const dx=Math.sin(facing),dz=Math.cos(facing);
    // Cat2 front paw, toilet and lowered nose markers sit about 0.13,
    // -0.18 and 0.225 metres from the rig centre along local Z.
    const reach=rig?1.26+.33*h.pivot+.30*h.stride+.94*h.look:
      2.22-1.22*h.pivot+.28*h.stride+.22*h.sniff;
    const arc=.57*side*h.stride;
    const x=px-dx*reach+dz*arc,z=pz-dz*reach-dx*arc;
    const departure=-side*1.65*ease((t-12.23)/.78);
    const angle=facing+side*pi*h.pivot+departure;
    obj.visible=true;
    obj.rotation.y=angle;
    obj.position.set(x-8*dx*approach+Math.sin(angle)*8.6*leave,
      .028+1.58*leap,z-8*dz*approach+Math.cos(angle)*8.6*leave);
    const size=1-ease((approach+leave-.82)/.18);
    obj.visible=size>.001;
    obj.scale.setScalar((rig?9:.84)*Math.max(.001,size));
    const working=ease((t-.88)/.32)*(1-ease((t-3.01)/.32))+ease((t-8.69)/.32)*(1-ease((t-10.66)/.32));
    const glance=Math.sin(pi*ease((t-10.62)/.78));
    const walk=Math.max(leap,h.stride,Math.sin(pi*h.look)*.73);
    if(rig){
      const clip=rig.sample(t);
      if(canvas.dataset.catSkin!==catTypes[visit.kind])canvas.dataset.catSkin=catTypes[visit.kind];
      if(canvas.dataset.catClip!==clip)canvas.dataset.catClip=clip
    }else cat.pose(t,side,walk,h.down,h.scratch,h.paw,h.sniff,working,glance);
    sand.aim.set(obj.position.x,-1,obj.position.z);
    sand.pit.set(px,h.pit,pz);env.bed.position.y-=.43*h.pit;
    if(visit.id&&t>6.72&&h.cover<3.75){
      const find=falling[0][pile.k%2];
      find.visible=true;find.rotation.set(0,.32,0);
      find.position.set(px,-.22+.13*h.cover/4,pz);
      find.scale.setScalar(.81*ease((t-6.72)/.35)*(1-ease(h.cover/3.75)))
    }
    const action=h.dig+h.cover;
    if(h.scratch>.63&&Math.floor(action)!==lastRake){
      lastRake=Math.floor(action);
      const sign=h.cover>0?1:-1,sideStep=(h.paw?1:-1)*.3;
      const origin=v(px+dz*sideStep-dx*(sign>0?.73:.08),.15,pz-dx*sideStep-dz*(sign>0?.73:.08));
      const paw=rig&&rig.markers[h.paw?'PawTip.R':'PawTip.L'];
      if(paw){paw.getWorldPosition(origin);origin.y=.15}
      sand.spray(25,0,m.p.gear[0],origin,v(dx*sign*3.05,0,dz*sign*3.05))
    }
  }
  function showTool(m){
    const t=m.age,dig=m.mode==='dig',aiming=m.mode==='aim',back=m.mode==='back',tip=m.mode==='tip',pour=m.mode==='pour';
    const wide=m.p.gear[1];
    toolshed[0].visible=!wide;toolshed[1].visible=!!wide;
    // The blade travels into the selected pile, then arcs back up to the camera.
    const a=xOf(m),b=zOf(m);
    const direction=a>1.46?-1:1;
    const overX=a+2.80*direction,overZ=b+(b>1.5?.31:.947);
    const progress=m.digProgress;
    const press=dig?mix(.69*digFrom,1,ease(progress/.335)):armAmount*.69;
    const bite=dig?ease((progress-.32)/.29):0;
    const pitch=.026-1.075*press*(1-bite);
    const up=aiming?0:dig?ease((progress-.48)/.52):back?1-ease(t/.55):1;
    const turn=m.turn,shake=tip||pour||back?0:m.wobble;
    const tipAngle=tip?m.tilt:pour?mix(startRoll,pi*.5*m.side,ease(t/.33)):back?m.side*pi*.5*up:0;
    const lean=ease(Math.abs(tipAngle)/(pi*.5));
    const clear=lean?pourGuide3D.clearance(m):0;
    const shakeX=shake*.59;
    let targetX=overX,targetZ=overZ;
    if(!lastPose){lastPose={x:targetX,z:targetZ}}
    following=false;
    if(aiming||dig){
      following=Math.hypot(targetX-lastPose.x,targetZ-lastPose.z)>.04;
      lastPose.x=mix(lastPose.x,targetX,.42);lastPose.z=mix(lastPose.z,targetZ,.42);
      targetX=lastPose.x;targetZ=lastPose.z;
    }
    // Rotate about the cutting lip as it contacts the selected point.
    // The handle rises and stays above the litter while the blade levels out.
    const tiltReach=1.18*Math.cos(pitch)*(1-bite);
    const plunge=ease((progress-.135)/.24);
    const hover=1.12+.032*Math.sin(3*clock);
    const height=dig?mix(hover,.06,plunge):mix(hover,.32,press);
    let x=mix(mix(targetX,a+direction*(.47*tiltReach-.13*bite),press),shakeX-.14*turn,up);
    let z=mix(mix(targetZ,b+.88*tiltReach-.17*bite,press),.09+.11*turn,up);
    let y=mix(height-1.16*Math.sin(pitch)*press+.23*Math.sin(pi*up),3.39+.34*turn+.08*Math.abs(shake),up);
    if(swap){const k=ease(Math.min(1.12-swap,swap)*6);x+=5*k;z+=2*k}
    // Centre the handle during the pan, then swing it out of the landing lane.
    const yaw=mix(.487*direction,.14*(1-turn),up)+shake*.065-
      Math.sign(tipAngle)*(m.hand.length>1?.38:.24)*lean;
    grip.scale.setScalar(1+up*.20+.095*wide);
    // Move opposite the downhill side, in the blade's own yaw plane. At
    // full tilt the release lane runs through the centre of the opening.
    const shift=Math.sign(tipAngle)*lean*clear*grip.scale.x;
    x+=.14*lean-shift*Math.cos(yaw);
    z+=-.20*lean+shift*Math.sin(yaw);
    grip.position.set(x+turn*offset,y+.18*lean,z);
    grip.rotation.set(mix(pitch,.082,up)*(1-lean),yaw,-tipAngle+shake*.135,'YXZ');
    grip.updateMatrixWorld(true);sand.aim.copy(grip.position);
    const carried=!aiming&&!back&&!m.released&&(!dig||progress>.43);
    const heap=carried?m.dust*(dig?ease((progress-.43)/.245):1):0;
    sand.fillScoop(heap,m.p.gear[0],shake);
    for(const row of objects)for(const o of row)o.visible=false;
    for(const row of falling)for(const o of row)o.visible=false;
    if(carried)for(const slot of m.hand){
      const idx=slot.slot;
      const px=m.startN>1?[-.57,.57,0][idx]:0,pz=m.startN>2?(idx===2?.46:-.45):0;
      const reveal=ease((slot.threshold+.38-m.dust)/.38);
      const size=pourGuide3D.sizeOf(m,slot)*reveal;
      if(size<.01)continue;
      const obj=objects[idx][slot.a.k];
      obj.visible=true;
      obj.position.set(px+m.roll*shake*.39,.053-(1-reveal)*.26,pz);
      obj.scale.setScalar(size);
      obj.rotation.set(0,-yaw,-shake*.15);
      if(pour)pourGuide3D.release(m,slot,grip,obj,falling[idx][slot.a.k],clear)
    }
    spill.slice(0,3).forEach((s,i)=>{
      const obj=falling[i][s.a.k],v=clamp(s.t/.44,0,1);
      obj.visible=true;
      obj.position.set(mix(s.start.x,xOf(s.a),v),mix(s.start.y,.03,v)+4.8*v*(1-v),mix(s.start.z,zOf(s.a),v));
      obj.rotation.set(v*3,.28,v*5);obj.scale.setScalar(1-v*.54);
    });
  }
  function draw(m){
    const time=performance.now();
    const moving=m.mode!=='aim'||swap>0||sand.flying.length||spill.length||Math.abs(armAmount-pressure())>.01||following;
    const pixels=Math.min(density*U,Math.sqrt(1350000/(W*H)))*quality;
    const w=Math.round(W*pixels),h=Math.round(H*pixels);
    if(w+'x'+h!==lastSize){renderer.setSize(w,h,false);lastSize=w+'x'+h;lastKey=''}
    if(active!==m){
      active=m;lastKey='';spill=[];sand.flying.length=0;lastPose=null;armAmount=0;sand.step(0)
    }
    const key=m.mode+'|'+m.x+'|'+m.y+'|'+m.p.gear.join('')+'|'+m.p.seq+'|'+m.p.clean+'|'+Math.round(armAmount*10)+'|'+m.p.pile.length;
    if(key!==lastKey||!panel&&time-lastTime>(moving?11:73)){
      if(lastTime&&moving&&time-lastTime>73&&time-lastTime<170)slow++;else slow=Math.max(0,slow-1);
      if(slow>19&&quality>.7){quality=Math.max(.7,quality*.82);slow=0}
      frameCamera(m);showBed(m);showTool(m);showVisitor(m);renderer.render(scene,camera);lastTime=time;lastKey=key;
    }
    g.drawImage(surface,0,0,W,H)
  }
  surface.addEventListener('webglcontextlost',e=>{e.preventDefault();stageError='3D 画面暂不可用';canvas.dataset.renderer='2d'});
  surface.addEventListener('webglcontextrestored',()=>{stageError='';lastKey='';canvas.dataset.renderer='3d'});
  const resting=()=>!following&&armAmount<.01&&!pressure()&&!spill.length&&!sand.flying.length;
  const icons=new Map();
  canvas.dataset.catModel='loading';
  if(window.LitterCat)installVisitor();
  else{
    document.addEventListener('littercatready',installVisitor,{once:true});
    if(document.readyState==='complete')failedVisitor();
    else window.addEventListener('load',()=>{if(!window.LitterCat)failedVisitor()},{once:true})
  }
  // A failed or interrupted download must never leave a visitor hidden forever.
  setTimeout(()=>{
    if(!imported)failedVisitor();
    if(window.LitterCat&&window.LitterCat.pendingCoats)window.LitterCat.pendingCoats=false
  },15000);
  // Render each preview once in a corner of the same offscreen surface.
  // The full playfield has already been composited under the menu.
  function thumb(kind,idx){
    const key=kind+'-'+idx;
    if(icons.has(key))return icons.get(key);
    if(kind==='cat'&&waitingForCat(idx))return null;
    const n=Math.min(kind==='cat'?224:384,surface.width,surface.height);
    const preview=new T.Scene();
    for(const obj of scene.children)if(obj.isLight)preview.add(obj.clone());
    const root=group(preview);
    let model,angle=.61,yaw=-.26;
    if(kind==='find'){
      model=objects[0][idx].clone();model.position.set(0,0,0);
      model.rotation.set(0,0,0);model.scale.setScalar(1);
      if(idx===3)angle=1.12
    }else if(kind==='cat'){
      if(imported){
        model=imported.preview(idx);
        if(!model)return null;
        angle=.24;yaw=.43;
      }else{
        kitty(idx).pose(0,1,0,0,0);
        model=kitty(idx).root.clone();model.position.set(0,0,0);
        model.rotation.set(0,0,0);model.scale.setScalar(1);angle=.50;yaw=.81;
      }
    }else if(kind==='scoop'){
      model=toolshed[idx].clone();angle=1.11;yaw=.65
    }else if(kind==='tray'){
      model=env.basin.clone();angle=.75;yaw=-.32;
      const rim=model.children[0];
      rim.material=rim.material.clone();rim.material.color.set(idx?0xffadd0:0xb5d694);
      model.children[1].material=tools.mat(0xedbe87);
    }else model=sand.swatch(idx);
    model.visible=true;root.add(model);
    root.rotation.set(angle,yaw,0);
    root.updateMatrixWorld(true);
    const bounds=new T.Box3().setFromObject(root,true);
    const centre=bounds.getCenter(v()),extent=bounds.getSize(v());
    const s=Math.max(extent.x,extent.y)*.53;
    const lens=new T.OrthographicCamera(-s,s,s,-s,.1,64);
    lens.position.copy(centre);lens.position.z+=26;
    const target=document.createElement('canvas');
    target.width=target.height=n;
    try{
      renderer.setViewport(0,0,n,n);renderer.setScissor(0,0,n,n);renderer.setScissorTest(true);
      renderer.render(preview,lens);
      target.getContext('2d').drawImage(surface,0,surface.height-n,n,n,0,0,n,n);
      icons.set(key,target)
    }finally{
      renderer.setScissorTest(false);renderer.setViewport(0,0,surface.width,surface.height);
      if(kind==='tray'){model.children[0].material.dispose();model.children[1].material.dispose()}
      if(kind==='sand')model.children[0].dispose();
      renderer.renderLists.dispose();lastKey=''
    }
    return target
  }
  return {draw,step,dispatch,toPoint,resting,thumb,waitingForCat}
}
function startStudio(){
  try{studio=makeStudio()}catch(err){console.warn('3D initialisation',err)}
  canvas.dataset.renderer=studio?'3d':'2d'
}
function hasStudio(){return !!studio&&!stageError}
function worldView(){
  if(hasStudio()){
    try{studio.draw(game);return}catch(err){stageError='降级为简化画面';canvas.dataset.renderer='2d';console.warn('3D fallback',err)}
  }
  picture()
}
