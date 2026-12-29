(function(){
'use strict';
const appVersion="v0.1.1";
// Rules have no rendering, storage or platform dependency. Coordinates are fractions of the accessible sand bed.
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const names=['卷卷便便','圆圆尿团','黄金便便','爱心尿团'];
const sands=['豆腐砂','水晶砂'];
const min=60000, trialTime=100*86400000;
function waitTime(random){return (15+Math.floor(random()*16))*min}
function fresh(now,random){
  return {version:1,coins:0,clean:0,seen:[false,false,false,false],count:[0,0,0,0],
    gear:[0,0,0,0],owned:[false,false,false,false],first:true,seq:3,
    pile:[{id:1,k:0,x:.43,y:.51},{id:2,k:1,x:.74,y:.27},{id:3,k:0,x:.23,y:.79}],
    since:now,next:now+waitTime(random),last:now,fed:false};
}
function valid(p){
  return !!p&&p.version===1&&['last','since','next','coins','clean','seq'].every(k=>Number.isSafeInteger(p[k])&&p[k]>=0)
    &&['gear','owned','seen','count'].every(k=>Array.isArray(p[k])&&p[k].length===4)
    &&p.gear.every((x,i)=>x===0||x===1&&p.owned[i])&&p.count.every(x=>Number.isInteger(x)&&x>=0)
    &&p.seen.concat(p.owned).every(x=>typeof x==='boolean')&&Array.isArray(p.pile)&&p.pile.length<=5
    &&typeof p.fed==='boolean'&&typeof p.first==='boolean'&&p.pile.every(a=>a&&a.id>0&&a.id<=p.seq&&Number.isInteger(a.id)&&Number.isInteger(a.k)&&a.k>=0&&a.k<4&&Number.isFinite(a.x)&&Number.isFinite(a.y)&&a.x>=0&&a.x<=1&&a.y>=0&&a.y<=1)
    &&new Set(p.pile.map(a=>a.id)).size===p.pile.length;
}
function spawn(p,r){
  let x,y;
  for(let n=0;n<40;n++){
    x=.1+r()*.8;y=.11+r()*.78;
    if(p.pile.every(a=>Math.hypot(a.x-x,a.y-y)>.18))break;
  }
  const k=r()<.25?2+p.gear[0]:Math.floor(r()*2);
  p.pile.push({x,y,k,id:++p.seq});
}
function catchup(p,now,r){
  now=Math.max(now,p.last);
  const old=p.pile.length;
  while(p.next&&p.next<=now&&p.pile.length<5){
    spawn(p,r);p.since=p.next;p.next+=waitTime(r);p.fed=false;
  }
  if(p.pile.length>=5)p.next=0;
  p.last=now;
  return p.pile.length-old;
}
function preset(now,kind){
  const p=fresh(now,()=>.5);
  if(kind==='full')return p;
  p.first=false;p.seq=3;p.coins=18;p.owned=[true,true,true,true];p.gear=[0,1,0,0];
  p.pile=[{x:.43,y:.51,k:0,id:1},{x:.54,y:.52,k:0,id:2},{x:.322,y:.408,k:3,id:3}];
  if(kind==='empty'){p.pile=[];p.seen=[true,true,true,true]}
  return p;
}
class Match{
  constructor(p,random,event,relax){
    this.p=p;this.rand=random||Math.random;this.emit=event||function(){};this.relax=!!relax;
    this.x=.43;this.y=.51;this.time=0;this.nextShake=0;this.hint='';this.reset();
  }
  reset(){
    this.hand=[];this.dust=0;this.wobble=0;this.roll=0;this.released=false;this.lock=null;
    this.side=1;this.tilt=0;this.turn=0;this.empty=false;this.phase('aim');
  }
  phase(mode){this.mode=mode;this.age=0;this.emit('phase',mode)}
  changed(){if(!this.relax)this.emit('save')}
  say(t){this.emit('hint',t)}
  arrive(now){
    if(this.relax)return;
    const n=catchup(this.p,now,this.rand);
    if(n){this.changed();this.emit('visit',n)}
  }
  feed(now){
    this.arrive(now);
    const p=this.p;
    if(this.relax||!p.next||p.fed)return false;
    const delta=Math.min(3*min,Math.max(0,p.next-Math.max(p.since+15*min,p.last+min)));
    p.next-=delta;p.fed=true;
    this.changed();this.emit('fed',delta);return true;
  }
  equip(i,v,now){
    if(this.mode!=='aim')return '请先完成这一铲';
    this.arrive(now);
    const p=this.p;
    if(v&&!p.owned[i]){
      if(this.relax)return '在日常模式解锁后就能试用';
      if(i!==0)return ['','成功清理 1 团解锁','累计清理 3 团解锁','发现 2 种铲出物解锁'][i];
      if(p.coins<6)return '还差 '+(6-p.coins)+' 枚猫爪币';
      p.coins-=6;p.owned[0]=true;this.changed();this.emit('award');
      return '水晶砂已收录，清空后可换上';
    }
    if(i===0&&!this.relax&&p.pile.length)return '还有 '+p.pile.length+' 团，清理干净再换砂';
    if(p.gear[i]===v)return '正在使用';
    p.gear[i]=v;this.changed();this.emit('equip',i);return '';
  }
  move(x,y,assist){
    if(this.mode!=='aim')return;
    this.x=clamp(x,.035,.965);this.y=clamp(y,.04,.96);this.lock=null;
    if(assist){
      const a=this.near(.115)[0];
      if(a){this.x=a.x;this.y=a.y;this.lock=a.id}
    }
  }
  near(radius){
    const dist=a=>Math.hypot(this.x-a.x,(this.y-a.y)*.93);
    return this.p.pile.filter(a=>dist(a)<=radius).sort((a,b)=>dist(a)-dist(b));
  }
  get sieveRate(){return this.p.gear[1]? .196:.285}
  get digProgress(){return this.mode==='dig'?clamp(this.age/this.digTime,0,1):0}
  discovered(){if(this.p.seen.filter(Boolean).length>=2)this.p.owned[3]=true}
  scoop(duration=.50){
    if(this.mode!=='aim')return false;
    const p=this.p,wide=p.gear[1],cap=wide?3:1;
    let group=this.near(wide? .222:.154).slice(0,cap);
    if(this.relax){
      const known=[0,1,2,3].filter(k=>p.seen[k]);if(!known.length)return false;
      group=[];const n=1+Math.floor(this.rand()*cap);
      for(let i=0;i<n;i++)group.push({id:i+100,k:known[Math.floor(this.rand()*known.length)],x:this.x,y:this.y});
    }else if(p.first&&p.pile.length){
      if(!group.length){const a=p.pile[0];a.x=this.x;a.y=this.y;group=[a]}
      p.first=false;
    }
    // Remain in the persistent bed until actually deposited. Closing the page never loses a clump.
    this.hand=group.map((a,i)=>({a,slot:i,open:false,threshold:.39-i*.115}));
    if(this.prepareHand)this.prepareHand();
    this.digTime=duration;this.startN=this.hand.length;this.dust=1;this.empty=!group.length;
    this.wobble=0;this.roll=0;this.nextShake=this.time+duration-.06;this.phase('dig');this.emit('scoop');this.changed();return true;
  }
  shake(power,dir){
    if(this.mode!=='sift'||this.time<this.nextShake)return false;
    this.nextShake=this.time+.105;
    const wide=this.p.gear[1],crystal=this.p.gear[0],hard=power>(wide?1.87:1.55);
    this.wobble=dir*clamp(power,.45,2.4);
    if(hard&&this.hand.length){
      this.roll+=wide? .63:.73;
      if(this.roll>=1||power>2.65){
        const lost=this.hand.pop();this.roll=.12;
        this.emit('drop',lost.a);
        this.say('掉回砂盆啦 · 轻一点抖');
      }else this.say('快滑落了，轻轻抖');
    }else this.roll=Math.max(0,this.roll-.16);
    const off=this.sieveRate*(crystal? .77:1)*clamp(power,.53,1.08)*(hard? .48:1);
    this.dust=Math.max(0,this.dust-off);this.emit('sand',{dir,off,crystal});
    const newItems=[];
    for(const slot of this.hand){
      if(!slot.open&&this.dust<=slot.threshold){
        slot.open=true;
        const k=slot.a.k;
        if(!this.relax&&!this.p.seen[k]){
          slot.firstSeen=true;this.p.seen[k]=true;newItems.push(names[k]);
        }
      }
    }
    if(newItems.length){
      this.discovered();
      this.changed();this.emit('found',newItems);
    }
    if(this.dust<.00001){this.dust=0;this.phase('reveal')}
    return true;
  }
  pour(dir){
    if(this.mode!=='tip')return false;
    this.side=dir<0?-1:1;this.phase('pour');this.emit('pour');return true;
  }
  deposit(){
    if(this.released)return;
    this.released=true;
    const p=this.p,ids=new Set(this.hand.map(a=>a.a.id));
    if(this.relax){this.emit('paid',{reward:0,n:this.hand.length,relax:true});return}
    const items=p.pile.filter(a=>ids.has(a.id));
    let reward=0;
    for(const a of items){
      p.count[a.k]++;p.clean++;reward+=a.k>=2?8:3;
    }
    p.coins+=reward;p.pile=p.pile.filter(a=>!ids.has(a.id));
    if(!p.next){p.since=p.last;p.next=p.last+waitTime(this.rand);p.fed=false}
    const unlock=!p.owned[1]&&p.clean>=1;
    if(p.clean>=1)p.owned[1]=true;
    if(p.clean>=3)p.owned[2]=true;
    this.changed();this.emit('paid',{reward,n:items.length,unlock});
  }
  step(dt){
    this.time+=dt;this.age+=dt;
    this.wobble*=Math.exp(-dt*5.7);this.roll=Math.max(0,this.roll-dt*.42);
    const t=this.age;
    switch(this.mode){
      case 'dig':
        if(t-dt<this.digTime*.32&&t>=this.digTime*.32)this.emit('contact');
        if(t>=this.digTime)this.phase('sift');
        break;
      case 'reveal':
        if(t>.73){
          if(this.hand.length)this.phase('pan');
          else{this.say(this.empty?'只有干净的砂，再找一找':'再把它铲起来吧');this.reset()}
        }break;
      case 'pan':this.turn=ease(t/.62);if(t>=.62){this.turn=1;this.phase('tip')}break;
      case 'pour':if(t>.61)this.deposit();if(t>1.12)this.phase('back');break;
      case 'back':this.turn=1-ease(t/.55);if(t>.55)this.reset();break;
    }
  }
}
;
// One pending snapshot. A failed read must never become permission to replace a save.
function timed(task,ms){
  let timer;
  return Promise.race([Promise.resolve().then(task),new Promise((yes,no)=>{
    timer=setTimeout(()=>no(Error('timeout')),ms);
  })]).then(v=>{clearTimeout(timer);return v},e=>{clearTimeout(timer);throw e});
}
function unpack(s){
  if(s==null||s==='')return null;
  const p=typeof s==='string'?JSON.parse(s):s;
  if(!valid(p))throw Error('存档版本不匹配');
  return p;
}
function combine(old,session){
  if(!old)return session;
  // Failed-load sessions start with zero balance, no achievements and a temporary bed.
  // Keep the original bed and its clock. Carry over only discoveries and earned rewards.
  old.coins+=session.coins+(old.owned[0]&&session.owned[0]?6:0);
  old.clean+=session.clean;
  for(let i=0;i<4;i++){
    old.count[i]+=session.count[i];old.seen[i]=old.seen[i]||session.seen[i];
    old.owned[i]=old.owned[i]||session.owned[i];
    if(session.gear[i]&&i>0)old.gear[i]=1;
  }
  old.first=old.first&&session.first;
  if(session.catNames)old.catNames=Object.assign({},old.catNames,session.catNames);
  if(session.adopted)old.adopted=Object.assign({},old.adopted,session.adopted);
  if(typeof session.haptics==='boolean')old.haptics=session.haptics;
  if(Array.isArray(session.best)){
    old.best=old.count.map((_,i)=>Math.max(Number(old.best&&old.best[i])||0,session.best[i]||0))
  }
  if(old.clean>=3)old.owned[2]=true;
  if(old.seen.filter(Boolean).length>=2)old.owned[3]=true;
  return old;
}
class Notebook{
  constructor(io){
    this.io=io;this.state='loading';this.pending='';this.busy=false;this.delay=0;this.failures=0;
  }
  async read(){
    try{
      const data=unpack(await timed(()=>this.io.load(),1800));
      this.state='ok';return data;
    }catch(err){this.state='unread';this.later();return null}
  }
  later(){
    this.delay=Date.now()+Math.min(60000,4000*Math.pow(2,this.failures++));
  }
  change(p){
    if(this.state==='unread'||this.state==='loading')return;
    this.pending=JSON.stringify(p);this.flush();
  }
  async flush(){
    if(!this.pending||this.busy||Date.now()<this.delay)return;
    const value=this.pending;
    this.busy=true;this.pending='';
    try{
      await this.io.save(value);this.state='ok';this.delay=0;this.failures=0;
    }catch(err){
      this.pending=this.pending||value;this.state='unsaved';this.later();
    }
    this.busy=false;if(this.pending)this.flush();
  }
}
;
// Rates in radians/s. Match and pointer implementation consume the same actions.
class Motion {
  constructor(game){
    this.game=game;this.travel=false;this.flip=1;this.sensitivity=1;this.stats={};this.clear();
  }
  clear(){
    this.last=0;this.state='';this.recenter();
  }
  recenter(){
    this.pitch=0;this.bank=0;this.arm=0;this.settle=0;this.sign=0;this.peak=0;
    this.dx=0;this.dy=0;this.pendingX=0;this.pendingY=0;this.goalX=this.game.x;this.goalY=this.game.y;this.push=0;this.cross=0;this.pos=0;this.idle=0;this.started=0;
  }
  frame(o,now){
    const game=this.game,dt=clamp((now-this.last)/1000,.008,.105);
    if(game.mode!==this.state||now-this.last>340){
      this.recenter();this.state=game.mode;this.started=now;
    }
    this.last=now;
    const gain=this.sensitivity, pitch=o.x*this.flip,roll=o.y,raw=Math.max(Math.abs(roll),Math.abs(pitch));
    const linear=o.ax!=null&&o.ay!=null;
    const accel=linear?Math.hypot(o.ax,o.ay,o.az||0):0;
    this.stats={x:pitch,y:roll,linear,accel,rate:Math.round(1/dt)};
    const span=now-this.started;
    if(game.mode==='aim'){
      // Brief forward pulse followed by wrist dip and reverse. Gyro-only clients can use the wrist alone.
      if(linear&&o.ay*gain>1.3)this.push=now+430;
      if(this.arm){
        if(now>this.arm){this.recenter();this.started=now;return}
        this.pos+=Math.min(0,pitch)*dt;
        if(pitch*gain>.48&&this.pos*gain<-.033){
          game.scoop();this.arm=0;
        }
        return;
      }
      if(span>160&&pitch*gain<-(this.push>now? .64:1.04)){
        this.pos=pitch*dt;this.arm=now+800;return;
      }
      if(this.travel&&linear){
        // Short integration windows with damping, never assume a position sensor.
        const impulse=v=>Math.abs(v)<.25?0:clamp(v,-6,6);
        this.dx=clamp(this.dx+impulse(o.ax)*dt,-.7,.7)*Math.exp(-dt*2.7);
        this.dy=clamp(this.dy+impulse(o.ay)*dt,-.7,.7)*Math.exp(-dt*2.7);
        if(accel<.30){this.idle+=dt;if(this.idle>.105)this.dx=this.dy=0}else this.idle=0;
        // Hold a possible push briefly. A confirmed dig discards it, a normal move is released smoothly.
        this.pendingX=clamp(this.pendingX+this.dx*dt*gain*3.2,-.55,.55);
        this.pendingY=clamp(this.pendingY-this.dy*dt*gain*3.2,-.55,.55);
        if(this.push<now){
          const dx=clamp(this.pendingX,-dt*2,dt*2),dy=clamp(this.pendingY,-dt*2,dt*2);
          if(dx||dy)game.move(game.x+dx,game.y+dy,false);
          this.pendingX-=dx;this.pendingY-=dy;
        }
      }else{
        const integrate=(v,k)=>clamp((v+(Math.abs(k)>.028?k*dt:0))*Math.exp(-dt*.63),-.55,.55);
        this.pitch=integrate(this.pitch,pitch);this.bank=integrate(this.bank,roll);
        const speed=v=>Math.sign(v)*Math.max(0,Math.abs(v)-.054)*gain*2.75;
        const vx=speed(this.bank),vy=speed(this.pitch);
        if(vx||vy){
          if(!game.lock){this.goalX=game.x;this.goalY=game.y}
          this.goalX=clamp(this.goalX+vx*dt,.035,.965);this.goalY=clamp(this.goalY+vy*dt,.04,.96);
          game.move(this.goalX,this.goalY,true);
        }
      }
    }else if(game.mode==='sift'&&span>100){
      const rotational=roll*gain,side=linear?o.ax*gain*.30:0;
      const signal=Math.abs(rotational)>Math.abs(side)?rotational:side;
      const s=Math.sign(signal);
      if(Math.abs(signal)>.54){
        if(s!==this.sign||now-this.cross>440){
          if(this.sign&&now-this.cross<440)game.shake(clamp(this.peak/1.53,.61,3.2),this.sign);
          this.cross=now;this.sign=s;this.peak=Math.abs(signal);
        }else this.peak=Math.max(this.peak,Math.abs(signal));
      }else if(this.sign&&now-this.cross>85){
        game.shake(clamp(this.peak/1.53,.61,3.2),this.sign);
        this.sign=0;this.peak=0;
      }
    }else if(game.mode==='tip'){
      if(this.settle<.11){
        this.settle=raw<.64?this.settle+dt:0;return;
      }
      this.pos=clamp(this.pos+roll*dt,-1.2,1.2);
      if(raw<.08)this.pos*=Math.exp(-dt*.35);
      game.tilt=clamp(this.pos*gain,-.78,.78);
      if(Math.abs(this.pos)*gain>.62)game.pour(this.pos);
    }
  }
}
;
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
;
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
;
// Local vector drawing primitives. World units are independent of pixel density.
const canvas=document.getElementById('game'),screenCtx=canvas.getContext('2d',{alpha:false});
let g=screenCtx,W=390,H=760,U=1,S=1,C=195,B=375,D=600,density=1,clock=0;
const ink='#573328',cocoa='#84492f',ivory='#fff9e9',pink='#ff725c',teal='#35857d',pi=Math.PI;
function seed(k){return ()=>{k=(Math.imul(k,1664525)+1013904223)>>>0;return k/4294967296}}
function at(x,y,k=1,angle=0,ky=k){g.save();g.translate(x,y);g.rotate(angle);g.scale(k,ky)}
function end(){g.restore()}
function paint(fill,line,n=2,p){
  if(fill){g.fillStyle=fill;p?g.fill(p):g.fill()}
  if(line){g.strokeStyle=line;g.lineWidth=n;p?g.stroke(p):g.stroke()}
}
function path(d,fill,line,n){paint(fill,line,n,new Path2D(d))}
function oval(x,y,rx,ry,f,s,n){
  g.beginPath();g.ellipse(x,y,rx,ry,0,0,pi*2);paint(f,s,n)
}
function box(x,y,w,h,r,f,s,n){
  r=Math.min(w/2,h/2,r);g.beginPath();g.moveTo(x+r,y);
  g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);
  g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();paint(f,s,n)
}
function grad(y,z,...colors){
  const a=g.createLinearGradient(0,y,0,z);colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));return a
}
function txt(word,x,y,size,color=ink,bold=700,align='center',max=900,outline='',n=3){
  g.font=bold+' '+size+'px "Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif';
  g.textAlign=align;g.textBaseline='middle';
  if(outline){g.strokeStyle=outline;g.lineWidth=n;g.strokeText(word,x,y,max)}
  g.fillStyle=color;g.fillText(word,x,y,max);
}
function paw(x,y,k,color,a=0){
  at(x,y,k,a);path('M-8 4 Q0 -10 8 4 C14 15 3 10 0 10 C-3 10 -14 15 -8 4Z',color);
  for(let i=0;i<4;i++){at(i*6.6-9.9,i===1||i===2?-8:-4,1,(i-1.5)*.37);oval(0,0,2.9,4,color);end()}end();
}
function star(x,y,k,c){
  at(x,y,k);path('M0 -12 Q2 -2 10 0 Q2 2 0 12 Q-2 2 -10 0 Q-2 -2 0 -12',c);end()
}
function shadow(x,y,w,h){oval(x,y,w,h,'#73391625');oval(x,y,w*.8,h*.74,'#73391620')}
function coin(x,y,k=1){
  at(x,y,k);oval(0,2,12,12,'#dc8331',ink,2);oval(0,0,12,12,'#ffde65',ink,2);
  oval(0,0,8.5,8.5,'#ffba39','#fff497',1.5);paw(0,0,.49,'#b96421',-.35);end();
}
function item(k,x,y,size,angle=0){
  at(x,y,size,angle);
  const a=k===2?'#ffcd36':'#ab6136',b=k===2?'#db8528':'#7a3d27',c=k===2?'#fff589':'#e4985c';
  if(k===0||k===2){
    path('M-18 17C-28 15 -28 6 -19 2 Q-22 -8 -9 -12 Q-2 -15 -6 -24 Q9 -24 13 -11 Q23 -8 20 2 C29 10 23 19 14 19 Q0 21 -18 17Z',grad(-20,17,c,a,b),ink,2.5);
    path('M-19 2 Q-12 8 11 3 M13 -11 Q10 -7 -5 -8',null,b,3);
    path('M-13 -2 l3 -2 M-18 10 l3 2 M2 -17 l3 2',null,c,3);
  }else if(k===1){
    const r=seed(11);
    path('M-20 1Q-25 -9 -15 -12Q-12 -22 -3 -20Q10 -23 13 -14Q25 -10 20 0Q26 10 13 14Q6 24 -4 18Q-19 21 -18 11Q-26 8 -20 1Z',grad(-20,18,'#fff2bb','#eebc69','#cf8c43'),ink,2.5);
    for(let i=0;i<28;i++)oval((r()-.5)*29,(r()-.5)*26,2,1.8,i%2?'#fff2bf':'#d99a51');
  }else{
    path('M0 21C-42 -5 -16 -32 0 -14C19 -33 39 -5 0 21',grad(-19,16,'#ffb6b1','#ff657d','#d94569'),ink,2.5);
    path('M-16 -6 Q-15 -12 -10 -12',null,'#fff0cc',3);
  }
  if(k>=2){star(18,-16,.71,'#fff79a');star(-22,8,.50,ivory)}
  end();
}
function grains(count,cx,cy,rx,ry,crystal,key,k=1){
  const r=seed(key);
  for(let i=0;i<count;i++){
    const a=r()*pi*2,d=Math.sqrt(r()),x=cx+Math.cos(a)*rx*d,y=cy+Math.sin(a)*ry*d;
    const shade=r();
    at(x,y,k*(r()*.48+.74),r()*pi);
    if(crystal){
      path('M-4 -1 L-1 -4 L4 -1 L2 4 L-3 3Z',shade<.5?'#b8e4ed':shade<.75?'#8ebbe0':'#eefaff','#76a1ba',.6);
      path('M-4 -1 L-1 -4 L0 0 L-3 3Z','#ffffffaf');
    }else{
      box(-4,-1.7,8,3.8,1.8,shade<.35?'#e6bf8c':shade<.77?'#ffe9b9':'#fff8d8','#ce9d695e',.75);
      oval(-1,-.8,1.8,.5,'#ffffff8e')
    }
    end();
  }
}
function cat(alt,look,blink){
  at(0,0,1,-.045);
  const base=alt?'#fff1d7':'#ffb04e',stripe=alt?'#554041':'#db6d2d';
  const face='M-63 -16 Q-67 -63 -56 -64 Q-48 -66 -25 -45 Q0 -52 24 -45 Q48 -66 56 -64 Q67 -63 63 -16 C83 34 29 44 0 43 C-30 44 -82 34 -63 -16Z';
  path(face,grad(-56,39,base,base,alt?'#ead4b5':'#f59435'),ink,4);
  g.save();g.clip(new Path2D(face));
  if(alt){oval(-37,-31,39,47,'#ee9a40');oval(46,-26,45,38,stripe)}
  else path('M-24 -49 Q-14 -7 -9 -50 M-7 -50 Q0 1 7 -50 M11 -50 Q15 -10 26 -49',stripe);
  path('M-63 16 Q-17 20 -13 7 Q0 -8 14 7 Q22 20 63 16 L57 53 H-57Z','#fff2d6');
  for(const s of [-1,1]){
    at(0,0,s,0,1);path('M40 -39 Q55 -55 56 -51 L56 -26Z','#ff9985','#ac552e',1.8);
    path('M70 -11 Q29 -10 67 0 M71 2 Q35 5 68 13',stripe);
    end()
  }
  end();
  path(face,null,ink,4);
  for(const s of [-1,1]){
    oval(s*37,9,10,5,'#fc8476');
    if(blink)path('M'+(s*27-8)+' 0 q8 -8 16 0',null,ink,3.5);
    else{oval(s*26+look,-3,6.6,8.9,'#432c24');oval(s*26+look-2,-6,2.25,2.7,'#fff9e8')}
    at(s*53,11,s,0,1);path('M0 0 l21 -4 M1 5 l17 4',null,ink,2);end()
  }
  path('M-11 9 Q-5 17 0 8 Q5 17 11 9 M0 6 V9',null,ink,2.5);
  path('M-5 4 Q-6 0 0 1 Q6 0 5 4 L0 8Z','#aa5548',ink,1.5);end()
}
function paws(alt){
  for(const s of [-1,1]){
    at(s*55,-151,1,s*.13);
    oval(0,4,19,12,'#6d311544');box(-17,-14,34,26,13,alt?'#fff2d6':'#ffb251',ink,3);
    path('M-12 7 q11 -8 24 0 Q0 15 -12 7','#fff1d0');
    path('M-5 11 v-6 M5 11 v-6',null,ink,1.9);end()
  }
}
;
let floorCache,trays=[];
function layer(w,h,scale,draw){
  const el=document.createElement('canvas'),prior=g;
  el.width=Math.ceil(w*scale);el.height=Math.ceil(h*scale);
  g=el.getContext('2d');g.scale(scale,scale);g.lineCap=g.lineJoin='round';
  draw();g=prior;return el;
}
function floor(){
  if(!floorCache)floorCache=layer(W,H,Math.min(U,2),()=>{
    const r=seed(121);
    for(let i=0;i<H/70+1;i++){
      const y=i*70;
      for(let x=-r()*330;x<W;x+=344){
        box(x,y,344,70,3,grad(y,y+70,r()>.5?'#ffdcac':'#fbd6a3','#f2bf8d'),'#dfa373',1.8);
        box(x+1,y+1,342,3,1,'#ffe8bf');
        for(let l=0;l<13;l++){
          const left=x+6+r()*216;
          at(left,y+r()*60+6,.23+r()*.77);
          path('M0 0 Q38 -4 114 0 Q49 -2 0 2Z',r()>.6?'#ffffff49':'#c27c461f');end();
        }
      }
    }
    const a=g.createLinearGradient(0,H,W,0);
    a.addColorStop(0,'#e28d514d');a.addColorStop(.73,'#fffae143');a.addColorStop(1,'#ffebb0ad');
    box(0,0,W,H,0,a);
    for(let i=0;i<3;i++){
      at(C+45+i*177,0,1,.62);box(0,-450,151,H*2,0,'#fffada4d');end()
    }
    const shade=g.createRadialGradient(C,B,100,C,B,Math.max(H,W)*.71);
    shade.addColorStop(0,'#ffdbb600');shade.addColorStop(1,'#bb5d382e');box(0,0,W,H,0,shade);
  });
  g.drawImage(floorCache,0,0,W,H)
}
function plant(){
  shadow(3,29,79,49);
  oval(0,15,67,61,'#bf5f3b',ink,3);oval(0,5,72,61,'#ffad72',ink,3);
  oval(0,4,62,52,'#855036',ink,3);
  for(let i=0;i<11;i++){
    at(0,1,i<6?1:.77,i*2.39);
    path('M0 -1 C-48 -22 -21 -75 4 -89 C26 -67 39 -26 0 -1Z',grad(-80,0,i%3?'#accc66':'#e0e482','#4b9669'),'#4c623b',3);
    path('M0 -1 Q-6 -33 4 -77 M-2 -41 l-10 -10 M-2 -31 l14 -11',null,'#588349',2);end()
  }
}
function food(){
  shadow(0,12,71,55);oval(0,8,68,53,'#bf5448',ink,3);oval(0,-1,64,50,'#ff8065',ink,3);
  oval(0,-3,54,41,'#ffe4bc',ink,2);oval(0,-3,47,36,'#aa5c42');
  const r=seed(5);
  for(let i=0;i<45;i++){
    const a=r()*6.28,d=Math.sqrt(r());
    at(Math.cos(a)*39*d,Math.sin(a)*31*d-6,1,r()*6);
    box(-7,-6,14,12,5,i%2?'#de9053':'#f7b258','#814228',1.8);box(-3,-3,6,2,1,'#ffce87');end()
  }
  paw(0,42,.86,'#fff2c6')
}
function yarn(){
  path('M-16 21 C-40 23 -78 62 -22 77 S9 135 -47 119 Q-78 102 -53 98 C-26 99 -56 162 -129 132',null,'#b65143',5);
  path('M-16 20 C-40 22 -78 61 -22 76 S9 134 -47 118 Q-78 101 -53 97 C-26 98 -56 161 -129 131',null,'#ff9585',2);
  shadow(0,21,48,31);oval(0,0,45,43,grad(-42,45,'#ffb0a2','#f7636d','#c54155'),ink,3);
  g.save();g.clip();for(let i=-35;i<45;i+=9){
    at(i,-6,1,-.38);path('M-6 -60 Q26 0 -5 54',null,'#c6444e',3);end()
  }
  for(let i=-40;i<6;i+=9){at(5,i);path('M-50 47 Q0 37 40 -32',null,'#c24451',11);path('M-50 45 Q0 35 40 -34',null,'#ff9186',7);end()}
  end();oval(0,0,45,43,null,ink,3)
}
function room(){
  const span=W/S/2;
  for(let i=0;i<5;i++){
    const x=span*.65+((i%2)*31)-i*18;
    paw(x,-296+i*47,.96,'#ba764045',.44);
    paw(-x-138,150-i*58,1.08,'#ba76404d',-.4)
  }
  at(0,8,1,-.035);
  box(-244,-189,488,392,92,'#994d3029');
  box(-244,-199,488,392,92,'#cd8551','#be774c',2);
  box(-244,-204,488,392,92,grad(-200,200,'#fff4d2','#ffebc2'),'#dc995e',3);
  g.setLineDash([6,8]);box(-234,-194,468,372,83,null,'#ecab71',3);g.setLineDash([]);
  for(let i=-7;i<=7;i++){box(-207,i*20,414,8,4,'#e4ad643b')}
  for(let i=-4;i<=4;i++)for(const s of [-1,1])box(s*248-12,i*24,24,11,5,'#ffebc0','#d29962',2);
  end();
  const side=span<250?292:Math.max(258,Math.min(394,span*.74));
  at(-side,-206,.99);plant();end();
  if(span>261){at(side-2,-123,.91,.26);yarn();end()}
  at(-side-6,114,.93,-.21);food();end();
  at(side+33,214,1.05);plant();end();
  for(let j=0;j<4;j++)paw(side-66+j*44,137-(j%2)*22,.94,'#94543042',1.11);
}
const shell='M-125 -161 H125 Q160 -161 166 -126 L192 101 Q199 145 151 149 H-151 Q-199 145 -192 101 L-166 -126 Q-160 -161 -125 -161Z';
const well='M-121 -139 H121 Q142 -139 146 -115 L170 99 Q174 127 143 127 H-143 Q-174 127 -170 99 L-146 -115 Q-142 -139 -121 -139Z';
function tray(blue,alt){
  const index=Number(blue)+alt*2;
  if(!trays[index])trays[index]=layer(420,364,Math.min(3,Math.max(1.7,S*U)),()=>{
    g.translate(210,172);
    const edge=alt?'#754665':'#335852',light=alt?'#ffc9df':'#b0f3db',dark=alt?'#bd6f9c':'#48aa98';
    at(0,17);path(shell,grad(-140,149,dark,light,dark),edge,4);end();
    path(shell,grad(-158,146,light,dark,light),edge,4);
    at(0,-1,.98,0,.974);path(shell,null,'#ffffff8e',4);end();
    path(well,dark,edge,3);
    g.save();g.clip(new Path2D(well));
    at(0,19);path(well,grad(-141,132,blue?'#8ebed8':'#d69f6c',blue?'#d9f5fc':'#fbe0ad',blue?'#d2edff':'#f8d7a4'),blue?'#7596a4':'#c98e55',2);
    g.clip(new Path2D(well));
    grains(2020,0,-12,237,192,blue,22,.86);
    end();end();path(well,null,edge,3);
    path('M-179 57 l-10 56 q-2 15 14 25 M129 -152 q23 0 27 26',null,'#ffffffa6',4);
    for(const s of [-1,1]){
      at(s*178,-7,1,-s*.11);box(-13,-32,26,64,10,dark,edge,3);
      box(-9,-32,18,59,8,light);box(-4,-23,8,42,4,edge);end()
    }
    box(-29,138,58,22,10,ivory,edge,2);paw(0,148,.65,dark);
    for(let i=-1;i<=1;i+=2)oval(i*16,149,2,2,dark)
  });
  g.drawImage(trays[index],-210,-172,420,364)
}
function mound(x,y,blue,active){
  at(x,y,1);
  oval(0,1,29,16,blue?'#639fbd55':'#a35b254a');
  oval(-2,-3,26,15,blue?'#acd6ed':'#ebbf89');
  oval(-2,-6,23,14,blue?'#e4faff':'#ffe8b7');
  grains(48,-2,-6,25,14,blue,13,.83);
  path('M-19 -13 q13 -11 29 -6 M-10 12 q16 4 28 -4',null,blue?'#689bb8':'#c48b51',2);
  if(!active)for(let i=0;i<3;i++){
    at((i-1)*7,-26+Math.sin(clock*3+i)*2,.66);
    path('M0 0 q-5 -4 0 -8 t0 -7',null,'#84552b99',2.8);end()
  }
  end()
}
function bin(){
  shadow(0,126,150,56);
  path('M-142 -27 L-112 133 Q-106 181 0 181 Q106 181 112 133 L142 -27Z',grad(-20,159,'#4e8d92','#9bdbcf','#5dbaba'),ink,4);
  for(let i=-2;i<=2;i++){at(i*41,117,1,i*.06);box(-6,-33,12,68,6,'#28676346');end()}
  oval(0,113,35,34,ivory,ink,3);paw(0,113,1.65,teal,-.24);
  oval(0,-114,144,76,'#57afa5',ink,4);oval(0,-117,132,64,'#94dfce',ink,3);
  oval(0,-114,112,49,'#65beb2');box(-40,-194,80,24,11,'#57afa5',ink,4);
  oval(0,-11,151,82,'#43867d',ink,4);oval(0,-25,151,82,'#a0eadc',ink,4);
  oval(0,-25,133,67,grad(-93,45,'#4e4b46','#2c292b'),ink,3);
  path('M-131 -43 Q-110 -75 -56 -80 M70 32 Q121 20 132 -5',null,'#fff3df59',4)
}
;
function shovel(deep){
  const edge=deep?'#41426b':'#843a2b',a=deep?'#888ad9':'#ef6551',b=deep?'#c5c6ff':'#ffb08c',c=deep?'#5457a0':'#c94d3b';
  box(-13,15,26,125,8,c,ink,3);box(-10,22,18,119,8,b);box(-2,33,12,100,6,a);
  box(-18,83,36,150,17,c,ink,3.8);box(-15,84,29,143,14,a);
  box(-10,90,7,98,4,b);oval(0,211,8,10,ivory,edge,2.4);oval(1,212,5,6,c);
  paw(1,116,.69,ivory);for(let i=0;i<3;i++)box(-8,152+9*i,16,4,2,c);
  const blade='M-50 -43 Q-60 -42 -58 -29 L-49 19 Q-45 44 -26 45 H26 Q45 44 49 19 L58 -29 Q60 -42 50 -43Z';
  at(0,0,deep?1.13:1);
  at(0,7);path(blade,c,ink,4);end();path(blade,grad(-42,45,b,a),ink,3.5);
  path('M-51 -31 H51 L39 17 Q37 32 19 32 H-19 Q-37 32 -39 17Z',grad(-30,32,a,c),edge,2.4);
  for(let i=-2;i<=2;i++){
    at(i*16,-3,1,i*.062);const len=44-Math.abs(i)*3;
    box(-4,-len/2+3,8,len,4,b);box(-4,-len/2,8,len,4,'#653c33',edge,1);
    box(-3,-len/2+4,6,len-5,3,'#ffecb9');end()
  }
  path('M-49 -38 H47 M-51 -24 l7 37 M-22 38 H12',null,'#ffe9c3',3);end()
}
const px=a=>(a.x-.5)*(252+a.y*44),py=a=>-99+a.y*203;
let swap=0,flakes=[],spills=[],pose={x:0,y:0,a:0,k:1},gleam=0;
function sprinkle(x,y,count,sign,c){
  for(let i=0;i<count;i++){
    const r=Math.random;
    flakes.push({x:x+r()*78-39,y:y+r()*23+7,vx:(r()-.5)*95+sign*56,vy:r()*85-18,
    c:c?(r()<.5?'#bce3ff':'#75b6d7'):(r()<.5?'#ffecc5':'#e7ae6b'),a:r()*6,t:0,life:.27+r()*.26})
  }
}
function tickArt(dt){
  swap=Math.max(0,swap-dt);gleam=Math.max(0,gleam-dt);
  flakes=flakes.filter(f=>{f.t+=dt;f.x+=f.vx*dt;f.vy+=dt*590;f.y+=f.vy*dt;f.a+=dt*5;return f.t<f.life});
  spills=spills.filter(f=>{
    f.t+=dt;if(f.t<.4)return true;
    sprinkle(px(f.a),py(f.a)-18,12,0,game.p.gear[0]);return false
  })
}
function drawBed(m){
  const p=m.p,blue=p.gear[0],alt=p.gear[2];
  if(host.xhs){
    at(0,-188+Math.sin(clock*2)*2,1.05);cat(p.gear[3],(m.x-.5)*8,clock%4.5>4.33);end();
  }
  tray(blue,alt);
  if(host.xhs)paws(p.gear[3]);
  if(swap>0){
    g.save();g.clip(new Path2D(well));
    if(swap>.55){
      at(0,(1.12-swap)*440);tray(1-blue,alt);end();
    }
    const y=swap>.55?-106+(1.12-swap)*440:110-swap*400;
    grains(254,0,y,175,46,swap>.55?!blue:blue,Math.floor(swap*30),1.25);
    end()
  }
  for(const a of p.pile){
    if(a.id===m.concealed||m.hand.some(h=>h.a.id===a.id)||spills.some(f=>f.a.id===a.id))continue;
    mound(px(a),py(a),blue,m.mode==='aim'&&m.near(.115)[0]===a)
  }
  if(m.mode==='aim'&&swap<=0){
    const x=px(m),y=py(m),on=m.near(p.gear[1]? .222:.154).length||m.relax;
    const ring=on?'#2a957f':'#a05a35';
    at(x,y,1+Math.sin(clock*4)*.04);
    for(let i=0;i<4;i++){
      at(0,0,1.05,i*pi/2);
      for(const q of [7,3.7]){
        g.beginPath();g.arc(0,0,p.gear[1]?41:32,-.46,.46);
        paint(null,q===7?ivory:ring,q)
      }end()
    }
    if(!on){oval(0,0,4,4,cocoa,ivory,2)}
    else{
      at(0,-47+Math.sin(clock*4)*3);
      path('M-10 -4 H10 L0 7Z',pink,ivory,3);end()
    }
    end()
  }
}
function showScoop(m){
  const mode=m.mode,t=m.age,ready=mode==='aim',dig=mode==='dig',p=m.p;
  let x=px(m)+44,y=py(m)+64+Math.sin(clock*3)*3,angle=-.565,k=.86;
  const lift=ready?0:dig?ease((m.digProgress-.46)/.54):mode==='back'?1-ease(t/.55):1;
  const press=dig?ease(m.digProgress/.43):ready&&motion.arm? .58:0;
  if(press){x-=39*press;y-=58*press;k-=.14*press}
  const travel=m.turn,release=mode==='pour'?ease(t/.45):0,w=m.wobble;
  x=mix(x,w*23,lift);y=mix(y,-10-71*travel+Math.abs(w)*-5+Math.sin(clock*3)*2,lift);
  angle=mix(angle,-.23+.085*w-.23*travel,lift);
  const flip=mode==='pour'?m.side*release*1.25:mode==='tip'?m.tilt:mode==='back'?m.side*1.25*lift:0;
  const align=host.xhs?0:ease(Math.abs(flip)/1.25);
  x-=Math.sign(flip)*38*align;
  k=mix(k,1.31,lift);
  if(swap){x+=ease(Math.min(1.12-swap,swap)*5)*164;y+=ease(Math.min(1.12-swap,swap)*5)*171}
  pose={x,y,a:angle,k};
  shadow(x+4,y+12+lift*64,k*53,k*29);
  const steep=dig&&!host.xhs?ease(m.digProgress/.32)*(1-ease((m.digProgress-.32)/.29)):0;
  at(x,y,k,angle);g.transform(Math.cos(flip),-.17*Math.sin(flip),0,1-.60*steep,0,0);
  shovel(p.gear[1]);
  if(dig&&press>.25)grains(50,0,-36,53,14,p.gear[0],28,1);
  const visible=!ready&&(!dig||m.digProgress>.37)&&!m.released&&mode!=='back';
  if(visible){
    const f=m.dust*(dig?ease((m.digProgress-.37)/.26):1);
    if(f>.03){
      oval(0,-6,51*Math.sqrt(f),33*Math.sqrt(f),p.gear[0]?'#b7ddf0':'#f2cd96');
      grains(Math.round(108*f),0,-6,51*Math.sqrt(f),33*Math.sqrt(f),p.gear[0],71,.85)
    }
    if(release<.45)for(let i=0;i<m.hand.length;i++){
      const slot=m.hand[i],xx=m.startN>1?[-24,24,0][slot.slot]:0,yy=m.startN>2&&slot.slot===2?14:-13;
      const a=slot.a;
      const size=m.startN>1? .72:.98;
      const slide=i===m.hand.length-1?m.roll*37:0;
      const progress=ease((slot.threshold+.35-f)/.35);
      if(progress>0){
        at(xx+slide+release*60*m.side,yy+12*(1-progress),size,w*.12);
        item(a.k,0,0,1);if(slot.open&&gleam>.02){star(18,-21,.89,ivory);star(-22,-7,.6,'#ffe45e')}end()
      }
      if(!slot.open){
        const cover=1-progress;at(xx,yy+progress*14,size,0,size*cover);
        oval(0,0,28,25,p.gear[0]?'#c9e6f4':'#fce0ac');grains(65,0,0,28,25,p.gear[0],a.id);end()
      }
    }
    if(f>.005){
      const amount=Math.round(124*f);
      grains(amount,0,m.hand.length?18:-3,51,m.hand.length?16:37,p.gear[0],5);
    }
  }
  end();
  if(release>=.45&&!m.released){
    for(let i=0;i<m.hand.length;i++){
      const v=clamp((t-.21-i*.042)/.30,0,1);
      const lane=(i-(m.hand.length-1)*.5)*21;
      const xx=host.xhs?m.side*(42+56*v-v*v*53)+i*21-21:mix(m.side*18+lane,lane*.72,ease(v));
      if(v<1)item(m.hand[i].a.k,xx,y+88*v*v,1.08*(1-v*.7),v*m.side*4)
    }
  }
  for(const f of spills){
    const v=f.t/.4;
    item(f.a.k,mix(f.x,px(f.a),v),mix(f.y,py(f.a),v)-Math.sin(v*pi)*46,1-v*.5,v*5)
  }
  for(const f of flakes){
    at(f.x,f.y,1,f.a);g.globalAlpha=Math.min(1,(f.life-f.t)*9);
    box(-4,-2,8,4,2,f.c,'#80523370',.7);end()
  }
}
function picture(){
  floor();
  at(C,B,S);
  const shift=game.turn*D;
  if(game.turn<.998){at(-shift,0);room();drawBed(game);end()}
  if(game.turn>.002){at(D-shift,0);bin();end()}
  if(game.visiting){
    const t=game.age,v=game.visitor;
    const h=game.visitPose,a=game.p.pile.find(a=>a.id===v.id)||{x:.4,y:.5};
    const dx=ease(t-catSeconds+1)-(1-ease(t)),side=a.x>.5?-1:1;
    const x=px(a),y=py(a),facing=side*Math.cos(pi*h.pivot);
    if(h.pit>.01)oval(x,y,29*h.pit,19*h.pit,'#6b381997');
    at(x+side*(66-21*h.pivot+9*h.sniff)+dx*320,y-Math.sin(pi*Math.abs(dx))*57-12*h.stride,.74);
    shadow(0,41,92,36);
    oval(0,10,73,51,v.kind?'#fff1d7':'#efa14b',ink,3);
    for(const s of [-1,1])oval(-facing*(57+22*h.scratch)+s*17,39+(s===1?5:-4),19,13,ivory,ink,2);
    at(-facing*46,-29+Math.cos(t*3)*4+(10+2.5*Math.cos(t*12.5))*h.sniff+10*h.scratch,1.03,.1*facing);
    cat(v.kind,-facing*3,h.down>.6);end();end()
  }else showScoop(game);
  end()
}
;
let hits=[],notice='',until=0,panel='',detail=0,book=0,tab=0;
function toast(message,length=2.2){notice=message;until=clock+length}
function hit(x,y,w,h,fn){hits.push({x,y,w,h,fn})}
function icon(label,x,y,k=1){
  at(x,y,k);
  switch(label){
    case '图鉴':
      box(-15,-12,30,27,4,'#c27b40',ink,2.4);
      path('M0 13 Q-5 9 -15 10 V-13 Q-7 -16 0 -12 Q7 -16 15 -13 V10 Q5 9 0 13Z','#ffe79b',ink,2.3);
      path('M0 -12 V12 M-11 -7 l7 1 M-11 -2 l6 1',null,ink,1.8);paw(8,0,.4,'#da713c');break;
    case '装备':
      at(0,0,1,-.73);box(-3,1,6,16,3,pink,ink,2.2);
      path('M-11 -15 H11 L9 -2 Q8 3 0 3 Q-8 3 -9 -2Z',pink,ink,2.5);
      path('M-5 -10 v7 M0 -10 v7 M5 -10 v7',null,ivory,2);end();break;
    case '喂食':at(0,1,.236);food();end();break;
    case '解压':case '日常':
      path('M-13 12 Q-20 1 -13 -14 L-5 -9 Q0 -11 6 -9 L14 -14 Q19 -1 13 12 Q0 18 -13 12Z','#ffba58',ink,2.5);
      path('M-10 2 q3 -4 6 0 M10 2 q-3 -4 -6 0 M-4 6 Q0 12 4 6',null,ink,2.1);break;
    case '设置':
      for(let i=0;i<4;i++){at(0,0,1,i*pi/4);box(-4,-16,8,32,2,ink);end()}
      oval(0,0,13,13,'#83cbbf',ink,2.5);oval(0,0,5,5,ivory,ink,2.2);break;
    case '暂停':box(-8,-9,6,18,2,ink);box(2,-9,6,18,2,ink);break;
    case '手机':at(0,0,1,-.28);box(-7,-12,14,24,3,'#9bddd1',ink,2);box(-3,7,6,2,1,ink);end();
      path('M-13 -6 q-3 5 0 9 M13 -3 q3 4 0 8',null,ink,2);break;
    case '关闭':path('M-7 -7 L7 7 M7 -7 L-7 7',null,ink,3);break;
    case '跳':path('M-9 -10 L5 0 -9 10 Z M10 -10 V10',null,ivory,3.5);break;
    case '上':path('M0 11 V-11 M-9 -2 L0 -11 9 -2',null,ivory,3.8);break;
    case '抖':path('M-14 0 H14 M-8 -7 L-15 0 -8 7 M8 -7 L15 0 8 7',null,ivory,3);break;
    case '倒':path('M-11 5 Q-11 -10 13 -4 M6 -12 L13 -4 6 4',null,ivory,3.5);break;
  }end()
}
function badge(x,y,w,h,fill=ivory,r=h/2,stroke=ink,depth=3){
  if(!host.xhs)return creamPlate(x,y,w,h,r,fill,depth);
  if(depth)box(x-w/2,y-h/2+depth,w,h,r,'#ae683e',stroke,2.35);
  box(x-w/2,y-h/2,w,h,r,fill,stroke,2.35)
}
function button(label,x,y,w,h,fn,style='',size=16){
  const main=style==='hot',green=style==='tea';
  badge(x,y,w,h,main?pink:green?'#388b80':style==='dim'?'#f0dfc8':ivory,Math.min(h/2,16),ink,2);
  txt(label,x,y+1,size,main||green?ivory:ink,750,'center',w-13);hit(x-w/2,y-h/2,w,h+3,fn)
}
function title(){
  const x=18,y=31;
  at(x,y,1,-.04);
  const a='今天铲到啥';
  for(let i=0;i<5;i++){
    at(i*26+12,i===2?-2:0,1,Math.sin(i*3+2)*.07);
    txt(a[i],0,4,27,'#9a552b',950,'center',36,ivory,8);
    txt(a[i],0,3,27,'#994727',950,'center',36,ink,5);
    txt(a[i],0,0,27,i<2?'#fff5cd':'#ff9956',950,'center',36,ink,4);
    end()
  }
  paw(147,0,.95,ink,.38);paw(147,0,.71,'#ffb74f',.38);end()
}
function overlay(){
  const m=game,p=m.p,mode=m.mode,home=!m.relax&&!trial;
  title();
  const modeName=m.relax?'解压中':trial?'试验盆':sands[p.gear[0]];
  const info=m.relax?'不计进度':p.pile.length>=5?'满盆啦':p.pile.length+' 团待清理';
  const stored=notes.state==='ok'?'':'  ·  临时';
  txt(modeName+'  ·  '+info+(home?stored:''),18,62,14,ink,700,'left',175);
  badge(W-91,30,83,32);coin(W-116,30,.89);txt(String(p.coins),W-76,31,17,ink,800,'center',45);
  badge(W-26,30,34,34);icon('暂停',W-26,30,.82);hit(W-47,8,46,45,()=>openPanel('pause'));
  const sensor=live?'体感开':waiting?'连接中':'开体感';
  badge(W-56,72,93,30,live?'#a6ebc6':ivory);icon('手机',W-84,72,.80);
  txt(sensor,W-45,73,14);hit(W-109,54,106,38,toggleMotion);
  if(trial)button('退出试验',66,94,93,31,leaveTrial,'tea',14);
  let caption='',action='',glyph='';
  if(mode==='aim'){
    caption=live?(motion.arm?'向上回挑，带起猫砂':host.xhs?'轻倾找位置，前送压腕再回挑':'点选砂面，压低手机上沿再回挑'):'点砂面选位置，向上划动下铲';
    if(!m.relax&&!p.pile.length)caption='盆里很干净，可换砂或玩解压';
    action=motion.arm?'回挑':'下铲';glyph='上';
  }else if(!host.xhs&&m.visiting){
    caption=m.catName(m.visitor.kind)+m.visitPose.label;
    action='跳过';glyph='跳'
  }else if(mode==='sift'){
    caption=live?'左右轻抖手机，筛掉多余的砂':'左右来回轻划，小心别甩掉';
    action='抖砂';glyph='抖';
    const y=H-179;
    badge(C,y,178,17,'#b8845d',9,ink,1);
    const progress=1-m.dust;
    if(progress>0)box(C-85,y-5,170*progress,10,5,m.roll>.35?pink:'#95e0ae');
  }else if(mode==='tip'){
    caption=live?(host.xhs?'放稳一下，再向左或向右侧翻':'已对准，向左或向右轻翻 '+motion.tipAngle+'°'):'已对准桶口，向左或向右侧划';
    action='倒入';glyph='倒';
  }else caption=({dig:'铲起来啦！',reveal:m.hand.length?'看看铲到了什么':'筛完啦',pan:'正在对准垃圾桶',pour:'咕咚！',back:'回到猫砂盆'})[mode];
  if(swap>0)caption='正在换上'+sands[p.gear[0]];
  if(!action||swap>0){
    badge(C,H-116,204,46);txt(caption,C,H-115,18)
  }else{
    txt(caption,C,H-151,17,ink,750,'center',W-20,ivory,5);
    const y=H-109;
    badge(C,y,158,51,'#c94e38',25,ink,4);
    box(C-78,y-25,156,46,23,grad(y-25,y+20,'#ff9572','#fa6147'));
    path('M'+(C-65)+' '+(y-12)+' q4 -6 17 -6 h96',null,'#ffc397',3);
    icon(glyph,C-37,y,1);
    txt(action,C+14,y,23,ivory,900,'center',96,'#bd4937',2);
    hit(C-80,y-27,160,58,primary)
  }
  const labels=['图鉴','装备','喂食',m.relax?'日常':'解压','设置'];
  const bar=Math.min(W-24,421),y=H-38;
  badge(C,y,bar,59,'#fff6df',22,ink,3);
  labels.forEach((v,i)=>{
    const x=C+(i-2)*bar/5;
    if(i>0)box(x-bar/10,y-15,1.4,30,1,'#e7c9a0');
    icon(v,x,y-9,.86);txt(v,x,y+15,13.8);
    hit(x-bar/10,y-30,bar/5,60,[()=>openPanel('book'),()=>openPanel('gear'),()=>openPanel('feed'),toggleRelax,()=>openPanel('options')][i])
  });
  if(panel)sheet();
  if(until>clock){
    const y=panel?H-59:trial?139:Math.max(110,Math.min(126,B-281*S));
    const w=Math.min(W-20,Math.max(108,notice.length*16+38));
    box(C-w/2,y-19,w,38,19,'#4e3029f5');txt(notice,C,y,15,ivory,700,'center',w-24);
  }
}
;
const gearNames=[sands,['轻巧浅铲','深斗大铲'],['薄荷绿','樱花粉'],['小橘','三花']];
const perks=[['漏砂快 · 偶遇黄金便便','漏砂慢 · 偶遇爱心尿团'],['容量 1 团 · 快速筛砂','容量 3 团 · 稳定但较慢'],['薄荷色的猫砂盆','樱花色的猫砂盆'],['爱打盹的小橘猫','好奇的三花猫']];
let adoptionPage=0;
function sample(i,v,x,y,k){
  if(!host.xhs&&previewModel(['sand','scoop','tray','cat'][i],v,x,y,k*112))return;
  at(x,y,k);
  if(i===0){oval(0,0,49,32,v?'#a2cde1':'#efc88d',ink,2.4);grains(92,0,-1,44,28,v,6,1.3)}
  if(i===1){at(-10,-16,.28,-.48);shovel(v);end()}
  if(i===2){at(0,0,.224);tray(0,v);end()}
  if(i===3){at(0,5,.65);cat(v,0,false);end()}end()
}
function sheet(){
  hits=[];box(-W,-H,3*W,3*H,0,'#38231889');
  const p=game.p,y=H/2-247;
  const word={book:'我的图鉴',entry:'图鉴详情',gear:'我的装备',feed:'喂喂小猫',options:'设置',pause:'休息一下',trial:'试验盆',control:'体感调校'}[panel];
  badge(C,y+247,350,506,'#fff5dc',29);
  txt(word,C,y+36,23);icon('关闭',C+143,y+34,.93);
  hit(C+119,y+10,48,48,()=>openPanel(''));
  const line=(t,offset,size=15,color=cocoa)=>txt(t,C,y+offset,size,color,650,'center',305);
  const row=(t,o,fn,style='',w=285)=>button(t,C,y+o,w,43,fn,style);
  const tabs=(list,index,fn)=>{
    const step=312/list.length;
    list.forEach((v,i)=>button(v,C+(i-(list.length-1)/2)*step,y+94,step-7,39,()=>fn(i),i===index?'tea':'',15));
  };
  if(panel==='book'){
    tabs(['铲出物  '+p.seen.filter(Boolean).length+'/4','猫砂  '+(1+Number(p.owned[0]))+'/2'],book,i=>{book=i});
    const group=book?sands:names;
    group.forEach((label,i)=>{
      const x=C+(i%2?78:-78),cy=y+210+Math.floor(i/2)*148;
      const seen=book?!i||p.owned[0]:p.seen[i];
      badge(x,cy,140,130,seen?'#fffdf4':'#f2dfc5',19);
      if(seen){
        if(book)sample(0,i,x,cy-13,.89);
        else if(host.xhs||!previewModel('find',i,x,cy-14,78))item(i,x,cy-14,1.29);
        txt(label,x,cy+38,16);
      }else{txt('?',x,cy-16,46,'#b9936b');txt('未收录',x,cy+38,14,'#916648')}
      hit(x-71,cy-66,142,132,()=>{
        if(!seen)return toast(book?'在装备里获得新猫砂':'筛净猫砂，发现新物品');
        detail=i;openPanel('entry')
      })
    });
    if(book){line('获得时立即收录，清空后可以换砂',341);row('前往装备',409,()=>{tab=0;openPanel('gear')},'tea')}
    else line('点开已收录的物品，查看入桶次数',464,14)
  }else if(panel==='entry'){
    if(book){
      sample(0,detail,C,y+176,1.82);line(sands[detail],287,23,ink);
      line(detail?'蓝色结晶颗粒，筛净要多抖几下':'米色短颗粒，轻抖几下就能筛净',337);
      line('特殊发现  ·  '+(p.seen[2+detail]?names[2+detail]:'？'),371,17,teal)
    }else{
      if(host.xhs||!previewModel('find',detail,C,y+176,176))item(detail,C,y+176,3.55);
      line(names[detail],286,24,ink);
      line('已收集 '+p.count[detail]+' 次',host.xhs?339:326,21,teal);
      if(!host.xhs)line(game.bestOf(detail)?'最大纪录  '+sizeText(game.bestOf(detail)):'最大纪录  暂无',354,16,ink);
      line((detail>1?sands[detail-2]+' 限定':'两种砂都能发现')+'  ·  每团 '+(detail>1?8:3)+' 枚猫爪币',379);
    }
    row('返回图鉴',445,()=>openPanel('book'))
  }else if(panel==='gear'){
    tabs(['猫砂','砂铲','砂盆',host.xhs?'猫咪':'领养'],tab,i=>{tab=i});
    const catSlot=tab===3&&!host.xhs;
    const choices=catSlot?(game.relax?game.family:catTypes.map((_,i)=>i)):[0,1];
    const pages=Math.ceil(choices.length/2);
    if(catSlot)adoptionPage=Math.min(adoptionPage,pages-1);
    const start=catSlot?2*adoptionPage:0;
    for(let j=0;j<2&&start+j<choices.length;j++){
      const i=choices[start+j],cy=y+206+j*143,known=catSlot?game.ownsCat(i):!i||p.owned[tab];
      badge(C,cy,303,124,'#fffcf1',16);
      if(known||!game.relax)sample(tab,i,C-92,cy,.91);else txt('?',C-92,cy,38);
      const name=catSlot?game.catName(i):gearNames[tab][i];
      txt(known||!game.relax?name:'未解锁',C+47,cy-36,18,ink,750,'center',184);
      const perk=catSlot?(name!==catTypes[i]?'毛色 · '+catTypes[i]:known?'家里的一员':game.canAdopt?'免费领养':'等待领养'):perks[tab][i];
      txt(known||!game.relax?perk:'先在日常中解锁',C+47,cy-9,13,cocoa,600,'center',184);
      if(catSlot){
        if(known){
          txt('已领养',C+1,cy+29,14,teal);
          button('改名',C+81,cy+29,78,36,()=>editCatName(i),game.relax?'dim':'tea',15);
        }else{
          const ready=!game.relax&&game.canAdopt;
          const label=ready?'领养'+catTypes[i]:game.relax?'日常领养':'发现 2 种后领养';
          button(label,C+46,cy+29,154,35,()=>toast(game.equip(3,i,nowGame())),ready?'hot':'',14);
        }
        continue
      }
      const using=p.gear[tab]===i;
      const label=using?'使用中':known?'换上':['6 币购买','清理 1 团','清理 3 团','发现 2 种'][tab];
      button(label,C+46,cy+29,137,35,()=>{
        const msg=game.equip(tab,i,nowGame());
        if(msg)toast(msg);else{openPanel('');toast('已换上'+gearNames[tab][i])}
      },using?'dim':known?'tea':'hot',14)
    }
    if(catSlot){
      if(pages>1){
        button('上一页',C-106,y+449,86,38,()=>{adoptionPage=(adoptionPage+pages-1)%pages},'',14);
        button('下一页',C+106,y+449,86,38,()=>{adoptionPage=(adoptionPage+1)%pages},'tea',14);
        line((adoptionPage+1)+' / '+pages,441,16,ink);
        line('已领养 '+game.family.length+' 只',463,12);
      }else line('已领养的猫咪会随机来上厕所',456)
    }
    else line(game.relax?'试用装备不影响日常模式':'猫爪币 '+p.coins+' 枚   ·   已清理 '+p.clean+' 团',456)
  }else if(panel==='feed'){
    at(C,y+174,1.36);food();end();
    const left=Math.max(0,Math.ceil((p.next-Math.max(p.last,nowGame()))/min));
    line(game.visiting?game.catName(game.visitor.kind)+'正在上厕所':game.relax?'解压模式可以一直铲':p.next?'约 '+left+' 分钟后再来':'猫砂盆已满',284,20,ink);
    line('每轮喂食一次，最多提前 3 分钟',337);
    line('两次来访至少间隔 15 分钟',366);
    row(game.relax?'回到解压':p.fed?'这次吃饱了':'喂一小碗',439,()=>{
      openPanel('');if(!game.relax&&!game.feed(nowGame()))toast(p.next?'这轮已经喂过啦':'先清理一下砂盆吧')
    },'hot')
  }else if(panel==='control'){
    if(motion.preview)return webControls(y,line);
    const s=motion.stats;
    line(live?'接收中 · '+(s.rate||0)+' Hz  ·  '+(s.linear?'角速度和加速度':'角速度'):waiting?'等待传感器数据':'当前使用手势',90,16,teal);
    line(live?'压腕 '+(s.x||0).toFixed(2)+'    侧翻 '+(s.y||0).toFixed(2)+' rad/s':'轻倾定位 · 压腕回挑 · 抖砂 · 侧翻',121,14);
    row(live||waiting?'切回手势':'开启体感',171,toggleMotion,'hot');
    row(motion.travel&&(!live||s.linear)?'定位  ·  平移优先':'定位  ·  轻倾吸附',231,()=>{
      if(!host.linear||live&&!s.linear)return toast('未收到平移数据，使用轻倾');
      motion.travel=!motion.travel;motion.clear()
    });
    row('压腕方向  ·  '+(motion.flip===1?'默认':'反向'),289,()=>{motion.flip*=-1;motion.clear()});
    row('灵敏度  ·  '+(motion.sensitivity===1?'标准':motion.sensitivity<1?'低':'高'),347,()=>{
      motion.sensitivity=motion.sensitivity===1?1.32:motion.sensitivity>1? .75:1;motion.clear()
    });
    row('按当前握姿归中并返回',417,()=>{motion.clear();openPanel('')},'tea');
    line('握稳手机，小幅动作即可',467,14)
  }else if(panel==='trial'){
    line('试验内容不会写入日常存档',91,16,teal);
    row('相邻三团  ·  深斗铲',153,()=>startTrial('triple'),'hot');
    row('空盆  ·  已解锁全部装备',215,()=>startTrial('empty'));
    row('初次见面  ·  基础装备',277,()=>startTrial('full'));
    if(trial){
      button('+30 分钟',C-76,y+347,135,41,()=>advance(30),'tea');
      button('+3 小时',C+76,y+347,135,41,()=>advance(180),'tea');
      row('退出试验盆',437,leaveTrial)
    }else{line('进入后可在此处快进时间',365);line('随时退出，回到自己的砂盆',400)}
  }else if(panel==='pause'){
    const kitty=game.visiting?game.visitor.kind:!host.xhs&&game.ownsCat(p.lastCat)?p.lastCat:p.gear[3];
    if(host.xhs||!previewModel('cat',kitty,C,y+143,133)){at(C,y+143,1);cat(kitty,0,true);end()}
    line('点砂面选位置，向上快划下铲',234,17,ink);
    line('左右轻划筛砂，转到桶口再侧划',267,16,ink);
    line(host.xhs?'体感时先压腕再回挑，轻抖后侧翻':'体感模式下点选落点，压腕再回挑',300,16,ink);
    row('继续玩',385,()=>openPanel(''),'hot');
    row('设置',445,()=>openPanel('options'))
  }else{
    row('体感调校',host.xhs?98:84,()=>openPanel('control'),'tea');
    row('操作说明',host.xhs?154:132,()=>openPanel('pause'));
    row(sound?'音效  ·  开':'音效  ·  关',host.xhs?210:180,()=>{sound=!sound;beep(680,.055)});
    const canBuzz=feedback.supported(),vy=y+(host.xhs?266:228);
    button(canBuzz?'震动  ·  '+(vibrationOn()?'开':'关'):'震动  ·  不支持',C-53,vy,178,41,toggleVibration,canBuzz?'':'dim');
    button('试震',C+94,vy,96,41,tryVibration,canBuzz?'tea':'dim');
    row(trial?'快进时间 / 切换试验盆':'进入试验盆',host.xhs?322:276,()=>openPanel('trial'));
    if(!host.xhs)row(game.relax?'返回日常':'解压模式',324,toggleRelax,'tea');
    line(notes.state==='ok'?'本机存档  ·  日常进度自动保存':'存档未连接  ·  当前进度暂存在内存',host.xhs?362:371,14);
    line('今天铲到啥   '+appVersion,393,14);
    row('返回游戏',449,()=>openPanel(''),'hot')
  }
}
;
let game,motion,normal,trial=null,offset=0,stroke=null,live=false,waiting=false,stop=null,
  suspended=false,lastFrame=0,acc=0,wall=0,insets=null,shiftX=0,shiftY=0,lastData=0,token=0,
  wasLive=false,audioCtx,sound=true,shakeSide=1,recovered,probing=false;
