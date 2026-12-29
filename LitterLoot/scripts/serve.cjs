const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const types={'/index.html':'text/html','/game.js':'text/javascript','/start.js':'text/javascript','/scene.js':'text/javascript','/cat-model.js':'text/javascript','/game.css':'text/css'};
const port=Number(process.env.PORT)||5173;
http.createServer((req,res)=>{
  const name=req.url==='/'?'/index.html':req.url.split('?')[0];
  if(!Object.prototype.hasOwnProperty.call(types,name)){res.writeHead(404);res.end();return}
  fs.readFile(path.join(__dirname,'../dist/web',name),(err,data)=>{
    if(err){res.writeHead(404);res.end();return}
    res.writeHead(200,{'Content-Type':types[name]+'; charset=utf-8','Cache-Control':'no-store'});res.end(data)
  })
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port));
