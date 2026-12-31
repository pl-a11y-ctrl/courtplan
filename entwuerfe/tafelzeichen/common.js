// shared by the drafts
const SV_wave=(d,L,h,amp,lam,tail)=>{const w=walker(d),z=L-Math.max(h+tail,Math.min(h+tail,L/3));if(z<2)return P(d);const n=Math.max(1,Math.round(z/lam)),N=n*12,pts=[];
 for(let i=0;i<=N;i++){const s=z*i/N,[x,y,ux,uy]=w.at(s),e=Math.min(1,s/1.2,(z-s)/1.2),o=Math.sin(i/N*n*2*Math.PI)*amp*Math.max(0,e);pts.push([x-uy*o,y+ux*o])}
 return pts.concat(sub(d,z,L))};
const SV_arc=(r,a)=>{const x=r*Math.sin(a*Math.PI/180),y=-r*Math.cos(a*Math.PI/180);return `M${F2(-x)} ${F2(y)}A${r} ${r} 0 0 1 ${F2(x)} ${F2(y)}`};
// a crescent of light: outer circle ro, tips at +-a degrees, thickness t in the middle
const SV_cres=(ro,a,t)=>{const q=a*Math.PI/180,x=ro*Math.sin(q),y=-ro*Math.cos(q),s=ro-t+y,ri=(x*x+s*s)/(2*s);return `M${F2(-x)} ${F2(y)}A${ro} ${ro} 0 ${a>90?1:0} 1 ${F2(x)} ${F2(y)}A${F2(ri)} ${F2(ri)} 0 ${s>ri?1:0} 0 ${F2(-x)} ${F2(y)}Z`};
const SV_tk=(t,ty,sel)=>`class="tk ${ty}${sel?' on':''}" data-tk="${esc(t.id)}" transform="translate(${R(t.x)} ${R(t.y)})"`;
const SV_ty=t=>typeof t.t==='string'&&t.t.length===1&&'odbkc'.includes(t.t)?t.t:'o';
const SV_txt=(lab,fs)=>`<text y="${F2(fs*SV_BASE)}" font-size="${fs}">${esc(lab)}</text>`;
const SV_line=(l,g,sel,alpha,body)=>`<g class="ln k-${LKN[l.k]?l.k:'move'}" data-ln="${esc(l.id)}" style="color:${lineColor(l,g.ft)}${alpha!=null&&alpha<1?`;opacity:${alpha.toFixed(2)}`:''}">${sel?`<path d="${P(g.d)}" class="halo"/>`:''}${body}<path d="${P(g.d)}" class="hit"/></g>`;
const SV_dbl=(d,w,end,o)=>{const s=d[0],e=w.at(end),ux=e[2],uy=e[3];return [1,-1].map(k=>`M${R(s[0]-uy*o*k)} ${R(s[1]+ux*o*k)}L${R(e[0]-uy*o*k)} ${R(e[1]+ux*o*k)}`).join('')};
let SV_n=0;
window.__sv={tokenMarkup:(...a)=>tokenMarkup(...a),lineMarkup:(...a)=>lineMarkup(...a),sel:id=>{selId=id;renderBoard()}};
