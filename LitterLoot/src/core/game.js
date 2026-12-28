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
  get sieveRate(){return this.p.gear[1]?.196:.285}
  get digProgress(){return this.mode==='dig'?clamp(this.age/this.digTime,0,1):0}
  discovered(){if(this.p.seen.filter(Boolean).length>=2)this.p.owned[3]=true}
  scoop(duration=.50){
    if(this.mode!=='aim')return false;
    const p=this.p,wide=p.gear[1],cap=wide?3:1;
    let group=this.near(wide?.222:.154).slice(0,cap);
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
      this.roll+=wide?.63:.73;
      if(this.roll>=1||power>2.65){
        const lost=this.hand.pop();this.roll=.12;
        this.emit('drop',lost.a);
        this.say('掉回砂盆啦 · 轻一点抖');
      }else this.say('快滑落了，轻轻抖');
    }else this.roll=Math.max(0,this.roll-.16);
    const off=this.sieveRate*(crystal?.77:1)*clamp(power,.53,1.08)*(hard?.48:1);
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
