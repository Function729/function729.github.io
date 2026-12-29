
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
