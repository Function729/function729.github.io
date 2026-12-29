// Match the saved visit clock, including a reload in the middle of an action.
// World travel and orientation belong to the stage. The clips are in place.
const catBeats=[
  [0,'Enter'],[1.10,'Dig'],[3.25,'TurnToPit'],[4.71,'Squat'],
  [7.43,'TurnBack'],[8.98,'Cover'],[10.86,'Sniff'],[12.58,'Leave']
];

// When a custom texture is missing or fails to decode,
// place calico patches in bind space so they stay attached to the moving skin.
function calicoCoat(material,part){
  const mat=material.clone();
  mat.onBeforeCompile=shader=>{
    shader.uniforms.coatPart={value:part};
    shader.vertexShader='varying vec3 furPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nfurPoint=position;');
    shader.fragmentShader='uniform float coatPart; varying vec3 furPoint;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',`#include <map_fragment>
      vec3 p=furPoint;
      vec3 c=diffuseColor.rgb;
      float gold=smoothstep(0.025,0.15,c.r-c.b)*smoothstep(0.008,0.078,c.g-c.b);
      vec3 cream=vec3(1.0,0.91,0.79)*(0.84+0.16*c.r);
      vec3 cocoa=vec3(0.085,0.044,0.037)*(0.62+0.42*c.r);
      vec3 fur=cream;
      if(coatPart<0.5){
        float spot=length((p.xz-vec2(-0.045,0.008))*vec2(1.0,1.12));
        float saddle=length((p.xz-vec2(0.055,-0.115))*vec2(1.0,1.2));
        fur=mix(fur,c,1.0-smoothstep(0.075,0.082,saddle));
        fur=mix(fur,cocoa,1.0-smoothstep(0.079,0.087,spot));
        if(p.z < -0.13 && p.x < -0.04)fur=c;
      }else if(coatPart<1.5){
        float blaze=abs(p.x+0.013)-0.019+0.34*(p.y-0.255);
        fur=mix(cream,p.x>0.0?cocoa:c,smoothstep(-0.005,0.003,blaze));
      }else{
        fur=mix(cocoa,c,smoothstep(-0.373,-0.358,p.z));
      }
      diffuseColor.rgb=mix(c,fur,gold);`);
  };
  return mat
}
async function importVisitor(T,pack){
  const raw=atob(pack.data),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  const gltf=await new pack.io.GLTFLoader().parseAsync(bytes.buffer,'');
  const clips=new Map(gltf.animations.map(a=>[a.name,a]));
  // One live rig and one for the menu. Keep the active coat and the last
  // few viewed ones, instead of allocating 14 skeletons and 14 GPU textures.
  const cache=new Map(),pending=new Map(),loader=new T.TextureLoader();
  function texture(kind){
    const src=pack.skins[catTypes[kind]];
    if(!src)return kind>1&&pack.pendingCoats?undefined:null;
    if(cache.has(kind)){
      const map=cache.get(kind);cache.delete(kind);cache.set(kind,map);return map
    }
    if(!pending.has(kind)){
      const loading=loader.loadAsync(src).then(map=>{
        map.flipY=false;map.colorSpace=T.SRGBColorSpace;
        return map
      }).catch(err=>{console.warn('Cat skin',catTypes[kind],err);return null}).then(map=>{
        pending.delete(kind);cache.set(kind,map);
        for(const [id,old] of cache){
          if(cache.size<=4)break;
          if(id===live.kind)continue;
          cache.delete(id);if(old)old.dispose()
        }
      });
      pending.set(kind,loading)
    }
    return undefined
  }
  function create(){
    const root=new T.Group(),model=pack.io.clone(gltf.scene);
    root.add(model);
    const markers={},materials=new Map(),parts=[];
    model.traverse(n=>{
      if(n.isMesh){
        if(!n.material.map)throw Error('Cat2 texture unavailable');
        const base=n.material,name=n.userData.name||n.name;
        const part=name.startsWith('Body')?0:/^(Head|Ear)/.test(name)?1:name.startsWith('Tail')?2:-1;
        if(!materials.has(base))materials.set(base,base.clone());
        parts.push({n,base,part,custom:materials.get(base)});
        n.frustumCulled=false
      }else if(n.userData.name)markers[n.userData.name.replace(/\.\d+$/,'')]=n;
    });
    function wear(kind){
      const map=texture(kind);
      if(map===undefined)return false;
      if(this.kind===kind&&this.map===map)return true;
      this.kind=kind;this.map=map;
      for(const item of parts){
        const {n,base,part,custom}=item;
        if(map){custom.map=map;n.material=custom}
        else if(kind===1&&part>=0){
          if(!item.fallback)item.fallback=calicoCoat(base,part);
          n.material=item.fallback
        }else n.material=base
      }
      return true
    }
    const mixer=new T.AnimationMixer(model);
    let action,beat=-1;
    function sample(t){
      let i=catBeats.length-1;
      while(i>0&&t<catBeats[i][0])i--;
      const [start,name]=catBeats[i],end=i+1<catBeats.length?catBeats[i+1][0]:catSeconds;
      if(beat!==i){
        if(action)action.stop();
        action=mixer.clipAction(clips.get(name)).reset().setLoop(T.LoopOnce,1);
        action.clampWhenFinished=true;action.play();beat=i
      }
      action.time=clamp((t-start)/(end-start),0,1)*action.getClip().duration;
      mixer.update(0);
      root.updateMatrixWorld(true);
      return name
    }
    return {root,sample,markers,wear}
  }
  const live=create(),portrait=create();
  portrait.sample(1.10);
  async function prepare(kind){
    if(texture(kind)===undefined)await pending.get(kind);
    if(kind!==0&&!cache.get(kind))throw Error('猫咪毛色加载失败，请重试。')
  }
  return {live,prepare,ready:i=>texture(i)!==undefined,preview(i){return portrait.wear(i)?portrait.root:null}}
}
