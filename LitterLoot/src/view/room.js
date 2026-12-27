
let floorCache,trays=[];
function layer(w,h,scale,draw){
  const el=document.createElement('canvas'),prior=g;
  el.width=Math.ceil(w*scale);el.height=Math.ceil(h*scale);
  g=el.getContext('2d');g.scale(scale,scale);g.lineCap=g.lineJoin='round';
  draw();g=prior;return el;
}
function floor(){
  if(!floorCache)floorCache=layer(W,H,Math.min(U,2),()=>{
    const r=seed(121);
    for(let i=0;i<H/70+1;i++){
      const y=i*70;
      for(let x=-r()*330;x<W;x+=344){
        box(x,y,344,70,3,grad(y,y+70,r()>.5?'#ffdcac':'#fbd6a3','#f2bf8d'),'#dfa373',1.8);
        box(x+1,y+1,342,3,1,'#ffe8bf');
        for(let l=0;l<13;l++){
          const left=x+6+r()*216;
          at(left,y+r()*60+6,.23+r()*.77);
          path('M0 0 Q38 -4 114 0 Q49 -2 0 2Z',r()>.6?'#ffffff49':'#c27c461f');end();
        }
      }
    }
    const a=g.createLinearGradient(0,H,W,0);
    a.addColorStop(0,'#e28d514d');a.addColorStop(.73,'#fffae143');a.addColorStop(1,'#ffebb0ad');
    box(0,0,W,H,0,a);
    for(let i=0;i<3;i++){
      at(C+45+i*177,0,1,.62);box(0,-450,151,H*2,0,'#fffada4d');end()
    }
    const shade=g.createRadialGradient(C,B,100,C,B,Math.max(H,W)*.71);
    shade.addColorStop(0,'#ffdbb600');shade.addColorStop(1,'#bb5d382e');box(0,0,W,H,0,shade);
  });
  g.drawImage(floorCache,0,0,W,H)
}
function plant(){
  shadow(3,29,79,49);
  oval(0,15,67,61,'#bf5f3b',ink,3);oval(0,5,72,61,'#ffad72',ink,3);
  oval(0,4,62,52,'#855036',ink,3);
  for(let i=0;i<11;i++){
    at(0,1,i<6?1:.77,i*2.39);
    path('M0 -1 C-48 -22 -21 -75 4 -89 C26 -67 39 -26 0 -1Z',grad(-80,0,i%3?'#accc66':'#e0e482','#4b9669'),'#4c623b',3);
    path('M0 -1 Q-6 -33 4 -77 M-2 -41 l-10 -10 M-2 -31 l14 -11',null,'#588349',2);end()
  }
}
function food(){
  shadow(0,12,71,55);oval(0,8,68,53,'#bf5448',ink,3);oval(0,-1,64,50,'#ff8065',ink,3);
  oval(0,-3,54,41,'#ffe4bc',ink,2);oval(0,-3,47,36,'#aa5c42');
  const r=seed(5);
  for(let i=0;i<45;i++){
    const a=r()*6.28,d=Math.sqrt(r());
    at(Math.cos(a)*39*d,Math.sin(a)*31*d-6,1,r()*6);
    box(-7,-6,14,12,5,i%2?'#de9053':'#f7b258','#814228',1.8);box(-3,-3,6,2,1,'#ffce87');end()
  }
  paw(0,42,.86,'#fff2c6')
}
function yarn(){
  path('M-16 21 C-40 23 -78 62 -22 77 S9 135 -47 119 Q-78 102 -53 98 C-26 99 -56 162 -129 132',null,'#b65143',5);
  path('M-16 20 C-40 22 -78 61 -22 76 S9 134 -47 118 Q-78 101 -53 97 C-26 98 -56 161 -129 131',null,'#ff9585',2);
  shadow(0,21,48,31);oval(0,0,45,43,grad(-42,45,'#ffb0a2','#f7636d','#c54155'),ink,3);
  g.save();g.clip();for(let i=-35;i<45;i+=9){
    at(i,-6,1,-.38);path('M-6 -60 Q26 0 -5 54',null,'#c6444e',3);end()
  }
  for(let i=-40;i<6;i+=9){at(5,i);path('M-50 47 Q0 37 40 -32',null,'#c24451',11);path('M-50 45 Q0 35 40 -34',null,'#ff9186',7);end()}
  end();oval(0,0,45,43,null,ink,3)
}
function room(){
  const span=W/S/2;
  for(let i=0;i<5;i++){
    const x=span*.65+((i%2)*31)-i*18;
    paw(x,-296+i*47,.96,'#ba764045',.44);
    paw(-x-138,150-i*58,1.08,'#ba76404d',-.4)
  }
  at(0,8,1,-.035);
  box(-244,-189,488,392,92,'#994d3029');
  box(-244,-199,488,392,92,'#cd8551','#be774c',2);
  box(-244,-204,488,392,92,grad(-200,200,'#fff4d2','#ffebc2'),'#dc995e',3);
  g.setLineDash([6,8]);box(-234,-194,468,372,83,null,'#ecab71',3);g.setLineDash([]);
  for(let i=-7;i<=7;i++){box(-207,i*20,414,8,4,'#e4ad643b')}
  for(let i=-4;i<=4;i++)for(const s of [-1,1])box(s*248-12,i*24,24,11,5,'#ffebc0','#d29962',2);
  end();
  const side=span<250?292:Math.max(258,Math.min(394,span*.74));
  at(-side,-206,.99);plant();end();
  if(span>261){at(side-2,-123,.91,.26);yarn();end()}
  at(-side-6,114,.93,-.21);food();end();
  at(side+33,214,1.05);plant();end();
  for(let j=0;j<4;j++)paw(side-66+j*44,137-(j%2)*22,.94,'#94543042',1.11);
}
const shell='M-125 -161 H125 Q160 -161 166 -126 L192 101 Q199 145 151 149 H-151 Q-199 145 -192 101 L-166 -126 Q-160 -161 -125 -161Z';
const well='M-121 -139 H121 Q142 -139 146 -115 L170 99 Q174 127 143 127 H-143 Q-174 127 -170 99 L-146 -115 Q-142 -139 -121 -139Z';
function tray(blue,alt){
  const index=Number(blue)+alt*2;
  if(!trays[index])trays[index]=layer(420,364,Math.min(3,Math.max(1.7,S*U)),()=>{
    g.translate(210,172);
    const edge=alt?'#754665':'#335852',light=alt?'#ffc9df':'#b0f3db',dark=alt?'#bd6f9c':'#48aa98';
    at(0,17);path(shell,grad(-140,149,dark,light,dark),edge,4);end();
    path(shell,grad(-158,146,light,dark,light),edge,4);
    at(0,-1,.98,0,.974);path(shell,null,'#ffffff8e',4);end();
    path(well,dark,edge,3);
    g.save();g.clip(new Path2D(well));
    at(0,19);path(well,grad(-141,132,blue?'#8ebed8':'#d69f6c',blue?'#d9f5fc':'#fbe0ad',blue?'#d2edff':'#f8d7a4'),blue?'#7596a4':'#c98e55',2);
    g.clip(new Path2D(well));
    grains(2020,0,-12,237,192,blue,22,.86);
    end();end();path(well,null,edge,3);
    path('M-179 57 l-10 56 q-2 15 14 25 M129 -152 q23 0 27 26',null,'#ffffffa6',4);
    for(const s of [-1,1]){
      at(s*178,-7,1,-s*.11);box(-13,-32,26,64,10,dark,edge,3);
      box(-9,-32,18,59,8,light);box(-4,-23,8,42,4,edge);end()
    }
    box(-29,138,58,22,10,ivory,edge,2);paw(0,148,.65,dark);
    for(let i=-1;i<=1;i+=2)oval(i*16,149,2,2,dark)
  });
  g.drawImage(trays[index],-210,-172,420,364)
}
function mound(x,y,blue,active){
  at(x,y,1);
  oval(0,1,29,16,blue?'#639fbd55':'#a35b254a');
  oval(-2,-3,26,15,blue?'#acd6ed':'#ebbf89');
  oval(-2,-6,23,14,blue?'#e4faff':'#ffe8b7');
  grains(48,-2,-6,25,14,blue,13,.83);
  path('M-19 -13 q13 -11 29 -6 M-10 12 q16 4 28 -4',null,blue?'#689bb8':'#c48b51',2);
  if(!active)for(let i=0;i<3;i++){
    at((i-1)*7,-26+Math.sin(clock*3+i)*2,.66);
    path('M0 0 q-5 -4 0 -8 t0 -7',null,'#84552b99',2.8);end()
  }
  end()
}
function bin(){
  shadow(0,126,150,56);
  path('M-142 -27 L-112 133 Q-106 181 0 181 Q106 181 112 133 L142 -27Z',grad(-20,159,'#4e8d92','#9bdbcf','#5dbaba'),ink,4);
  for(let i=-2;i<=2;i++){at(i*41,117,1,i*.06);box(-6,-33,12,68,6,'#28676346');end()}
  oval(0,113,35,34,ivory,ink,3);paw(0,113,1.65,teal,-.24);
  oval(0,-114,144,76,'#57afa5',ink,4);oval(0,-117,132,64,'#94dfce',ink,3);
  oval(0,-114,112,49,'#65beb2');box(-40,-194,80,24,11,'#57afa5',ink,4);
  oval(0,-11,151,82,'#43867d',ink,4);oval(0,-25,151,82,'#a0eadc',ink,4);
  oval(0,-25,133,67,grad(-93,45,'#4e4b46','#2c292b'),ink,3);
  path('M-131 -43 Q-110 -75 -56 -80 M70 32 Q121 20 132 -5',null,'#fff3df59',4)
}
