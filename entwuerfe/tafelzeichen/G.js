// same symbols as today, only cleaner: a crescent with round tips, a calmer zigzag
const SV_BASE=.35,SV_tok=tokenMarkup;
tokenMarkup=(...a)=>SV_tok(...a).replace(CRES,'M-7.4 2.5Q0 -11.3 7.4 2.5Q0 -7 -7.4 2.5Z');
const SV_zig=zigPts;
zigPts=(d,L,h,s=1)=>s===1?SV_zig(d,L,h,1.18):SV_zig(d,L,h,s);
