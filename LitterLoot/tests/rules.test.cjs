const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const env={setTimeout,clearTimeout,catTypes:require('../scripts/cat-pack.cjs').catTypes};
vm.runInNewContext(['game','web-match','motion','storage'].map(k=>fs.readFileSync('src/core/'+k+'.js','utf8')).join('\n')+
'\nObject.assign(this,{Motion,Match,WebMatch,valid,waitTime,catchup,spawn,combine,unpack,fresh,preset,min,Notebook})',env);
const {Motion,Match,WebMatch,valid,waitTime,catchup,spawn,combine,unpack,fresh,preset,min,Notebook}=env;
const N=1000000000,rand=()=>.5;
const freshMatch=()=>new Match(fresh(N,rand),rand);
const ticks=(m,n)=>{for(let i=0;i<Math.round(60*n);i++)m.step(1/60)};
function lift(m){assert.ok(m.scoop());ticks(m,.55);assert.equal(m.mode,'sift')}
function shake(m,power=1){ticks(m,.12);assert.ok(m.shake(power,1))}
function sift(m){let n=0;while(m.mode==='sift'&&n++<15)shake(m);assert.equal(m.mode,'reveal');return n}
function tip(m){ticks(m,1.5);assert.equal(m.mode,'tip');assert.ok(m.pour(1));assert.ok(!m.pour(-1));ticks(m,1.9);assert.equal(m.mode,'aim')}
test('first dig guaranteed once, subsequent misses stay at bed',()=>{
 const m=freshMatch();m.move(.95,.95,false);lift(m);assert.equal(m.hand.length,1);sift(m);tip(m);
 assert.equal(m.p.coins,3);assert.equal(m.p.clean,1);assert.equal(m.p.owned[1],true);
 const r=new Match(unpack(JSON.stringify(m.p)));r.move(.04,.04,false);lift(r);sift(r);ticks(r,2);assert.equal(r.mode,'aim');assert.equal(r.p.coins,3)
});
test('reveal and collection are independent through loss and reload',()=>{
 for(const revealed of [false,true]){
   const m=freshMatch();lift(m);if(revealed){shake(m);shake(m);shake(m)}
   shake(m,3);sift(m);ticks(m,2);
   const p=unpack(JSON.stringify(m.p));assert.equal(p.seen[0],revealed);assert.equal(p.pile.length,3);assert.equal(p.count[0],0);
   assert.equal(p.coins,0);const r=new Match(p);lift(r);sift(r);tip(r);assert.equal(p.count[0],1);assert.equal(p.coins,3)
 }
});
test('deep scoop reveals three, one drops, two identical deposits paid once',()=>{
 const p=preset(N,'triple'),m=new Match(p);lift(m);assert.equal(m.hand.length,3);
 for(let i=0;i<5;i++)shake(m,.89);
 assert.equal(m.hand.filter(h=>h.open).length,3);assert.ok(p.seen[0]&&p.seen[3]);shake(m,3);
 sift(m);tip(m);assert.equal(p.pile.length,1);assert.equal(p.pile[0].k,3);
 assert.equal(p.count[0],2);assert.equal(p.count[3],0);assert.equal(p.coins,24);
 assert.ok(m.equip(0,1,N));assert.equal(p.gear[0],0);assert.ok(valid(p));
 lift(m);sift(m);tip(m);assert.equal(p.count[3],1);assert.equal(p.coins,32)
});
test('same location and movement compare scoop capacity, stability and grain',()=>{
 function run(wide,sand){
   const p=preset(N,'triple');p.gear=[sand,wide,0,0];const m=new Match(p);lift(m);
   assert.equal(m.hand.length,wide?3:1);shake(m,1.65);assert.equal(m.roll>0,!wide);return sift(m)
 }
 assert.ok(run(1,0)>run(0,0));assert.ok(run(1,1)>run(1,0))
});
test('feed limited to three minutes, once per interval, never under 15',()=>{
 for(let i=0;i<16;i++){
   const r=()=>i/16,p=fresh(N,r),m=new Match(p,r);assert.equal(p.next,N+(15+i)*min);
   assert.ok(m.feed(N));assert.ok(!m.feed(N));assert.equal(p.next,N+(15+Math.max(i-3,0))*min);
   m.arrive(p.next);assert.equal(p.fed,false);assert.equal(p.pile.length,4)
 }
});
test('offline cap includes existing, clock cannot go backwards, full pauses',()=>{
 const m=freshMatch(),p=m.p;m.arrive(N+400*min);assert.equal(p.pile.length,5);assert.equal(p.next,0);
 m.arrive(N);assert.equal(p.last,N+400*min);lift(m);sift(m);tip(m);assert.equal(p.next,N+423*min);
 m.arrive(N+422*min);assert.equal(p.pile.length,4);m.arrive(N+423*min);assert.equal(p.pile.length,5)
});
test('buy, unlock before clearing, reload, no double debit, no associated auto-discovery',()=>{
 const m=freshMatch(),p=m.p;p.coins=12;const before=JSON.stringify(p.pile);
 m.equip(0,1,N);assert.equal(p.coins,6);assert.ok(p.owned[0]);assert.equal(p.gear[0],0);
 const save=unpack(JSON.stringify(p)),r=new Match(save);assert.ok(r.equip(0,1,N));assert.equal(save.coins,6);
 assert.equal(JSON.stringify(save.pile),before);assert.equal(save.seen[3],false)
});
test('clear before swap, do not reset timer or reroll, recheck visits during selection',()=>{
 const p=preset(N,'empty'),m=new Match(p,rand),t=p.next;
 assert.equal(m.equip(0,1,N),'');assert.equal(m.equip(0,0,N),'');assert.equal(p.next,t);
 assert.ok(m.equip(0,1,t));assert.equal(p.pile.length,1);assert.equal(p.gear[0],0);
 p.owned[2]=true;const id=p.pile[0].id;m.equip(2,1,t);assert.equal(p.pile[0].id,id)
});
test('special and ordinary pools on both materials',()=>{
 for(let i=0;i<2;i++){
  const p=preset(N,'empty');p.gear[0]=i;
  spawn(p,()=>.05);assert.equal(p.pile[0].k,2+i);
  spawn(p,()=>.4);assert.equal(p.pile[1].k,0);
  spawn(p,()=>.85);assert.equal(p.pile[2].k,1)
 }
});
test('relax only uses known drops, no save, normal clock untouched',()=>{
 const p=fresh(N,rand);p.seen[2]=true;const before=JSON.stringify(p);const copy=JSON.parse(before);
 const m=new Match(copy,rand,e=>assert.notEqual(e,'save'),true);
 for(let i=0;i<5;i++){lift(m);assert.ok(m.hand.every(h=>h.a.k===2));sift(m);tip(m)}
 assert.equal(JSON.stringify(copy),before);assert.ok(m.equip(0,1,N));assert.equal(JSON.stringify(p),before)
});
test('invalid data rejected; failed read blocks overwrite, failed save keeps newest snapshot',async()=>{
 assert.throws(()=>unpack('invalid'));assert.throws(()=>unpack('{}'));assert.equal(unpack(''),null);
 let storage=[],fail=true;
 const io={load:async()=>{if(fail)throw Error('offline');return ''},save:async s=>{if(fail)throw Error();storage.push(s)}};
 const a=new Notebook(io),p=fresh(N,rand);
 await a.read();a.change(p);assert.equal(a.pending,'');assert.equal(storage.length,0);
 fail=false;await a.read();a.delay=0;fail=true;a.change(p);await new Promise(r=>setImmediate(r));
 assert.equal(a.state,'unsaved');p.coins=3;a.change(p);a.delay=0;fail=false;await a.flush();
 assert.equal(JSON.parse(storage[0]).coins,3);assert.equal(storage.length,1)
});
test('delayed recovery keeps original bed, combines local rewards without repurchase',()=>{
 const a=fresh(N,rand),b=fresh(N+20*min,rand);
 a.owned[0]=b.owned[0]=true;a.coins=10;b.coins=3;b.count[1]=3;b.clean=3;b.seen[1]=true;
 a.pile.pop();const p=combine(a,b);assert.equal(p.coins,19);assert.equal(p.pile.length,2);
 assert.equal(p.count[1],3);assert.ok(p.owned[2]);assert.equal(p.next,N+23*min)
});
function rig(ms=60){
 const m=freshMatch(),s=new Motion(m);let time=200;
 const send=(n,x=0,y=0,ax=null,ay=null)=>{
   for(let i=0;i<n;i++){time+=ms;m.step(ms/1000);s.frame({x,y,ax,ay},time)}
 };
 send(Math.ceil(280/ms));return {m,s,send}
}
test('gyro-only 60ms and web 16ms traces to deposit, no accidental auto-pour',()=>{
 for(const ms of [60,16]){
   const {m,send}=rig(ms),go=(t,...d)=>send(Math.ceil(t/ms),...d);
   go(170,-1.4);go(160,1.3);assert.equal(m.mode,'dig');go(640);
   for(let i=0;i<5;i++)go(184,0,1.5*(i%2?1:-1));
   go(1500,0,2.1);assert.equal(m.mode,'tip');assert.equal(m.p.clean,0);
   go(200);go(520,0,-1.9);go(2000);assert.equal(m.p.clean,1);
 }
});
test('push alone does not scoop, softer push plus wrist does, recenter at lock',()=>{
 const {m,s,send}=rig();s.travel=true;send(4,0,0,0,2.8);send(2);assert.equal(m.mode,'aim');
 send(3,-.74,0,0,2.2);send(2,.8);assert.equal(m.mode,'dig');
 const a=rig();a.m.move(.43,.51,true);a.s.clear();a.send(3,0,1);assert.equal(a.m.x,.43);
 a.send(10,0,1.4);assert.ok(a.m.x>.55);
 const b=rig();b.s.travel=true;b.send(4,0,0,2,0);assert.ok(b.m.x>.5)
});
test('unpaired forward movement is eventually applied, push plus wrist keeps the original spot',()=>{
 const a=rig();a.s.travel=true;a.send(4,0,0,0,2);assert.equal(a.m.y,.51);a.send(12,0,0,0,0);assert.ok(a.m.y<.41);
 const b=rig();b.s.travel=true;b.send(4,0,0,0,2);b.send(2,-.86,0,0,0);b.send(2,.8,0,0,0);
 assert.equal(b.m.mode,'dig');assert.equal(b.m.y,.51)
});
test('web gradual button dig and sustained sifting for both tools and litters',()=>{
 for(const [sand,tool,needed] of [[0,0,7],[0,1,10],[1,0,9],[1,1,13]]){
   const p=preset(N,'triple');p.gear=[sand,tool,0,0];
   const m=new WebMatch(p,rand);
   m.scoop(1.04);ticks(m,.58);assert.equal(m.mode,'dig');assert.ok(!m.shake(.98,1));
   ticks(m,.50);assert.equal(m.mode,'sift');
   for(let i=1;i<needed;i++){shake(m,.98);assert.equal(m.mode,'sift')}
   shake(m,.98);assert.equal(m.mode,'reveal');tip(m);assert.equal(p.clean,tool?3:1)
 }
});
test('web adoption, visit reload, full bed and test call isolation',()=>{
 const p=fresh(N,rand),m=new WebMatch(p,()=>.21);
 m.equip(3,1,N);assert.equal(p.owned[3],false);
 const due=p.next;m.summon(N);assert.equal(m.visitor.kind,0);assert.equal(p.pile.length,4);
 assert.ok(!m.scoop()&&!m.summon(N));assert.equal(p.next,due);
 const copy=unpack(JSON.stringify(p)),reopened=new WebMatch(copy,()=>.13);
 reopened.arrive(N+3000,true);assert.equal(reopened.age,3);assert.equal(reopened.concealed,4);
 ticks(reopened,10.95);assert.equal(reopened.mode,'aim');assert.equal(copy.pile.length,4);
 copy.seen[0]=copy.seen[1]=true;reopened.discovered();assert.equal(copy.owned[3],false);
 reopened.equip(3,1,N);assert.ok(copy.owned[3]);assert.equal(copy.coins,0);
 reopened.summon(N+10000);assert.equal(reopened.visitor.kind,1);assert.equal(copy.pile.length,5);
 reopened.finishCat();reopened.summon(N+11000);assert.equal(reopened.visitor.id,0);
 reopened.finishCat();assert.equal(copy.pile.length,5);assert.equal(copy.next,0);
 assert.equal(new WebMatch(copy,rand,null,true).summon(N),false)
});
test('web opening can show an existing drop without adding an extra one',()=>{
 const p=fresh(N,rand),m=new WebMatch(p,()=>.2);
 m.arrive(N+1000,true);assert.ok(m.visiting);assert.equal(p.pile.length,3);
 m.finishCat();m.arrive(N+12000,true);assert.ok(!m.visiting);
 m.arrive(p.next);assert.ok(m.visiting);assert.equal(p.pile.length,4);
 m.arrive(p.last+14000);assert.equal(m.mode,'aim');assert.equal(p.pile.length,4);
 const other=new WebMatch(fresh(N,rand),()=>.8);
 other.arrive(N+1000,true);assert.ok(!other.visiting)
});
test('web scores each item against its own type, only once on deposit',()=>{
 const p=preset(N,'triple');p.best=[40,0,0,71];
 p.pile.forEach((a,i)=>a.mm=[51,79,62][i]);
 const m=new WebMatch(p,rand);lift(m);sift(m);
 assert.deepEqual(p.best,[40,0,0,71]);
 tip(m);assert.equal(m.results.length,3);
 assert.deepEqual(Array.from(m.results,r=>r.record),['未破纪录','刷新纪录','未破纪录']);
 assert.deepEqual(Array.from(m.results,r=>r.first),[true,false,true]);
 assert.deepEqual(Array.from(unpack(JSON.stringify(p)).best),[79,0,0,71]);
 assert.equal(p.coins,32)
});
test('web sizes persist after a lost clump, relax never sets records',()=>{
 const p=fresh(N,rand),m=new WebMatch(p,()=>.34);
 lift(m);const size=m.hand[0].a.mm;
 for(let j=0;j<5;j++)shake(m);
 shake(m,3);sift(m);ticks(m,1);
 assert.ok(!p.best);assert.equal(p.seen[0],true);
 const retry=new WebMatch(unpack(JSON.stringify(p)),()=>.88);
 lift(retry);sift(retry);tip(retry);
 assert.equal(retry.results[0].mm,size);assert.ok(!retry.results[0].first);
 assert.equal(retry.results[0].record,'首次记录');
 const copy=unpack(JSON.stringify(p)),before=JSON.stringify(copy);
 const relax=new WebMatch(copy,rand,null,true);
 lift(relax);sift(relax);tip(relax);
 assert.equal(relax.results[0].record,'不计纪录');assert.equal(JSON.stringify(copy),before)
});
test('web nicknames follow the adopted cat across reloads, without renaming its skin',()=>{
  const p=fresh(N,rand),m=new WebMatch(p,rand);
  const defaults=require('../Model/Skins/cats.json').map(file=>file.slice(0,-4));
  assert.equal(m.catName(0),defaults[0]);assert.equal(m.catName(1),defaults[1]);
  assert.ok(!m.renameCat(1,'还没领养'));
  p.owned[3]=true;
  assert.ok(m.renameCat(0,' 芝麻 '));assert.ok(m.renameCat(1,'团子'));
  const r=new WebMatch(unpack(JSON.stringify(p)),()=>.1);
  r.summon(N);assert.equal(r.catName(r.visitor.kind),'团子');
  assert.ok(!r.renameCat(1,'  '));assert.ok(!r.renameCat(1,'123456789'));
  assert.ok(r.renameCat(1,defaults[1]));assert.equal(r.catName(1),defaults[1]);
  assert.equal(r.catName(0),'芝麻');
  assert.ok(!new WebMatch(p,rand,undefined,true).renameCat(0,'临时猫'));
  assert.equal(m.catName(0),'芝麻');
});
test('new adoptions retain existing names and only adopted cats visit',()=>{
 const p=fresh(N,rand),m=new WebMatch(p,rand),last=env.catTypes.length-1;
 assert.ok(!m.ownsCat(last));m.equip(3,last,N);assert.ok(!m.ownsCat(last));
 p.seen[0]=p.seen[1]=true;m.renameCat(0,'桔子');m.equip(3,1,N);m.renameCat(1,'团子');
 m.equip(3,last,N);assert.ok(m.renameCat(last,'阿豹'));
 assert.ok(!m.renameCat(2,'未领养'));
 const copy=unpack(JSON.stringify(p)),r=new WebMatch(copy,()=>.05);
 assert.deepEqual(Array.from(r.family,i=>r.catName(i)),['桔子','团子','阿豹']);
 r.summon(N);assert.equal(r.visitor.kind,last);
 const again=new WebMatch(unpack(JSON.stringify(copy)),rand);again.arrive(N+1000);
 assert.equal(again.catName(again.visitor.kind),'阿豹');
});
