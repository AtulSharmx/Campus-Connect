// Preview only the generated student web app; SPA routes fall back to its index.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../dist-student/',import.meta.url));
if(!fs.existsSync(path.join(root,'index.html')))throw new Error('Run npm run build:student-web first.');
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.otf':'font/otf','.ttf':'font/ttf','.woff2':'font/woff2','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.txt':'text/plain'};
const port=5502;
http.createServer((req,res)=>{
 let pathname;try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{res.writeHead(400).end();return;}
 let target=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!target.startsWith(root)){res.writeHead(403).end();return;}
 if(!fs.existsSync(target)||!fs.statSync(target).isFile()){
  if(path.extname(pathname)){res.writeHead(404).end('Not found');return;}
  target=path.join(root,'index.html');
 }
 res.writeHead(200,{'Content-Type':types[path.extname(target)]??'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
 fs.createReadStream(target).on('error',()=>res.destroy()).pipe(res);
}).listen(port,'0.0.0.0',()=>{
 console.log(`Student web preview: http://localhost:${port}`);
 for(const [name,ips] of Object.entries(os.networkInterfaces()))for(const ip of ips??[])if(ip.family==='IPv4'&&!ip.internal&&/wi-fi/i.test(name))console.log(`Phone preview: http://${ip.address}:${port}`);
});
