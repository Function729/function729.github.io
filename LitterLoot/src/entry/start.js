(function(){
  var box=document.getElementById('wait'), label=box.querySelector('small');
  var timer=setTimeout(function(){show(box.dataset.started?'正在等待 3D 资源，可以继续等或选择 2D。':'加载较慢，可以继续等待或重新加载。')},8000);
  function show(message){
    if(box.style.display==='none')return;
    clearTimeout(timer);
    label.textContent=message;
    box.querySelector('div').hidden=false;
    box.querySelector('a:first-child').hidden=false;
    box.querySelector('a:last-child').hidden=!box.dataset.started;
  }
  window.addEventListener('error',function(e){
    if(e.target && e.target.id==='core')show('游戏脚本下载失败，请检查网络后重试。');
    else if(e.message && !box.dataset.started)show('浏览器未能运行游戏，请更新浏览器后重试。');
  },true);
  box.reportFailure=show;
})();
