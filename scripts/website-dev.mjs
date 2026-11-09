// Local preview for the public website only. No app/admin files are served.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../website/',import.meta.url));
const clients=new Set();
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.apk':'application/vnd.android.package-archive','.svg':'image/svg+xml','.otf':'font/otf','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8','.xml':'application/xml'};
const reload=`<script>new EventSource('/__preview_events').onmessage=()=>location.reload();</script>`;
const server=http.createServer((req,res)=>{
  if(req.url==='/__preview_events'){
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache','Connection':'keep-alive'});
    res.write(': connected\n\n');clients.add(res);req.on('close',()=>clients.delete(res));return;
  }
  let relative;
  try{relative=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{res.writeHead(400).end();return;}
  const target=path.resolve(root,'.'+(relative.endsWith('/')?relative+'index.html':relative));
  if(!target.startsWith(root)){res.writeHead(404).end('Not found');return;}
  // Same as the host: /download serves /download/index.html after a redirect to the slash.
  if(fs.existsSync(target)&&fs.statSync(target).isDirectory()){res.writeHead(301,{Location:relative+'/'}).end();return;}
  if(!fs.existsSync(target)){res.writeHead(404,{'Content-Type':types['.html']}).end(fs.readFileSync(path.join(root,'404.html')));return;}
  const ext=path.extname(target);
  if(ext==='.apk'){
    res.writeHead(200,{'Content-Type':types[ext],'Content-Length':fs.statSync(target).size,'Content-Disposition':'attachment; filename="campus-connect.apk"','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    fs.createReadStream(target).on('error',()=>res.destroy()).pipe(res);return;
  }
  let body=fs.readFileSync(target);
  if(ext==='.html')body=Buffer.from(body.toString().replace('</body>',reload+'</body>'));
  res.writeHead(200,{'Content-Type':types[ext]??'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(body);
});
let port=Number(process.env.PORT??5500);
if(!Number.isInteger(port)||port<1||port>65535)throw new Error('PORT must be an integer from 1 to 65535.');
const lastPort=Math.min(port+10,65535);
const host=process.env.HOST??'127.0.0.1';
server.on('error',e=>{if(e.code==='EADDRINUSE'&&port<lastPort)server.listen(++port,host);else throw e;});
server.on('listening',()=>console.log(`Campus Connect website preview: http://localhost:${port}\nChanges reload automatically. Ctrl+C stops the preview.`));
server.listen(port,host);
let timer;fs.watch(root,{recursive:true},()=>{clearTimeout(timer);timer=setTimeout(()=>{for(const client of clients)client.write('data: reload\n\n');},160);});
const heartbeat=setInterval(()=>{for(const client of clients)client.write(': keep-alive\n\n');},15000);heartbeat.unref();
