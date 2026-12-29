
const gearNames=[sands,['轻巧浅铲','深斗大铲'],['薄荷绿','樱花粉'],['小橘','三花']];
const perks=[['漏砂快 · 偶遇黄金便便','漏砂慢 · 偶遇爱心尿团'],['容量 1 团 · 快速筛砂','容量 3 团 · 稳定但较慢'],['薄荷色的猫砂盆','樱花色的猫砂盆'],['爱打盹的小橘猫','好奇的三花猫']];
let adoptionPage=0;
function sample(i,v,x,y,k){
  if(!host.xhs&&previewModel(['sand','scoop','tray','cat'][i],v,x,y,k*112))return;
  at(x,y,k);
  if(i===0){oval(0,0,49,32,v?'#a2cde1':'#efc88d',ink,2.4);grains(92,0,-1,44,28,v,6,1.3)}
  if(i===1){at(-10,-16,.28,-.48);shovel(v);end()}
  if(i===2){at(0,0,.224);tray(0,v);end()}
  if(i===3){at(0,5,.65);cat(v,0,false);end()}end()
}
function sheet(){
  hits=[];box(-W,-H,3*W,3*H,0,'#38231889');
  const p=game.p,y=H/2-247;
  const word={book:'我的图鉴',entry:'图鉴详情',gear:'我的装备',feed:'喂喂小猫',options:'设置',pause:'休息一下',trial:'试验盆',control:'体感调校'}[panel];
  badge(C,y+247,350,506,'#fff5dc',29);
  txt(word,C,y+36,23);icon('关闭',C+143,y+34,.93);
  hit(C+119,y+10,48,48,()=>openPanel(''));
  const line=(t,offset,size=15,color=cocoa)=>txt(t,C,y+offset,size,color,650,'center',305);
  const row=(t,o,fn,style='',w=285)=>button(t,C,y+o,w,43,fn,style);
  const tabs=(list,index,fn)=>{
    const step=312/list.length;
    list.forEach((v,i)=>button(v,C+(i-(list.length-1)/2)*step,y+94,step-7,39,()=>fn(i),i===index?'tea':'',15));
  };
  if(panel==='book'){
    tabs(['铲出物  '+p.seen.filter(Boolean).length+'/4','猫砂  '+(1+Number(p.owned[0]))+'/2'],book,i=>{book=i});
    const group=book?sands:names;
    group.forEach((label,i)=>{
      const x=C+(i%2?78:-78),cy=y+210+Math.floor(i/2)*148;
      const seen=book?!i||p.owned[0]:p.seen[i];
      badge(x,cy,140,130,seen?'#fffdf4':'#f2dfc5',19);
      if(seen){
        if(book)sample(0,i,x,cy-13,.89);
        else if(host.xhs||!previewModel('find',i,x,cy-14,78))item(i,x,cy-14,1.29);
        txt(label,x,cy+38,16);
      }else{txt('?',x,cy-16,46,'#b9936b');txt('未收录',x,cy+38,14,'#916648')}
      hit(x-71,cy-66,142,132,()=>{
        if(!seen)return toast(book?'在装备里获得新猫砂':'筛净猫砂，发现新物品');
        detail=i;openPanel('entry')
      })
    });
    if(book){line('获得时立即收录，清空后可以换砂',341);row('前往装备',409,()=>{tab=0;openPanel('gear')},'tea')}
    else line('点开已收录的物品，查看入桶次数',464,14)
  }else if(panel==='entry'){
    if(book){
      sample(0,detail,C,y+176,1.82);line(sands[detail],287,23,ink);
      line(detail?'蓝色结晶颗粒，筛净要多抖几下':'米色短颗粒，轻抖几下就能筛净',337);
      line('特殊发现  ·  '+(p.seen[2+detail]?names[2+detail]:'？'),371,17,teal)
    }else{
      if(host.xhs||!previewModel('find',detail,C,y+176,176))item(detail,C,y+176,3.55);
      line(names[detail],286,24,ink);
      line('已收集 '+p.count[detail]+' 次',host.xhs?339:326,21,teal);
      if(!host.xhs)line(game.bestOf(detail)?'最大纪录  '+sizeText(game.bestOf(detail)):'最大纪录  暂无',354,16,ink);
      line((detail>1?sands[detail-2]+' 限定':'两种砂都能发现')+'  ·  每团 '+(detail>1?8:3)+' 枚猫爪币',379);
    }
    row('返回图鉴',445,()=>openPanel('book'))
  }else if(panel==='gear'){
    tabs(['猫砂','砂铲','砂盆',host.xhs?'猫咪':'领养'],tab,i=>{tab=i});
    const catSlot=tab===3&&!host.xhs;
    const choices=catSlot?(game.relax?game.family:catTypes.map((_,i)=>i)):[0,1];
    const pages=Math.ceil(choices.length/2);
    if(catSlot)adoptionPage=Math.min(adoptionPage,pages-1);
    const start=catSlot?2*adoptionPage:0;
    for(let j=0;j<2&&start+j<choices.length;j++){
      const i=choices[start+j],cy=y+206+j*143,known=catSlot?game.ownsCat(i):!i||p.owned[tab];
      badge(C,cy,303,124,'#fffcf1',16);
      if(known||!game.relax)sample(tab,i,C-92,cy,.91);else txt('?',C-92,cy,38);
      const name=catSlot?game.catName(i):gearNames[tab][i];
      txt(known||!game.relax?name:'未解锁',C+47,cy-36,18,ink,750,'center',184);
      const perk=catSlot?(name!==catTypes[i]?'毛色 · '+catTypes[i]:known?'家里的一员':game.canAdopt?'免费领养':'等待领养'):perks[tab][i];
      txt(known||!game.relax?perk:'先在日常中解锁',C+47,cy-9,13,cocoa,600,'center',184);
      if(catSlot){
        if(known){
          txt('已领养',C+1,cy+29,14,teal);
          button('改名',C+81,cy+29,78,36,()=>editCatName(i),game.relax?'dim':'tea',15);
        }else{
          const ready=!game.relax&&game.canAdopt;
          const label=ready?'领养'+catTypes[i]:game.relax?'日常领养':'发现 2 种后领养';
          button(label,C+46,cy+29,154,35,()=>toast(game.equip(3,i,nowGame())),ready?'hot':'',14);
        }
        continue
      }
      const using=p.gear[tab]===i;
      const label=using?'使用中':known?'换上':['6 币购买','清理 1 团','清理 3 团','发现 2 种'][tab];
      button(label,C+46,cy+29,137,35,()=>{
        const msg=game.equip(tab,i,nowGame());
        if(msg)toast(msg);else{openPanel('');toast('已换上'+gearNames[tab][i])}
      },using?'dim':known?'tea':'hot',14)
    }
    if(catSlot){
      if(pages>1){
        button('上一页',C-106,y+449,86,38,()=>{adoptionPage=(adoptionPage+pages-1)%pages},'',14);
        button('下一页',C+106,y+449,86,38,()=>{adoptionPage=(adoptionPage+1)%pages},'tea',14);
        line((adoptionPage+1)+' / '+pages,441,16,ink);
        line('已领养 '+game.family.length+' 只',463,12);
      }else line('已领养的猫咪会随机来上厕所',456)
    }
    else line(game.relax?'试用装备不影响日常模式':'猫爪币 '+p.coins+' 枚   ·   已清理 '+p.clean+' 团',456)
  }else if(panel==='feed'){
    at(C,y+174,1.36);food();end();
    const left=Math.max(0,Math.ceil((p.next-Math.max(p.last,nowGame()))/min));
    line(game.visiting?game.catName(game.visitor.kind)+'正在上厕所':game.relax?'解压模式可以一直铲':p.next?'约 '+left+' 分钟后再来':'猫砂盆已满',284,20,ink);
    line('每轮喂食一次，最多提前 3 分钟',337);
    line('两次来访至少间隔 15 分钟',366);
    row(game.relax?'回到解压':p.fed?'这次吃饱了':'喂一小碗',439,()=>{
      openPanel('');if(!game.relax&&!game.feed(nowGame()))toast(p.next?'这轮已经喂过啦':'先清理一下砂盆吧')
    },'hot')
  }else if(panel==='control'){
    if(motion.preview)return webControls(y,line);
    const s=motion.stats;
    line(live?'接收中 · '+(s.rate||0)+' Hz  ·  '+(s.linear?'角速度和加速度':'角速度'):waiting?'等待传感器数据':'当前使用手势',90,16,teal);
    line(live?'压腕 '+(s.x||0).toFixed(2)+'    侧翻 '+(s.y||0).toFixed(2)+' rad/s':'轻倾定位 · 压腕回挑 · 抖砂 · 侧翻',121,14);
    row(live||waiting?'切回手势':'开启体感',171,toggleMotion,'hot');
    row(motion.travel&&(!live||s.linear)?'定位  ·  平移优先':'定位  ·  轻倾吸附',231,()=>{
      if(!host.linear||live&&!s.linear)return toast('未收到平移数据，使用轻倾');
      motion.travel=!motion.travel;motion.clear()
    });
    row('压腕方向  ·  '+(motion.flip===1?'默认':'反向'),289,()=>{motion.flip*=-1;motion.clear()});
    row('灵敏度  ·  '+(motion.sensitivity===1?'标准':motion.sensitivity<1?'低':'高'),347,()=>{
      motion.sensitivity=motion.sensitivity===1?1.32:motion.sensitivity>1?.75:1;motion.clear()
    });
    row('按当前握姿归中并返回',417,()=>{motion.clear();openPanel('')},'tea');
    line('握稳手机，小幅动作即可',467,14)
  }else if(panel==='trial'){
    line('试验内容不会写入日常存档',91,16,teal);
    row('相邻三团  ·  深斗铲',153,()=>startTrial('triple'),'hot');
    row('空盆  ·  已解锁全部装备',215,()=>startTrial('empty'));
    row('初次见面  ·  基础装备',277,()=>startTrial('full'));
    if(trial){
      button('+30 分钟',C-76,y+347,135,41,()=>advance(30),'tea');
      button('+3 小时',C+76,y+347,135,41,()=>advance(180),'tea');
      row('退出试验盆',437,leaveTrial)
    }else{line('进入后可在此处快进时间',365);line('随时退出，回到自己的砂盆',400)}
  }else if(panel==='pause'){
    const kitty=game.visiting?game.visitor.kind:!host.xhs&&game.ownsCat(p.lastCat)?p.lastCat:p.gear[3];
    if(host.xhs||!previewModel('cat',kitty,C,y+143,133)){at(C,y+143,1);cat(kitty,0,true);end()}
    line('点砂面选位置，向上快划下铲',234,17,ink);
    line('左右轻划筛砂，转到桶口再侧划',267,16,ink);
    line(host.xhs?'体感时先压腕再回挑，轻抖后侧翻':'体感模式下点选落点，压腕再回挑',300,16,ink);
    row('继续玩',385,()=>openPanel(''),'hot');
    row('设置',445,()=>openPanel('options'))
  }else{
    row('体感调校',host.xhs?98:84,()=>openPanel('control'),'tea');
    row('操作说明',host.xhs?154:132,()=>openPanel('pause'));
    row(sound?'音效  ·  开':'音效  ·  关',host.xhs?210:180,()=>{sound=!sound;beep(680,.055)});
    const canBuzz=feedback.supported(),vy=y+(host.xhs?266:228);
    button(canBuzz?'震动  ·  '+(vibrationOn()?'开':'关'):'震动  ·  不支持',C-53,vy,178,41,toggleVibration,canBuzz?'':'dim');
    button('试震',C+94,vy,96,41,tryVibration,canBuzz?'tea':'dim');
    row(trial?'快进时间 / 切换试验盆':'进入试验盆',host.xhs?322:276,()=>openPanel('trial'));
    if(!host.xhs)row(game.relax?'返回日常':'解压模式',324,toggleRelax,'tea');
    line(notes.state==='ok'?'本机存档  ·  日常进度自动保存':'存档未连接  ·  当前进度暂存在内存',host.xhs?362:371,14);
    line('今天铲到啥   '+appVersion,393,14);
    if(!host.xhs)line(startupInfo(),414,13);
    row('返回游戏',449,()=>openPanel(''),'hot')
  }
}
