// Haptics follow accepted actions only. Never wait for a platform response
// inside the game loop or feed a motor impulse back to the shake detector.
function makeFeedback(io,now){
  let next=0,quietUntil=0,activeUntil=0;
  function supported(){
    try{return io.canVibrate()}catch(e){return false}
  }
  function stop(){
    if(activeUntil>now()&&io.stopVibration){
      try{io.stopVibration()}catch(e){}
    }
    activeUntil=quietUntil=next=0
  }
  function pulse(name,enabled,visible,onTestError){
    if(!enabled||!visible||!supported())return;
    const time=now();
    if(time<next&&name!=='test')return;
    let type='medium',pattern=26;
    switch(name){
      case 'sand':type='light';pattern=12;break;
      case 'drop':type='heavy';pattern=40;break;
      case 'paid':type='heavy';pattern=[24,45,38];break;
      case 'contact':break;
      case 'test':pattern=38;break;
      default:return
    }
    next=time+(name==='sand'?185:150);
    const failed=()=>{if(onTestError)onTestError()};
    try{
      const answer=io.vibrate(type,pattern);
      if(answer===false){failed();return}
      if(answer&&typeof answer.then==='function')Promise.resolve(answer).catch(failed);
      activeUntil=time+(name==='paid'?107:45);
      quietUntil=time+(name==='sand'?60:90)
    }catch(e){failed()}
  }
  return {supported,pulse,stop,ignoreAcceleration:()=>now()<quietUntil}
}
const feedback=makeFeedback(host,()=>performance.now());
function vibrationOn(){return !!normal&&normal.haptics!==false}
function tryVibration(){
  if(!feedback.supported())return toast('当前环境不支持震动');
  feedback.pulse('test',true,!suspended&&!document.hidden,()=>toast('未能触发，请检查设备震动设置'))
}
function toggleVibration(){
  if(!feedback.supported())return toast('当前环境不支持震动');
  normal.haptics=!vibrationOn();notes.change(normal);
  if(normal.haptics)tryVibration();else feedback.stop()
}
