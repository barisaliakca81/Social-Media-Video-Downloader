import './build.mjs';
import {createServer} from 'node:http';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
const {default:app}=await import('./dist/server/index.js');
const port=Number(process.env.PORT||4173);
createServer(async(req,res)=>{
  const abort=new AbortController();
  res.on('close',()=>{if(!res.writableFinished)abort.abort();});
  try {
    const request=new Request(new URL(req.url,'http://localhost:'+port),{method:req.method,headers:req.headers,signal:abort.signal});
    const result=await app.fetch(request);
    res.writeHead(result.status,Object.fromEntries(result.headers));
    if(result.body)await pipeline(Readable.fromWeb(result.body),res);else res.end();
  }catch{if(!res.headersSent)res.writeHead(500);res.end();}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port));

