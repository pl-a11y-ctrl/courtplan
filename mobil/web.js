// puts the built app (../dist, from sh build.sh) into www/ for Capacitor: everything except the service worker, because in
// the store app all files are already on the device and new versions come from the store
const fs=require('fs'),path=require('path'),A=path.join(__dirname,'..','dist'),B=path.join(__dirname,'www');
if(!fs.existsSync(path.join(A,'index.html'))){console.error('dist/ fehlt: zuerst sh build.sh');process.exit(1)}
fs.rmSync(B,{recursive:true,force:true});
fs.cpSync(A,B,{recursive:true,filter:f=>path.basename(f)!=='sw.js'});
// shown instead of the app where the web view is too old for its colours (light-dark(), version 123)
fs.copyFileSync(path.join(__dirname,'veraltet.html'),path.join(B,'veraltet.html'));
console.log('www/ steht');
