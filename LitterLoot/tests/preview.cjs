const {chromium}=require(process.env.PW_MODULE||'playwright');
const path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--disable-background-networking','--disable-sync','--no-default-browser-check']});
 try{
  console.log(browser.version());
  for(const [w,h] of [[390,844],[1280,800],[320,568]]){
   const page=await browser.newPage({viewport:{width:w,height:h},offline:true});
   page.on('pageerror',e=>console.error(e.message));
   page.on('console',e=>{if(e.type()==='error')console.error(e.text())});
   await page.goto(pathToFileURL(path.resolve('dist/LitterLoot.html')).href);
   await page.waitForTimeout(380);
   const shot=async label=>page.screenshot({path:path.join(process.env.SHOTS||'release-assets',label+'.png')});
   await shot('play'+w);
   if(w===390){
     await page.keyboard.press('Space');await page.waitForTimeout(1250);await shot('sift');
     for(let i=0;i<7;i++){await page.keyboard.press('Space');await page.waitForTimeout(195)}
     await shot('seen');await page.waitForTimeout(1470);await shot('tip');
     await page.keyboard.press('Space');await page.waitForTimeout(1860);
     await shot('win');await page.keyboard.press('Space');await page.waitForTimeout(710);
     await page.mouse.click(52,805);await shot('book')
   }
   await page.close();
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
