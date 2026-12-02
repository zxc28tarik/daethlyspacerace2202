'use strict';
// Serve canonical sources on localhost; never overwrite generated distribution files.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { assembleSource } = require('./assemble-source.cjs');
const root = path.resolve(__dirname, '..');
const assets = path.join(root, 'assets');
const port = Number(process.env.PORT || 8080);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT');
const mime = { '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg',
  '.webp':'image/webp', '.svg':'image/svg+xml', '.glb':'model/gltf-binary',
  '.gltf':'model/gltf+json', '.json':'application/json', '.mp3':'audio/mpeg',
  '.ogg':'audio/ogg', '.wav':'audio/wav', '.woff2':'font/woff2' };
function reply(req,res,status,type,body) {
  res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff'});
  res.end(req.method==='HEAD'?undefined:body);
}
const server=http.createServer((req,res)=>{
  if(req.method!=='GET'&&req.method!=='HEAD')
    return reply(req,res,405,'text/plain; charset=utf-8','Method not allowed');
  try {
    const url=new URL(req.url,'http://127.0.0.1');
    const pathname=decodeURIComponent(url.pathname);
    if(pathname==='/'||pathname==='/index.html')
      return reply(req,res,200,'text/html; charset=utf-8',assembleSource());
    if(!pathname.startsWith('/assets/'))
      return reply(req,res,404,'text/plain; charset=utf-8','Not found');
    const file=path.resolve(root,'.'+pathname);
    if(!file.startsWith(assets+path.sep)||file.startsWith(path.join(assets,'embedded')+path.sep))
      return reply(req,res,404,'text/plain; charset=utf-8','Not found');
    if(!fs.existsSync(file)||!fs.statSync(file).isFile())
      return reply(req,res,404,'text/plain; charset=utf-8','Not found');
    const real=fs.realpathSync(file);
    if(!real.startsWith(fs.realpathSync(assets)+path.sep))
      return reply(req,res,404,'text/plain; charset=utf-8','Not found');
    return reply(req,res,200,mime[path.extname(file).toLowerCase()]||'application/octet-stream',fs.readFileSync(file));
  } catch(error) {
    console.error(error);
    return reply(req,res,500,'text/plain; charset=utf-8','Source assembly or asset read failed');
  }
});
server.listen(port,'127.0.0.1',()=>console.log('STARBLADE: http://127.0.0.1:'+port));
