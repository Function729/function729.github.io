// The equipment panel stays open and continues to pause game input while typing.
const catEditor=document.getElementById('catEditor');
const nickname=document.getElementById('nickname');
let namingKind=0;
function checkName(){
  const value=cleanCatName(nickname.value),length=nameLength(value);
  const invalid=!length||length>nameLimit&&value!==catTypes[namingKind];
  const count=document.getElementById('nameCount');
  count.textContent=length+' / '+nameLimit;
  count.style.color=invalid?'#c03925':'#866146';
  catEditor.querySelector('button[type=submit]').disabled=invalid;
  return !invalid
}
function editCatName(i){
  if(game.relax)return toast('回到日常砂盆就能改名啦');
  namingKind=i;
  resetInput();
  nickname.value=game.catName(i);
  document.getElementById('originalName').textContent='恢复默认名「'+catTypes[i]+'」';
  document.getElementById('nameNote').textContent=trial?'试验盆里的改名不会保存':notes.state!=='ok'?'临时存档，名字可能无法保留':'';
  catEditor.hidden=false;
  checkName();nickname.focus();nickname.select()
}
function closeName(){
  nickname.blur();catEditor.hidden=true;resetInput();repaint()
}
nickname.addEventListener('input',checkName);
document.getElementById('originalName').onclick=()=>{
  nickname.value=catTypes[namingKind];checkName()
};
document.getElementById('cancelName').onclick=closeName;
catEditor.addEventListener('click',e=>{if(e.target===catEditor)closeName()});
catEditor.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(e.isComposing)return;
  if(e.key==='Escape'){e.preventDefault();closeName()}
});
catEditor.querySelector('form').onsubmit=e=>{
  e.preventDefault();
  if(!checkName()||!game.renameCat(namingKind,nickname.value))return;
  closeName();toast('以后就叫'+game.catName(namingKind)+'啦')
}
