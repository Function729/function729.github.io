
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
