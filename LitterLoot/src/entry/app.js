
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
  if(game.mode==='aim')game.scoop(host.xhs?.50:1.04);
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
  if(!suspended||!game||document.hidden||(!host.xhs&&stageError))return;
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
    if(!host.xhs&&!hudReady&&art.complete&&art.naturalWidth)hudReady=true;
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
  listen();repaint();
  if(host.xhs||!stageError)document.getElementById('wait').style.display='none';
  if(!host.xhs)webTimings.first=performance.now();
  requestAnimationFrame(frame);if(host.automatic())toggleMotion()
}