const notes=new Notebook(host);
const nowGame=()=>Date.now()+(trial?offset:0);
function unlockAudio(){
  if(!sound)return;
  try{
    if(!audioCtx){const Audio=window.AudioContext||window.webkitAudioContext;if(Audio)audioCtx=new Audio()}
    if(audioCtx&&audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
  }catch(e){sound=false}
}
// Short percussive interaction sounds only.
function beep(hz,duration){
  if(!sound||!audioCtx||audioCtx.state!=='running')return;
  try{
    const t=audioCtx.currentTime,v=audioCtx.createGain(),o=audioCtx.createOscillator();
    o.type='sine';o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*.56,t+duration);
    v.gain.setValueAtTime(.085,t);v.gain.exponentialRampToValueAtTime(.001,t+duration);
    o.connect(v);v.connect(audioCtx.destination);o.start(t);o.stop(t+duration+.01);
  }catch(e){}
}
function event(name,data){
  if(name==='contact'||name==='sand'||name==='drop'||name==='paid'){
    feedback.pulse(name,vibrationOn(),!suspended&&!document.hidden)
  }
  if(!host.xhs&&hasStudio())studio.dispatch(name,data);
  if(name==='phase'){
    stroke=null;
    if(data==='sift')sprinkle(pose.x,pose.y,11,0,game.p.gear[0]);
    if((data==='aim'||data==='cat')&&motion)motion.clear();
    if(data==='cat')until=0;
  }
  if(name==='save'&&!trial&&game.p===normal)notes.change(normal);
  if(name==='hint')toast(data);
  if(name==='visit')toast('猫咪来过啦，新增 '+data+' 团');
  if(name==='catLeft')toast(game.catName(data.kind)+(data.id?'上完啦，试试这一团':'走啦，砂盆已经满了'));
  if(name==='fed')toast(data?'吃饱啦，提前约 '+Math.ceil(data/min)+' 分钟':'吃饱啦，已经快来了');
  if(name==='scoop'){until=0;beep(255,.16)}
  if(name==='sand'){
    sprinkle(pose.x,pose.y,Math.round(15+data.off*130),data.dir,data.crystal);beep(320+game.dust*155,.067)
  }
  if(name==='drop')spills.push({a:data,t:0,x:pose.x+18,y:pose.y});
  if(name==='found'){
    gleam=1.5;
    const prefix=until>clock&&notice.indexOf('新发现')===0?notice+'、':'新发现  ·  ';
    toast(prefix+data.join('、')+(game.invitation?' · 可领养新猫咪':''),2.45);game.invitation=false;beep(1030,.23)}
  if(name==='pour')beep(312,.21);
  if(name==='paid'){
    if(!host.xhs&&game.results&&game.results.length){
      game.receipt=Object.assign({},data,{opened:clock});
      panel='win';until=0;stroke=null;motion.clear();hits=[];beep(925,.21);
      return
    }
    const left=game.p.pile.length;
    const message=data.relax?'咕咚！再来一铲':data.n+' 团入桶  +'+data.reward+' 币'+
      (!left?'  ·  已清干净，可以换砂':data.unlock?'  ·  解锁深斗铲':'');
    toast(message,2.4);beep(705,.19);
  }
  if(name==='equip'&&!data)swap=1.12;
  if(name==='equip'||name==='award')beep(792,.14)
}
function resetInput(){
  stroke=null;acc=0;lastFrame=0;
  if(motion)motion.clear();
  if(game)game.tilt=0;
}
function openPanel(what,opening=false){
  resetInput();panel=what;hits=[];until=0;
  if(!panel&&game)game.arrive(nowGame(),opening,!swap);
}
function play(p,relax,opening=false){
  flakes=[];spills=[];swap=0;gleam=0;
  game=host.xhs?new Match(p,Math.random,event,relax):new WebMatch(p,Math.random,event,relax);
  if(!motion)motion=host.makeMotion?host.makeMotion(game):new Motion(game);
  else motion.game=game;
  openPanel('',opening)
}
function startTrial(kind){
  offset=0;trial=preset(Date.now(),kind);
  if(!host.xhs&&kind==='empty'){
    trial.adopted={};
    for(let i=2;i<catTypes.length;i++)trial.adopted[i]=true
  }
  play(trial,false);toast('试验盆 · 不保存进度')
}
function leaveTrial(){trial=null;offset=0;play(normal,false);toast('已回到日常砂盆')}
function advance(minutes){
  if(!trial)return;
  offset+=minutes*min;openPanel('');toast('时间前进 '+minutes+' 分钟 · 现有 '+trial.pile.length+' 团')
}
function toggleRelax(){
  if(game.relax){play(trial||normal,false);return}
  if(game.mode!=='aim'||swap)return toast('完成这一铲后再切换');
  if(!game.p.seen.some(Boolean))return toast('先铲出一种物品点亮图鉴');
  const copy=JSON.parse(JSON.stringify(game.p));copy.pile=[];play(copy,true);toast('每铲都有收获，不影响日常进度')
}
function disconnect(fn){if(fn)try{Promise.resolve(fn()).catch(()=>{})}catch(e){}}
function silence(){
  token++;live=waiting=false;disconnect(stop);stop=null;resetInput()
}
async function toggleMotion(){
  if(live||waiting){silence();toast('已切换为手势');return}
  const id=++token;
  waiting=true;lastData=performance.now();resetInput();
  try{
    const off=await host.start(frame=>{
      if(id!==token||suspended)return;
      lastData=performance.now();
      if(waiting){waiting=false;live=true;toast(!host.xhs&&game.mode==='aim'?'点砂面选位置，再压腕回挑':'已开启体感，轻轻转动手腕')}
      if(panel==='control'){
        if(motion.preview){
          const result=motion.preview(frame,lastData);
          if(result==='learned'){
            toast(host.remember(motion.preferences())?'下铲已校准，再试一次看看':'下铲已校准，仅本次生效');
          }else if(result==='retry')toast('动作不清楚，请再校准一次');
          return
        }
        const t=motion.stats;
        motion.stats={rate:Math.round(1000/Math.max(1,lastData-(t.stamp||lastData-60))),stamp:lastData,
          linear:frame.ax!=null,x:frame.x,y:frame.y};
      }else if(!panel&&!stroke&&!swap){
        if(game.mode==='sift'&&frame.ax!=null&&feedback.ignoreAcceleration()){
          frame.ax=frame.ay=frame.az=0
        }
        motion.frame(frame,lastData)
      }
    });
    if(id!==token){disconnect(off);return}
    stop=off;lastData=performance.now()
  }catch(e){if(id===token){silence();toast(e.message||'体感不可用，可继续用手势')}}
}
function primary(){
  if(panel||swap||suspended)return;
  if(game.mode==='aim')game.scoop(host.xhs? .50:1.04);
  else if(game.visiting)game.finishCat();
  else if(game.mode==='sift'){shakeSide*=-1;game.shake(.98,shakeSide)}
  else if(game.mode==='tip')game.pour(1)
}
function resize(){
  resetInput();floorCache=null;trays=[];hits=[];
  const w=window.innerWidth,h=window.innerHeight,style=getComputedStyle(document.getElementById('safe'));
  const a=insets||{},edge=k=>Math.max(0,parseFloat(style['padding'+k])||0,a[k.toLowerCase()]||0);
  shiftX=Math.min(w*.2,edge('Left'));shiftY=Math.min(h*.26,edge('Top'));
  const width=Math.max(1,w-shiftX-Math.min(w*.2,edge('Right'))),height=Math.max(1,h-shiftY-Math.min(h*.18,edge('Bottom')));
  U=Math.min(width/390,height/740);W=width/U;H=height/U;C=W/2;
  S=Math.min((W-3)/395,(H-242)/458);B=77+(H-242)/2+S*(host.xhs?44:6);D=W/(2*S)+305;
  density=Math.min(window.devicePixelRatio||1,host.xhs?1.5:2.5,Math.sqrt(2000000/(w*h)));
  canvas.width=Math.round(w*density);canvas.height=Math.round(h*density);
  screenCtx.setTransform(density*U,0,0,density*U,shiftX*density,shiftY*density);
  screenCtx.lineCap=screenCtx.lineJoin='round'
}
async function safeSize(){
  try{insets=await timed(()=>host.viewport(),850)}catch(e){insets=null}resize()
}
function repaint(){
  g=screenCtx;g.fillStyle='#f8c995';g.fillRect(-W,-H,3*W,3*H);
  hits=[];
  if(host.xhs){picture();overlay()}else{worldView();honeyHUD()}
}
function pause(){
  if(suspended||!game)return;
  suspended=true;feedback.stop();wasLive=live||waiting;silence();notes.flush()
}
function resume(){
  if(!suspended||!game||document.hidden)return;
  suspended=false;resetInput();game.arrive(nowGame(),!trial,!swap&&!panel);
  if(wasLive)toggleMotion()
}
async function recover(){
  if(probing||recovered!==undefined||notes.state!=='unread'||Date.now()<notes.delay)return;
  probing=true;
  try{
    if(host.xhs&&!host.ver)await timed(()=>host.ready(),1000);
    recovered=unpack(await timed(()=>host.load(),1800))
  }catch(e){notes.later()}
  probing=false
}
function checkpoint(){
  game.arrive(nowGame(),false,!swap&&!stroke);notes.flush();recover();
  if(recovered!==undefined&&game.p===normal&&!panel&&!stroke&&!swap&&game.mode==='aim'){
    normal=combine(recovered,normal);recovered=undefined;
    notes.state='ok';notes.delay=notes.failures=0;play(normal,false);notes.change(normal);toast('已恢复原砂盆和收集进度')
  }
}
let lastPaint=0;
function frame(time){
  if(!suspended){
    const dt=lastFrame?Math.min(.10,(time-lastFrame)*.001):0;lastFrame=time;clock+=dt;
    if((live||waiting)&&time-lastData>(waiting?6500:2200)){silence();toast('未收到体感数据，手势可继续')}
    if(!panel){
      acc+=dt;
      while(acc>=1/60&&!panel){
        if(game.mode==='pour'&&!game.released&&game.age>.59)game.arrive(nowGame());
        game.step(1/60);tickArt(1/60);
        if(!host.xhs&&hasStudio())studio.step(1/60);
        acc-=1/60
      }
      if(time-wall>950){checkpoint();wall=time}
    }
    if(!host.xhs)upgradeWhenIdle();
    // No need to composite a full WebGL surface at display rate while idle.
    const resting=!host.xhs&&hasStudio()&&game.mode==='aim'&&!swap&&!stroke&&!panel&&studio.resting();
    if(!resting||time-lastPaint>=72||!dt){repaint();lastPaint=time}
  }
  requestAnimationFrame(frame)
}
async function boot(){
  resize();
  try{await timed(()=>host.ready(),900)}catch(err){}
  const size=safeSize(),loaded=await notes.read();await size;
  normal=loaded||fresh(Date.now(),Math.random);
  if(!loaded&&!host.xhs){
    normal.pile[1].x=.222;normal.pile[1].y=.164;
    normal.pile[2].x=.232;normal.pile[2].y=.858
  }
  play(normal,false,!!loaded);
  if(!loaded&&notes.state==='ok')notes.change(normal);
  if(!host.xhs)await prepareWeb();
  listen();repaint();document.getElementById('wait').style.display='none';
  requestAnimationFrame(frame);if(host.automatic())toggleMotion()
}
;
function point(e){return {x:(e.clientX-shiftX)/U,y:(e.clientY-shiftY)/U}}
function locate(q){
  if(!host.xhs&&hasStudio()){
    const pos=studio.toPoint(q);
    if(pos)game.move(pos.x,pos.y,true);
    return
  }
  const y=((q.y-B)/S+99)/203;
  game.move(.5+(q.x-C)/S/(252+y*44),y,true)
}
function down(e,id){
  if(stroke||suspended)return;
  unlockAudio();
  const q=point(e),now=performance.now();
  const button=hits.slice().reverse().find(a=>q.x>=a.x&&q.x<a.x+a.w&&q.y>=a.y&&q.y<a.y+a.h);
  if(!button&&(panel||swap))return;
  motion.clear();
  stroke={id,button,q,prev:q,start:now,t:now,sign:0,run:0,mark:now,mode:game.mode};
  if(button)return;
  if(game.mode==='aim'){
    const v=(q.y-B)/S,u=(q.x-C)/S;
    const pick=!host.xhs&&hasStudio()?studio.toPoint(q):null;
    stroke.bed=pick?pick.inside:Math.abs(u)<167&&v>=-126&&v<=122;
    if(stroke.bed)locate(q);
    stroke.aim=[game.x,game.y]
  }
}
function slide(e,id){
  const a=stroke;if(!a||a.id!==id||a.button||panel||a.mode!==game.mode)return;
  const now=performance.now(),q=point(e),dx=q.x-a.prev.x,dy=q.y-a.prev.y;
  const span=q.x-a.q.x,rise=a.q.y-q.y;
  if(game.mode==='aim'){
    if(now-a.start<370&&rise>43*S&&rise>Math.abs(span)*1.12){
      game.move(a.aim[0],a.aim[1],true);game.scoop();return
    }
    // In Web motion mode, finger jitter on release must not nudge the tap.
    if(!host.xhs&&live)return;
    if(a.bed)locate(q);
    if(now-a.start>370){
      a.start=now;a.q=q;a.aim=[game.x,game.y]
    }
  }else if(game.mode==='sift'&&Math.abs(dx)>.35){
    if(Math.sign(dx)!==a.sign||now-a.t>225){a.run=0;a.mark=a.t;a.sign=Math.sign(dx)}
    a.run+=Math.abs(dx)/S;
    if(a.run>=45){
      const power=clamp(a.run/Math.max(32,now-a.mark)/.9,.75,3.2);
      if(game.shake(power,a.sign)){a.run=0;a.mark=now}
    }
  }else if(game.mode==='tip'){
    game.tilt=clamp(span/(102*S),-.8,.8);
    if(Math.abs(span)>59*S)game.pour(span)
  }
  a.t=now;a.prev=q
}
function up(e,id){
  if(!stroke||stroke.id!==id)return;
  const a=stroke,q=point(e);
  if(!a.button)slide(e,id);
  stroke=null;motion.clear();
  if(!host.xhs&&live&&a.bed&&game.mode==='aim')motion.picked=true;
  if(game.mode==='tip')game.tilt=0;
  if(a.button&&Math.hypot(a.q.x-q.x,a.q.y-q.y)<19){a.button.fn();repaint()}
}
function listen(){
  if(window.PointerEvent){
    canvas.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      try{canvas.setPointerCapture(e.pointerId)}catch(err){}
      down(e,e.pointerId)
    });
    canvas.addEventListener('pointermove',e=>slide(e,e.pointerId));
    canvas.addEventListener('pointerup',e=>up(e,e.pointerId));
    canvas.addEventListener('pointercancel',resetInput);
    canvas.addEventListener('lostpointercapture',()=>{if(stroke)resetInput()})
  }else{
    ['touchstart','touchmove','touchend','touchcancel'].forEach((name,i)=>{
      canvas.addEventListener(name,e=>{
        e.preventDefault();
        for(let j=0;j<e.changedTouches.length;j++){
          const a=e.changedTouches[j];[down,slide,up,resetInput][i](a,a.identifier)
        }
      },{passive:false})
    });
    canvas.addEventListener('mousedown',e=>down(e,-1));
    window.addEventListener('mousemove',e=>slide(e,-1));window.addEventListener('mouseup',e=>up(e,-1))
  }
  window.addEventListener('keydown',e=>{
    if(e.repeat||suspended||!host.xhs&&!catEditor.hidden)return;
    unlockAudio();
    if(!host.xhs&&panel==='win'){
      if(['Escape','p','Enter',' '].includes(e.key)){e.preventDefault();closeWin();repaint()}
      return
    }
    if(e.key==='Escape'||e.key==='p')openPanel(panel?'':'pause');
    else if(!panel){
      if(e.key===' '){e.preventDefault();primary()}
      if(e.key.indexOf('Arrow')===0){
        const x=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
        const y=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp');
        game.move(game.x+x*.08,game.y+y*.08,false)
      }
    }
  });
  document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
  window.addEventListener('blur',pause);window.addEventListener('focus',resume);
  window.addEventListener('pagehide',pause);window.addEventListener('pageshow',resume);
  window.addEventListener('resize',()=>{resize();if(host.xhs)safeSize()});
  window.addEventListener('orientationchange',resetInput);
}
boot().catch(err=>{
  const wait=document.getElementById('wait');
  if(wait.reportFailure){
    console.error('Game startup',err);
    wait.reportFailure('砂盆启动失败，可以试试 2D 模式。')
  }else wait.textContent='游戏启动失败，请重新打开完整离线包。'
});
})();
