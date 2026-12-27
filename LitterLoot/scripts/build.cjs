const fs=require('node:fs'),path=require('node:path');
process.chdir(path.join(__dirname,'..'));
const from=name=>fs.readFileSync('src/'+name,'utf8').trim();
const css=from('entry/game.css'),html=from('entry/index.html');
for(const target of ['web','xhs']){
  const folder='dist/'+target+'/';
  fs.mkdirSync(folder,{recursive:true});
  // No transpiler or runtime dependencies. Prefixes prevent ASI between modules.
  const body=['core/game','core/storage','core/motion','platform/'+target,'view/paint','view/room','view/action','view/hud','view/sheet','entry/app','entry/input']
    .map(name=>from(name+'.js')).join('\n;\n').replace(/\?(\.\d)/g,'? $1');
  const js="(function(){\n'use strict';\n"+body+'\n})();\n';
  new (require('node:vm').Script)(js);
  fs.writeFileSync(folder+'index.html',html);
  fs.writeFileSync(folder+'game.css',css);
  fs.writeFileSync(folder+'game.js',js);
  if(target==='web'){
    const portable=html.replace('<link rel="stylesheet" href="./game.css">',()=>'<style>'+css+'</style>')
      .replace('<script src="./game.js"></script>',()=>'<script>'+js+'</script>');
    fs.writeFileSync('dist/LitterLoot.html',portable);
    fs.writeFileSync('index.html',html.replaceAll('./game.','./dist/web/game.'));
  }
  console.log(target,Buffer.byteLength(js),'JS bytes');
}

