// The preview uses the same tilt calculation as gameplay, without touching the bed.
function webControls(y,line){
  const m=motion,stats=m.stats;
  const change=fn=>()=>{
    fn();m.clear();
    if(!host.remember(m.preferences()))toast('本次生效，浏览器未保存设置');
  };
  const option=(text,x,dy,width,fn,style='')=>button(text,C+x,y+dy,width,39,fn,style,15);
  const x=C-99,cy=y+116;
  oval(x,cy,44,44,'#fffdf2',cocoa,2);
  box(x-37,cy-1,74,2,1,'#e3c9a8');box(x-1,cy-37,2,74,1,'#e3c9a8');
  const v=live?m.vector:[0,0],scale=32/Math.max(1,Math.hypot(v[0],v[1]));
  oval(x+v[0]*scale,cy+v[1]*scale,8,8,live?pink:'#d2b699',ink,2);
  txt(live?'倾斜预览  ·  '+(stats.rate||0)+' Hz':waiting?'等待传感器数据':'体感未开启',C+49,y+86,15,teal);
  txt('绕 Y 轴转动  ·  左右',C+49,y+116,15);
  txt('绕 X 轴转动  ·  前后',C+49,y+143,15);
  option(live||waiting?'切回手势':'开启体感',-75,198,140,toggleMotion,'hot');
  option('重新归中',75,198,140,()=>{m.clear();toast('当前握姿已设为中点')});
  option('移动速度  ·  '+(m.moveGain===1?'标准':m.moveGain<1?'慢':'快'),0,252,290,
    change(()=>{m.moveGain=m.moveGain===1?1.32:m.moveGain>1?.75:1}));
  option('下铲幅度  ·  '+m.dip+'°'+(m.dip===16?'（标准）':m.dip===21?'（更稳）':'（轻巧）'),0,305,290,
    change(()=>{m.dip=m.dip===16?21:m.dip===21?12:16}));
  option('压腕方向  ·  '+(m.flip===1?'默认':'反向'),0,358,290,change(()=>{m.flip*=-1}));
  line('手腕回正就停住，压低再回挑才下铲',405,14);
  option('按当前握姿归中并返回',0,451,290,()=>openPanel(''),'tea');
}
