
function shovel(deep){
  const edge=deep?'#41426b':'#843a2b',a=deep?'#888ad9':'#ef6551',b=deep?'#c5c6ff':'#ffb08c',c=deep?'#5457a0':'#c94d3b';
  box(-13,15,26,125,8,c,ink,3);box(-10,22,18,119,8,b);box(-2,33,12,100,6,a);
  box(-18,83,36,150,17,c,ink,3.8);box(-15,84,29,143,14,a);
  box(-10,90,7,98,4,b);oval(0,211,8,10,ivory,edge,2.4);oval(1,212,5,6,c);
  paw(1,116,.69,ivory);for(let i=0;i<3;i++)box(-8,152+9*i,16,4,2,c);
  const blade='M-50 -43 Q-60 -42 -58 -29 L-49 19 Q-45 44 -26 45 H26 Q45 44 49 19 L58 -29 Q60 -42 50 -43Z';
  at(0,0,deep?1.13:1);
  at(0,7);path(blade,c,ink,4);end();path(blade,grad(-42,45,b,a),ink,3.5);
  path('M-51 -31 H51 L39 17 Q37 32 19 32 H-19 Q-37 32 -39 17Z',grad(-30,32,a,c),edge,2.4);
  for(let i=-2;i<=2;i++){
    at(i*16,-3,1,i*.062);const len=44-Math.abs(i)*3;
    box(-4,-len/2+3,8,len,4,b);box(-4,-len/2,8,len,4,'#653c33',edge,1);
    box(-3,-len/2+4,6,len-5,3,'#ffecb9');end()
  }
  path('M-49 -38 H47 M-51 -24 l7 37 M-22 38 H12',null,'#ffe9c3',3);end()
}
const px=a=>(a.x-.5)*(252+a.y*44),py=a=>-99+a.y*203;
let swap=0,flakes=[],spills=[],pose={x:0,y:0,a:0,k:1},gleam=0;
function sprinkle(x,y,count,sign,c){
  for(let i=0;i<count;i++){
    const r=Math.random;
    flakes.push({x:x+r()*78-39,y:y+r()*23+7,vx:(r()-.5)*95+sign*56,vy:r()*85-18,
    c:c?(r()<.5?'#bce3ff':'#75b6d7'):(r()<.5?'#ffecc5':'#e7ae6b'),a:r()*6,t:0,life:.27+r()*.26})
  }
}
function tickArt(dt){
  swap=Math.max(0,swap-dt);gleam=Math.max(0,gleam-dt);
  flakes=flakes.filter(f=>{f.t+=dt;f.x+=f.vx*dt;f.vy+=dt*590;f.y+=f.vy*dt;f.a+=dt*5;return f.t<f.life});
  spills=spills.filter(f=>{
    f.t+=dt;if(f.t<.4)return true;
    sprinkle(px(f.a),py(f.a)-18,12,0,game.p.gear[0]);return false
  })
}
function drawBed(m){
  const p=m.p,blue=p.gear[0],alt=p.gear[2];
  if(host.xhs){
    at(0,-188+Math.sin(clock*2)*2,1.05);cat(p.gear[3],(m.x-.5)*8,clock%4.5>4.33);end();
  }
  tray(blue,alt);
  if(host.xhs)paws(p.gear[3]);
  if(swap>0){
    g.save();g.clip(new Path2D(well));
    if(swap>.55){
      at(0,(1.12-swap)*440);tray(1-blue,alt);end();
    }
    const y=swap>.55?-106+(1.12-swap)*440:110-swap*400;
    grains(254,0,y,175,46,swap>.55?!blue:blue,Math.floor(swap*30),1.25);
    end()
  }
  for(const a of p.pile){
    if(a.id===m.concealed||m.hand.some(h=>h.a.id===a.id)||spills.some(f=>f.a.id===a.id))continue;
    mound(px(a),py(a),blue,m.mode==='aim'&&m.near(.115)[0]===a)
  }
  if(m.mode==='aim'&&swap<=0){
    const x=px(m),y=py(m),on=m.near(p.gear[1]?.222:.154).length||m.relax;
    const ring=on?'#2a957f':'#a05a35';
    at(x,y,1+Math.sin(clock*4)*.04);
    for(let i=0;i<4;i++){
      at(0,0,1.05,i*pi/2);
      for(const q of [7,3.7]){
        g.beginPath();g.arc(0,0,p.gear[1]?41:32,-.46,.46);
        paint(null,q===7?ivory:ring,q)
      }end()
    }
    if(!on){oval(0,0,4,4,cocoa,ivory,2)}
    else{
      at(0,-47+Math.sin(clock*4)*3);
      path('M-10 -4 H10 L0 7Z',pink,ivory,3);end()
    }
    end()
  }
}
function showScoop(m){
  const mode=m.mode,t=m.age,ready=mode==='aim',dig=mode==='dig',p=m.p;
  let x=px(m)+44,y=py(m)+64+Math.sin(clock*3)*3,angle=-.565,k=.86;
  const lift=ready?0:dig?ease((m.digProgress-.46)/.54):mode==='back'?1-ease(t/.55):1;
  const press=dig?ease(m.digProgress/.43):ready&&motion.arm?.58:0;
  if(press){x-=39*press;y-=58*press;k-=.14*press}
  const travel=m.turn,release=mode==='pour'?ease(t/.45):0,w=m.wobble;
  x=mix(x,w*23,lift);y=mix(y,-10-71*travel+Math.abs(w)*-5+Math.sin(clock*3)*2,lift);
  angle=mix(angle,-.23+.085*w-.23*travel,lift);
  const flip=mode==='pour'?m.side*release*1.25:mode==='tip'?m.tilt:mode==='back'?m.side*1.25*lift:0;
  const align=host.xhs?0:ease(Math.abs(flip)/1.25);
  x-=Math.sign(flip)*38*align;
  k=mix(k,1.31,lift);
  if(swap){x+=ease(Math.min(1.12-swap,swap)*5)*164;y+=ease(Math.min(1.12-swap,swap)*5)*171}
  pose={x,y,a:angle,k};
  shadow(x+4,y+12+lift*64,k*53,k*29);
  const steep=dig&&!host.xhs?ease(m.digProgress/.32)*(1-ease((m.digProgress-.32)/.29)):0;
  at(x,y,k,angle);g.transform(Math.cos(flip),-.17*Math.sin(flip),0,1-.60*steep,0,0);
  shovel(p.gear[1]);
  if(dig&&press>.25)grains(50,0,-36,53,14,p.gear[0],28,1);
  const visible=!ready&&(!dig||m.digProgress>.37)&&!m.released&&mode!=='back';
  if(visible){
    const f=m.dust*(dig?ease((m.digProgress-.37)/.26):1);
    if(f>.03){
      oval(0,-6,51*Math.sqrt(f),33*Math.sqrt(f),p.gear[0]?'#b7ddf0':'#f2cd96');
      grains(Math.round(108*f),0,-6,51*Math.sqrt(f),33*Math.sqrt(f),p.gear[0],71,.85)
    }
    if(release<.45)for(let i=0;i<m.hand.length;i++){
      const slot=m.hand[i],xx=m.startN>1?[-24,24,0][slot.slot]:0,yy=m.startN>2&&slot.slot===2?14:-13;
      const a=slot.a;
      const size=m.startN>1?.72:.98;
      const slide=i===m.hand.length-1?m.roll*37:0;
      const progress=ease((slot.threshold+.35-f)/.35);
      if(progress>0){
        at(xx+slide+release*60*m.side,yy+12*(1-progress),size,w*.12);
        item(a.k,0,0,1);if(slot.open&&gleam>.02){star(18,-21,.89,ivory);star(-22,-7,.6,'#ffe45e')}end()
      }
      if(!slot.open){
        const cover=1-progress;at(xx,yy+progress*14,size,0,size*cover);
        oval(0,0,28,25,p.gear[0]?'#c9e6f4':'#fce0ac');grains(65,0,0,28,25,p.gear[0],a.id);end()
      }
    }
    if(f>.005){
      const amount=Math.round(124*f);
      grains(amount,0,m.hand.length?18:-3,51,m.hand.length?16:37,p.gear[0],5);
    }
  }
  end();
  if(release>=.45&&!m.released){
    for(let i=0;i<m.hand.length;i++){
      const v=clamp((t-.21-i*.042)/.30,0,1);
      const lane=(i-(m.hand.length-1)*.5)*21;
      const xx=host.xhs?m.side*(42+56*v-v*v*53)+i*21-21:mix(m.side*18+lane,lane*.72,ease(v));
      if(v<1)item(m.hand[i].a.k,xx,y+88*v*v,1.08*(1-v*.7),v*m.side*4)
    }
  }
  for(const f of spills){
    const v=f.t/.4;
    item(f.a.k,mix(f.x,px(f.a),v),mix(f.y,py(f.a),v)-Math.sin(v*pi)*46,1-v*.5,v*5)
  }
  for(const f of flakes){
    at(f.x,f.y,1,f.a);g.globalAlpha=Math.min(1,(f.life-f.t)*9);
    box(-4,-2,8,4,2,f.c,'#80523370',.7);end()
  }
}
function picture(){
  floor();
  at(C,B,S);
  const shift=game.turn*D;
  if(game.turn<.998){at(-shift,0);room();drawBed(game);end()}
  if(game.turn>.002){at(D-shift,0);bin();end()}
  if(game.visiting){
    const t=game.age,v=game.visitor;
    const h=game.visitPose,a=game.p.pile.find(a=>a.id===v.id)||{x:.4,y:.5};
    const dx=ease(t-catSeconds+1)-(1-ease(t)),side=a.x>.5?-1:1;
    const x=px(a),y=py(a),facing=side*Math.cos(pi*h.pivot);
    if(h.pit>.01)oval(x,y,29*h.pit,19*h.pit,'#6b381997');
    at(x+side*(66-21*h.pivot+9*h.sniff)+dx*320,y-Math.sin(pi*Math.abs(dx))*57-12*h.stride,.74);
    shadow(0,41,92,36);
    oval(0,10,73,51,v.kind?'#fff1d7':'#efa14b',ink,3);
    for(const s of [-1,1])oval(-facing*(57+22*h.scratch)+s*17,39+(s===1?5:-4),19,13,ivory,ink,2);
    at(-facing*46,-29+Math.cos(t*3)*4+(10+2.5*Math.cos(t*12.5))*h.sniff+10*h.scratch,1.03,.1*facing);
    cat(v.kind,-facing*3,h.down>.6);end();end()
  }else showScoop(game);
  end()
}
