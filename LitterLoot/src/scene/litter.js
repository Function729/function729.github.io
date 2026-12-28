// Static granules are batched. Only the scoop load and the falling grains
// change every frame. A soft analytical shadow follows the moving tool.
function litterField(T,scene,tools,rig){
  const {group,mat,color}=tools,r=seed(342);
  const grain=new T.CapsuleGeometry(.069,.126,2,7);
  const ice=new T.IcosahedronGeometry(.11,0);
  const s=new T.Object3D();
  const aim=new T.Vector3(),pit=new T.Vector3();
  const tint=mat(0xffffff,14,0x201712);
  tint.onBeforeCompile=shader=>{
    shader.uniforms.shovel={value:aim};shader.uniforms.pit={value:pit};
    shader.vertexShader='uniform vec3 pit; varying vec3 vp; varying float occlusion;\n'+shader.vertexShader.replace('#include <project_vertex>',
      'vec3 ctr=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;'+
      'float pd=length(ctr.xz-pit.xz);float hollow=(1.0-smoothstep(.22,.89,pd))*pit.y;'+
      'float bank=(1.0-smoothstep(.05,.32,abs(pd-.92)))*pit.y;'+
      'vp=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;'+
      'vp.y+=.18*bank-.39*hollow;vp.xz+=(ctr.xz-pit.xz)*.11*hollow;'+
      'vec4 mvPosition=viewMatrix*vec4(vp,1.0);gl_Position=projectionMatrix*mvPosition;'+
      'occlusion=(1.0-.58*hollow+.08*bank)*(.64+.36*smoothstep(-.35,.9,normalize(mat3(instanceMatrix)*normal).y));');
    shader.fragmentShader='varying vec3 vp; varying float occlusion;\nuniform vec3 shovel;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
    'vec2 d=vp.xz-shovel.xz+vec2(.18,-.17)*shovel.y;'+
    'float r=length(d)/(1.56+max(0.0,shovel.y)*.33);'+
    'float amount=(1.0-smoothstep(.33,1.33,r))*clamp(.64-shovel.y*.112,.19,.60);'+
    'vec2 handle=vec2(abs(d.x)-0.53*d.y-0.05,d.y);'+
    'amount=max(amount,0.43*(1.0-smoothstep(0.06,0.63+0.28*shovel.y,abs(handle.x)))*smoothstep(0.68,1.71,handle.y));'+
    'if(shovel.y<0.0){vec2 q=vp.xz-shovel.xz;amount=.76*(1.0-smoothstep(.38,1.98,length(q)));}'+
    'float light=1.00+0.055*sin(vp.x+0.74*vp.z);'+
    'float noise=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);'+
    'outgoingLight*=(occlusion*light+.045*noise)*(vec3(1.0)-amount*vec3(.87,1.0,1.10));\n#include <opaque_fragment>');
  };
  const pale=[0xffe0ad,0xffe8c3,0xffd6a0,0xffeac4,0xffe0b0,0xffe6b0,0xffedd3].map(color);
  const cool=[0x89cde7,0xdcfbff,0x8fc2ff,0xd9e9ff,0xafe0f5].map(color);
  function batch(parent,count,material){
    const obj=new T.InstancedMesh(grain,material,count);parent.add(obj);obj.frustumCulled=false;
    obj.count=0;return obj
  }
  function place(obj,i,x,y,z,theta,yaw,scale,c,blue){
    obj.geometry=blue?ice:grain;s.position.set(x,y,z);
    s.rotation.set(theta,yaw,.21*Math.sin(theta*7),'YXZ');
    s.scale.set(scale,scale*(blue?.99:1.06),scale*.93);s.updateMatrix();
    obj.setMatrixAt(i,s.matrix);
    if(c)obj.setColorAt(i,c)
  }
  function finish(obj,n){
    obj.count=n;obj.instanceMatrix.needsUpdate=true;
    if(obj.instanceColor)obj.instanceColor.needsUpdate=true
  }
  function paint(random,blue,brightness){
    const colors=blue?cool:pale;
    return colors[Math.floor(random()*colors.length)].clone().multiplyScalar(brightness)
  }
  const bed=group(scene),base=batch(bed,5000,tint);
  let lastKind=-1;
  function fill(blue){
    if(lastKind===blue)return;
    lastKind=blue;
    let n=0;
    const r=seed(73);
    for(let z=-3.82;z<=3.83;z+=.147)for(let x=-4.34;x<=4.35;x+=.148){
      const dx=Math.max(0,Math.abs(x)-3.47),dz=Math.max(0,Math.abs(z)-2.95);
      if(dx*dx+dz*dz>.83)continue;
      const y=(r()-.46)*.092+.03*Math.sin(x*3+z*5);
      const edge=clamp(Math.min(4.42-Math.abs(x),z+3.91,3.91-z)*1.63,0,1);
      const shade=(.63+edge*.38+.65*y)*(.93+.07*Math.cos(x+z));
      place(base,n++,x+r()*.13-.07,y,z+r()*.125-.06,1.55+(r()-.5)*1.54,r()*pi,.8+r()*.47,
        paint(r,blue,shade),blue)
    }
    finish(base,n);
    for(const p of humps)p.kind=-1
  }
  const humps=Array.from({length:5},()=>({obj:batch(bed,270,tint),kind:-1}));
  function mound(i,blue,a,x,z,size){
    const p=humps[i],mesh=p.obj;
    mesh.visible=true;mesh.position.set(x,0,z);mesh.scale.setScalar(size);
    if(p.kind===blue&&p.id===a.id)return;
    p.kind=blue;p.id=a.id;
    const r=seed(a.id*2719+5);
    for(let n=0;n<243;n++){
      const d=Math.sqrt(r()),ang=n*2.399+r()*.14;
      const u=d*Math.sin(ang),v=d*Math.cos(ang);
      const y=.68*Math.pow(1-d*d,1.56)+.028+(r()-.45)*.102;
      place(mesh,n,u*.96,y,v*.91,1.5+u*.6+(r()-.5)*1.4,r()*pi,.91+r()*.32,
        paint(r,blue,clamp(1.14+.30*u-.26*v-.26*d,.42,1.26)),blue)
    }
    finish(mesh,243)
  }
  const toolMat=mat(0xffffff,17,0x1e1711);
  const heap=batch(rig,416,toolMat),fall=batch(scene,340,toolMat);
  const pieces=[],flying=[];
  for(let i=0;i<410;i++){
    const a=r()*pi*2,d=Math.sqrt(r());
    pieces.push({x:.981*d*Math.sin(a),z:.976*d*Math.cos(a),h:(.43+r()*.56)*(1-d*d*.73),
      angle:1+r(),yaw:r()*pi,s:.85+r()*.48,shade:.78+r()*.34})
  }
  function fillScoop(dust,blue,bump){
    const n=Math.ceil(410*dust),k=seed(177);
    for(let i=0;i<n;i++){
      const p=pieces[i];
      place(heap,i,p.x+.06*bump,.11+p.h*dust,p.z,p.angle+bump*.2,p.yaw,p.s,paint(k,blue,p.shade),blue)
    }
    finish(heap,n)
  }
  function spray(count,dir,blue,point,push){
    rig.updateMatrixWorld(true);
    for(let i=0;i<count&&flying.length<335;i++){
      const p=point?point.clone():new T.Vector3((Math.floor(r()*5)-2)*.362,-.077,(r()-.5)*1.53).applyMatrix4(rig.matrixWorld);
      const vel=new T.Vector3(dir*(r()+.2)+(r()-.5)*1.8,point?2+r()*3:-r()*1.25,(r()-.5)*2.5);
      if(push){vel.x+=push.x;vel.z+=push.z;vel.y*=.76}
      flying.push({p,vel,a:r()*6,s:.69+r()*.43,blue,c:paint(r,blue,.97),age:0})
    }
  }
  function step(dt){
    let n=0;
    for(let i=flying.length-1;i>=0;i--){
      const f=flying[i];
      f.age+=dt;f.vel.y-=26*dt;f.p.addScaledVector(f.vel,dt);f.a+=6*dt;
      if(f.p.y<.11&&f.vel.y<0){
        f.p.y=.11;f.vel.y*=-.19;f.vel.x*=.5;f.vel.z*=.5;
        if(f.vel.y<.7)f.age=1
      }
      if(f.age>.78){flying.splice(i,1);continue}
      place(fall,n++,f.p.x,f.p.y,f.p.z,f.a,i*2.1,f.s,f.c,f.blue)
    }
    finish(fall,n)
  }
  function swatch(blue){
    const sample=new T.Group(),mesh=batch(sample,550,toolMat);
    const q=seed(412);
    for(let i=0;i<550;i++){
      const d=Math.sqrt(q()),a=q()*pi*2;
      place(mesh,i,d*1.46*Math.cos(a),.65*(1-d*d)+q()*.33,d*1.17*Math.sin(a),
        .96+q(),q()*pi,.88+q()*.37,paint(q,blue,.73+q()*.33),blue)
    }
    finish(mesh,550);
    return sample
  }
  return {swatch,bed,aim,pit,humps,fill,mound,fillScoop,step,spray,flying}
}
