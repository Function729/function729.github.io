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
      if(span>160&&pitch*gain<-(this.push>now?.64:1.04)){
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
