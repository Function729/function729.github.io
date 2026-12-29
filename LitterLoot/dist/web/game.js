(function(){
'use strict';
const appVersion="网页 v0.2.10";
const catTypes=["小橘","三花","橘白","狸花","奶牛","黑白燕尾服","玳瑁","淡三花","蓝白","海豹重点色","金渐层","银渐层","银虎斑","金色豹纹"];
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
// The pointer owns the target. Only the digging stage uses the learned axis.
class WebMotion extends Motion {
  constructor(game,saved){
    super(game);
    const s=saved||{};
    this.flip=s.flip===-1?-1:1;
    this.axis=[0,1,2,3,4].includes(s.axis)?s.axis:0;
    this.dip=[12,16,21].includes(s.dip)?s.dip:16;
    this.tipAngle=[12,18,36].includes(s.tipAngle)?s.tipAngle:18;
  }
  preferences(){return {tipAngle:this.tipAngle,dip:this.dip,flip:this.flip,axis:this.axis}}
  recenter(){
    super.recenter();
    this.resetStroke();
    this.zero=null;this.picked=false;this.channels=[0,0,0,0,0];
    this.grip=[0,0,0,0,0];
    this.learn=null;this.tryUntil=0;this.digAngle=0;
  }
  resetStroke(){
    this.dipStart=0;this.arm=0;this.peakDown=0;this.riseStart=0;
  }
  calibrate(){
    this.clear();
    this.learn={stage:0,axis:0,peak:0};
  }
  preview(o,now){return this.sample(o,now,true)}
  frame(o,now){
    const mode=this.game.mode;
    if(mode==='aim'){this.sample(o,now,false);return}
    if(mode==='pan'||mode==='tip'){this.bucket(o,now);return}
    super.frame(o,now);
  }
  bucket(o,now){
    const game=this.game,elapsed=(now-this.last)/1000;
    const {tipX=o.x,tipY=o.y}=o;
    const fresh=(this.state!=='pan'&&this.state!=='tip')||elapsed>.25||this.angle!==o.angle;
    if(fresh){this.recenter();this.angle=o.angle;game.tilt=0}
    this.state=game.mode;this.last=now;
    const dt=fresh?0:clamp(elapsed,0,.075);
    // Count quiet time during the camera move, but never its rotation.
    // A steady grip is ready to tip as soon as the bucket arrives.
    if(game.mode==='pan'||this.settle<.08){
      this.settle=Math.max(Math.abs(tipX),Math.abs(tipY))<.64?this.settle+dt:0;
      return;
    }
    if(Math.abs(tipY)>.045)this.pos+=tipY*dt;
    const fraction=this.pos/(this.tipAngle*Math.PI/180);
    game.tilt=clamp(fraction,-1,1)*.62;
    if(Math.abs(fraction)>=1)game.pour(fraction);
  }
  sample(o,now,preview){
    const mode=preview?'preview':'aim',delta=(now-this.last)/1000;
    if(this.state!==mode||delta>.25||this.angle!==o.angle){
      const picked=this.picked&&!preview,teach=preview&&this.learn;
      this.recenter();this.state=mode;this.started=now;this.angle=o.angle;
      this.readyAt=now+(picked?0:190);
      if(teach)this.learn={stage:0,axis:0,peak:0};
    }
    const dt=this.last?clamp(delta,0,.075):0;
    this.last=now;
    this.stats={x:o.x,y:o.y,rate:delta>0?Math.round(1/delta):0};
    const v=this.channels;
    // Keep independent integrated channels for devices with unconventional
    // rate labels. Never add a rate from one axis to an angle from another.
    const rates=[o.x,o.y,o.z||0];
    for(let i=0;i<3;i++)if(Math.abs(rates[i])>.026)v[i+2]+=rates[i]*dt;
    if(o.pose){
      if(!this.zero){this.zero=o.pose.slice();this.resetStroke()}
      for(let i=0;i<2;i++){
        const d=o.pose[i]-this.zero[i];
        v[i]=Math.atan2(Math.sin(d),Math.cos(d));
      }
    }else if(!this.zero){
      v[0]=v[2];v[1]=v[3];
    }
    this.pitch=v[0];
    if(!this.zero&&Number.isFinite(o.tipY)){
      if(Math.abs(o.tipY)>.045)this.bank+=o.tipY*dt
    }else this.bank=v[1];
    if(this.learn)return this.learnStroke(now);
    const a=this.axis;
    // Compare sideways excursion during this dip, not the tilt of the
    // original grip. A player may hold the phone at a fixed sideways angle.
    const down=-(v[a]-this.grip[a])*this.flip;
    const side=a===0?Math.abs(v[1]-this.grip[1]):a===1?Math.abs(v[0]-this.grip[0]):
      Math.max(...v.slice(2).map((n,i)=>i+2===a?0:Math.abs(n-this.grip[i+2])));
    if(!this.dipStart&&down<.055){
      for(let j=0;j<v.length;j++)if(j!==a)this.grip[j]=v[j];
      if(down<0)this.grip[a]=v[a];
    }
    this.digAngle=down;
    if(now<this.readyAt)return;
    if(this.stroke(down,side,now)){
      if(preview)this.tryUntil=now+950;
      else this.game.scoop();
    }
  }
  learnStroke(now){
    const v=this.channels,l=this.learn,age=now-this.started;
    if(age>6000){this.clear();return 'retry'}
    if(age<400){
      l.base=v.slice();return;
    }
    if(!l.base){l.base=v.slice();return}
    const values=v.map((x,i)=>x-l.base[i]);
    if(!l.stage){
      // Prefer the measured display angles. Use integrated rates when
      // neither measured direction describes the demonstrated movement.
      let i=Math.abs(values[0])>=Math.abs(values[1])?0:1;
      if(!this.zero||Math.abs(values[i])<.085){
        i=2;
        for(let j=3;j<5;j++)if(Math.abs(values[j])>Math.abs(values[i]))i=j;
      }
      if(Math.abs(values[i])<.185)return;
      l.axis=i;l.stage=1;l.sign=Math.sign(values[i]);l.start=now;
    }
    const value=values[l.axis]*l.sign;
    l.peak=Math.max(l.peak,value);
    if(now-l.start>2000){this.clear();return 'retry'}
    if(now-l.start>=65&&l.peak-value>=.125&&value<l.peak*.55){
      this.axis=l.axis;this.flip=-l.sign;
      this.clear();return 'learned';
    }
  }
  stroke(down,side,now){
    const threshold=this.dip*Math.PI/180;
    if(!this.dipStart){
      if(down<.055||side>down*.92)return false;
      this.dipStart=now;
    }
    if(side>Math.max(.10,down*1.1,this.peakDown*.90)){
      this.resetStroke();return false;
    }
    if(!this.arm){
      if(now-this.dipStart>690||down<.02){this.grip=this.channels.slice();this.resetStroke();return false}
      if(down>=threshold&&now-this.dipStart>=65){
        this.arm=now+750;this.peakDown=down;
      }
      return false;
    }
    if(now>this.arm){this.grip=this.channels.slice();this.resetStroke();return false}
    this.peakDown=Math.max(this.peakDown,down);
    const rise=this.peakDown-down;
    if(rise<.02)this.riseStart=0;
    else if(!this.riseStart)this.riseStart=now;
    if(rise>=.14&&now-this.riseStart>=40){
      this.resetStroke();return true;
    }
    return false;
  }
}
;
// A visit reserves a real pile, so reloading, skipping or suspending cannot
// duplicate it. The legacy owned[3] bit now represents adoption of the calico.
const catSeconds=13.8;
const nameLimit=8;
const nameSegmenter=typeof Intl!=='undefined'&&Intl.Segmenter?new Intl.Segmenter('zh',{granularity:'grapheme'}):null;
function cleanCatName(value){
  return typeof value==='string'?value.replace(/[\u0000-\u001f\u007f\u200b\u202a-\u202e\u2066-\u2069]/g,'').trim():''
}
function nameLength(value){
  return Array.from(nameSegmenter?nameSegmenter.segment(value):value).length
}
function visitPose(t){
  const ramp=(start,length)=>ease((t-start)/length);
  const dig=clamp((t-1.10)/.53,0,4),cover=clamp((t-8.98)/.47,0,4);
  const turn=ramp(3.25,1.46),returning=ramp(7.43,1.48);
  const sniff=ramp(10.87,.48)*(1-ramp(12.13,.42));
  const look=ramp(10.54,.87);
  const pivot=turn-returning;
  const down=ramp(4.66,.59)*(1-ramp(6.95,.49));
  const stride=Math.sin(Math.PI*pivot);
  const scratch=Math.sin(Math.PI*(dig+cover))**2;
  const paw=Math.floor(dig+cover)%2;
  const pit=(dig/4)*(1-cover/4);
  const label=t<1.1?'跳进砂盆':t<3.25?'正在刨坑':t<4.71?'转身找位置':t<7.43?'正在上厕所':
    t<8.98?'转身看一看':t<10.86?'正在埋砂':t<12.58?'回头闻了闻':'走啦';
  return {dig,cover,pivot,down,stride,sniff,look,scratch,paw,pit,label}
}
function sizeText(mm){return (mm/10).toFixed(1)+' 厘米'}
class WebMatch extends Match{
  ownsCat(kind){
    if(!Number.isInteger(kind)||kind<0||kind>=catTypes.length)return false;
    if(kind===0)return true;
    if(kind===1)return this.p.owned[3];
    return !!(this.p.adopted&&this.p.adopted[kind]===true)
  }
  get family(){return catTypes.map((_,i)=>i).filter(i=>this.ownsCat(i))}
  catName(kind){
    const name=cleanCatName(this.p.catNames&&this.p.catNames[kind]);
    return name&&name.length<=128&&nameLength(name)<=nameLimit?name:catTypes[kind]
  }
  renameCat(kind,value){
    if(this.relax||!this.ownsCat(kind))return false;
    const name=cleanCatName(value);
    if(!name||name!==catTypes[kind]&&(name.length>128||nameLength(name)>nameLimit))return false;
    const names=this.p.catNames;
    // An explicit reset also supersedes an older name if storage recovers later.
    this.p.catNames={...(names&&typeof names==='object'?names:{}),[kind]:name===catTypes[kind]?'':name};
    this.changed();return true
  }
  get visitPose(){return visitPose(this.age)}
  bestOf(k){
    const n=this.p.best&&this.p.best[k];
    return Number.isInteger(n)&&n>0&&n<=120?n:0
  }
  prepareHand(){
    this.results=null;
    for(const {a} of this.hand){
      if(!Number.isInteger(a.mm)||a.mm<20||a.mm>120)a.mm=20+Math.floor(this.rand()*101)
    }
  }
  deposit(){
    if(this.released)return;
    // Compare against the best before this scoop. For two of the same
    // kind in one scoop, only its largest can take the record.
    const best=this.p.count.map((_,k)=>this.bestOf(k));
    const rows=this.hand.filter(s=>this.relax||this.p.pile.some(a=>a.id===s.a.id))
      .map(({a,firstSeen})=>({k:a.k,mm:a.mm,first:!!firstSeen,previous:best[a.k]}));
    for(const row of rows)best[row.k]=Math.max(best[row.k],row.mm);
    const claimed=new Set();
    for(const row of rows){
      const top=row.mm===best[row.k]&&!claimed.has(row.k);
      if(top)claimed.add(row.k);
      row.record=this.relax?'不计纪录':top&&!row.previous?'首次记录':top&&row.mm>row.previous?'刷新纪录':
        row.mm===row.previous?'追平纪录':'未破纪录';
      row.best=best[row.k]
    }
    if(!this.relax)this.p.best=best;
    this.results=rows;
    super.deposit()
  }
  get sieveRate(){return this.p.gear[1]? .109:.15}
  get canAdopt(){return this.p.seen.filter(Boolean).length>=2}
  get visiting(){return this.mode==='cat'}
  get visitor(){return this.visiting?this.p.visit:null}
  get concealed(){return this.visiting&&this.age<9.05?this.p.visit.id:0}
  discovered(){
    if(this.canAdopt&&!this.p.owned[3]&&!this.p.offered){
      this.p.offered=true;this.invitation=true
    }
  }
  equip(i,v,now){
    if(i!==3){
      if(this.visiting)return '等猫咪离开再换吧';
      return super.equip(i,v,now)
    }
    if(!Number.isInteger(v)||v<0||v>=catTypes.length)return '找不到这只猫';
    if(this.ownsCat(v))return this.catName(v)+'已经是家里的一员啦';
    if(this.relax)return '请回到日常模式领养';
    if(!this.canAdopt)return '发现两种铲出物后可以领养'+catTypes[v];
    if(v===1)this.p.owned[3]=true;
    else this.p.adopted=Object.assign({},this.p.adopted,{[v]:true});
    this.invitation=false;
    this.changed();this.emit('award');
    return '已领养'+this.catName(v)+'，它会随机来上厕所啦'
  }
  startCat(now,id,alreadyHere=false){
    const p=this.p,family=this.family;
    const kind=family.length===1?0:family[family.length-1-Math.floor(this.rand()*family.length)];
    p.visit={kind,id,began:Math.max(0,now-(alreadyHere?5400:0))};
    p.presented=p.seq;p.lastCat=kind;
    this.phase('cat');this.age=alreadyHere?5.4:0;
    this.changed();
  }
  summon(now){
    if(this.mode!=='aim'||this.relax)return false;
    this.arrive(now);
    if(this.visiting)return true;
    const p=this.p,room=p.pile.length<5;
    if(room)spawn(p,this.rand);
    if(p.pile.length===5)p.next=0;
    this.startCat(p.last,room?p.seq:0);
    return true
  }
  finishCat(){
    if(!this.visiting)return;
    const p=this.p,visit=p.visit;
    const target=p.pile.find(a=>a.id===visit.id);
    delete p.visit;
    this.reset();
    if(target)this.move(target.x,target.y,true);
    this.changed();this.emit('catLeft',visit)
  }
  arrive(now,opening=false,canShow=true){
    if(this.relax)return;
    const p=this.p;
    now=Math.max(now,p.last);
    if(p.visit){
      const v=p.visit;
      const validVisit=Number.isSafeInteger(v.began)&&v.began<=now&&this.ownsCat(v.kind)
        &&(v.id===0||p.pile.some(a=>a.id===v.id));
      const elapsed=validVisit?(now-v.began)/1000:Infinity;
      if(elapsed<catSeconds){
        if(!this.visiting)this.phase('cat');
        this.age=Math.max(this.age,elapsed);
        return
      }
      if(this.visiting)this.finishCat();
      else{delete p.visit;this.changed()}
    }
    const n=catchup(p,now,this.rand);
    const latest=p.pile.find(a=>a.id===p.seq);
    // On return we can catch the most recent visit in progress. This never
    // adds an extra timed litter drop or replays a visit already shown.
    if(canShow&&this.mode==='aim'&&latest&&p.presented!==p.seq&&
       (opening?this.rand()<.35:n>0)){
      this.startCat(now,latest.id,opening);
    }else if(n){this.changed();this.emit('visit',n)}
  }
  step(dt){
    super.step(dt);
    if(this.visiting&&this.age>=catSeconds)this.finishCat()
  }
}
;
// Preview angular ranges without changing the selected target or game state.
function webControls(y,line){
  const m=motion,stats=m.stats;
  const change=fn=>()=>{
    fn();m.clear();
    if(!host.remember(m.preferences()))toast('本次生效，浏览器未保存设置');
  };
  const option=(text,x,dy,width,fn,style='')=>button(text,C+x,y+dy,width,39,fn,style,15);
  const instruction=m.learn?(m.learn.stage?'现在向上回挑':performance.now()-m.started<400?'拿稳手机':'压低手机上沿，再抬起'):
    performance.now()<m.tryUntil?'下铲识别成功':live?'动作预览  ·  '+(stats.rate||0)+' Hz':waiting?'等待传感器数据':'体感未开启';
  line(instruction,78,15,teal);
  function meter(label,angle,limit,dy){
    const deg=live?Math.round(Math.max(0,angle*180/Math.PI)):0;
    txt(label,C-121,y+dy,15);
    box(C-92,y+dy-6,139,12,6,'#e7c9a8');
    const w=Math.min(1,deg/limit)*139;
    if(w>0)box(C-92,y+dy-6,w,12,6,deg>=limit?teal:pink);
    txt(deg+'° / '+limit+'°',C+100,y+dy,14,cocoa);
  }
  meter('压腕',m.learn?m.learn.peak:m.digAngle,m.dip,113);
  meter('侧翻',Math.abs(m.bank),m.tipAngle,147);
  option(live||waiting?'切回手势':'开启体感',-75,198,140,toggleMotion,'hot');
  option('校准下铲',75,198,140,()=>{
    if(!live)return toast('请先开启体感');
    m.calibrate();
  },'tea');
  option('倾倒幅度  ·  '+m.tipAngle+'°'+(m.tipAngle===18?'（轻翻）':m.tipAngle===12?'（灵敏）':'（大幅）'),0,252,290,
    change(()=>{m.tipAngle=m.tipAngle===18?12:m.tipAngle===12?36:18}));
  option('下铲幅度  ·  '+m.dip+'°'+(m.dip===16?'（标准）':m.dip===21?'（更稳）':'（轻巧）'),0,305,290,
    change(()=>{m.dip=m.dip===16?21:m.dip===21?12:16}));
  option('压腕方向 · '+(m.flip===1?'默认':'反向'),-75,358,141,change(()=>{m.flip*=-1}));
  option('恢复默认轴',75,358,141,change(()=>{m.axis=0;m.flip=1}));
  line('校准只改变下铲，试动作不会清理砂盆',405,14);
  option('返回游戏',0,451,290,()=>openPanel(''),'tea');
}
;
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
    if(!host.xhs)line(startupInfo(),414,13);
    row('返回游戏',449,()=>openPanel(''),'hot')
  }
}
;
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
    const h=deep? .93:.63;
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
;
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
;
// Static room geometry. All textures below are generated once, locally.
function furnish(T,scene,H3){
  const {v,group,mat,add,orb,plane,texture,slab,shell,contact}=H3;
  scene.background=new T.Color(0xf1b475);
  scene.add(new T.HemisphereLight(0xfff7ef,0xffc899,1.48));
  const sun=new T.DirectionalLight(0xffeee0,2.36);
  sun.position.set(4.7,8,-5);scene.add(sun);
  const bounce=new T.DirectionalLight(0xfffcf9,.72);
  bounce.position.set(-6,6,5);scene.add(bounce);
  const map=texture(1536,1536,(c,w,h)=>{
    const r=seed(72);
    for(let j=0;j<8;j++){
      const y=j*192;
      const a=c.createLinearGradient(0,y,0,y+192);
      a.addColorStop(0,'#b27647');a.addColorStop(.013,'#ffdaa0');
      a.addColorStop(.06,'#f1b77c');a.addColorStop(.58,j%2?'#edb379':'#ecae72');
      a.addColorStop(.975,'#f0b279');a.addColorStop(.997,'#c48857');
      c.fillStyle=a;c.fillRect(0,y,w,192);
      for(let i=0;i<460;i++){
        const x=r()*w-180,z=y+r()*192,l=r()*560+20;
        c.strokeStyle=r()>.42?'#fff8d82a':'#8c491519';c.lineWidth=r()*1.85;
        c.beginPath();c.moveTo(x,z);c.bezierCurveTo(x+l*.2,z+5*r(),x+l*.8,z-5*r(),x+l,z);
        c.stroke()
      }
    }
    const light=c.createLinearGradient(620,100,1120,930);
    light.addColorStop(0,'#ac571825');light.addColorStop(.38,'#ffdb9a42');light.addColorStop(1,'#bd671d22');
    c.fillStyle=light;c.fillRect(0,0,w,h);
  });
  map.wrapS=map.wrapT=T.MirroredRepeatWrapping;map.repeat.set(5,5);
  // Project a single light pattern across the repeating boards, even on wide screens.
  const floorMat=new T.MeshBasicMaterial({map});
  floorMat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 board;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n board=(modelMatrix*vec4(transformed,1.0)).xz;');
    shader.fragmentShader='varying vec2 board;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
      'float slat=abs(mod(board.x*.87+board.y*.49+1.3,2.81)-1.405);'+
      'float beam=abs(mod(-board.x*.49+board.y*.87+1.4,6.4)-3.2);'+
      'float shadow=1.0-smoothstep(0.11,0.56,min(slat,beam));'+
      'shadow*=0.41-0.24*smoothstep(-4.0,3.0,board.y);'+
      'outgoingLight*=vec3(1.0)-shadow*vec3(.81,1.06,1.19);\n#include <opaque_fragment>');
  };
  plane(scene,95,76,floorMat,0,-1.075,0);
  const rug=texture(1280,1280,(c,w)=>{
    const r=seed(48),o=w/2;
    c.translate(o,o);c.fillStyle='#e6b987';c.beginPath();c.arc(0,0,630,0,2*pi);c.fill();
    for(let d=10;d<624;d+=12){
      c.beginPath();c.arc(0,0,d,0,2*pi);c.lineWidth=11;c.strokeStyle='#f6d6a8';c.stroke();
      const n=Math.floor(d*.60);
      for(let i=0;i<n;i++){
        const a=i*2*pi/n,x=d*Math.cos(a),y=d*Math.sin(a);
        c.fillStyle=r()>.48?'#ffefd5ae':'#b77c493d';
        c.beginPath();c.ellipse(x,y,6.85,3.85,a+.91,0,pi*2);c.fill();
      }
    }
    for(let j=0;j<73000;j++){
      const a=r()*pi*2,d=Math.sqrt(r())*625;
      c.fillStyle=j%3?'#fffef449':'#b272423b';c.beginPath();c.arc(Math.cos(a)*d,Math.sin(a)*d,r()*2.8,0,pi*2);c.fill()
    }
    c.beginPath();c.arc(0,0,583,0,2*pi);c.setLineDash([17,13]);c.strokeStyle='#bd7e45';c.lineCap='round';c.lineWidth=3.9;c.stroke();
    const a=c.createLinearGradient(-600,490,490,-600);
    a.addColorStop(0,'#8b431738');a.addColorStop(.5,'#e7934405');a.addColorStop(1,'#fff7c655');
    c.beginPath();c.arc(0,0,626,0,2*pi);c.fillStyle=a;c.fill()
  });
  contact(scene,16,16,-1.067,.82,-.28,.26).renderOrder=-5;
  plane(scene,13.65,14.56,new T.MeshBasicMaterial({map:rug,transparent:true,depthWrite:false}),0,-1.052,0).renderOrder=-4;
  const pad=texture(512,512,(c,w,h)=>{
    c.fillStyle='#6a320d';c.shadowColor='#65300e';c.shadowBlur=22;
    c.beginPath();c.moveTo(99,39);c.arcTo(473,39,473,473,61);
    c.arcTo(473,473,39,473,61);c.arcTo(39,473,39,39,61);c.arcTo(39,39,473,39,61);c.fill()
  });
  plane(scene,11.42,10.84,new T.MeshBasicMaterial({map:pad,transparent:true,opacity:.51,depthWrite:false}),-.20,-1.032,.14).renderOrder=-3;
  const basin=group(scene);
  const glaze=mat(0xc7dd88,38,0x584633);
  shell(basin,glaze,[
    [8.73,7.69,.84,-1.045,.36],[9.15,8.14,.94,-1.01,.62],
    [9.27,8.26,1.01,-.91,.71],[9.35,8.32,1.05,-.74,.78],
    [9.47,8.43,1.10,.55,1.02],[9.46,8.42,1.11,.645,1.12],
    [9.40,8.36,1.10,.69,1.08],[9.27,8.23,1.06,.72,1.18],
    [9.11,8.07,1.01,.715,1.14],[9.01,7.97,.98,.68,1.05],
    [8.97,7.93,.95,.6,.86],[8.94,7.9,.95,.48,.75],
    [8.87,7.84,.94,.08,.44],[8.63,7.59,.83,-.83,.33]
  ],16);
  basin.scale.z=1.066;
  const bed=slab(basin,mat(0xe1b27c,6,0x101010),8.86,7.85,.17,.92,.025,-.27);
  const plant=group(scene);plant.position.set(-4.92,-1.06,-6.8);
  contact(plant,3.4,3.7,.039,.65,-.38,.35);
  const bisque=mat(0xffe2b8,20),clay=mat(0x784226,6);
  add(plant,new T.CylinderGeometry(.89,.74,1.42,48),bisque,0,.71,0);
  add(plant,new T.CylinderGeometry(.83,.83,.18,40),clay,0,1.38,0);
  add(plant,new T.TorusGeometry(.866,.061,8,48),bisque,0,1.44,0).rotation.x=pi/2;
  const ribs=new T.InstancedMesh(new T.CylinderGeometry(.043,.032,1.34,6),bisque,34);
  const temp=new T.Object3D();
  for(let i=0;i<34;i++){
    const a=2*pi*i/34;
    temp.position.set(.816*Math.sin(a),.7,.816*Math.cos(a));temp.rotation.set(.103,a,0,'YXZ');temp.updateMatrix();ribs.setMatrixAt(i,temp.matrix)
  }
  plant.add(ribs);
  const leafM=[mat(0xa7bb44),mat(0x7d9b25),mat(0xc6ca49),mat(0x55812d)];
  for(let i=0;i<18;i++){
    const a=2.4*i,f=1-i/28;
    const leaf=orb(plant,leafM[i%4],Math.sin(a)*f,1.6+i*.05,Math.cos(a)*f,.445*f,.28*f,.862*f);
    leaf.rotation.set(i<6? .19:-.1-i*.037,a,.27*Math.cos(a),'YXZ')
  }
  function bucket(){
    const base=group(scene);
    contact(base,11,10,-1.022,.62,-.45,.39);
    const outer=mat(0x97c9ad,51),rim=mat(0xffe7bf,32),liner=mat(0x51443f,9),inside=mat(0x382c28,4,0x000000);
    add(base,new T.CylinderGeometry(3.46,2.76,2.25,76,1,true),outer,0,.08,0);
    const well=add(base,new T.CylinderGeometry(3.18,2.8,2.42,76,1,true),liner,0,.12,0);
    well.material.side=T.BackSide;
    inside.color.set(0x261b21);
    liner.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
        'outgoingLight*=0.26+0.74*max(dot(normalize(vViewPosition),normal),0.0);\n#include <opaque_fragment>');
    };
    add(base,new T.CylinderGeometry(2.88,2.8,.14,72),inside,0,-.92,0);
    const ring=(r,s,y,m)=>{const a=add(base,new T.TorusGeometry(r,s,14,72),m,0,y,0);a.rotation.x=pi/2};
    ring(3.31,.21,1.20,rim);ring(3.11,.079,1.15,liner);ring(3.39,.093,.87,outer);
    const cap=group(base);cap.position.set(0,1.14,-3.19);cap.rotation.x=1.54;
    add(cap,new T.CylinderGeometry(3.26,3.32,.28,64),outer,0,0,-3.16);
    add(cap,new T.CylinderGeometry(2.93,2.98,.09,64),rim,0,.155,-3.16);
    add(cap,new T.CylinderGeometry(2.76,2.85,.10,64),outer,0,.207,-3.16);
    // The flipped-up lid reveals the paw embossed on its inner face.
    add(cap,new T.CylinderGeometry(2.96,2.99,.13,64),rim,0,-.14,-3.16);
    add(cap,new T.CylinderGeometry(2.80,2.84,.16,64),outer,0,-.18,-3.16);
    orb(cap,rim,0,.27,-2.54,.91,.14,.67);
    for(const i of [-1.5,-.5,.5,1.5]){
      const pad=orb(cap,rim,i*.68,.27,-3.76+.25*i*i,.293,.16,.39);
      pad.rotation.y=-i*.32
    }
    slab(cap,rim,1.57,.52,.34,.25,.08,-.57,-3.17);
    slab(base,rim,1.8,.63,.29,.18,.055,1.17,-3.22);
    return base
  }
  return {basin,bed,glaze,bin:bucket(),plant,slab}
}
;
// Static granules are batched. Only the scoop load and the falling grains
// change every frame. A soft analytical shadow follows the moving tool.
function litterField(T,scene,tools,rig){
  const {group,mat,color}=tools,r=seed(342);
  const grain=new T.CapsuleGeometry(.069,.126,2,7);
  const ice=new T.IcosahedronGeometry(.11,0);
  const s=new T.Object3D();
  const aim=new T.Vector3(),pit=new T.Vector3();
  const tint=mat(0xffffff,14,0x201712);
  tint.onBeforeCompile=shader=>{
    shader.uniforms.shovel={value:aim};shader.uniforms.pit={value:pit};
    shader.vertexShader='uniform vec3 pit; varying vec3 vp; varying float occlusion;\n'+shader.vertexShader.replace('#include <project_vertex>',
      'vec3 ctr=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;'+
      'float pd=length(ctr.xz-pit.xz);float hollow=(1.0-smoothstep(.22,.89,pd))*pit.y;'+
      'float bank=(1.0-smoothstep(.05,.32,abs(pd-.92)))*pit.y;'+
      'vp=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;'+
      'vp.y+=.18*bank-.39*hollow;vp.xz+=(ctr.xz-pit.xz)*.11*hollow;'+
      'vec4 mvPosition=viewMatrix*vec4(vp,1.0);gl_Position=projectionMatrix*mvPosition;'+
      'occlusion=(1.0-.58*hollow+.08*bank)*(.64+.36*smoothstep(-.35,.9,normalize(mat3(instanceMatrix)*normal).y));');
    shader.fragmentShader='varying vec3 vp; varying float occlusion;\nuniform vec3 shovel;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
    'vec2 d=vp.xz-shovel.xz+vec2(.18,-.17)*shovel.y;'+
    'float r=length(d)/(1.56+max(0.0,shovel.y)*.33);'+
    'float amount=(1.0-smoothstep(.33,1.33,r))*clamp(.64-shovel.y*.112,.19,.60);'+
    'vec2 handle=vec2(abs(d.x)-0.53*d.y-0.05,d.y);'+
    'amount=max(amount,0.43*(1.0-smoothstep(0.06,0.63+0.28*shovel.y,abs(handle.x)))*smoothstep(0.68,1.71,handle.y));'+
    'if(shovel.y<0.0){vec2 q=vp.xz-shovel.xz;amount=.76*(1.0-smoothstep(.38,1.98,length(q)));}'+
    'float light=1.00+0.055*sin(vp.x+0.74*vp.z);'+
    'float noise=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);'+
    'outgoingLight*=(occlusion*light+.045*noise)*(vec3(1.0)-amount*vec3(.87,1.0,1.10));\n#include <opaque_fragment>');
  };
  const pale=[0xffe0ad,0xffe8c3,0xffd6a0,0xffeac4,0xffe0b0,0xffe6b0,0xffedd3].map(color);
  const cool=[0x89cde7,0xdcfbff,0x8fc2ff,0xd9e9ff,0xafe0f5].map(color);
  function batch(parent,count,material){
    const obj=new T.InstancedMesh(grain,material,count);parent.add(obj);obj.frustumCulled=false;
    obj.count=0;return obj
  }
  function place(obj,i,x,y,z,theta,yaw,scale,c,blue){
    obj.geometry=blue?ice:grain;s.position.set(x,y,z);
    s.rotation.set(theta,yaw,.21*Math.sin(theta*7),'YXZ');
    s.scale.set(scale,scale*(blue? .99:1.06),scale*.93);s.updateMatrix();
    obj.setMatrixAt(i,s.matrix);
    if(c)obj.setColorAt(i,c)
  }
  function finish(obj,n){
    obj.count=n;obj.instanceMatrix.needsUpdate=true;
    if(obj.instanceColor)obj.instanceColor.needsUpdate=true
  }
  function paint(random,blue,brightness){
    const colors=blue?cool:pale;
    return colors[Math.floor(random()*colors.length)].clone().multiplyScalar(brightness)
  }
  const bed=group(scene),base=batch(bed,5000,tint);
  let lastKind=-1;
  function fill(blue){
    if(lastKind===blue)return;
    lastKind=blue;
    let n=0;
    const r=seed(73);
    for(let z=-3.82;z<=3.83;z+=.147)for(let x=-4.34;x<=4.35;x+=.148){
      const dx=Math.max(0,Math.abs(x)-3.47),dz=Math.max(0,Math.abs(z)-2.95);
      if(dx*dx+dz*dz>.83)continue;
      const y=(r()-.46)*.092+.03*Math.sin(x*3+z*5);
      const edge=clamp(Math.min(4.42-Math.abs(x),z+3.91,3.91-z)*1.63,0,1);
      const shade=(.63+edge*.38+.65*y)*(.93+.07*Math.cos(x+z));
      place(base,n++,x+r()*.13-.07,y,z+r()*.125-.06,1.55+(r()-.5)*1.54,r()*pi,.8+r()*.47,
        paint(r,blue,shade),blue)
    }
    finish(base,n);
    for(const p of humps)p.kind=-1
  }
  const humps=Array.from({length:5},()=>({obj:batch(bed,270,tint),kind:-1}));
  function mound(i,blue,a,x,z,size){
    const p=humps[i],mesh=p.obj;
    mesh.visible=true;mesh.position.set(x,0,z);mesh.scale.setScalar(size);
    if(p.kind===blue&&p.id===a.id)return;
    p.kind=blue;p.id=a.id;
    const r=seed(a.id*2719+5);
    for(let n=0;n<243;n++){
      const d=Math.sqrt(r()),ang=n*2.399+r()*.14;
      const u=d*Math.sin(ang),v=d*Math.cos(ang);
      const y=.68*Math.pow(1-d*d,1.56)+.028+(r()-.45)*.102;
      place(mesh,n,u*.96,y,v*.91,1.5+u*.6+(r()-.5)*1.4,r()*pi,.91+r()*.32,
        paint(r,blue,clamp(1.14+.30*u-.26*v-.26*d,.42,1.26)),blue)
    }
    finish(mesh,243)
  }
  const toolMat=mat(0xffffff,17,0x1e1711);
  const heap=batch(rig,416,toolMat),fall=batch(scene,340,toolMat);
  const pieces=[],flying=[];
  for(let i=0;i<410;i++){
    const a=r()*pi*2,d=Math.sqrt(r());
    pieces.push({x:.981*d*Math.sin(a),z:.976*d*Math.cos(a),h:(.43+r()*.56)*(1-d*d*.73),
      angle:1+r(),yaw:r()*pi,s:.85+r()*.48,shade:.78+r()*.34})
  }
  function fillScoop(dust,blue,bump){
    const n=Math.ceil(410*dust),k=seed(177);
    for(let i=0;i<n;i++){
      const p=pieces[i];
      place(heap,i,p.x+.06*bump,.11+p.h*dust,p.z,p.angle+bump*.2,p.yaw,p.s,paint(k,blue,p.shade),blue)
    }
    finish(heap,n)
  }
  function spray(count,dir,blue,point,push){
    rig.updateMatrixWorld(true);
    for(let i=0;i<count&&flying.length<335;i++){
      const p=point?point.clone():new T.Vector3((Math.floor(r()*5)-2)*.362,-.077,(r()-.5)*1.53).applyMatrix4(rig.matrixWorld);
      const vel=new T.Vector3(dir*(r()+.2)+(r()-.5)*1.8,point?2+r()*3:-r()*1.25,(r()-.5)*2.5);
      if(push){vel.x+=push.x;vel.z+=push.z;vel.y*=.76}
      flying.push({p,vel,a:r()*6,s:.69+r()*.43,blue,c:paint(r,blue,.97),age:0})
    }
  }
  function step(dt){
    let n=0;
    for(let i=flying.length-1;i>=0;i--){
      const f=flying[i];
      f.age+=dt;f.vel.y-=26*dt;f.p.addScaledVector(f.vel,dt);f.a+=6*dt;
      if(f.p.y<.11&&f.vel.y<0){
        f.p.y=.11;f.vel.y*=-.19;f.vel.x*=.5;f.vel.z*=.5;
        if(f.vel.y<.7)f.age=1
      }
      if(f.age>.78){flying.splice(i,1);continue}
      place(fall,n++,f.p.x,f.p.y,f.p.z,f.a,i*2.1,f.s,f.c,f.blue)
    }
    finish(fall,n)
  }
  function swatch(blue){
    const sample=new T.Group(),mesh=batch(sample,550,toolMat);
    const q=seed(412);
    for(let i=0;i<550;i++){
      const d=Math.sqrt(q()),a=q()*pi*2;
      place(mesh,i,d*1.46*Math.cos(a),.65*(1-d*d)+q()*.33,d*1.17*Math.sin(a),
        .96+q(),q()*pi,.88+q()*.37,paint(q,blue,.73+q()*.33),blue)
    }
    finish(mesh,550);
    return sample
  }
  return {swatch,bed,aim,pit,humps,fill,mound,fillScoop,step,spray,flying}
}
;
// Match the saved visit clock, including a reload in the middle of an action.
// World travel and orientation belong to the stage. The clips are in place.
const catBeats=[
  [0,'Enter'],[1.10,'Dig'],[3.25,'TurnToPit'],[4.71,'Squat'],
  [7.43,'TurnBack'],[8.98,'Cover'],[10.86,'Sniff'],[12.58,'Leave']
];

