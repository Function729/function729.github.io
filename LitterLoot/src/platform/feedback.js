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
    let type='medium',pattern=52;
    switch(name){
      case 'sand':type='light';pattern=24;break;
      case 'drop':type='heavy';pattern=76;break;
      case 'paid':type='heavy';pattern=[60,68,80];break;
      case 'contact':break;
      case 'test':pattern=[160,110,180];break;
      default:return
    }
    const length=io.xhs?45:Array.isArray(pattern)?pattern.reduce((sum,n)=>sum+n,0):pattern;
    const failed=()=>{if(onTestError)onTestError()};
    try{
      const answer=io.vibrate(type,pattern);
      if(answer===false){failed();return}
      if(answer&&typeof answer.then==='function')Promise.resolve(answer).catch(failed);
      activeUntil=time+length;
      next=time+Math.max(length,name==='sand'?185:150);
      quietUntil=io.xhs?time+(name==='sand'?60:90):activeUntil+40;
      return answer===true
    }catch(e){failed()}
  }
  return {supported,pulse,stop,ignoreAcceleration:()=>now()<quietUntil}
}
const feedback=makeFeedback(host,()=>performance.now());
function vibrationOn(){return !!normal&&normal.haptics!==false}
function tryVibration(){
  if(!feedback.supported())return toast('当前环境不支持震动');
  if(suspended||document.hidden)return toast('回到游戏前台后再试');
  if(!host.xhs&&navigator.userActivation&&navigator.userActivation.hasBeenActive===false)return toast('请先点一下游戏，再试震');
  const accepted=feedback.pulse('test',true,true,()=>toast(host.xhs?'未能触发，请检查设备震动设置':'试震被拒绝，请用浏览器直接打开',3));
  if(!host.xhs&&accepted)toast('已发送双震，没感觉请检查系统振动和勿扰',4)
}
function toggleVibration(){
  if(!feedback.supported())return toast('当前环境不支持震动');
  normal.haptics=!vibrationOn();notes.change(normal);
  if(normal.haptics)tryVibration();else feedback.stop()
}
