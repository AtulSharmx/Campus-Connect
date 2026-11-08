// Export the same student app for browsers without changing the admin or APK build.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const output=path.join(root,'dist-student');
const cli=path.join(root,'node_modules/expo/bin/cli');
const result=spawnSync(process.execPath,[cli,'export','--platform','web','--output-dir',output],{
 cwd:root,stdio:'inherit',env:{...process.env,EXPO_PUBLIC_WEB_APP:'student',CI:'1'},
});
if(result.status!==0)process.exit(result.status??1);
const iconSource=path.join(root,'assets/images/icon.png');
const png=fs.readFileSync(iconSource);
const width=png.readUInt32BE(16),height=png.readUInt32BE(20);
fs.copyFileSync(iconSource,path.join(output,'app-icon.png'));
fs.copyFileSync(path.join(root,'website/apple-touch-icon.png'),path.join(output,'apple-touch-icon.png'));
const manifest={id:'/',name:'Campus Connect',short_name:'Campus Connect',description:'Your campus, connected. The student web app.',start_url:'/',scope:'/',display:'standalone',orientation:'portrait',background_color:'#F6F7F9',theme_color:'#103858',icons:[{src:'/app-icon.png',sizes:`${width}x${height}`,type:'image/png',purpose:'any'}]};
fs.writeFileSync(path.join(output,'manifest.webmanifest'),JSON.stringify(manifest,null,2)+'\n');
const index=path.join(output,'index.html');
let html=fs.readFileSync(index,'utf8');
html=html.replace(/<title>[\s\S]*?<\/title>/,'<title>Campus Connect | Student app</title>');
html=html.replace('</head>',`<meta name="robots" content="noindex,follow"><meta name="theme-color" content="#103858"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Campus Connect"><meta name="apple-mobile-web-app-status-bar-style" content="default"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><style>html,body,#root{min-height:100%;background:#F6F7F9}html{-webkit-text-size-adjust:100%;text-size-adjust:100%}body{overscroll-behavior-y:none}input,textarea{font-size:16px}#root{min-height:100dvh}</style></head>`);
fs.writeFileSync(index,html);
fs.writeFileSync(path.join(output,'robots.txt'),'User-agent: *\nDisallow: /\n');
console.log('Student web export ready in dist-student. Online app; browser system push is not enabled.');
