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
test('Web tap holds through movement, small dip and intentional wrist scoop',()=>{
  const {g,m,run}=rig();
  g.move(.73,.27,true);
  run(18,0,1,[.5,.3]);run(18,0,-1,[.5,0]);
  run(3,-1.16,0);run(3,1.16,0);
  assert.equal(g.mode,'aim');assert.equal(g.x,.74);assert.equal(g.y,.27);
  run(8,-2,0);assert.ok(m.arm);run(5,1.6,0);
  assert.equal(g.mode,'dig');assert.equal(g.hand[0].a.id,2);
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
