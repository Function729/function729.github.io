// In the single-file build the playable core arrives before the art and rig.
const splash=document.getElementById('wait');
let lite=/(?:^|[?&])lite=1(?:&|$)/.test(location.search);
let studioAttempted=false,hudReady=false;
const webTimings={first:0,cat:0};
function startupInfo(){
  const seconds=ms=>(ms/1000).toFixed(1)+' 秒';
  const mode=hasStudio()?'3D':'2D';
  const cat=webTimings.cat?'猫模型 '+seconds(webTimings.cat):
    canvas.dataset.catModel==='fallback'?'简化猫咪':'猫模型加载中';
  return '首屏 '+seconds(webTimings.first)+'  ·  '+mode+(hasStudio()?'  ·  '+cat:'')
}
async function prepareWeb(){
  splash.dataset.started='1';
  const label=splash.querySelector('small'),links=splash.querySelector('div');
  const quick=links.querySelector('a:last-child');
  const start=performance.now();
  label.textContent='正在搭建 3D 砂盆…';
  canvas.dataset.renderer='loading';
  // Keep a manual escape hatch even when the rest of the HTML stalls.
  quick.onclick=e=>{
    if(!studioAttempted){e.preventDefault();lite=true}
  };
  const offer=setTimeout(()=>{
    if(!studioAttempted){links.hidden=false;quick.hidden=false;links.firstElementChild.hidden=true}
  },1800);
  const waitStep=()=>new Promise(done=>setTimeout(done,35));
  while(!lite&&!window.THREE&&document.readyState==='loading'&&performance.now()-start<5000)await waitStep();
  clearTimeout(offer);
  links.firstElementChild.hidden=false;
  links.hidden=true;quick.onclick=null;
  enableAssets();
  if(!hasStudio()){canvas.dataset.renderer='2d';return}
  // A plain tray needs no cat. For a saved visit, wait for this specific coat.
  if(game.visiting){
    label.textContent=game.catName(game.visitor.kind)+' 正在赶来…';
    while(hasStudio()&&studio.waitingForCat(game.visitor.kind)&&performance.now()-start<8000)await waitStep()
  }
  if(!hudReady&&art.src){
    try{await timed(()=>art.decode(),350)}catch(e){}
    enableAssets()
  }
}
function enableAssets(){
  if(art.complete&&art.naturalWidth)hudReady=true;
  if(studioAttempted||lite||!window.THREE)return;
  studioAttempted=true;
  startStudio()
}
function upgradeWhenIdle(){
  if(hudReady&&(studioAttempted||lite))return;
  if(panel||stroke||swap||(game.mode!=='aim'&&!game.visiting)||motion.arm)return;
  enableAssets()
}
