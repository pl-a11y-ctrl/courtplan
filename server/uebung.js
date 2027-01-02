// node server/uebung.js [port] – the practice server: speaks like the real one (the same addresses and answers), keeps everything in
// memory and sends no mail: the code stands in the console and is always 123456 in the checks. Never for real accounts.
const http=require('http'),crypto=require('crypto'),{Kern}=require('./kern');
function uebung({port=0,code=null,log=()=>{}}={}){
 const K=new Kern(),users=new Map(),codes=new Map(),acc=new Map(),ref=new Map(),X={weg:false,langsam:0,tokenSek:3600,verlieren:0,zaehler:{}};
 const rnd=()=>crypto.randomBytes(24).toString('base64url');
 const sess=u=>{const a=rnd(),r=rnd();acc.set(a,{u:u.id,bis:Date.now()+X.tokenSek*1000});ref.set(r,u.id);return {access_token:a,refresh_token:r,expires_in:X.tokenSek,token_type:'bearer',user:{id:u.id,email:u.email}}};
 const s=http.createServer((q,r)=>{let b='';q.on('data',d=>{b+=d;if(b.length>2e7)q.destroy()});q.on('end',async()=>{
  const H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'*','Content-Type':'application/json'};
  const send=(st,o)=>{r.writeHead(st,H);r.end(o===undefined?'':JSON.stringify(o))};
  if(q.method==='OPTIONS')return send(204);
  const url=new URL(q.url,'http://x'),p=url.pathname;X.zaehler[p]=(X.zaehler[p]||0)+1;
  if(X.weg)return q.socket.destroy();if(X.langsam)await new Promise(f=>setTimeout(f,X.langsam));
  let d={};try{d=b?JSON.parse(b):{}}catch(e){return send(400,{msg:'json'})}
  const a=acc.get(String(q.headers.authorization||'').replace('Bearer ','')),me=a&&a.bis>Date.now()&&[...users.values()].find(u=>u.id===a.u);
  if(p==='/auth/v1/otp'){if(!/^\S+@\S+\.\S+$/.test(d.email||''))return send(422,{error_code:'validation_failed'});const old=codes.get(d.email);if(old&&!code&&Date.now()-old.t<5000)return send(429,{error_code:'over_email_send_rate_limit'});
   const c=code||String(crypto.randomInt(1e6)).padStart(6,'0');codes.set(d.email,{c,t:Date.now(),n:0});log(`Code für ${d.email}: ${c}`);return send(200,{})}
  if(p==='/auth/v1/verify'){const c=codes.get(d.email);if(!c||c.n++>4||Date.now()-c.t>6e5||c.c!==d.token)return send(403,{error_code:'otp_expired'});codes.delete(d.email);
   if(!users.has(d.email))users.set(d.email,{id:crypto.randomUUID(),email:d.email});return send(200,sess(users.get(d.email)))}
  if(p==='/auth/v1/token'){const id=ref.get(d.refresh_token),u=[...users.values()].find(u=>u.id===id);if(!u)return send(400,{error_code:'refresh_token_not_found'});ref.delete(d.refresh_token);return send(200,sess(u))}
  if(!me)return send(401,{message:'JWT expired'});
  if(p==='/auth/v1/logout'){acc.delete(String(q.headers.authorization).replace('Bearer ',''));for(const [t,i] of ref)if(i===me.id&&url.searchParams.get('scope')!=='local')ref.delete(t);return send(204)}
  try{let o;
   if(p==='/rest/v1/rpc/sync_pull')o=K.pull(me.id,d.seit,d.anzahl);
   else if(p==='/rest/v1/rpc/sync_push'){o=K.push(me.id,d.aenderungen);if(X.verlieren>0){X.verlieren--;return q.socket.destroy()}}
   else if(p==='/rest/v1/rpc/konto_stand')o=K.stand(me.id);
   else if(/^\/rest\/v1\/rpc\/austausch_(liste|holen|teilen|meine|weg|melden|ausblenden)$/.test(p))o=K[p.slice(13)](me.id,d.p||{});
   else if(p==='/functions/v1/abo-pruefen'){const m=/^uebung-(monat|jahr|probe)-/.exec(d.token||'');if(!m)return send(404,{fehler:'kein_kauf'});
    const plan=m[1]==='monat'?'monat':'jahr',bis=Date.now()+864e5*(m[1]==='probe'?14:plan==='monat'?30:365),x=K.abo(me.id,plan,'aktiv',bis,m[1]==='probe',d.token);if(x!=='ok')return send(409,{fehler:x});o={ok:true,plan,bis,status:'aktiv'}}
   else if(p==='/functions/v1/konto-loeschen'){if(d.sicher!==true)return send(400,{fehler:'ungueltig'});K.weg(me.id);users.delete(me.email);for(const [t,i] of ref)if(i===me.id)ref.delete(t);o={ok:true}}
   else return send(404,{});
   send(200,o)}catch(e){send(400,{message:e.message})}})});
 return new Promise(ok=>s.listen(port,'127.0.0.1',()=>ok({url:'http://localhost:'+s.address().port,K,X,users,acc,ref,close:()=>{s.close();s.closeAllConnections()}})));
}
module.exports=uebung;
if(require.main===module)uebung({port:+process.argv[2]||8787,log:console.log}).then(s=>console.log('Übungsserver: '+s.url));
