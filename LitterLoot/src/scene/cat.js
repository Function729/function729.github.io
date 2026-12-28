// A seated cat faces local +Z. Feet, haunches, neck and tail have separate
// pivots so the front feet can stay on the sand as the pelvis settles.
function makeCat(T,parent,tools,calico){
  const {v,group,orb,add,texture,mat}=tools;
  const root=group(parent),body=group(root),head=group(body);
  const cream=0xfff1d7,ginger=0xfda349,tabby=0xc9652c,coffee=0x513737;
  const fur=mat(calico?cream:ginger,17,0x16110b),bib=mat(cream,14,0x18140d);
  const rust=mat(ginger,13),dark=mat(calico?coffee:tabby,16);
  const peach=mat(0xff9984,9),rose=mat(0xca654f,11);
  const ink=mat(0x382229,44,0x251515),glint=new T.MeshBasicMaterial({color:0xfffdf1});
  function paintFur(isFace){
    const m=mat(0xffffff,15,0x191109);
    m.map=texture(512,512,c=>{
      c.fillStyle=calico?'#fff1d7':'#fda349';c.fillRect(0,0,512,512);
      const patch=(x,y,rx,ry,angle,col)=>{
        c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,pi*2);c.fill()
      };
      if(isFace){
        if(calico){
          patch(88,105,137,171,.42,'#f59639');patch(428,104,149,158,-.44,'#503739');
          patch(490,198,70,100,.02,'#503739')
        }else{
          for(let j=-1;j<=1;j++)patch(256+j*63,36,17,j?75:92,j*.21,'#d86f2f');
          for(let side of [-1,1])for(let i=0;i<2;i++)patch(256+side*235,261+i*49,57-i*7,11,-side*.24,'#da6d2f')
        }
        patch(256,488,267,140,0,'#fff0ce');patch(256,362,108,78,0,'#fff0ce')
      }else if(calico){
        patch(393,82,174,132,.43,'#503739');patch(73,272,163,137,.26,'#ee9136');
        patch(433,395,131,130,.42,'#643e32')
      }else{
        for(const s of [-1,1])for(let j=0;j<4;j++)patch(256+s*225,90+j*99,132,23,.32*s,'#d67332')
      }
    });
    return m
  }
  function coat(parent,m,x,y,z,w,h,d,face){
    const geo=new T.SphereGeometry(1,40,28);
    const {position,uv}=geo.attributes;
    for(let i=0;i<uv.count;i++)uv.setXY(i,.5+.5*position.getX(i),.5+.5*(face?position.getY(i):-position.getZ(i)));
    const o=add(parent,geo,m,x,y,z);o.scale.set(w,h,d);return o
  }
  function curve(parent,m,points,r){
    const path=new T.CatmullRomCurve3(points.map(p=>v(...p)));
    return add(parent,new T.TubeGeometry(path,12,r,6,false),m)
  }
  coat(body,paintFur(false),0,1.28,-.23,1.075,1.01,1.80,false);
  orb(body,fur,0,1.43,.83,.87,.97,.77);
  orb(body,bib,0,1.25,1.18,.7,.84,.55);
  const legs=[],rear=[],ears=[],eyes=[],closed=[];
  for(const s of [-1,1]){
    orb(body,calico&&s<0?dark:fur,s*.71,.84,-.81,.63,.74,.88).rotation.x=.46;
    orb(root,calico&&s<0?dark:fur,s*.87,.54,-.52,.35,.41,.43);
    rear.push(orb(root,bib,s*.92,.265,-.18,.37,.245,.53));
    const leg=group(root);leg.position.set(s*.57,1.35,1.04);
    orb(leg,calico&&s>0?rust:fur,0,-.50,.07,.32,.75,.345).rotation.x=-.14;
    orb(leg,bib,0,-1.08,.28,.37,.265,.44);
    for(let j=-1;j<=1;j++)orb(leg,bib,j*.165,-1.105,.514,.144,.185,.185);
    legs.push(leg)
  }
  const collar=add(body,new T.TorusGeometry(.836,.082,8,40),mat(calico?0x6db59a:0xe4563a),0,1.79,1.05);
  collar.rotation.x=1.32;
  orb(body,mat(0xffbc39,24,0xffdd9e),0,1.52,1.87,.166);
  head.position.set(0,2.32,1.34);
  coat(head,paintFur(true),0,0,0,1.30,1.097,1.07,true);
  const faceZ=(x,y)=>1.07*Math.sqrt(Math.max(.04,1-(x/1.30)**2-(y/1.097)**2));
  function earGeo(){
    const shape=new T.Shape();
    shape.moveTo(-.448,0);shape.quadraticCurveTo(-.42,.37,.17,.85);
    shape.quadraticCurveTo(.32,.97,.354,.77);
    shape.quadraticCurveTo(.463,.32,.384,-.11);
    shape.quadraticCurveTo(.07,-.35,-.448,0);
    return new T.ExtrudeGeometry(shape,{depth:.18,bevelThickness:.11,bevelSize:.079,bevelSegments:4,curveSegments:9})
  }
  const earShape=earGeo();
  for(const s of [-1,1]){
    const ear=group(head);ear.position.set(.746*s,.594,-.17);ear.scale.x=s;
    add(ear,earShape,calico?s>0?dark:rust:fur);
    const inner=add(ear,earShape,peach,.062,.04,.275);inner.scale.set(.635,.667,.25);
    ears.push(ear);
    const eye=group(head);eye.position.set(.49*s,.023,faceZ(.49,.023));
    eye.rotation.y=s*.23;
    orb(eye,ink,0,0,0,.142,.182,.089);
    orb(eye,glint,-.037,.071,.083,.043);
    orb(eye,glint,.049,-.042,.078,.021);
    eyes.push(eye);
    const lid=curve(head,ink,[[-.135,0,0],[0,.057,.03],[.135,0,0]],.024);
    lid.position.copy(eye.position);lid.position.z+=.018;
    lid.rotation.copy(eye.rotation);closed.push(lid);
    const cheek=orb(head,peach,.76*s,-.20,faceZ(.76,-.2),.176,.075,.037);
    cheek.rotation.set(.16,.57*s,0);
    orb(head,bib,s*.187,-.28,.991,.29,.208,.139);
    curve(head,ink,[[0,-.26,1.14],[.086*s,-.339,1.136],[.18*s,-.345,1.132],[.25*s,-.292,1.129]],.019);
    for(let i=0;i<2;i++)curve(head,bib,[[.72*s,-.284-i*.084,.83],[1.09*s,-.25-i*.154,.70],[1.48*s,-.18-i*.247,.55]],.017)
  }
  orb(head,rose,0,-.19,1.13,.119,.079,.069);
  orb(head,ink,0,-.256,1.135,.02,.046,.02);
  const tail=group(body);tail.position.set(0,1.29,-1.64);
  const path=new T.CatmullRomCurve3([v(),v(.12,.42,-.59),v(.74,.88,-1.11),v(1.69,1.01,-1.21),v(2.19,1.33,-.82),v(2.22,1.72,-.455)]);
  const tube=new T.TubeGeometry(path,48,.235,12,false);
  tube.clearGroups();
  for(let i=0;i<8;i++)tube.addGroup(i*6*12*6,6*12*6,i===7?2:i%2);
  add(tail,tube,[calico?rust:fur,dark,bib]);orb(tail,bib,2.22,1.72,-.455,.235);
  root.visible=false;
  function pose(t,side,walk,settle,scratch,paw=0,nose=0,work=0,glance=0){
    const breath=.043*Math.sin(t*3.8),look=Math.sin(t*1.74);
    const shift=.22*(1-settle)+breath;
    body.position.y=shift-.13*settle-.09*work-.045*nose+.048*walk*Math.sin(18*t);
    body.rotation.x=-.145*settle+.064*scratch+.085*work+.038*nose;
    body.rotation.z=.057*walk*Math.sin(9*t)+.066*scratch*(paw?1:-1);
    const sniff=nose*(.5+.5*Math.cos(t*12.5));
    // The covered pile can reach 0.94 scene units. Nod about the neck and
    // keep the chin clear instead of translating the whole face into the pile.
    head.position.z=1.34-.23*work+.13*nose+.048*sniff;
    const freeY=2.226+.061*look-.087*settle-.42*work-.19*scratch;
    const neck=body.rotation.x;
    const sniffY=(2.28+.13*(1-sniff)-body.position.y+head.position.z*Math.sin(neck))/Math.cos(neck);
    head.position.y=mix(freeY,sniffY,nose);
    const tilt=-.78+.085*settle+.045*look+.725*work+.12*scratch+.985*nose+.112*sniff;
    const yaw=-side*(.42+.14*Math.sin(t*1.33))*(1-.90*work)*(1-nose);
    head.rotation.set(tilt,yaw+side*.78*glance+.09*nose*Math.sin(9*t),.06*Math.sin(2.4*t),'YXZ');
    tail.rotation.y=side*(.42+.25*Math.sin(3*t))+(side<0?-.65:0);
    tail.rotation.x=.11*Math.cos(t*3.1)-.06+.46*settle-.23*work;
    const blink=Math.max(0,Math.cos(3.14*(t-.22)))**68;
    for(let i=0;i<2;i++){
      ears[i].rotation.z=(i?1:-1)*(.037*Math.sin(3*t+i)+.128*blink);
      closed[i].visible=settle>.66;
      eyes[i].visible=!closed[i].visible;
      eyes[i].scale.y=1-.94*Math.max(blink,settle);
      const stride=walk*Math.sin(18*t+i*pi);
      const rake=i===paw?scratch:0;
      const swing=Math.sin(18*t+i*pi);
      legs[i].position.y=1.35+.22*walk*Math.max(0,swing)+.06*rake;
      legs[i].position.z=1.04+.16*stride+.18*work+.43*rake;
      legs[i].rotation.x=stride*.37-.09*work-.59*rake;
      legs[i].rotation.z=(i?-.15:.15)*rake;
      rear[i].position.z=-.18-.27*stride;
      rear[i].position.y=.265+.21*walk*Math.max(0,-swing);
    }
  }
  pose(0,1,0,0,0);
  return {root,pose}
}
