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
