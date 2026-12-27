// The pointer owns the target. The phone controls the shovel at that target.
class WebMotion extends Motion {
  constructor(game,saved){
    super(game);
    const s=saved||{};
    this.flip=s.flip===-1?-1:1;
    this.dip=[12,16,21].includes(s.dip)?s.dip:16;
    this.tipAngle=[12,18,36].includes(s.tipAngle)?s.tipAngle:18;
  }
  preferences(){return {tipAngle:this.tipAngle,dip:this.dip,flip:this.flip}}
  recenter(){
    super.recenter();
    this.resetStroke();
    this.zero=null;this.pose=null;this.picked=false;
  }
  resetStroke(){
    this.dipStart=0;this.downAngle=0;this.downTime=0;
    this.riseAngle=0;this.riseTime=0;this.arm=0;
  }
  preview(o,now){this.sample(o,now,true)}
  frame(o,now){
    const mode=this.game.mode;
    if(mode==='aim'){this.sample(o,now,false);return}
    if(mode==='pan'||mode==='tip'){this.bucket(o,now);return}
    super.frame(o,now);
  }
  bucket(o,now){
    const game=this.game,elapsed=(now-this.last)/1000;
    const fresh=(this.state!=='pan'&&this.state!=='tip')||elapsed>.25||this.angle!==o.angle;
    if(fresh){this.recenter();this.angle=o.angle;game.tilt=0}
    this.state=game.mode;this.last=now;
    const dt=fresh?0:clamp(elapsed,0,.075);
    // Count quiet time during the camera move, but never its rotation.
    // A steady grip is ready to tip as soon as the bucket arrives.
    if(game.mode==='pan'||this.settle<.08){
      this.settle=Math.max(Math.abs(o.x),Math.abs(o.y))<.64?this.settle+dt:0;
      return;
    }
    if(Math.abs(o.y)>.045)this.pos+=o.y*dt;
    const fraction=this.pos/(this.tipAngle*Math.PI/180);
    game.tilt=clamp(fraction,-1,1)*.62;
    if(Math.abs(fraction)>=1)game.pour(fraction);
  }
  sample(o,now,preview){
    const mode=preview?'preview':'aim';
    const delta=(now-this.last)/1000;
    const fresh=this.state!==mode||delta>.25||this.angle!==o.angle;
    if(fresh){
      // A completed tap already provides a new neutral reference.
      const picked=this.picked&&mode==='aim';
      this.recenter();this.state=mode;this.started=now;this.angle=o.angle;
      this.readyAt=now+(picked?0:190);
    }
    this.last=now;
    this.stats={x:o.x,y:o.y,rate:delta>0?Math.round(1/delta):0};
    const dt=fresh?0:clamp(delta,0,.067);
    // The optional orientation reading anchors the wrist detector and preview.
    if(Math.abs(o.x)>.026)this.pitch+=o.x*dt;
    if(Math.abs(o.y)>.026)this.bank+=o.y*dt;
    if(o.pose&&o.pose!==this.pose){
      this.pose=o.pose;
      const [x,y]=o.pose;
      if(!this.zero)this.zero=[x-this.pitch,y-this.bank];
      const wrap=v=>Math.atan2(Math.sin(v),Math.cos(v));
      const pitch=wrap(x-this.zero[0]),roll=wrap(y-this.zero[1]);
      if(Math.abs(pitch-this.pitch)<.65&&Math.abs(roll-this.bank)<.65){
        this.pitch=pitch;this.bank=roll;
      }
    }
    if(!preview&&dt>0&&now>=this.readyAt)this.wrist(o,dt,now);
  }
  wrist(o,dt,now){
    // Press and lift are distinct. Neither can change the selected point.
    const rate=o.x*this.flip,side=Math.abs(o.y);
    if(!this.dipStart){
      if(rate > -1.48||-rate<side*1.2)return false;
      this.dipStart=now;
    }
    if(this.arm){
      if(now>this.arm){this.resetStroke();return false}
      if(rate<-.4){this.riseAngle=0;this.riseTime=0}
      if(rate>.65){
        this.riseAngle+=rate*dt;this.riseTime+=dt;
        if(this.riseTime>=.07&&this.riseAngle>=.14){
          this.resetStroke();this.game.scoop();
        }
      }
      return true;
    }
    if(now-this.dipStart>400||rate > -.18||side > -rate+1.1){
      this.resetStroke();return false;
    }
    this.downAngle-=rate*dt;this.downTime+=dt;
    if(this.downTime>=.09&&this.downAngle>=this.dip*Math.PI/180&&
        -this.pitch*this.flip>=this.dip*Math.PI/360){
      this.arm=now+750;
    }
    return true;
  }
}
