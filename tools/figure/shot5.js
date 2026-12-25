// usage: node shot.js jobs.json  -> [name, expression]
const {chromium}=require('playwright');const fs=require('fs');const http=require('http');const path=require('path');
(async()=>{const root='/tmp/body';const srv=http.createServer((q,r)=>{const f=path.join(root,q.url.split('?')[0]);fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',{'.html':'text/html','.js':'text/javascript','.json':'application/json'}[path.extname(f)]||'application/octet-stream');r.end(d)})}).listen(0);
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`http://127.0.0.1:${srv.address().port}/v3/render5.html?${process.argv[3]}`);await p.waitForFunction('window.ready',null,{timeout:120000});
fs.mkdirSync('f',{recursive:true});
for(const [n,x] of JSON.parse(fs.readFileSync(process.argv[2]))){const u=await p.evaluate(x);fs.writeFileSync('f/'+n+'.png',Buffer.from(u.split(',')[1],'base64'))}
await b.close();srv.close()})();
