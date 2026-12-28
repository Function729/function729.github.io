// Static room geometry. All textures below are generated once, locally.
function furnish(T,scene,H3){
  const {v,group,mat,add,orb,plane,texture,slab,shell,contact}=H3;
  scene.background=new T.Color(0xf1b475);
  scene.add(new T.HemisphereLight(0xfff7ef,0xffc899,1.48));
  const sun=new T.DirectionalLight(0xffeee0,2.36);
  sun.position.set(4.7,8,-5);scene.add(sun);
  const bounce=new T.DirectionalLight(0xfffcf9,.72);
  bounce.position.set(-6,6,5);scene.add(bounce);
  const map=texture(1536,1536,(c,w,h)=>{
    const r=seed(72);
    for(let j=0;j<8;j++){
      const y=j*192;
      const a=c.createLinearGradient(0,y,0,y+192);
      a.addColorStop(0,'#b27647');a.addColorStop(.013,'#ffdaa0');
      a.addColorStop(.06,'#f1b77c');a.addColorStop(.58,j%2?'#edb379':'#ecae72');
      a.addColorStop(.975,'#f0b279');a.addColorStop(.997,'#c48857');
      c.fillStyle=a;c.fillRect(0,y,w,192);
      for(let i=0;i<460;i++){
        const x=r()*w-180,z=y+r()*192,l=r()*560+20;
        c.strokeStyle=r()>.42?'#fff8d82a':'#8c491519';c.lineWidth=r()*1.85;
        c.beginPath();c.moveTo(x,z);c.bezierCurveTo(x+l*.2,z+5*r(),x+l*.8,z-5*r(),x+l,z);
        c.stroke()
      }
    }
    const light=c.createLinearGradient(620,100,1120,930);
    light.addColorStop(0,'#ac571825');light.addColorStop(.38,'#ffdb9a42');light.addColorStop(1,'#bd671d22');
    c.fillStyle=light;c.fillRect(0,0,w,h);
  });
  map.wrapS=map.wrapT=T.MirroredRepeatWrapping;map.repeat.set(5,5);
  // Project a single light pattern across the repeating boards, even on wide screens.
  const floorMat=new T.MeshBasicMaterial({map});
  floorMat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 board;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n board=(modelMatrix*vec4(transformed,1.0)).xz;');
    shader.fragmentShader='varying vec2 board;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
      'float slat=abs(mod(board.x*.87+board.y*.49+1.3,2.81)-1.405);'+
      'float beam=abs(mod(-board.x*.49+board.y*.87+1.4,6.4)-3.2);'+
      'float shadow=1.0-smoothstep(0.11,0.56,min(slat,beam));'+
      'shadow*=0.41-0.24*smoothstep(-4.0,3.0,board.y);'+
      'outgoingLight*=vec3(1.0)-shadow*vec3(.81,1.06,1.19);\n#include <opaque_fragment>');
  };
  plane(scene,95,76,floorMat,0,-1.075,0);
  const rug=texture(1280,1280,(c,w)=>{
    const r=seed(48),o=w/2;
    c.translate(o,o);c.fillStyle='#e6b987';c.beginPath();c.arc(0,0,630,0,2*pi);c.fill();
    for(let d=10;d<624;d+=12){
      c.beginPath();c.arc(0,0,d,0,2*pi);c.lineWidth=11;c.strokeStyle='#f6d6a8';c.stroke();
      const n=Math.floor(d*.60);
      for(let i=0;i<n;i++){
        const a=i*2*pi/n,x=d*Math.cos(a),y=d*Math.sin(a);
        c.fillStyle=r()>.48?'#ffefd5ae':'#b77c493d';
        c.beginPath();c.ellipse(x,y,6.85,3.85,a+.91,0,pi*2);c.fill();
      }
    }
    for(let j=0;j<73000;j++){
      const a=r()*pi*2,d=Math.sqrt(r())*625;
      c.fillStyle=j%3?'#fffef449':'#b272423b';c.beginPath();c.arc(Math.cos(a)*d,Math.sin(a)*d,r()*2.8,0,pi*2);c.fill()
    }
    c.beginPath();c.arc(0,0,583,0,2*pi);c.setLineDash([17,13]);c.strokeStyle='#bd7e45';c.lineCap='round';c.lineWidth=3.9;c.stroke();
    const a=c.createLinearGradient(-600,490,490,-600);
    a.addColorStop(0,'#8b431738');a.addColorStop(.5,'#e7934405');a.addColorStop(1,'#fff7c655');
    c.beginPath();c.arc(0,0,626,0,2*pi);c.fillStyle=a;c.fill()
  });
  contact(scene,16,16,-1.067,.82,-.28,.26).renderOrder=-5;
  plane(scene,13.65,14.56,new T.MeshBasicMaterial({map:rug,transparent:true,depthWrite:false}),0,-1.052,0).renderOrder=-4;
  const pad=texture(512,512,(c,w,h)=>{
    c.fillStyle='#6a320d';c.shadowColor='#65300e';c.shadowBlur=22;
    c.beginPath();c.moveTo(99,39);c.arcTo(473,39,473,473,61);
    c.arcTo(473,473,39,473,61);c.arcTo(39,473,39,39,61);c.arcTo(39,39,473,39,61);c.fill()
  });
  plane(scene,11.42,10.84,new T.MeshBasicMaterial({map:pad,transparent:true,opacity:.51,depthWrite:false}),-.20,-1.032,.14).renderOrder=-3;
  const basin=group(scene);
  const glaze=mat(0xc7dd88,38,0x584633);
  shell(basin,glaze,[
    [8.73,7.69,.84,-1.045,.36],[9.15,8.14,.94,-1.01,.62],
    [9.27,8.26,1.01,-.91,.71],[9.35,8.32,1.05,-.74,.78],
    [9.47,8.43,1.10,.55,1.02],[9.46,8.42,1.11,.645,1.12],
    [9.40,8.36,1.10,.69,1.08],[9.27,8.23,1.06,.72,1.18],
    [9.11,8.07,1.01,.715,1.14],[9.01,7.97,.98,.68,1.05],
    [8.97,7.93,.95,.6,.86],[8.94,7.9,.95,.48,.75],
    [8.87,7.84,.94,.08,.44],[8.63,7.59,.83,-.83,.33]
  ],16);
  basin.scale.z=1.066;
  const bed=slab(basin,mat(0xe1b27c,6,0x101010),8.86,7.85,.17,.92,.025,-.27);
  const plant=group(scene);plant.position.set(-4.92,-1.06,-6.8);
  contact(plant,3.4,3.7,.039,.65,-.38,.35);
  const bisque=mat(0xffe2b8,20),clay=mat(0x784226,6);
  add(plant,new T.CylinderGeometry(.89,.74,1.42,48),bisque,0,.71,0);
  add(plant,new T.CylinderGeometry(.83,.83,.18,40),clay,0,1.38,0);
  add(plant,new T.TorusGeometry(.866,.061,8,48),bisque,0,1.44,0).rotation.x=pi/2;
  const ribs=new T.InstancedMesh(new T.CylinderGeometry(.043,.032,1.34,6),bisque,34);
  const temp=new T.Object3D();
  for(let i=0;i<34;i++){
    const a=2*pi*i/34;
    temp.position.set(.816*Math.sin(a),.7,.816*Math.cos(a));temp.rotation.set(.103,a,0,'YXZ');temp.updateMatrix();ribs.setMatrixAt(i,temp.matrix)
  }
  plant.add(ribs);
  const leafM=[mat(0xa7bb44),mat(0x7d9b25),mat(0xc6ca49),mat(0x55812d)];
  for(let i=0;i<18;i++){
    const a=2.4*i,f=1-i/28;
    const leaf=orb(plant,leafM[i%4],Math.sin(a)*f,1.6+i*.05,Math.cos(a)*f,.445*f,.28*f,.862*f);
    leaf.rotation.set(i<6?.19:-.1-i*.037,a,.27*Math.cos(a),'YXZ')
  }
  function bucket(){
    const base=group(scene);
    contact(base,11,10,-1.022,.62,-.45,.39);
    const outer=mat(0x97c9ad,51),rim=mat(0xffe7bf,32),liner=mat(0x51443f,9),inside=mat(0x382c28,4,0x000000);
    add(base,new T.CylinderGeometry(3.46,2.76,2.25,76,1,true),outer,0,.08,0);
    const well=add(base,new T.CylinderGeometry(3.18,2.8,2.42,76,1,true),liner,0,.12,0);
    well.material.side=T.BackSide;
    inside.color.set(0x261b21);
    liner.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
        'outgoingLight*=0.26+0.74*max(dot(normalize(vViewPosition),normal),0.0);\n#include <opaque_fragment>');
    };
    add(base,new T.CylinderGeometry(2.88,2.8,.14,72),inside,0,-.92,0);
    const ring=(r,s,y,m)=>{const a=add(base,new T.TorusGeometry(r,s,14,72),m,0,y,0);a.rotation.x=pi/2};
    ring(3.31,.21,1.20,rim);ring(3.11,.079,1.15,liner);ring(3.39,.093,.87,outer);
    const cap=group(base);cap.position.set(0,1.14,-3.19);cap.rotation.x=1.54;
    add(cap,new T.CylinderGeometry(3.26,3.32,.28,64),outer,0,0,-3.16);
    add(cap,new T.CylinderGeometry(2.93,2.98,.09,64),rim,0,.155,-3.16);
    add(cap,new T.CylinderGeometry(2.76,2.85,.10,64),outer,0,.207,-3.16);
    // The flipped-up lid reveals the paw embossed on its inner face.
    add(cap,new T.CylinderGeometry(2.96,2.99,.13,64),rim,0,-.14,-3.16);
    add(cap,new T.CylinderGeometry(2.80,2.84,.16,64),outer,0,-.18,-3.16);
    orb(cap,rim,0,.27,-2.54,.91,.14,.67);
    for(const i of [-1.5,-.5,.5,1.5]){
      const pad=orb(cap,rim,i*.68,.27,-3.76+.25*i*i,.293,.16,.39);
      pad.rotation.y=-i*.32
    }
    slab(cap,rim,1.57,.52,.34,.25,.08,-.57,-3.17);
    slab(base,rim,1.8,.63,.29,.18,.055,1.17,-3.22);
    return base
  }
  return {basin,bed,glaze,bin:bucket(),plant,slab}
}
