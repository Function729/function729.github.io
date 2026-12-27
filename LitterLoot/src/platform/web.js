// Both rates and acceleration arrive in device coordinates. Project onto the
// displayed right/up axes once, leaving the canvas Y inversion to the aim code.
function screenPair(x,y,angle){
  switch((angle%360+360)%360){
    case 90:return [-y,x];
    case 180:return [-x,-y];
    case 270:return [y,-x];
    default:return [x,y];
  }
}
const motionKey='litterloot-web-motion-v2';
const host={
  makeMotion(game){
    let options;
    try{options=JSON.parse(localStorage.getItem(motionKey))}catch(e){}
    return new WebMotion(game,options);
  },
  remember(options){
    try{localStorage.setItem(motionKey,JSON.stringify(options));return true}catch(e){return false}
  },
  xhs:false,linear:false,ready:()=>Promise.resolve(),
  viewport:()=>Promise.resolve(null),
  load:()=>Promise.resolve().then(()=>localStorage.getItem('litterloot-web-v1')),
  save:s=>{localStorage.setItem('litterloot-web-v1',s);return Promise.resolve()},
  available:()=>!!window.DeviceMotionEvent&&window.isSecureContext!==false,
  automatic:()=>!!(navigator.maxTouchPoints&&host.available()&&!window.DeviceMotionEvent.requestPermission),
  start:async function(send){
    if(!this.available())throw Error('需在支持体感的安全页面打开');
    const api=window.DeviceMotionEvent;
    if(typeof api.requestPermission==='function'&&(await api.requestPermission())!=='granted')throw Error('未授权体感，可以用手势');
    const degrees=Math.PI/180;
    const displayAngle=()=>screen.orientation&&Number.isFinite(screen.orientation.angle)
      ?screen.orientation.angle:(window.orientation||0);
    let pose=null,poseAngle=null;
    // An optional absolute reference. A browser that withholds orientation
    // can still drive the same axes through rotationRate.
    const orient=e=>{
      if(!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
      poseAngle=displayAngle();
      pose=screenPair(e.beta*degrees,e.gamma*degrees,poseAngle);
    };
    const listener=e=>{
      const r=e.rotationRate,a=e.acceleration||{};
      if(!r||!Number.isFinite(r.beta)||!Number.isFinite(r.gamma))return;
      const angle=displayAngle();
      const rate=screenPair(r.beta,r.gamma,angle);
      const data={x:rate[0]*degrees,y:rate[1]*degrees,angle,pose:poseAngle===angle?pose:null};
      if(Number.isFinite(a.x)&&Number.isFinite(a.y)){
        const linear=screenPair(a.x,a.y,angle);
        data.ax=linear[0];data.ay=linear[1];data.az=a.z;
      }
      send(data);
    };
    window.addEventListener('deviceorientation',orient);
    window.addEventListener('devicemotion',listener);
    return ()=>{
      window.removeEventListener('devicemotion',listener);
      window.removeEventListener('deviceorientation',orient);
    };
  }
};
