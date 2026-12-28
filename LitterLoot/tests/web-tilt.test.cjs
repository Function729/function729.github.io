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
