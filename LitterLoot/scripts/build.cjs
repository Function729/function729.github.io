const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
process.chdir(path.join(__dirname,'..'));
const from=name=>fs.readFileSync('src/'+name,'utf8').trim();
const css=from('entry/game.css'),version=require('../package.json').version;
const targets=process.argv[2]?[process.argv[2]]:['web','xhs'];
for(const target of targets){
  if(!['web','xhs'].includes(target))throw Error('Expected web or xhs');
  const folder='dist/'+target+'/',web=target==='web';
  fs.mkdirSync(folder,{recursive:true});
  const scene=web?['scene/geometry','scene/cat','scene/studio','scene/litter','scene/visitor','scene/pour','scene/stage','view/honey','view/win','entry/web-boot','entry/cat-name']:[];
  const body=['core/game','core/storage','core/motion',...(web?['core/web-motion','core/web-match','view/web-controls']:[]),'platform/'+target,'platform/feedback','view/paint','view/room','view/action','view/hud','view/sheet',...scene,'entry/app','entry/input']
    .map(name=>from(name+'.js')).join('\n;\n').replace(/\?(\.\d)/g,'? $1');
  const webNames=web?'const catTypes='+JSON.stringify(require('./cat-pack.cjs').catTypes)+';\n':'';
  const appVersion=web?'网页 v'+version:'v'+require('../package.json').miniToolVersion;
  const js="(function(){\n'use strict';\nconst appVersion="+JSON.stringify(appVersion)+";\n"+webNames+body+'\n})();\n';
  new vm.Script(js);
  let html=from('entry/index.html');
  if(web){
    // Keep the playable core ahead of both large assets in the HTML stream.
    const vendor='/*!\n'+from('vendor/THREE-LICENSE.txt')+'\n*/\n'+from('vendor/three-0.160.1.min.js').replace(/^console\.warn[^\n]*\n/,'void ')+'\n;';
    const ready="\ndocument.dispatchEvent(new Event('litter3dready'));";
    const {parts,payload}=require('./cat-pack.cjs').catBundle(),cat=parts.join('');
    new vm.Script(vendor);new vm.Script(cat);
    if(/<\/script/i.test(js+vendor+cat))throw Error('Unsafe inline script terminator');
    const ui=fs.readFileSync('src/view/hud.jpg').toString('base64');
    const splash=from('entry/start.js');
    const loadArt="document.getElementById('hudArt').src='data:image/jpeg;base64,"+ui+"';";
    html=from('entry/web.html').replaceAll('__VERSION__',version);
    fs.writeFileSync(folder+'start.js',splash);
    fs.writeFileSync(folder+'scene.js',loadArt+'\n'+vendor+ready);
    fs.writeFileSync(folder+'cat-model.js',cat);
    const portable=html.replace('<link rel="stylesheet" href="./game.css">',()=>'<style>'+css+'</style>')
      .replace('<script src="./start.js"></script>',()=>'<script>\n  '+splash.split('\n').join('\n  ')+'\n  </script>')
      .replace('<script id="core" src="./game.js?v='+version+'"></script>',()=>'<script id="core">'+js+'</script>')
      .replace('<script src="./scene.js?v='+version+'"></script>',()=>'<script>'+loadArt+'</script>\n  <script>'+vendor+ready+'</script>')
      .replace('<script async src="./cat-model.js?v='+version+'"></script>',()=>'<script>'+parts.join('</script>\n  <script>')+'</script>');
    if(![js,vendor,loadArt,...parts].every(item=>portable.includes(item)))throw Error('Incomplete standalone game');
    require('./build-preview.cjs')(vendor,payload);
    fs.writeFileSync('dist/LitterLoot.html',portable);
    fs.writeFileSync('index.html',portable);
    console.log('Standalone',Buffer.byteLength(portable),'bytes');
  }
  fs.writeFileSync(folder+'index.html',html);
  fs.writeFileSync(folder+'game.css',css);
  fs.writeFileSync(folder+'game.js',js);
  console.log(target,Buffer.byteLength(js),'JS bytes');
}
