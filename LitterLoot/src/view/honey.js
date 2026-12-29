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
  try{img=studio.thumb(kind,idx)}catch(_){
    if(kind!=='cat')return false;
    txt('暂无预览',x,y,14,cocoa);return true
  }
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
