// The GitHub Pages entry runs this script as soon as the first part arrives.
// The UI sheet and Three follow it. Never gate input on a full download or decode.
const splash=document.getElementById('wait');
const lite=/(?:^|[?&])lite=1(?:&|$)/.test(location.search);
let studioAttempted=false,hudReady=false;
async function prepareWeb(){
  splash.dataset.started='1';
  splash.querySelector('small').textContent='正在准备砂盆…';
  canvas.dataset.renderer='2d';
  // Briefly allow a fast connection to go straight to 3D. On a slow one the
  // fallback is already playable while the remaining bytes are still in flight.
  if(!lite&&!window.THREE&&document.readyState==='loading'){
    try{await timed(()=>new Promise(done=>document.addEventListener('litter3dready',done,{once:true})),1100)}catch(_){}
  }
  enableAssets()
}
function enableAssets(){
  if(art.complete&&art.naturalWidth)hudReady=true;
  if(studioAttempted||lite||!window.THREE)return;
  studioAttempted=true;
  startStudio()
}
function upgradeWhenIdle(){
  if(hudReady&&(studioAttempted||lite))return;
  if(panel||stroke||swap||game.mode!=='aim'||motion.arm)return;
  enableAssets()
}
