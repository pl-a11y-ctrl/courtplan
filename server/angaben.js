// node server/angaben.js <file> [url] – reads the server's address and public key for the build, as one line of JavaScript.
// Refuses anything that is not meant to be public: the secret key of Supabase would open every account.
const fs=require('fs');const die=m=>{console.error('server/angaben.js: '+m);process.exit(1)};
let d;try{d=JSON.parse(fs.readFileSync(process.argv[2],'utf8'))}catch(e){die('Die Datei lässt sich nicht lesen: '+process.argv[2])}
const u=String(d.url||''),k=String(d.key||'');
if(!/^https:\/\/[a-z0-9.-]+$/.test(u)&&!/^http:\/\/localhost:\d+$/.test(u))die('url muss so aussehen: https://abc.supabase.co');
if(!/^[\w.-]{6,}$/.test(k))die('key fehlt (der öffentliche Schlüssel, „anon“ oder „publishable“)');
let role='';try{role=JSON.parse(Buffer.from(k.split('.')[1],'base64url')).role}catch(e){}
if(/^sb_secret_/.test(k)||role==='service_role')die('Das ist der geheime Schlüssel. Er darf nie in die App. Nimm den öffentlichen („anon“ oder „publishable“).');
const local=/localhost/.test(u);
if(d.intern)console.log(process.argv[3]==='url'?'':JSON.stringify({url:u,key:k,uebung:true,intern:true}));
else console.log(process.argv[3]==='url'?u:JSON.stringify({url:u,key:k,...(local?{uebung:true}:{})}));
