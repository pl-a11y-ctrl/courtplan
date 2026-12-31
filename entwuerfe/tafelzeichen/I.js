// today's symbols, bolder: larger numbers, defenders filled, stronger lines
const SV_BASE=.35,SV_tok=tokenMarkup,SV_fs={'4.8':5.7,'3.7':4.4,'4':4.7,'3.4':4.2,'2.7':3.2};
tokenMarkup=(...a)=>SV_tok(...a).replace(CRES,'M-8.3 2.9Q0 -13.9 8.3 2.9Q0 -8.7 -8.3 2.9Z').replace('<circle r="4.3" class="bd"/>','<circle r="4.7" class="bd"/>').replace('<circle r="3.2" class="bd"/>','<circle r="3.75" class="bd"/>')
 .replace(/<text y="[^"]*" font-size="([^"]*)"/,(m,f)=>{const n=SV_fs[f]||+f;return `<text y="${F2(n*.36)}" font-size="${n}"`});
const SV_zig=zigPts;
zigPts=(d,L,h,s=1)=>s===1?SV_zig(d,L,h,1.3):SV_zig(d,L,h,s);
