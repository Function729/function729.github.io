// The single-file build streams the core, Three, the Cat2 rig and the coats.
// Only an explicit choice (including a direct lite link) can select 2D.
const splash=document.getElementById('wait');
let lite=/(?:^|[?&])lite=1(?:&|$)/.test(location.search),hudReady=false;
const webTimings={first:0,cat:0};
function startupInfo(){
  const seconds=ms=>(ms/1000).toFixed(1)+' 秒';
  return '首屏 '+seconds(webTimings.first)+(lite?'  ·  2D':'  ·  3D  ·  猫模型 '+seconds(webTimings.cat))
}
async function prepareWeb(){
  splash.dataset.started='1';
  if(lite){canvas.dataset.renderer='2d';return}
  canvas.dataset.renderer='loading';
  const label=splash.querySelector('small'),links=splash.querySelector('div');
  const quick=links.querySelector('a:last-child');
  let choose2D,cancelWait;
  const manual=new Promise(resolve=>{choose2D=resolve});
  quick.onclick=e=>{
    e.preventDefault();
    lite=true;
    if(cancelWait)cancelWait();
    choose2D()
  };
  const offer=setTimeout(()=>{
    links.hidden=false;quick.hidden=false;links.firstElementChild.hidden=true
  },1800);
  // A slow connection is not a failure. Only report missing assets once the
  // document and its scripts have finished loading, or an import has failed.
  function waitFor(event,ready,problem){
    if(ready())return Promise.resolve();
    return new Promise((resolve,reject)=>{
      function finish(){
        document.removeEventListener(event,finish);
        window.removeEventListener('load',finish);
        cancelWait=null;
        if(lite||ready())resolve();else reject(Error(problem))
      }
      if(document.readyState==='complete'){finish();return}
      cancelWait=finish;
      document.addEventListener(event,finish);
      window.addEventListener('load',finish)
    })
  }
  let problem='3D 场景加载失败，请重新加载或选择 2D。';
  try{
    label.textContent='正在搭建 3D 砂盆…';
    await waitFor('litter3dready',()=>window.THREE,problem);
    if(lite)return;
    label.textContent='正在加载猫咪模型…';
    canvas.dataset.catModel='loading';
    problem='猫咪模型加载失败，请重新加载或选择 2D。';
    await waitFor('littercatready',()=>window.LitterCat,problem);
    if(lite)return;
    const visitor=await Promise.race([importVisitor(window.THREE,window.LitterCat),manual]);
    if(lite)return;
    webTimings.cat=performance.now();
    canvas.dataset.catModel='Cat2';
    if(game.visiting){
      const kind=game.visitor.kind;
      label.textContent=game.catName(kind)+' 正在赶来…';
      problem='猫咪毛色加载失败，请重新加载或选择 2D。';
      if(kind>1)await waitFor('littercoatsready',()=>!window.LitterCat.pendingCoats,problem);
      if(lite)return;
      await Promise.race([visitor.prepare(kind),manual]);
      if(lite)return
    }
    problem='无法启动 WebGL，请重新加载或选择 2D。';
    studio=makeStudio(visitor);
    if(!studio)throw Error(problem);
    canvas.dataset.renderer='3d'
  }catch(err){
    clearTimeout(offer);
    console.warn('3D startup',err);
    canvas.dataset.renderer='error';
    splash.reportFailure(problem);
    await manual
  }finally{
    clearTimeout(offer);
    links.firstElementChild.hidden=false;
    links.hidden=true;quick.onclick=null;
    hudReady=art.complete&&!!art.naturalWidth;
    if(lite){
      canvas.dataset.renderer='2d';
      delete canvas.dataset.catModel
    }
  }
}