// When a custom texture is missing or fails to decode,
// place calico patches in bind space so they stay attached to the moving skin.
function calicoCoat(material,part){
  const mat=material.clone();
  mat.onBeforeCompile=shader=>{
    shader.uniforms.coatPart={value:part};
    shader.vertexShader='varying vec3 furPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nfurPoint=position;');
    shader.fragmentShader='uniform float coatPart; varying vec3 furPoint;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',`#include <map_fragment>
      vec3 p=furPoint;
      vec3 c=diffuseColor.rgb;
      float gold=smoothstep(0.025,0.15,c.r-c.b)*smoothstep(0.008,0.078,c.g-c.b);
      vec3 cream=vec3(1.0,0.91,0.79)*(0.84+0.16*c.r);
      vec3 cocoa=vec3(0.085,0.044,0.037)*(0.62+0.42*c.r);
      vec3 fur=cream;
      if(coatPart<0.5){
        float spot=length((p.xz-vec2(-0.045,0.008))*vec2(1.0,1.12));
        float saddle=length((p.xz-vec2(0.055,-0.115))*vec2(1.0,1.2));
        fur=mix(fur,c,1.0-smoothstep(0.075,0.082,saddle));
        fur=mix(fur,cocoa,1.0-smoothstep(0.079,0.087,spot));
        if(p.z < -0.13 && p.x < -0.04)fur=c;
      }else if(coatPart<1.5){
        float blaze=abs(p.x+0.013)-0.019+0.34*(p.y-0.255);
        fur=mix(cream,p.x>0.0?cocoa:c,smoothstep(-0.005,0.003,blaze));
      }else{
        fur=mix(cocoa,c,smoothstep(-0.373,-0.358,p.z));
      }
      diffuseColor.rgb=mix(c,fur,gold);`);
  };
  return mat
}
async function importVisitor(T,pack){
  const raw=atob(pack.data),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  const gltf=await new pack.io.GLTFLoader().parseAsync(bytes.buffer,'');
  const clips=new Map(gltf.animations.map(a=>[a.name,a]));
  // One live rig and one for the menu. Keep the active coat and the last
  // few viewed ones, instead of allocating 14 skeletons and 14 GPU textures.
  const cache=new Map(),pending=new Set(),loader=new T.TextureLoader();
  function texture(kind){
    const src=pack.skins[catTypes[kind]];
    if(!src)return kind>1&&pack.pendingCoats?undefined:null;
    if(cache.has(kind)){
      const map=cache.get(kind);cache.delete(kind);cache.set(kind,map);return map
    }
    if(!pending.has(kind)){
      pending.add(kind);
      loader.loadAsync(src).then(map=>{
        map.flipY=false;map.colorSpace=T.SRGBColorSpace;
        return map
      }).catch(err=>{console.warn('Cat skin',catTypes[kind],err);return null}).then(map=>{
        pending.delete(kind);cache.set(kind,map);
        for(const [id,old] of cache){
          if(cache.size<=4)break;
          if(id===live.kind)continue;
          cache.delete(id);if(old)old.dispose()
        }
      })
    }
    return undefined
  }
  function create(){
    const root=new T.Group(),model=pack.io.clone(gltf.scene);
    root.add(model);
    const markers={},materials=new Map(),parts=[];
    model.traverse(n=>{
      if(n.isMesh){
        if(!n.material.map)throw Error('Cat2 texture unavailable');
        const base=n.material,name=n.userData.name||n.name;
        const part=name.startsWith('Body')?0:/^(Head|Ear)/.test(name)?1:name.startsWith('Tail')?2:-1;
        if(!materials.has(base))materials.set(base,base.clone());
        parts.push({n,base,part,custom:materials.get(base)});
        n.frustumCulled=false
      }else if(n.userData.name)markers[n.userData.name.replace(/\.\d+$/,'')]=n;
    });
    function wear(kind){
      const map=texture(kind);
      if(map===undefined)return false;
      if(this.kind===kind&&this.map===map)return true;
      this.kind=kind;this.map=map;
      for(const item of parts){
        const {n,base,part,custom}=item;
        if(map){custom.map=map;n.material=custom}
        else if(kind===1&&part>=0){
          if(!item.fallback)item.fallback=calicoCoat(base,part);
          n.material=item.fallback
        }else n.material=base
      }
      return true
    }
    const mixer=new T.AnimationMixer(model);
    let action,beat=-1;
    function sample(t){
      let i=catBeats.length-1;
      while(i>0&&t<catBeats[i][0])i--;
      const [start,name]=catBeats[i],end=i+1<catBeats.length?catBeats[i+1][0]:catSeconds;
      if(beat!==i){
        if(action)action.stop();
        action=mixer.clipAction(clips.get(name)).reset().setLoop(T.LoopOnce,1);
        action.clampWhenFinished=true;action.play();beat=i
      }
      action.time=clamp((t-start)/(end-start),0,1)*action.getClip().duration;
      mixer.update(0);
      root.updateMatrixWorld(true);
      return name
    }
    return {root,sample,markers,wear}
  }
  const live=create(),portrait=create();
  portrait.sample(1.10);
  return {live,ready:i=>texture(i)!==undefined,preview(i){return portrait.wear(i)?portrait.root:null}}
}
;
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
    return (m.p.gear[1]? .93:.63)+.12+radius
  }
  function release(m,slot,grip,obj,free,clear){
    const i=slot.slot,side=m.side,t=m.age;
    const shape=bounds[slot.a.k],size=obj.scale.x;
    // A hard shake can remove the last slot. Centre the remaining items
    // and fan them apart once they are clear of the tray.
    const count=m.hand.length;
    const rank=count===1?0:i===2?2:side>0?1-i:i;
    const maxRadius=clear-(m.p.gear[1]? .93:.63)-.12;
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
;
// Render the playfield in 3D, then composite the UI at the native text resolution.
let studio=null,stageError='';
function makeStudio(){
  const T=window.THREE;
  const surface=document.createElement('canvas');
  const options={alpha:true,antialias:true,depth:true,preserveDrawingBuffer:true,powerPreference:'low-power'};
  const gl=surface.getContext('webgl2',options)||surface.getContext('webgl',options);
  if(!gl||!T||(!gl.drawArraysInstanced&&!gl.getExtension('ANGLE_instanced_arrays')))return null;
  const renderer=new T.WebGLRenderer(Object.assign({canvas:surface,context:gl},options));
  renderer.outputColorSpace=T.SRGBColorSpace;
  const camera=new T.PerspectiveCamera(32,1,.2,88);
  const scene=new T.Scene(),tools=workshop(T);
  const {v,group,scoop,marker,treasure}=tools;
  const env=furnish(T,scene,tools);
  const grip=group(scene),toolshed=[scoop(grip,false),scoop(grip,true)];
  const sand=litterField(T,scene,tools,grip),ring=marker(scene);
  const cats=[];
  function kitty(i){
    const k=i===0?0:1;
    return cats[k]||(cats[k]=makeCat(T,scene,tools,k))
  }
  const objects=Array.from({length:3},()=>[0,1,2,3].map(k=>treasure(grip,k)));
  const falling=Array.from({length:3},()=>[0,1,2,3].map(k=>treasure(scene,k)));
  const xOf=a=>(a.x-.5)*7.66,zOf=a=>(a.y-.5)*7.174;
  const ray=new T.Raycaster(),plane=new T.Plane(v(0,1,0),0);
  let scale=40,offset=14,lastSize='',lastTime=0,lastKey='',active,quality=1,slow=0;
  let spill=[],lastPose,armAmount=0,digFrom=0,following=false;
  const pourGuide3D=pourGuide(T,objects[0]);
  let startRoll=0;
  const pressure=()=>game.mode==='aim'&&motion.dipStart?clamp(motion.digAngle*180/(pi*motion.dip),0,1):0;
  const toPoint=q=>{
    ray.setFromCamera(new T.Vector2(q.x*2/W-1,1-q.y*2/H),camera);
    const hit=ray.ray.intersectPlane(plane,v());
    if(!hit)return null;
    return {x:hit.x/7.66+.5,y:hit.z/7.174+.5,inside:Math.abs(hit.x)<4.47&&Math.abs(hit.z)<4.22}
  };
  function visitTarget(m){
    return m.p.pile.find(a=>a.id===m.visitor.id)||{x:.42,y:.42}
  }
  function frameCamera(m){
    const {bedY,roomScale}=honeyLayout();
    const turn=m.turn;
    // Lower the eye line just for the visit so the paws and pit remain visible.
    const focus=m.visiting?ease(m.age/1.22)*ease((catSeconds-m.age)/1.22):0;
    const spot=focus?visitTarget(m):m;
    const track=focus?m.visitPose.look*(xOf(spot)>0?-1:1)*.68:0;
    const lookX=(xOf(spot)*.62+track)*focus,lookZ=zOf(spot)*.61*focus;
    const swivel=.24*focus*clamp(xOf(spot)/1.5,-1,1);
    scale=roomScale*(1+.15*focus);
    offset=Math.max(14,W*.5/scale+7.1);
    env.bin.position.x=offset;
    env.bin.visible=turn>.001;
    env.basin.visible=sand.bed.visible=turn<.999;
    const distance=31-1.5*turn-Math.sin(pi*turn)*1.65;
    const tilt=.448+.217*turn+.10*Math.sin(pi*turn)+.443*focus;
    const aimX=offset*turn+lookX,aimY=1.41*turn+.96*focus;
    camera.aspect=W/H;
    camera.fov=2*Math.atan(H/(scale*distance*2))*180/pi;
    const horizontal=Math.sin(tilt)*distance;
    camera.position.set(aimX+Math.sin(pi*turn)*2.5+horizontal*Math.sin(swivel),aimY+Math.cos(tilt)*distance,lookZ+horizontal*Math.cos(swivel));
    camera.lookAt(aimX,aimY,lookZ);camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9]=2*bedY/H-1;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
  }
  function dispatch(name,data){
    if(name==='pour')startRoll=game.tilt;
    if(name==='scoop')digFrom=armAmount;
    if(name==='sand')sand.spray(Math.round(14+data.off*203),data.dir,data.crystal);
    if(name==='drop'){
      const start=v(0,.56,0);grip.localToWorld(start);
      spill.push({a:data,start,t:0});
    }
    if(name==='contact')sand.spray(26,0,game.p.gear[0],v(xOf(game),.25,zOf(game)));
    if(name==='phase'&&data==='sift')sand.spray(13,0,game.p.gear[0]);
    lastKey=''
  }
  function step(dt){
    armAmount=mix(armAmount,pressure(),Math.min(1,dt*14));
    for(let j=spill.length-1;j>=0;j--){
      const d=spill[j];d.t+=dt;
      if(d.t>.44){
        sand.spray(23,1,game.p.gear[0],v(xOf(d.a),.22,zOf(d.a)));
        spill.splice(j,1)
      }
    }
    sand.step(dt)
  }
  function showBed(m){
    let n=0;
    const blue=m.p.gear[0];
    sand.fill(blue);
    env.bed.material.color.set(blue?0x95c5dc:0xd3a066);
    env.glaze.color.set(m.p.gear[2]?0xffadd0:0xb5d694);
    for(const a of m.p.pile){
      const carried=m.hand.some(s=>s.a.id===a.id);
      if(a.id===m.concealed||spill.some(s=>s.a.id===a.id))continue;
      const k=carried?(m.mode==='dig'?1-ease((m.digProgress-.30)/.32):0):1;
      const gain=m.visiting&&a.id===m.visitor.id?ease(m.visitPose.cover/4):1;
      if(k*gain>.01)sand.mound(n++,blue,a,xOf(a),zOf(a)/1.066,k*gain)
    }
    while(n<sand.humps.length)sand.humps[n++].obj.visible=false;
    const replacing=swap>0;
    sand.bed.scale.z=1.066;
    sand.bed.position.y=replacing?-.24*ease(swap/.73):0;
    sand.bed.rotation.x=replacing?Math.sin(swap*2.8)*.065:0;
    ring.visible=m.mode==='aim'&&!replacing;
    if(ring.visible){
      const near=m.near(m.p.gear[1]? .222:.154).length>0;
      ring.position.set(xOf(m),near? .45:.25,zOf(m));
      ring.scale.setScalar((m.p.gear[1]?1.21:1.015)*(1+.023*Math.sin(clock*4)));
    }
  }
  let lastRake=-1,imported=null;
  let unavailable=false;
  function waitingForCat(kind){
    return imported?!imported.ready(kind):!unavailable
  }
  function failedVisitor(){
    if(!imported){unavailable=true;canvas.dataset.catModel='fallback'}
  }
  async function installVisitor(){
    try{
      imported=await importVisitor(T,window.LitterCat);
      imported.live.root.visible=false;scene.add(imported.live.root);
      for(const key of icons.keys())if(key.startsWith('cat-'))icons.delete(key);
      webTimings.cat=performance.now();
      canvas.dataset.catModel='Cat2';lastKey=''
    }catch(err){failedVisitor();console.warn('Cat2 unavailable',err)}
  }
  function showVisitor(m){
    grip.visible=!m.visiting;
    for(const c of cats)if(c)c.root.visible=false;
    if(imported)imported.live.root.visible=false;
    sand.pit.set(0,0,0);env.bed.position.y=-.27;
    if(!m.visiting){
      lastRake=-1;
      if(canvas.dataset.catClip){delete canvas.dataset.catClip;delete canvas.dataset.catSkin}
      return
    }
    const visit=m.visitor;
    if(waitingForCat(visit.kind))return;
    const rig=imported&&imported.live.wear(visit.kind)?imported.live:null;
    const cat=rig||kitty(visit.kind),obj=cat.root;
    const pile=visitTarget(m);
    const px=xOf(pile),pz=zOf(pile),t=m.age;
    const side=px>0?-1:1;
    const h=m.visitPose;
    const approach=1-ease(t/1.07),leave=ease((t-12.58)/1.22);
    const leap=Math.sin(pi*(approach+leave));
    // Work from the inner side of the target. Pivot the pelvis over the same
    // hole, then walk around its edge to bring the nose back over the mound.
    const start=Math.atan2(-side*Math.max(1.55,Math.abs(px)),pz*(pz<0? .44:.93));
    // Stop alongside the pile so the muzzle is visible from the play camera.
    const orbit=-side*.12*ease((t-7.64)/1.46);
    const profile=1.12+.47*ease((-pz-1.05)/1.65);
    const facing=mix(start+orbit,-side*profile,h.look);
    const dx=Math.sin(facing),dz=Math.cos(facing);
    // Cat2 front paw, toilet and lowered nose markers sit about 0.13,
    // -0.18 and 0.225 metres from the rig centre along local Z.
    const reach=rig?1.26+.33*h.pivot+.30*h.stride+.94*h.look:
      2.22-1.22*h.pivot+.28*h.stride+.22*h.sniff;
    const arc=.57*side*h.stride;
    const x=px-dx*reach+dz*arc,z=pz-dz*reach-dx*arc;
    const departure=-side*1.65*ease((t-12.23)/.78);
    const angle=facing+side*pi*h.pivot+departure;
    obj.visible=true;
    obj.rotation.y=angle;
    obj.position.set(x-8*dx*approach+Math.sin(angle)*8.6*leave,
      .028+1.58*leap,z-8*dz*approach+Math.cos(angle)*8.6*leave);
    const size=1-ease((approach+leave-.82)/.18);
    obj.visible=size>.001;
    obj.scale.setScalar((rig?9:.84)*Math.max(.001,size));
    const working=ease((t-.88)/.32)*(1-ease((t-3.01)/.32))+ease((t-8.69)/.32)*(1-ease((t-10.66)/.32));
    const glance=Math.sin(pi*ease((t-10.62)/.78));
    const walk=Math.max(leap,h.stride,Math.sin(pi*h.look)*.73);
    if(rig){
      const clip=rig.sample(t);
      if(canvas.dataset.catSkin!==catTypes[visit.kind])canvas.dataset.catSkin=catTypes[visit.kind];
      if(canvas.dataset.catClip!==clip)canvas.dataset.catClip=clip
    }else cat.pose(t,side,walk,h.down,h.scratch,h.paw,h.sniff,working,glance);
    sand.aim.set(obj.position.x,-1,obj.position.z);
    sand.pit.set(px,h.pit,pz);env.bed.position.y-=.43*h.pit;
    if(visit.id&&t>6.72&&h.cover<3.75){
      const find=falling[0][pile.k%2];
      find.visible=true;find.rotation.set(0,.32,0);
      find.position.set(px,-.22+.13*h.cover/4,pz);
      find.scale.setScalar(.81*ease((t-6.72)/.35)*(1-ease(h.cover/3.75)))
    }
    const action=h.dig+h.cover;
    if(h.scratch>.63&&Math.floor(action)!==lastRake){
      lastRake=Math.floor(action);
      const sign=h.cover>0?1:-1,sideStep=(h.paw?1:-1)*.3;
      const origin=v(px+dz*sideStep-dx*(sign>0? .73:.08),.15,pz-dx*sideStep-dz*(sign>0? .73:.08));
      const paw=rig&&rig.markers[h.paw?'PawTip.R':'PawTip.L'];
      if(paw){paw.getWorldPosition(origin);origin.y=.15}
      sand.spray(25,0,m.p.gear[0],origin,v(dx*sign*3.05,0,dz*sign*3.05))
    }
  }
  function showTool(m){
    const t=m.age,dig=m.mode==='dig',aiming=m.mode==='aim',back=m.mode==='back',tip=m.mode==='tip',pour=m.mode==='pour';
    const wide=m.p.gear[1];
    toolshed[0].visible=!wide;toolshed[1].visible=!!wide;
    // The blade travels into the selected pile, then arcs back up to the camera.
    const a=xOf(m),b=zOf(m);
    const direction=a>1.46?-1:1;
    const overX=a+2.80*direction,overZ=b+(b>1.5? .31:.947);
    const progress=m.digProgress;
    const press=dig?mix(.69*digFrom,1,ease(progress/.335)):armAmount*.69;
    const bite=dig?ease((progress-.32)/.29):0;
    const pitch=.026-1.075*press*(1-bite);
    const up=aiming?0:dig?ease((progress-.48)/.52):back?1-ease(t/.55):1;
    const turn=m.turn,shake=tip||pour||back?0:m.wobble;
    const tipAngle=tip?m.tilt:pour?mix(startRoll,pi*.5*m.side,ease(t/.33)):back?m.side*pi*.5*up:0;
    const lean=ease(Math.abs(tipAngle)/(pi*.5));
    const clear=lean?pourGuide3D.clearance(m):0;
    const shakeX=shake*.59;
    let targetX=overX,targetZ=overZ;
    if(!lastPose){lastPose={x:targetX,z:targetZ}}
    following=false;
    if(aiming||dig){
      following=Math.hypot(targetX-lastPose.x,targetZ-lastPose.z)>.04;
      lastPose.x=mix(lastPose.x,targetX,.42);lastPose.z=mix(lastPose.z,targetZ,.42);
      targetX=lastPose.x;targetZ=lastPose.z;
    }
    // Rotate about the cutting lip as it contacts the selected point.
    // The handle rises and stays above the litter while the blade levels out.
    const tiltReach=1.18*Math.cos(pitch)*(1-bite);
    const plunge=ease((progress-.135)/.24);
    const hover=1.12+.032*Math.sin(3*clock);
    const height=dig?mix(hover,.06,plunge):mix(hover,.32,press);
    let x=mix(mix(targetX,a+direction*(.47*tiltReach-.13*bite),press),shakeX-.14*turn,up);
    let z=mix(mix(targetZ,b+.88*tiltReach-.17*bite,press),.09+.11*turn,up);
    let y=mix(height-1.16*Math.sin(pitch)*press+.23*Math.sin(pi*up),3.39+.34*turn+.08*Math.abs(shake),up);
    if(swap){const k=ease(Math.min(1.12-swap,swap)*6);x+=5*k;z+=2*k}
    // Centre the handle during the pan, then swing it out of the landing lane.
    const yaw=mix(.487*direction,.14*(1-turn),up)+shake*.065-
      Math.sign(tipAngle)*(m.hand.length>1? .38:.24)*lean;
    grip.scale.setScalar(1+up*.20+.095*wide);
    // Move opposite the downhill side, in the blade's own yaw plane. At
    // full tilt the release lane runs through the centre of the opening.
    const shift=Math.sign(tipAngle)*lean*clear*grip.scale.x;
    x+=.14*lean-shift*Math.cos(yaw);
    z+=-.20*lean+shift*Math.sin(yaw);
    grip.position.set(x+turn*offset,y+.18*lean,z);
    grip.rotation.set(mix(pitch,.082,up)*(1-lean),yaw,-tipAngle+shake*.135,'YXZ');
    grip.updateMatrixWorld(true);sand.aim.copy(grip.position);
    const carried=!aiming&&!back&&!m.released&&(!dig||progress>.43);
    const heap=carried?m.dust*(dig?ease((progress-.43)/.245):1):0;
    sand.fillScoop(heap,m.p.gear[0],shake);
    for(const row of objects)for(const o of row)o.visible=false;
    for(const row of falling)for(const o of row)o.visible=false;
    if(carried)for(const slot of m.hand){
      const idx=slot.slot;
      const px=m.startN>1?[-.57,.57,0][idx]:0,pz=m.startN>2?(idx===2? .46:-.45):0;
      const reveal=ease((slot.threshold+.38-m.dust)/.38);
      const size=pourGuide3D.sizeOf(m,slot)*reveal;
      if(size<.01)continue;
      const obj=objects[idx][slot.a.k];
      obj.visible=true;
      obj.position.set(px+m.roll*shake*.39,.053-(1-reveal)*.26,pz);
      obj.scale.setScalar(size);
      obj.rotation.set(0,-yaw,-shake*.15);
      if(pour)pourGuide3D.release(m,slot,grip,obj,falling[idx][slot.a.k],clear)
    }
    spill.slice(0,3).forEach((s,i)=>{
      const obj=falling[i][s.a.k],v=clamp(s.t/.44,0,1);
      obj.visible=true;
      obj.position.set(mix(s.start.x,xOf(s.a),v),mix(s.start.y,.03,v)+4.8*v*(1-v),mix(s.start.z,zOf(s.a),v));
      obj.rotation.set(v*3,.28,v*5);obj.scale.setScalar(1-v*.54);
    });
  }
  function draw(m){
    const time=performance.now();
    const moving=m.mode!=='aim'||swap>0||sand.flying.length||spill.length||Math.abs(armAmount-pressure())>.01||following;
    const pixels=Math.min(density*U,Math.sqrt(1350000/(W*H)))*quality;
    const w=Math.round(W*pixels),h=Math.round(H*pixels);
    if(w+'x'+h!==lastSize){renderer.setSize(w,h,false);lastSize=w+'x'+h;lastKey=''}
    if(active!==m){
      active=m;lastKey='';spill=[];sand.flying.length=0;lastPose=null;armAmount=0;sand.step(0)
    }
    const key=m.mode+'|'+m.x+'|'+m.y+'|'+m.p.gear.join('')+'|'+m.p.seq+'|'+m.p.clean+'|'+Math.round(armAmount*10)+'|'+m.p.pile.length;
    if(key!==lastKey||!panel&&time-lastTime>(moving?11:73)){
      if(lastTime&&moving&&time-lastTime>73&&time-lastTime<170)slow++;else slow=Math.max(0,slow-1);
      if(slow>19&&quality>.7){quality=Math.max(.7,quality*.82);slow=0}
      frameCamera(m);showBed(m);showTool(m);showVisitor(m);renderer.render(scene,camera);lastTime=time;lastKey=key;
    }
    g.drawImage(surface,0,0,W,H)
  }
  surface.addEventListener('webglcontextlost',e=>{e.preventDefault();stageError='3D 画面暂不可用';canvas.dataset.renderer='2d'});
  surface.addEventListener('webglcontextrestored',()=>{stageError='';lastKey='';canvas.dataset.renderer='3d'});
  const resting=()=>!following&&armAmount<.01&&!pressure()&&!spill.length&&!sand.flying.length;
  const icons=new Map();
  canvas.dataset.catModel='loading';
  if(window.LitterCat)installVisitor();
  else{
    document.addEventListener('littercatready',installVisitor,{once:true});
    if(document.readyState==='complete')failedVisitor();
    else window.addEventListener('load',()=>{if(!window.LitterCat)failedVisitor()},{once:true})
  }
  // A failed or interrupted download must never leave a visitor hidden forever.
  setTimeout(()=>{
    if(!imported)failedVisitor();
    if(window.LitterCat&&window.LitterCat.pendingCoats)window.LitterCat.pendingCoats=false
  },15000);
  // Render each preview once in a corner of the same offscreen surface.
  // The full playfield has already been composited under the menu.
  function thumb(kind,idx){
    const key=kind+'-'+idx;
    if(icons.has(key))return icons.get(key);
    if(kind==='cat'&&waitingForCat(idx))return null;
    const n=Math.min(kind==='cat'?224:384,surface.width,surface.height);
    const preview=new T.Scene();
    for(const obj of scene.children)if(obj.isLight)preview.add(obj.clone());
    const root=group(preview);
    let model,angle=.61,yaw=-.26;
    if(kind==='find'){
      model=objects[0][idx].clone();model.position.set(0,0,0);
      model.rotation.set(0,0,0);model.scale.setScalar(1);
      if(idx===3)angle=1.12
    }else if(kind==='cat'){
      if(imported){
        model=imported.preview(idx);
        if(!model)return null;
        angle=.24;yaw=.43;
      }else{
        kitty(idx).pose(0,1,0,0,0);
        model=kitty(idx).root.clone();model.position.set(0,0,0);
        model.rotation.set(0,0,0);model.scale.setScalar(1);angle=.50;yaw=.81;
      }
    }else if(kind==='scoop'){
      model=toolshed[idx].clone();angle=1.11;yaw=.65
    }else if(kind==='tray'){
      model=env.basin.clone();angle=.75;yaw=-.32;
      const rim=model.children[0];
      rim.material=rim.material.clone();rim.material.color.set(idx?0xffadd0:0xb5d694);
      model.children[1].material=tools.mat(0xedbe87);
    }else model=sand.swatch(idx);
    model.visible=true;root.add(model);
    root.rotation.set(angle,yaw,0);
    root.updateMatrixWorld(true);
    const bounds=new T.Box3().setFromObject(root,true);
    const centre=bounds.getCenter(v()),extent=bounds.getSize(v());
    const s=Math.max(extent.x,extent.y)*.53;
    const lens=new T.OrthographicCamera(-s,s,s,-s,.1,64);
    lens.position.copy(centre);lens.position.z+=26;
    const target=document.createElement('canvas');
    target.width=target.height=n;
    try{
      renderer.setViewport(0,0,n,n);renderer.setScissor(0,0,n,n);renderer.setScissorTest(true);
      renderer.render(preview,lens);
      target.getContext('2d').drawImage(surface,0,surface.height-n,n,n,0,0,n,n);
      icons.set(key,target)
    }finally{
      renderer.setScissorTest(false);renderer.setViewport(0,0,surface.width,surface.height);
      if(kind==='tray'){model.children[0].material.dispose();model.children[1].material.dispose()}
      if(kind==='sand')model.children[0].dispose();
      renderer.renderLists.dispose();lastKey=''
    }
    return target
  }
  return {draw,step,dispatch,toPoint,resting,thumb,waitingForCat}
}
function startStudio(){
  try{studio=makeStudio()}catch(err){console.warn('3D initialisation',err)}
  canvas.dataset.renderer=studio?'3d':'2d'
}
function hasStudio(){return !!studio&&!stageError}
function worldView(){
  if(hasStudio()){
    try{studio.draw(game);return}catch(err){stageError='降级为简化画面';canvas.dataset.renderer='2d';console.warn('3D fallback',err)}
  }
  picture()
}
;
// Approved art A supplies the UI sprites only. All numbers, prompts, tap zones
// and modal controls are driven by live game state.
const art=document.getElementById('hudArt');
function honeyLayout(){
  const u=Math.min(W/941,H/1672),foot=H-1672*u;
  const header=33*u+5,guide=H-501*u,base=header+97*u;
  const area=guide-base-77*u,bedY=(base+guide+5*u)/2;
  return {u,foot,header,guide,bedY,roomScale:Math.min(W/10.18,area/9.64)};
}
function previewModel(kind,idx,x,y,size){
  if(!hasStudio())return false;
  let img;
  try{img=studio.thumb(kind,idx)}catch(_){return false}
  if(!img){txt(kind==='cat'?'加载中…':'…',x,y,14,cocoa);return true}
  g.save();g.shadowColor='#77391450';g.shadowBlur=6*U*density;g.shadowOffsetY=5*U*density;
  g.drawImage(img,x-size/2,y-size/2,size,size);g.restore();
  return true
}
const hudInk='#583016';
function creamPlate(x,y,w,h,r,fill,depth=3){
  const warm=fill===pink,green=fill==='#388b80';
  const t=y-h/2,b=y+h/2;
  g.save();
  g.shadowColor='rgba(89,40,9,.32)';g.shadowBlur=9*U*density;g.shadowOffsetY=4*U*density;
  box(x-w/2,t+depth,w,h,r,warm?'#aa4126':green?'#44633f':'#c5894c');
  g.restore();
  const colors=warm?['#ffaf7b','#ff7655','#f45b3b']:green?['#bad987','#86b35f','#669a4f']:fill==='#f0dfc8'?['#ecd6b5','#efd5b0']:['#fff6dd','#ffe7c9','#ffe0af'];
  box(x-w/2,t,w,h,r,grad(t,b,...colors),warm?'#ffb089':green?'#d9f0ac':'#fff5de',1.4);
  if(h<115)box(x-w/2+2,t+1.7,w-4,h-3.4,r-1,null,'#ffffff4c',1.1);
}
function honeyHUD(){
  if(panel==='win'){winCard();return}
  if(!hudReady){overlay();return}
  const {u,foot,header,guide}=honeyLayout(),m=game,p=m.p,mode=m.mode;
  const X=x=>C+(x-470.5)*u,Y=y=>foot+y*u;
  function sprite(sx,sy,sw,sh,x,y,w,h,r,dy=3){
    // Clip to the rounded face, with an independently composited contact shadow.
    g.save();
    g.shadowColor='#6c311676';g.shadowBlur=8*U*density;g.shadowOffsetY=dy*U*density;
    box(x,y,w,h,r,'#e1a460');g.restore();
    g.save();box(x,y,w,h,r,null);g.clip();
    g.drawImage(art,sx,sy,sw,sh,x,y,w,h);g.restore()
  }
  function smallButton(x,y,w,t,fn){
    creamPlate(x,y,w,31,15,ivory,2);
    txt(t,x,y,14,hudInk,800,'center',w-6);
    hit(x-w*.5,y-18,w,37,fn)
  }
  const top=header+9*u;
  sprite(33,42,533,78,X(33),top,533*u,78*u,39*u);
  // Reuse the cream surface behind the dynamic count, including its bevel.
  g.drawImage(art,441,45,6,72,X(447),top+3*u,48*u,72*u);
  txt(String(p.pile.length-(m.concealed?1:0)),X(470),top+38*u,42*u,hudInk,950,'center',41*u,hudInk,1.1);
  if(p.gear[0]||m.relax||trial){
    g.save();box(X(33),top,533*u,78*u,39*u,null);g.clip();
    g.drawImage(art,265,49,10,62,X(52),top+7*u,222*u,62*u);
    if(p.gear[0])grains(11,X(81),top+38*u,22*u,23*u,true,7,u*3.3);
    else g.drawImage(art,53,52,65,58,X(53),top+10*u,65*u,58*u);
    txt(trial?'试验盆':sands[p.gear[0]],X(191),top+39*u,39*u,hudInk,900,'center',148*u);
    if(m.relax){
      g.drawImage(art,441,49,6,61,X(302),top+7*u,237*u,61*u);
      txt('解压模式',X(424),top+39*u,38*u,hudInk,900)
    }
    g.restore()
  }
  sprite(614,42,176,78,X(614),top,176*u,78*u,39*u);
  g.drawImage(art,695,47,8,68,X(696),top+5*u,73*u,68*u);
  txt(String(p.coins),X(728),top+39*u,43*u,hudInk,950,'center',75*u,hudInk,1);
  sprite(825,42,89,79,X(825),top,89*u,79*u,39*u);
  hit(X(805),top-6,127*u,79*u+12,()=>openPanel('pause'));
  hit(X(33),top-5,533*u,78*u+10,()=>{tab=0;openPanel('gear')});
  hit(X(600),top-5,197*u,78*u+10,()=>{tab=0;openPanel('gear')});
  const sub=top+78*u+25;
  const offerMotion=navigator.maxTouchPoints&&!live&&host.available()&&!waiting;
  if(trial)smallButton(X(33)+44,sub,94,'退出试验',leaveTrial);
  else if(m.relax)smallButton(X(33)+44,sub,94,'回到日常',toggleRelax);
  else if(notes.state!=='ok')smallButton(X(33)+44,sub,94,'临时存档',()=>openPanel('options'));
  const canCall=mode==='aim'&&!m.relax&&!swap;
  if(canCall)smallButton(C,sub,110,'叫猫来 · 测试',()=>{if(!swap)game.summon(nowGame())});
  if(offerMotion)smallButton(X(911)-43,sub,90,'开启体感',toggleMotion);
  let caption='',action='',glyph='';
  if(mode==='aim'){
    caption=motion.arm?'向上回挑，带起猫砂':live?'点选砂面，压腕回挑':'点选砂面，上划下铲';
    if(!m.relax&&!p.pile.length)caption='已清干净，点左上角换砂';
    action=motion.arm?'回挑':'下铲';glyph='上'
  }else if(m.visiting){
    const v=m.visitor,sec=Math.ceil(catSeconds-m.age);
    caption=hasStudio()&&studio.waitingForCat(v.kind)?m.catName(v.kind)+' 正在赶来…':m.catName(v.kind)+m.visitPose.label+' · '+sec+' 秒';
    action='跳过';glyph='跳';
    if(!v.id){creamPlate(C,sub,176,31,16,ivory,2);txt('砂盆已满 · 仅演示',C,sub,14,hudInk)}
  }else if(mode==='sift'){
    caption=live?'左右轻抖，筛掉浮砂':'左右轻划，筛掉浮砂';
    action='抖砂';glyph='抖';
    const w=340*u,x=C-w/2,y=guide-68*u;
    box(x,y,w,18*u,9*u,'#8447209c','#fff4d7',1.5);
    if(m.dust<1)box(x+2*u,y+2*u,(w-4*u)*(1-m.dust),14*u,7*u,m.roll>.35?pink:'#acf049')
  }else if(mode==='tip'){
    caption=live?'轻翻 '+motion.tipAngle+'°，倒入桶中':'向左或向右轻划倒入';
    action='倒入';glyph='倒'
  }else caption=({dig:m.digProgress<.48?'铲尖探入砂里':'慢慢挑起来',reveal:m.hand.length?'看看铲到了什么':'筛完啦',pan:'正在对准垃圾桶',pour:'咕咚！',back:'回到猫砂盆'})[mode];
  if(swap>0)caption='正在换上'+sands[p.gear[0]];
  if(caption==='点选砂面，压腕回挑'){
    sprite(205,1128,530,80,X(205),Y(1128),530*u,80*u,40*u);
  }else{
    const w=clamp(49*u*caption.length+90*u,530*u,840*u);
    sprite(205,1128,530,80,C-w/2,Y(1128),w,80*u,40*u);
    g.drawImage(art,242,1129,10,78,C-w*.424,Y(1129),w*.848,78*u);
    txt(caption,C,Y(1168),40*u,hudInk,900,'center',w-68*u,hudInk,.5)
  }
  const pressed=stroke&&stroke.button&&stroke.button.fn===primary;
  const off=(pressed?9:0)*u;
  if(action==='下铲'&&!swap){
    sprite(244,1233,452,173,X(244),Y(1233)+off,452*u,(pressed?164:173)*u,81*u,4);
  }else if(action&&!swap){
    // Keep the same moulded button at every stage, with a live verb and icon.
    const y=Y(1312)+off,h=(pressed?164:173)*u;
    sprite(244,1233,452,173,X(244),Y(1233)+off,452*u,h,81*u,4);
    g.drawImage(art,425,1252,10,135,X(313),Y(1233)+off+h*19/173,322*u,h*135/173);
    g.save();
    g.shadowColor='#83340ccc';g.shadowBlur=6*u*U*density;g.shadowOffsetY=7*u*U*density;
    icon(glyph,C-100*u,y,2.55*u);
    txt(action,C+44*u,y,74*u,'#ffedc6',950,'center',210*u,'#ffdf9b',4*u);
    g.restore()
  }else{
    creamPlate(C,Y(1312),448*u,147*u,73*u,'#f0dfc8',5);
    txt('···',C,Y(1312),68*u,cocoa,900)
  }
  if(action&&!swap)hit(X(242),Y(1220),457*u,194*u,primary);
  const barX=X(20),barY=Y(1432),barW=900*u,barH=216*u;
  sprite(20,1432,900,216,barX,barY,barW,barH,106*u);
  const menus=['book','gear','feed','options'],edges=[20,270,475,680,920];
  for(let i=0;i<4;i++){
    const x=X(edges[i]),w=(edges[i+1]-edges[i])*u;
    if(stroke&&stroke.button&&stroke.button.x===x)box(x+4,barY+4,w-8,barH-8,19,'#a2521818');
    hit(x,barY,w,barH,()=>openPanel(menus[i]))
  }
  if(panel)sheet();
  if(until>clock){
    const w=Math.min(W-18,Math.max(121,notice.length*16+35));
    const y=panel?H-52:sub+(canCall||m.visiting||trial||m.relax||notes.state!=='ok'||offerMotion?43:0);
    box(C-w/2,y-19,w,38,19,'#50321af2');txt(notice,C,y,15,ivory,700,'center',w-20)
  }
}
;
// Results are a snapshot of the credited scoop. Opening or closing the card
// never calls deposit. The menu owns input while the playfield is paused.
function closeWin(){
  if(panel!=='win')return;
  game.phase('back');
  openPanel('')
}
function winCard(){
  const receipt=game.receipt,rows=game.results,one=rows.length===1;
  const elapsed=clock-receipt.opened,t=ease(elapsed/.32),lift=16*(1-t);
  const k=.82+.18*t+.045*Math.sin(t*pi);
  const top=H*.5-232+lift,center=top+232;
  hits=[];
  box(-W,-H,3*W,3*H,0,'rgba(57,26,12,'+(.40+.25*t)+')');
  const r=seed(7604),colors=['#ffcf33','#ff865b','#fff3b4','#a0df97','#ff988f'];
  for(let i=0;i<65;i++){
    const dir=i%2?1:-1,v=(elapsed*.52+r())%1;
    const x=C+dir*(44+r()*Math.min(300,W*.6)+19*Math.sin(v*7+i));
    const y=(H+84)*v-42;
    at(x,y,.72+r()*.56,i+v*8);
    g.globalAlpha=.85*Math.min(1,elapsed*6);
    box(-3,-6,6,12,1.75,colors[i%5]);end()
  }
  at(C,center,k);g.translate(0,-232);
  creamPlate(0,235,338,468,33,ivory,7);
  box(-159,11,318,448,26,null,'#eab573',1.35);
  box(-155,15,310,440,23,null,'#fff9de',1.5);
  // Folds behind the curved coral ribbon.
  for(const side of [-1,1]){
    at(0,0,side,0,1);
    path('M122 24 L185 13 L172 44 L185 69 L134 76 L119 50Z','#d7512e','#a94222',2);
    path('M134 48 L134 76 L155 52Z','#9c341c');end()
  }
  path('M-154 7 Q0 -24 154 7 L154 59 Q0 34 -154 59Z','#ac4324','#a43a19',3);
  path('M-154 3 Q0 -28 154 3 L154 54 Q0 30 -154 54Z',grad(-14,53,'#ffb654','#ff7244','#f44d2a'),'#ffd083',2.6);
  for(const side of [-1,1]){
    at(side*117,25,.92,side*.23);
    star(0,2,1.02,'#c04b1e');star(0,0,1.02,'#ffeb82');end()
  }
  txt('清理成功！',5,23,34,'#b44122',950,'center',212,'#ac391b',5);
  txt('清理成功！',5,20,34,'#fff5bc',950,'center',212,'#fff3bd',1.15);
  function preview(row,x,y,size){
    if(!previewModel('find',row.k,x,y,size))item(row.k,x,y,size/54)
  }
  function tag(text,x,y,w,style){
    const tones=[['#ead7b8','#835635'],['#d9efb5','#386127'],['#ffe190','#994313'],['#ff7653','#fff9df']][style];
    box(x-w/2,y-12,w,24,12,tones[0]);
    txt(text,x,y,13,tones[1],850,'center',w-8)
  }
  function badges(row,x,y){
    tag(row.first?'新图鉴':'已收录',x-41,y,70,row.first?1:0);
    tag(row.record,x+37,y,76,row.record==='刷新纪录'?3:row.record==='首次记录'?2:0)
  }
  if(one){
    const row=rows[0],cy=142;
    const sun=g.createRadialGradient(0,cy,2,0,cy,97);
    sun.addColorStop(0,'#fff3a4');sun.addColorStop(.7,'#ffcc564f');sun.addColorStop(1,'#ffdc7100');
    oval(0,cy,98,91,sun);
    for(let i=0;i<20;i++){
      at(0,cy,1,i*pi/10+elapsed*.18);path('M-3 -38 L-8 -85 L8 -85 L3 -38Z','#ffc34e38');end()
    }
    oval(0,cy,72,72,grad(70,212,'#fffcee','#ffdf9a'),'#ffcc62',3);
    oval(0,cy,66,66,null,'#fff7df',2);
    preview(row,0,cy,125);
    for(let i=0;i<6;i++){
      const a=pi*i/3+.28;
      star(Math.cos(a)*96,cy+Math.sin(a)*61,.7+.28*Math.sin(4*elapsed+i),'#f9ad21')
    }
    txt(names[row.k],0,237,26,hudInk,900);
    txt(sizeText(row.mm),0,271,29,'#cf542c',950);
    badges(row,0,308);
    const line=receipt.relax?'解压模式不影响日常进度':row.previous?
      '此前最大  '+sizeText(row.previous):'下次超过它就能破纪录';
    txt(line,0,339,14,cocoa,650)
  }else{
    rows.forEach((row,i)=>{
      const y=rows.length===2?139+i*129:109+i*96;
      box(-144,y-42,288,84,20,'#fff7e4','#edc28c',1.3);
      oval(-99,y,34,34,'#ffebbb');
      preview(row,-99,y,60);
      txt(names[row.k],-54,y-16,17,hudInk,900,'left',85);
      txt(sizeText(row.mm),132,y-16,16,'#c84d2b',850,'right',90);
      badges(row,35,y+15)
    })
  }
  const bonus=receipt.relax?'本次不计入日常':trial?'试验盆 · 不保存':receipt.unlock?'解锁深斗铲':!game.p.pile.length?'已清空，可以换砂':rows.length+' 团入桶';
  if(!receipt.relax){
    if(art.naturalWidth){
      g.save();oval(-90,371,14,14,null);g.clip();
      g.drawImage(art,609,40,81,81,-104,357,28,28);g.restore()
    }else coin(-90,371,1.1);
    txt('+'+receipt.reward,-52,371,21,'#ab5018',900);
  }
  txt(bonus,receipt.relax?0:50,371,15,cocoa,750,'center',166);
  const pressed=stroke&&stroke.button&&stroke.button.fn===closeWin;
  const y=418+(pressed?3:0);
  creamPlate(0,y,251,52,26,pink,pressed?1:5);
  txt('继续铲砂',0,y+2,21,'#ba4526',900);
  txt('继续铲砂',0,y,21,'#fffae1',900);
  end();
  if(elapsed>.18)hit(C-130*k,center+(418-232-28)*k,260*k,60*k,closeWin)
}
;
// In the single-file build the playable core arrives before the art and rig.
const splash=document.getElementById('wait');
let lite=/(?:^|[?&])lite=1(?:&|$)/.test(location.search);
let studioAttempted=false,hudReady=false;
const webTimings={first:0,cat:0};
function startupInfo(){
  const seconds=ms=>(ms/1000).toFixed(1)+' 秒';
  const mode=hasStudio()?'3D':'2D';
  const cat=webTimings.cat?'猫模型 '+seconds(webTimings.cat):
    canvas.dataset.catModel==='fallback'?'简化猫咪':'猫模型加载中';
  return '首屏 '+seconds(webTimings.first)+'  ·  '+mode+(hasStudio()?'  ·  '+cat:'')
}
async function prepareWeb(){
  splash.dataset.started='1';
  const label=splash.querySelector('small'),links=splash.querySelector('div');
  const quick=links.querySelector('a:last-child');
  const start=performance.now();
  label.textContent='正在搭建 3D 砂盆…';
  canvas.dataset.renderer='loading';
  // Keep a manual escape hatch even when the rest of the HTML stalls.
  quick.onclick=e=>{
    if(!studioAttempted){e.preventDefault();lite=true}
  };
  const offer=setTimeout(()=>{
    if(!studioAttempted){links.hidden=false;quick.hidden=false;links.firstElementChild.hidden=true}
  },1800);
  const waitStep=()=>new Promise(done=>setTimeout(done,35));
  while(!lite&&!window.THREE&&document.readyState==='loading'&&performance.now()-start<5000)await waitStep();
  clearTimeout(offer);
  links.firstElementChild.hidden=false;
  links.hidden=true;quick.onclick=null;
  enableAssets();
  if(!hasStudio()){canvas.dataset.renderer='2d';return}
  // A plain tray needs no cat. For a saved visit, wait for this specific coat.
  if(game.visiting){
    label.textContent=game.catName(game.visitor.kind)+' 正在赶来…';
    while(hasStudio()&&studio.waitingForCat(game.visitor.kind)&&performance.now()-start<8000)await waitStep()
  }
  if(!hudReady&&art.src){
    try{await timed(()=>art.decode(),350)}catch(e){}
    enableAssets()
  }
}
function enableAssets(){
  if(art.complete&&art.naturalWidth)hudReady=true;
  if(studioAttempted||lite||!window.THREE)return;
  studioAttempted=true;
  startStudio()
}
function upgradeWhenIdle(){
  if(hudReady&&(studioAttempted||lite))return;
  if(panel||stroke||swap||(game.mode!=='aim'&&!game.visiting)||motion.arm)return;
  enableAssets()
}
;
// The equipment panel stays open and continues to pause game input while typing.
const catEditor=document.getElementById('catEditor');
const nickname=document.getElementById('nickname');
let namingKind=0;
function checkName(){
  const value=cleanCatName(nickname.value),length=nameLength(value);
  const invalid=!length||length>nameLimit&&value!==catTypes[namingKind];
  const count=document.getElementById('nameCount');
  count.textContent=length+' / '+nameLimit;
  count.style.color=invalid?'#c03925':'#866146';
  catEditor.querySelector('button[type=submit]').disabled=invalid;
  return !invalid
}
function editCatName(i){
  if(game.relax)return toast('回到日常砂盆就能改名啦');
  namingKind=i;
  resetInput();
  nickname.value=game.catName(i);
  document.getElementById('originalName').textContent='恢复默认名「'+catTypes[i]+'」';
  document.getElementById('nameNote').textContent=trial?'试验盆里的改名不会保存':notes.state!=='ok'?'临时存档，名字可能无法保留':'';
  catEditor.hidden=false;
  checkName();nickname.focus();nickname.select()
}
function closeName(){
  nickname.blur();catEditor.hidden=true;resetInput();repaint()
}
nickname.addEventListener('input',checkName);
document.getElementById('originalName').onclick=()=>{
  nickname.value=catTypes[namingKind];checkName()
};
document.getElementById('cancelName').onclick=closeName;
catEditor.addEventListener('click',e=>{if(e.target===catEditor)closeName()});
catEditor.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(e.isComposing)return;
  if(e.key==='Escape'){e.preventDefault();closeName()}
});
catEditor.querySelector('form').onsubmit=e=>{
  e.preventDefault();
  if(!checkName()||!game.renameCat(namingKind,nickname.value))return;
  closeName();toast('以后就叫'+game.catName(namingKind)+'啦')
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
  if(!host.xhs)webTimings.first=performance.now();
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
