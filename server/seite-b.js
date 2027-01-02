const KEY='courtplan.vorschau',K=new Kern();K.frei=true;let D={u:{}};
try{const d=JSON.parse(localStorage.getItem(KEY));if(d){D=d.D;for(const [u,k] of d.k)K.k.set(u,{stand:k.stand,e:new Map(k.e)});for(const [u,a] of d.a)K.a.set(u,a);if(d.x){K.d=d.x.d;K.p=new Map(d.x.p);K.m=d.x.m;K.b=d.x.b}}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({D,k:[...K.k].map(([u,k])=>[u,{stand:k.stand,e:[...k.e]}]),a:[...K.a],x:{d:K.d,p:[...K.p],m:K.m,b:K.b}}))}catch(e){}};
// the preview alone: a few drills of invented coaches, so there is something to look at
if(!K.d.length){const t=(id,x,y)=>({id,t:id[0],n:id[0]==='d'?'X':id.slice(1),x,y}),l=(id,k,from,pts,o={})=>({id,k,c:'o',from,pts,order:1,...o}),b=(x,y,h)=>({id:'b',t:'b',n:'',x:x+3.6,y:y-3.6,holder:h});
 [['Ada (Vorschau)','Wurf aus zwei Ecken','drill','Wurf','U14',38,[{tokens:[t('o1',75,92),t('o2',12,20),t('o3',138,20),b(75,92,'o1')],lines:[l('a','pass','o1',[[75,92],[14,24]],{to:'o2'}),l('b','move','o3',[[138,20],[126,54]])]},{tokens:[t('o1',75,92),t('o2',12,20),t('o3',126,54),b(12,20,'o2')],lines:[l('c','shot','o2',[[12,20],[75,16]])]}]],
  ['Ben (Vorschau)','Hand-off und Rollen','play','Angriff Mann-Mann','U16',61,[{tokens:[t('o1',40,82),t('o5',92,66),t('d1',46,74),b(92,66,'o5')],lines:[l('a','move','o1',[[40,82],[70,80],[96,70]]),l('b','move','o5',[[92,66],[84,40],[78,24]],{order:2})]}]],
  ['Mira (Vorschau)','Passen im Dreieck','drill','Passen','U10',7,[{tokens:[t('o1',75,88),t('o2',34,48),t('o3',116,48),b(75,88,'o1')],lines:[l('a','pass','o1',[[75,88],[38,50]],{to:'o2'}),l('b','move','o1',[[75,88],[98,70],[112,54]],{order:2})]}]]]
 .forEach(([n,title,kind,cat,level,g,frames],i)=>{const u='vorschau-'+i,daten={kind,title,cat,level,players:'8',minutes:12,desc:'Ein Beispiel für die Vorschau.',points:['Füße stehen vor dem Fangen','Hände zeigen das Ziel'],diagram:{court:'half',frames}};K.prof(u).name=n;K.d.push({id:'v'+i,u,quelle:'v',stand:'offen',geholt:g,am:Date.now()-i*864e5,daten,suche:suchText([title,cat,n].join(' '))})})}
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
  {const x=/\/(austausch_(liste|holen|teilen|meine|weg|melden|ausblenden))$/.exec(p);if(x)return r(200,K[x[1]](u,b.p||{}))}
  if(p.endsWith('/abo-pruefen')){const k=/^uebung-(monat|jahr|probe)/.exec(b.token),pl=k[1]==='monat'?'monat':'jahr';K.abo(u,pl,'aktiv',Date.now()+864e5*(k[1]==='probe'?14:pl==='monat'?30:365),k[1]==='probe',b.token);return r(200,{ok:true})}
  if(p.endsWith('/konto-loeschen')){K.weg(u);delete D.u[m];return r(200,{ok:true})}
  return r(404,{})};
 return new Promise(ok=>setTimeout(()=>{const x=go();save();ok(JSON.parse(JSON.stringify(x)))},350));
}})())(path,body,token)}
