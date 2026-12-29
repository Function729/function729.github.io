// Only the documented MiniTool container bridge is used by this build.
const host={
  xhs:true,linear:false,ver:0,
  ready:async function(){
    const x=window.xhs||{},api=x.miniTool;
    this.api=api;
    let args=x.launchOptions;
    if(!(args&&args.miniToolEnv&&args.miniToolEnv.buildVersion)&&api&&api.getLaunchOptions)args=await api.getLaunchOptions();
    const raw=Number(args&&args.miniToolEnv&&args.miniToolEnv.buildVersion);
    this.ver=Number.isSafeInteger(raw)?Math.floor(raw/1000):0;
  },
  has:function(version,methods){
    return !!(this.ver>=version&&this.api&&methods.every(k=>typeof this.api[k]==='function'));
  },
  canVibrate:function(){return this.has(9500,['vibrateShort'])},
  vibrate:function(type){return this.api.vibrateShort({type})},
  viewport:async function(){
    if(!this.has(9490,['getWindowInfo']))return null;
    const a=await this.api.getWindowInfo(),rect=a.safeArea||{},btn=a.menuButtons||{};
    const cap=btn.capsule&&btn.capsule.width?[btn.capsule]:[btn.back,btn.me,btn.share];
    const top=cap.reduce((n,b)=>b&&b.height>0?Math.max(n,b.bottom||0):n,rect.top||0);
    return {top:top,left:Math.max(rect.left||0,(a.gestureArea||{}).right||0),
      right:Math.max(0,(a.windowWidth||0)-(rect.right||a.windowWidth||0)),
      bottom:Math.max(0,(a.windowHeight||0)-(rect.bottom||a.windowHeight||0))};
  },
  load:async function(){
    if(!this.has(9460,['getStorage','setStorage']))throw Error('存档未连接');
    const result=await this.api.getStorage({key:'litterloot-xhs-v1'});
    if(!result||!('data' in result))throw Error('缺少读取结果');
    return result.data;
  },
  save:async function(s){
    if(!this.has(9460,['setStorage']))throw Error('存档不可写');
    const result=await this.api.setStorage({key:'litterloot-xhs-v1',data:s});
    if(!result||result.errMsg!=='setStorage:ok')throw Error('未确认写入');
  },
  available:function(){
    return this.has(9500,['startGyroscope','stopGyroscope','onGyroscopeChange','offGyroscopeChange']);
  },
  automatic:function(){return this.available()},
  start:async function(send){
    if(!this.available())throw Error('当前容器无法读取陀螺仪');
    const a=this.api,listener=r=>{
      if(r&&Number.isFinite(r.x)&&Number.isFinite(r.y))send({x:r.x,y:r.y});
    };
    a.onGyroscopeChange(listener);
    try{await a.startGyroscope({interval:'ui'})}catch(err){a.offGyroscopeChange(listener);throw Error('体感启动失败，可用手势')}
    return ()=>{a.offGyroscopeChange(listener);return a.stopGyroscope()};
  }
};
