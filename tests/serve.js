// Serves the built files on http://localhost at a free port, for the checks that reload the page: in headless Chromium a
// file:// page can come back from a reload with older localStorage, a page on http://localhost does not.
// Use: const srv=await serve(); … srv.url+'index.html' (Claude build) or srv.url+'dist/index.html' (the app) … srv.close().
// serve(dir) serves another folder. Only this computer can reach the server.
// There is no sw.js here (404), so the app runs without its service worker, as it does on file://: every load comes from
// the files on disk, and no cache or update message gets into a check. The service worker has its own checks
// (tests/app-pwa-test.js, tests/csp-test.js) with their own servers.
const http=require('http'),fs=require('fs'),path=require('path');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.webmanifest':'application/manifest+json',
 '.png':'image/png','.webp':'image/webp','.css':'text/css','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
module.exports=(dir=path.join(__dirname,'..'))=>new Promise((res,rej)=>{
 const root=path.resolve(dir);
 const s=http.createServer((q,r)=>{
  let f;try{f=path.join(root,decodeURIComponent(q.url.split('?')[0]))}catch(e){f=''}
  if(!f.startsWith(root+path.sep)||path.basename(f)==='sw.js'||!fs.existsSync(f)||!fs.statSync(f).isFile()){r.writeHead(404);r.end();return}
  r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(r)});
 s.on('error',rej);
 s.listen(0,'127.0.0.1',()=>res({url:`http://localhost:${s.address().port}/`,close:()=>{s.close();s.closeAllConnections()}}));
});
