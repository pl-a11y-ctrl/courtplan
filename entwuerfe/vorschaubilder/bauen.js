// Zeichnet die Vorschaubilder je Videokategorie: node entwuerfe/vorschaubilder/bauen.js
// 480 x 360 (4:3). Unter y = 255 bleibt es leer: dort liegen in der App Play-Symbol und Videolänge.
const fs=require('fs'),path=require('path');
const W='#f3ede2',O='#f0874f',TECH='#2f6b7d',FIT='#1e5a46',BALL='#25434d',DEF='#7a2a2e',TAK='#1f2328';
const l=(d,c=W)=>`<path d="${d}" stroke="${c}"/>`;
const dot=(x,y,r=19)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${W}" stroke="none"/>`;
const ring=(x,y,r=30)=>`<circle cx="${x}" cy="${y}" r="${r}" stroke="${W}"/>`;
const X=(x,y,r=25)=>l(`M${x-r} ${y-r}l${2*r} ${2*r}M${x+r} ${y-r}l${-2*r} ${2*r}`);
// Ball: orange Scheibe, Nähte in der Farbe des Hintergrunds
const ball=(x,y,r,bg,rot=-20)=>{const s=r/50;return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><circle r="50" fill="${O}" stroke="none"/><path d="M-50 0H50M-33-37.5Q-4 0-33 37.5M33-37.5Q4 0 33 37.5" stroke="${bg}" stroke-width="${Math.max(5,3.2/s)}" stroke-linecap="butt"/></g>`};
// Korb von vorn: Ring und Netz
const korb=(x,y,w=92)=>l(`M${x-w/2} ${y}h${w}`)+`<path d="M${x-w/2+8} ${y+6}l14 52h${w-44}l14-52M${x-w/2+15} ${y+30}h${w-30}" stroke="${W}" stroke-width="6"/>`;
const sohle='M0-76C25-76 34-50 29-20C26 0 21 12 23 36C25 62 14 76 0 76S-25 62-23 36C-21 12-26 0-29-20C-34-50-25-76 0-76ZM-22 28H22';
const M=[
['Wurftechnik',TECH,b=>dot(196,134,30)+l('M204 188L192 282M206 196L278 176L284 92L322 104')+ball(338,58,34,b)],
['Beinarbeit',TECH,b=>`<g transform="translate(166 172) rotate(-8)">${l(sohle)}</g><g transform="translate(290 176) rotate(38)">${l(sohle)}</g>`+l('M186 62Q248 34 308 66M308 66l-8-29M308 66l-30 5',O)],
['Ballhandling',TECH,b=>l('M96 62L190 72C242 74 296 84 322 118C330 130 316 142 304 134C280 116 252 114 226 118L190 116L92 104')+l('M226 118C218 132 206 138 194 138')+ball(258,184,44,b)+l('M206 262Q258 282 310 262')],
['Athletik',FIT,b=>dot(240,88)+l('M240 122V178M196 50L204 96L240 124L276 96L284 50M240 178L204 196L216 240M240 178L276 196L264 240')+l('M184 274H296',O)],
['Beweglichkeit',FIT,b=>dot(278,108)+l('M214 190L246 128L264 70L318 54M246 128L284 160L318 190M214 190L150 194L152 262H128M214 190L350 262L362 244')+l('M176 162Q186 92 236 48',O)],
['Aufwärmen',FIT,b=>dot(276,72)+l('M260 108L240 176M260 110L292 146L326 124M260 110L212 120L196 160M240 176L296 176L290 232H312M240 176L224 226L172 236L164 216')+l('M142 84Q112 134 130 186',O)],
['Dribbling',BALL,b=>l('M84 258Q108 196 132 258Q166 146 200 258Q232 166 274 138')+ball(324,110,50,b)],
['Passen',BALL,b=>{const h=dot(104,80)+l('M104 116V188M104 130L142 150L178 132M104 188L76 224V270M104 188L140 224V270');return h+`<g transform="translate(480 0) scale(-1 1)">${h}</g>`+ball(240,122,36,b)}],
['Korbleger',BALL,b=>l('M378 44V146')+l('M378 122H296')+`<path d="M304 128l12 50h40l12-50M310 152h52" stroke="${W}" stroke-width="6"/>`+dot(192,130)+l('M196 164L178 214M196 166L238 138L250 96M196 166L152 176L142 210M178 214L226 220L214 262M178 214L154 250L112 264')+ball(258,58,30,b)],
['Wurf',BALL,b=>l('M92 268C116 30 300 6 352 138')+korb(354,172)+ball(210,76,40,b)],
['Verteidigung',DEF,b=>dot(240,76)+l('M240 112V168M240 116L178 136L138 92M240 116L302 136L342 92M240 168L180 184L164 246H140M240 168L300 184L316 246H340')+l('M130 278H350',O)],
['Rebound',BALL,b=>korb(240,172,104)+ball(240,92,40,b)+l('M112 276L136 156L176 96M368 276L344 156L304 96')],
['Schnellangriff',TAK,b=>l('M76 116H214M116 164H200M76 212H214')+ball(312,164,66,b)],
['Angriff Mann-Mann',TAK,b=>ring(158,162,44)+ball(226,116,25,b)+X(324,162,38)],
['Angriff Zone',TAK,b=>X(152,92,27)+X(328,92,27)+X(152,236,27)+X(328,236,27)+ball(240,164,38,b)],
['Einwurf',TAK,b=>l('M206 50V274')+ring(128,162,40)+l('M246 162H276')+ball(336,162,42,b)],
['Spielform',TAK,b=>ring(130,96)+X(232,82)+ring(346,112)+X(138,222)+ring(252,246)+X(350,226)+ball(240,162,27,b)]];
const slug=s=>s.toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/[^a-z]+/g,'-');
const svg=([n,bg,f])=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" role="img" aria-label="${n}"><rect width="480" height="360" fill="${bg}"/><g fill="none" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"><g transform="translate(28.8 -.8) scale(.88)">${f(bg)}</g></g></svg>\n`;
for(const m of M)fs.writeFileSync(path.join(__dirname,slug(m[0])+'.svg'),svg(m));
// Übersicht: alle Bilder groß, darunter klein wie in der App mit Play-Symbol und Länge
const play='<i><svg viewBox="0 0 24 24" width="16" height="16"><path d="M8 5v14l11-7z" fill="#fff"/></svg></i><b>0:45</b>';
const html=`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:34px;width:1332px;background:#07080a;color:#f3f5f7;font:600 17px Figtree,Arial,sans-serif}h1{font-size:32px;margin:0 0 21px}h2{font-size:20px;margin:34px 0 13px}.g{display:grid;grid-template-columns:repeat(5,1fr);gap:21px}.k{display:grid;grid-template-columns:repeat(9,1fr);gap:13px}figure{margin:0}figcaption{margin-top:8px}.p{position:relative;border-radius:12px;overflow:hidden;line-height:0}.p>svg{width:100%}.p i,.p b{position:absolute;bottom:6px;background:#000a;border-radius:99px}.p i{left:6px;width:26px;height:26px;display:grid;place-items:center}.p b{right:6px;padding:2px 8px;font-size:12px;line-height:16px}</style><h1>Vorschaubilder je Kategorie</h1><div class="g">${M.map(m=>`<figure><div class="p">${svg(m)}</div><figcaption>${m[0]}</figcaption></figure>`).join('')}</div><h2>Klein, mit Play-Symbol und Länge</h2><div class="k">${M.map(m=>`<div class="p">${svg(m)}${play}</div>`).join('')}</div>`;
(async()=>{const b=await require('playwright').chromium.launch(),p=await b.newPage({viewport:{width:1400,height:900},deviceScaleFactor:2});await p.setContent(html);await p.screenshot({path:path.join(__dirname,'uebersicht.png'),fullPage:true});await b.close()})();
