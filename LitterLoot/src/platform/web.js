const host={
  xhs:false,linear:true,ready:()=>Promise.resolve(),
  viewport:()=>Promise.resolve(null),
  load:()=>Promise.resolve().then(()=>localStorage.getItem('litterloot-web-v1')),
  save:s=>{localStorage.setItem('litterloot-web-v1',s);return Promise.resolve()},
  available:()=>!!window.DeviceMotionEvent&&window.isSecureContext!==false,
  automatic:()=>!!(navigator.maxTouchPoints&&host.available()&&!window.DeviceMotionEvent.requestPermission),
  start:async function(send){
    if(!this.available())throw Error('需在支持体感的安全页面打开');
    const api=window.DeviceMotionEvent;
    if(typeof api.requestPermission==='function'&&(await api.requestPermission())!=='granted')throw Error('未授权体感，可以用手势');
    const listener=e=>{
      const r=e.rotationRate,a=e.acceleration||{},deg=Math.PI/180;
      if(!r||!Number.isFinite(r.beta)||!Number.isFinite(r.gamma))return;
      const ang=((screen.orientation&&screen.orientation.angle)||window.orientation||0)*deg;
      const c=Math.cos(ang),s=Math.sin(ang);
      const data={x:(r.beta*c+r.gamma*s)*deg,y:(r.gamma*c-r.beta*s)*deg};
      if(Number.isFinite(a.x)&&Number.isFinite(a.y)){
        data.ax=a.x*c+a.y*s;data.ay=a.y*c-a.x*s;data.az=a.z;
      }
      send(data);
    };
    window.addEventListener('devicemotion',listener);
    return ()=>window.removeEventListener('devicemotion',listener);
  }
};

