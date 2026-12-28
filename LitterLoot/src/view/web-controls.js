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
