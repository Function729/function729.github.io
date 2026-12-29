// Distances are in scoop space until the item leaves the rail. Measure the
// real geometry once, including the curl on top and the lumps on the sides.
function pourGuide(T,models){
  const point=new T.Vector3();
  const bounds=models.map(root=>{
    const center=new T.Box3().setFromObject(root,true).getCenter(new T.Vector3());
    let radius=0,width=0;
    root.traverse(child=>{
      if(!child.isMesh)return;
      const attr=child.geometry.attributes.position;
      for(let i=0;i<attr.count;i++){
        point.fromBufferAttribute(attr,i).applyMatrix4(child.matrixWorld).sub(center);
        radius=Math.max(radius,point.length());
        width=Math.max(width,Math.hypot(point.x,point.z))
      }
    });
    return {center,radius,width}
  });
  const sizeOf=(m,slot)=>(m.startN===1?1.51:1.02)*mix(.84,1.12,((slot.a.mm||70)-20)/100);
  function clearance(m){
    // Once rolled 90 degrees, local +Y points across the opening. Offset the
    // grip by this much so the entire load clears the rail over the bucket axis.
    let radius=0;
    for(const slot of m.hand)radius=Math.max(radius,sizeOf(m,slot)*bounds[slot.a.k].radius);
    return (m.p.gear[1]?.93:.63)+.12+radius
  }
  function release(m,slot,grip,obj,free,clear){
    const i=slot.slot,side=m.side,t=m.age;
    const shape=bounds[slot.a.k],size=obj.scale.x;
    // A hard shake can remove the last slot. Centre the remaining items
    // and fan them apart once they are clear of the tray.
    const count=m.hand.length;
    const rank=count===1?0:i===2?2:side>0?1-i:i;
    const maxRadius=clear-(m.p.gear[1]?.93:.63)-.12;
    const spacing=Math.min(1.48,2*maxRadius+.025);
    const lane=(rank-(count-1)*.5)*spacing;
    const delay=rank*.033,exit=.335+delay;
    const slide=ease((t-.018-delay)/.20),lift=ease((t-.085-delay)/.15);
    const roll=ease((t-.235-delay)/.10);
    const stop=1.23-size*shape.width;
    // Move the centre, not the mesh origin at its base. Do not cross the side
    // wall until the lowest point is above the lip, even on the deep scoop.
    const pivot=point.copy(shape.center).multiplyScalar(size).applyQuaternion(obj.quaternion);
    const center=obj.position.add(pivot);
    center.x=mix(mix(center.x,side*stop,slide),side*1.48,roll);
    center.y=mix(center.y,clear,lift);
    center.z=mix(center.z,clamp(lane,-.55,.55),slide);
    center.z=mix(center.z,lane,.60*ease((lift-.65)/.35)+.40*roll);
    if(t<exit){center.sub(pivot);return}

    // Exact release pose is fixed after .335 s. Sampling by age also works
    // when a slow frame skips past the instant of release.
    obj.visible=false;free.visible=true;
    const f=clamp((t-exit)/(.60-exit),0,1),scale=grip.scale.x*size;
    free.position.copy(center).applyMatrix4(grip.matrixWorld);
    const floor=-.85+shape.radius*scale;
    free.position.y=mix(free.position.y,floor,.37*f+.63*f*f);
    free.quaternion.copy(grip.quaternion).multiply(obj.quaternion);
    free.rotateX(.84*f);free.rotateZ(-side*1.85*f);
    free.scale.setScalar(scale);
    free.position.sub(point.copy(shape.center).multiplyScalar(scale).applyQuaternion(free.quaternion))
  }
  return {sizeOf,clearance,release}
}
