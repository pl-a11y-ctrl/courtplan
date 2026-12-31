// today's symbols in the material of the app: a little light and shadow, the zigzag as a wave
const SV_BASE=.35,SV_tok=tokenMarkup;
tokenMarkup=(...a)=>SV_tok(...a).replace(CRES,'M-7.6 2.7Q0 -11.6 7.6 2.7Q0 -6.9 -7.6 2.7Z')
 .replace(/<circle r="(4\.3|3\.2)" class="bd"\/>/,(m,r)=>`<circle r="${+r+1.3}" cy=".8" class="shd"/>${m}<circle r="${r}" class="gw"/>`)
 .replace('<circle r="2.2" class="bl"/>','<circle r="2.2" class="bl"/><circle r="2.2" class="lt"/>');
const SV_zig=zigPts;
zigPts=(d,L,h,s=1)=>{if(s!==1||L<9)return SV_zig(d,L,h,s);const w=SV_wave(trimEnd(d,h*.8),L-h*.8,0,1.15,2.7,1.2);return Array.isArray(w)?w:SV_zig(d,L,h,s)};
