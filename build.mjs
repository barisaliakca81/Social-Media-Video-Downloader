import {readFile,writeFile,mkdir} from 'node:fs/promises';
const routes={'/':['index.html','text/html; charset=utf-8'],'/style.css':['style.css','text/css; charset=utf-8'],'/app.js':['app.js','text/javascript; charset=utf-8'],'/scene.js':['scene.js','text/javascript; charset=utf-8'],'/icon.svg':['icon.svg','image/svg+xml']};
const assets={};
routes['/media.js']=['media.js','text/javascript; charset=utf-8'];
routes['/platforms.js']=['platforms.js','text/javascript; charset=utf-8'];
for(const [route,[file,type]] of Object.entries(routes)){
  assets[route]=[type,await readFile(new URL('./src/'+file,import.meta.url),'utf8')];
}
const base=new URL('./dist/',import.meta.url);
await mkdir(new URL('server/',base),{recursive:true});
const worker=await readFile(new URL('./src/service.mjs',import.meta.url),'utf8');
await writeFile(new URL('server/index.js',base),'const assets = '+JSON.stringify(assets)+';\n'+assets['/media.js'][1]+'\n'+worker);

