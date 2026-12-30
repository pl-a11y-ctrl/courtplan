// Serves the repo at http://localhost on a free port, for the checks that reload the page: in headless Chromium a file://
// page can come back from a reload with an older localStorage, a page over http does not.
// On http://localhost the app would also start its service worker (never on file://) and answer reloads from its cache. The
// browser contexts opened after this call therefore block service workers, so a check measures the files of the build and
// nothing else; tests/app-pwa-test.js and tests/csp-test.js check the service worker itself.
// Use: const url=await serveRepo(br); then url+'index.html' is the Claude build and url+'dist/index.html' the app.
// The server ends with the check.
const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.webmanifest':'application/manifest+json',
 '.png':'image/png','.css':'text/css','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
module.exports=br=>{
 const make=br.newContext.bind(br);
 br.newContext=o=>make({serviceWorkers:'block',...(o||{})});
 return new Promise((res,rej)=>{
  const s=http.createServer((q,r)=>{
   const f=path.join(ROOT,path.normalize(decodeURIComponent(q.url.split('?')[0])));
   if(!f.startsWith(ROOT+path.sep)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}
   r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(r)});
  s.on('error',rej);s.listen(0,'localhost',()=>{s.unref();res(`http://localhost:${s.address().port}/`)})});
};
