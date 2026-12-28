// Results are a snapshot of the credited scoop. Opening or closing the card
// never calls deposit. The menu owns input while the playfield is paused.
function closeWin(){
  if(panel!=='win')return;
  game.phase('back');
  openPanel('')
}
function winCard(){
  const receipt=game.receipt,rows=game.results,one=rows.length===1;
  const elapsed=clock-receipt.opened,t=ease(elapsed/.32),lift=16*(1-t);
  const k=.82+.18*t+.045*Math.sin(t*pi);
  const top=H*.5-232+lift,center=top+232;
  hits=[];
  box(-W,-H,3*W,3*H,0,'rgba(57,26,12,'+(.40+.25*t)+')');
  const r=seed(7604),colors=['#ffcf33','#ff865b','#fff3b4','#a0df97','#ff988f'];
  for(let i=0;i<65;i++){
    const dir=i%2?1:-1,v=(elapsed*.52+r())%1;
    const x=C+dir*(44+r()*Math.min(300,W*.6)+19*Math.sin(v*7+i));
    const y=(H+84)*v-42;
    at(x,y,.72+r()*.56,i+v*8);
    g.globalAlpha=.85*Math.min(1,elapsed*6);
    box(-3,-6,6,12,1.75,colors[i%5]);end()
  }
  at(C,center,k);g.translate(0,-232);
  creamPlate(0,235,338,468,33,ivory,7);
  box(-159,11,318,448,26,null,'#eab573',1.35);
  box(-155,15,310,440,23,null,'#fff9de',1.5);
  // Folds behind the curved coral ribbon.
  for(const side of [-1,1]){
    at(0,0,side,0,1);
    path('M122 24 L185 13 L172 44 L185 69 L134 76 L119 50Z','#d7512e','#a94222',2);
    path('M134 48 L134 76 L155 52Z','#9c341c');end()
  }
  path('M-154 7 Q0 -24 154 7 L154 59 Q0 34 -154 59Z','#ac4324','#a43a19',3);
  path('M-154 3 Q0 -28 154 3 L154 54 Q0 30 -154 54Z',grad(-14,53,'#ffb654','#ff7244','#f44d2a'),'#ffd083',2.6);
  for(const side of [-1,1]){
    at(side*117,25,.92,side*.23);
    star(0,2,1.02,'#c04b1e');star(0,0,1.02,'#ffeb82');end()
  }
  txt('清理成功！',5,23,34,'#b44122',950,'center',212,'#ac391b',5);
  txt('清理成功！',5,20,34,'#fff5bc',950,'center',212,'#fff3bd',1.15);
  function preview(row,x,y,size){
    if(!previewModel('find',row.k,x,y,size))item(row.k,x,y,size/54)
  }
  function tag(text,x,y,w,style){
    const tones=[['#ead7b8','#835635'],['#d9efb5','#386127'],['#ffe190','#994313'],['#ff7653','#fff9df']][style];
    box(x-w/2,y-12,w,24,12,tones[0]);
    txt(text,x,y,13,tones[1],850,'center',w-8)
  }
  function badges(row,x,y){
    tag(row.first?'新图鉴':'已收录',x-41,y,70,row.first?1:0);
    tag(row.record,x+37,y,76,row.record==='刷新纪录'?3:row.record==='首次记录'?2:0)
  }
  if(one){
    const row=rows[0],cy=142;
    const sun=g.createRadialGradient(0,cy,2,0,cy,97);
    sun.addColorStop(0,'#fff3a4');sun.addColorStop(.7,'#ffcc564f');sun.addColorStop(1,'#ffdc7100');
    oval(0,cy,98,91,sun);
    for(let i=0;i<20;i++){
      at(0,cy,1,i*pi/10+elapsed*.18);path('M-3 -38 L-8 -85 L8 -85 L3 -38Z','#ffc34e38');end()
    }
    oval(0,cy,72,72,grad(70,212,'#fffcee','#ffdf9a'),'#ffcc62',3);
    oval(0,cy,66,66,null,'#fff7df',2);
    preview(row,0,cy,125);
    for(let i=0;i<6;i++){
      const a=pi*i/3+.28;
      star(Math.cos(a)*96,cy+Math.sin(a)*61,.7+.28*Math.sin(4*elapsed+i),'#f9ad21')
    }
    txt(names[row.k],0,237,26,hudInk,900);
    txt(sizeText(row.mm),0,271,29,'#cf542c',950);
    badges(row,0,308);
    const line=receipt.relax?'解压模式不影响日常进度':row.previous?
      '此前最大  '+sizeText(row.previous):'下次超过它就能破纪录';
    txt(line,0,339,14,cocoa,650)
  }else{
    rows.forEach((row,i)=>{
      const y=rows.length===2?139+i*129:109+i*96;
      box(-144,y-42,288,84,20,'#fff7e4','#edc28c',1.3);
      oval(-99,y,34,34,'#ffebbb');
      preview(row,-99,y,60);
      txt(names[row.k],-54,y-16,17,hudInk,900,'left',85);
      txt(sizeText(row.mm),132,y-16,16,'#c84d2b',850,'right',90);
      badges(row,35,y+15)
    })
  }
  const bonus=receipt.relax?'本次不计入日常':trial?'试验盆 · 不保存':receipt.unlock?'解锁深斗铲':!game.p.pile.length?'已清空，可以换砂':rows.length+' 团入桶';
  if(!receipt.relax){
    if(art.naturalWidth){
      g.save();oval(-90,371,14,14,null);g.clip();
      g.drawImage(art,609,40,81,81,-104,357,28,28);g.restore()
    }else coin(-90,371,1.1);
    txt('+'+receipt.reward,-52,371,21,'#ab5018',900);
  }
  txt(bonus,receipt.relax?0:50,371,15,cocoa,750,'center',166);
  const pressed=stroke&&stroke.button&&stroke.button.fn===closeWin;
  const y=418+(pressed?3:0);
  creamPlate(0,y,251,52,26,pink,pressed?1:5);
  txt('继续铲砂',0,y+2,21,'#ba4526',900);
  txt('继续铲砂',0,y,21,'#fffae1',900);
  end();
  if(elapsed>.18)hit(C-130*k,center+(418-232-28)*k,260*k,60*k,closeWin)
}
