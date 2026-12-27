
// Local vector drawing primitives. World units are independent of pixel density.
const canvas=document.getElementById('game'),screenCtx=canvas.getContext('2d',{alpha:false});
let g=screenCtx,W=390,H=760,U=1,S=1,C=195,B=375,D=600,density=1,clock=0;
const ink='#573328',cocoa='#84492f',ivory='#fff9e9',pink='#ff725c',teal='#35857d',pi=Math.PI;
function seed(k){return ()=>{k=(Math.imul(k,1664525)+1013904223)>>>0;return k/4294967296}}
function at(x,y,k=1,angle=0,ky=k){g.save();g.translate(x,y);g.rotate(angle);g.scale(k,ky)}
function end(){g.restore()}
function paint(fill,line,n=2,p){
  if(fill){g.fillStyle=fill;p?g.fill(p):g.fill()}
  if(line){g.strokeStyle=line;g.lineWidth=n;p?g.stroke(p):g.stroke()}
}
function path(d,fill,line,n){paint(fill,line,n,new Path2D(d))}
function oval(x,y,rx,ry,f,s,n){
  g.beginPath();g.ellipse(x,y,rx,ry,0,0,pi*2);paint(f,s,n)
}
function box(x,y,w,h,r,f,s,n){
  r=Math.min(w/2,h/2,r);g.beginPath();g.moveTo(x+r,y);
  g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);
  g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();paint(f,s,n)
}
function grad(y,z,...colors){
  const a=g.createLinearGradient(0,y,0,z);colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));return a
}
function txt(word,x,y,size,color=ink,bold=700,align='center',max=900,outline='',n=3){
  g.font=bold+' '+size+'px "Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif';
  g.textAlign=align;g.textBaseline='middle';
  if(outline){g.strokeStyle=outline;g.lineWidth=n;g.strokeText(word,x,y,max)}
  g.fillStyle=color;g.fillText(word,x,y,max);
}
function paw(x,y,k,color,a=0){
  at(x,y,k,a);path('M-8 4 Q0 -10 8 4 C14 15 3 10 0 10 C-3 10 -14 15 -8 4Z',color);
  for(let i=0;i<4;i++){at(i*6.6-9.9,i===1||i===2?-8:-4,1,(i-1.5)*.37);oval(0,0,2.9,4,color);end()}end();
}
function star(x,y,k,c){
  at(x,y,k);path('M0 -12 Q2 -2 10 0 Q2 2 0 12 Q-2 2 -10 0 Q-2 -2 0 -12',c);end()
}
function shadow(x,y,w,h){oval(x,y,w,h,'#73391625');oval(x,y,w*.8,h*.74,'#73391620')}
function coin(x,y,k=1){
  at(x,y,k);oval(0,2,12,12,'#dc8331',ink,2);oval(0,0,12,12,'#ffde65',ink,2);
  oval(0,0,8.5,8.5,'#ffba39','#fff497',1.5);paw(0,0,.49,'#b96421',-.35);end();
}
function item(k,x,y,size,angle=0){
  at(x,y,size,angle);
  const a=k===2?'#ffcd36':'#ab6136',b=k===2?'#db8528':'#7a3d27',c=k===2?'#fff589':'#e4985c';
  if(k===0||k===2){
    path('M-18 17C-28 15 -28 6 -19 2 Q-22 -8 -9 -12 Q-2 -15 -6 -24 Q9 -24 13 -11 Q23 -8 20 2 C29 10 23 19 14 19 Q0 21 -18 17Z',grad(-20,17,c,a,b),ink,2.5);
    path('M-19 2 Q-12 8 11 3 M13 -11 Q10 -7 -5 -8',null,b,3);
    path('M-13 -2 l3 -2 M-18 10 l3 2 M2 -17 l3 2',null,c,3);
  }else if(k===1){
    const r=seed(11);
    path('M-20 1Q-25 -9 -15 -12Q-12 -22 -3 -20Q10 -23 13 -14Q25 -10 20 0Q26 10 13 14Q6 24 -4 18Q-19 21 -18 11Q-26 8 -20 1Z',grad(-20,18,'#fff2bb','#eebc69','#cf8c43'),ink,2.5);
    for(let i=0;i<28;i++)oval((r()-.5)*29,(r()-.5)*26,2,1.8,i%2?'#fff2bf':'#d99a51');
  }else{
    path('M0 21C-42 -5 -16 -32 0 -14C19 -33 39 -5 0 21',grad(-19,16,'#ffb6b1','#ff657d','#d94569'),ink,2.5);
    path('M-16 -6 Q-15 -12 -10 -12',null,'#fff0cc',3);
  }
  if(k>=2){star(18,-16,.71,'#fff79a');star(-22,8,.50,ivory)}
  end();
}
function grains(count,cx,cy,rx,ry,crystal,key,k=1){
  const r=seed(key);
  for(let i=0;i<count;i++){
    const a=r()*pi*2,d=Math.sqrt(r()),x=cx+Math.cos(a)*rx*d,y=cy+Math.sin(a)*ry*d;
    const shade=r();
    at(x,y,k*(r()*.48+.74),r()*pi);
    if(crystal){
      path('M-4 -1 L-1 -4 L4 -1 L2 4 L-3 3Z',shade<.5?'#b8e4ed':shade<.75?'#8ebbe0':'#eefaff','#76a1ba',.6);
      path('M-4 -1 L-1 -4 L0 0 L-3 3Z','#ffffffaf');
    }else{
      box(-4,-1.7,8,3.8,1.8,shade<.35?'#e6bf8c':shade<.77?'#ffe9b9':'#fff8d8','#ce9d695e',.75);
      oval(-1,-.8,1.8,.5,'#ffffff8e')
    }
    end();
  }
}
function cat(alt,look,blink){
  at(0,0,1,-.045);
  const base=alt?'#fff1d7':'#ffb04e',stripe=alt?'#554041':'#db6d2d';
  const face='M-63 -16 Q-67 -63 -56 -64 Q-48 -66 -25 -45 Q0 -52 24 -45 Q48 -66 56 -64 Q67 -63 63 -16 C83 34 29 44 0 43 C-30 44 -82 34 -63 -16Z';
  path(face,grad(-56,39,base,base,alt?'#ead4b5':'#f59435'),ink,4);
  g.save();g.clip(new Path2D(face));
  if(alt){oval(-37,-31,39,47,'#ee9a40');oval(46,-26,45,38,stripe)}
  else path('M-24 -49 Q-14 -7 -9 -50 M-7 -50 Q0 1 7 -50 M11 -50 Q15 -10 26 -49',stripe);
  path('M-63 16 Q-17 20 -13 7 Q0 -8 14 7 Q22 20 63 16 L57 53 H-57Z','#fff2d6');
  for(const s of [-1,1]){
    at(0,0,s,0,1);path('M40 -39 Q55 -55 56 -51 L56 -26Z','#ff9985','#ac552e',1.8);
    path('M70 -11 Q29 -10 67 0 M71 2 Q35 5 68 13',stripe);
    end()
  }
  end();
  path(face,null,ink,4);
  for(const s of [-1,1]){
    oval(s*37,9,10,5,'#fc8476');
    if(blink)path('M'+(s*27-8)+' 0 q8 -8 16 0',null,ink,3.5);
    else{oval(s*26+look,-3,6.6,8.9,'#432c24');oval(s*26+look-2,-6,2.25,2.7,'#fff9e8')}
    at(s*53,11,s,0,1);path('M0 0 l21 -4 M1 5 l17 4',null,ink,2);end()
  }
  path('M-11 9 Q-5 17 0 8 Q5 17 11 9 M0 6 V9',null,ink,2.5);
  path('M-5 4 Q-6 0 0 1 Q6 0 5 4 L0 8Z','#aa5548',ink,1.5);end()
}
function paws(alt){
  for(const s of [-1,1]){
    at(s*55,-151,1,s*.13);
    oval(0,4,19,12,'#6d311544');box(-17,-14,34,26,13,alt?'#fff2d6':'#ffb251',ink,3);
    path('M-12 7 q11 -8 24 0 Q0 15 -12 7','#fff1d0');
    path('M-5 11 v-6 M5 11 v-6',null,ink,1.9);end()
  }
}

