// Screen-relative angular input in radians. Web aiming deliberately ignores
// translation. The shared shake and pour states still use the original inputs.
class WebMotion extends Motion {
  constructor(game,saved){
    super(game);
    const s=saved||{};
    this.flip=s.flip===-1?-1:1;
    this.moveGain=[.75,1,1.32].includes(s.moveGain)?s.moveGain:1;
    this.dip=[12,16,21].includes(s.dip)?s.dip:16;
  }
  preferences(){return {moveGain:this.moveGain,dip:this.dip,flip:this.flip}}
  recenter(){
    super.recenter();
    this.resetStroke();
    this.zero=null;this.pose=null;this.vector=[0,0];
  }
  resetStroke(){
    this.dipStart=0;this.downAngle=0;this.downTime=0;
    this.riseAngle=0;this.riseTime=0;this.arm=0;
  }
  preview(o,now){this.sample(o,now,true)}
  frame(o,now){
    if(this.game.mode!=='aim'){super.frame(o,now);return}
    this.sample(o,now,false);
  }
  sample(o,now,preview){
    const mode=preview?'preview':'aim';
    const delta=(now-this.last)/1000;
    const fresh=this.state!==mode||delta>.25||this.angle!==o.angle;
    if(fresh){
      this.recenter();this.state=mode;this.started=now;this.angle=o.angle;
    }
    this.last=now;
    this.stats={x:o.x,y:o.y,rate:delta>0?Math.round(1/delta):0};
    const dt=fresh?0:clamp(delta,0,.067);
    // Gyro interpolation also works when the browser supplies no orientation.
    if(Math.abs(o.x)>.026)this.pitch+=o.x*dt;
    if(Math.abs(o.y)>.026)this.bank+=o.y*dt;
    if(o.pose&&o.pose!==this.pose){
      this.pose=o.pose;
      const [x,y]=o.pose;
      if(!this.zero)this.zero=[x-this.pitch,y-this.bank];
      // Anchor to the grip, following changes across the +/-180 degree seam.
      const wrap=v=>Math.atan2(Math.sin(v),Math.cos(v));
      const pitch=wrap(x-this.zero[0]),roll=wrap(y-this.zero[1]);
      if(Math.abs(pitch-this.pitch)<.65&&Math.abs(roll-this.bank)<.65){
        this.pitch=pitch;this.bank=roll;
      }
    }
    // Lowering the right edge (rotation about Y) moves right. Lowering
    // the top edge (rotation about X) moves up, toward the back of the bed.
    const degrees=Math.PI/180;
    const speed=a=>Math.sign(a)*clamp((Math.abs(a)/degrees-3)/12,0,1)*this.moveGain;
    const vx=speed(this.bank),vy=speed(this.pitch);
    this.vector=[vx,vy];
    if(preview||dt===0||now-this.started<190)return;
    if(this.wrist(o,dt,now))return;
    const game=this.game;
    if(!vx&&!vy){
      // Drop any hidden motion accumulated underneath an assisted lock.
      this.goalX=game.x;this.goalY=game.y;return;
    }
    if(!game.lock){this.goalX=game.x;this.goalY=game.y}
    this.goalX=clamp(this.goalX+vx*dt,.035,.965);
    this.goalY=clamp(this.goalY+vy*dt,.04,.96);
    game.move(this.goalX,this.goalY,true);
  }
  wrist(o,dt,now){
    // A fast dip freezes the cursor. Forward motion alone cannot arm a dig.
    // Require sustained rotation in both directions, independent of aim gain.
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
