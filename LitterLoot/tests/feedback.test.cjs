const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
function setup(target,extra){
  const env=Object.assign({time:0},extra);
  const code=[target,'feedback'].map(f=>fs.readFileSync('src/platform/'+f+'.js','utf8')).join('\n');
  vm.runInNewContext(code+'\nthis.adapter=host;this.fx=makeFeedback(host,()=>time)',env);
  return env
}
test('Web vibration follows accepted actions, respects cooldown, off and hidden states',()=>{
  const log=[],env=setup('web',{navigator:{vibrate:value=>log.push(value)}});
  const fx=env.fx;
  fx.pulse('contact',true,true);
  env.time=400;fx.pulse('sand',true,true);assert.ok(fx.ignoreAcceleration());
  env.time=510;fx.pulse('sand',true,true);assert.ok(!fx.ignoreAcceleration());
  env.time=800;fx.pulse('drop',true,true);fx.pulse('sand',true,true);
  env.time=1300;fx.pulse('paid',true,true);fx.stop();
  env.time=2000;fx.pulse('contact',false,true);fx.pulse('contact',true,false);
  assert.deepEqual(JSON.parse(JSON.stringify(log)),[52,24,76,[60,68,80],0]);
  env.navigator.vibrate=()=>{throw Error('disabled')};
  assert.doesNotThrow(()=>fx.pulse('test',true,true));
  delete env.navigator.vibrate;assert.ok(!fx.supported())
});
test('Web test buzz needs activation and reports acceptance without assuming motor feedback',()=>{
  const log=[],navigator={userActivation:{hasBeenActive:false},vibrate:v=>{log.push(v);return true}};
  const {fx}=setup('web',{navigator});
  let failed=0;
  fx.pulse('test',true,true,()=>failed++);
  assert.equal(failed,1);assert.equal(log.length,0);
  navigator.userActivation.hasBeenActive=true;
  assert.equal(fx.pulse('test',true,true),true);
  assert.deepEqual(Array.from(log[0]),[160,110,180]);
  fx.stop();assert.equal(log[1],0);
  navigator.vibrate=()=>false;
  fx.pulse('test',true,true,()=>failed++);
  assert.equal(failed,2)
});
test('MiniTool requires 9.50 and vibrateShort, tolerates rejected calls',async()=>{
  const events=[],env=setup('xhs',{});
  env.adapter.api={vibrateShort:async({type})=>{events.push(type);if(type==='heavy')throw Error('unavailable')}};
  env.adapter.ver=9499;assert.ok(!env.fx.supported());
  env.adapter.ver=9500;assert.ok(env.fx.supported());
  for(const name of ['contact','sand','paid']){env.time+=300;env.fx.pulse(name,true,true)}
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(events,['medium','light','heavy']);
  delete env.adapter.api.vibrateShort;assert.ok(!env.fx.supported())
});
