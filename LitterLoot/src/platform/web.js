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
  canVibrate:()=>typeof navigator.vibrate==='function',
  vibrate(type,pattern){
    if(navigator.userActivation&&navigator.userActivation.hasBeenActive===false)return false;
    return navigator.vibrate(pattern)
  },
  stopVibration:()=>navigator.vibrate(0),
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
    // Project the gravity direction, not Euler angles, when the display rotates.
    // The top edge elevation is invariant under a turn about the phone's long axis.
    function elevation(x,y,z,angle){
      const [right,up]=screenPair(x,y,angle);
      return [Math.atan2(up,Math.hypot(right,z)),Math.atan2(-right,z)];
    }
    const orient=e=>{
      if(!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
      poseAngle=displayAngle();
      const b=e.beta*degrees,c=e.gamma*degrees;
      pose=elevation(-Math.cos(b)*Math.sin(c),Math.sin(b),Math.cos(b)*Math.cos(c),poseAngle);
    };
    const listener=e=>{
      const r=e.rotationRate,a=e.acceleration||{};
      if(!r||!Number.isFinite(r.beta)||(!Number.isFinite(r.gamma)&&!Number.isFinite(r.alpha)))return;
      const angle=displayAngle();
      // DeviceMotion rotationRate reports X/Y/Z as alpha/beta/gamma.
      // Keep the existing channels for learned dig strokes and shake tuning.
      const rate=screenPair(r.beta,r.gamma||0,angle);
      const tip=screenPair(r.alpha||0,r.beta,angle);
      const data={x:rate[0]*degrees,y:rate[1]*degrees,z:(r.alpha||0)*degrees,
        tipX:tip[0]*degrees,tipY:tip[1]*degrees,angle,pose:poseAngle===angle?pose:null};
      // When orientation is unavailable, cancel translation before using gravity.
      const gravity=e.accelerationIncludingGravity;
      if(!data.pose&&gravity&&[a.x,a.y,a.z,gravity.x,gravity.y,gravity.z].every(Number.isFinite)){
        const gx=gravity.x-a.x,gy=gravity.y-a.y,gz=gravity.z-a.z;
        const length=Math.hypot(gx,gy,gz),sign=gz<0?-1:1;
        if(length>8&&length<12)data.pose=elevation(gx*sign,gy*sign,gz*sign,angle);
      }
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
