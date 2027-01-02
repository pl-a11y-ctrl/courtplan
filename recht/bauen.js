// The legal pages: recht/vorlagen/*.html filled with recht/angaben.json.
//   node recht/bauen.js <folder> [server.json]  writes them; what is missing stands out in the page
//   node recht/bauen.js --pruefen               exit 1 as long as anything is missing (Google Play builds ask this, see mobil/)
const fs=require('fs'),path=require('path'),{createHash}=require('crypto'),{execFileSync}=require('child_process');
const V=path.join(__dirname,'vorlagen'),A=JSON.parse(fs.readFileSync(process.env.ANGABEN||path.join(__dirname,'angaben.json'),'utf8')),pages=fs.readdirSync(V).filter(f=>f.endsWith('.html')),fehlt=new Set();
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/\n/g,'<br>');
const fill=s=>s.replace(/\{\{(.+?)\}\}/g,(_,k)=>{const v=String(A[k]||'').trim();if(v)return esc(v);fehlt.add(k);return `<mark>[${k} FEHLT]</mark>`});
if(!String(A['RECHTLICH GEPRÜFT AM']||'').trim())fehlt.add('RECHTLICH GEPRÜFT AM');
const T={datenschutz:'Datenschutz',impressum:'Impressum',nutzungsbedingungen:'Nutzungsbedingungen','konto-loeschen':'Konto löschen'};
const css=`:root{color-scheme:light dark}*{box-sizing:border-box}body{margin:0;background:light-dark(#fff,#0f1216);color:light-dark(#14181d,#f3f5f7);font:17px/1.55 system-ui,sans-serif;hyphens:auto}
main{max-width:42rem;margin:0 auto;padding:34px 21px 55px}h1{font-size:34px;line-height:1.1;margin:0 0 8px}h2{font-size:20px;line-height:1.3;margin:34px 0 5px}p{margin:0 0 13px}a{color:inherit}
mark{background:#ffd54a;color:#14181d;padding:0 3px}nav{display:flex;flex-wrap:wrap;gap:0 21px;border-top:1px solid light-dark(#d5dae0,#3a4149);margin-top:34px;padding-top:13px}nav a{min-height:44px;display:inline-flex;align-items:center}
[hidden]{display:none!important}form{margin:21px 0}label{display:block;margin:13px 0 5px;font-weight:600}input:not([type=checkbox]){width:100%;min-height:48px;padding:0 13px;font:inherit;border:1px solid light-dark(#737b85,#808992);border-radius:12px;background:transparent;color:inherit}
.k{display:flex;gap:13px;align-items:flex-start;font-weight:400;min-height:44px}.k input{width:24px;height:24px;flex:none;margin:0}button{min-height:48px;padding:0 21px;margin-top:13px;border:0;border-radius:12px;font:600 17px system-ui,sans-serif;background:light-dark(#c04a1a,#f0874f);color:light-dark(#fff,#1a0b02);cursor:pointer}button:disabled{opacity:.5}:focus-visible{outline:2px solid light-dark(#c04a1a,#f0874f);outline-offset:2px}`;
const ziel=f=>f?JSON.parse(execFileSync('node',[path.join(__dirname,'../server/angaben.js'),f],{encoding:'utf8'})):null;
const page=(f,Z)=>{const n=f.replace('.html','');let b=fill(fs.readFileSync(path.join(V,f),'utf8'));
 let src="'none'",net="'none'";
 if(b.includes('<script>')){if(!Z)b=b.replace(/<form[\s\S]*<\/form>/,'').replace(/<script>[\s\S]*<\/script>/,'');
  else b=b.replace(/<script>([\s\S]*)<\/script>/,(_,c)=>{c=c.replace('Z=ZIEL',()=>'Z='+JSON.stringify({url:Z.url,key:Z.key}));src=`'sha256-${createHash('sha256').update(c).digest('base64')}'`;net=Z.url;return `<script>${c}</script>`})}
 return `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src ${src}; connect-src ${net}; base-uri 'none'; form-action 'none'">
<title>${T[n]} · Courtplan</title><style>${css}</style></head><body><main>
${b.trim()}
<nav aria-label="Rechtliches">${Object.keys(T).filter(k=>k!==n).map(k=>`<a href="${k}.html">${T[k]}</a>`).join('')}</nav>
</main></body></html>
`};
if(process.argv[2]==='--pruefen'){for(const f of pages)page(f,null);
 if(fehlt.size){console.error('Diese Fassung darf noch nicht zu Google Play. In recht/angaben.json fehlt:\n- '+[...fehlt].join('\n- '));process.exit(1)}
 console.log('Die Rechtsseiten sind vollständig.')}
else{const out=process.argv[2];if(!out)throw new Error('folder missing');const Z=ziel(process.argv[3]);fs.mkdirSync(out,{recursive:true});for(const f of pages)fs.writeFileSync(path.join(out,f),page(f,Z))}
