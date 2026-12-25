// writes the posed vertices of every exercise at several moments: node check.js <render.html> <look> <out.json>
const {chromium}=require('playwright');const fs=require('fs');const http=require('http');const path=require('path');
(async()=>{const root='/tmp/body';const srv=http.createServer((q,r)=>{const f=path.join(root,q.url.split('?')[0]);fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',{'.html':'text/html','.js':'text/javascript','.json':'application/json'}[path.extname(f)]||'application/octet-stream');r.end(d)})}).listen(0);
const [page,look,out]=process.argv.slice(2);
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`http://127.0.0.1:${srv.address().port}/v3/${page}?${look}`);await p.waitForFunction('window.ready',null,{timeout:120000});
const res={};for(const n of ['squat','latpulldown'])for(const t of Array.from({length:15},(_,i)=>(1-Math.cos(Math.PI*i/14))/2))res[n+':'+t]=await p.evaluate(([n,t])=>posed(n,t),[n,t]);
fs.writeFileSync(out,JSON.stringify(res));await b.close();srv.close()})();
