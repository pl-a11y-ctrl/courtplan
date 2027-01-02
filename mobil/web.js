// puts the built app into www/ for Capacitor: everything except the service worker, because in the store app all files are
// already on the device and new versions come from the store. Which one: dist/ (without an account, from sh build.sh), or
// node web.js ../dist-konto (with an account) or ../dist-vorschau (to try out, the server is part of the page).
// node web.js --pruefen: may what lies in www/ go to Google Play? Only with an account and a real server
const fs=require('fs'),path=require('path'),B=path.join(__dirname,'www'),arg=process.argv[2]||process.env.COURTPLAN_WEB||'../dist';
if(arg==='--pruefen'){
 const f=path.join(B,'index.html'),m=fs.existsSync(f)&&/\bKONTO=(null|\{[^}]*\})/.exec(fs.readFileSync(f,'utf8')),k=m&&m[1]!=='null'&&JSON.parse(m[1]);
 if(!k||k.uebung||k.intern||!/^https:/.test(k.url)){console.error('Nicht für Google Play: In der App steckt '+(k?'nur der Übungsserver.':'noch kein Konto.')+' Zuerst mit server/echt.json bauen (server/README.md).');process.exit(1)}
 console.log('Konto ist eingebaut');process.exit(0);
}
const A=path.resolve(__dirname,arg);
if(!fs.existsSync(path.join(A,'index.html'))){console.error(path.basename(A)+'/ fehlt: zuerst sh build.sh');process.exit(1)}
fs.rmSync(B,{recursive:true,force:true});
fs.cpSync(A,B,{recursive:true,filter:f=>path.basename(f)!=='sw.js'});
// shown instead of the app where the web view is too old for its colours (light-dark(), version 123)
fs.copyFileSync(path.join(__dirname,'veraltet.html'),path.join(B,'veraltet.html'));
console.log('www/ steht ('+path.basename(A)+')');
