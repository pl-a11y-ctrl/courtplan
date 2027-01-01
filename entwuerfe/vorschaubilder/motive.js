// ---------- category pictures: what a video shows in the library and in the plan as long as it has no picture of its own
// (links never have one). 480 x 360; below y = 255 they stay empty, there lie the play sign and the length.
// The colours mean what they mean on the board: ink = players and paths, --def = defence, grey = basket, floor and lines,
// orange = the ball, or the movement where there is none. The large three-point line behind shows the group by its place.
// entwuerfe/vorschaubilder/bauen.js draws the same pictures as files from this source.
const VC=(()=>{
 const W='var(--ink)',G='var(--vc-line)',D='var(--def)',O='var(--acc)';
 // middle x, y and radius of the three-point line: technique right, body and defence top, ball work bottom, play left
 const TECH=[-36,150,450],FIT=[240,456,440],HAND=[240,-150,440],TAK=[508,150,450];
 const l=(d,c=W)=>`<path d="${d}" stroke="${c}"/>`;
 const dot=(x,y,r=19,c=W)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="none"/>`;
 const ring=(x,y,r=30)=>`<circle cx="${x}" cy="${y}" r="${r}" stroke="${W}"/>`;
 const X=(x,y,r=25)=>l(`M${x-r} ${y-r}l${2*r} ${2*r}M${x+r} ${y-r}l${-2*r} ${2*r}`,D);
 // the ball: orange, seams and edge dark
 const ball=(x,y,r,rot=-20)=>{const s=r/50;return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><circle r="50" fill="var(--ball)" stroke="var(--vc-seam)" stroke-width="${Math.max(4,3/s)}"/><path d="M-50 0H50M-33-37.5Q-4 0-33 37.5M33-37.5Q4 0 33 37.5" stroke="var(--vc-seam)" stroke-width="${Math.max(5,3.2/s)}" stroke-linecap="butt"/></g>`};
 // the basket from the front: ring and net
 const korb=(x,y,w=92)=>l(`M${x-w/2} ${y}h${w}`,G)+`<path d="M${x-w/2+8} ${y+6}l14 52h${w-44}l14-52M${x-w/2+15} ${y+30}h${w-30}" stroke="${G}" stroke-width="5"/>`;
 const sohle='M0-76C25-76 34-50 29-20C26 0 21 12 23 36C25 62 14 76 0 76S-25 62-23 36C-21 12-26 0-29-20C-34-50-25-76 0-76ZM-22 28H22';
 const t=(d,w,c=W)=>`<path d="${d}" stroke="${c}" stroke-width="${w}"/>`;
 return {
  'Wurftechnik':[TECH,()=>t('M248 206V168H286',6,G)+dot(176,148,31)+t('M178 206L170 284M178 206H286V124L252 110',15)+ball(264,62,42)],
  'Beinarbeit':[TECH,()=>`<g transform="translate(166 172) rotate(-8)">${l(sohle)}</g><g transform="translate(290 176) rotate(38)">${l(sohle)}</g>`+l('M186 62Q248 34 308 66M308 66l-8-29M308 66l-30 5',O)],
  'Ballhandling':[TECH,()=>l('M96 62L190 72C242 74 296 84 322 118C330 130 316 142 304 134C280 116 252 114 226 118L190 116L92 104')+l('M226 118C218 132 206 138 194 138')+ball(258,184,44)+l('M206 262Q258 282 310 262',G)],
  'Athletik':[FIT,()=>dot(240,88)+l('M240 122V178M196 50L204 96L240 124L276 96L284 50M240 178L204 196L216 240M240 178L276 196L264 240')+l('M184 274H296',O)],
  'Beweglichkeit':[FIT,()=>dot(286,112)+l('M220 194C222 168 230 148 246 132C240 76 284 46 340 66M246 132L292 166L238 184M220 194L176 272M220 194L266 272')+l('M176 172C172 112 200 58 252 34',O)],
  'Aufwärmen':[FIT,()=>l('M168 172C84 -6 396 -6 312 172',O)+dot(240,98)+l('M240 132V186M168 172L200 176L240 138L280 176L312 172M240 186L214 214L226 250M240 186L266 214L254 250')+l('M190 278H290',G)],
  'Dribbling':[HAND,()=>dot(256,64)+l('M240 98L204 166L252 196L234 258H256M204 166L182 216L144 250M240 100L200 126L224 156M240 100L280 138L318 124')+l('M326 214V246M130 278H360',G)+ball(326,166,31)],
  'Passen':[HAND,()=>{const h=dot(104,80)+l('M104 116V188M104 130L142 150L178 132M104 188L76 224V270M104 188L140 224V270');return h+`<g transform="translate(480 0) scale(-1 1)">${h}</g>`+ball(240,122,36)}],
  'Korbleger':[HAND,()=>l('M378 44V146M378 122H296',G)+`<path d="M304 128l12 50h40l12-50M310 152h52" stroke="${G}" stroke-width="5"/>`+dot(192,130)+l('M196 164L178 214M196 166L238 138L250 96M196 166L152 176L142 210M178 214L226 220L214 262M178 214L154 250L112 264')+ball(258,58,30)],
  'Wurf':[HAND,()=>l('M92 268C116 30 300 6 352 138')+korb(354,172)+ball(210,76,40)],
  'Verteidigung':[FIT,()=>dot(152,98,19,D)+l('M138 132L112 188L160 206L142 264H162M112 188L96 230L66 262M138 134L184 138L212 98M138 134L164 172L206 176',D)+dot(330,78)+l('M330 112L336 182L312 222L320 264M336 182L364 220L360 264M330 118L304 148L322 178M330 118L366 142L396 132')+l('M70 278H392',G)+ball(398,172,29)],
  'Rebound':[HAND,()=>l('M102 44V146M102 122H184',G)+`<path d="M110 128l12 50h40l12-50M116 152h52" stroke="${G}" stroke-width="5"/>`+dot(296,128)+l('M296 162V212M296 166L252 138L258 84M296 166L340 138L334 84M296 212L262 228L270 270M296 212L330 228L322 270')+ball(296,62,32)],
  'Schnellangriff':[TAK,()=>l('M76 116H214M116 164H200M76 212H214')+ball(312,164,66)],
  'Angriff Mann-Mann':[TAK,()=>ring(158,162,44)+ball(226,116,25)+X(324,162,38)],
  'Angriff Zone':[TAK,()=>X(152,92,27)+X(328,92,27)+X(152,236,27)+X(328,236,27)+ball(240,164,38)],
  'Einwurf':[TAK,()=>l('M206 50V274',G)+ring(128,162,40)+l('M246 162H276')+ball(336,162,42)],
  'Spielform':[TAK,()=>ring(130,96)+X(232,82)+ring(346,112)+X(138,222)+ring(252,246)+X(350,226)+ball(240,162,27)],
 }})();
let vcN=0;
function vcPic(cat){const m=Object.hasOwn(VC,cat)&&VC[cat];if(!m)return '';const [[x,y,r],f]=m,id='vc'+(++vcN);
 return `<svg class="vcp" viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${r}"><stop offset=".45" stop-color="var(--vc-g1)"/><stop offset=".8" stop-color="var(--vc-g2)"/><stop offset="1" stop-color="var(--vc-g3)"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})" stroke="var(--vc-line)" stroke-opacity=".7" stroke-width="2"/><g fill="none" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" transform="translate(28.8 -.8) scale(.88)">${f()}</g></svg>`}
