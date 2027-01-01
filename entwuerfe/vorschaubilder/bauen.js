// Zeichnet die Vorschaubilder je Videokategorie als Dateien: node entwuerfe/vorschaubilder/bauen.js
// Die Motive selbst stehen in src/l2.js; hier werden nur die Farben der App fest eingesetzt.
const fs=require('fs'),path=require('path');
const {VC,vcPic}=new Function(fs.readFileSync(path.join(__dirname,'../../src/l2.js'),'utf8')+';return {VC,vcPic}')();
const TON={hell:{bg:'#e9edf1',ink:'#14181d','vc-line':'#6f7a86',def:'#cf2530',ball:'#f26a21',acc:'#c04a1a',g:['#ffffff',.1,.45,1]},
 dunkel:{bg:'#1b1f24',ink:'#f3f5f7','vc-line':'#a3aeba',def:'#ff9d8f',ball:'#f26a21',acc:'#f0874f',g:['#c3d2e0',.05,.1,.3]}};
const M=Object.keys(VC).map(n=>[n]);
const slug=s=>s.toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/[^a-z]+/g,'-');
const svg=([n],ton)=>{const T=TON[ton],id=slug(n)+'-'+ton;
 return vcPic(n).replace('class="vcp"','xmlns="http://www.w3.org/2000/svg"').replace('aria-hidden="true"',`role="img" aria-label="${n}"`).replace('</defs>',`</defs><rect width="480" height="360" fill="${T.bg}"/>`)
  .replace(/stop-color="var\(--vc-g(\d)\)"/g,(m,i)=>`stop-color="${T.g[0]}" stop-opacity="${T.g[i]}"`).replace(/\bvc\d+\b/g,id).replace(/var\(--vc-seam\)/g,'#14181d').replace(/var\(--([\w-]+)\)/g,(m,k)=>T[k])+'\n'};
for(const ton in TON){fs.mkdirSync(path.join(__dirname,ton),{recursive:true});for(const m of M)fs.writeFileSync(path.join(__dirname,ton,slug(m[0])+'.svg'),svg(m,ton))}
// Übersicht: beide Fassungen auf dem Hintergrund der App, dazu klein mit Play-Symbol und Länge
const font=fs.readdirSync(path.join(__dirname,'../../src/app/fonts')).find(f=>/figtree.*\.woff2$/i.test(f)),b64=font?fs.readFileSync(path.join(__dirname,'../../src/app/fonts',font)).toString('base64'):'';
const play='<i><svg viewBox="0 0 24 24" width="16" height="16"><path d="M8 5v14l11-7z" fill="#fff"/></svg></i><b>0:45</b>';
const teil=ton=>`<section class="${ton}"><h1>${ton==='hell'?'Hell':'Dunkel'}</h1><div class="g">${M.map(m=>`<figure><div class="p">${svg(m,ton)}</div><figcaption>${m[0]}</figcaption></figure>`).join('')}</div><div class="k">${M.map(m=>`<div class="p">${svg(m,ton)}${play}</div>`).join('')}</div></section>`;
const html=`<!doctype html><meta charset="utf-8"><style>@font-face{font-family:Figtree;src:url(data:font/woff2;base64,${b64});font-weight:300 900}body{margin:0;width:1400px;font:600 15px Figtree,Arial,sans-serif}section{padding:34px}.hell{background:#d5dae0;color:#14181d}.dunkel{background:#07080a;color:#f3f5f7}h1{font-size:24px;margin:0 0 21px}.g{display:grid;grid-template-columns:repeat(6,1fr);gap:21px 13px}.k{display:grid;grid-template-columns:repeat(9,1fr);gap:13px;margin-top:34px}figure{margin:0}figcaption{margin-top:8px}.p{position:relative;border-radius:18px;overflow:hidden;line-height:0}.p>svg{width:100%}.p i,.p b{position:absolute;bottom:6px;background:#000a;color:#fff;border-radius:99px}.p i{left:6px;width:26px;height:26px;display:grid;place-items:center}.p b{right:6px;padding:2px 8px;font-size:12px;line-height:16px}</style>${teil('dunkel')}${teil('hell')}`;
(async()=>{const b=await require('playwright').chromium.launch(),p=await b.newPage({viewport:{width:1400,height:900},deviceScaleFactor:2});await p.setContent(html);await p.screenshot({path:path.join(__dirname,'uebersicht.png'),fullPage:true});await b.close()})();
