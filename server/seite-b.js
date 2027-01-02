const KEY='courtplan.vorschau',K=new Kern();let D={u:{}};
try{const d=JSON.parse(localStorage.getItem(KEY));if(d){D=d.D;for(const [u,k] of d.k)K.k.set(u,{stand:k.stand,e:new Map(k.e)});for(const [u,a] of d.a)K.a.set(u,a)}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({D,k:[...K.k].map(([u,k])=>[u,{stand:k.stand,e:[...k.e]}]),a:[...K.a]}))}catch(e){}};
const id=()=>crypto.randomUUID?crypto.randomUUID():String(Math.random()).slice(2);
return (path,b,token)=>{
 const r=(st,d)=>({ok:st<300,st,d}),p=path.split('?')[0],who=t=>Object.keys(D.u).find(m=>D.u[m]===String(t||'').slice(2)),sess=m=>r(200,{access_token:'a.'+D.u[m],refresh_token:'r.'+D.u[m],expires_in:3600,user:{id:D.u[m],email:m}});
 const go=()=>{
  if(p.endsWith('/otp'))return r(200,{});
  if(p.endsWith('/verify')){if(b.token!=='123456')return r(403,{});if(!D.u[b.email])D.u[b.email]=id();return sess(b.email)}
  if(p.endsWith('/token')){const m=who(b.refresh_token);return m?sess(m):r(400,{})}
  const m=who(token),u=m&&D.u[m];if(!u)return r(401,{});
  if(p.endsWith('/logout'))return r(204,null);
  if(p.endsWith('/sync_pull'))return r(200,K.pull(u,b.seit,b.anzahl));if(p.endsWith('/sync_push'))return r(200,K.push(u,b.aenderungen));if(p.endsWith('/konto_stand'))return r(200,K.stand(u));
  if(p.endsWith('/abo-pruefen')){const k=/^uebung-(monat|jahr|probe)/.exec(b.token),pl=k[1]==='monat'?'monat':'jahr';K.abo(u,pl,'aktiv',Date.now()+864e5*(k[1]==='probe'?14:pl==='monat'?30:365),k[1]==='probe',b.token);return r(200,{ok:true})}
  if(p.endsWith('/konto-loeschen')){K.weg(u);delete D.u[m];return r(200,{ok:true})}
  return r(404,{})};
 return new Promise(ok=>setTimeout(()=>{const x=go();save();ok(JSON.parse(JSON.stringify(x)))},350));
}})())(path,body,token)}
