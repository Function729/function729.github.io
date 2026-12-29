// The local preview shares the exact rig, PNGs and GLTFLoader used on the web.
// Only this tool needs OrbitControls. Keep it out of the game ZIP.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,'src',name),'utf8').trim();
module.exports=function buildPreview(three,payload){
  const orbit=read('vendor/three-orbit-0.160.1.min.js');
  const code=three+'\n'+payload+'\n(function(T,pack,OrbitControls){\n"use strict";\n'+
    read('preview/player.js')+'\n})(window.THREE,window.LitterCat,('+orbit+')(window.THREE));';
  new vm.Script(code);
  if(/<\/script/i.test(code))throw Error('Invalid preview script');
  const html=read('preview/index.html')
    .replace('__STYLE__',()=>read('preview/theme.css'))
    .replace('__CODE__',()=>code);
  const folder=path.join(root,'release-assets','Cat-Review-20261228');
  fs.mkdirSync(folder,{recursive:true});
  fs.writeFileSync(path.join(folder,'Cat-Preview.html'),html);
  console.log('Cat-Preview.html',Buffer.byteLength(html),'bytes');
};
