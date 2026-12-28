const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const env={};
vm.runInNewContext(['core/game','core/motion','core/web-motion'].map(n=>fs.readFileSync('src/'+n+'.js','utf8')).join('\n')+
  '\nObject.assign(this,{WebMotion,Match,fresh})',env);
function rig(){
  const p=env.fresh(0,()=>.5),g=new env.Match(p),m=new env.WebMotion(g);
  let t=0;
  const run=(n,x,y,pose)=>{for(let i=0;i<n;i++)m.frame({x,y,pose,ax:4,ay:3,angle:0},t+=20)};
  run(15,0,0,[.5,0]);
  return {g,m,run};
}
test('Web tap stays fixed. Side rolls do not dig, even with exchanged rate channels',()=>{
  const {g,m,run}=rig();
  g.move(.73,.27,true);
  for(let i=1;i<=10;i++)run(1,-2,0,[.5,.04*i]);
  for(let i=9;i>=0;i--)run(1,2,0,[.5,.04*i]);
  run(3,-1.16,0,[.44,0]);run(3,1.16,0,[.5,0]);
  assert.equal(g.mode,'aim');assert.equal(g.x,.74);assert.equal(g.y,.27);
  for(let i=1;i<=10;i++)run(1,0,-2,[.5-.036*i,0]);
  assert.ok(m.arm);
  for(let i=9;i>=0;i--)run(1,0,2,[.5-.036*i,0]);
  assert.equal(g.mode,'dig');assert.equal(g.hand[0].a.id,2);
});
test('Gyro-only user can teach a reversed, swapped axis without digging or changing pour',()=>{
  const {g,m}=rig();let t=500,learned=false;
  const send=(n,x,y,training)=>{
    for(let i=0;i<n;i++){
      const o={x,y,angle:0};t+=20;
      if(training){if(m.preview(o,t)==='learned')learned=true}
      else m.frame(o,t)
    }
  };
  m.calibrate();send(24,0,0,true);send(10,0,2,true);send(10,0,-2,true);
  assert.ok(learned);assert.equal(m.axis,3);assert.equal(m.flip,-1);assert.equal(m.tipAngle,18);
  assert.equal(g.mode,'aim');
  m.clear();send(14,0,0);send(10,-2,0);send(10,2,0);assert.equal(g.mode,'aim');
  send(10,0,2);send(10,0,-2);assert.equal(g.mode,'dig');
});
test('Web tipping counts only after alignment, in either direction',()=>{
  for(const side of [-1,1]){
    const {g,m,run}=rig();
    assert.equal(m.tipAngle,18);
    g.phase('pan');run(12,0,2);g.phase('tip');run(12,0,2);
    assert.equal(g.mode,'tip');run(6,0,0);
    run(14,0,side);assert.equal(g.mode,'tip');
    run(2,0,side);assert.equal(g.mode,'pour');assert.equal(g.side,side);
  }
});

test('Browser rotationRate reports X/Y/Z in alpha/beta/gamma order for the bucket',async()=>{
  // Feed raw browser events through the adapter. Pre-normalized {x,y} input
  // alone cannot detect swapping the browser axes before they reach bucket().
  const listeners={},screen={orientation:{angle:0}};
  const window={DeviceMotionEvent:{},isSecureContext:true,
    addEventListener:(name,fn)=>listeners[name]=fn,removeEventListener:name=>delete listeners[name]};
  const browser={window,screen};
  vm.runInNewContext(fs.readFileSync('src/platform/web.js','utf8')+'\nthis.adapter=host;',browser);
  for(const angle of [0,90,180,270])for(const side of [-1,1]){
    screen.orientation.angle=angle;
    const {g,m}=rig();
    let t=1000;
    const stop=await browser.adapter.start(o=>m.frame(o,t+=20));
    const send=(alpha,beta,gamma,n=12)=>{
      for(let i=0;i<n;i++)listeners.devicemotion({rotationRate:{alpha,beta,gamma}});
    };
    const landscape=angle%180!==0;
    g.phase('pan');send(0,0,0);g.phase('tip');
    send(0,0,100);
    send(landscape?0:100,landscape?100:0,0);
    assert.equal(g.mode,'tip');assert.equal(g.tilt,0);
    const rate=side*(angle<180?100:-100);
    send(landscape?rate:0,landscape?0:rate,0);
    assert.equal(g.mode,'pour');assert.equal(g.side,side);
    stop()
  }
});
