const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const env={};
vm.runInNewContext(['core/game','core/motion','core/web-motion','platform/web']
  .map(n=>fs.readFileSync('src/'+n+'.js','utf8')).join('\n')+
  '\nObject.assign(this,{WebMotion,Match,fresh,screenPair})',env);
function rig(){
  const p=env.fresh(0,()=>.5),g=new env.Match(p),m=new env.WebMotion(g);
  let t=0;
  const run=(n,x,y,pose)=>{for(let i=0;i<n;i++)m.frame({x,y,pose,ax:4,ay:3,angle:0},t+=20)};
  run(15,0,0,[.5,0]);
  return {g,m,run};
}
test('Web tilt uses Y for left/right and X for fore/aft, neutral ignores translation',()=>{
  const {g,run}=rig();g.p.pile=[]; // Isolate axes from intentional snap-to-target.
  assert.equal(g.x,.43);assert.equal(g.y,.51);
  run(16,0,0,[.5,.2]);assert.ok(g.x>.6);assert.equal(g.y,.51);
  const pos=g.x;run(15,0,0,[.5,0]);assert.equal(g.x,pos);
  run(16,0,0,[.3,0]);assert.ok(g.y<.36);assert.equal(g.x,pos);
  assert.equal(env.screenPair(0,-1,90)[0],1);
  assert.equal(env.screenPair(0,1,270)[0],1);
});
test('Web dip requires both strokes, independent of movement speed',()=>{
  const {g,m,run}=rig();m.moveGain=1.32;
  run(3,-1.16,0);run(3,1.16,0);assert.equal(g.mode,'aim');
  run(6,-1.7,0);run(6,1.7,0);assert.equal(g.mode,'aim');
  run(8,-2,0);assert.ok(m.arm);assert.equal(g.mode,'aim');
  run(1,1.6,0);assert.equal(g.mode,'aim');run(5,1.6,0);assert.equal(g.mode,'dig');
});
