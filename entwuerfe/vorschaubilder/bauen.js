// Zeichnet die Vorschaubilder je Videokategorie: node entwuerfe/vorschaubilder/bauen.js
// 480 x 360 (4:3). Unter y = 255 bleibt es leer: dort liegen in der App Play-Symbol und Videolänge.
const fs=require('fs'),path=require('path');
// Farben aus der App: Glasfeld (GLAS in src/a8.js), Ball und Akzent (--ball, --acc in src/head.html). Die Motive schreiben Platzhalter, svg() setzt die Farben ein.
const TON={hell:{F0:'#e9edf1',F1:'#ffffff',INK:'#14181d',LIN:'#6f7a86',DEF:'#c0262f',BALL:'#f26a21',NAHT:'#14181d',ACC:'#c04a1a'},
 dunkel:{F0:'#1b1f24',F1:'#c3d2e0',INK:'#f3f5f7',LIN:'#a3aeba',DEF:'#ff9b8f',BALL:'#f26a21',NAHT:'#14181d',ACC:'#f0874f'}};
const W='@INK',G='@LIN',D='@DEF',O='@ACC';
// Die Dreierlinie liegt groß dahinter und steht je Gruppe woanders, wie das Licht in der App: Mitte x, y und Radius
const TECH=[-36,150,450],FIT=[240,456,440],BALL=[240,-150,440],DEFG=FIT,TAK=[508,150,450];
const l=(d,c=W)=>`<path d="${d}" stroke="${c}"/>`;
const dot=(x,y,r=19,c=W)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="none"/>`;
const ring=(x,y,r=30)=>`<circle cx="${x}" cy="${y}" r="${r}" stroke="${W}"/>`;
const X=(x,y,r=25)=>l(`M${x-r} ${y-r}l${2*r} ${2*r}M${x+r} ${y-r}l${-2*r} ${2*r}`,D);
// Ball: orange Scheibe, Nähte und Rand dunkel
const ball=(x,y,r,rot=-20)=>{const s=r/50;return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><circle r="50" fill="@BALL" stroke="@NAHT" stroke-width="${Math.max(4,3/s)}"/><path d="M-50 0H50M-33-37.5Q-4 0-33 37.5M33-37.5Q4 0 33 37.5" stroke="@NAHT" stroke-width="${Math.max(5,3.2/s)}" stroke-linecap="butt"/></g>`};
// Korb von vorn: Ring und Netz
const korb=(x,y,w=92)=>l(`M${x-w/2} ${y}h${w}`,G)+`<path d="M${x-w/2+8} ${y+6}l14 52h${w-44}l14-52M${x-w/2+15} ${y+30}h${w-30}" stroke="${G}" stroke-width="5"/>`;
const sohle='M0-76C25-76 34-50 29-20C26 0 21 12 23 36C25 62 14 76 0 76S-25 62-23 36C-21 12-26 0-29-20C-34-50-25-76 0-76ZM-22 28H22';
// Hand von hinten am Ball: gefüllt in Tinte, mit einem Rand in der Farbe der Fläche, der sie vom Ball löst
const hand=(finger,ballen,arm)=>'<clipPath id="am-ball"><circle cx="240" cy="124" r="86"/></clipPath>'+[['@F0',14],[W,0]].map(([c,d])=>`<g${d?' clip-path="url(#am-ball)"':''}><path d="${finger}" stroke="${c}" stroke-width="${19+d}"/><path d="${ballen}" fill="${c}" stroke="${c}" stroke-width="${34+d}"/><path d="${arm}" stroke="${c}" stroke-width="${40+d}"/></g>`).join('');
const M=[
['Wurftechnik',TECH,()=>ball(240,124,88,-90)+hand('M214 214L184 152M230 204L219 124M250 204L256 122M266 212L291 148M222 236L162 206','M224 212L258 212L248 242L234 242Z','M241 240V286')],
['Beinarbeit',TECH,()=>`<g transform="translate(166 172) rotate(-8)">${l(sohle)}</g><g transform="translate(290 176) rotate(38)">${l(sohle)}</g>`+l('M186 62Q248 34 308 66M308 66l-8-29M308 66l-30 5',O)],
['Ballhandling',TECH,()=>l('M96 62L190 72C242 74 296 84 322 118C330 130 316 142 304 134C280 116 252 114 226 118L190 116L92 104')+l('M226 118C218 132 206 138 194 138')+ball(258,184,44)+l('M206 262Q258 282 310 262',G)],
['Athletik',FIT,()=>dot(240,88)+l('M240 122V178M196 50L204 96L240 124L276 96L284 50M240 178L204 196L216 240M240 178L276 196L264 240')+l('M184 274H296',O)],
['Beweglichkeit',FIT,()=>dot(286,112)+l('M220 194C222 168 230 148 246 132C240 76 284 46 340 66M246 132L292 166L238 184M220 194L176 272M220 194L266 272')+l('M176 172C172 112 200 58 252 34',O)],
['Aufwärmen',FIT,()=>l('M168 172C84 -6 396 -6 312 172',O)+dot(240,98)+l('M240 132V186M168 172L200 176L240 138L280 176L312 172M240 186L214 214L226 250M240 186L266 214L254 250')+l('M190 278H290',G)],
['Dribbling',BALL,()=>l('M84 258Q108 196 132 258Q166 146 200 258Q232 166 274 138')+ball(324,110,50)],
['Passen',BALL,()=>{const h=dot(104,80)+l('M104 116V188M104 130L142 150L178 132M104 188L76 224V270M104 188L140 224V270');return h+`<g transform="translate(480 0) scale(-1 1)">${h}</g>`+ball(240,122,36)}],
['Korbleger',BALL,()=>l('M378 44V146M378 122H296',G)+`<path d="M304 128l12 50h40l12-50M310 152h52" stroke="${G}" stroke-width="5"/>`+dot(192,130)+l('M196 164L178 214M196 166L238 138L250 96M196 166L152 176L142 210M178 214L226 220L214 262M178 214L154 250L112 264')+ball(258,58,30)],
['Wurf',BALL,()=>l('M92 268C116 30 300 6 352 138')+korb(354,172)+ball(210,76,40)],
['Verteidigung',DEFG,()=>dot(240,76,19,D)+l('M240 112V168M240 116L178 136L138 92M240 116L302 136L342 92M240 168L180 184L164 246H140M240 168L300 184L316 246H340',D)+l('M130 278H350',G)],
['Rebound',BALL,()=>l('M102 44V146M102 122H184',G)+`<path d="M110 128l12 50h40l12-50M116 152h52" stroke="${G}" stroke-width="5"/>`+dot(296,128)+l('M296 162V212M296 166L252 138L258 84M296 166L340 138L334 84M296 212L262 228L270 270M296 212L330 228L322 270')+ball(296,62,32)],
['Schnellangriff',TAK,()=>l('M76 116H214M116 164H200M76 212H214')+ball(312,164,66)],
['Angriff Mann-Mann',TAK,()=>ring(158,162,44)+ball(226,116,25)+X(324,162,38)],
['Angriff Zone',TAK,()=>X(152,92,27)+X(328,92,27)+X(152,236,27)+X(328,236,27)+ball(240,164,38)],
['Einwurf',TAK,()=>l('M206 50V274',G)+ring(128,162,40)+l('M246 162H276')+ball(336,162,42)],
['Spielform',TAK,()=>ring(130,96)+X(232,82)+ring(346,112)+X(138,222)+ring(252,246)+X(350,226)+ball(240,162,27)]];
const slug=s=>s.toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/[^a-z]+/g,'-');
const svg=([n,[cx,cy,r],f],ton)=>{const T=TON[ton],id=slug(n)+'-'+ton,hell=ton==='hell';
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" role="img" aria-label="${n}"><defs><radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}"><stop offset=".45" stop-color="@F1" stop-opacity="${hell?.1:.05}"/><stop offset=".8" stop-color="@F1" stop-opacity="${hell?.45:.1}"/><stop offset="1" stop-color="@F1" stop-opacity="${hell?1:.3}"/></radialGradient></defs><rect width="480" height="360" fill="@F0"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id})" stroke="@LIN" stroke-opacity=".7" stroke-width="2"/><g fill="none" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"><g transform="translate(28.8 -.8) scale(.88)">${f()}</g></g></svg>\n`.replace(/@([A-Z0-9]+)/g,(m,k)=>T[k])};
for(const ton in TON){fs.mkdirSync(path.join(__dirname,ton),{recursive:true});for(const m of M)fs.writeFileSync(path.join(__dirname,ton,slug(m[0])+'.svg'),svg(m,ton))}
// Übersicht: beide Fassungen auf dem Hintergrund der App, dazu klein mit Play-Symbol und Länge
const font=fs.readdirSync(path.join(__dirname,'../../src/app/fonts')).find(f=>/figtree.*\.woff2$/i.test(f)),b64=font?fs.readFileSync(path.join(__dirname,'../../src/app/fonts',font)).toString('base64'):'';
const play='<i><svg viewBox="0 0 24 24" width="16" height="16"><path d="M8 5v14l11-7z" fill="#fff"/></svg></i><b>0:45</b>';
const teil=ton=>`<section class="${ton}"><h1>${ton==='hell'?'Hell':'Dunkel'}</h1><div class="g">${M.map(m=>`<figure><div class="p">${svg(m,ton)}</div><figcaption>${m[0]}</figcaption></figure>`).join('')}</div><div class="k">${M.map(m=>`<div class="p">${svg(m,ton)}${play}</div>`).join('')}</div></section>`;
const html=`<!doctype html><meta charset="utf-8"><style>@font-face{font-family:Figtree;src:url(data:font/woff2;base64,${b64});font-weight:300 900}body{margin:0;width:1400px;font:600 15px Figtree,Arial,sans-serif}section{padding:34px}.hell{background:#d5dae0;color:#14181d}.dunkel{background:#07080a;color:#f3f5f7}h1{font-size:24px;margin:0 0 21px}.g{display:grid;grid-template-columns:repeat(6,1fr);gap:21px 13px}.k{display:grid;grid-template-columns:repeat(9,1fr);gap:13px;margin-top:34px}figure{margin:0}figcaption{margin-top:8px}.p{position:relative;border-radius:18px;overflow:hidden;line-height:0}.p>svg{width:100%}.p i,.p b{position:absolute;bottom:6px;background:#000a;color:#fff;border-radius:99px}.p i{left:6px;width:26px;height:26px;display:grid;place-items:center}.p b{right:6px;padding:2px 8px;font-size:12px;line-height:16px}</style>${teil('dunkel')}${teil('hell')}`;
(async()=>{const b=await require('playwright').chromium.launch(),p=await b.newPage({viewport:{width:1400,height:900},deviceScaleFactor:2});await p.setContent(html);await p.screenshot({path:path.join(__dirname,'uebersicht.png'),fullPage:true});await b.close()})();
