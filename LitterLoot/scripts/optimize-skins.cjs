// Optional offline compression step. A build with no matching cached WebP
// falls back to the original PNG. Never modify the artist's files.
const fs=require('node:fs'),path=require('node:path');
const sharp=require('sharp');
const {cachePath}=require('./cat-pack.cjs');
const dir=path.join(__dirname,'../Model/Skins');
async function optimize(){
  for(const name of require('../Model/Skins/cats.json').slice(1)){
    const filename=path.join(dir,name);
    if(!fs.existsSync(filename))continue;
    const source=fs.readFileSync(filename),out=cachePath(source);
    fs.mkdirSync(path.dirname(out),{recursive:true});
    if(fs.existsSync(out))continue;
    const result=await sharp(source).webp({quality:90,effort:5}).toFile(out);
    console.log(name,result.width,result.height,result.size);
  }
}
optimize().catch(err=>{console.error(err.message);process.exitCode=1});
