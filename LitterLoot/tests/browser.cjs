// Playwright integration. Operate the actual builds, with no debugging API in the deliverables.
const {chromium}=require(process.env.PW_MODULE||'playwright');
const path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const shotDir=process.env.SHOTS||'release-assets';
const file=name=>pathToFileURL(path.resolve(name)).href;
const wait=t=>new Promise(r=>setTimeout(r,t));
const errors=[];
async function open(browser,name,kind='normal',w=390,h=844){
 const page=await browser.newPage({viewport:{width:w,height:h},offline:!name.startsWith('http'),hasTouch:['touch','deny','gyro'].includes(kind),isMobile:kind==='touch'});
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('request',req=>{if(!req.url().startsWith('file:')&&!req.url().startsWith('http://127.0.0.1:'))errors.push('external request')});
 await page.addInitScript(kind=>{
   if(kind==='xhs'||kind==='legacy'||kind==='readfail'){
     window.saved=[];window.stops=0;window.listeners=new Set();
     const miniTool={
       startGyroscope:async()=>({}),stopGyroscope:async()=>{window.stops++},
       onGyroscopeChange:cb=>window.listeners.add(cb),offGyroscopeChange:cb=>window.listeners.delete(cb),
       getStorage:async()=>{if(kind==='readfail')throw Error('offline');return {data:''}},
       setStorage:async r=>{window.saved.push(JSON.parse(r.data));return {errMsg:'setStorage:ok'}},
       getWindowInfo:async()=>({windowWidth:390,windowHeight:844,safeArea:{top:16,bottom:826,left:0,right:390},
         menuButtons:{capsule:{width:93,height:30,bottom:62}}})
     };
     window.xhs={miniTool,launchOptions:{miniToolEnv:{buildVersion:kind==='legacy'?9450001:9500001}}};
   }
   if(['deny','gyro','touch'].includes(kind))Object.defineProperty(window,'DeviceMotionEvent',{value:{requestPermission:async()=>kind==='gyro'?'granted':'denied'}});
 },kind);
 await page.goto(name.startsWith('http')?name:file(name));
 await page.waitForFunction(()=>document.querySelector('#wait').style.display==='none',null,{timeout:5500});
 await wait(125);
 return page
}
const shot=async(p,id)=>p.screenshot({path:path.join(shotDir,id+'.png')});
const read=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('litterloot-web-v1')));
async function drag(page,x,y,x2,y2,n,ms){
 await page.mouse.move(x,y);await page.mouse.down();
 for(let i=1;i<=n;i++){await wait(ms);await page.mouse.move(x+(x2-x)*i/n,y+(y2-y)*i/n)}
 await page.mouse.up()
}
async function mouseFlow(browser){
 const page=await open(browser,'dist/LitterLoot.html','deny');
 const click=(x,y)=>page.mouse.click(x,y);
 await click(330,80);await wait(100);
 await drag(page,105,465,173,346,13,35);
 await drag(page,173,346,181,269,4,22);await wait(670);
 assert.equal((await read(page)).first,false);
 for(let i=0;i<8;i++){
   await drag(page,i%2?267:123,399,i%2?123:267,402,8,21);
   if((await read(page)).seen[0])break
 }
 assert.equal((await read(page)).seen[0],true);
 assert.equal((await read(page)).count[0],0);
 await click(362,32);await wait(160);await click(195,560);
 for(let i=0;i<4;i++){await page.keyboard.press('Space');await wait(148)}
 await wait(1500);await drag(page,185,305,290,300,4,14);await wait(1800);
 const p=await read(page);assert.equal(p.coins,3);assert.equal(p.clean,1);assert.equal(p.pile.length,2);
 await page.keyboard.press('Space');await wait(780);
 await page.reload();await wait(680);assert.equal((await read(page)).count[0],1);
 if((await read(page)).visit){await click(195,696);await wait(120)}
 const reloaded=await read(page);
 await click(45,807);await click(116,385);await shot(page,'detail');await click(336,207);
 await click(124,805);await click(156,270);await shot(page,'gear');await click(335,209);
 await click(330,796);await click(195,495);await wait(50);
 for(let i=0;i<2;i++){await click(195,696);await wait(1200);
   for(let j=0;j<7;j++){await click(195,696);await wait(160)}
   await wait(1450);await click(195,696);await wait(1250);await click(195,608);await wait(700)
 }
 await click(58,80);assert.deepEqual(await read(page),reloaded);
 await click(342,808);await click(195,438);await click(195,329);await wait(120);
 await click(195,696);await wait(1200);
 for(let i=0;i<10;i++){await click(195,696);await wait(146)}
 await shot(page,'triple');await wait(1450);await click(195,696);await wait(1250);await click(195,608);await wait(700);
 await click(66,80);assert.deepEqual(await read(page),reloaded);
 console.log('PASS mouse aim, forward stroke, shake, pause, side pour, denied, reload, relax and trial isolation');
 await page.close()
}
async function sensorFlow(browser,kind){
 const page=await open(browser,kind==='gyro'?'dist/web/index.html':'dist/xhs/index.html',kind);
 if(kind==='gyro')await page.mouse.click(332,80);
 if(kind==='xhs')await shot(page,'capsule');
 let tipping=false;
 const pulse=async (n,x=0,y=0,ay=0)=>page.evaluate(async({n,x,y,ay,tipping})=>{
   for(let i=0;i<n;i++){
     if(window.listeners){for(const send of window.listeners)send({x,y,z:0})}
     else{
       const e=new Event('devicemotion');
       const deg=180/Math.PI;
       const rotationRate=tipping?{alpha:x*deg,beta:y*deg,gamma:0}:{alpha:0,beta:x*deg,gamma:y*deg};
       Object.assign(e,{rotationRate,acceleration:{x:0,y:ay,z:0}});
       window.dispatchEvent(e)
     }
     await new Promise(resolve=>setTimeout(resolve,58))
   }
 },{n,x,y,ay,tipping});
 await pulse(6);
 if(kind==='gyro'){await pulse(3,-.86,0,2);await pulse(3,.86);assert.ok((await read(page)).first)}
 await pulse(3,kind==='gyro'?-2.1:-1.45,0,2);await pulse(3,1.65);await pulse(12);
 const state=()=>kind==='gyro'?read(page):page.evaluate(()=>window.saved.at(-1));
 assert.equal((await state()).first,false,'no scoop '+kind);
 for(let i=0;i<(kind==='gyro'?10:6);i++)await pulse(3,0,i%2?1.52:-1.52);
 tipping=true;
 await pulse(26,0,1.9);assert.equal((await state()).clean,0);
 await pulse(5);await pulse(9,0,1.95);await pulse(18);
 assert.equal((await state()).count[0],1,kind+' count');assert.equal((await state()).coins,3);
 if(kind==='xhs'){
   for(let i=0;i<5;i++)await page.evaluate(()=>{window.dispatchEvent(new Event('blur'));window.dispatchEvent(new Event('focus'))});
   assert.deepEqual(await page.evaluate(()=>[window.listeners.size,window.stops]),[1,5]);
   assert.equal(await read(page),null)
 }
 console.log('PASS '+kind+' synthetic sensor stream: full cycle and single deposit');
 await page.close()
}
async function touchFlow(browser){
 const p=await open(browser,'index.html','touch');
 const tap=()=>p.touchscreen.tap(194,696);
 await tap();await wait(1200);
 for(let i=0;i<7;i++){await tap();await wait(175)}
 await wait(1580);await tap();await wait(810);
 assert.equal((await read(p)).coins,3);await p.close();
 console.log('PASS touchscreen tap-only and root file startup')
}
async function fallback(browser){
 for(const kind of ['legacy','readfail']){
   const p=await open(browser,'dist/xhs/index.html',kind);
   await p.keyboard.press('Space');await wait(705);
   for(let j=0;j<4;j++){await p.keyboard.press('Space');await wait(150)}
   await wait(1610);await p.keyboard.press('Space');await wait(1100);
   await shot(p,kind);assert.deepEqual(await p.evaluate(()=>window.saved),[]);
   assert.equal(await read(p),null);await p.close()
 }
 console.log('PASS missing/legacy storage and failed read: no writes or browser fallback')
}
async function screens(browser){
 for(const link of ['dist/web/index.html','dist/xhs/index.html','index.html','dist/LitterLoot.html',process.env.SERVE_URL,process.env.EXTRACTED,process.env.EXTRACTED_XHS].filter(Boolean)){
   const page=await open(browser,link,'normal',320,568);
   await page.mouse.click(160,link.includes('xhs')?487:446);await wait(120);
   if(!link.includes('xhs'))assert.equal((await read(page)).first,false);
   await page.setViewportSize({width:980,height:491});await wait(780);
   await page.keyboard.press('Escape');await wait(95);await page.keyboard.press('Escape');
   await page.close()
 }
 console.log('PASS local entries, narrow viewport, rotate and pause')
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--disable-background-networking','--disable-sync','--no-default-browser-check']});
 try{
   console.log('Chrome '+browser.version());
   for(const fn of [screens,mouseFlow,b=>sensorFlow(b,'gyro'),b=>sensorFlow(b,'xhs'),touchFlow,fallback]){
     try{await fn(browser)}catch(e){console.error(e);process.exitCode=1}
   }
   assert.deepEqual(errors,[]);console.log('PASS no page errors or external resources')
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
