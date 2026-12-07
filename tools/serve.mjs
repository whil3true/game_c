import http from 'node:http';
import path from 'node:path';
import {readFile,stat} from 'node:fs/promises';
const root=path.resolve(process.argv[2]||'dist'),port=Number(process.argv[3]||3000);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.md':'text/plain','.txt':'text/plain'};
http.createServer(async(req,res)=>{
 try{const url=new URL(req.url,'http://local'),full=path.resolve(root,'.'+decodeURIComponent(url.pathname));
   if(full!==root&&!full.startsWith(root+path.sep))throw Error();
   const file=(await stat(full)).isDirectory()?path.join(full,'index.html'):full;
   res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(await readFile(file));
 }catch{res.writeHead(404);res.end('File not found');}
}).listen(port,'0.0.0.0',()=>console.log('Serving '+root+' on '+port+' at /game_c/'));

