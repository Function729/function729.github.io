// Three.js primitives shared by the working scoop, open tray and bucket.
// Right-handed, Y up, +Z points toward the player. One unit is about 1/10 of the bed.
function workshop(T){
  const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const color=c=>new T.Color(c);
  const group=parent=>{const obj=new T.Group();parent.add(obj);return obj};
  const mat=(c,shine=24,spec=0x38312a)=>new T.MeshPhongMaterial({color:c,shininess:shine,specular:spec});
  function add(parent,geo,material,x=0,y=0,z=0){
    const obj=new T.Mesh(geo,material);obj.position.set(x,y,z);parent.add(obj);return obj
  }
  const sphere=new T.SphereGeometry(1,20,14);
  function orb(parent,material,x,y,z,rx,ry=rx,rz=rx){
    const obj=add(parent,sphere,material,x,y,z);obj.scale.set(rx,ry,rz);return obj
  }
  function plane(parent,width,depth,material,x,y,z){
    const p=add(parent,new T.PlaneGeometry(width,depth),material,x,y,z);
    p.rotation.x=-Math.PI/2;return p
  }
  function texture(w,h,draw){
    const el=document.createElement('canvas');el.width=w;el.height=h;
    draw(el.getContext('2d'),w,h);
    const map=new T.CanvasTexture(el);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
    return map
  }
  function round(path,w,d,r,x=0,z=0){
    const a=w/2,b=d/2;
    path.moveTo(x-a+r,z-b);path.lineTo(x+a-r,z-b);
    path.absarc(x+a-r,z-b+r,r,-pi/2,0,false);
    path.lineTo(x+a,z+b-r);path.absarc(x+a-r,z+b-r,r,0,pi/2,false);
    path.lineTo(x-a+r,z+b);path.absarc(x-a+r,z+b-r,r,pi/2,pi,false);
    path.lineTo(x-a,z-b+r);path.absarc(x-a+r,z-b+r,r,pi,1.5*pi,false);
    return path
  }
  function slab(parent,material,w,d,h,r,bevel,y,z=0,slots=false){
    const shape=round(new T.Shape(),w,d,r);
    if(slots)for(let j=-2;j<=2;j++)shape.holes.push(round(new T.Path(),.218,1.765,.109,j*.433,.012));
    const geo=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:!!bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:6});
    geo.rotateX(-pi/2);
    return add(parent,geo,material,0,y,z)
  }
  // Cross sections are [width, depth, radius, height, ambient occlusion, front lip drop].
  function shell(parent,m,rows,n=12){
    const points=[],colors=[],indices=[],stride=(n+1)*4;
    rows.forEach(([w,d,r,y,ao=1,drop=0],row)=>{
      for(let j=0;j<4;j++)for(let t=0;t<=n;t++){
        const a=(j+t/n)*pi/2;
        const x=(j===0||j===3?1:-1)*(w/2-r)+r*Math.cos(a);
        const z=(j<2?1:-1)*(d/2-r)+r*Math.sin(a);
        const edge=ease((.27-z/d)*1.5);
        points.push(x,y-drop*edge,z);
        const k=ao*(1-.055*(1-Math.abs(z)/(d*.5)));
        colors.push(k,k,k);
        if(row>0){
          const i=(row-1)*stride+j*(n+1)+t,l=(row-1)*stride+(j*(n+1)+t+1)%stride;
          indices.push(i,i+stride,l,l,i+stride,l+stride)
        }
      }
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    m.vertexColors=true;m.side=T.DoubleSide;
    return add(parent,geo,m)
  }
  const shadeMap=texture(128,128,(c,w,h)=>{
    const a=c.createRadialGradient(64,64,0,64,64,64);
    a.addColorStop(0,'#421a08ed');a.addColorStop(.54,'#47220899');a.addColorStop(1,'#68280b00');
    c.fillStyle=a;c.fillRect(0,0,w,h)
  });
  function contact(parent,w,d,y,opacity=.55,x=0,z=0){
    const m=new T.MeshBasicMaterial({map:shadeMap,transparent:true,depthWrite:false,opacity});
    return plane(parent,w,d,m,x,y,z)
  }
  function scoop(parent,deep){
    const body=group(parent);
    const enamel=mat(deep?0x8781d6:0xff614d,49,0x5c4734);
    const cream=mat(0xffe6bc,45),brass=mat(0xe99111,32,0xffe999);
    const under=mat(deep?0x6559b0:0xcf452e,22);
    const h=deep?.93:.63;
    // Five bevelled through-holes, a feathered leading edge, and raised side rails.
    const deck=enamel.clone();
    deck.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec2 deckUv;\n'+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\n deckUv=position.xz;');
      shader.fragmentShader='varying vec2 deckUv;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
        'float rails=max(abs(deckUv.x)/1.35,abs(deckUv.y)/1.22);'+
        'outgoingLight*=(0.90-0.28*smoothstep(0.66,1.0,rails)+deckUv.y*0.08);\n#include <opaque_fragment>');
    };
    slab(body,deck,2.66,2.36,.045,.46,.038,-.055,0,true);
    shell(body,enamel.clone(),[
      [2.55,2.27,.37,-.07,.57],[2.69,2.39,.44,-.018,.82],
      [2.78,2.50,.48,.09,.98,.045],[2.91,2.6,.51,h-.055,1,h-.09],
      [2.9,2.596,.51,h,1.34,h-.108],[2.84,2.54,.5,h+.018,1.43,h-.112],
      [2.726,2.44,.475,h,1.24,h-.105],[2.716,2.414,.471,h-.06,.94,h-.09],
      [2.565,2.253,.433,.071,.53,.043],[2.47,2.18,.41,.015,.84,.012]
    ],10);
    slab(body,under,.765,3.68,.17,.375,.064,.08,2.94);
    slab(body,enamel,.77,3.78,.22,.37,.068,.18,2.99);
    slab(body,cream,.624,3.31,.07,.309,.077,.40,3.095);
    // Rounded inlay over the grip catches a broad soft highlight.
    orb(body,cream,0,.485,3.095,.357,.124,1.61);
    for(const z of [1.83,2.43]){
      orb(body,under,0,.585,z,.15,.025,.14);
      orb(body,brass,0,.598,z,.142,.088,.142);
    }
    orb(body,enamel,0,.30,1.35,.55,.226,.256);
    body.scale.set(.835,1,.96);body.visible=false;return body
  }
  function marker(parent){
    const root=group(parent);
    const green=mat(0x67ec23),white=mat(0xfffaf3);
    for(let j=0;j<6;j++){
      const start=j*pi/3+.111,m=j%3===1?green:white;
      const part=add(root,new T.TorusGeometry(1.12,.081,10,22,.822),m);
      part.rotation.set(-pi/2,0,start);
      for(const a of [start,start+.822])orb(root,m,1.12*Math.cos(a),0,-1.12*Math.sin(a),.079)
    }
    return root
  }
  function treasure(parent,k){
    const root=group(parent);
    const brown=mat(k===2?0xffbf28:0x985131,33,k===2?0xffea8a:0x362015);
    if(k===0||k===2){
      const pts=[];
      for(let i=0;i<=95;i++){
        const t=i/95,a=t*5.6*pi,r=.316*(1-t*.86);
        pts.push(v(r*Math.sin(a)-.1*t*t*t,.147+.64*t+.125*Math.pow(t,18),r*Math.cos(a)))
      }
      const tube=new T.TubeGeometry(new T.CatmullRomCurve3(pts),96,.19,12,false);
      const pos=tube.attributes.position;
      for(let i=0;i<pos.count;i++){
        const t=Math.floor(i/13)/96,mid=pts[Math.round(t*95)];
        const p=v().fromBufferAttribute(pos,i).sub(mid).multiplyScalar((1-.38*t)*(1-.975*ease((t-.84)/.16))).add(mid);
        pos.setXYZ(i,p.x,p.y,p.z)
      }
      tube.computeVertexNormals();add(root,tube,brown);
      orb(root,brown,0,.15,.32,.19);
      orb(root,brown,0,.148,0,.44,.139,.43);
    }else if(k===1){
      const yellow=mat(0xe5a141,11),pale=mat(0xffcd71,12),r=seed(43);
      orb(root,yellow,0,.3,0,.46,.32,.43);
      for(let i=0;i<26;i++){
        const a=r()*pi*2,f=r()*1.7;
        orb(root,i%4?pale:yellow,Math.cos(a)*Math.sin(f)*.38,.25+Math.cos(f)*.275,Math.sin(a)*Math.sin(f)*.36,.145)
      }
    }else{
      const s=new T.Shape();s.moveTo(0,-.4);
      s.bezierCurveTo(-.97,.25,-.31,.66,0,.29);
      s.bezierCurveTo(.31,.66,.97,.25,0,-.4);
      const geo=new T.ExtrudeGeometry(s,{depth:.18,bevelSize:.076,bevelThickness:.115,bevelSegments:6});
      geo.rotateX(-pi/2);add(root,geo,mat(0xff526d,50),0,.13,0)
    }
    root.visible=false;return root
  }
  return {v,color,group,mat,add,orb,plane,texture,round,slab,shell,contact,scoop,marker,treasure}
}
